// sitting everywhere: node tools/seat-test.mjs [city,places,regions] [ids]
import { chromium } from 'playwright-core';
import { ownTown } from './_town.mjs';
const only = process.argv[2]?.split(',');
const errs = []; const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await browser.newPage({ viewport: { width: 1280, height: 800 } }); p.on('pageerror', (e) => (/WebSocket/.test(e.message) || errs.push(e.message))); p.on('console', (m) => { if (m.type() === 'error' && !/WebSocket|vite|409/.test(m.text())) console.log('ERR', m.text()); });
await ownTown(p); await p.goto(process.env.LUMORA_URL || 'http://localhost:5199'); await p.waitForSelector('.ob-card', { timeout: 60000 }); await p.click('.ob-actions .btn.primary');
const inputs = p.locator('.ob-card input'); await inputs.nth(0).fill('hd' + Math.random().toString().slice(2, 10)); await inputs.nth(1).fill('secret12'); await inputs.nth(2).fill('secret12');
await p.click('.ob-actions .btn.primary'); await p.waitForSelector('.code'); await p.click('.ob-actions .btn.primary');
for (let i = 0; i < 9 && !(await p.$('.hud')); i++) { await p.waitForTimeout(700); if (await p.$('.hood')) await p.locator('.hood').nth(i % 4).click(); const inp = await p.$('.ob-card input:not([type=password])'); if (inp && (await inp.inputValue()).length < 2) await inp.fill('דנה'); await p.click('.ob-actions .btn.primary', { timeout: 3000 }).catch(() => {}); }
await p.waitForSelector('.hud', { timeout: 30000 }); await p.waitForTimeout(2500); for (let i = 0; i < 3; i++) { await p.keyboard.press('Escape'); await p.waitForTimeout(250); } await p.click('.tut-actions .btn.ghost', { timeout: 1500 }).catch(() => {});
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
const ev = (f, a) => p.evaluate(f, a), wait = (ms) => p.waitForTimeout(ms);
const has = (k) => !only || only.includes(k);
// walk up to a seat from a free side, press E, check the pose, then walk away
async function trySeat(i, name) {
  const spot = await ev((i) => {
    const l = window.__lumora, it = l.interior(), src = it || l.regions.current?.out || l.city, q = src.seats[i], cs = src.colliders;
    const free = (x, z) => !cs.some((c) => (c.y0 === undefined || (q.y >= c.y0 - 0.5 && q.y < c.y1)) && (c.r !== undefined ? Math.hypot(x - c.x, z - c.z) < c.r + 0.34 : x > c.minX - 0.34 && x < c.maxX + 0.34 && z > c.minZ - 0.34 && z < c.maxZ + 0.34));
    for (let r = 0.5; r < 1.38; r += 0.12) for (let k = 0; k < 16; k++) { const a = q.rot + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI / 8, x = q.x + Math.sin(a) * r, z = q.z + Math.cos(a) * r; if (free(x, z)) { l.player.teleport(x, z, a + Math.PI, q.y + 0.3); return { x, z, q: { x: q.x, y: q.y, z: q.z, h: q.h, lie: q.lie } }; } }
    return null;
  }, i);
  if (!spot) return 'unreachable'; await wait(170);
  const kind = await ev(() => { const z = window.__lumora.zone(); return z?.seat ? 'zone seat' : z?.kind; }); if (kind !== 'sit') return 'other:' + kind;
  await p.keyboard.press('KeyE'); await wait(220);
  const r = await ev(() => { const l = window.__lumora, s = l.player.seat; return s && { x: l.player.pos.x, y: l.player.pos.y, z: l.player.pos.z, h: s.seatY, lie: s.lie }; });
  if (!r) return 'not seated'; if (Math.hypot(r.x - spot.q.x, r.z - spot.q.z) > 1.4 && !r.lie) return 'wrong place';
  await p.keyboard.down('KeyS'); for (let k = 0; k < 10 && (k < 1 || (await ev(() => !!window.__lumora.player.seat))); k++) await wait(110); await p.keyboard.up('KeyS');
  const up = await ev(() => { const l = window.__lumora; return { seated: !!l.player.seat, x: l.player.pos.x, z: l.player.pos.z }; });
  if (up.seated) return 'cannot stand up'; return Math.hypot(up.x - spot.x, up.z - spot.z) > 4 ? 'thrown away' : 'good';
}
async function sweep(name, max, min = 1) {
  const n = await ev(() => { const l = window.__lumora; return (l.interior()?.seats || l.regions.current?.out.seats || l.city.seats).length; });
  const res = {}; const step = Math.max(1, Math.floor(n / max)); for (let i = 0; i < n; i += step) { const r = await trySeat(i, name); (res[r] ||= []).push(i); }
  const wrong = ['not seated', 'wrong place', 'cannot stand up', 'thrown away'].filter((k) => res[k]);
  ok(n >= min && !wrong.length && (n < 1 || res.good?.length || res['other:zone seat']?.length), `${name}: ${n} seats ${Object.entries(res).map(([k, v]) => `${k} ${v.length}${k === 'good' ? '' : ' [' + v.slice(0, 6) + ']'}`).join(', ')}`);
}
if (has('city')) await sweep('city', 80, 60);
if (has('places')) for (const id of (process.argv[3] || 'mall,cafe,library,cinema,hospital,school,burger,pizza,cityhall,bank,bowling,hotel,surf,gelato,petshop,community').split(',')) {
  const found = await ev((id) => import('/src/world/data.js').then((d) => !!d.placeById[id]), id); if (!found) { console.log('-    no place', id); continue; }
  for (let k = 0; k < 4 && !(await ev(() => !!window.__lumora.interior())); k++) {
    await ev((id) => import('/src/world/data.js').then((d) => { const l = window.__lumora, q = d.doorOf(d.placeById[id]); l.st().time.minutes = (id === 'cinema' ? 18 : 11) * 60; l.player.teleport(q.x + Math.sin(q.rot) * 4.5, q.z + Math.cos(q.rot) * 4.5, q.rot + Math.PI); l.cam.yaw = q.rot; }), id); await wait(500);
    await p.keyboard.down('KeyW'); for (let j = 0; j < 14 && !(await ev(() => !!window.__lumora.interior())); j++) await wait(150); await p.keyboard.up('KeyW');
  } await wait(900);
  if (!(await ev(() => !!window.__lumora.interior()))) { ok(false, id + ' did not open'); continue; }
  await sweep(id, 14, 0); for (let k = 0; k < 5 && (await ev(() => !!window.__lumora.interior())); k++) { await ev(() => { const l = window.__lumora, z = l.interior().zones.find((q) => q.kind === 'exit'); l.player.teleport(z.x, z.z, 0, 0); }); await wait(450); await p.keyboard.press('KeyE'); await wait(1100); } await wait(500);
}
if (has('regions')) for (const id of (process.argv[3] || 'airport,paradise,metropolis,volcania,orienta').split(',')) { await ev((id) => window.__lumora.regions.travel(id, { params: {} }), id); await wait(700); await sweep('region ' + id, 16, 0); }
console.log(errs.length ? 'PAGE ERRORS ' + errs.slice(0, 5).join(' | ') : 'no page errors'); if (errs.length) bad++;
console.log(bad ? 'FAILED ' + bad : 'ALL PASS'); await browser.close(); process.exit(bad ? 1 : 0);
