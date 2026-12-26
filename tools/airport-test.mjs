// A whole trip: ticket, passport, security, duty free, queue, seat, food cart, landing, the terminal abroad and the flight home.
// node tools/airport-test.mjs [picture-prefix]
import { chromium } from 'playwright-core';
import { ownTown } from './_town.mjs';
const pre = process.argv[2] || 'tools/shots/air';
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await browser.newPage({ viewport: { width: 1280, height: 800 } }); const errs = []; p.on('pageerror', (e) => /WebSocket/.test(e.message) || errs.push(e.message)); p.on('console', (m) => { if (/\[icons\]/.test(m.text()) || (m.type() === 'error' && !/WebSocket|vite|409/.test(m.text()))) errs.push(m.text()); });
await ownTown(p); await p.goto(process.env.LUMORA_URL || 'http://localhost:5199'); await p.waitForSelector('.ob-card', { timeout: 60000 }); await p.click('.ob-actions .btn.primary');
const inputs = p.locator('.ob-card input'); await inputs.nth(0).fill('ap' + Math.random().toString().slice(2, 10)); await inputs.nth(1).fill('secret12'); await inputs.nth(2).fill('secret12'); await p.click('.ob-actions .btn.primary'); await p.waitForSelector('.code'); await p.click('.ob-actions .btn.primary');
for (let i = 0; i < 9 && !(await p.$('.hud')); i++) { await p.waitForTimeout(700); if (await p.$('.hood')) await p.locator('.hood').nth(i % 4).click(); const inp = await p.$('.ob-card input:not([type=password])'); if (inp && (await inp.inputValue()).length < 2) await inp.fill('דנה'); await p.click('.ob-actions .btn.primary', { timeout: 3000 }).catch(() => {}); }
await p.waitForSelector('.hud', { timeout: 30000 }); await p.waitForTimeout(2000); for (let i = 0; i < 3; i++) { await p.keyboard.press('Escape'); await p.waitForTimeout(250); } await p.click('.tut-actions .btn.ghost', { timeout: 1500 }).catch(() => {});
await p.evaluate(() => { const s = window.__lumora.st(); s.tutorialDone = true; s.money = 2000; });
let fails = 0; const ok = (c, t) => { console.log(c ? 'ok  ' : 'FAIL', t); if (!c) fails++; return c; }; const ev = (f, a) => p.evaluate(f, a); const until = async (f, a, ms = 12000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(f, a)) return true; await p.waitForTimeout(150); } return false; };
const shot = async (n) => { await p.waitForTimeout(500); await p.screenshot({ path: `${pre}-${n}.png` }); }, tp = (x, z, r, yaw) => ev(([x, z, r, yaw]) => { const l = window.__lumora; l.player.teleport(-1600 + x, z, r); l.cam.yaw = yaw ?? r + Math.PI; l.cam.snap?.(l.player.pos); }, [x, z, r, yaw]);
const RX = await ev(() => window.__lumora.regions.travel('airport', { gate: 'city', params: {} }).then(() => window.__lumora.regions.current.root.position.x)); console.log('region x', RX);
const act = (re) => ev((re) => { const z = window.__lumora.regions.current.out.zones.find((q) => q.active && new RegExp(re, 'i').test(q.label?.en || '')); if (!z) return false; const r = z.act(); return r === false ? 'false' : true; }, re);
const at = (x, z, r) => ev(([x, z, r, RX]) => { const l = window.__lumora; l.player.teleport(RX + x, z, r); l.cam.yaw = r + Math.PI; l.cam.pitch = 0.28; l.cam.snap(l.player.pos); }, [x, z, r, RX]);
const key = async (k, ms) => { await p.keyboard.down(k); await p.waitForTimeout(ms); await p.keyboard.up(k); }, X = () => ev((RX) => { const q = window.__lumora.player.pos; return [q.x - RX, q.z]; }, RX);
// walk through the lane with the keyboard, from corner to corner
async function lane(name, pts) {
  await p.keyboard.down('KeyW'); let bad = null;
  for (const q of pts) { const t = Date.now(); let d = 9; while (Date.now() - t < 24000) { d = await ev(([RX, x, z]) => { const l = window.__lumora, a = x - (l.player.pos.x - RX), b = z - l.player.pos.z; l.cam.yaw = Math.atan2(a, b) + Math.PI; return Math.hypot(a, b); }, [RX, ...q]); if (d < 0.8) break; await p.waitForTimeout(50); } if (d >= 0.8) { bad = q; break; } }
  await p.keyboard.up('KeyW'); ok(!bad, `the lane ${name}` + (bad ? ` is blocked before ${bad} at ${await X()}` : ' leads all the way'));
}
async function walkAll() {
  await at(-41, 45, Math.PI); await lane('to the tickets', [[-41, 40], [-28, 40], [-28, 36], [-41, 36], [-41, 32], [-24, 32]]);
  await lane('to the passports', [[-23.4, 28.2], [-27, 28], [-45, 28], [-45, 40], [-62, 40], [-62, 36], [-49, 36], [-49, 32], [-62, 32], [-62, 26], [-61.5, 22], [-61.5, 19]]);
  await at(-61.5, 12, Math.PI); await lane('to security', [[-61.5, 5], [-48, 2.2], [-43.5, 2.2], [-43.5, 13.6], [-38.5, 13.6], [-38.5, 2.2], [-33.5, 2.2], [-33.5, 8], [-26.5, 8]]);
}
async function stages(id, dest, shots) {
  await p.waitForTimeout(700); if (shots) await shot(id + '-1tickets');
  await act('Join the queue'); ok(!(await ev(() => window.__lumora.player.seat)), 'no queue without a ticket'); await p.keyboard.press('Escape');
  await at(-53, 18.6, Math.PI); await key('KeyW', 1500); ok((await X())[1] > 15.8, 'the passport gate is closed');
  await act('Buy a flight ticket'); await p.waitForSelector('.fly-buy'); ok((await p.$$('[data-bag]')).length === 6, 'six suitcases to choose from'); await p.click(`[data-dest=${dest}]`); if (shots) await shot(id + '-1desk'); await p.click('.fly-buy'); await p.waitForSelector('.bpass'); await p.keyboard.press('Escape');
  await at(-46, 33, Math.PI); if (shots) await shot(id + '-2passport'); await act('Passport control'); await p.waitForSelector('[data-passport]'); await p.click('[data-passport]'); ok(await p.waitForSelector('.pp-pic img[src]', { timeout: 3000 }).catch(() => null), 'the passport shows a real photo'); await p.waitForTimeout(700); if (shots) await shot(id + '-2stamp'); await p.waitForTimeout(900);
  ok((await ev(() => window.__lumora.st().flight.step)) === 1, 'passport stamped'); await at(-53, 18.6, Math.PI); await p.waitForTimeout(500); await key('KeyW', 1600); ok((await X())[1] < 14.5, 'walked through passport control');
  await at(-32, 8, Math.PI / 2); if (shots) await shot(id + '-3security'); await at(-24.5, 11.4, Math.PI / 2); await act('Go through security'); ok(await until(() => window.__lumora.st().flight.step === 2 && !window.__lumora.regions.riding, null, 8000), 'security passed'); await p.waitForTimeout(500);
  await key('KeyW', 1500); ok((await X())[0] > -13, 'walked into the duty free', await X());
}
const part = process.env.PART || 'full';
if (part === 'full') {
await walkAll(); await stages('home', 'paradise', true);
for (const [n, x, z, r] of [['a', -9.5, 8, Math.PI / 2], ['b', 4, 38, Math.PI], ['c', 24, 38, Math.PI], ['d', 44, 38, Math.PI], ['e', 64, 38, Math.PI], ['f', 16, 30, 0], ['g', 52, 30, 0]]) { await at(x, z, r); await shot('duty-' + n); }
console.log('triangles', await ev(() => window.__lumora.renderer?.info.render.triangles ?? window.__lumora.r?.info.render.triangles));
for (const d of ['Perfume Garden', 'Chocolate Planet', 'Toy Cloud', 'Gifts of', 'Gadget Bay', 'Sunglasses', 'Jewellery', 'Fly in Style', 'Trip Market', 'Cloud Caf', 'Gelato Wings']) { await act(d); const c = await p.waitForSelector('.cat-grid', { timeout: 3000 }).catch(() => null); ok(!!c, `shop ${d}`); if (d === 'Perfume Garden' || d === 'Toy Cloud') { await shot('shop-' + d.slice(0, 3)); } await p.keyboard.press('Escape'); await p.waitForTimeout(150); }
}
const why = async () => { const f = () => ev(() => [window.__lumora.renderer.info.render.frame, document.querySelector('.fb-top b')?.textContent, window.__lumora.regions.id, document.querySelector('.panel')?.textContent.slice(0, 60)]); const a = await f(); await p.waitForTimeout(2000); console.log('      stuck:', JSON.stringify([a, await f()]), errs.slice(0, 3)); await shot('stuck'); return false; };
async function fly(to, arriveId, shots) {
  const gate = await ev(() => window.__lumora.st().flight.gate); await at([-61, -30.5, 0, 30.5, 61][gate - 1], -6, Math.PI); await p.waitForTimeout(900); if (shots) await shot('queue0');
  const zs = await ev((g) => { const z = window.__lumora.regions.current.out.zones.filter((q) => /Join the queue/.test(q.label?.en || '')); z[g - 1].act(); return z.length; }, gate); ok(zs === 5, 'five gates'); await p.waitForTimeout(3200); if (shots) await shot('queue1');
  ok(await until(() => window.__lumora.regions.id === 'flight' && !window.__lumora.regions.busy, null, 30000), 'on board'); await p.waitForTimeout(1500); if (shots) await shot('cabin');
  const T0 = await ev(() => document.querySelector('.fb-top b')?.textContent); ok(/\d[A-D]/.test(T0 || ''), 'told where to sit: ' + T0); if (shots) { await key('KeyW', 1800); await shot('arrows'); }
  await p.click('.fly-bar .btn'); await p.waitForTimeout(700); if (shots) await shot('waiting'); const w = await ev(() => document.querySelector('.fb-top b')?.textContent); console.log('     ', w);
  ok(await until(() => /המראה|Take-off/.test(document.querySelector('.fb-top b')?.textContent || ''), null, 40000), 'takes off when everybody sits');
  ok(await until(() => /העננים|clouds/.test(document.querySelector('.fb-top b')?.textContent || ''), null, 20000) || (await why()), 'in the clouds'); if (shots) { ok(await p.waitForSelector('[data-cart]', { timeout: 30000 }).catch(() => null), 'the cart comes and asks'); await shot('cart'); const m = await ev(() => window.__lumora.st().money); await p.click('[data-yes]'); await p.waitForSelector('.cat-grid'); await p.locator('.pcard').first().click(); await p.waitForTimeout(400); await shot('cartshop'); await p.click('.pdetail .btn.primary'); await p.waitForTimeout(400); ok((await ev(() => window.__lumora.st().money)) < m, 'bought food from the cart'); await p.keyboard.press('Escape'); await p.waitForTimeout(400); await p.keyboard.press('Escape'); await p.waitForTimeout(4500); await shot('cart2'); }
  await p.click('.fly-bar .btn'); ok(await until(() => window.__lumora.regions.id === 'arrivals' && !window.__lumora.regions.busy, null, 45000), 'landed, arrivals hall'); if (shots) await shot('arrivals'); await ev(() => window.__lumora.regions.current.arrivals.out()); ok(await until((id) => (id === 'city' ? !window.__lumora.regions.current : window.__lumora.regions.id === id) && !window.__lumora.regions.busy, arriveId, 20000), 'out in ' + arriveId); ok(await ev(() => !window.__lumora.st().flight), 'ticket used');
}
if (part === 'full') { await fly('paradise', 'paradise', true); await p.waitForTimeout(800); await shot('abroad'); } else { await ev(() => window.__lumora.regions.travel('paradise', { gate: 'air', params: {} })); await p.waitForTimeout(800);
ok(await act('Enter the airport terminal'), 'terminal door abroad'); ok(await until(() => window.__lumora.regions.id === 'terminal' && !window.__lumora.regions.busy, null, 20000), 'inside the terminal abroad'); await stages('abroad', 'airport', false); await at(-9.5, 8, Math.PI / 2); await shot('abroad-duty'); await fly('airport', 'city', false);
ok(await until(() => !window.__lumora.regions.current && !window.__lumora.regions.busy, null, 15000), 'back in the city'); }
ok(!errs.length, `no errors ${[...new Set(errs)].slice(0, 5).join(' | ').slice(0, 700)}`); console.log(fails ? `${fails} FAILED` : 'ALL PASS'); await browser.close(); process.exit(fails ? 1 : 0);
