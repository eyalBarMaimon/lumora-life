// The bands on the plaza stage. node tools/songs-test.mjs [picture-prefix]
import { chromium } from 'playwright-core';
import { ownTown } from './_town.mjs';
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await browser.newPage({ viewport: { width: 1280, height: 800 } }); const errs = []; p.on('pageerror', (e) => /WebSocket/.test(e.message) || errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/WebSocket|vite|409/.test(m.text())) errs.push(m.text()); });
await ownTown(p); await p.goto(process.env.LUMORA_URL || 'http://localhost:5199'); await p.waitForSelector('.ob-card', { timeout: 60000 }); await p.click('.ob-actions .btn.primary');
const inputs = p.locator('.ob-card input'); await inputs.nth(0).fill('mt' + Math.random().toString().slice(2, 10)); await inputs.nth(1).fill('secret12'); await inputs.nth(2).fill('secret12'); await p.click('.ob-actions .btn.primary'); await p.waitForSelector('.code'); await p.click('.ob-actions .btn.primary');
for (let i = 0; i < 9 && !(await p.$('.hud')); i++) { await p.waitForTimeout(700); if (await p.$('.hood')) await p.locator('.hood').nth(i % 4).click(); const inp = await p.$('.ob-card input:not([type=password])'); if (inp && (await inp.inputValue()).length < 2) await inp.fill('דנה'); await p.click('.ob-actions .btn.primary', { timeout: 3000 }).catch(() => {}); }
await p.waitForSelector('.hud', { timeout: 30000 }); await p.waitForTimeout(2500); for (let i = 0; i < 3; i++) { await p.keyboard.press('Escape'); await p.waitForTimeout(250); } await p.click('.tut-actions .btn.ghost', { timeout: 1500 }).catch(() => {}); await p.evaluate(() => { window.__lumora.st().tutorialDone = true; });
let fails = 0; const ok = (c, t) => { console.log(c ? 'ok  ' : 'FAIL', t); if (!c) fails++; };
const until = async (f, a, ms = 12000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await p.evaluate(f, a)) return true; await p.waitForTimeout(150); } return false; };
const ev = (f, a) => p.evaluate(f, a), R = (id) => until((id) => window.__lumora.regions.id === id && !window.__lumora.regions.busy, id, 15000);
const out = process.argv[2]; let sn = 0; const shot = async (n) => { if (out) await p.screenshot({ path: `${out}-${sn++}-${n}.png` }); };

const act = async (re) => {
  const got = await ev((re) => {
    const l = window.__lumora, W = l.regions.current?.out || l.city, q = l.player.pos;
    const z = W.zones.filter((z) => z.active !== false && new RegExp(re, 'i').test(z.label?.en || z.id || '')).sort((a, b) => Math.hypot(a.x - q.x, a.z - q.z) - Math.hypot(b.x - q.x, b.z - q.z))[0];
    if (!z) return false; l.player.teleport(z.x, z.z, l.player.rot, 99); return true;
  }, re);
  if (!got) return false; await p.waitForTimeout(350); await p.keyboard.press('KeyE'); await p.waitForTimeout(300); return true;
};

// Friday evening in the plaza
await ev(() => { const l = window.__lumora; l.fest.setShow('concert'); l.city.setConcert(true); l.player.teleport(6, 4, Math.PI / 4 + 0.05); l.cam.yaw = Math.PI * 1.25; l.cam.pitch = 0.16; l.cam.targetDist = 7; }); ok(await until(() => window.__lumora.fest.band?.songs.state()?.line, 0, 25000), 'a band sings on the plaza stage'); await p.waitForTimeout(1500);
const b = await ev(() => { const x = window.__lumora.fest.band; return { a: x.act.id, crowd: x.crowd, d: x.troupe.dancers.length }; }); ok(b.crowd > 30 && b.d >= 3, `plaza: ${JSON.stringify(b)}`); await shot('plaza');
await ev(() => { const l = window.__lumora; l.fest.setShow('dance'); }); ok(await until(() => window.__lumora.fest.band?.act?.id === 'neon', 0, 20000), 'the dance party'); await ev(() => window.__lumora.fest.setShow('magic')); await p.waitForTimeout(700); ok(await ev(() => window.__lumora.fest.show === 'magic' && !window.__lumora.fest.band), 'the magic show is still there'); await ev(() => window.__lumora.fest.setShow(null));
ok(!errs.length, 'no errors ' + [...new Set(errs)].slice(0, 4).join(' | ')); console.log(fails ? `${fails} FAILED` : 'ALL PASS'); await browser.close(); process.exit(fails ? 1 : 0);
