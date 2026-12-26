// memory: enter and leave the same rooms again and again; GPU objects and the JS heap must not keep growing
import { chromium } from 'playwright-core';
import { ownTown } from './_town.mjs';
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--js-flags=--expose-gc', '--enable-precise-memory-info'] });
const p = await b.newPage({ viewport: { width: 1280, height: 800 } }); const wait = (ms) => p.waitForTimeout(ms);
p.on('crash', () => console.log('PAGE CRASHED'));
await ownTown(p); await p.goto(process.env.LUMORA_URL || 'http://localhost:5199'); await p.waitForSelector('.ob-card'); await p.click('.ob-actions .btn.primary');
const i = p.locator('.ob-card input'); await i.nth(0).fill('lk' + Date.now().toString().slice(-8)); await i.nth(1).fill('secret12'); await i.nth(2).fill('secret12');
await p.click('.ob-actions .btn.primary'); await p.waitForSelector('.code'); await p.click('.ob-actions .btn.primary');
for (let k = 0; k < 8 && !(await p.$('.hud')); k++) { await wait(500); const inp = await p.$('.ob-card input:not([type=password])'); if (inp && (await inp.inputValue()).length < 2) await inp.fill('Tester'); await p.click('.ob-actions .btn.primary').catch(() => {}); }
await p.waitForSelector('.hud'); await wait(1000);
const stat = () => p.evaluate(() => { globalThis.gc?.(); const r = window.__lumora.renderer.info; return { geo: r.memory.geometries, tex: r.memory.textures, prog: r.programs.length, heap: Math.round(performance.memory.usedJSHeapSize / 1e6) }; });
console.log('city', JSON.stringify(await stat())); await wait(4000); console.log('city, 4 s later (control)', JSON.stringify(await stat())); const rows = [];
for (let k = 0; k < 7; k++) { for (const type of (process.argv[2] || 'burger,pizza,library').split(',')) await p.evaluate(async (id) => {
  const { buildInterior } = await import('/src/world/interior.js'), { placeById } = await import('/src/world/data.js'), l = window.__lumora;
  const it = buildInterior(l.scene, placeById[id], { home: l.st().homeDecor }); const c = l.cam.camera.clone(); c.position.set(3000, 3, 8); c.lookAt(3000, 1, 0); l.renderer.render(l.scene, c); await new Promise((r) => setTimeout(r, 150)); it.dispose(); }, type);
  const s = await stat(); rows.push(s); console.log(k, JSON.stringify(s)); }
const g = rows[6].geo - rows[2].geo, t = rows[6].tex - rows[2].tex, m = rows[6].heap - rows[2].heap;
// (textures: random guests wear new fabrics; those come from a finite shared cache of tiny 128 px images)
console.log(`growth over 4 rounds: geometries ${g}, textures ${t}, heap ${m} MB`); console.log(g <= 6 && t <= 60 && m < 15 ? 'ALL PASS' : 'FAIL'); await b.close(); process.exit(0);
