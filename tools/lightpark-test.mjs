// The Square of Lights inside the city, day and night. node tools/lightpark-test.mjs [picture-prefix]
import { boot } from './_boot.mjs';
const { p, ev, until, ok, shot, done } = await boot({ out: process.argv[2] });
const hour = (h) => ev(async (h) => { const s = window.__lumora.st(); s.time.minutes = Math.floor(s.time.minutes / 1440) * 1440 + h * 60; }, h);
await hour(12); await ev(() => { const l = window.__lumora; l.player.teleport(-204, -104, -Math.PI / 2, 0); l.cam.yaw = Math.PI / 2; });
ok(await until(() => !!window.__lumora.ctx.embeds.get('lights').K, 0, 40000), 'the park is built when you come near'); await p.waitForTimeout(2500); await shot('gate-day');
await p.keyboard.down('KeyW'); ok(await until(() => window.__lumora.player.pos.x < -222, 0, 20000), 'you walk in from the street'); await p.keyboard.up('KeyW'); ok(await ev(() => !window.__lumora.regions.current), 'still in the city, no loading');
const at = async (x, z, yaw, n) => { await ev(([x, z, yaw]) => { const l = window.__lumora; l.player.teleport(x - 247, z - 104, yaw + Math.PI, 99); l.cam.yaw = yaw; }, [x, z, yaw]); await p.waitForTimeout(1300); await shot(n); };
const V = [[24, 3, Math.PI / 2, 'square'], [-10, -24, 0.9, 'pond'], [8, 24, -2.4, 'dance'], [-8, 24, 2.4, 'piano']];
const lit = () => ev(() => { const K = window.__lumora.ctx.embeds.get('lights').K; let n = 0, m = 0; K.root.traverse((o) => { if (o.isPoints && o.visible) n++; if (o.material?.emissiveIntensity > 0.5 && o.material.color) m++; }); return [n, m]; });
for (const [x, z, y, n] of V) await at(x, z, y, n + '-day'); const d = await lit(); await hour(22); await p.waitForTimeout(2500); const n = await lit(); console.log('lit day', d, 'night', n); ok(d[0] === 0 && n[0] === 3 && n[1] > d[1] + 3, 'ordinary by day, glowing by night');
for (const [x, z, y, k] of V) await at(x, z, y, k + '-night'); await at(36, 1, Math.PI / 2, 'gate-night'); await at(-28, 0, -Math.PI / 2, 'wide-night');
// a bench
await ev(() => { const l = window.__lumora, a = l.ctx.embeds.get('lights'), z = a.K.out.zones.filter((z) => z.seat); window.__seats = z.length; const q = z[4]; l.player.teleport(q.x + a.dx, q.z + a.dz, 0, 99); }); ok(await ev(() => window.__seats) > 40, 'many places to sit: ' + await ev(() => window.__seats)); await p.waitForTimeout(900); await p.keyboard.press('KeyE'); ok(await until(() => !!window.__lumora.player.seat, 0, 5000), 'you can sit on a bench'); await p.waitForTimeout(900); await shot('bench'); await p.keyboard.press('Space');
await p.waitForTimeout(500); await ev(() => { const l = window.__lumora, a = l.ctx.embeds.get('lights'), z = a.K.out.zones.find((z) => z.label?.en === 'Dance!'); l.player.teleport(z.x + a.dx, z.z + a.dz, 0, 99); }); await p.waitForTimeout(900); await p.keyboard.press('KeyE'); ok(await until(() => !!window.__lumora.regions.riding, 0, 5000), 'you can dance'); await p.waitForTimeout(1500); await shot('dancing');
await p.keyboard.press('KeyM'); await p.waitForTimeout(1200); await shot('map'); await p.keyboard.press('Escape');
console.log('fps', await ev(() => new Promise((r) => { let n = 0, t = performance.now(); const f = () => { n++; performance.now() - t > 2000 ? r((n / 2).toFixed(0) + ' calls ' + window.__lumora.renderer.info.render.calls) : requestAnimationFrame(f); }; f(); })));
await done();
