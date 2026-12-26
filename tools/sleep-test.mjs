// Sleeping: the character lies in the bed, the screen goes black slowly, morning after 3 seconds.
import { chromium } from 'playwright-core';
import { ownTown } from './_town.mjs';
const OUT = process.argv[2] || 'tools/shots';
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errs = []; const addErr = (x) => { if (!/WebSocket|\[vite\]|409 \(Conflict/.test(x)) errs.push(x); };
p.on('pageerror', (e) => addErr(e.message)); p.on('console', (m) => { if (m.type() === 'error') addErr(m.text()); });
let fails = 0; const check = (n, ok, info = '') => { if (!ok) fails++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}${info ? '  — ' + info : ''}`); };
const wait = (ms) => p.waitForTimeout(ms), E = (f, a) => p.evaluate(f, a);
await ownTown(p); await p.goto(process.env.LUMORA_URL || 'http://localhost:5199'); await p.waitForSelector('.ob-card', { timeout: 60000 }); await p.click('.ob-actions .btn.primary');
const inputs = p.locator('.ob-card input'); await inputs.nth(0).fill('hd' + Math.random().toString().slice(2, 10)); await inputs.nth(1).fill('secret12'); await inputs.nth(2).fill('secret12');
await p.click('.ob-actions .btn.primary'); await p.waitForSelector('.code'); await p.click('.ob-actions .btn.primary');
for (let i = 0; i < 9 && !(await p.$('.hud')); i++) { await wait(700); if (await p.$('.hood')) await p.locator('.hood').nth(i % 4).click(); const inp = await p.$('.ob-card input:not([type=password])'); if (inp && (await inp.inputValue()).length < 2) await inp.fill('דנה'); await p.click('.ob-actions .btn.primary', { timeout: 3000 }).catch(() => {}); }
await p.waitForSelector('.hud', { timeout: 30000 }); await wait(2500); for (let i = 0; i < 3; i++) { await p.keyboard.press('Escape'); await wait(300); }
await E(() => { window.__lumora.ctx.goHome(); }); await wait(1800);
if (!(await E(() => !!window.__lumora.interior()))) { await p.keyboard.down('KeyS'); await wait(100); await p.keyboard.up('KeyS'); await E(() => import('/src/world/data.js').then((d) => { const l = window.__lumora, q = d.doorOf(d.homePlace(l.st().profile.home)); l.player.teleport(q.x + Math.sin(q.rot) * 5, q.z + Math.cos(q.rot) * 5, q.rot + Math.PI); l.cam.yaw = q.rot; })); await wait(500); await p.keyboard.down('KeyW'); for (let k = 0; k < 25 && !(await E(() => !!window.__lumora.interior())); k++) await wait(200); await p.keyboard.up('KeyW'); await wait(1200); }
check('inside a home with a bed', await E(() => !!window.__lumora.interior()?.bed));
await E(() => { const s = window.__lumora.st(); s.time.minutes = Math.floor(s.time.minutes / 1440) * 1440 + 22 * 60; s.needs.energy = 20; }); await wait(600);
const d0 = await E(() => Math.floor(window.__lumora.st().time.minutes / 1440)); const t0 = Date.now();
await E(() => window.__lumora.ctx.sleep()); await wait(450);
check('lying in the bed', await E(() => { const l = window.__lumora; return !!l.player.seat?.asleep && l.player.char.root.position.y > 0.4; })); await p.screenshot({ path: `${OUT}/sleep-1.png` });
const dark = () => E(() => +getComputedStyle(document.querySelector('.bed-night')).opacity); const a = await dark(); await wait(1000); const b = await dark(); await p.screenshot({ path: `${OUT}/sleep-2.png` }); await wait(700); const c = await dark();
check('the screen darkens slowly', a < 0.3 && b > a && c > b, [a, b, c].map((x) => x.toFixed(2)).join(' → '));
await p.waitForFunction(() => !window.__lumora.player.seat, null, { timeout: 5000 }); const took = Date.now() - t0;
const m = await E(() => { const s = window.__lumora.st(); return { day: Math.floor(s.time.minutes / 1440), h: Math.floor(s.time.minutes % 1440 / 60), min: Math.floor(s.time.minutes % 60), e: s.needs.energy }; });
check('next morning about 07:00, full energy', m.day === d0 + 1 && Math.abs(m.h * 60 + m.min - 420) < 25 && m.e > 95, JSON.stringify(m) + ` after ${took} ms`);
await wait(1200); await p.screenshot({ path: `${OUT}/sleep-3.png` }); check('awake and free', await E(() => !document.querySelector('.bed-night') && !document.body.classList.contains('asleep')));
check('no console errors', errs.length === 0, errs.slice(0, 3).join(' | ')); console.log(fails ? `${fails} FAIL` : 'ALL PASS'); await browser.close(); process.exit(fails ? 1 : 0);
