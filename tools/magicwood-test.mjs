// The Magic Forest inside Lumora's own forest. node tools/magicwood-test.mjs [picture-prefix]
import { boot } from './_boot.mjs';
const { p, ev, until, ok, shot, done } = await boot({ out: process.argv[2] });
ok(await ev(async () => !(await import('/src/world/regions/index.js')).REGIONS.forest), 'there is no far-away forest region any more');
await ev(() => { const l = window.__lumora; l.player.teleport(-85, -262, Math.PI, 0); l.cam.yaw = 0; });
ok(await until(() => !!window.__lumora.ctx.embeds.get('forest').K, 0, 40000), 'the forest is built when you come near'); await p.waitForTimeout(2500); await shot('gate');
ok(await ev(() => !window.__lumora.regions.current), 'you are still in the city');
// walk in on foot
await ev(() => { const l = window.__lumora; l.nav.go?.({ x: -85, z: -300 }); }); await p.keyboard.down('KeyW'); 
ok(await until(() => window.__lumora.player.pos.z < -290, 0, 40000), 'you can simply walk in'); await p.keyboard.up('KeyW');
const at = async (x, z, yaw, n) => { await ev(([x, z, yaw]) => { const l = window.__lumora; l.player.teleport(x - 85, z - 360, yaw + Math.PI, 99); l.cam.yaw = yaw; }, [x, z, yaw]); await p.waitForTimeout(1500); await shot(n); };
await at(0, 74, 0, 'arch'); await at(0, 26, 0, 'square'); await at(-46, -28, 0, 'cafe'); await at(20, -6, -1.4, 'pond'); await at(-10, -60, 0.8, 'treehouse');
ok(await ev(() => { const l = window.__lumora, a = l.ctx.embeds.at(l.player.pos); return a && a.view.zones.length > l.city.zones.length + 10 && a.view.colliders.length > 50; }), 'the zones and walls of the forest are active');
const g = await ev(async () => { const { groundAt } = await import('/src/world/terrain.js'); let m = 0; for (let i = 0; i < 72; i++) { const a = i / 72 * 6.283; const x = -85 + Math.sin(a) * 88.5, z = -360 + Math.cos(a) * 88.5; m = Math.max(m, Math.abs(groundAt(x, z))); } return m; }); ok(g < 0.12, 'the ground joins the city lawn without a step: ' + g.toFixed(3));
// ride, seat and quest inside the area
const near = (re) => ev((re) => { const l = window.__lumora, a = l.ctx.embeds.get('forest'), R = new RegExp(re), t = (z) => { const v = typeof z.label === 'function' ? z.label() : z.label; return typeof v === 'string' ? v : v ? v.he + ' ' + v.en : ''; }; const z = a.K.out.zones.find((z) => R.test(t(z))); if (!z) return null; l.player.teleport(z.x + a.dx, z.z + a.dz, 0, 99); return t(z); }, re);
console.log(await near('Ride the unicorn')); await until(() => !!window.__lumora.zone(), 0, 6000); await p.keyboard.press('KeyE'); ok(await until(() => !!window.__lumora.regions.riding, 0, 8000), 'the unicorn ride starts'); await p.waitForTimeout(2500); await shot('ride');
ok(await ev(() => { const q = window.__lumora.player.pos; return Math.hypot(q.x + 85, q.z + 360) < 88; }), 'the ride stays inside the forest'); ok(await until(() => !window.__lumora.regions.riding, 0, 90000), 'the ride ends');
await ev(async () => { const { placeById } = await import('/src/world/data.js'); const a = window.__lumora.ctx.embeds.get('forest'), c = a.K.places.find((q) => q.id === 'wood_cafe'); window.__cafe = c.pos; }); console.log('cafe', await ev(() => window.__cafe));
await near('Enter|כניסה').catch(() => {}); await ev(() => { const l = window.__lumora, a = l.ctx.embeds.get('forest'), z = a.K.out.zones.find((z) => z.kind === 'door' && z.place.id === 'wood_cafe'); l.player.teleport(z.x + a.dx, z.z + a.dz, 0, 99); }); await p.waitForTimeout(900); await p.keyboard.press('KeyE');
ok(await until(() => !!window.__lumora.interior(), 0, 15000), 'you can enter the toadstool café'); await p.waitForTimeout(1500); await shot('inside');
await ev(() => { const l = window.__lumora, z = l.interior().zones.find((z) => z.kind === 'exit'); l.player.teleport(z.x, z.z, 0, z.y0 ?? 0); }); await p.waitForTimeout(900); await p.keyboard.press('KeyE');
ok(await until(() => !window.__lumora.interior(), 0, 15000), 'and leave it'); await p.waitForTimeout(1200); ok(await ev(() => { const q = window.__lumora.player.pos; return Math.hypot(q.x + 85, q.z + 360) < 89 && !window.__lumora.regions.current; }), 'back in the forest, in the city'); await shot('out');
await ev(() => document.querySelector('.dock-btn, .hud')); await p.keyboard.press('KeyM'); await p.waitForTimeout(1200); await shot('map'); await p.keyboard.press('Escape');
console.log('fps', await ev(() => new Promise((r) => { let n = 0, t = performance.now(); const f = () => { n++; performance.now() - t > 2000 ? r((n / 2).toFixed(0) + ' calls ' + window.__lumora.renderer.info.render.calls) : requestAnimationFrame(f); }; f(); })));
await done();
