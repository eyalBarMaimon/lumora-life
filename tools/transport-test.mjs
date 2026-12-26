// Taxi, sky cable and car parks. node tools/transport-test.mjs [picture-prefix] [taxi,cable,park]
import { chromium } from 'playwright-core';
import { ownTown } from './_town.mjs';
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await browser.newPage({ viewport: { width: 1280, height: 800 } }); const errs = []; p.on('pageerror', (e) => /WebSocket/.test(e.message) || errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/WebSocket|vite|409/.test(m.text())) errs.push(m.text()); });
await ownTown(p); await p.goto(process.env.LUMORA_URL || 'http://localhost:5199'); await p.waitForSelector('.ob-card', { timeout: 60000 }); await p.click('.ob-actions .btn.primary');
const inputs = p.locator('.ob-card input'); await inputs.nth(0).fill('tr' + Math.random().toString().slice(2, 10)); await inputs.nth(1).fill('secret12'); await inputs.nth(2).fill('secret12'); await p.click('.ob-actions .btn.primary'); await p.waitForSelector('.code'); await p.click('.ob-actions .btn.primary');
for (let i = 0; i < 9 && !(await p.$('.hud')); i++) { await p.waitForTimeout(700); if (await p.$('.hood')) await p.locator('.hood').nth(i % 4).click(); const inp = await p.$('.ob-card input:not([type=password])'); if (inp && (await inp.inputValue()).length < 2) await inp.fill('דנה'); await p.click('.ob-actions .btn.primary', { timeout: 3000 }).catch(() => {}); }
await p.waitForSelector('.hud', { timeout: 30000 }); await p.waitForTimeout(2500); for (let i = 0; i < 3; i++) { await p.keyboard.press('Escape'); await p.waitForTimeout(250); } await p.click('.tut-actions .btn.ghost', { timeout: 1500 }).catch(() => {}); await p.evaluate(() => { window.__lumora.st().tutorialDone = true; });
let fails = 0; const ok = (c, t) => { console.log(c ? 'ok  ' : 'FAIL', t); if (!c) fails++; };
const until = async (f, a, ms = 12000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await p.evaluate(f, a)) return true; await p.waitForTimeout(150); } return false; };
const ev = (f, a) => p.evaluate(f, a), R = (id) => until((id) => window.__lumora.regions.id === id && !window.__lumora.regions.busy, id, 15000);
const out = process.argv[2]; let sn = 0; const shot = async (n) => { if (out) await p.screenshot({ path: `${out}-${sn++}-${n}.png` }); };


const parts = (process.argv[3] || 'taxi,cable,park').split(',');
const press = async (k = 'KeyE') => { await p.keyboard.press(k); await p.waitForTimeout(350); };
const at = (x, z, r = 0) => ev(([x, z, r]) => window.__lumora.player.teleport(x, z, r), [x, z, r]);
await ev(() => { const s = window.__lumora.st(); s.money = 5000; });

if (parts.includes('taxi')) {
  await at(20, 50); await p.waitForTimeout(400); const m0 = await ev(() => window.__lumora.st().money);
  await ev(async () => { const d = await import('/src/world/data.js'), q = d.placeById.cinema, o = d.doorOf(q); window.__lumora.ctx.fastTravel({ x: o.x, z: o.z }, q); });
  ok(await until(() => window.__lumora.taxi.state === 'come'), 'the taxi is on its way'); await p.waitForTimeout(700); await shot('come');
  ok(await until(() => window.__lumora.taxi.state === 'wait', null, 45000), 'the taxi arrived ' + await ev(() => { const l = window.__lumora, c = l.taxi.car?.position; return `${l.taxi.state} ${c ? Math.hypot(c.x - l.player.pos.x, c.z - l.player.pos.z).toFixed(0) + ' m' : ''}`; })); await shot('wait'); ok(await ev((m) => window.__lumora.st().money === m, m0), 'nothing paid yet');
  await ev(() => { const l = window.__lumora, c = l.taxi.car.position; l.player.teleport(c.x + 3, c.z + 1, 0); }); await p.waitForTimeout(400); ok(await ev(() => window.__lumora.zone()?.id === 'taxi'), 'a prompt to get in'); await press();
  ok(await ev((m) => window.__lumora.taxi.riding && window.__lumora.st().money === m - 12, m0), 'in the taxi, paid 12'); await p.waitForTimeout(3500); await shot('ride');
  const a = await ev(() => ({ ...window.__lumora.player.pos })); await p.waitForTimeout(1200); const b = await ev(() => ({ ...window.__lumora.player.pos })); ok(Math.hypot(a.x - b.x, a.z - b.z) > 3, 'driving');
  ok(await until(() => !window.__lumora.taxi.riding, null, 60000), 'arrived'); const d = await ev(async () => { const m = await import('/src/world/data.js'), o = m.doorOf(m.placeById.cinema), q = window.__lumora.player.pos; return Math.hypot(o.x - q.x, o.z - q.z); }); ok(d < 32, `close to the cinema (${d.toFixed(0)} m)`); await p.waitForTimeout(500); await shot('arrived');
  // quick arrival
  await ev(async () => { const d = await import('/src/world/data.js'), q = d.placeById.library, o = d.doorOf(q); window.__lumora.ctx.fastTravel({ x: o.x, z: o.z }, q); }); ok(await until(() => window.__lumora.taxi.state === 'wait', null, 45000), 'second taxi'); await p.click('.taxi-bar .btn.primary'); await p.waitForTimeout(600); await p.click('.taxi-bar .btn'); ok(await until(async () => { const m = await import('/src/world/data.js'), o = m.doorOf(m.placeById.library), q = window.__lumora.player.pos; return !window.__lumora.taxi.riding && Math.hypot(o.x - q.x, o.z - q.z) < 7; }), 'arrive now goes to the door'); await p.waitForTimeout(800);
  // wave at one in the street, then cancel
  await ev(() => { const l = window.__lumora, t = l.transit.vehicles.find((v) => v.taxi); l.player.teleport(t.pos.x + t.dir.z * 3.6 + t.dir.x * 6, t.pos.z - t.dir.x * 3.6 + t.dir.z * 6, 0); }); ok(await until(() => window.__lumora.zone()?.id === 'taxi_hail', null, 6000), 'wave at a passing taxi'); await press(); ok(!!(await p.$('.panel, .map-panel, .mapwrap')), 'the map opens to choose a place'); await p.keyboard.press('Escape');
}
if (parts.includes('cable')) {
  const D = await ev(async () => { const m = await import('/src/world/data.js'); return ['cb_beach', 'cb_hills'].map((i) => m.doorOf(m.placeById[i])); });
  for (const [i, e] of D.entries()) {
    await at(e.x + Math.sin(e.rot) * 1, e.z + Math.cos(e.rot) * 1, e.rot + Math.PI); await ev((r) => { window.__lumora.cam.yaw = r + 0.5; }, e.rot); await p.waitForTimeout(900); await shot('station'); await press(); ok(!!(await p.waitForSelector('[data-cable]', { timeout: 4000 }).catch(() => null)), 'cable car desk'); await p.click('[data-cable]').catch(() => {});
    ok(await until(() => window.__lumora.cable.riding, null, 40000), 'stepped into a cabin'); await p.waitForTimeout(1500); await shot('cabin'); ok(await until(() => window.__lumora.player.pos.y > 38, null, 40000), 'high above the city'); await p.waitForTimeout(5000); await shot('view');
    ok(await until(() => !window.__lumora.cable.riding, null, 80000), 'landed'); const o = D[1 - i], d = await ev((o) => Math.hypot(window.__lumora.player.pos.x - o.x, window.__lumora.player.pos.z - o.z), o); ok(d < 4 && (await ev(() => window.__lumora.player.pos.y)) < 3, `at the other station (${d.toFixed(1)})`); await p.waitForTimeout(400);
  }
}
if (parts.includes('park')) {
  const e = await ev(async () => { const m = await import('/src/world/data.js'); return { ...m.doorOf(m.placeById.pk_garage), X: m.placeById.pk_garage.pos }; });
  await at(e.x, e.z + 1, Math.PI); await p.waitForTimeout(700); await press(); ok(!!(await p.waitForSelector('.pk [data-rent]', { timeout: 4000 }).catch(() => null)), 'car park desk'); await p.waitForTimeout(900); await shot('desk');
  const m0 = await ev(() => window.__lumora.st().money); await p.click('[data-rent=mini]'); await p.waitForTimeout(500); ok(await ev((m) => window.__lumora.st().vehicles.some((v) => v.id === 'mini' && v.rent && v.at?.lot === 'pk_garage'), m0), 'rented a car for the day'); await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  await ev((X) => { const l = window.__lumora; l.player.teleport(X[0] - 2, X[1] + 12, Math.PI); l.cam.yaw = 0.25; l.cam.pitch = 0.3; l.cam.targetDist = 13; }, e.X); await p.waitForTimeout(1200); await shot('garage');
  const c = await ev(() => window.__lumora.st().vehicles[0].at.slot); await at(e.X[0] - 8.5 + c * 3.4, e.X[1] - 0.9, Math.PI); await p.waitForTimeout(400); ok(await ev(() => window.__lumora.zone()?.id === 'veh'), 'walk up to the car'); await press(); ok(await ev(() => !!window.__lumora.player.vehicle && !window.__lumora.st().vehicles[0].at), 'driving it');
  await ev((X) => window.__lumora.player.teleport(X[0] - 7, X[1] + 20.5, Math.PI), e.X); await p.waitForTimeout(500); ok(await ev(() => window.__lumora.zone()?.id === 'wash'), 'car wash'); await press(); await p.waitForTimeout(1500); await shot('wash'); ok(await until(() => window.__lumora.st().vehicles[0].shine > 0, null, 8000), 'washed');
  await ev((X) => window.__lumora.player.teleport(X[0], X[1] + 4, 0), e.X); await p.waitForTimeout(500); ok(await ev(() => window.__lumora.zone()?.id === 'park'), 'a prompt to park'); await press(); ok(await ev(() => !window.__lumora.player.vehicle && window.__lumora.st().vehicles[0].at?.lot === 'pk_garage'), 'parked in a bay');
  await at(20, 60); await press('KeyV'); ok(await ev(() => !!window.__lumora.player.vehicle), 'V calls the vehicle'); await press('KeyV'); await p.waitForTimeout(300); ok(await ev(() => { const v = window.__lumora.st().vehicles[0]; return !window.__lumora.player.vehicle && Math.hypot(v.at.x - 20, v.at.z - 60) < 2; }), 'left in the street where you got off'); await p.waitForTimeout(400); await shot('street');
  await ev(() => { window.__lumora.st().vehicles[0].rent = -1; window.__lumora.parking.sync(); }); ok(await ev(() => window.__lumora.st().vehicles.length === 0), 'the rental goes back the next day');
  await ev(async () => { const l = window.__lumora, m = await import('/src/world/data.js'); l.st().vehicles.push({ id: 'jeep', color: 0x2ec4b6, finish: 'gloss' }, { id: 'bike', color: 0xff4d6d, finish: 'gloss' }); l.st().activeVehicle = 'jeep'; if (!m.PLACES.some((q) => q.home && q.id === l.st().profile.home)) l.st().profile.home = m.PLACES.find((q) => q.home).id; l.parking.sync(); const h = m.homePlace(l.st().profile.home), d = m.doorOf(h); l.player.teleport(d.x + Math.sin(d.rot) * 3, d.z + Math.cos(d.rot) * 3, d.rot); l.cam.yaw = d.rot; l.cam.targetDist = 12; }); await p.waitForTimeout(1200); await shot('home'); ok(await ev(() => { const l = window.__lumora; let n = 0; l.city.root.traverse((o) => { if (o.type === 'Group' && o.position.y === 0.04 && Math.hypot(o.position.x - l.player.pos.x, o.position.z - l.player.pos.z) < 26) n++; }); return n >= 2; }), 'your own vehicles stand by your home: ' + await ev(() => window.__lumora.st().profile.home));
}
ok(!errs.length, `no errors ${[...new Set(errs)].slice(0, 4).join(' | ')}`); console.log(fails ? `${fails} FAILED` : 'ALL PASS'); await browser.close(); process.exit(fails ? 1 : 0);
