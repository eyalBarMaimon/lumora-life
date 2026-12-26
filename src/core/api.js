// Account + cloud-save layer.
import { store } from './storage.js';
// Uses the game server (server.js) when reachable: real accounts, cloud saves shared between devices.
// Falls back to an offline adapter (this browser only) with PBKDF2-hashed passwords if no server answers.
const TOKEN_KEY = 'lumora.session';

class ServerAdapter {
  constructor() { this.mode = 'cloud'; this.session = JSON.parse(store.getItem(TOKEN_KEY) || 'null'); }
  async req(path, method = 'GET', body) {
    const json = body ? JSON.stringify(body) : undefined;
    const r = await fetch('/api' + path, {
      method, headers: { 'Content-Type': 'application/json', ...(this.session ? { Authorization: 'Bearer ' + this.session.token } : {}) },
      body: json, keepalive: !!json && json.length < 60000,   // a save still lands if the page reloads for an update
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(data.error || 'network');
    return data;
  }
  setSession(s) { this.session = s; if (s) store.setItem(TOKEN_KEY, JSON.stringify(s)); else store.removeItem(TOKEN_KEY); }
  async register(username, password, avatar) { const d = await this.req('/register', 'POST', { username, password, avatar }); this.setSession({ token: d.token, username: d.username }); return d; }
  async login(username, password) { const d = await this.req('/login', 'POST', { username, password }); this.setSession({ token: d.token, username: d.username }); return d; }
  async recover(username, recoveryCode, newPassword) { const d = await this.req('/recover', 'POST', { username, recoveryCode, newPassword }); this.setSession({ token: d.token, username: d.username }); return d; }
  async logout() { try { await this.req('/logout', 'POST', {}); } catch { /* ignore */ } this.setSession(null); }
  async load() { return (await this.req('/save')).save; }
  async save(save) { return this.req('/save', 'PUT', { save }); }
  async posts() { return (await this.req('/posts')).posts; }
  async post(text, image) { return this.req('/posts', 'POST', { text, image }); }
  async like(id) { return this.req(`/posts/${id}/like`, 'POST', {}); }
  async report(id) { return this.req(`/posts/${id}/report`, 'POST', {}); }
  async block(username) { return this.req('/block', 'POST', { username }); }
  async user(name) { try { return await this.req('/users/' + encodeURIComponent(name)); } catch { return null; } }
  async homes() { return (await this.req('/homes')).homes; }
  async claimHome(id) { try { return { ok: true, homes: (await this.req('/homes/claim', 'POST', { id })).homes }; } catch (e) { return { ok: false, error: e.message }; } }
}

// ---- Offline fallback (stores in this browser only) ----
const LKEY = 'lumora.local.db';
const ldb = () => JSON.parse(store.getItem(LKEY) || '{"users":{},"posts":[]}');
const lput = (d) => store.setItem(LKEY, JSON.stringify(d));
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
async function pbkdf2(secret, saltHex) {
  const salt = saltHex ? Uint8Array.from(saltHex.match(/../g).map((h) => parseInt(h, 16))) : crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: 150000, hash: 'SHA-256' }, key, 256);
  return { salt: hex(salt), hash: hex(bits) };
}
const sanitize = (t) => String(t || '').slice(0, 280).replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '***').replace(/(\+?\d[\d\s-]{6,}\d)/g, '***').replace(/https?:\/\/\S+/gi, '***');

class LocalAdapter {
  constructor() { this.mode = 'local'; this.session = JSON.parse(store.getItem(TOKEN_KEY) || 'null'); }
  setSession(s) { this.session = s; if (s) store.setItem(TOKEN_KEY, JSON.stringify(s)); else store.removeItem(TOKEN_KEY); }
  async register(username, password, avatar) {
    if (!/^[\p{L}\p{N}_]{3,16}$/u.test(username)) throw new Error('bad_username');
    if (password.length < 6) throw new Error('weak_password');
    const d = ldb(); const key = username.toLowerCase();
    if (d.users[key]) throw new Error('user_exists');
    const recoveryCode = hex(crypto.getRandomValues(new Uint8Array(5))).toUpperCase().match(/.{1,5}/g).join('-');
    d.users[key] = { username, pass: await pbkdf2(password), recovery: await pbkdf2(recoveryCode.replace(/-/g, '')), save: null, avatar, blocked: [] };
    lput(d); this.setSession({ token: 'local', username });
    return { username, recoveryCode };
  }
  async login(username, password) {
    const u = ldb().users[username.trim().toLowerCase()];
    if (!u || (await pbkdf2(password, u.pass.salt)).hash !== u.pass.hash) throw new Error('bad_login');
    this.setSession({ token: 'local', username: u.username }); return { username: u.username };
  }
  async recover(username, code, newPassword) {
    const d = ldb(); const u = d.users[username.trim().toLowerCase()];
    if (!u || (await pbkdf2(code.replace(/[-\s]/g, '').toUpperCase(), u.recovery.salt)).hash !== u.recovery.hash) throw new Error('bad_recovery');
    if (newPassword.length < 6) throw new Error('weak_password');
    u.pass = await pbkdf2(newPassword); lput(d); this.setSession({ token: 'local', username: u.username }); return { username: u.username };
  }
  me() { const d = ldb(); return [d, d.users[this.session.username.toLowerCase()]]; }
  async logout() { this.setSession(null); }
  async load() { return this.me()[1]?.save || null; }
  async save(save) { const [d, u] = this.me(); u.save = save; u.avatar = save?.profile?.avatar; lput(d); return { ok: true }; }
  async posts() {
    const [d, u] = this.me();
    return d.posts.filter((p) => !u.blocked.includes(p.author.toLowerCase())).slice(-60).reverse()
      .map((p) => ({ ...p, liked: p.likes.includes(u.username), likes: p.likes.length }));
  }
  async post(text, image) { const [d, u] = this.me(); d.posts.push({ id: crypto.randomUUID(), author: u.username, avatar: u.avatar, text: sanitize(text), image, likes: [], time: Date.now() }); if (d.posts.length > 100) d.posts.shift(); lput(d); }
  async like(id) { const [d, u] = this.me(); const p = d.posts.find((x) => x.id === id); if (p) { const i = p.likes.indexOf(u.username); if (i >= 0) p.likes.splice(i, 1); else p.likes.push(u.username); } lput(d); }
  async report(id) { const d = ldb(); d.posts = d.posts.filter((x) => x.id !== id); lput(d); }
  async block(name) { const [d, u] = this.me(); if (!u.blocked.includes(name.toLowerCase())) u.blocked.push(name.toLowerCase()); lput(d); }
  async homes() { return ldb().homes || {}; }
  async claimHome(id) {
    const [d, u] = this.me(); d.homes = d.homes || {};
    const o = d.homes[id]; if (o && o.toLowerCase() !== u.username.toLowerCase()) return { ok: false, error: 'home_taken' };
    for (const [k, v] of Object.entries(d.homes)) if (v.toLowerCase() === u.username.toLowerCase()) delete d.homes[k];
    d.homes[id] = u.username; lput(d); return { ok: true, homes: d.homes };
  }
  async user(name) { const u = ldb().users[name.toLowerCase()]; return u ? { username: u.username, avatar: u.avatar, level: u.save?.level || 1 } : null; }
}

export let api = null;
export async function initApi() {
  try {
    const r = await fetch('/api/health', { signal: AbortSignal.timeout(2500) });
    if (r.ok && (await r.json()).ok) { api = new ServerAdapter(); return api; }
  } catch { /* no server */ }
  api = new LocalAdapter();
  return api;
}
