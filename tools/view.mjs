// quick look: node tools/view.mjs <out.png> "<js run in the page with l = window.__lumora>" [ms]   (skips the tutorial)
import { chromium } from 'playwright-core';
const [out, ...jobs] = process.argv.slice(2);
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', ...(process.env.LUMORA_GPU === 'low' ? ['--force_low_power_gpu', '--force-low-power-gpu'] : [])] });
const p = await browser.newPage({ viewport: { width: 1280, height: 800 } }); p.on('pageerror', (e) => console.log('ERR', e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/WebSocket|vite|409/.test(m.text())) console.log('ERR', m.text()); });
await p.goto(process.env.LUMORA_URL || 'http://localhost:5199'); await p.waitForSelector('.ob-card', { timeout: 60000 }); await p.click('.ob-actions .btn.primary');
const inputs = p.locator('.ob-card input'); await inputs.nth(0).fill('hd' + Math.random().toString().slice(2, 10)); await inputs.nth(1).fill('secret12'); await inputs.nth(2).fill('secret12');
await p.click('.ob-actions .btn.primary'); await p.waitForSelector('.code'); await p.click('.ob-actions .btn.primary');
for (let i = 0; i < 9 && !(await p.$('.hud')); i++) { await p.waitForTimeout(700); if (await p.$('.hood')) await p.locator('.hood').nth(i % 4).click(); const inp = await p.$('.ob-card input:not([type=password])'); if (inp && (await inp.inputValue()).length < 2) await inp.fill('דנה'); await p.click('.ob-actions .btn.primary', { timeout: 3000 }).catch(() => {}); }
await p.waitForSelector('.hud', { timeout: 60000 }); await p.waitForFunction(() => window.__lumora?.st?.(), null, { timeout: 60000 }); await p.waitForTimeout(2500); for (let i = 0; i < 3; i++) { await p.keyboard.press('Escape'); await p.waitForTimeout(250); } await p.click('.tut-actions .btn.ghost', { timeout: 1500 }).catch(() => {});
await p.evaluate(() => { window.__lumora.st().time.minutes = 11 * 60; window.__lumora.st().tutorialDone = true; window.__lumora.st().money = 5000; document.head.append(Object.assign(document.createElement('style'), { textContent: '.toasts,.tut-card{display:none!important}' })); });
// fast door: go inside a place without walking
await p.evaluate(() => { window.goIn = async (id) => { const d = await import('/src/world/data.js'), l = window.__lumora, q = d.doorOf(d.placeById[id]); l.player.teleport(q.x + Math.sin(q.rot) * 4.5, q.z + Math.cos(q.rot) * 4.5, q.rot + Math.PI); l.cam.yaw = q.rot; }; window.look = (x, y, z, tx, ty, tz) => { const l = window.__lumora; const c = l.cam; if (!c._u) { c._u = c.update; } c.update = () => { c.camera.position.set(x, y, z); c.camera.lookAt(tx, ty, tz); }; }; window.unlook = () => { const c = window.__lumora.cam; if (c._u) { c.update = c._u; c._u = null; } }; });
for (let i = 0; i < jobs.length; i++) {
  let j = jobs[i], ms = 900; const w = /^(\d+):/.exec(j); if (w) { ms = +w[1]; j = j.slice(w[0].length); }
  if (j.startsWith('enter ')) { const [, id, ...rest] = j.split(' '); await p.evaluate((id) => window.goIn(id), id); await p.waitForTimeout(500); await p.keyboard.down('KeyW'); for (let k = 0; k < 25 && !(await p.evaluate(() => !!window.__lumora.interior())); k++) await p.waitForTimeout(200); await p.keyboard.up('KeyW'); await p.waitForTimeout(900); j = rest.join(' ') || '0'; }
  const r = await p.evaluate((s) => { const l = window.__lumora; return Promise.resolve(eval(s)).then((x) => (typeof x === 'object' ? JSON.stringify(x)?.slice(0, 1500) : x)); }, j).catch((e) => e.message.slice(0, 300)); if (r !== undefined && r !== 0) console.log(i, r);
  await p.waitForTimeout(ms); await p.screenshot({ path: out.replace(/\.png$/, `-${i}.png`) });
}
await browser.close();
