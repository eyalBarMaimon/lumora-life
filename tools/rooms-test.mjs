// Walk-in interiors: enter every building, check the rooms (zones reachable, spawn free, draw calls sane), take screenshots.
import { chromium } from 'playwright-core';
import { ownTown } from './_town.mjs';
const OUT = process.argv[2] || 'tools/shots';
const ONLY = process.argv[3] ? process.argv[3].split(',') : null;
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: [...(process.env.SOFT_GL ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--use-angle=d3d11', '--enable-gpu']), '--ignore-gpu-blocklist'] });
const p = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errs = []; const addErr = (x) => { if (!/WebSocket|\[vite\]|409 \(Conflict/.test(x)) errs.push(x); };   // the test server runs without hot reload
p.on('pageerror', (e) => addErr(e.message)); p.on('console', (m) => { if (m.type() === 'error' || m.text().includes('[icons]')) addErr(m.text()); });
let fails = 0; const check = (n, ok, info = '') => { if (!ok) fails++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}${info ? '  — ' + info : ''}`); };
const wait = (ms) => p.waitForTimeout(ms);
await ownTown(p); await p.goto(process.env.LUMORA_URL || 'http://localhost:5199'); await p.waitForSelector('.ob-card');
await p.click('.ob-actions .btn.primary');
const inputs = p.locator('.ob-card input');
await inputs.nth(0).fill('rt' + Date.now().toString().slice(-8)); await inputs.nth(1).fill('secret12'); await inputs.nth(2).fill('secret12');
await p.click('.ob-actions .btn.primary'); await p.waitForSelector('.code'); await p.click('.ob-actions .btn.primary');
for (let i = 0; i < 8 && !(await p.$('.hud')); i++) { await wait(700); if (await p.$('.hood')) await p.locator('.hood').nth(2).click(); const inp = await p.$('.ob-card input:not([type=password])'); if (inp && (await inp.inputValue()).length < 2) await inp.fill('Tester'); const b = await p.$('.ob-actions .btn.primary'); if (b) await b.click(); }
await p.waitForSelector('.hud', { timeout: 40000 }); await wait(1500);
await p.click('.dialog .btn.primary').catch(() => {});
await p.click('.tut-actions .btn.ghost', { timeout: 3000 }).catch(() => {});
const E = (fn, a) => p.evaluate(fn, a);
const until = async (fn, ms = 15000, a) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await E(fn, a)) return true; await wait(300); } return false; };
const ids = await E(() => import('/src/world/data.js').then((d) => { const l = window.__lumora, home = l.st().profile.home; return d.PLACES.filter((pl) => pl.id !== 'mall' && pl.id !== 'airport' && !pl.travel && !pl.region && !['landmark', 'secret'].includes(pl.type) && (!pl.home || pl.id === home)).map((pl) => pl.id); }));
for (const id of ids) {
  if (/^(mt|g|cb|pk)_/.test(id) || (ONLY && !ONLY.includes(id))) continue;   // stations, gates, cable stops and car parks are not walk-in rooms: metro-, gates- and transport-test cover them
  await E(() => { const s = window.__lumora.st(); s.time.minutes = s.time.minutes - (s.time.minutes % 1440) + 12 * 60; });
  if (await E(() => !!window.__lumora.interior())) {
    await E(() => { const l = window.__lumora; l.player.teleport(3000, 4.5, 0); l.cam.yaw = 0; }); await wait(700);
    await p.keyboard.down('KeyS'); const out = await until(() => !window.__lumora.interior(), 8000); await p.keyboard.up('KeyS'); await wait(700);
    if (!out) { check(`${id}: could not leave the previous building`, false); continue; }
  }
  let inside = false;
  for (let k = 0; k < 3 && !inside; k++) {
    await E(([id, k]) => import('/src/world/data.js').then((d) => { const l = window.__lumora, door = d.doorOf(d.placeById[id]), r = 4 + k * 2; l.player.teleport(door.x + Math.sin(door.rot) * r, door.z + Math.cos(door.rot) * r, door.rot + Math.PI); l.cam.yaw = door.rot; }), [id, k]);
    await wait(1200); await p.keyboard.down('KeyW'); inside = await until(() => !!window.__lumora.interior(), 6000); await p.keyboard.up('KeyW');
  }
  if (!inside) { check(`${id}: enter`, false); continue; }
  await wait(1500);
  const r = await E(() => {
    const l = window.__lumora, i = l.interior();
    const hit = (x, z) => i.colliders.some((c) => c.r != null ? Math.hypot(x - c.x, z - c.z) < c.r : x > c.minX && x < c.maxX && z > c.minZ && z < c.maxZ);
    const badZones = i.zones.filter((z) => z.kind === 'panel' && hit(z.x, z.z)).map((z) => z.tab + '@' + (z.x - 3000).toFixed(1) + ',' + z.z.toFixed(1));
    let meshes = 0; i.group.traverse((o) => { if (o.isMesh) meshes++; });
    l.renderer.render(l.scene, l.renderer.xr?.getCamera?.() ?? l.cam.camera ?? l.scene.children.find((c) => c.isCamera) ?? undefined);
    // every doorway stays clear: walk 1.1 m through it on both sides (centre and ±0.3 m)
    const blocked = (i.doors || []).filter((d) => !i.zones.some((z) => z.kind === 'staffonly' && Math.hypot(z.x - 3000 - d.x, z.z - d.z) < 0.5)).filter((d) => { for (let k = -1.1; k <= 1.1; k += 0.2) for (const lat of [-0.3, 0, 0.3]) { if (Math.abs(k) < 0.25) continue; const x = 3000 + d.x + (d.horiz ? lat : k), z = d.z + (d.horiz ? k : lat); if (hit(x, z)) return true; } return false; }).map((d) => d.x.toFixed(1) + ',' + d.z.toFixed(1));
    return { zones: i.zones.length, badZones, blocked, spawnFree: !hit(i.spawn.x, i.spawn.z), meshes, calls: l.renderer.info.render.calls };
  }).catch((e) => ({ err: e.message }));
  check(`${id}: rooms built, zones reachable, spawn free`, r && !r.err && r.badZones.length === 0 && r.blocked.length === 0 && r.spawnFree, JSON.stringify(r));
  // walk forward a bit (no getting stuck at the door)
  const z0 = await E(() => window.__lumora.player.pos.z);
  await p.keyboard.down('KeyW'); await wait(1500); await p.keyboard.up('KeyW');
  const z1 = await E(() => window.__lumora.player.pos.z);
  check(`${id}: can walk in`, z0 - z1 > 1.5, `${z0.toFixed(1)} → ${z1.toFixed(1)}`);
  await E(() => { const l = window.__lumora; l.player.teleport(3000, 7.6, Math.PI); l.cam.yaw = 0; l.cam.pitch = 0.5; l.cam.targetDist = 9; }); await wait(1200);
  await p.screenshot({ path: `${OUT}/room-${id}-a.png` });
  await E(() => { const l = window.__lumora; l.player.teleport(3000 + 9, 6, -Math.PI * 0.75); l.cam.yaw = Math.PI * 0.25; l.cam.pitch = 0.45; }); await wait(1200);
  await p.screenshot({ path: `${OUT}/room-${id}-b.png` });
  await E(() => { const l = window.__lumora; l.player.teleport(3000 - 9, 6, Math.PI * 0.75); l.cam.yaw = -Math.PI * 0.25; l.cam.pitch = 0.45; }); await wait(1200);
  await p.screenshot({ path: `${OUT}/room-${id}-c.png` });
}
check('no console errors', errs.length === 0, errs.slice(0, 5).join(' | '));
console.log(fails ? `${fails} FAIL` : 'ALL PASS');
await browser.close();
process.exit(fails ? 1 : 0);
