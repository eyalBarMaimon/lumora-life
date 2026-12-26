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
const until = async (fn, ms = 15000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await E(fn)) return true; await wait(300); } return false; };
await E(() => { const s = window.__lumora.st(); s.money = 50000; s.time.minutes = s.time.minutes - (s.time.minutes % 1440) + 12 * 60; });
const outLabel = await E(() => document.querySelector('#btnHome').textContent);
// enter the home through its door
let inside = false;
for (let k = 0; k < 3 && !inside; k++) {
  await E((k) => import('/src/world/data.js').then((d) => { const l = window.__lumora, door = d.doorOf(d.placeById[l.st().profile.home]), r = 4 + k * 2; l.player.teleport(door.x + Math.sin(door.rot) * r, door.z + Math.cos(door.rot) * r, door.rot + Math.PI); l.cam.yaw = door.rot; }), k);
  await wait(1200); await p.keyboard.down('KeyW'); inside = await until(() => window.__lumora.ctx.inOwnHome(), 6000); await p.keyboard.up('KeyW');
}
check('enter own home', inside, errs.slice(0, 3).join(' | ')); if (!inside) { await p.screenshot({ path: `${OUT}/home-fail.png` }); console.log(await E(() => [window.__lumora.st().profile.home, !!window.__lumora.interior()])); process.exit(1); }
await wait(1200);
const inLabel = await E(() => document.querySelector('#btnHome').textContent);
check('home button becomes design button inside the home', inLabel !== outLabel, `${outLabel} → ${inLabel}`);
await E(() => { const l = window.__lumora; l.player.teleport(3000 + 2, 4, Math.PI); });
await wait(500);
await p.click('#btnHome'); await wait(1500);
check('design studio opens', !!(await p.$('.catalog')));
const cards = await p.locator('.catalog .pcard').count();
check('catalog shows many items', cards > 20, String(cards));
await wait(2500);
await p.screenshot({ path: `${OUT}/home-design-catalog.png` });
const n0 = await E(() => window.__lumora.interior().group.children.length);
// buy a sofa through the real buttons
await p.locator('.catalog .pcard').first().click(); await wait(600);
await p.screenshot({ path: `${OUT}/home-design-detail.png` });
await p.locator('.btn.primary', { hasText: /Buy|קנייה/ }).last().click(); await wait(2000);
const placed = await E(() => (window.__lumora.st().homeDecor.items || []).length);
check('bought item is placed in the home', placed === 1, String(placed));
// wallpaper + floor + light directly through the API the panel uses
await E(() => { const hd = window.__lumora.st().homeDecor; hd.wall = 0xffd6e8; hd.wallPattern = 'hearts'; hd.floor = 0xc08552; hd.floorKind = 'wood'; hd.light = 'pink'; window.__lumora.ctx.rebuildHome(); });
await wait(1500);
await p.keyboard.press('Escape').catch(() => {}); await E(() => document.querySelector('.panel .close, .panel-close')?.click()); await wait(500);
const r = await E(() => {
  const i = window.__lumora.interior();
  const hit = (x, z) => i.colliders.some((c) => c.r != null ? Math.hypot(x - c.x, z - c.z) < c.r : x > c.minX && x < c.maxX && z > c.minZ && z < c.maxZ);
  const blocked = (i.doors || []).filter((d) => { for (let k = -1.1; k <= 1.1; k += 0.2) for (const lat of [-0.3, 0, 0.3]) { if (Math.abs(k) < 0.25) continue; if (hit(3000 + d.x + (d.horiz ? lat : k), d.z + (d.horiz ? k : lat))) return true; } return false; });
  const front = [[0, 9.6], [0, 8.6], [0, 7.6]].some(([x, z]) => hit(3000 + x, z));
  const balcony = [[-11.8, 2.6], [-12.6, 2.6], [-13.4, 2.6], [-13.9, 2.6]].some(([x, z]) => hit(3000 + x, z));
  return { doors: i.doors.length, blocked: blocked.length, front, balcony };
});
check('no furniture blocks any doorway (rooms, front door, balcony)', r.doors >= 2 && !r.blocked && !r.front && !r.balcony, JSON.stringify(r));
await E(() => { const l = window.__lumora; l.player.teleport(3000 + 2, 4, Math.PI); l.cam.yaw = Math.PI * 0.85; l.cam.pitch = 0.4; l.cam.targetDist = 6; }); await wait(1500);
await p.screenshot({ path: `${OUT}/home-design-room.png` });
await E(() => { const l = window.__lumora; l.player.teleport(3000 - 14.8, 2.6, -Math.PI / 2); l.cam.yaw = Math.PI / 2; l.cam.pitch = 0.12; l.cam.targetDist = 4; }); await wait(2000);
await p.screenshot({ path: `${OUT}/home-balcony-view.png` });
await E(() => { const l = window.__lumora; l.player.teleport(3000 - 8, 4, -Math.PI / 2); l.cam.yaw = Math.PI / 2 + 0.3; l.cam.pitch = 0.25; l.cam.targetDist = 5; }); await wait(1500);
await p.screenshot({ path: `${OUT}/home-to-balcony.png` });
// my furniture tab: store and place back
await p.click('#btnHome'); await wait(800);
await p.locator('.cat-tab', { hasText: /My furniture|הרהיטים שלי/ }).click(); await wait(800);
await p.screenshot({ path: `${OUT}/home-design-mine.png` });
await p.locator('.hd-row .btn', { hasText: /Store|אחסון/ }).first().click(); await wait(800);
const st1 = await E(() => { const hd = window.__lumora.st().homeDecor; return [hd.items.length, hd.stash.length]; });
await p.locator('.hd-row .btn', { hasText: /Place|הצבה/ }).first().click(); await wait(800);
const st2 = await E(() => { const hd = window.__lumora.st().homeDecor; return [hd.items.length, hd.stash.length]; });
check('store and place back from "My furniture"', st1[0] === 0 && st1[1] === 1 && st2[0] === 1 && st2[1] === 0, JSON.stringify([st1, st2]));
check('no console errors', errs.length === 0, errs.slice(0, 5).join(' | '));
console.log(fails ? `${fails} FAIL` : 'ALL PASS');
await browser.close();
process.exit(fails ? 1 : 0);
