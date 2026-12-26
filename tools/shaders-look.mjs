// Which shader programs exist and why: node tools/shaders-look.mjs
import { boot } from './_boot.mjs';
const { p, ev, done } = await boot({}); await p.waitForTimeout(4000);
const look = (n) => ev((n) => { const l = window.__lumora, R = l.renderer, P = R.info.programs; const by = {}; P.forEach((q) => { by[q.name || q.type] = (by[q.name || q.type] || 0) + 1; }); const li = {}; l.scene.traverseVisible((o) => { if (o.isLight) li[o.type + (o.castShadow ? '*' : '')] = (li[o.type + (o.castShadow ? '*' : '')] || 0) + 1; }); return n + ' programs ' + P.length + ' ' + JSON.stringify(by) + ' lights ' + JSON.stringify(li); }, n);
console.log(await look('start'));
const c = await ev(async () => { const l = window.__lumora, R = l.renderer, t = performance.now(), n0 = R.info.programs.length; let mats = new Set(), vis = new Set(); l.scene.traverse((o) => { if (o.material) [].concat(o.material).forEach((m) => mats.add(m)); }); l.scene.traverseVisible((o) => { if (o.material) [].concat(o.material).forEach((m) => vis.add(m)); }); await R.compileAsync(l.scene, l.cam.camera); return [mats.size, vis.size, n0, R.info.programs.length, Math.round(performance.now() - t)]; }); console.log('materials, visible, programs before, after compile, ms', c);
console.log(await look('compiled'));
for (const [x, z] of [[0, 20], [60, 40], [-60, 60], [100, -40], [-100, -60], [40, -120], [-120, 20]]) { await ev(([x, z]) => { const l = window.__lumora; l.player.teleport(x, z, 1); l.cam.snap?.(l.player.pos); }, [x, z]); await p.waitForTimeout(2500); console.log(await look([x, z].join())); }
const keys = await ev(() => window.__lumora.renderer.info.programs.map((q) => q.cacheKey)); const rows = keys.map((k) => k.split(',')); const cnt = {}; rows.forEach((r) => { cnt[r.length] = (cnt[r.length] || 0) + 1; }); console.log('key lengths', cnt);
const len = +Object.entries(cnt).sort((a, b) => b[1] - a[1])[0][0], same = rows.filter((r) => r.length === len); for (let i = 0; i < len; i++) { const v = {}; same.forEach((r) => { const q = r[i].slice(0, 60); v[q] = (v[q] || 0) + 1; }); if (Object.keys(v).length > 1) console.log(i, JSON.stringify(v).slice(0, 420)); }
await done();
