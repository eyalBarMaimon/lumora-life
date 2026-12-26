// The big concert in the plaza. node tools/concert-test.mjs [picture-prefix]   [acts, for example 0,1]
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

// Friday evening: the show starts by itself on the plaza stage; songs with words, dancers, crowd, clapping, cameras, autographs. No concert world any more.
ok(await ev(async () => { const d = await import('/src/world/data.js'), r = await import('/src/world/regions/index.js'); return !d.placeById.g_arena && !Object.values(r).some((v) => v && v.arena); }), 'there is no concert world');
await ev(async () => { const l = window.__lumora, { clock } = await import('/src/core/time.js'), T = l.st().time, d0 = Math.floor(T.minutes / 1440); for (let d = d0; d < d0 + 8; d++) { T.minutes = d * 1440 + 19 * 60 + 55; if (clock().weekday === 5) break; } l.player.teleport(7.5, 5.5, Math.PI / 4); l.cam.yaw = Math.PI * 1.25; l.cam.pitch = 0.1; l.cam.targetDist = 6; });
ok(await until(() => window.__lumora.fest.show === 'concert' && !!window.__lumora.fest.band, 0, 90000), 'Friday evening: the concert is on'); await ev(() => window.__lumora.player.teleport(7.5, 5.5, Math.PI / 4)); await p.waitForTimeout(1200); await shot('count');
const show = () => ev(() => { const s = window.__lumora.fest.band, q = s.songs.state(); return { phase: s.phase, act: s.act?.id, part: q?.part, line: q?.line?.he, ready: s.songs.ready, crowd: s.crowd, dancers: s.troupe?.dancers.length, band: s.troupe?.cast.length }; });
const all = (process.argv[3] ? process.argv[3].split(',').map(Number) : [0, 1, 2, 3]);
for (const i of all) {
  await ev((i) => window.__lumora.fest.band.begin('enter', i), i); ok(await until(() => { const s = window.__lumora.fest.band; return s.phase === 'song' && s.songs.state()?.t > 1; }, 0, 12000), `act ${i + 1} starts to play`);
  let s = await show(); ok(s.ready && s.dancers >= 3 && s.band >= 2, `${s.act}: sound is on, ${s.band} on instruments, ${s.dancers} dancers`); ok(await until(() => !!window.__lumora.fest.band.songs.state()?.line, 0, 15000), 'the words are shown'); await p.waitForTimeout(1300); s = await show(); ok((await p.textContent('.ar-line')).length > 2, `words: ${s.line}`); await shot(s.act + '-verse');
  if (i === all[0]) {
    const n = await ev(async () => { const s = window.__lumora.fest.band; let n = 0, lb = Math.floor(s.songs.state().beat); const t = performance.now(); await new Promise((r) => { const f = () => { const b = s.songs.state()?.beat || 0; if (Math.floor(b) !== lb) { lb = Math.floor(b); s.clap(); n++; } performance.now() - t < 5000 ? requestAnimationFrame(f) : r(); }; f(); }); return n; }); ok(n > 6 && (await ev(() => window.__lumora.fest.band.meter)) > 0.2, `clapping to the beat fills the meter (${n} claps)`);
    await p.click('[data-ar=dance]'); await p.waitForTimeout(600); ok(await ev(() => !!window.__lumora.player.pose), 'the player dances');
    ok(await until(() => window.__lumora.fest.band.songs.state()?.part === 'chorus', 0, 25000), 'the chorus'); await p.waitForTimeout(900); await shot('chorus');
    await p.click('[data-ar=cam]'); await p.waitForTimeout(1500); await shot('close'); await p.click('[data-ar=cam]'); await p.waitForTimeout(1200); await shot('tv'); await p.click('[data-ar=cam]'); await p.click('[data-ar=dance]');
    const fps = await ev(() => new Promise((r) => { let n = 0; const t = performance.now(), f = () => { n++; performance.now() - t > 2000 ? r(Math.round(n / 2)) : requestAnimationFrame(f); }; f(); })), info = await ev(() => { const i = window.__lumora.renderer?.info; return i ? `${i.render.calls} calls, ${Math.round(i.render.triangles / 1000)}k triangles` : ''; }); console.log('     fps', fps, info, 'crowd', s.crowd); ok(s.crowd > 60, 'a big crowd: ' + s.crowd);
  }
}
await ev(() => window.__lumora.fest.band.begin('bow')); await p.waitForTimeout(2000); ok((await show()).phase === 'bow', 'the song ends with a bow'); await shot('bow');
ok(await act('autograph'), 'the autograph spot'); ok(await until(() => !!document.querySelector('.ar-poster'), 0, 4000), 'an autograph'); await shot('sign'); await p.keyboard.press('Escape');
await ev(() => { const l = window.__lumora; l.player.teleport(7.5, 5.5, Math.PI / 4); l.fest.band.begin('final'); }); await p.waitForTimeout(3500); await shot('final');
await p.setViewportSize({ width: 390, height: 800 }); await p.waitForTimeout(700); await shot('phone'); ok(await ev(() => { const b = document.querySelector('.ar-row').getBoundingClientRect(); return b.left >= 0 && b.right <= innerWidth && document.documentElement.scrollWidth <= innerWidth; }), 'the bar fits a phone'); await p.setViewportSize({ width: 1280, height: 800 });
await ev(() => window.__lumora.player.teleport(-60, 0, 0)); await p.waitForTimeout(800); ok(await ev(() => document.querySelector('.ar-bar').classList.contains('hidden')), 'away from the stage the bar is hidden');
await ev(() => window.__lumora.fest.setShow(null)); ok(!(await p.$('.ar-bar')), 'after the show the bar is gone');
ok(!errs.length, 'no errors ' + [...new Set(errs)].slice(0, 4).join(' | ')); console.log(fails ? `${fails} FAILED` : 'ALL PASS'); await browser.close(); process.exit(fails ? 1 : 0);
