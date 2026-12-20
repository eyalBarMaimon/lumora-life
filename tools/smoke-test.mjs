// Smoke test: plays through sign-up, setup and the main systems in a headless browser.
// Usage: npm run dev  (in another terminal), then  node tools/smoke-test.mjs
import { chromium } from 'playwright-core';
import fs from 'node:fs';

const OUT = process.argv[2] || 'tools/shots';
fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push('PAGEERROR ' + e.message + '\n' + e.stack));
const shot = (n) => page.screenshot({ path: `${OUT}/${n}.png` });
const wait = (ms) => page.waitForTimeout(ms);

await page.goto('http://localhost:5173');
await page.waitForSelector('.ob-card');
await shot('01-welcome');
await page.click('.ob-actions .btn.primary');
const user = 'smk' + Date.now().toString().slice(-8);
const inputs = page.locator('.ob-card input');
await inputs.nth(0).fill(user); await inputs.nth(1).fill('secret12'); await inputs.nth(2).fill('secret12');
await page.click('.ob-actions .btn.primary');
await page.waitForSelector('.code');
await shot('02-recovery');
await page.click('.ob-actions .btn.primary');
for (let i = 0; i < 5; i++) {
  await page.waitForSelector('.steps');
  if (i === 2) await page.fill('.ob-card input', 'Tester');
  if (i === 3) await page.locator('.hood').nth(2).click();
  if (i === 4) { await wait(800); await shot('03-creator'); await page.locator('.creator-opts .tab').nth(1).click(); await page.locator('.pill').nth(3).click(); }
  await page.locator('.ob-actions .btn.primary').click();
  await wait(200);
}
await page.waitForSelector('.hud', { timeout: 30000 });
await wait(2500);
await shot('04-game-start');
await page.click('.dialog .btn.primary').catch(() => {});
// walk
await page.keyboard.down('KeyW'); await wait(1500); await page.keyboard.up('KeyW');
await shot('05-walked');
// map + navigate to plaza
await page.keyboard.press('KeyM'); await wait(800); await shot('06-map');
await page.evaluate(() => { document.querySelector('.x').click(); });
await page.evaluate(() => window.__lumora.ctx.navigateToPlace('plaza'));
await wait(1500); await shot('07-nav-arrows');
const navInfo = await page.evaluate(() => ({ active: window.__lumora.nav.active, pts: window.__lumora.nav.path.length, rem: Math.round(window.__lumora.nav.remaining) }));
console.log('nav', navInfo);
// teleport next to cafe door, enter, open counter
await page.evaluate(() => { const L = window.__lumora; L.player.pos.set(48, 0, 16); L.st().time.minutes = 9 * 60 + 1440 * 0; });
await wait(400);
const prompt = await page.locator('.interact').textContent().catch(() => '');
console.log('prompt near cafe:', prompt);
await page.keyboard.press('KeyE'); await wait(1200); await shot('08-cafe-inside');
await page.evaluate(() => { const L = window.__lumora; L.player.pos.set(3000, 0, -3.6); });
await wait(300);
await page.keyboard.press('KeyE'); await wait(600); await shot('09-cafe-menu');
const before = await page.evaluate(() => window.__lumora.st().money);
await page.locator('.items .btn.primary').first().click(); await wait(300);
const after = await page.evaluate(() => window.__lumora.st().money);
console.log('money before/after buying:', before, after);
await page.keyboard.press('Escape');
// phone
await page.keyboard.press('KeyP'); await wait(500); await shot('10-phone');
await page.locator('.app').first().click(); await wait(400); await shot('11-citygo');
await page.keyboard.press('Escape');
// night
await page.evaluate(() => { window.__lumora.st().time.minutes = 22 * 60; });
await page.evaluate(() => { const L = window.__lumora; L.player.pos.set(0, 0, 20); });
await wait(1500);
await page.keyboard.press('Escape');
await shot('12-night-plaza');
console.log('state ok:', await page.evaluate(() => ({ lvl: window.__lumora.st().level, xp: window.__lumora.st().xp, tut: window.__lumora.st().quests.tutorial })));
console.log('ERRORS:', errors.length ? errors.join('\n---\n') : 'none');
await browser.close();
