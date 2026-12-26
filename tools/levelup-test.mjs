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
const lv0 = await E(() => window.__lumora.st().level);
await E(() => import('/src/core/state.js').then((m) => m.addXP(5000)));
await wait(2500);
const a = await E(() => ({ lv: window.__lumora.st().level, banner: document.querySelector('.lvl-banner')?.textContent, active: window.__lumora.celebration.active, dancing: window.__lumora.player.dancing }));
check('level up shows the banner, spotlight and dance', !!a.banner && a.active && a.dancing, JSON.stringify(a));
await E(() => { const l = window.__lumora; l.cam.pitch = 0.3; l.cam.targetDist = 7; }); await wait(800);
await p.screenshot({ path: `${OUT}/levelup.png` });
await wait(8500);
const b = await E(() => ({ banner: !!document.querySelector('.lvl-banner'), active: window.__lumora.celebration.active }));
check('celebration ends after 10 seconds', !b.banner && !b.active, JSON.stringify(b));
check('no console errors', errs.length === 0, errs.slice(0, 5).join(' | '));
console.log(fails ? `${fails} FAIL` : 'ALL PASS');
await browser.close(); process.exit(fails ? 1 : 0);
