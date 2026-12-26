// Pictures of every public building from the street: node tools/buildings-shot.mjs <outDir> <id,id,...|all> [hour] [side]
import { chromium } from 'playwright-core';
const [out, ids = 'all', hour = '11', side = '0.5'] = process.argv.slice(2);
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await browser.newPage({ viewport: { width: 960, height: 600 } }); p.on('pageerror', (e) => { if (!/WebSocket/.test(e.message)) console.log('ERR', e.message); });
await p.goto(process.env.LUMORA_URL || 'http://localhost:5199'); await p.waitForSelector('.ob-card', { timeout: 60000 }); await p.click('.ob-actions .btn.primary');
const inputs = p.locator('.ob-card input'); await inputs.nth(0).fill('bs' + Math.random().toString().slice(2, 10)); await inputs.nth(1).fill('secret12'); await inputs.nth(2).fill('secret12');
await p.click('.ob-actions .btn.primary'); await p.waitForSelector('.code'); await p.click('.ob-actions .btn.primary');
for (let i = 0; i < 9 && !(await p.$('.hud')); i++) { await p.waitForTimeout(700); if (await p.$('.hood')) await p.locator('.hood').nth(i % 4).click(); const inp = await p.$('.ob-card input:not([type=password])'); if (inp && !(await inp.inputValue())) await inp.fill('Dana'); await p.click('.ob-actions .btn.primary', { timeout: 1500 }).catch(() => {}); }
await p.waitForSelector('.hud', { timeout: 30000 }); await p.waitForTimeout(1200);
await p.evaluate((h) => { const l = window.__lumora; l.st().time.minutes = 1440 + h * 60; document.head.append(Object.assign(document.createElement('style'), { textContent: 'body>*:not(canvas):not(:has(canvas)){display:none!important}#ui{display:none!important}' })); }, +hour);
const list = await p.evaluate(async (ids) => { const d = await import('/src/world/data.js'); window.D = d; return d.PLACES.filter((q) => q.size && !q.house && q.type !== 'home' && !q.apts && (ids === 'all' || ids.split(',').includes(q.id))).map((q) => q.id); }, ids);
for (const id of list) {
  await p.evaluate(([id, side]) => { const l = window.__lumora, q = window.D.placeById[id], d = window.D.doorOf(q), a = d.rot + side, R = Math.max(q.size[0], q.size[1]) * 0.5 + 9; l.player.teleport(d.x + Math.sin(d.rot) * 9, d.z + Math.cos(d.rot) * 9, d.rot + Math.PI); if (!l.cam.u0) { l.cam.u0 = l.cam.update; } l.cam.update = () => { const c = l.cam.camera; c.fov = 78; c.updateProjectionMatrix(); c.position.set(d.x + Math.sin(a) * R, q.size[2] * 0.6 + 6, d.z + Math.cos(a) * R); c.lookAt(q.pos[0], q.size[2] * 0.55, q.pos[1]); }; }, [id, +side]);
  await p.evaluate(() => { const l = window.__lumora; l.scene.traverse((o) => { if (o.isSprite) o.visible = false; }); }); await p.waitForTimeout(700); await p.screenshot({ path: `${out}/b-${id}.png` });
}
console.log(list.join(' ')); await browser.close();
