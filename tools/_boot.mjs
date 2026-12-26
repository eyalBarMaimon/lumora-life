// Opens the game with a new player and returns the helpers every short test needs: const { p, ev, until, ok, shot, done, errs } = await boot({ out, size })
import { chromium } from 'playwright-core';
import { ownTown } from './_town.mjs';
export async function boot({ out = '', size = [1280, 800], touch = false } = {}) {
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', ...(process.env.LUMORA_GPU === 'low' ? ['--force_low_power_gpu', '--force-low-power-gpu'] : [])] });   // LUMORA_GPU=low: draw on the built-in card when the big one is full
const p = await (await browser.newContext({ viewport: { width: size[0], height: size[1] }, hasTouch: touch, isMobile: touch })).newPage(); const errs = []; p.on('pageerror', (e) => /WebSocket/.test(e.message) || errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/WebSocket|vite|409/.test(m.text())) errs.push(m.text()); });
await ownTown(p); await p.goto(process.env.LUMORA_URL || 'http://localhost:5199'); await p.waitForSelector('.ob-card', { timeout: 60000 }); await p.click('.ob-actions .btn.primary');
const inputs = p.locator('.ob-card input'); await inputs.nth(0).fill('mt' + Math.random().toString().slice(2, 10)); await inputs.nth(1).fill('secret12'); await inputs.nth(2).fill('secret12'); await p.click('.ob-actions .btn.primary'); await p.waitForSelector('.code'); await p.click('.ob-actions .btn.primary');
for (let i = 0; i < 9 && !(await p.$('.hud')); i++) { await p.waitForTimeout(700); if (await p.$('.hood')) await p.locator('.hood').nth(i % 4).click(); const inp = await p.$('.ob-card input:not([type=password])'); if (inp && (await inp.inputValue()).length < 2) await inp.fill('דנה'); await p.click('.ob-actions .btn.primary', { timeout: 3000 }).catch(() => {}); }
await p.waitForSelector('.hud', { timeout: 30000 }).catch(async () => { console.log('FAIL the game did not start: ' + errs.slice(0, 3).join(' | ').slice(0, 600)); await browser.close(); process.exit(1); }); await p.waitForFunction(() => window.__lumora?.st, null, { timeout: 60000 }).catch(() => {}); await p.waitForTimeout(2500); for (let i = 0; i < 3; i++) { await p.keyboard.press('Escape'); await p.waitForTimeout(250); } await p.click('.tut-actions .btn.ghost', { timeout: 1500 }).catch(() => {}); await p.evaluate(() => { window.__lumora.st().tutorialDone = true; });
let fails = 0; const ok = (c, t) => { console.log(c ? 'ok  ' : 'FAIL', t); if (!c) fails++; };
const until = async (f, a, ms = 12000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await p.evaluate(f, a)) return true; await p.waitForTimeout(150); } return false; };
let sn = 0; const shot = async (n) => { if (out) await p.screenshot({ path: `${out}-${sn++}-${n}.png` }); };
const done = async () => { ok(!errs.length, 'no errors ' + errs.slice(0, 3).join(' | ').slice(0, 600)); console.log(fails ? `${fails} FAILED` : 'ALL PASS'); await browser.close(); process.exit(fails ? 1 : 0); };
return { browser, p, errs, ok, until, ev: (f, a) => p.evaluate(f, a), shot, done };
}
