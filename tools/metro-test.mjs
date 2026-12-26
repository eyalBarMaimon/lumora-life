// The metro: ticket, gate, platform, ride through every station and under the sea, turn around at the end, exits.
// node tools/metro-test.mjs [picture-prefix]
import { chromium } from 'playwright-core';
import { ownTown } from './_town.mjs';
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await browser.newPage({ viewport: { width: 1280, height: 800 } }); const errs = []; p.on('pageerror', (e) => /WebSocket/.test(e.message) || errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/WebSocket|vite|409/.test(m.text())) errs.push(m.text()); });
await ownTown(p); await p.goto(process.env.LUMORA_URL || 'http://localhost:5199'); await p.waitForSelector('.ob-card', { timeout: 60000 }); await p.click('.ob-actions .btn.primary');
const inputs = p.locator('.ob-card input'); await inputs.nth(0).fill('mt' + Math.random().toString().slice(2, 10)); await inputs.nth(1).fill('secret12'); await inputs.nth(2).fill('secret12'); await p.click('.ob-actions .btn.primary'); await p.waitForSelector('.code'); await p.click('.ob-actions .btn.primary');
for (let i = 0; i < 9 && !(await p.$('.hud')); i++) { await p.waitForTimeout(700); if (await p.$('.hood')) await p.locator('.hood').nth(i % 4).click(); const inp = await p.$('.ob-card input:not([type=password])'); if (inp && (await inp.inputValue()).length < 2) await inp.fill('דנה'); await p.click('.ob-actions .btn.primary', { timeout: 3000 }).catch(() => {}); }
await p.waitForSelector('.hud', { timeout: 30000 }); await p.waitForTimeout(2500); for (let i = 0; i < 3; i++) { await p.keyboard.press('Escape'); await p.waitForTimeout(250); } await p.click('.tut-actions .btn.ghost', { timeout: 1500 }).catch(() => {}); await p.evaluate(() => { window.__lumora.st().tutorialDone = true; });
let fails = 0; const ok = (c, t) => { console.log(c ? 'ok  ' : 'FAIL', t); if (!c) fails++; };
const until = async (f, a, ms = 12000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await p.evaluate(f, a)) return true; await p.waitForTimeout(150); } return false; };
const ev = (f, a) => p.evaluate(f, a), R = (id) => until((id) => window.__lumora.regions.id === id && !window.__lumora.regions.busy, id, 15000);
const out = process.argv[2]; let sn = 0; const shot = async (n) => { if (out) await p.screenshot({ path: `${out}-${sn++}-${n}.png` }); };

const M = () => ev(() => { const l = window.__lumora, m = l.regions.current.metro, t = m.on(), q = l.player.pos; return { x: q.x + 1600, y: q.y, z: q.z, on: t ? { dir: t.dir, z: t.z, i: t.i, state: t.state, v: t.v, k: t.k } : null, seat: !!l.player.seat }; });
const act = async (re) => {
  const got = await ev((re) => {
    const l = window.__lumora, W = l.regions.current?.out || l.city, q = l.player.pos;
    const z = W.zones.filter((z) => z.active !== false && new RegExp(re, 'i').test(z.label?.en || z.id || '')).sort((a, b) => Math.hypot(a.x - q.x, a.z - q.z) - Math.hypot(b.x - q.x, b.z - q.z))[0];
    if (!z) return false; l.player.teleport(z.x, z.z, l.player.rot, 99); return true;
  }, re);
  if (!got) return false; await p.waitForTimeout(350); await p.keyboard.press('KeyE'); await p.waitForTimeout(300); return true;
};
const walkTo = async (x, z, ms = 9000) => {
  const t = Date.now(); let done = false; await p.keyboard.down('KeyW');
  while (Date.now() - t < ms && !done) { done = await ev(([x, z]) => { const l = window.__lumora, q = l.player.pos, dx = x - 1600 - q.x, dz = z - q.z; l.cam.yaw = Math.atan2(dx, dz) + Math.PI; l.cam.userT = 0; return Math.hypot(dx, dz) < 0.45; }, [x, z]); await p.waitForTimeout(30); }
  await p.keyboard.up('KeyW'); return done;
};
const key = async (k, ms) => { await p.keyboard.down(k); await p.waitForTimeout(ms); await p.keyboard.up(k); };
const Z = -310;   // Central Square

// the street entrances
const E = await ev(async () => { const d = await import('/src/world/data.js'); return d.PLACES.filter((q) => q.metro).map((q) => ({ id: q.id, m: q.metro, ...d.doorOf(q) })); });
ok(E.length === 8, 'eight entrances in the city');
const clash = await ev((E) => E.filter((e) => window.__lumora.city.colliders.some((c) => c.r === undefined && c.minX < e.x + 0.3 && c.maxX > e.x - 0.3 && c.minZ < e.z + 0.3 && c.maxZ > e.z - 0.3)).map((e) => e.id), E); ok(!clash.length, `entrances are free ${clash}`);
const e = E.find((q) => q.m === 'plaza'); await ev((e) => window.__lumora.player.teleport(e.x, e.z + 1, Math.PI), e); await p.waitForTimeout(500); await p.keyboard.press('KeyE');
ok(await R('metro'), 'the plaza entrance leads to the metro'); await p.waitForTimeout(1200); await shot('hall');
let m = await M(); ok(Math.abs(m.z - Z) < 25, 'arrived at Central Square');

// the free gate
const money = await ev(() => window.__lumora.st().money); ok(await walkTo(1, Z + 14), 'walk to the gate'); ok(await walkTo(1, Z + 9), 'the gate opens by itself'); ok(await ev((m) => window.__lumora.st().money === m, money), 'the metro is free'); await act('The metro is free');
await act('Look at the line map'); ok((await p.$$('.mt-stop')).length === 9 && (await p.$$('.mt-train')).length === 7, 'line map with nine stations and seven trains');
const tops = () => ev(() => [...document.querySelectorAll('.mt-train')].map((q) => q.style.top).join()), d0 = await tops(); await p.waitForTimeout(1500); ok(d0 !== (await tops()), 'trains move on the map'); await shot('map'); await p.keyboard.press('Escape'); await p.waitForTimeout(300);

// closed glass doors, then board on foot
await ev((Z) => window.__lumora.player.teleport(-1600 + 2.7, Z + 3.5, Math.PI / 2), Z);
ok(await until(() => !window.__lumora.regions.current.metro.trains.some((q) => q.dir === 1 && q.i === 1 && q.state === 'dwell'), null, 15000), 'the platform is empty');
await walkTo(5.6, Z + 3.5, 1200); m = await M(); ok(m.x < 4.6, `the glass doors are closed (${m.x.toFixed(1)})`);
ok(await until(() => window.__lumora.regions.current.metro.trains.some((q) => q.dir === 1 && q.i === 1 && q.state === 'dwell' && q.k > 0.8), null, 60000), 'a train arrived and opened its doors'); await shot('train');
await walkTo(6.8, Z + 3.5, 5000); m = await M(); ok(m.on?.dir === 1, 'walked into the train');
await act('Sit down'); m = await M(); ok(m.seat && !!m.on, 'sitting in the train'); await p.waitForTimeout(900); await shot('seat');
ok(await until(() => window.__lumora.regions.current.metro.on()?.v > 15, null, 25000), 'the train is moving fast'); await shot('tunnel'); m = await M(); ok(Math.abs(m.z - m.on.z) < 13.3 && Math.abs(m.x - 6.9) < 1.6, 'you move with it');
ok(await until(() => { const t = window.__lumora.regions.current.metro.on(); return t && t.i === 2 && t.k > 0.8; }, null, 25000), 'next station, doors open');
await key('KeyW', 250); m = await M(); ok(!m.seat, 'stood up'); if (!m.on) await walkTo(6.9, m.z, 1500);
ok(await until(() => window.__lumora.regions.current.metro.on()?.v > 12, null, 25000), 'drives on'); for (const k of ['KeyW', 'KeyA', 'KeyS', 'KeyD']) await key(k, 450);
m = await M(); ok(!!m.on && Math.abs(m.z - m.on.z) < 13.3 && Math.abs(m.x - 6.9) < 1.5 && m.y < 0.2, `walking around stays inside (${m.x.toFixed(1)})`);

// all the way, under the sea and around the end of the line
await ev(() => { window.__lumora.regions.current.metro.boost = 4; }); ok(await until(() => window.__lumora.regions.current.metro.on()?.i === 7, null, 40000), 'reached the airport station'); await ev(() => { window.__lumora.regions.current.metro.boost = 1; });
ok(await until(() => window.__lumora.player.pos.z > 300, null, 40000), 'under the sea'); await ev(() => { window.__lumora.cam.yaw = 1.9; window.__lumora.cam.userT = 0; }); await p.waitForTimeout(700); await shot('sea');
ok(await until(() => window.__lumora.regions.current.metro.on()?.i === 8, null, 30000), 'reached the Metropolis'); ok(await until(() => window.__lumora.regions.current.metro.on()?.dir === -1, null, 40000), 'the train turned around with you inside');
m = await M(); ok(Math.abs(m.x + 6.9) < 1.6 && Math.abs(m.z - m.on.z) < 13.3, 'still in place after the turn');
ok(await until(() => { const t = window.__lumora.regions.current.metro.on(); return t && t.i === 8 && t.state === 'dwell' && t.k > 0.9; }, null, 30000), 'back at the platform');
const door = await ev(() => { const l = window.__lumora, t = l.regions.current.metro.on(), dz = (l.player.pos.z - t.z) * t.dir, d = [-10.5, -3.5, 3.5, 10.5].sort((a, b) => Math.abs(a - dz) - Math.abs(b - dz))[0]; return t.z + d * t.dir; });
await walkTo(-6.6, door, 3000); await walkTo(-3.4, door, 3000); m = await M(); ok(!m.on && Math.abs(m.x) < 4.7, `got off the train (${m.x.toFixed(1)})`); await p.waitForTimeout(600); await shot('metropolis');

// exits
await act('Up to the street'); ok(await R('metropolis'), 'the escalator leads to the Metropolis'); await p.waitForTimeout(1500); await shot('street');
ok(await act('Down to the metro'), 'a metro entrance in the Metropolis'); ok(await R('metro'), 'back into the metro'); m = await M(); ok(Math.abs(m.z - 400) < 25, 'at the Metropolis station');
for (const q of [E[0], E[3], E[7]]) {
  if (!(await ev(() => window.__lumora.regions.current))) { await ev((q) => window.__lumora.regions.travel('metro', { gate: q.m, params: { at: q.m }, quiet: true }), q); await p.waitForTimeout(500); }
  await ev((q) => { const s = window.__lumora.regions.current.metro.stations.find((a) => a.id === q.m); window.__lumora.player.teleport(-1600, s.z + 16); }, q); await p.waitForTimeout(400); await act('Up to the street');
  const home = await until(() => !window.__lumora.regions.current && !window.__lumora.regions.busy, null, 15000), d = await ev((q) => Math.hypot(window.__lumora.player.pos.x - q.x, window.__lumora.player.pos.z - q.z), q); ok(home && d < 6, `exit of ${q.m} (${d.toFixed(1)} m)`);
}
ok(!errs.length, `no errors ${[...new Set(errs)].slice(0, 4).join(' | ')}`); console.log(fails ? `${fails} FAILED` : 'ALL PASS'); await browser.close(); process.exit(fails ? 1 : 0);
