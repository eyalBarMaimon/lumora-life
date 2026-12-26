// Catalog / eggs / pets test: sign up, open every store catalog, buy + care + hatch an egg, dress a pet, pet corner.
// Usage: npm run dev (other terminal), then node tools/catalog-test.mjs [outDir]
import { chromium } from 'playwright-core';
import { ownTown } from './_town.mjs';
import fs from 'node:fs';
const OUT = process.argv[2] || 'tools/shots'; fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: [...(process.env.SOFT_GL ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--use-angle=d3d11', '--enable-gpu']), '--ignore-gpu-blocklist'] });
const errors = []; let fails = 0;
const check = (n, ok, info = '') => { if (!ok) fails++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}${info ? '  — ' + info : ''}`); };
const p = await browser.newPage({ viewport: { width: 1366, height: 860 } });
p.on('console', (m) => { if ((m.type() === 'error' && !/WebSocket|\[?vite\]?/i.test(m.text())) || m.text().includes('[icons]') || m.text().includes('[thumbs]')) errors.push(m.text()); });
p.on('pageerror', (e) => /WebSocket/.test(e.message) || errors.push('PAGEERROR ' + e.message + '\n' + e.stack));
const wait = (ms) => p.waitForTimeout(ms);
const shot = (n) => p.screenshot({ path: `${OUT}/${n}.png` });
const E = (fn, a) => p.evaluate(fn, a);
const photosDone = async () => { for (let i = 0; i < 120; i++) { if (!(await E(() => [...document.querySelectorAll('.ph.loading')].filter((e) => { const r = e.getBoundingClientRect(); const x = r.left + r.width / 2, y = r.top + r.height / 2; return y > 0 && y < innerHeight && e.contains(document.elementFromPoint(x, y)); }).length))) return true; await wait(250); } return false; };
await ownTown(p); await p.goto(process.env.LUMORA_URL || 'http://localhost:5199');
await p.waitForSelector('.ob-card');
await p.click('.ob-actions .btn.primary');
const inputs = p.locator('.ob-card input');
await inputs.nth(0).fill('cat' + Date.now().toString().slice(-8)); await inputs.nth(1).fill('secret12'); await inputs.nth(2).fill('secret12');
await p.click('.ob-actions .btn.primary'); await p.waitForSelector('.code'); await p.click('.ob-actions .btn.primary');
for (let i = 0; i < 4; i++) { await p.waitForSelector('.steps'); if (i === 1) await p.fill('.ob-card input', 'Tester'); if (i === 2) await p.locator('.hood').nth(2).click(); await p.locator('.ob-actions .btn.primary').click(); await wait(300); }
await p.waitForSelector('.hud', { timeout: 40000 }); await wait(2000);
await p.click('.dialog .btn.primary').catch(() => {});
await E(() => { const l = window.__lumora; l.renderer.setPixelRatio(0.5); const s = l.st(); s.money = 50000; s.tutorialDone = true; });
const place = (id) => E((id) => { const l = window.__lumora; import('/src/world/data.js').then((d) => import('/src/ui/places.js').then((m) => m.openPlacePanel(d.placeById[id], 'main', l.ctx))); }, id);
for (const id of ['mall', 'boutique', 'dealer', 'cafe', 'market']) {
  await place(id); await wait(600); const ok = await photosDone();
  const n = await E(() => ({ cards: document.querySelectorAll('.pcard').length, failed: document.querySelectorAll('.ph.failed').length }));
  check(`${id}: catalog with photos`, ok && n.cards > 3 && !n.failed, JSON.stringify(n)); await shot('cat-' + id);
  if (id === 'dealer') { await p.locator('.pcard').nth(6).click(); await wait(300); await p.locator('.pdetail .sw').nth(6).click(); await wait(400); await photosDone(); await shot('cat-dealer-detail'); await p.locator('.pdetail .btn.primary').click(); await wait(300); check('vehicle bought', await E(() => window.__lumora.st().vehicles.length === 1)); }
  if (id === 'mall') { await p.locator('.pcard').nth(2).click(); await wait(500); await photosDone(); await shot('cat-mall-detail'); await p.locator('.pdetail .btn.primary').click(); await wait(500); }
  await E(() => document.querySelector('.panel .x')?.click()); await wait(200);
}
// pet shop tabs
await place('petshop'); await wait(500);
for (const [i, n] of [[0, 'eggs'], [1, 'adopt'], [2, 'wear'], [3, 'home'], [4, 'supplies']]) {
  await p.locator('.cat-tab').nth(i).click(); await wait(400); const ok = await photosDone();
  check(`petshop ${n}: photos`, ok && (await E(() => document.querySelectorAll('.pcard').length)) > 3); await shot('pet-' + n);
}
// buy furniture, wear, egg
await p.locator('.cat-tab').nth(3).click(); await wait(300);
for (const k of [0, 3, 4]) { await p.locator('.pcard').nth(k).click(); await wait(200); await p.locator('.pdetail .btn.primary').click(); await wait(300); }
await p.locator('.cat-tab').nth(0).click(); await wait(300);
await p.locator('.pcard').nth(2).click(); await wait(500); await photosDone(); await shot('pet-egg-detail');
await p.locator('.pdetail .btn.primary').click(); await wait(300);
await p.locator('.pcard').nth(0).click(); await wait(200); await p.locator('.pdetail .btn.primary').click(); await wait(300);
check('2 eggs bought', await E(() => window.__lumora.st().eggs.length === 2));
await E(() => document.querySelector('.panel .x')?.click());
// care: open nursery
await E(() => window.__lumora.ctx.openPets('eggs')); await wait(600); await photosDone(); await shot('nursery');
await p.locator('.egg-card').first().locator('.care-btn').nth(0).click(); await wait(600);
const pr = await E(() => window.__lumora.st().eggs[0].progress);
check('care raises hatching progress', pr > 0, pr.toFixed(1));
// fast-forward: lots of care
await E(async () => { const m = await import('/src/game/eggs.js'); const s = window.__lumora.st(); for (let k = 0; k < 40; k++) { s.time.minutes += 70; for (const id of ['warm', 'turn', 'clean', 'sing', 'hug']) m.careEgg(s.eggs[0], id); } });
await E(() => window.__lumora.ctx.openPets('eggs')); await wait(800); await photosDone(); await shot('nursery-ready');
await p.locator('.hatch-btn').first().click({ force: true }); await wait(800); await shot('hatching');
await wait(2400); await photosDone(); await shot('hatched');
await p.locator('.hatch-info .btn.primary').click(); await wait(600);
check('egg hatched into a pet', await E(() => window.__lumora.st().pets.length >= 1 && window.__lumora.st().eggs.length === 1));
await photosDone(); await shot('my-pets');
await p.locator('.pet-actions .btn', { hasText: /Dress|הלבשה/ }).first().click(); await wait(400);
await p.locator('.wear-opt').nth(1).click().catch(() => {}); await wait(600); await photosDone(); await shot('dress-up');
await E(() => document.querySelector('.panel .x')?.click());
// phone LumiShop
await E(() => window.__lumora.ctx.openPhone('shop')); await wait(500); await shot('phone-shop');
await E(() => document.querySelector('.panel .x')?.click());
// home pet corner
await E(() => { const l = window.__lumora; const s = l.st(); s.activePet = null; l.ctx.navigateToPlace; });
await E(() => window.__lumora.ctx.goHome()); for (let k = 0; k < 20 && !(await E(() => !!window.__lumora.interior())); k++) await wait(200);
if (!(await E(() => !!window.__lumora.interior()))) { await p.keyboard.press('KeyE'); } await wait(2500);
const inside = await E(() => !!window.__lumora.interior());
check('entered home', inside);
if (inside) { await E(() => { const l = window.__lumora; const z = l.interior().zones.find((z) => z.label === 'pets'); l.player.teleport(z.x + 1.5, z.z + 2.5, Math.PI); l.cam.yaw = Math.PI * 0.85; }); await wait(1500); await shot('home-pet-corner'); }
check('no console errors', errors.length === 0, errors.slice(0, 6).join('\n'));
await browser.close();
process.exit(fails ? 1 : 0);
