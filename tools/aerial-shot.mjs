import { chromium } from 'playwright-core';
const OUT = process.argv[2], TAG = process.argv[3] || 'a';
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: [...(process.env.SOFT_GL ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--use-angle=d3d11', '--enable-gpu']), '--ignore-gpu-blocklist'] });
const p = await browser.newPage({ viewport: { width: 1600, height: 900 } });
const errs = []; const addErr = (x) => { if (!/WebSocket|\[vite\]|409 \(Conflict/.test(x)) errs.push(x); };   // the test server runs without hot reload
p.on('pageerror', (e) => addErr(e.message)); p.on('console', (m) => { if (m.type() === 'error') addErr(m.text()); });
const wait = (ms) => p.waitForTimeout(ms);
await p.goto(process.env.LUMORA_URL || 'http://localhost:5199'); await p.waitForSelector('.ob-card');
await p.click('.ob-actions .btn.primary');
const inputs = p.locator('.ob-card input');
await inputs.nth(0).fill('aer' + Date.now().toString().slice(-8)); await inputs.nth(1).fill('secret12'); await inputs.nth(2).fill('secret12');
await p.click('.ob-actions .btn.primary'); await p.waitForSelector('.code'); await p.click('.ob-actions .btn.primary');
for (let i = 0; i < 8 && !(await p.$('.hud')); i++) { await wait(700); if (await p.$('.hood')) await p.locator('.hood').nth(2).click(); const inp = await p.$('.ob-card input:not([type=password])'); if (inp && (await inp.inputValue()).length < 2) await inp.fill('Tester'); const b = await p.$('.ob-actions .btn.primary'); if (b) await b.click(); }
await p.waitForSelector('.hud', { timeout: 40000 }).catch(async (e) => { await p.screenshot({ path: OUT + '/fail.png' }); console.log(await p.evaluate(() => document.body.innerText.slice(0, 500))); throw e; }); await wait(1500);
await p.click('.dialog .btn.primary').catch(() => {});
const views = [['plaza', 0, 30, [10, 70, 120], [0, 10, -60]], ['east', 150, 30, [150, 70, 150], [220, 10, -20]], ['west', -150, 0, [-190, 30, 30], [-235, 12, -20]], ['beach', 100, 160, [120, 50, 150], [230, 10, 215]]];
for (const [n, cx, cz, cp, tp] of views) {
  await p.evaluate(([cx, cz, cp, tp]) => {
    const l = window.__lumora; const s = l.st(); s.weather = 'sunny'; s.time && (s.time.minutes = s.time.minutes - (s.time.minutes % 1440) + 11 * 60);
    l.player.teleport(cx, cz);
    const c = l.cam.camera; const r = l.renderer;
    if (!window.__aer) { const orig = r.render.bind(r); r.render = (sc, cam) => { if (window.__aer && cam === c) { c.position.set(...window.__aer.p); c.lookAt(...window.__aer.t); c.updateMatrixWorld(); } orig(sc, cam); }; }
    window.__aer = { p: cp, t: tp };
    c.far = 2000; c.updateProjectionMatrix();
  }, [cx, cz, cp, tp]);
  await wait(3500);
  await p.evaluate(() => document.querySelectorAll('.hud, .toast, .tut, .tutorial').forEach((e) => (e.style.visibility = 'hidden')));
  await p.screenshot({ path: `${OUT}/${TAG}-${n}.png` });
  await p.evaluate(() => document.querySelectorAll('.hud, .toast, .tut, .tutorial').forEach((e) => (e.style.visibility = '')));
}
console.log('errors', errs.length, errs.slice(0, 5).join('\n'));
await browser.close();
