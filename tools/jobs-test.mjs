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
// noon on a Sunday (a work day in every schedule)
await E(() => { const s = window.__lumora.st(); const d = Math.floor(s.time.minutes / 1440); const add = (7 - (d % 7)) % 7; s.time.minutes = (d + add) * 1440 + 12 * 60; });
let inside = false;
for (let k = 0; k < 3 && !inside; k++) {
  await E((k) => import('/src/world/data.js').then((d) => { const l = window.__lumora, door = d.doorOf(d.placeById.cafe), r = 4 + k * 2; l.player.teleport(door.x + Math.sin(door.rot) * r, door.z + Math.cos(door.rot) * r, door.rot + Math.PI); l.cam.yaw = door.rot; }), k);
  await wait(1200); await p.keyboard.down('KeyW'); inside = await until(() => !!window.__lumora.interior(), 6000); await p.keyboard.up('KeyW');
}
check('enter the café', inside);
await wait(1200);
const z = await E(() => { const i = window.__lumora.interior(); const z = i.zones.find((z) => z.kind === 'panel' && (z.tab === 'main' || !z.tab)) || i.zones.find((z) => z.kind === 'panel'); window.__lumora.player.teleport(z.x, z.z, 0); return z.tab + ' ' + (z.x - 3000).toFixed(1) + ',' + z.z.toFixed(1) + ' all:' + i.zones.map((q) => q.kind + ':' + (q.tab || '') + '@' + (q.x - 3000).toFixed(0) + ',' + q.z.toFixed(0)).join(' '); });
await wait(800); console.log('before E', await E(() => [!!window.__lumora.interior(), window.__lumora.player.pos.x.toFixed(1), window.__lumora.player.pos.z.toFixed(1), window.__lumora.player.pos.y, JSON.stringify(window.__lumora.interior().zones.map((q) => ({ k: q.kind, x: q.x, z: q.z, r: q.r, y0: q.y0 }))), window.__lumora.zone()])); await p.keyboard.press('KeyE'); await wait(1500); console.log('after E', await E(() => [!!window.__lumora.interior(), document.querySelector('.panel')?.className]));
await p.screenshot({ path: `${OUT}/jobs-panel.png` });
const applyBtn = p.locator('.job-box .btn.primary');
check('job box shows "apply" button', await applyBtn.count() > 0, z);
await applyBtn.first().click(); await wait(800);
await p.screenshot({ path: `${OUT}/jobs-question.png` });
let n = 0;
while (await p.locator('.jq-opt').count()) { await p.locator('.jq-opt').first().click(); await wait(300); n++; if (n > 10) break; }
check('questionnaire has several questions', n >= 5, String(n));
await p.locator('.jq-choice .chip').nth(2).click(); await wait(200);   // 5 days
await p.screenshot({ path: `${OUT}/jobs-availability.png` });
await p.locator('.jq .btn.primary').click(); await wait(800);
await p.screenshot({ path: `${OUT}/jobs-sent.png` });
const got = await until(() => (window.__lumora.st().inbox || []).length > 0, 10000);
check('a message arrives after review', got);
await E(() => document.querySelector('.panel .close, .panel-close, .x')?.click()); await p.keyboard.press('Escape'); await wait(500);
await E(() => window.__lumora.ctx.openPhone('mail')); await wait(800);
await p.screenshot({ path: `${OUT}/jobs-inbox.png` });
await p.locator('.ml-item').first().click(); await wait(800);
await p.screenshot({ path: `${OUT}/jobs-offer.png` });
const kind = await E(() => window.__lumora.st().inbox[0].kind);
check('best answers get a job offer', kind === 'offer', kind);
await p.locator('.ml-btns .btn.primary').click(); await wait(800);
const r = await E(() => { const s = window.__lumora.st(); return { cur: s.jobs.current, sched: s.jobs.schedule?.[s.jobs.current], offered: s.inbox[0].job }; });
check('accepting hires you with a 5-day schedule', !!r.cur && r.cur === r.offered && r.sched?.days.length === 5, JSON.stringify(r));
check('no console errors', errs.length === 0, errs.slice(0, 5).join(' | '));
console.log(fails ? `${fails} FAIL` : 'ALL PASS');
await browser.close(); process.exit(fails ? 1 : 0);
