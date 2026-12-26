// Lumora Life - game server
// Serves the game and a small REST API for accounts, cloud saves and the in-game social feed.
//   npm run dev   -> API + Vite dev server (hot reload) on http://localhost:5173
//   npm start     -> API + built game from ./dist (run `npm run build` first)
import zlib from 'node:zlib';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createLive } from './server-live.js';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const DEV = process.argv.includes('--dev');
const PORT = Number(process.env.PORT) || 5173;
const DATA_DIR = process.env.LUMORA_DATA || path.join(ROOT, 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');
const SESSION_DAYS = 30;
const MAX_BODY = 2 * 1024 * 1024;

// ---------- tiny JSON database ----------
fs.mkdirSync(DATA_DIR, { recursive: true });
let db = { users: {}, sessions: {}, posts: [], reports: [], homes: {} };
try { db = { ...db, ...JSON.parse(fs.readFileSync(DB_FILE, 'utf8')) }; } catch { /* new db */ }
let saveTimer = null;
function persist() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => writeDb(0), 300);
}
// Sync tools (Dropbox, OneDrive) and antivirus can lock files briefly: never crash, retry instead.
function writeDb(attempt) {
  const data = JSON.stringify(db);
  const tmp = DB_FILE + '.tmp';
  try {
    fs.writeFileSync(tmp, data);
    try { fs.renameSync(tmp, DB_FILE); } catch { fs.writeFileSync(DB_FILE, data); fs.rmSync(tmp, { force: true }); }
  } catch (e) {
    if (attempt < 5) setTimeout(() => writeDb(attempt + 1), 500 * (attempt + 1));
    else console.error('Could not write database:', e.message);
  }
}

// ---------- crypto helpers (passwords are never stored in plain text) ----------
function hashSecret(secret, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(secret, salt, 64, { N: 16384, r: 8, p: 1 }).toString('hex');
  return { salt, hash };
}
function verifySecret(secret, rec) {
  if (!rec) return false;
  const { hash } = hashSecret(secret, rec.salt);
  return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(rec.hash, 'hex'));
}
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
function newSession(username) {
  const token = crypto.randomBytes(32).toString('hex');
  db.sessions[sha(token)] = { username, expires: Date.now() + SESSION_DAYS * 864e5 };
  persist();
  return token;
}
function auth(req) {
  const h = req.headers.authorization || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : '';
  if (!token) return null;
  const s = db.sessions[sha(token)];
  if (!s || s.expires < Date.now()) return null;
  return db.users[s.username.toLowerCase()] ? s.username : null;
}

// ---------- simple brute-force protection ----------
const attempts = new Map();
function tooMany(key) {
  const now = Date.now();
  const a = (attempts.get(key) || []).filter((t) => now - t < 10 * 60e3);
  attempts.set(key, a);
  return a.length >= 10;
}
const noteAttempt = (key) => attempts.get(key)?.push(Date.now());

// ---------- personal-details filter for public text ----------
function sanitizeText(t) {
  return String(t || '')
    .slice(0, 280)
    .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '***')            // emails
    .replace(/(\+?\d[\d\s-]{6,}\d)/g, '***')               // phone numbers / long digit runs
    .replace(/https?:\/\/\S+/gi, '***');                    // links
}

const live = createLive({ users: () => db.users, sanitize: sanitizeText });   // everybody who is playing right now
const USERNAME_RE = /^[\p{L}\p{N}_]{3,16}$/u;

// ---------- API ----------
async function api(req, res, url) {
  const send = (code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(obj)); };
  const body = req.method === 'GET' ? {} : await readBody(req).catch(() => null);
  if (body === null) return send(400, { error: 'bad_body' });
  const ip = req.socket.remoteAddress || 'x';
  const p = url.pathname;

  if (p === '/api/health') { let version = 'dev'; try { version = String(fs.statSync(path.join(ROOT, 'dist', 'index.html')).mtimeMs); } catch { /* no build */ } return send(200, { ok: true, version, live: true }); }

  if (p === '/api/register' && req.method === 'POST') {
    const username = String(body.username || '').trim();
    const password = String(body.password || '');
    if (!USERNAME_RE.test(username)) return send(400, { error: 'bad_username' });
    if (password.length < 6) return send(400, { error: 'weak_password' });
    const key = username.toLowerCase();
    if (db.users[key]) return send(409, { error: 'user_exists' });
    const recoveryCode = crypto.randomBytes(5).toString('hex').toUpperCase().match(/.{1,5}/g).join('-');
    db.users[key] = {
      username, created: Date.now(),
      pass: hashSecret(password), recovery: hashSecret(recoveryCode.replace(/-/g, '')),
      save: null, avatar: body.avatar || '🙂', blocked: [],
    };
    persist();
    return send(200, { token: newSession(username), username, recoveryCode });
  }

  if (p === '/api/login' && req.method === 'POST') {
    const key = String(body.username || '').trim().toLowerCase();
    if (tooMany(ip + key)) return send(429, { error: 'too_many' });
    const u = db.users[key];
    if (!u || !verifySecret(String(body.password || ''), u.pass)) { noteAttempt(ip + key); return send(401, { error: 'bad_login' }); }
    return send(200, { token: newSession(u.username), username: u.username });
  }

  if (p === '/api/recover' && req.method === 'POST') {
    const key = String(body.username || '').trim().toLowerCase();
    if (tooMany(ip + 'rec' + key)) return send(429, { error: 'too_many' });
    const u = db.users[key];
    const code = String(body.recoveryCode || '').replace(/[-\s]/g, '').toUpperCase();
    if (!u || !verifySecret(code, u.recovery)) { noteAttempt(ip + 'rec' + key); return send(401, { error: 'bad_recovery' }); }
    if (String(body.newPassword || '').length < 6) return send(400, { error: 'weak_password' });
    u.pass = hashSecret(String(body.newPassword));
    for (const [k, s] of Object.entries(db.sessions)) if (s.username.toLowerCase() === key) delete db.sessions[k];
    persist();
    return send(200, { token: newSession(u.username), username: u.username });
  }

  const user = auth(req);
  if (!user) return send(401, { error: 'unauthorized' });
  const me = db.users[user.toLowerCase()];

  if (p === '/api/logout' && req.method === 'POST') {
    delete db.sessions[sha((req.headers.authorization || '').slice(7))];
    persist();
    return send(200, { ok: true });
  }
  if (p.startsWith('/api/live/')) return live.handle(p, req, res, body, user, send);
  if (p === '/api/save' && req.method === 'GET') return send(200, { save: me.save });
  if (p === '/api/save' && req.method === 'PUT') {
    me.save = body.save; me.savedAt = Date.now();
    if (body.save?.profile?.avatar) me.avatar = String(body.save.profile.avatar).slice(0, 8);
    persist();
    return send(200, { ok: true, savedAt: me.savedAt });
  }
  // ---- homes: one owner per house / apartment (id -> username)
  if (p === '/api/homes' && req.method === 'GET') { db.homes = db.homes || {}; return send(200, { homes: db.homes, me: user }); }
  if (p === '/api/homes/claim' && req.method === 'POST') {
    db.homes = db.homes || {};
    const id = String(body.id || '');
    if (!/^[a-z0-9_]{2,30}(#\d{1,2}-\d{1,2})?$/.test(id)) return send(400, { error: 'bad_home' });
    const owner = db.homes[id];
    if (owner && owner.toLowerCase() !== user.toLowerCase()) return send(409, { error: 'home_taken', owner });
    for (const [k, v] of Object.entries(db.homes)) if (v.toLowerCase() === user.toLowerCase()) delete db.homes[k];   // one home per player
    db.homes[id] = user; persist();
    return send(200, { ok: true, homes: db.homes });
  }
  if (p.startsWith('/api/users/') && req.method === 'GET') {
    const u = db.users[decodeURIComponent(p.slice(11)).toLowerCase()];
    if (!u) return send(404, { error: 'not_found' });
    // public profile only - no personal details
    return send(200, { username: u.username, avatar: u.avatar, level: u.save?.level || 1 });
  }
  if (p === '/api/posts' && req.method === 'GET') {
    const posts = db.posts.filter((x) => !me.blocked.includes(x.author.toLowerCase()) && x.reports < 3).slice(-60).reverse()
      .map((x) => ({ ...x, liked: x.likes.includes(user), likes: x.likes.length, reports: undefined }));
    return send(200, { posts });
  }
  if (p === '/api/posts' && req.method === 'POST') {
    const image = typeof body.image === 'string' && body.image.startsWith('data:image/jpeg') && body.image.length < 400000 ? body.image : null;
    const post = { id: crypto.randomUUID(), author: user, avatar: me.avatar, text: sanitizeText(body.text), image, likes: [], reports: 0, time: Date.now() };
    db.posts.push(post);
    if (db.posts.length > 500) db.posts.shift();
    persist();
    return send(200, { ok: true });
  }
  const m = p.match(/^\/api\/posts\/([\w-]+)\/(like|report)$/);
  if (m && req.method === 'POST') {
    const post = db.posts.find((x) => x.id === m[1]);
    if (!post) return send(404, { error: 'not_found' });
    if (m[2] === 'like') {
      const i = post.likes.indexOf(user);
      if (i >= 0) post.likes.splice(i, 1); else post.likes.push(user);
    } else { post.reports++; db.reports.push({ post: post.id, by: user, time: Date.now() }); }
    persist();
    return send(200, { ok: true });
  }
  if (p === '/api/block' && req.method === 'POST') {
    const target = String(body.username || '').toLowerCase();
    if (target && !me.blocked.includes(target)) me.blocked.push(target);
    persist(); live.changed(user);
    return send(200, { ok: true, blocked: me.blocked });
  }
  return send(404, { error: 'not_found' });
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', (c) => { size += c.length; if (size > MAX_BODY) { reject(new Error('too big')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => { try { resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {}); } catch (e) { reject(e); } });
    req.on('error', reject);
  });
}

// ---------- static files (production) ----------
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon' };
const zipped = new Map();
function serveStatic(req, res, url) {
  const dist = path.join(ROOT, 'dist');
  let file = path.normalize(path.join(dist, decodeURIComponent(url.pathname)));
  if (!file.startsWith(dist)) { res.writeHead(403); return res.end(); }
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(dist, 'index.html');
  if (!fs.existsSync(file)) { res.writeHead(500); return res.end('Run "npm run build" first, or use "npm run dev".'); }
  const ext = path.extname(file), stat = fs.statSync(file), head = { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': file.includes(`${path.sep}assets${path.sep}`) ? 'public, max-age=31536000, immutable' : 'no-cache' };
  // text is sent compressed (about a quarter of the size); each file is squeezed once and remembered
  if (['.js', '.css', '.html', '.svg', '.json'].includes(ext) && /\bgzip\b/.test(req.headers['accept-encoding'] || '')) {
    const key = `${file}|${stat.mtimeMs}`; let z = zipped.get(key);
    if (!z) { for (const k of zipped.keys()) if (k.startsWith(`${file}|`)) zipped.delete(k); z = zlib.gzipSync(fs.readFileSync(file)); zipped.set(key, z); }
    res.writeHead(200, { ...head, 'Content-Encoding': 'gzip', Vary: 'Accept-Encoding', 'Content-Length': z.length }); return res.end(z);
  }
  res.writeHead(200, head);
  fs.createReadStream(file).pipe(res);
}

let vite = null;
if (DEV) {
  const { createServer } = await import('vite');
  vite = await createServer({ root: ROOT, server: { middlewareMode: true, ...(process.env.LUMORA_NO_HMR ? { hmr: false, ws: false } : {}) }, appType: 'spa' });
}

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname.startsWith('/api/')) {
    api(req, res, url).catch((e) => { console.error(e); res.writeHead(500); res.end('{"error":"server"}'); });
  } else if (vite) vite.middlewares(req, res, () => { res.writeHead(404); res.end(); });
  else serveStatic(req, res, url);
}).listen(PORT, () => console.log(`Lumora Life running at http://localhost:${PORT}${DEV ? ' (dev)' : ''}`));
