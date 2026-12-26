// Quick feature checks: instant home teleport (from street and from a shop), direct navigation route.
import { chromium } from 'playwright-core';
import { ownTown } from './_town.mjs';
const OUT = process.argv[2] || 'tools/shots';
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: [...(process.env.SOFT_GL ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--use-angle=d3d11', '--enable-gpu']), '--ignore-gpu-blocklist'] });
const p = await browser.newPage({ viewport: { width: 1366, height: 860 } });
const errs = []; const addErr = (x) => { if (!/WebSocket|\[vite\]|409 \(Conflict/.test(x)) errs.push(x); };   // the test server runs without hot reload
p.on('pageerror', (e) => addErr(e.message)); p.on('console', (m) => { if (m.type() === 'error' || m.text().includes('[icons]')) addErr(m.text()); });
let fails = 0; const check = (n, ok, info = '') => { if (!ok) fails++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}${info ? '  — ' + info : ''}`); };
const wait = (ms) => p.waitForTimeout(ms);
await ownTown(p); await p.goto(process.env.LUMORA_URL || 'http://localhost:5199'); await p.waitForSelector('.ob-card');
await p.click('.ob-actions .btn.primary');
const inputs = p.locator('.ob-card input');
await inputs.nth(0).fill('ft' + Date.now().toString().slice(-8)); await inputs.nth(1).fill('secret12'); await inputs.nth(2).fill('secret12');
await p.click('.ob-actions .btn.primary'); await p.waitForSelector('.code'); await p.click('.ob-actions .btn.primary');
for (let i = 0; i < 8 && !(await p.$('.hud')); i++) { await wait(700); if (await p.$('.hood')) await p.locator('.hood').nth(2).click(); const inp = await p.$('.ob-card input:not([type=password])'); if (inp && (await inp.inputValue()).length < 2) await inp.fill('Tester'); const b = await p.$('.ob-actions .btn.primary'); if (b) await b.click(); }
await p.waitForSelector('.hud', { timeout: 40000 }); await wait(1500);
await p.click('.dialog .btn.primary').catch(() => {});
await p.click('.tut-actions .btn.ghost', { timeout: 3000 }).catch(() => {});   // skip the big tutorial card
const E = (fn, a) => p.evaluate(fn, a);
await E(() => { const l = window.__lumora; l.st().money = 5000; l.player.teleport(0, 30); });
await wait(500);
const money0 = await E(() => window.__lumora.st().money);
await p.click('#btnHome').catch(() => E(() => window.__lumora.ctx.goHome()));
await wait(1500);
check('home teleport from the street', await E(() => { const l = window.__lumora, i = l.interior(); return !!i && l.st().profile.home && Math.abs(l.player.pos.x - 3000) < 20; }));
check('teleport is free', (await E(() => window.__lumora.st().money)) === money0);
await p.screenshot({ path: `${OUT}/tp-home.png` });
// exit, go into the cafe, teleport home from inside
await E(() => { const l = window.__lumora; const s = l.st(); s.time.minutes = s.time.minutes - (s.time.minutes % 1440) + 12 * 60; });
await E(() => import('/src/world/data.js').then((d) => { const l = window.__lumora, c = d.placeById.cafe, door = d.doorOf(c); l.player.teleport(3000, 9.5); }));
await wait(2500);
await E(() => import('/src/world/data.js').then((d) => { const l = window.__lumora, door = d.doorOf(d.placeById.cafe); l.player.teleport(door.x + Math.sin(door.rot) * 3, door.z + Math.cos(door.rot) * 3, door.rot + Math.PI); l.cam.yaw = door.rot; }));
await wait(700); await p.keyboard.down('KeyW'); await wait(1500); await p.keyboard.up('KeyW'); await wait(1500);
const inCafe = await E(() => !!window.__lumora.interior());
await E(() => window.__lumora.ctx.goHome()); await wait(1500);
if (errs.length) console.log('ERRS so far:', errs.slice(0, 4).join(' | '));
await p.screenshot({ path: `${OUT}/tp-from-shop.png` });
check('home teleport from inside a shop', inCafe && await E(() => { const l = window.__lumora; return !!l.interior() && Math.abs(l.player.pos.x - 3000) < 20; }), 'was inside: ' + inCafe);
// direct navigation (through the game's own nav instance)
await E(() => { const l = window.__lumora; if (l.interior()) l.ctx.interact && 0; });
const r = await E(() => {
  const l = window.__lumora, n = l.nav; const a = { x: -120, z: -100 }, b = { x: 100, z: 120, name: 'x' };
  const len = (pts) => pts.reduce((s, p, i) => (i ? s + Math.hypot(p.x - pts[i - 1].x, p.z - pts[i - 1].z) : 0), 0);
  const t0 = performance.now(); n.start(b, 'walk', a, { walk: 5, vehicle: 10 }); const ms = performance.now() - t0;
  const pts = n.path.map((p) => ({ x: p.x, z: p.z })); n.cancel();
  let hits = 0; for (let i = 1; i < pts.length; i++) { const p0 = pts[i - 1], p1 = pts[i], k = Math.ceil(Math.hypot(p1.x - p0.x, p1.z - p0.z)); for (let s = 0; s <= k; s++) { const x = p0.x + (p1.x - p0.x) * s / k, z = p0.z + (p1.z - p0.z) * s / k; if (l.city.colliders.some((c) => c.minX != null && x > c.minX && x < c.maxX && z > c.minZ && z < c.maxZ)) hits++; } }
  const inStart = l.city.colliders.some((c) => c.minX != null && a.x > c.minX && a.x < c.maxX && a.z > c.minZ && a.z < c.maxZ); return { direct: Math.round(len(pts)), road: 460, points: pts.length, ms: Math.round(ms), hits, inStart, pts: pts.map((p) => [Math.round(p.x), Math.round(p.z)]) };
});
check('direct route shorter than the road route', r.direct < r.road * 0.85, JSON.stringify(r));
check('direct route is fast to compute', r.ms < 400, r.ms + ' ms');
check('direct route does not cross buildings', r.hits === 0, 'hits ' + r.hits);
// traffic: simulate 4 minutes of driving in fixed steps and look for cars overlapping a bus
const tr = await E(() => {
  const l = window.__lumora, T = l.transit; let worst = 0, overlaps = 0, steps = 0;
  const corners = (v) => { const a = v.mesh.rotation.y, c = Math.cos(a), s = Math.sin(a), w = v.half.w - 0.1, h = v.half.l - 0.15; return [[-w, -h], [w, -h], [-w, h], [w, h], [0, h], [0, -h], [0, 0]].map(([lx, lz]) => ({ x: v.pos.x + lx * c + lz * s, z: v.pos.z - lx * s + lz * c })); };
  for (let i = 0; i < 2400; i++) {
    const before = T.vehicles.map((v) => v.s); T.update(0.1, null, [], null); steps++; T.vehicles.forEach((v, k) => { const d = v.s - before[k]; v.__d = (v.__d || 0) + (d >= 0 ? d : d + v.route.len); });
    for (const b of T.vehicles) { if (b.kind !== 'bus') continue;
      for (const c of T.vehicles) { if (c.kind !== 'car' || Math.hypot(c.pos.x - b.pos.x, c.pos.z - b.pos.z) > 12) continue;
        let hit = 0; for (const p of corners(c)) { const q = T.toLocal(b, p.x, p.z); if (Math.abs(q.x) < b.half.w - 0.05 && Math.abs(q.z) < b.half.l - 0.05) hit++; }
        if (hit) { overlaps++; worst = Math.max(worst, hit); if (overlaps % 60 === 1) { const q = T.toLocal(b, c.pos.x, c.pos.z); (window.__ov ||= []).push({ i, bus: b.id, car: c.id, q: [+q.x.toFixed(1), +q.z.toFixed(1)], dot: +(b.dir.x * c.dir.x + b.dir.z * c.dir.z).toFixed(2), bs: +b.speed.toFixed(1), cs: +c.speed.toFixed(1), dw: +b.dwell.toFixed(1), cb: +c.blockedT.toFixed(1), bb: +b.blockedT.toFixed(1) }); } } } }
  }
  const moved = T.vehicles.map((v) => v.__d || 0);
  return { steps, overlaps, worst, ov: window.__ov, minMoved: Math.round(Math.min(...moved)) };
});
check('every vehicle keeps driving', tr.minMoved > 150, 'min ' + tr.minMoved + ' m in 4 min');
check('cars never drive into a bus', tr.overlaps === 0, JSON.stringify(tr));
// bank: the walkthrough shows on the first visit only
await E(() => document.querySelector('.panel .x')?.click());
const openBank = () => E(() => import('/src/world/data.js').then((d) => import('/src/ui/places.js').then((m) => m.openPlacePanel(d.placeById.bank, 'main', window.__lumora.ctx))));
await openBank(); await wait(500);
const steps = await E(() => document.querySelectorAll('.bank-intro .bi-dots i').length);
for (let k = 0; k < steps; k++) { if (k === 3) await p.screenshot({ path: `${OUT}/bank-intro-savings.png` }); await p.click('.bi-nav .btn.primary'); await wait(250); }
check('bank walkthrough on first visit', steps === 7 && (await E(() => !!document.querySelector('.bank-cards'))), steps + ' steps');
await E(() => document.querySelector('.panel .x')?.click()); await wait(200);
await openBank(); await wait(400);
check('walkthrough not repeated', await E(() => !document.querySelector('.bank-intro') && !!document.querySelector('.bank-cards')));
await E(() => document.querySelector('.panel .x')?.click());
check('no console errors', errs.length === 0, errs.slice(0, 4).join(' | '));
await browser.close(); process.exit(fails ? 1 : 0);
