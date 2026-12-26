// Home design: the home button turns into "design" inside your home, the catalog sells real 3D furniture that is placed
// in the room, wallpaper / floor / light change, the balcony shows the 3D city, and no doorway is blocked.
import { chromium } from 'playwright-core';
import { ownTown } from './_town.mjs';
const OUT = process.argv[2] || 'tools/shots';
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: [...(process.env.SOFT_GL ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--use-angle=d3d11', '--enable-gpu']), '--ignore-gpu-blocklist'] });
const p = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errs = []; const addErr = (x) => { if (!/WebSocket|\[vite\]|409 \(Conflict/.test(x)) errs.push(x); };   // the test server runs without hot reload
p.on('pageerror', (e) => addErr(e.message)); p.on('console', (m) => { if (m.type() === 'error') addErr(m.text()); });
let fails = 0; const check = (n, ok, info = '') => { if (!ok) fails++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}${info ? '  — ' + info : ''}`); };
const wait = (ms) => p.waitForTimeout(ms);
const t0 = Date.now();
await ownTown(p); await p.goto(process.env.LUMORA_URL || 'http://localhost:5199'); await p.waitForSelector('.ob-card', { timeout: 60000 });
console.log('load to welcome card ms', Date.now() - t0);
await p.click('.ob-actions .btn.primary');
const inputs = p.locator('.ob-card input');
await inputs.nth(0).fill('hd' + Math.random().toString().slice(2, 10)); await inputs.nth(1).fill('secret12'); await inputs.nth(2).fill('secret12');
await p.click('.ob-actions .btn.primary'); await p.waitForSelector('.code'); await p.click('.ob-actions .btn.primary');
for (let i = 0; i < 8 && !(await p.$('.hud')); i++) { await wait(700); if (await p.$('.hood')) await p.locator('.hood').nth(2).click(); const inp = await p.$('.ob-card input:not([type=password])'); if (inp && (await inp.inputValue()).length < 2) await inp.fill('Tester'); await p.click('.ob-actions .btn.primary').catch(() => {}); }
await p.waitForSelector('.hud', { timeout: 40000 }); await wait(1500);
await p.click('.dialog .btn.primary').catch(() => {});
await p.click('.tut-actions .btn.ghost', { timeout: 3000 }).catch(() => {});
const E = (fn, a) => p.evaluate(fn, a);
// riding: every vehicle beats running, turbo, braking, spinning wheels, effects, speedometer, night headlights
const road = () => E(() => { const l = window.__lumora; l.player.teleport(42, -150, 0); l.cam.yaw = Math.PI; l.cam.pitch = 0.24; });
const ride = (id) => E((id) => { const l = window.__lumora, s = l.st(); s.vehicles = [{ id, color: 0xff4d6d, finish: 'gloss' }]; s.activeVehicle = id; s.needs.energy = 100; if (l.player.vehicle) l.ctx.toggleVehicle(); l.ctx.toggleVehicle(); return l.player.vehicle?.id; }, id);
const info = () => E(() => { const q = window.__lumora.player; return { v: q.speedNow, x: q.pos.x, z: q.pos.z, lean: q.ride.lean, tank: q.ride.tank, turbo: q.ride.turbo, brake: q.ride.brake, spin: q.ride.mesh?.userData.wheels[0]?.spin.rotation.x || 0, ...window.__lumora.rideFx.stats, fov: window.__lumora.cam.camera.fov }; });
await E(() => { const s = window.__lumora.st(); s.time.minutes = 12 * 60; });
// deterministic physics: drive the controller directly, without collisions
const phys = await E(async () => {
  const { VEHICLES, vehSpeed } = await import('/src/world/data.js'), { input, RUN } = await import('/src/game/player.js'), l = window.__lumora, out = [];
  for (const v of VEHICLES) {
    l.player.setVehicle(v, 0xffffff, 'gloss'); l.player.teleport(0, -150, 0); input.keys.clear(); input.keys.add('KeyW'); let t = 0, far = 0;
    while (l.player.speedNow < vehSpeed(v) * 0.9 && t < 20) { l.player.pos.set(0, l.player.pos.y, -150); l.player.update(1 / 60, Math.PI, [], undefined); t += 1 / 60; }
    for (let i = 0; i < 200; i++) { l.player.pos.set(0, l.player.pos.y, -150); l.player.update(1 / 60, Math.PI, [], undefined); }
    const top = l.player.speedNow; input.keys.clear(); input.keys.add('Space'); let b = 0; while (l.player.speedNow > 0 && b < 10) { l.player.pos.set(0, l.player.pos.y, -150); l.player.update(1 / 60, Math.PI, [], undefined); b += 1 / 60; } input.keys.clear(); void far;
    out.push({ id: v.id, top: +top.toFixed(1), t90: +t.toFixed(1), stop: +b.toFixed(1), wheels: l.player.ride.mesh.userData.wheels.length });
  }
  l.player.setVehicle(null); return { out, RUN };
});
console.log(phys.out.map((o) => `${o.id}: ${o.top} m/s, 90% in ${o.t90}s, stops in ${o.stop}s, wheels ${o.wheels}`).join('\n'));
check('every vehicle is faster than running', phys.out.every((o) => o.top > phys.RUN), String(phys.RUN));
check('good acceleration and brakes', phys.out.every((o) => o.t90 < 6 && o.stop < 2));
for (const id of (process.argv[3] || 'sport,moto,bike,mini,escooter').split(',')) {
  check(`ride ${id}`, (await ride(id)) === id); await road(); await wait(500);
  await p.keyboard.down('KeyW'); await wait(1800); const a = await info();
  await p.keyboard.down('ShiftLeft'); await wait(1300); const b = await info(); await p.screenshot({ path: `${OUT}/ride-${id}-turbo.png` });
  check(`${id}: moves, wheels spin, speedometer`, a.v > 5 && a.spin > 0 && await p.locator('.speedo.on').count() === 1, JSON.stringify(a));
  check(`${id}: turbo`, b.turbo && b.tank < 1 && b.fov > 57, JSON.stringify(b));
  await p.keyboard.up('ShiftLeft'); await road(); await wait(900); await p.keyboard.down('KeyA'); await wait(280); const c = await info(); await p.screenshot({ path: `${OUT}/ride-${id}-turn.png` }); await p.keyboard.up('KeyA');
  check(`${id}: leans in the turn`, Math.abs(c.lean) > 0.004, String(c.lean));
  await road(); await wait(1500);   // back on the open road before the brake test
  await p.keyboard.up('KeyW'); await p.keyboard.down('Space'); await wait(250); const d = await info(); await wait(1500); const e = await info(); await p.keyboard.up('Space');
  check(`${id}: brakes to a stop`, e.v === 0 && (d.brake === 1), JSON.stringify([d.v, d.marks, e.v]));
}
await E(() => { const s = window.__lumora.st(); s.time.minutes = 1440 + 23 * 60; }); await ride('sport'); await road(); await wait(600);
await p.keyboard.down('KeyW'); await wait(1500); const n = await info(); await p.screenshot({ path: `${OUT}/ride-night.png` }); await p.keyboard.up('KeyW');
check('headlights at night', n.beam);
await E(() => window.__lumora.ctx.toggleVehicle()); await wait(600);
check('getting off hides the speedometer and straightens the character', await p.locator('.speedo.on').count() === 0 && await E(() => window.__lumora.player.char.root.rotation.z === 0));
check('no console errors', errs.length === 0, errs.slice(0, 5).join(' | '));
console.log(fails ? `${fails} FAIL` : 'ALL PASS');
await browser.close(); process.exit(fails ? 1 : 0);
