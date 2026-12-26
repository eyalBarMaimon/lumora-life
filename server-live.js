// The online world: who is playing right now, where everybody stands, what they say. Nothing here is written to the disk.
// GET  /api/live/stream  one long answer, a JSON line for every piece of news   POST /api/live/me    where I am and what I do
// POST /api/live/say     words for the people around me                         POST /api/live/do    a wave, a dance, an invitation
const TICK = 200, NEAR = 45, QUIET = 25000, MAX = 200;
const num = (v, a, b) => { const n = Number(v); return Number.isFinite(n) ? Math.round(Math.max(a, Math.min(b, n)) * 100) / 100 : 0; };
const word = (v, n) => String(v ?? '').replace(/[^\w:#@.-]/g, '').slice(0, n);
const ACTS = ['wave', 'dance', 'hug', 'cheer', 'friend', 'invite', 'friendyes'];

// clothes and hair come from the other computer: only short, plain values pass
export function cleanLook(o, depth = 0) {
  if (!o || typeof o !== 'object' || Array.isArray(o)) return {}; const out = {};
  for (const [k, v] of Object.entries(o).slice(0, 60)) { if (!/^\w{1,24}$/.test(k) || k === '__proto__' || k === 'constructor') continue; if (v === null || typeof v === 'boolean') out[k] = v; else if (typeof v === 'number') out[k] = Number.isFinite(v) ? v : 0; else if (typeof v === 'string') out[k] = v.replace(/[^\w#.:-]/g, '').slice(0, 40); else if (depth < 2 && typeof v === 'object') out[k] = cleanLook(v, depth + 1); }
  return out;
}

export function createLive({ users, sanitize }) {
  const all = new Map();   // user name in small letters -> player
  const line = (q, o) => { if (q.res.writableEnded || q.res.destroyed) return; if (q.res.writableLength > 512 * 1024) return q.res.destroy(); q.res.write(JSON.stringify(o) + '\n'); };
  const blocked = (a, b) => users()[a.key]?.blocked?.includes(b.key) || users()[b.key]?.blocked?.includes(a.key);
  const sees = (a, b) => a !== b && a.w && a.w === b.w && !blocked(a, b);
  const card = (q) => ({ id: q.name, look: q.look, lvl: q.lvl, s: q.s, t: q.title });
  // who is new around me, who left
  const refresh = (q) => {
    for (const o of all.values()) { if (o === q) continue; const now = sees(q, o); for (const [a, b] of [[q, o], [o, q]]) { if (now && !a.seen.has(b.key)) { a.seen.add(b.key); line(a, { in: card(b) }); } else if (!now && a.seen.delete(b.key)) line(a, { out: b.name }); } }
  };
  const count = () => { for (const q of all.values()) line(q, { n: all.size, who: [...all.values()].filter((o) => o !== q && !blocked(q, o)).slice(0, 60).map((o) => ({ id: o.name, w: o.w, lvl: o.lvl })) }); };
  const leave = (q) => { if (all.get(q.key) !== q) return; all.delete(q.key); for (const o of all.values()) if (o.seen.delete(q.key)) line(o, { out: q.name }); count(); };
  const timer = setInterval(() => {
    const now = Date.now();
    for (const q of all.values()) { if (now - q.at > QUIET) { q.res.end(); leave(q); } }
    for (const q of all.values()) { const m = []; for (const k of q.seen) { const o = all.get(k); if (o?.fresh) m.push([o.name, ...o.s]); } if (m.length) line(q, { m }); }
    for (const q of all.values()) q.fresh = false;
  }, TICK); timer.unref?.();
  const beat = setInterval(() => { for (const q of all.values()) line(q, { hb: 1 }); }, 10000); beat.unref?.();

  return {
    get size() { return all.size; },
    async handle(p, req, res, body, name, send) {
      const key = name.toLowerCase(), q = all.get(key), post = req.method === 'POST';
      if (p === '/api/live/stream' && req.method === 'GET') {
        if (!q && all.size >= MAX) return send(503, { error: 'full' });
        if (q) { line(q, { bye: 'other' }); q.res.end(); leave(q); }
        res.writeHead(200, { 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no', Connection: 'keep-alive' });
        const me = { key, name, res, w: '', s: [0, 0, 0, 0, 'g', 0], look: {}, lvl: 1, title: '', at: Date.now(), seen: new Set(), fresh: false, said: [] }; all.set(key, me); res.on('close', () => leave(me)); line(me, { hi: name }); return count();
      }
      if (!q || !post) return send(q ? 404 : 409, { error: q ? 'not_found' : 'not_live' });
      q.at = Date.now();
      if (p === '/api/live/me') {
        q.s = [num(body.x, -9000, 9000), num(body.y, -50, 500), num(body.z, -9000, 9000), num(body.r, -7, 7), word(body.a, 12) || 'g', num(body.v, 0, 40), word(body.c, 40)]; q.fresh = true; const w = word(body.w, 60);
        if (body.look) { q.look = cleanLook(body.look); q.lvl = num(body.lvl, 1, 999); for (const o of all.values()) if (o.seen.has(key)) line(o, { in: card(q) }); }
        if (w !== q.w) { q.w = w; refresh(q); count(); } return send(200, { ok: true });
      }
      if (p === '/api/live/say') {
        const now = Date.now(); q.said = q.said.filter((t) => now - t < 10000); if (q.said.length >= 6) return send(429, { error: 'slow_down' }); q.said.push(now);
        const text = sanitize(body.text).replace(/\s+/g, ' ').trim().slice(0, 120); if (!text) return send(400, { error: 'empty' });
        for (const k of q.seen) { const o = all.get(k); if (o && Math.hypot(o.s[0] - q.s[0], o.s[2] - q.s[2]) < NEAR) line(o, { say: [q.name, text] }); } return send(200, { ok: true, text });
      }
      if (p === '/api/live/do') {
        const o = all.get(String(body.to || '').toLowerCase()), act = String(body.act || ''); if (!o || !ACTS.includes(act) || blocked(q, o)) return send(404, { error: 'not_here' });
        const now = Date.now(); q.did = (q.did || []).filter((t) => now - t < 10000); if (q.did.length >= 10) return send(429, { error: 'slow_down' }); q.did.push(now); line(o, { do: [q.name, act], w: q.w, s: q.s }); return send(200, { ok: true });
      }
      return send(404, { error: 'not_found' });
    },
    // somebody was blocked: they stop seeing each other at once
    changed(name) { const q = all.get(name.toLowerCase()); if (q) { refresh(q); count(); } },
  };
}
