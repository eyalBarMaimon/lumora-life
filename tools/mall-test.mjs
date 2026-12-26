// Lumora Mall checks: enter, two storeys, escalator ride, elevator ride, every store opens its own catalog, no errors.
import { chromium } from 'playwright-core';
import { ownTown } from './_town.mjs';
const OUT = process.argv[2] || 'tools/shots';
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: [...(process.env.SOFT_GL ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--use-angle=d3d11', '--enable-gpu']), '--ignore-gpu-blocklist'] });
const p = await browser.newPage({ viewport: { width: 1366, height: 860 } });
const errs = []; const addErr = (x) => { if (!/WebSocket|\[vite\]|409 \(Conflict/.test(x)) errs.push(x); };   // the test server runs without hot reload
p.on('pageerror', (e) => addErr(e.message)); p.on('console', (m) => { if (m.type() === 'error' || m.text().includes('[icons]')) addErr(m.text()); });
let fails = 0; const check = (n, ok, info = '') => { if (!ok) fails++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}${info ? '  — ' + info : ''}`); };
const wait = (ms) => p.waitForTimeout(ms);
await ownTown(p); await p.goto(process.env.LUMORA_URL || 'http://localhost:5199'); await p.waitForSelector('.ob-card');
await p.click('.ob-actions .btn.primary');
const inputs = p.locator('.ob-card input');
await inputs.nth(0).fill('ft' + Date.now().toString().slice(-8)); await inputs.nth(1).fill('secret12'); await inputs.nth(2).fill('secret12');
await p.click('.ob-actions .btn.primary'); await p.waitForSelector('.code'); await p.click('.ob-actions .btn.primary');
for (let i = 0; i < 8 && !(await p.$('.hud')); i++) { await wait(700); if (await p.$('.hood')) await p.locator('.hood').nth(2).click(); const inp = await p.$('.ob-card input:not([type=password])'); if (inp && (await inp.inputValue()).length < 2) await inp.fill('Tester'); const b = await p.$('.ob-actions .btn.primary'); if (b) await b.click(); }
await p.waitForSelector('.hud', { timeout: 40000 }); await wait(1500);
await p.click('.dialog .btn.primary').catch(() => {});
await p.click('.tut-actions .btn.ghost', { timeout: 3000 }).catch(() => {});   // skip the big tutorial card
const E = (fn, a) => p.evaluate(fn, a);
await E(() => { const l = window.__lumora; l.st().money = 5000; l.player.teleport(0, 30); });
await E(() => { const l = window.__lumora; const s = l.st(); s.money = 5000; s.time.minutes = s.time.minutes - (s.time.minutes % 1440) + 12 * 60; });
await E(() => import('/src/world/data.js').then((d) => { const l = window.__lumora, door = d.doorOf(d.placeById.mall); l.player.teleport(door.x + Math.sin(door.rot) * 3, door.z + Math.cos(door.rot) * 3, door.rot + Math.PI); l.cam.yaw = door.rot; }));
await wait(800); await p.keyboard.down('KeyW'); await wait(1600); await p.keyboard.up('KeyW'); await wait(2500);
const info = await E(() => { const i = window.__lumora.interior(); return i && { w: i.bounds.maxX - i.bounds.minX, zones: i.zones.filter((z) => z.place).length, stores: new Set(i.zones.filter((z) => z.place).map((z) => JSON.stringify(z.place.name))).size }; });
check('entered the mall (big two-storey building)', info && info.w >= 60, JSON.stringify(info));
check('mall has 30+ separate stores', info && info.stores >= 30, info && info.stores + ' stores');
await p.screenshot({ path: `${OUT}/mall-entrance.png` });
// escalator: stand at the bottom of the up escalator and walk onto it
await E(() => { const l = window.__lumora; l.player.teleport(3000 - 12, 7.6, Math.PI); l.cam.yaw = 0; l.cam.pitch = 0.25; });
const until = async (fn, ms = 60000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await E(fn)) return true; await wait(400); } return false; };
await wait(400); await p.keyboard.down('KeyW');
await until(() => window.__lumora.player.pos.y > 1.2, 30000);
const mid = await E(() => { const p = window.__lumora.player.pos; return { y: +p.y.toFixed(2), z: +p.z.toFixed(1) }; });
await p.screenshot({ path: `${OUT}/mall-escalator.png` });
await until(() => window.__lumora.player.pos.y > 4.9 && window.__lumora.player.pos.z < -10.2, 60000); await p.keyboard.up('KeyW');
const top = await E(() => { const p = window.__lumora.player.pos; return { y: +p.y.toFixed(2), z: +p.z.toFixed(1) }; });
check('escalator carries you up to the first floor', mid.y > 0.3 && top.y > 4.9 && top.z < -10, JSON.stringify({ mid, top }));
await E(() => { const l = window.__lumora; l.cam.yaw = 0; l.cam.pitch = 0.35; }); await wait(800);
await p.screenshot({ path: `${OUT}/mall-upper.png` });
// walk around the first floor without falling into the atrium
await E(() => { const l = window.__lumora; l.player.teleport(3000, -12, -Math.PI / 2); l.player.pos.y = 5; });
await wait(300); await E(() => { window.__lumora.cam.yaw = 0; }); await p.keyboard.down('KeyS'); await wait(1500); await p.keyboard.up('KeyS'); await wait(500);
check('gallery railing keeps you on the first floor', await E(() => window.__lumora.player.pos.y > 4.9), await E(() => JSON.stringify(window.__lumora.player.pos)));
// elevator: call it from the first floor, step in, ride down
await E(() => { const l = window.__lumora; l.player.teleport(3000 + 15.4, 0, -Math.PI / 2); l.player.pos.y = 5; l.cam.yaw = Math.PI / 2; });
await until(() => { const d = window.__lumora.interior().debug().lift; return d.y > 4.99 && !d.moving; }, 60000);
await p.keyboard.down('KeyW'); await until(() => window.__lumora.player.pos.x - 3000 < 13.4, 20000); await p.keyboard.up('KeyW');
await wait(800); await p.screenshot({ path: `${OUT}/mall-elevator.png` });
await until(() => window.__lumora.player.pos.y < 0.2, 60000);
const lift = await E(() => { const p = window.__lumora.player.pos; return { x: +(p.x - 3000).toFixed(1), y: +p.y.toFixed(2) }; });
check('elevator takes you down to the ground floor', lift.y < 0.2 && lift.x > 10.5 && lift.x < 14, JSON.stringify(lift));
// every store opens its own panel
const opened = await E(async () => {
  const pl = await import('/src/ui/places.js'); const l = window.__lumora, i = l.interior(); const seen = new Set(); let ok = 0, bad = [];
  for (const z of i.zones) { if (!z.place) continue; const k = JSON.stringify(z.place.name); if (seen.has(k)) continue; seen.add(k);
    try { pl.openPlacePanel(z.place, z.tab, l.ctx); if (document.querySelector('.panel')) ok++; else bad.push(k); } catch (e) { bad.push(k + ': ' + e.message); }
    document.querySelector('.panel .x')?.click(); await new Promise((r) => setTimeout(r, 60)); }
  return { ok, bad };
});
check('every store opens its catalog', opened.bad.length === 0, JSON.stringify(opened));
// views
for (const [n, x, y, z, yaw, pitch] of [['mall-foodcourt', -14, 0, 4, Math.PI / 2, 0.2], ['mall-atrium', 8, 5, 14, Math.PI + 0.5, 0.45], ['mall-shops', 10, 0, -9, 0, 0.15], ['in-style', -24, 0, -14.6, 0, 0.12], ['in-kicks', -16, 0, -14.6, 0, 0.12], ['in-jewel', 16, 0, -14.6, 0, 0.15], ['in-burger', -24.6, 0, -10.25, Math.PI / 2, 0.15], ['in-grocery', 24.6, 0, -2.75, -Math.PI / 2, 0.15]]) {
  await E(([x, y, z, yaw, pitch]) => { const l = window.__lumora; l.player.teleport(3000 + x, z, yaw + Math.PI); l.player.pos.y = y; l.cam.yaw = yaw; l.cam.pitch = pitch; }, [x, y, z, yaw, pitch]);
  await wait(1500); await p.screenshot({ path: `${OUT}/${n}.png` });
}
check('no console errors', errs.length === 0, errs.slice(0, 5).join(' | '));
await browser.close();
process.exit(fails ? 1 : 0);
