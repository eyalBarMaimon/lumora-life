// Other real players: a second player joins over the network, walks, talks, waves, drives and leaves, and the game shows it all.
// node tools/online-test.mjs [picture-prefix]
import { boot } from './_boot.mjs';
const HOST = new URL(process.env.LUMORA_URL || 'http://localhost:5199').origin;
const call = async (path, body, token, method = 'POST') => { const r = await fetch(HOST + '/api' + path, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: method === 'GET' ? undefined : JSON.stringify(body || {}) }); return { status: r.status, ...(await r.json().catch(() => ({}))) }; };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function guest(name) {
  const a = await call('/register', { username: name, password: 'secret12' }), got = [], ctl = new AbortController(), r = await fetch(HOST + '/api/live/stream', { headers: { Authorization: 'Bearer ' + a.token }, signal: ctl.signal });
  (async () => { try { const rd = r.body.getReader(), d = new TextDecoder(); let rest = ''; for (;;) { const { value, done } = await rd.read(); if (done) break; rest += d.decode(value, { stream: true }); const l = rest.split('\n'); rest = l.pop(); for (const q of l) if (q) got.push(JSON.parse(q)); } } catch { /* closed */ } })();
  const me = (b) => call('/live/me', { x: 0, y: 0, z: 0, r: 0, a: 'ground', v: 0, c: '', w: 'city', ...b }, a.token); return { name, got, token: a.token, me, say: (text) => call('/live/say', { text }, a.token), act: (to, act) => call('/live/do', { to, act }, a.token), stop: () => ctl.abort(), saw: async (f, ms = 6000) => { const t = Date.now(); while (Date.now() - t < ms) { const o = got.find(f); if (o) return o; await wait(100); } return null; } };
}
ok0((await call('/live/me', {}, 'nobody')).status === 401, 'strangers without an account are refused');
function ok0(c, t) { console.log(c ? 'ok  ' : 'FAIL', t); if (!c) process.exitCode = 1; }
const { p, ev, until, ok, shot, done } = await boot({ out: process.argv[2] && process.argv[2] !== '-' ? process.argv[2] : '' });
ok(await until(() => window.__lumora.online?.state === 'on', null, 15000), 'the game is connected');
const mine = await ev(() => window.__lumora.st().profile.username || JSON.parse(localStorage.getItem('lumora.session')).username), me = await ev(() => JSON.parse(localStorage.getItem('lumora.session')).username); void mine;
await p.keyboard.press('Escape'); const at = await ev(() => { const l = window.__lumora; return [l.player.pos.x, l.player.pos.y, l.player.pos.z, l.player.rot]; });
const tag = Math.random().toString().slice(2, 8), g = await guest('noa' + tag); const [x, y, z] = at;
await g.me({ x: x + 3, y, z: z + 1, r: -1.4, look: { hairColor: '#ff4fa3', evil: '<img src=x>' }, lvl: 7 });
ok(await until((n) => !!window.__lumora.online.people.get(n)?.c, g.name, 8000), 'the other player stands next to me'); await p.waitForTimeout(1500); await shot('near');
ok(!!(await g.saw((o) => o.in?.id === me)), 'and sees me'); ok(await ev((n) => !JSON.stringify(window.__lumora.online.people.get(n).look).includes('<'), g.name), 'only plain values in the clothes');
for (let i = 0; i < 12; i++) { await g.me({ x: x + 3 + i * 0.6, y, z: z + 1, r: 1.57 }); await wait(180); } await wait(900);
ok(await ev(([n, x]) => Math.abs(window.__lumora.online.people.get(n).x - x) < 0.4, [g.name, x + 9.6]), 'walks smoothly to the new place');
await g.me({ x: x + 2, y, z, r: -1.57 }); await wait(700); await p.keyboard.down('KeyS'); await wait(500); await p.keyboard.up('KeyS'); ok(!!(await g.saw((o) => o.m?.some((q) => q[0] === me))), 'my steps arrive on the other side');
ok((await g.say('שלום לכולם! הטלפון שלי 0501234567')).ok && (await until((n) => !!window.__lumora.online.people.get(n)?.bubble, g.name, 4000)), 'words over the head'); await shot('talk');
await ev(() => window.__lumora.online.open()); await p.waitForSelector('.on-log p'); const chat = await p.textContent('.on-log'); ok(chat.includes('שלום לכולם') && !chat.includes('0501234567'), 'the chat hides a phone number'); ok(!!(await p.$(`[data-person="${g.name}"]`)), 'the list shows who plays'); await shot('list');
await p.fill('[data-say]', 'היי! בואו לשחק'); await p.click('[data-send]'); ok(!!(await g.saw((o) => o.say?.[1] === 'היי! בואו לשחק')), 'my words arrive'); await p.keyboard.press('Escape');
await g.act(me, 'dance'); ok(await p.waitForSelector('.on-ask [data-yes]', { timeout: 5000 }).then(() => true, () => false), 'invited to dance'); await shot('ask'); await p.click('.on-ask [data-yes]').catch(() => {}); ok(await until(() => window.__lumora.player.dancing, null, 3000), 'dancing');
await g.act(me, 'friend'); await p.waitForTimeout(500); await p.click('.on-ask [data-yes]').catch(() => {}); ok(!!(await g.saw((o) => o.do?.[1] === 'friendyes')) && (await ev((n) => window.__lumora.st().friends.some((f) => f.username === n), g.name)), 'friends on both sides');
await g.me({ x: x + 6, y, z, r: 0, a: 'drive', v: 0, c: await ev(() => 'mini') }); await p.waitForTimeout(800); const car = await ev(async () => { const m = await import('/src/world/data.js'); return m.VEHICLES.map((v) => v.id); }); await g.me({ x: x + 6, y, z, r: 0, a: 'ground', v: 0, c: car[car.length - 1] + ':3190015' }); ok(await until((n) => !!window.__lumora.online.people.get(n)?.v, g.name, 5000), 'sits in a ' + car[car.length - 1]); await p.waitForTimeout(900); await shot('car');
await ev((n) => window.__lumora.online.join(n), g.name); await p.waitForTimeout(500); ok(await ev(([x, z]) => Math.hypot(window.__lumora.player.pos.x - x, window.__lumora.player.pos.z - z) < 3.5, [x + 6, z]), 'jump to a friend');
await g.me({ x: 0, y: 0, z: 0, w: 'sakura' }); ok(await until((n) => !window.__lumora.online.people.has(n), g.name, 4000), 'gone abroad: not here any more'); ok(await until((n) => window.__lumora.online.who.some((q) => q.id === n && q.w === 'sakura'), g.name, 4000), 'the list knows where');
await g.me({ x, y, z, w: 'city' }); await until((n) => window.__lumora.online.people.has(n), g.name, 4000); let slow = 0; for (let i = 0; i < 9; i++) if ((await g.say('a' + i)).status === 429) slow++; ok(slow > 0, 'too many messages are stopped');
ok((await g.act('nobody_here', 'wave')).status === 404 && (await g.act(me, 'hack')).status === 404, 'unknown people and actions are refused');
await ev((n) => window.__lumora.online.person(n), g.name); await p.waitForSelector('[data-do="block"]'); await shot('person'); await p.click('[data-do="block"]'); ok(await until((n) => !window.__lumora.online.people.has(n) && !window.__lumora.online.who.some((q) => q.id === n), g.name, 5000), 'blocked: gone from the street and the list');
const b = []; for (let i = 0; i < 12; i++) { const q = await guest('p' + i + 'q' + tag); b.push(q); await q.me({ x: x + (i % 4) * 2 - 3, y, z: z + 4 + Math.floor(i / 4) * 2, r: i, look: {}, a: i % 3 ? 'ground' : 'dance' }); } ok(await until(() => [...window.__lumora.online.people.values()].filter((q) => q.c).length >= 12, null, 15000), 'twelve players together'); await p.waitForTimeout(1500); await shot('party');
for (const q of b) q.stop(); ok(await until(() => window.__lumora.online.people.size === 0, null, 6000), 'everybody left'); g.stop();
await done();
