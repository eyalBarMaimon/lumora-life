// Smoke test: sign-up, creator, then every major system (movement, jump, swimming / diving, buses, residents, map,
// phone, wardrobe) and HUD layouts on desktop, phone portrait, phone landscape and tablet.
// Usage: npm run dev  (in another terminal), then  node tools/smoke-test.mjs [outDir]
import { chromium } from 'playwright-core';
import fs from 'node:fs';

const OUT = process.argv[2] || 'tools/shots';
fs.mkdirSync(OUT, { recursive: true });
const URL = process.env.LUMORA_URL || 'http://localhost:5199';
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: [...(process.env.SOFT_GL ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--use-angle=d3d11', '--enable-gpu']), '--ignore-gpu-blocklist', ...(process.env.LUMORA_GPU === 'low' ? ['--force_low_power_gpu', '--force-low-power-gpu'] : [])] });
const errors = [];
const results = [];
const check = (name, ok, info = '') => { results.push({ name, ok, info }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${info ? '  — ' + info : ''}`); };
const wait = (p, ms) => p.waitForTimeout(ms);
function watch(page, tag) {
  page.on('console', (m) => { if (m.type() === 'error' && !/WebSocket|\[vite\]/.test(m.text())) errors.push(`[${tag}] ${m.text()}`); if (m.type() === 'warning' && m.text().includes('[icons]')) errors.push(`[${tag}] ${m.text()}`); });
  page.on('pageerror', (e) => /WebSocket/.test(e.message) || errors.push(`[${tag}] PAGEERROR ${e.message}\n${e.stack}`));
}
const L = (page, fn, arg) => page.evaluate(fn, arg);
async function until(page, fn, ms = 15000) { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await page.evaluate(fn)) return true; await page.waitForTimeout(150); } return false; }

// HUD: nothing in the centre of the screen, clock in a top corner
async function centreFree(page, tag) {
  const r = await L(page, () => {
    const cx = innerWidth / 2, cy = innerHeight / 2; const hits = [];
    for (const el of document.querySelectorAll('.hud > *')) { if (el.classList.contains('hidden') || getComputedStyle(el).display === 'none') continue; const b = el.getBoundingClientRect(); if (b.width && cx > b.left && cx < b.right && cy > b.top && cy < b.bottom) hits.push(el.className); }
    const c = document.querySelector('.hud-clock').getBoundingClientRect();
    return { hits, clock: { x: Math.round(c.left), y: Math.round(c.top), w: Math.round(c.width) }, W: innerWidth };
  });
  check(`${tag}: screen centre is free`, r.hits.length === 0, r.hits.join(','));
  check(`${tag}: clock in a top corner`, r.clock.y < 30 && (r.clock.x < r.W * 0.2 || r.clock.x + r.clock.w > r.W * 0.8), JSON.stringify(r.clock));
}

// ---------------- desktop: full flow ----------------
// SMOKE_USER=<existing user> skips the desktop part and only tests the touch layouts with that account
const user = process.env.SMOKE_USER || 'smk' + Date.now().toString().slice(-8);
if (!process.env.SMOKE_USER) {
const desk = await browser.newPage({ viewport: { width: 1366, height: 820 } });
watch(desk, 'desktop');
var shot = (n, p = desk) => p.screenshot({ path: `${OUT}/${n}.png` });
await desk.goto(URL);
await desk.waitForSelector('.ob-card');
await shot('01-welcome');
await desk.click('.ob-actions .btn.primary');
const inputs = desk.locator('.ob-card input');
await inputs.nth(0).fill(user); await inputs.nth(1).fill('secret12'); await inputs.nth(2).fill('secret12');
await desk.click('.ob-actions .btn.primary');
await desk.waitForSelector('.code');
await desk.click('.ob-actions .btn.primary');
for (let i = 0; i < 4; i++) {
  await desk.waitForSelector('.steps');
  if (i === 1) await desk.fill('.ob-card input', 'Tester');
  if (i === 2) await desk.locator('.hood').nth(2).click();
  if (i === 3) {
    await wait(desk, 900); await shot('02-creator-hair');
    await desk.locator('.hair-opt').nth(12).click();
    await desk.locator('.cr-body .sw.wheel').first().click(); await wait(desk, 200);
    const disc = desk.locator('.cw-wrap').first(); const bb = await disc.boundingBox();
    await desk.mouse.click(bb.x + bb.width * 0.8, bb.y + bb.height * 0.3);
    await desk.locator('.cr-body input[type=checkbox]').first().check();
    await wait(desk, 300); await shot('03-creator-color-wheel');
    await desk.locator('.cr-tabs button').nth(1).click(); await wait(desk, 200);
    await desk.locator('.cr-body .me-opt').nth(2).click();
    await shot('04-creator-face');
    await desk.locator('.cr-tabs button').nth(3).click(); await wait(desk, 200);
    await desk.locator('.slot-chips .chip').nth(1).click(); await desk.locator('.cloth').nth(1).click();
    await shot('05-creator-outfit');
    await desk.locator('.cr-tabs button').nth(4).click(); await wait(desk, 200);
    await desk.locator('.set-opt').first().click();
    await desk.locator('.look-slot .btn').first().click();
    await shot('06-creator-sets');
    const look = await L(desk, () => window.__lumora ? null : JSON.parse(JSON.stringify(window.document.querySelector('.creator') ? 1 : 0)));
    void look;
  }
  await desk.locator('.ob-actions .btn.primary').click();
  await wait(desk, 250);
}
await desk.waitForSelector('.hud', { timeout: 40000 });
await wait(desk, 2500);
await desk.click('.dialog .btn.primary').catch(() => {});
await shot('06b-tutorial-card');
await desk.click('.tut-actions .btn.ghost').catch(() => {});   // the tutorial is a big centred card now: skip it for the layout checks
await shot('07-game-desktop');
await L(desk, () => window.__lumora.renderer.setPixelRatio(0.5)); // faster frames in software GL
const lookSaved = await L(desk, () => { const l = window.__lumora.st().look; return { hair: l.hair, hairHi: l.hairHi, saved: (window.__lumora.st().outfits || []).filter(Boolean).length, avatar: (window.__lumora.st().profile.avatar || '').slice(0, 10) }; });
check('creator choices saved', lookSaved.hairHi != null && lookSaved.saved >= 1 && lookSaved.avatar.startsWith('data:image'), JSON.stringify(lookSaved));

// HUD: nothing in the centre, clock in a corner
await centreFree(desk, 'desktop');

// walk, run, jump (on the open plaza: new players start at their front door, and walking into a door now enters)
await L(desk, () => { const l = window.__lumora; l.player.teleport(0, 24, Math.PI); l.cam.yaw = 0; });
await wait(desk, 300);
const p0 = await L(desk, () => ({ x: window.__lumora.player.pos.x, z: window.__lumora.player.pos.z }));
await desk.keyboard.down('KeyW'); await until(desk, () => { const p = window.__lumora.player.pos; return Math.hypot(p.x, p.z - 24) > 1.5; }, 8000); await desk.keyboard.down('ShiftLeft'); await wait(desk, 800);
const spd = await L(desk, () => window.__lumora.player.speedNow);
await desk.keyboard.up('ShiftLeft'); await desk.keyboard.up('KeyW');
const p1 = await L(desk, () => ({ x: window.__lumora.player.pos.x, z: window.__lumora.player.pos.z }));
check('walk moves the player', Math.hypot(p1.x - p0.x, p1.z - p0.z) > 1.2, `${Math.hypot(p1.x - p0.x, p1.z - p0.z).toFixed(1)} m`);
check('shift runs', spd > 7, `speed ${spd.toFixed(1)}`);
await L(desk, () => window.__lumora.player.teleport(0, 40));
await wait(desk, 200);
await desk.keyboard.press('Space');
let maxY = 0; for (let i = 0; i < 30; i++) { const y = await L(desk, () => window.__lumora.player.pos.y); maxY = Math.max(maxY, y); await wait(desk, 60); }
check('space jumps', maxY > 0.45, 'peak ' + maxY.toFixed(2));
await wait(desk, 900);
await shot('08-after-jump');

// camera orbit with mouse drag + collision with buildings
const yaw0 = await L(desk, () => window.__lumora.cam.yaw);
await desk.mouse.move(700, 400); await desk.mouse.down(); await desk.mouse.move(900, 380, { steps: 8 }); await desk.mouse.up();
const yaw1 = await L(desk, () => window.__lumora.cam.yaw);
check('mouse drag orbits the camera', Math.abs(yaw1 - yaw0) > 0.5, `${yaw0.toFixed(2)} → ${yaw1.toFixed(2)}`);
await L(desk, () => { const l = window.__lumora; l.player.teleport(60, 30); l.cam.yaw = Math.PI / 2; l.cam.targetDist = 30; });
await wait(desk, 800);
const camIn = await L(desk, () => { const c = window.__lumora.cam.camera.position; return window.__lumora.city.blocksCamera(c.x, c.y, c.z); });
check('camera does not enter buildings', !camIn);
await L(desk, () => { window.__lumora.cam.targetDist = 15; });

// swimming: pool, dive, sea, wade, fountain, lake
await L(desk, () => { const l = window.__lumora; l.st().time.minutes = Math.floor(l.st().time.minutes / 1440) * 1440 + 12 * 60; l.player.teleport(84, 99); });
await until(desk, () => window.__lumora.player.mode === 'swim', 4000);
const pool = await L(desk, () => ({ mode: window.__lumora.player.mode, y: window.__lumora.player.pos.y }));
check('deep pool → swimming', pool.mode === 'swim', JSON.stringify(pool));
await shot('09-swim-pool');
await desk.keyboard.down('KeyC'); await until(desk, () => window.__lumora.player.pos.y < -1.6, 8000); await wait(desk, 600);
const dive = await L(desk, () => ({ mode: window.__lumora.player.mode, under: window.__lumora.cam.underwater, y: window.__lumora.player.pos.y }));
await shot('10-dive');
await desk.keyboard.up('KeyC');
check('C dives under water', dive.mode === 'dive', JSON.stringify(dive));
await desk.keyboard.down('Space'); await until(desk, () => window.__lumora.player.mode === 'swim', 10000); await desk.keyboard.up('Space');
check('rise back to the surface', (await L(desk, () => window.__lumora.player.mode)) === 'swim');
// swim to the edge and climb out (pool spans x 69..91, deck at block top)
await L(desk, () => { const l = window.__lumora; l.player.teleport(89.5, 103.5); l.player.rot = 0; l.cam.yaw = Math.PI; });
await wait(desk, 500);
await desk.keyboard.down('KeyW'); await until(desk, () => window.__lumora.player.mode === 'ground', 15000); await wait(desk, 300); await desk.keyboard.up('KeyW');
const out = await L(desk, () => ({ mode: window.__lumora.player.mode, z: window.__lumora.player.pos.z.toFixed(1), y: window.__lumora.player.pos.y.toFixed(2) }));
check('climb out of the pool', out.mode === 'ground', JSON.stringify(out));
await wait(desk, 500);
check('underwater fog cleared after leaving the water', await L(desk, () => window.__lumora.scene.fog.far > 200 && !window.__lumora.cam.underwater), String(await L(desk, () => window.__lumora.scene.fog.far)));
await L(desk, () => window.__lumora.player.teleport(-20, 262));
await until(desk, () => window.__lumora.player.mode === 'swim', 4000);
check('sea → swimming', (await L(desk, () => window.__lumora.player.mode)) === 'swim');
await shot('11-swim-sea');
await L(desk, () => window.__lumora.player.teleport(-20, 239));
await wait(desk, 700);
check('shore → wading', (await L(desk, () => window.__lumora.player.mode)) === 'wade', await L(desk, () => window.__lumora.player.depth.toFixed(2)));
await L(desk, () => window.__lumora.player.teleport(0, 3.5));
await wait(desk, 900);
check('fountain is swimmable', ['swim', 'wade'].includes(await L(desk, () => window.__lumora.player.mode)), await L(desk, () => window.__lumora.player.mode));
await shot('12-fountain');
await L(desk, () => window.__lumora.player.teleport(0, -272));
await until(desk, () => window.__lumora.player.mode === 'swim', 4000);
check('lake is swimmable', (await L(desk, () => window.__lumora.player.mode)) === 'swim');

// buses: moving, not stuck, not inside buildings, ETAs, boarding, riding, alighting
const busA = await L(desk, () => window.__lumora.transit.buses().map((v) => ({ id: v.id, s: v.s, x: v.pos.x, z: v.pos.z })));
check('buses exist on every line', new Set(busA.map((b) => b.id.split('-')[0])).size === 4, `${busA.length} buses`);
const sim = await L(desk, () => {
  const tr = window.__lumora.transit, city = window.__lumora.city; const dist = {}; let inside = 0, stuckMax = 0;
  const still = {};
  for (let i = 0; i < 2400; i++) { // 120 simulated seconds
    tr.update(0.05, null);
    for (const v of tr.vehicles) {
      dist[v.id] = (dist[v.id] || 0) + v.speed * 0.05;
      still[v.id] = v.speed < 0.1 && !(v.dwell > 0) ? (still[v.id] || 0) + 0.05 : 0; stuckMax = Math.max(stuckMax, still[v.id]);
      if (city.colliders.some((c) => c.h && v.pos.x > c.minX + 0.3 && v.pos.x < c.maxX - 0.3 && v.pos.z > c.minZ + 0.3 && v.pos.z < c.maxZ - 0.3)) inside++;
    }
  }
  const buses = tr.buses(); return { minBus: Math.min(...buses.map((v) => dist[v.id])), minCar: Math.min(...tr.vehicles.filter((v) => v.kind === 'car').map((v) => dist[v.id])), inside, stuckMax: +stuckMax.toFixed(1), etas: tr.arrivals('st_plaza').map((a) => a.min) };
});
check('every bus keeps driving', sim.minBus > 300, `min ${sim.minBus.toFixed(0)} m in 120 s`);
check('every car keeps driving', sim.minCar > 300, `min ${sim.minCar.toFixed(0)} m`);
check('no vehicle inside a building', sim.inside === 0, `${sim.inside} samples`);
check('no vehicle stuck > 10 s', sim.stuckMax < 10, `${sim.stuckMax} s`);
check('stop boards have live ETAs', sim.etas.every((m) => Number.isFinite(m)), sim.etas.join(','));
await L(desk, () => { const l = window.__lumora; const s = l.st(); s.bank.transit = 20; l.player.teleport(21, 30); });
await wait(desk, 400);
await L(desk, () => window.__lumora.ctx.waitForBus('st_plaza', '1', 'st_urban'));
await wait(desk, 300);
await shot('13-waiting-for-bus');
// the bus comes, opens its doors and waits; we walk to the middle door and press E
const arrived = await L(desk, () => {
  const tr = window.__lumora.transit;
  // a fresh arrival (a bus that has been standing there a while may be about to leave)
  const fresh = () => { const b = tr.busAtStop('st_plaza', '1'); return b && b.dwell > 3 && b.door > 0.3; };
  for (let i = 0; i < 9000 && !fresh(); i++) tr.update(0.05, null);
  const v = tr.busAtStop('st_plaza', '1'); if (!v) return null;
  for (let i = 0; i < 40; i++) tr.update(0.05, null);   // doors fully open
  const B = window.__lumora.BUS, d = B.doors[1], p = tr.toWorld(v, -B.W / 2 - 1.1, d.z);
  window.__lumora.player.teleport(p.x, p.z, v.mesh.rotation.y + Math.PI / 2);
  window.__lumora.cam.yaw = v.mesh.rotation.y + Math.PI * 0.75; window.__lumora.cam.targetDist = 5;
  return { id: v.id, door: +v.door.toFixed(2) };
});
check('bus arrived and opened its doors', !!arrived && arrived.door > 0.6, JSON.stringify(arrived));
await wait(desk, 900);
await shot('14-bus-door');
const zb = await L(desk, () => window.__lumora.zone()?.kind);
const zdbg = await L(desk, () => { const l = window.__lumora, v = l.transit.buses().find((b) => b.atStop === 'st_plaza'); return JSON.stringify({ indoor: !!l.interior(), v: v && { id: v.id, dwell: +v.dwell.toFixed(1), door: +v.door.toFixed(2) }, p: [+l.player.pos.x.toFixed(1), +l.player.pos.z.toFixed(1)], mode: l.player.mode, panel: !!document.querySelector('.backdrop') }); });
check('standing at the open door offers boarding', zb === 'busdoor', `${zb} ${zdbg}`);
await desk.keyboard.press('KeyE'); await wait(desk, 900);
const inBus = await L(desk, () => { const l = window.__lumora, v = l.transit.state.ridingBus; if (!v) return null; const r = l.player.char.root.position; return { line: v.line.id, alight: l.transit.state.alightAt, dBus: +Math.hypot(r.x - v.pos.x, r.z - v.pos.z).toFixed(2), y: +r.y.toFixed(2) }; });
check('boarded through the door (E)', !!inBus && inBus.dBus < 6 && inBus.y > 0.3, JSON.stringify(inBus));
check('ride keeps the chosen destination', inBus?.alight === 'st_urban', inBus?.alight);
await shot('15-inside-bus');
// walk along the aisle towards the back
const lz0 = await L(desk, () => { const l = window.__lumora; l.player.teleport(8000, -0.2, Math.PI); l.cam.yaw = l.transit.state.ridingBus.mesh.rotation.y; return l.player.pos.z; });
await desk.keyboard.down('KeyW'); await until(desk, () => window.__lumora.player.pos.z < -1.4, 8000); await desk.keyboard.up('KeyW');
const walkIn = await L(desk, () => { const l = window.__lumora, B = l.BUS; const x = l.player.pos.x - 8000, z = l.player.pos.z; return { x: +x.toFixed(2), z: +z.toFixed(2), inside: x > B.inner.minX - 0.01 && x < B.inner.maxX + 0.01 && z > B.inner.minZ - 0.01 && z < B.inner.maxZ + 0.01 }; });
check('walk inside the bus (aisle)', Math.abs(walkIn.z - lz0) > 1 && walkIn.inside, JSON.stringify(walkIn));
await shot('16-bus-aisle');
// sit on a free seat
const seatI = await L(desk, () => { const l = window.__lumora, B = l.BUS, v = l.transit.state.ridingBus; const i = B.seats.findIndex((s, k) => !v.mesh.userData.seatsTaken[k] && s.x < 0 && s.x > -0.8 && !s.bench); l.player.teleport(8000 + 0.05, B.seats[i].z, Math.PI); return i; });
await wait(desk, 300);
const zs = await L(desk, () => window.__lumora.zone()?.kind);
await desk.keyboard.press('KeyE'); await wait(desk, 1500);
const seated = await L(desk, () => { const l = window.__lumora; return { seat: !!l.player.seat, zone: l.zone()?.kind }; });
check('sit on a bus seat (E)', zs === 'busseat' && seated.seat, JSON.stringify({ zs, ...seated, seatI }));
await wait(desk, 2500);
await shot('17-seated-in-bus');
const ride = await L(desk, () => { const l = window.__lumora, v = l.transit.state.ridingBus, r = l.player.char.root.position, c = l.cam.camera.position; const lc = l.transit.toLocal(v, c.x, c.z); return { speed: +v.speed.toFixed(1), dBus: +Math.hypot(r.x - v.pos.x, r.z - v.pos.z).toFixed(2), camInside: Math.abs(lc.x) < l.BUS.W / 2 && Math.abs(lc.z) < l.BUS.L / 2 }; });
check('seated player rides with the bus, camera inside', ride.dBus < 6.5 && ride.camInside, JSON.stringify(ride));
// ride to the requested stop, then walk to the door and get off
const atDest = await L(desk, () => {
  const tr = window.__lumora.transit, v = tr.state.ridingBus;
  for (let i = 0; i < 9000 && !(v.atStop === 'st_urban' && v.door > 0.9); i++) tr.update(0.05, null);
  return { at: v.atStop, dwell: +v.dwell.toFixed(1) };
});
check('bus reaches the requested stop and waits', atDest.at === 'st_urban' && atDest.dwell > 5, JSON.stringify(atDest));
await L(desk, () => { const l = window.__lumora, B = l.BUS; l.player.teleport(8000 - 0.75, B.doors[1].z, -Math.PI / 2); });
await until(desk, () => window.__lumora.zone()?.kind === 'busexit', 6000);
const zx = await L(desk, () => window.__lumora.zone()?.kind);
await shot('18-bus-exit-door');
await desk.keyboard.press('KeyE'); await wait(desk, 800);
const alighted = await L(desk, () => { const l = window.__lumora; const c = l.cam.camera.position; return { riding: !!l.transit.state.ridingBus, x: Math.round(l.player.pos.x), z: Math.round(l.player.pos.z), onKerb: l.player.pos.y > 0.2, camOut: Math.hypot(c.x - l.player.pos.x, c.z - l.player.pos.z) < 12 }; });
check('got off through the door at the chosen stop', zx === 'busexit' && !alighted.riding && Math.hypot(alighted.x + 100, alighted.z + 112) < 18 && alighted.onKerb, JSON.stringify({ zx, ...alighted }));
await wait(desk, 600);
await shot('19-after-bus');

// residents
await L(desk, () => { const l = window.__lumora; l.player.teleport(0, 20); });
await wait(desk, 1500);
const res = await L(desk, () => { const R = window.__lumora.residents; const p = window.__lumora.player.pos; return { total: R.list.length, near: R.list.filter((b) => b.c.root.visible).length, states: [...new Set(R.list.map((b) => b.state))] }; });
check('AI residents around', res.total >= 15 && res.near >= 1, JSON.stringify(res));
const opened = await L(desk, () => { const l = window.__lumora, R = l.residents; const b = R.list.find((x) => !x.hidden) || R.list[0]; b.pos.set(l.player.pos.x + 1.2, 0, l.player.pos.z); b.state = 'activity'; b.actT = 60; return b.username; });
await wait(desk, 400);
await until(desk, () => window.__lumora.zone()?.kind === 'resident', 6000);
await desk.keyboard.press('KeyE'); await desk.waitForSelector('.chat-topics .pill', { timeout: 8000 }).catch(() => {});
await shot('20-resident-chat');
await desk.locator('.chat-topics .pill').first().click(); await wait(desk, 300);
await desk.locator('.resident .seg button').nth(2).click(); await wait(desk, 300);
const disclosure = await desk.locator('.ai-note').count();
check('resident profile discloses AI', disclosure === 1, opened);
await shot('21-resident-profile');
await desk.keyboard.press('Escape');
// invitation card
await L(desk, () => { const l = window.__lumora, R = l.residents; const b = R.list[3]; b.pos.set(l.player.pos.x + 1.5, 0, l.player.pos.z + 1); b.state = 'activity'; b.pendingInvite = 'coffee'; b.state = 'approach'; });
await wait(desk, 1800);
const inv = await desk.locator('.invite-card:not(.hidden)').count();
check('resident walks up with an invitation', inv === 1);
await shot('22-invite');
await desk.locator('.invite-card .btn.ghost').click().catch(() => {});

// map + phone + wardrobe
await desk.keyboard.press('KeyM'); await wait(desk, 900); await shot('23-map');
await desk.mouse.click(683, 420); await wait(desk, 200);
await desk.keyboard.press('Escape');
await desk.keyboard.press('KeyP'); await wait(desk, 500); await shot('24-phone');
await desk.locator('.app').first().click(); await wait(desk, 500);
await desk.locator('.app-body .tab').nth(1).click(); await wait(desk, 400); await shot('25-citygo-linemap');
await desk.keyboard.press('Escape');
await desk.keyboard.press('KeyL'); await wait(desk, 900); await shot('26-wardrobe');
await desk.keyboard.press('Escape');
// night + rain
await L(desk, () => { const l = window.__lumora; l.st().time.minutes = Math.floor(l.st().time.minutes / 1440) * 1440 + 22 * 60; l.player.teleport(0, 24); });
await wait(desk, 1600); await shot('27-night-plaza');
// English LTR
await L(desk, () => { window.__lumora.st().settings.lang = 'en'; });
await desk.keyboard.press('KeyP'); await wait(desk, 400); await desk.locator('.app').last().click(); await wait(desk, 300);   // settings is the last app
await desk.locator('.app-body .pill').nth(1).click(); await wait(desk, 400); await desk.keyboard.press('Escape');
const dir = await L(desk, () => document.documentElement.dir);
check('English switches to LTR', dir === 'ltr', dir);
await wait(desk, 600); await shot('28-english-ltr');
await L(desk, () => { window.__lumora.st().settings.lang = 'he'; });
await desk.keyboard.press('KeyP'); await wait(desk, 300); await desk.locator('.app').last().click(); await wait(desk, 200); await desk.locator('.app-body .pill').nth(0).click(); await desk.keyboard.press('Escape');
const fps = await L(desk, () => new Promise((r) => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 2000) requestAnimationFrame(f); else r(n / 2); }; requestAnimationFrame(f); }));
console.log('desktop fps (software GL):', fps);
await L(desk, () => window.__lumora.st && import('/src/core/state.js').then((m) => m.saveNow('test')));

await desk.close();
}

// ---------------- touch devices ----------------
const ONLY = process.env.SMOKE_ONLY;   // e.g. SMOKE_ONLY=tablet
async function device(name, viewport) {
  if (ONLY && ONLY !== name) return;
  const ctx = await browser.newContext({ viewport, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  const page = await ctx.newPage(); watch(page, name);
  await page.goto(URL);
  await page.waitForSelector('.ob-card');
  await page.locator('.ob-actions .btn').nth(1).click();
  const ins = page.locator('.ob-card input');
  await ins.nth(0).fill(user); await ins.nth(1).fill('secret12');
  await page.locator('.ob-actions .btn.primary').click();
  // if the account's profile wasn't saved yet, login lands in the setup wizard (language first): click through it
  for (let i = 0; i < 6; i++) {
    const at = await page.waitForSelector('.hud, .steps', { timeout: 90000 }).then((e) => e.evaluate((n) => n.classList.contains('hud') ? 'hud' : 'steps')).catch(() => 'none');
    if (at !== 'steps') break;
    if (await page.locator('.ob-card input').count()) await page.fill('.ob-card input', 'Tester').catch(() => {});
    if (await page.locator('.hood').count()) await page.locator('.hood').first().click().catch(() => {});
    await page.locator('.ob-actions .btn.primary').click().catch(() => {});
    await wait(page, 400);
  }
  await page.waitForSelector('.hud', { timeout: 90000 }).catch(async (e) => { await page.screenshot({ path: `${OUT}/fail-${name}.png` }); console.log(await page.evaluate(() => document.querySelector('#ui')?.innerText.slice(0, 400))); throw e; });
  await wait(page, 2500);
  await page.click('.tut-actions .btn.ghost').catch(() => {});
  await L(page, () => { const l = window.__lumora; l.renderer.setPixelRatio(0.6); l.player.teleport(-40, 40); l.st().time.minutes = Math.floor(l.st().time.minutes / 1440) * 1440 + 11 * 60; });
  await wait(page, 800);
  await page.screenshot({ path: `${OUT}/30-${name}.png` });
  await centreFree(page, name);
  const lay = await L(page, () => {
    const j = document.querySelector('.joystick').getBoundingClientRect(), a = document.querySelector('.act-jump').getBoundingClientRect();
    return { joyLeft: j.left < innerWidth / 2, actRight: a.left > innerWidth / 2, cls: document.documentElement.className };
  });
  check(`${name}: joystick left, actions right`, lay.joyLeft && lay.actRight, lay.cls);
  // joystick drive
  const jb = await page.locator('.joy-zone').boundingBox();
  const cx = jb.x + 90, cy = jb.y + jb.height - 90;
  const before = await L(page, () => ({ x: window.__lumora.player.pos.x, z: window.__lumora.player.pos.z }));
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: cx, y: cy }] });
  for (let i = 1; i <= 6; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: cx, y: cy - i * 8 }] }); await wait(page, 30); }
  await until(page, () => window.__lumora.player.speedNow > 1, 6000); await wait(page, 1500);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  const after = await L(page, () => ({ x: window.__lumora.player.pos.x, z: window.__lumora.player.pos.z }));
  check(`${name}: joystick moves the player`, Math.hypot(after.x - before.x, after.z - before.z) > 1.5);
  // jump button
  await page.locator('.act-jump').dispatchEvent('pointerdown');
  check(`${name}: jump button`, await until(page, () => window.__lumora.player.mode === 'air', 5000));
  await page.locator('.act-jump').dispatchEvent('pointerup');
  await wait(page, 800);
  // open map + phone screenshots
  await page.locator('#btnMap').click(); await wait(page, 900); await page.screenshot({ path: `${OUT}/31-${name}-map.png` });
  await page.locator('.panel .x').click();
  await page.locator('#btnLook').click(); await wait(page, 900); await page.screenshot({ path: `${OUT}/32-${name}-wardrobe.png` });
  await page.locator('.panel .x').click();
  await L(page, () => window.__lumora.player.teleport(-10, 262)); await wait(page, 1200);
  await page.screenshot({ path: `${OUT}/33-${name}-swim.png` });
  console.log(name, 'memory MB:', await L(page, () => Math.round(performance.memory.usedJSHeapSize / 1048576)), JSON.stringify(await L(page, () => window.__lumora.renderer.info.memory)));
  await ctx.close();
}
await device('phone-portrait', { width: 390, height: 844 });
await device('phone-landscape', { width: 844, height: 390 });
await device('tablet', { width: 1024, height: 1366 });

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
console.log('ERRORS:', errors.length ? errors.join('\n---\n') : 'none');
await browser.close();
