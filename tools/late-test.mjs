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
const until = async (fn, ms = 15000, a) => { const t = Date.now(); while (Date.now() - t < ms) { if (await E(fn, a)) return true; await wait(300); } return false; };
const setJob = (id) => E((id) => { const s = window.__lumora.st(); s.jobs.current = id; s.jobs.schedule = s.jobs.schedule || {}; s.jobs.schedule[id] = { days: [0, 1, 2, 3, 4, 5, 6], hours: [0, 24], start: 0 }; s.needs.energy = 100; }, id);
const leaveIn = async () => { if (await E(() => !!window.__lumora.interior())) { await E(() => { const l = window.__lumora; l.player.teleport(3000, 4.5, 0); l.cam.yaw = 0; }); await wait(700); await p.keyboard.down('KeyS'); await until(() => !window.__lumora.interior(), 8000); await p.keyboard.up('KeyS'); await wait(700); } };
const enterPlace = async (id) => { await leaveIn(); for (let k = 0; k < 3; k++) { await E(([id, k]) => import('/src/world/data.js').then((d) => { const l = window.__lumora, door = d.doorOf(d.placeById[id]), r = 4 + k * 2; l.player.teleport(door.x + Math.sin(door.rot) * r, door.z + Math.cos(door.rot) * r, door.rot + Math.PI); l.cam.yaw = door.rot; }), [id, k]); await wait(1200); await p.keyboard.down('KeyW'); const ok = await until(() => !!window.__lumora.interior(), 6000); await p.keyboard.up('KeyW'); if (ok) { await wait(1200); return true; } } return false; };
// being late: a message from the workplace and 10 off the next salary, once
const set = (h, m = 0) => E(([h, m]) => { const s = window.__lumora.st(); s.time.minutes = s.time.minutes - (s.time.minutes % 1440) + h * 60 + m; }, [h, m]);
const late = () => E(() => { const s = window.__lumora.st(); return { fine: s.jobs.late?.fine || 0, msgs: (s.inbox || []).filter((m) => m.kind === 'late').length }; });
await set(8);
await E(() => { const s = window.__lumora.st(); s.jobs.current = 'burger_waiter'; s.jobs.schedule = { burger_waiter: { days: [0, 1, 2, 3, 4, 5, 6], hours: [10, 16], start: 0, from: 0 } }; s.needs.energy = 100; });
await set(9, 30); await wait(2500); check('before the shift: reminder only', (await late()).msgs === 0 && await E(() => window.__lumora.st().jobs.reminded > 0));
await set(10, 2); await wait(1500); check('a few minutes of grace', (await late()).msgs === 0);
await set(10, 20); await wait(2500); let l = await late(); check('late: message + 10 fine', l.msgs === 1 && l.fine === 10, JSON.stringify(l));
await wait(3000); check('only one message a day', (await late()).msgs === 1);
await E(async () => { const j = await import('/src/ui/jobs.js'), d = await import('/src/ui/dom.js'), s = window.__lumora.st(); d.openPanel({ title: 'הודעות', icon: 'mail', body: j.renderMessage(s.inbox.find((m) => m.kind === 'late'), window.__lumora.ctx, () => {}) }); }); await wait(700);
await p.screenshot({ path: `${OUT}/late-message.png` }); await p.keyboard.press('Escape'); await wait(400);
check('enter workplace', await enterPlace('burger'));
await E(() => window.__lumora.ctx.startShift('burger_waiter')); await wait(2500);
await E(() => { window.__lumora.st().time.minutes += 125; }); await wait(2000);
check('summary shows the late fine', await p.locator('.shift-sum .ss-fine').count() === 1);
await p.screenshot({ path: `${OUT}/late-summary.png` });
check('fine is paid once', (await late()).fine === 0);
await E(() => document.querySelector('.shift-sum .btn')?.click());
await E(() => { const s = window.__lumora.st(); s.time.minutes += 1440; }); await set(9, 50); await wait(1500);
await E(() => window.__lumora.ctx.startShift('burger_waiter')); await wait(1500); await set(10, 40); await wait(2000);
check('on time next day: no new message', (await late()).msgs === 1);
check('no console errors', errs.length === 0, errs.slice(0, 5).join(' | '));
console.log(fails ? `${fails} FAIL` : 'ALL PASS');
await browser.close(); process.exit(fails ? 1 : 0);
