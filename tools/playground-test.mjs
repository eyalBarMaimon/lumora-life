// Rainbow Park playground: every ride, the daily prize, and no black frames. arg 3 = part: a | b
import { chromium } from 'playwright-core';
import { ownTown } from './_town.mjs';
const OUT = process.argv[2] || 'tools/shots', ONLY = process.argv[3] || 'a';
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
const S = (f) => E(`(()=>{const s=window.__lumora.st();return ${f}})()`);
await setTime(1, 10); await E(() => { const l = window.__lumora; l.player.teleport(-80, 97, Math.PI); });
// watch every frame for a black picture or a broken position
await E(() => { const c = document.createElement('canvas'); c.width = 16; c.height = 10; const g = c.getContext('2d', { willReadFrequently: true }); window.black = []; window.nan = 0; let n = 0; window.fr = 0; const f = () => { const l = window.__lumora, p = l.player.pos, r = l.player.char.root.rotation; if (![p.x, p.y, p.z, r.x, r.y].every(Number.isFinite)) window.nan++; window.fr++; if (performance.now() - n > 600) { n = performance.now(); g.drawImage(l.renderer.domElement, 0, 0, 16, 10); const d = g.getImageData(0, 0, 16, 10).data; let m = 0; for (let i = 0; i < d.length; i += 4) m = Math.max(m, d[i], d[i + 1]); if (m < 70) window.black.push([l.city.playground.riding, m, l.cam.camera.position.toArray().map((x) => +x.toFixed(1))]); } requestAnimationFrame(f); }; requestAnimationFrame(f); });
const list = ONLY === 'a' ? ['slide', 'swing', 'seesaw', 'spring'] : ['spiral', 'round', 'tramp', 'sand'];
for (const id of list) {
  await E((id) => { const l = window.__lumora, z = l.city.zones.find((q) => q.id === 'pg_' + id); l.player.teleport(z.x, z.z, 0); }, id); check('reach ' + id, await until((id) => window.__lumora.zone()?.id === 'pg_' + id, 5000, id));
  await p.keyboard.press('KeyE'); check(id + ' starts', await until((id) => window.__lumora.city.playground.riding === id, 2000, id)); const a = await E(() => window.__lumora.player.pos.toArray()); await wait(1800); await p.screenshot({ path: `${OUT}/pg-${id}.png` }); const b = await E(() => window.__lumora.player.pos.toArray()); if (id !== 'sand') check(id + ' moves the player', Math.hypot(...a.map((v, i) => v - b[i])) > 0.2);
  check(id + ' ends on the ground', await until(() => !window.__lumora.city.playground.riding && !window.__lumora.player.seat, 32000)); await wait(300);
  const e = await E(() => { const l = window.__lumora, p = l.player; return [p.pos.y, p.char.root.rotation.x, p.mode]; }); check(id + ' leaves the player standing', e[0] < 0.6 && e[1] === 0 && e[2] === 'ground', JSON.stringify(e));
}
console.log('frames per second', Math.round(await E(() => { const a = window.fr; return new Promise((r) => setTimeout(() => r((window.fr - a) / 2), 2000)); })));
check('four play areas counted', await S('s.play.done.length===4')); const m = await S('s.money'); await E(() => { window.__lumora.st().play.done = ['slide', 'swing', 'seesaw', 'spiral', 'round', 'tramp', 'sand']; const l = window.__lumora; l.player.teleport(-75.8, 88.7, 0); l.city.playground.start('spring'); }); await until(() => !window.__lumora.city.playground.riding, 30000); check('all eight give the champion prize', await S('s.play.prize') && await S('s.money') >= m + 40);
await E(() => { const l = window.__lumora; l.player.teleport(-75.8, 88.7, 0); l.city.playground.start('swing'); }); await wait(700); await p.keyboard.down('KeyW'); await wait(500); await p.keyboard.up('KeyW'); check('walking gets off', await E(() => !window.__lumora.city.playground.riding));
check('children are playing', await E(() => window.__lumora.city.playground.kids.filter((k) => k.c.root.visible).length >= 8)); await setTime(1, 22); await wait(2500); check('children go home at night', await E(() => window.__lumora.city.playground.kids.every((k) => !k.c.root.visible))); await E(() => { const l = window.__lumora; l.player.teleport(-80, 98, Math.PI); l.cam.yaw = 0; }); await wait(900); await p.screenshot({ path: `${OUT}/pg-night-${ONLY}.png` });
const bl = await E(() => [window.black.length, window.black.slice(0, 4), window.nan]); check('no black frames, no broken positions', bl[0] === 0 && bl[2] === 0, JSON.stringify(bl));
check('no console errors', errs.length === 0, errs.slice(0, 4).join(' | '));
console.log(fails ? `${fails} FAIL` : 'ALL PASS'); await browser.close(); process.exit(fails ? 1 : 0);
