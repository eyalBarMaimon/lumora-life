// The plaza festival and the stage shows. arg 3 = part: stalls | games | shows
import { chromium } from 'playwright-core';
import { ownTown } from './_town.mjs';
const OUT = process.argv[2] || 'tools/shots', ONLY = process.argv[3] || 'stalls';
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errs = []; const addErr = (x) => { if (!/WebSocket|\[vite\]|409 \(Conflict/.test(x)) errs.push(x); };
p.on('pageerror', (e) => addErr(e.message)); p.on('console', (m) => { if (m.type() === 'error' || m.text().includes('[icons]')) addErr(m.text()); });
let fails = 0; const check = (n, ok, info = '') => { if (!ok) fails++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}${info ? '  — ' + info : ''}`); };
const wait = (ms) => p.waitForTimeout(ms), E = (f, a) => p.evaluate(f, a);
const until = async (fn, ms = 15000, a) => { const t = Date.now(); while (Date.now() - t < ms) { if (await E(fn, a)) return true; await wait(120); } return false; };
await ownTown(p); await p.goto(process.env.LUMORA_URL || 'http://localhost:5199'); await p.waitForSelector('.ob-card', { timeout: 60000 }); await p.click('.ob-actions .btn.primary');
const inputs = p.locator('.ob-card input'); await inputs.nth(0).fill('fs' + Math.random().toString().slice(2, 10)); await inputs.nth(1).fill('secret12'); await inputs.nth(2).fill('secret12');
await p.click('.ob-actions .btn.primary'); await p.waitForSelector('.code'); await p.click('.ob-actions .btn.primary');
for (let i = 0; i < 9 && !(await p.$('.hud')); i++) { await wait(700); if (await p.$('.hood')) await p.locator('.hood').nth(i % 4).click(); const inp = await p.$('.ob-card input:not([type=password])'); if (inp && !(await inp.inputValue())) await inp.fill('דנה'); await p.locator('.ob-actions .btn.primary').first().click({ timeout: 3000 }).catch(() => {}); }
await p.waitForSelector('.hud', { timeout: 30000 }); await wait(1000); await p.click('.dialog .btn.primary', { timeout: 2000 }).catch(() => {}); await p.click('.tut-actions .btn.ghost', { timeout: 2000 }).catch(() => {});
await wait(900); for (let i = 0; i < 3; i++) { if (!(await E(() => !!document.querySelector('.backdrop')))) break; await p.keyboard.press('Escape'); await wait(300); }
const setTime = (wd, h, m = 2) => E(([wd, h, m]) => { const s = window.__lumora.st(); let d = Math.floor(s.time.minutes / 1440); do d++; while (d % 7 !== wd); s.time.minutes = d * 1440 + h * 60 + m; }, [wd, h, m]);
const zoneIds = () => E(() => window.__lumora.city.zones.filter((z) => z.kind === 'stall' && !/^(pg|corner)_/.test(z.id)).map((z) => z.id));
const at = async (id) => { await E((id) => { const l = window.__lumora, z = l.city.zones.find((q) => q.id === id); l.player.seat = null; l.player.teleport(z.x, z.z, 0); }, id); return until((id) => window.__lumora.zone()?.id === id, 5000, id); };
const S = (f) => E(`(()=>{const s=window.__lumora.st();return ${f}})()`);
await E(() => { const s = window.__lumora.st(); s.money = 2000; });
const done = async (name) => { const ok = await until(() => !!document.querySelector('.ft-end .ft-done'), 30000); check(`${name}: ends with tickets`, ok); await wait(200); await p.screenshot({ path: `${OUT}/fest-${name}-end.png` }); await p.click('.ft-done', { timeout: 3000 }).catch(() => {}); await wait(300); };
if (ONLY === 'stalls') {
  await setTime(6, 11); check('Saturday festival opens', await until(() => !!window.__lumora.fest.theme)); check('11 stalls and the carousel', (await zoneIds()).filter((x) => x.startsWith('fs_')).length === 12);
  const cols = await E(() => window.__lumora.city.colliders.length);
  for (const f of ['sweets', 'popcorn', 'grill']) { check('reach ' + f, await at('fs_' + f)); await p.keyboard.press('KeyE'); check(f + ' sells food', await until(() => !!document.querySelector('.panel.wide'), 3000)); await p.keyboard.press('Escape'); await wait(250); if (await p.$('.backdrop')) await p.click('.panel .x'); }
  await at('fs_free'); await p.keyboard.press('KeyE'); await done('gift'); check('5 tickets and a balloon', await S('s.fair.tickets===5&&s.inventory.balloon===1')); await wait(300); await p.keyboard.press('KeyE'); await wait(500); check('one gift a day', await S('s.fair.tickets===5'));
  await E(() => { window.__lumora.st().fair.tickets = 60; }); await at('fs_gifts'); await p.keyboard.press('KeyE'); await p.waitForSelector('.ft-items'); await p.screenshot({ path: `${OUT}/fest-shop.png` }); for (let i = 0; i < 6; i++) { await p.locator('.ft-items').first().locator('.btn').nth(i).click({ timeout: 2000 }).catch(() => {}); await wait(120); }
  check('prizes cost tickets and arrive', await S("s.fair.tickets===60-2-5-8-10-18&&s.wardrobe.includes('hat_top')&&s.wardrobe.includes('hat_party')&&s.inventory.prize_0===1"), String(await S('s.fair.tickets'))); await p.click('.panel .x'); await wait(300);
  await at('fs_photo'); await p.keyboard.press('KeyE'); await p.waitForSelector('.ft-shot'); await p.screenshot({ path: `${OUT}/fest-photo.png` }); await p.click('.ft-done'); check('selfie saved', await S('s.photos.length===1')); await wait(300);
  await at('fs_carousel'); const m0 = await S('s.money'); await p.keyboard.press('KeyE'); check('riding the carousel', await until(() => window.__lumora.fest.riding, 3000)); const a = await E(() => [window.__lumora.player.pos.x, window.__lumora.player.pos.z]); await wait(2500); await p.screenshot({ path: `${OUT}/fest-ride.png` }); const b = await E(() => [window.__lumora.player.pos.x, window.__lumora.player.pos.z]);
  check('the horse carries the player', Math.hypot(a[0] - b[0], a[1] - b[1]) > 1 && [m0 - 4, m0 + 46].includes(await S('s.money')), `${Math.hypot(a[0] - b[0], a[1] - b[1]).toFixed(1)} m`); check('the ride ends on the ground', await until(() => !window.__lumora.fest.riding && !window.__lumora.player.seat, 30000), await E(() => { const l = window.__lumora; return `riding ${l.fest.riding} seat ${JSON.stringify(l.player.seat)} at ${l.player.pos.x.toFixed(1)},${l.player.pos.z.toFixed(1)}`; }));
  await setTime(6, 21); check('fireworks at 21:00', await until(() => window.__lumora.fest.fireworks, 4000)); await setTime(6, 23); check('closes at 23:00', await until(() => !window.__lumora.fest.theme, 4000)); { const left = await zoneIds(), now = await E(() => window.__lumora.city.colliders.length); check('nothing left behind', left.length === 0 && now < cols, `${left} ${now} < ${cols}`); }
  await setTime(4, 19); check('Thursday lantern market', await until(() => window.__lumora.fest.theme?.id === 'lantern', 4000)); await at('fs_wish'); await p.keyboard.press('KeyE'); await wait(1500); await p.screenshot({ path: `${OUT}/fest-wish.png` }); check('wish lantern', await S('!!s.fair.wishDay'));
}
if (ONLY === 'games') {
  await setTime(6, 11); await until(() => !!window.__lumora.fest.theme); const start = async (id) => { check('start ' + id, await at('fs_' + id)); await p.keyboard.press('KeyE'); await p.waitForSelector('.ft-field', { timeout: 4000 }); await wait(500); await p.screenshot({ path: `${OUT}/fest-${id}.png` }); };
  await start('darts'); for (let i = 0; i < 8; i++) { await E(() => { const f = document.querySelector('.ft-field').getBoundingClientRect(), b = [...document.querySelectorAll('.ft-bal:not(.pop)')].find((e) => { const r = e.getBoundingClientRect(); return r.top > f.top && r.bottom < f.bottom; }); b?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); }); await wait(350); } await done('darts');
  await start('ducks'); for (let i = 0; i < 3; i++) { await p.locator('.ft-duck:not(.up)').first().dispatchEvent('pointerdown'); await wait(250); } await p.screenshot({ path: `${OUT}/fest-ducks2.png` }); await done('ducks');
  await start('rings'); for (let i = 0; i < 5; i++) { await until(() => { const x = +document.querySelector('.ft-field')?.dataset.x; return x && [18, 50, 82].some((q) => Math.abs(q - x) < 5) && (document.querySelector('.ft-go').click(), true); }, 9000); await wait(700); } await done('rings');
  await start('hammer'); for (let i = 0; i < 3; i++) { await until(() => +document.querySelector('.ft-field').dataset.k > 0.9 && (document.querySelector('.ft-go').click(), true), 9000); await wait(1300); } await done('hammer');
  await start('wheel'); await p.click('.ft-go'); await done('wheel'); check('tickets collected', await S('s.fair.tickets>=5'), String(await S('s.fair.tickets'))); check('each game was paid for', await S('s.fair.played===5'));
}
if (ONLY === 'shows') for (const [wd, h, id] of [[2, 19, 'magic'], [3, 19, 'dance'], [5, 19, 'concert'], [6, 12, 'circus']]) {
  await setTime(wd, h); check(id + ' is on stage', await until((id) => window.__lumora.fest.show === id, 4000, id)); await at('show_' + id); await E(() => { const l = window.__lumora; l.player.rot = Math.PI / 4; l.cam.yaw = Math.PI / 4; l.cam.pitch = 0.2; }); await wait(1600); await p.screenshot({ path: `${OUT}/fest-show-${id}.png` });
  await at('show_' + id); await p.keyboard.press('KeyE'); await p.waitForSelector('.ft-field', { timeout: 4000 }); const t0 = Date.now(); let shot = false;
  while (Date.now() - t0 < 45000 && !(await p.$('.ft-end'))) { await E((id) => { const f = document.querySelector('.ft-field'); if (!f) return; if (id === 'magic') { if (f.dataset.open !== undefined && f.dataset.open !== f.dataset.did) { f.dataset.did = f.dataset.open; f.querySelectorAll('.ft-cup')[+f.dataset.star].dispatchEvent(new PointerEvent('pointerdown')); } } else if (id === 'circus') { const r = f.getBoundingClientRect(); [...f.querySelectorAll('.ft-ball:not(.pop)')].find((b) => b.getBoundingClientRect().top < r.bottom - 90)?.dispatchEvent(new PointerEvent('pointerdown')); } else if (f.dataset.next) document.querySelectorAll('.ft-pad')[+f.dataset.next].dispatchEvent(new PointerEvent('pointerdown')); }, id); await wait(60); if (!shot && Date.now() - t0 > 3000) { shot = true; await p.screenshot({ path: `${OUT}/fest-game-${id}.png` }); } }
  await done(id);
}
check('no console errors', errs.length === 0, errs.slice(0, 4).join(' | '));
console.log(fails ? `${fails} FAIL` : 'ALL PASS'); await browser.close(); process.exit(fails ? 1 : 0);
