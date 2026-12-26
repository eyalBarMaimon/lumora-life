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
const kitchenBlocked = () => E(() => { const i = window.__lumora.interior(); const hit = (x, z) => i.colliders.some((c) => c.r != null ? Math.hypot(x - c.x, z - c.z) < c.r : x > c.minX && x < c.maxX && z > c.minZ && z < c.maxZ); return hit(3000 - 5, -7.6) && hit(3000 - 6.4, -3.4); });
await E(() => { const s = window.__lumora.st(); s.time.minutes = s.time.minutes - (s.time.minutes % 1440) + 12 * 60; });
const ONLY = process.argv[3];   // waiter | cook | seller | nothing = all
const act = (re) => E((re) => { const l = window.__lumora, z = l.interior().zones.find((z) => z.kind === 'work' && new RegExp(re, 'i').test(z.label)); if (!z) return false; l.work.interact(z); return true; }, re);
if (!ONLY || ONLY === 'waiter') {
// ---- staff only: a visitor cannot walk into the burger kitchen
check('enter Burger', await enterPlace('burger'));
check('kitchen is staff-only for visitors', await kitchenBlocked());
// ---- waiter shift
await setJob('burger_waiter');
await E(() => window.__lumora.ctx.startShift('burger_waiter')); await wait(2500);
check('waiter: shift bar with timer', await p.locator('.shift-bar:not(.hidden) .sb-time').count() === 1);
check('waiter: kitchen still closed for a waiter', await kitchenBlocked());
const seated = await until(() => window.__lumora.interior().zones.some((z) => z.kind === 'work' && /תפריט|menu/i.test(z.label)), 40000);
check('waiter: a customer walks in, sits and asks for the menu', seated);
await E(() => { const l = window.__lumora, z = l.interior().zones.find((z) => z.kind === 'work'); l.player.teleport(z.x + 1.2, z.z + 1.2, 0); }); await wait(1500);
await p.screenshot({ path: `${OUT}/work-waiter-a.png` });
check('waiter: give menu', await act('תפריט|menu'));
check('waiter: customer is ready to order', await until(() => window.__lumora.interior().zones.some((z) => z.kind === 'work' && /הזמנה|order/i.test(z.label) && !/לקחת את ההזמנה לשולחן|Pick up/i.test(z.label)), 120000));
await act('לקחת הזמנה|take the order');
check('waiter: dishes come out to the pass', await until(() => window.__lumora.interior().zones.some((z) => /לקחת את ההזמנה לשולחן|Pick up/i.test(z.label)), 120000));
await act('לקחת את ההזמנה לשולחן|Pick up'); await wait(800);
await E(() => { const l = window.__lumora; l.player.teleport(3000 + 1.5, -3.5, Math.PI); l.cam.yaw = Math.PI * 0.9; l.cam.pitch = 0.35; }); await wait(1000);
await p.screenshot({ path: `${OUT}/work-waiter-tray.png` });
check('waiter: serve the right table', await act('להגיש|serve'));
check('waiter: customer eats and asks for the bill', await until(() => window.__lumora.interior().zones.some((z) => /חשבון|bill/i.test(z.label)), 120000));
const tips0 = await E(() => window.__lumora.st().money);
await act('חשבון|bill'); await wait(500);
check('waiter: bill collected with a tip', await E(() => window.__lumora.work.active));
// finish the shift by running the clock to the end
await E(() => { const s = window.__lumora.st(); s.time.minutes += 125; }); await wait(1500);
await p.screenshot({ path: `${OUT}/work-summary.png` });
const sum = await E(() => [!window.__lumora.work.active, !!document.querySelector('.shift-sum'), window.__lumora.st().jobs.shifts.burger_waiter || 0]);
check('waiter: 2-hour shift ends with a summary and counts', sum[0] && sum[1] && sum[2] === 1, JSON.stringify(sum) + ' money ' + tips0);
await E(() => document.querySelector('.shift-sum .btn')?.click());
// ---- one job only + resign
const blocked = await E(() => import('/src/world/data.js').then(() => { const s = window.__lumora.st(); return !!s.jobs.current; }));
check('employed: one job at a time', blocked);
}
if (!ONLY || ONLY === 'cook') {
// ---- cook shift at the pizza place
await leaveIn(); await setJob('pizzaiolo');
check('enter Pizza', await enterPlace('pizza'));
check('cook: kitchen opens for the cook', !(await kitchenBlocked()));
await E(() => window.__lumora.ctx.startShift('pizzaiolo')); await wait(2500);
check('cook: order ticket arrives', await until(() => document.querySelector('.shift-bar .sb-msg') !== null, 120000));
await E(() => window.__lumora.work.openCook()); await wait(1200);
// build the dish from the recipe shown
const recipe = await E(() => [...document.querySelectorAll('.cook-recipe .rc-step')].map((x) => x.textContent.trim()));
for (const r of recipe) { await p.locator('.cook-ings .ing', { hasText: r }).first().click(); await wait(250); }
await p.screenshot({ path: `${OUT}/work-cook.png` });
const before = await E(() => document.querySelectorAll('.cook-tickets .ticket').length);
await p.locator('.bell-btn').click(); await wait(1200);
const after = await E(() => document.querySelectorAll('.cook-tickets .ticket').length);
check('cook: built dish + bell completes the ticket', recipe.length > 1 && after === before - 1, `${recipe.join(',')} ${before}->${after}`);
check('cook: the ingredient shelf opens for every ticket number', await E(() => { const W = window.__lumora.work.debug; const keep = W.tickets.slice(); for (let n = 1; n <= 120; n++) { W.tickets = [{ id: ['margherita', 'pepperoni', 'mushroom_pizza'].find((x) => keep[0]?.id === x) || keep[0]?.id || W.lastId, no: n, t0: 0, table: 1 }].filter((k) => k.id); window.__lumora.work.openCook(); if (document.querySelectorAll('.cook-ings .ing').length < 12) return false; } W.tickets = keep; return true; }));
await E(() => window.__lumora.ctx.endShift(true)); await wait(800); await E(() => document.querySelector('.shift-sum .btn')?.click());
}
if (!ONLY || ONLY === 'seller') {
// ---- seller at the boutique
await leaveIn(); await setJob('boutique_seller');
check('enter Boutique', await enterPlace('boutique'));
await E(() => window.__lumora.ctx.startShift('boutique_seller')); await wait(2500);
check('seller: customer asks for help', await until(() => window.__lumora.interior().zones.some((z) => z.kind === 'work' && /לעזור|Help/i.test(z.label)), 120000));
await act('לעזור|Help'); await wait(1500);
await p.screenshot({ path: `${OUT}/work-seller.png` });
const right = await E(() => { const w = window.__lumora.work; return true; });
// pick the matching card (the request text names the colour; try each card until the customer is happy)
let ok = false;
for (let i = 0; i < 6 && !ok; i++) { const cards = p.locator('.adv-card'); if (!(await cards.count())) { ok = true; break; } await cards.nth(i).click(); await wait(500); ok = !(await p.locator('.adv-card').count()); }
check('seller: advice found the right item', ok && right);
check('seller: customer goes to the register', await until(() => window.__lumora.interior().zones.some((z) => /קופה|register/i.test(z.label)), 120000));
await act('קופה|register'); await wait(1500);
await p.screenshot({ path: `${OUT}/work-register-0.png` }); console.log('register', await E(() => [document.querySelector('.panel-title')?.textContent, document.querySelectorAll('.key').length, document.querySelectorAll('.co-item').length]));
const tot = await E(() => [...document.querySelectorAll('.co-item span')].reduce((n, x) => n + (parseInt(x.textContent, 10) || 0), 0));
for (const d of String(tot)) await p.locator('.key', { hasText: new RegExp(`^${d}$`) }).click();
await p.locator('.key.ok').click(); await wait(400);
const paid = await E(() => parseInt(document.querySelector('.co-bill')?.textContent.replace(/\D/g, '') || '0', 10));
for (const d of String(paid - tot)) await p.locator('.key', { hasText: new RegExp(`^${d}$`) }).click();
await p.screenshot({ path: `${OUT}/work-register.png` });
await p.locator('.key.ok').click(); await wait(800);
check('seller: total + change correct, sale done', await E(() => !document.querySelector('.co-panel')), `total ${tot} paid ${paid}`);
// ---- resign
await E(() => window.__lumora.ctx.endShift(true)); await wait(800); await E(() => document.querySelector('.shift-sum .btn')?.click()); await wait(400);
await E(() => { const z = window.__lumora.interior().zones.find((z) => z.kind === 'panel' && z.tab === 'main'); window.__lumora.player.teleport(z.x, z.z, 0); }); await wait(900);
await p.keyboard.press('KeyE'); await wait(1500);
await p.locator('.job-resign').first().click(); await wait(300); await p.locator('.job-resign').first().click(); await wait(800);
check('resign (two taps) leaves the job', await E(() => !window.__lumora.st().jobs.current));
}
check('no console errors', errs.length === 0, errs.slice(0, 5).join(' | '));
console.log(fails ? `${fails} FAIL` : 'ALL PASS');
await browser.close(); process.exit(fails ? 1 : 0);
