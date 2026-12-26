// Pet care close-ups and the hospital check-up. arg 3 = feed | play | groom | clinic
import { chromium } from 'playwright-core';
import { ownTown } from './_town.mjs';
const OUT = process.argv[2] || 'tools/shots', ONLY = process.argv[3] || 'feed';
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errs = []; const addErr = (x) => { if (!/WebSocket|\[vite\]|409 \(Conflict/.test(x)) errs.push(x); };
p.on('pageerror', (e) => addErr(e.message)); p.on('console', (m) => { if (m.type() === 'error' || m.text().includes('[icons]')) addErr(m.text()); });
let fails = 0; const check = (n, ok, info = '') => { if (!ok) fails++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}${info ? '  — ' + info : ''}`); };
const wait = (ms) => p.waitForTimeout(ms), E = (f, a) => p.evaluate(f, a);
const until = async (fn, ms = 15000, a) => { const t = Date.now(); while (Date.now() - t < ms) { if (await E(fn, a)) return true; await wait(120); } return false; };
await ownTown(p); await p.goto(process.env.LUMORA_URL || 'http://localhost:5199'); await p.waitForSelector('.ob-card', { timeout: 60000 }); await p.click('.ob-actions .btn.primary');
const inputs = p.locator('.ob-card input'); await inputs.nth(0).fill('pc' + Math.random().toString().slice(2, 10)); await inputs.nth(1).fill('secret12'); await inputs.nth(2).fill('secret12');
await p.click('.ob-actions .btn.primary'); await p.waitForSelector('.code'); await p.click('.ob-actions .btn.primary');
for (let i = 0; i < 9 && !(await p.$('.hud')); i++) { await wait(700); if (await p.$('.hood')) await p.locator('.hood').nth(i % 4).click(); const inp = await p.$('.ob-card input:not([type=password])'); if (inp && !(await inp.inputValue())) await inp.fill('דנה'); await p.locator('.ob-actions .btn.primary').first().click({ timeout: 3000 }).catch(() => {}); }
await p.waitForSelector('.hud', { timeout: 30000 }); await wait(1000); await p.click('.dialog .btn.primary', { timeout: 2000 }).catch(() => {}); await p.click('.tut-actions .btn.ghost', { timeout: 2000 }).catch(() => {});
await wait(900); for (let i = 0; i < 3; i++) { if (!(await E(() => !!document.querySelector('.backdrop')))) break; await p.keyboard.press('Escape'); await wait(300); }
const setTime = (wd, h, m = 2) => E(([wd, h, m]) => { const s = window.__lumora.st(); let d = Math.floor(s.time.minutes / 1440); do d++; while (d % 7 !== wd); s.time.minutes = d * 1440 + h * 60 + m; }, [wd, h, m]);
const S = (f) => E(`(()=>{const s=window.__lumora.st();return ${f}})()`);
const goIn = async (id) => { await E(async (id) => { const d = await import('/src/world/data.js'), l = window.__lumora, q = d.doorOf(d.placeById[id]); l.player.teleport(q.x + Math.sin(q.rot) * 4.5, q.z + Math.cos(q.rot) * 4.5, q.rot + Math.PI); }, id); await wait(500); await until(() => window.__lumora.zone()?.kind === 'door' || (window.__lumora.player.teleport(window.__lumora.player.pos.x + Math.sin(window.__lumora.player.rot) * 0.4, window.__lumora.player.pos.z + Math.cos(window.__lumora.player.rot) * 0.4, window.__lumora.player.rot), false), 5000); await p.keyboard.press('KeyE'); await p.keyboard.press('KeyE'); await until(() => !!window.__lumora.interior(), 3000); for (let i = 0; i < 6 && !(await E(() => !!window.__lumora.interior())); i++) { await E(() => { const l = window.__lumora; l.cam.yaw = l.player.rot + Math.PI; }); await p.keyboard.down('KeyW'); await wait(450); await p.keyboard.up('KeyW'); if (await E(() => window.__lumora.zone()?.kind === 'door')) { await p.keyboard.press('KeyE'); await wait(900); } } return until(() => !!window.__lumora.interior(), 4000); };
const care = () => E(async () => { const c = (await import('/src/ui/petplay.js')).careOpen(); return c ? { kind: c.kind, progress: c.progress, ended: c.ended, x: c.pet.x, eat: c.pet.eat } : null; });
const till = async (fn, ms = 20000) => { const t = Date.now(); while (Date.now() - t < ms) { if (fn(await care())) return true; await wait(120); } return false; };
const shot = (n) => p.screenshot({ path: `${OUT}/care-${n}.png` });
const btn = (txt) => p.locator('.pet-actions .btn', { hasText: txt }).first().click();
const bye = async (n) => { check(n + ' ends happily', await till((c) => c?.ended, 26000)); await wait(1300); await shot(n + '-end'); await p.click('.care-act'); await wait(500); check(n + ' closes', (await care()) === null && await E(() => !!document.querySelector('.pet-card2'))); };
if (ONLY !== 'clinic') {
  await E((k) => { const s = window.__lumora.st(); s.pets = [{ id: 'p1', type: k, name: 'Bobo', friendship: 30, hunger: 20, born: -9e4, wear: {} }]; s.activePet = 'p1'; Object.assign(s.inventory, { petfood: 1, petbrush: 1 }); }, ONLY === 'feed' ? 'dog' : ONLY === 'play' ? 'cat' : 'bunny'); await p.keyboard.press('KeyK'); await p.waitForSelector('.pet-card2');
}
if (ONLY === 'feed') {
  await btn(/האכל|Feed|אוכל/); await wait(900); await shot('feed-start'); await p.click('.care-act'); await wait(1300); await shot('feed-pour'); check('the pet walks to the bowl and eats', await till((c) => c.eat > 0.9)); await wait(900); await shot('feed-eat'); await bye('feed'); check('hunger went up by 40', await S('s.pets[0].hunger===60')); check('food was used', await S('!s.inventory.petfood'));
  await E(() => { window.__lumora.st().inventory.petcake = 1; }); await p.keyboard.press('Escape'); await wait(300); await p.keyboard.press('KeyK'); await wait(400); await btn(/האכל|Feed|אוכל/); await wait(600); await p.mouse.click(640, 400); await till((c) => c.eat > 0.9); await wait(800); await shot('cake-eat'); await p.keyboard.press('Escape'); await wait(400); check('Escape closes and the food still counts', (await care()) === null && await S('s.pets[0].hunger===100'));
}
if (ONLY === 'play') {
  await btn(/שחק|Play/); await wait(700); for (const x of [400, 850, 500, 900, 640]) { await p.mouse.move(x, 330, { steps: 6 }); await wait(500); } await shot('butterfly'); for (let i = 0; i < 9 && !(await care()).ended; i++) { await p.mouse.move(i % 2 ? 420 : 860, 350, { steps: 5 }); await wait(1500); } await bye('butterfly');
  for (const id of ['pettoy', 'petfrisbee']) { await E((id) => { const i = window.__lumora.st().inventory; delete i.pettoy; delete i.petfrisbee; i[id] = 1; }, id); await p.keyboard.press('Escape'); await wait(300); await p.keyboard.press('KeyK'); await wait(400); await btn(/שחק|Play/); await wait(800); for (let n = 0; n < 3; n++) { await p.mouse.click(n % 2 ? 330 : 950, 560); await wait(700); if (!n) await shot(id + '-fly'); await till((c) => c.progress >= (n + 1) / 3 - 0.01, 12000); await wait(900); } await bye(id); }
}
if (ONLY === 'groom') {
  await btn(/הברשה|Groom/); await wait(900); await p.mouse.move(640, 480); await p.mouse.down(); for (let i = 0; i < 26 && !(await care()).ended; i++) { await p.mouse.move(i % 2 ? 560 : 740, 400 + (i % 5) * 40, { steps: 8 }); await wait(150); if (i === 7) await shot('groom'); } await p.mouse.up(); await bye('groom'); check('friendship went up', await S('s.pets[0].friendship===36'));
}
if (ONLY === 'clinic') {
  await setTime(1, 11); await E(() => { const s = window.__lumora.st(); s.needs.energy = 20; }); check('inside the hospital', await goIn('hospital')); await wait(900); await E(() => { const l = window.__lumora, z = l.interior().zones.find((q) => q.kind === 'panel'); l.player.teleport(z.x, z.z, Math.PI); }); await wait(300); await p.keyboard.press('KeyE'); await p.waitForSelector('.quest .btn.primary'); await p.locator('.quest .btn.primary').first().click(); check('check-up starts', await until(() => window.__lumora.ctx.clinic.running, 2000));
  for (let i = 0; i < 4; i++) { check('step ' + (i + 1), await until((i) => window.__lumora.ctx.clinic.step === i, 9000, i)); await wait(i === 2 ? 2600 : 1700); await shot('clinic-' + i); } await p.waitForSelector('.clinic-ok', { timeout: 9000 }); await shot('clinic-res'); await p.click('.clinic-ok'); await wait(600); check('energy restored', await S('s.needs.energy>=78')); check('standing again and able to walk', await E(() => { const l = window.__lumora; return !l.player.seat && !l.ctx.clinic.running; })); const a = await E(() => window.__lumora.player.pos.z); await p.keyboard.down('KeyS'); await wait(700); await p.keyboard.up('KeyS'); check('walks away', Math.abs((await E(() => window.__lumora.player.pos.z)) - a) > 0.5);
}
check('no console errors', errs.length === 0, errs.slice(0, 4).join(' | '));
console.log(fails ? `${fails} FAIL` : 'ALL PASS'); await browser.close(); process.exit(fails ? 1 : 0);
