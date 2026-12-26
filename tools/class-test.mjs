// Community center: registration, reminder, a real class with an instructor, a private workshop, the missed-class message.
// arg 3 = part: desk | dance | yoga | karate | art | cooking | piano | library
import { chromium } from 'playwright-core';
import { ownTown } from './_town.mjs';
const OUT = process.argv[2] || 'tools/shots', ONLY = process.argv[3] || 'desk';
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: [...(process.env.SOFT_GL ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--use-angle=d3d11', '--enable-gpu']), '--ignore-gpu-blocklist'] });
const p = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errs = []; const addErr = (x) => { if (!/WebSocket|\[vite\]|409 \(Conflict/.test(x)) errs.push(x); };
p.on('pageerror', (e) => addErr(e.message)); p.on('console', (m) => { if (m.type() === 'error' || m.text().includes('[icons]')) addErr(m.text()); });
let fails = 0; const check = (n, ok, info = '') => { if (!ok) fails++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}${info ? '  — ' + info : ''}`); };
const wait = (ms) => p.waitForTimeout(ms), E = (f, a) => p.evaluate(f, a);
const until = async (fn, ms = 15000, a) => { const t = Date.now(); while (Date.now() - t < ms) { if (await E(fn, a)) return true; await wait(200); } return false; };
await ownTown(p); await p.goto(process.env.LUMORA_URL || 'http://localhost:5199'); await p.waitForSelector('.ob-card', { timeout: 60000 }); await p.click('.ob-actions .btn.primary');
const inputs = p.locator('.ob-card input'); await inputs.nth(0).fill('hd' + Math.random().toString().slice(2, 10)); await inputs.nth(1).fill('secret12'); await inputs.nth(2).fill('secret12');
await p.click('.ob-actions .btn.primary'); await p.waitForSelector('.code'); await p.click('.ob-actions .btn.primary');
for (let i = 0; i < 9 && !(await p.$('.hud')); i++) { await wait(700); if (await p.$('.hood')) await p.locator('.hood').nth(i % 4).click(); const inp = await p.$('.ob-card input:not([type=password])'); if (inp && (await inp.inputValue()).length < 2) await inp.fill('דנה'); await p.click('.ob-actions .btn.primary', { timeout: 3000 }).catch(() => {}); }
await p.waitForSelector('.hud', { timeout: 30000 }); await wait(1000); await p.click('.dialog .btn.primary', { timeout: 2000 }).catch(() => {}); await p.click('.tut-actions .btn.ghost', { timeout: 2000 }).catch(() => {});
await wait(1200); for (let i = 0; i < 3; i++) { if (!(await E(() => !!document.querySelector('.backdrop')))) break; await p.keyboard.press('Escape'); await wait(300); } await p.click('.tut-actions .btn.ghost', { timeout: 1500 }).catch(() => {});
const setTime = (wd, h, m = 0) => E(([wd, h, m]) => { const s = window.__lumora.st(); let d = Math.floor(s.time.minutes / 1440); do d++; while (d % 7 !== wd); s.time.minutes = d * 1440 + h * 60 + m; }, [wd, h, m]);
const go = async (id) => { for (let k = 0; k < 3; k++) { await E((id) => import('/src/world/data.js').then((d) => { const l = window.__lumora, q = d.doorOf(d.placeById[id]); l.player.teleport(q.x + Math.sin(q.rot) * 5, q.z + Math.cos(q.rot) * 5, q.rot + Math.PI); l.cam.yaw = q.rot; }), id); await wait(500); if (k === 0) await p.screenshot({ path: `${OUT}/class-front-${id}.png` }); await p.keyboard.down('KeyW'); const ok = await until(() => !!window.__lumora.interior(), 5000); await p.keyboard.up('KeyW'); if (ok) { await wait(900); return true; } } return false; };
const toZone = async (re) => { const ok = await until((re) => window.__lumora.interior().zones.some((z) => z.kind === 'class' && new RegExp(re).test(z.label)), 30000, re); if (!ok) return false; await E((re) => { const l = window.__lumora, z = l.interior().zones.find((z) => z.kind === 'class' && new RegExp(re).test(z.label)); l.player.teleport(z.x, z.z, Math.PI); l.cam.yaw = 0; }, re); await wait(700); return true; };
await E(() => { const s = window.__lumora.st(); s.money = 2000; s.needs.energy = 100; });
const S = { dance: [0, 17], yoga: [1, 9], karate: [1, 17], art: [0, 11], cooking: [1, 12], piano: [0, 14] };
const id = ONLY;
if (ONLY === 'desk') {
  await setTime(0, 10); check('enter the community center', await go('community')); await p.screenshot({ path: `${OUT}/class-lobby.png` });
  for (const [n, x, z] of [['studio', -6, -2], ['kitchen', 6, -2], ['art', -9, 8.6], ['music', 9, 8.6]]) { await E(([x, z]) => { const l = window.__lumora; l.player.teleport(3000 + x, l.interior().IZ + z, Math.PI); l.cam.yaw = 0; l.cam.pitch = 0.45; l.cam.snap(l.player.pos); }, [x, z]); await wait(700); await p.screenshot({ path: `${OUT}/class-room-${n}.png` }); }
  await E(() => window.__lumora.ctx.classes.openDesk('timetable')); await wait(1200); check('timetable lists six classes', await p.locator('.cl-card').count() === 6); await p.screenshot({ path: `${OUT}/class-desk.png` });
  const m0 = await E(() => window.__lumora.st().money);
  await p.locator('.cl-card').first().locator('.btn.primary').click(); await wait(400);
  let r = await E(() => { const s = window.__lumora.st(); return [s.money, s.classes.signed.length, s.inbox[0].kind]; }); check('one class: paid 8 and a confirmation letter', r[0] === m0 - 8 && r[1] === 1 && r[2] === 'class', r.join());
  await p.locator('.cl-card').nth(1).locator('.btn').nth(1).click(); await wait(400); r = await E(() => { const s = window.__lumora.st(); return [s.money, s.classes.signed.length]; }); check('course: 4 meetings, 20% off', r[0] === m0 - 8 - 19 && r[1] === 5, r.join());
  await p.locator('.panel .tabs button').nth(2).click(); await wait(300); await p.screenshot({ path: `${OUT}/class-mine.png` });
  await p.locator('.cl-row .btn').first().click(); await wait(300); check('cancel gives the money back', await E(() => window.__lumora.st().money) === m0 - 19); await p.keyboard.press('Escape');
  await E(() => { const s = window.__lumora.st(), e = s.classes.signed[0]; s.time.minutes = e.start - 85; }); await wait(1500); check('reminder before the class', await E(() => window.__lumora.st().classes.signed[0].told === true));
  await E(() => { const s = window.__lumora.st(), e = s.classes.signed[0]; s.time.minutes = e.start + 121; }); await wait(1800); check('missed class: a message', await E(() => { const s = window.__lumora.st(); return s.classes.signed.length === 3 && /פספסת/.test(s.inbox[0].title.he); }));
  await E(async () => { const j = await import('/src/ui/jobs.js'), d = await import('/src/ui/dom.js'), s = window.__lumora.st(); d.openPanel({ title: 'הודעות', icon: 'mail', body: j.renderMessage(s.inbox[0], window.__lumora.ctx, () => {}) }); }); await wait(400); await p.screenshot({ path: `${OUT}/class-letter.png` });
} else if (ONLY === 'library') {
  await setTime(2, 12); check('enter the library', await go('library')); const m0 = await E(() => window.__lumora.st().money);
  await E(() => window.__lumora.ctx.classes.hire('cover')); await wait(1500); check('paid 5, the instructor walks in', await E(() => window.__lumora.st().money) === m0 - 5 && await E(() => window.__lumora.classes.lives.length === 1)); await p.screenshot({ path: `${OUT}/class-hire.png` });
} else { await setTime(S[id][0], S[id][1], 5); check('enter the community center', await go('community')); }
const paintAll = async () => { for (let n = 0; n < 6 && await p.$('.cp-canvas'); n++) { await p.locator('.cp-size').nth(2).click(); await p.locator('.cp-col').nth(n * 2).click(); const b = await p.locator('.cp-canvas').boundingBox(); for (let y = 0.06; y < 1; y += 0.13) { await p.mouse.move(b.x + 4, b.y + b.height * y); await p.mouse.down(); await p.mouse.move(b.x + b.width - 4, b.y + b.height * y, { steps: 6 }); await p.mouse.up(); } await wait(150); if (n === 1) await p.screenshot({ path: `${OUT}/class-paint.png` }); await p.locator('.cp-next').click(); await wait(200); } };
if (ONLY !== 'desk') {
  const solo = ONLY === 'library';
  check('the instructor is ready and the class can be joined', await toZone(solo ? 'סדנה' : 'להצטרף')); await p.screenshot({ path: `${OUT}/class-${id}-wait.png` });
  const m1 = await E(() => window.__lumora.st().money); await p.keyboard.press('KeyE'); check('class started', await until(() => !!window.__lumora.classes.active, 4000)); if (!solo) check('joining on the spot is paid', await E(() => window.__lumora.st().money) < m1);
  await wait(900);
  if (['dance', 'yoga', 'karate'].includes(id)) {
    let shots = 0; const t = Date.now();
    while (Date.now() - t < 80000 && await E(() => !!window.__lumora.classes.active)) {
      await p.waitForFunction(() => { const a = window.__lumora.classes.active; return !a || (!a.teacher.next && !document.querySelector('.cb-move.ok, .cb-move.no') && a.teacher.pose); }, null, { timeout: 8000 }).catch(() => {}); const k = await E(() => { const M = window.__lumora.classes.active, d = document.querySelector('.cb-move.hint'); if (d) return [...document.querySelectorAll('.cb-move')].indexOf(d); return null; });
      const pose = k ?? await E(async () => { const { MOVES } = await import('/src/game/classdata.js'), a = window.__lumora.classes.active; return a?.teacher.pose ? MOVES[a.def.id].findIndex((m) => m.pose === a.teacher.pose) : -1; });
      if (pose >= 0) { await p.keyboard.press('Digit' + (pose + 1)); if (shots < 6 && !(await E(() => !!document.querySelector('.cl-end')))) { await wait(650); await p.screenshot({ path: `${OUT}/class-${id}-${++shots}.png` }); } }
      await wait(150);
    }
  } else if (id === 'art' || id === 'library') await paintAll();
  else if (id === 'cooking') {
    for (let n = 0; n < 60 && await p.$('.cp-cook'); n++) {
      if (await p.$('.cp-area .cook-ings')) { if (n === 0) await p.screenshot({ path: `${OUT}/class-cook.png` }); const names = (await p.locator('.cp-bub span').textContent()).split(':')[1].split(',').map((x) => x.trim()); const used = await p.locator('.ing.used').count(); await p.locator('.cp-area .ing', { hasText: names[used] }).first().click(); }
      else if (await p.$('.cp-dough')) { await p.screenshot({ path: `${OUT}/class-knead.png` }); for (let k = 0; k < 16; k++) await p.locator('.cp-dough').click({ force: true }); }
      else if (await p.$('.stir')) { const b = await p.locator('.stir').boundingBox(), cx = b.x + b.width / 2, cy = b.y + b.height / 2; await p.screenshot({ path: `${OUT}/class-stir.png` }); await p.mouse.move(cx + 80, cy); await p.mouse.down(); for (let a = 0; a < 36 && await p.$('.stir'); a += 0.35) await p.mouse.move(cx + Math.cos(a) * 80, cy + Math.sin(a) * 80); await p.mouse.up(); }
      else if (await p.$('.cp-board')) { await p.screenshot({ path: `${OUT}/class-cut.png` }); for (let k = 0; k < 6; k++) await p.locator('.cp-cut').nth(k).click(); }
      else if (await p.$('.cp-tray')) { for (let k = 0; k < 9; k++) await p.locator('.cp-spot').nth(k).click(); }
      else if (await p.$('.cp-heat')) { await until(() => parseFloat(document.querySelector('.cp-needle')?.style.left || '100') >= 70, 9000); await p.screenshot({ path: `${OUT}/class-oven.png` }); await p.locator('.cp-stop').click().catch(() => {}); }
      await wait(150);
    }
  } else if (id === 'piano') {
    const t = Date.now(); let shot = 0;
    while (Date.now() - t < 75000 && await p.$('.cp-music')) { const n = await E(() => { const on = document.querySelector('.cp-staff .on'); return on ? Math.round((parseFloat(on.style.bottom) - 8) / 10) : -1; }); if (n >= 0) { await p.keyboard.press('Digit' + (n + 1)); if (!shot++) await p.screenshot({ path: `${OUT}/class-piano.png` }); } await wait(60); }
  }
  check('class finished with a result', await until(() => !!document.querySelector('.cl-end'), 6000)); await wait(700); await p.screenshot({ path: `${OUT}/class-${id}-end.png` });
  const r = await E(() => { const c = window.__lumora.st().classes; return { done: c.done, art: c.art.length, stars: document.querySelectorAll('.cl-stars .on').length }; }); check('counted, with 3 stars', r.done[solo ? 'cover' : id] === 1 && r.stars === 3, JSON.stringify(r));
  if (id === 'art' || solo) check('the painting is saved', r.art === 1); if (id === 'cooking') check('the food is in the bag', await E(() => { const i = window.__lumora.st().inventory; return !!(i.cookie || i.margherita || i.tomato_pasta); }));
  await p.locator('.cl-end .btn').click(); await wait(1200); check('free to walk again', await E(() => !document.body.classList.contains('in-class') && !window.__lumora.player.pose));
  check('everyone leaves the room', await until(() => window.__lumora.classes.lives.length === 0, 25000));
}
check('no console errors', errs.length === 0, errs.slice(0, 4).join(' | '));
console.log(fails ? `${fails} FAIL` : 'ALL PASS'); await browser.close(); process.exit(fails ? 1 : 0);
