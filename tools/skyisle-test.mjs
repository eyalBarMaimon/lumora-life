// The Floating Island: the cloud trampolines are on its upper island. node tools/skyisle-test.mjs [picture-prefix]
import { boot } from './_boot.mjs'; const { p, ev, until, ok, shot, done } = await boot({ out: process.argv[2] });
await ev(() => window.__lumora.regions.travel('skyisle', { gate: 'city' })); ok(await until(() => window.__lumora.regions.current && window.__lumora.regions.id === 'skyisle', null, 30000), 'arrived'); await p.waitForTimeout(2500);
const go = (x, z, y, r = Math.PI) => ev(([x, z, y, r]) => { const l = window.__lumora, R = l.regions.current.root.position.x; l.player.teleport(R + x, z, r, y); l.cam.yaw = r + Math.PI; l.cam.pitch = 0.22; l.cam.targetDist = 11; l.cam.snap(l.player.pos); }, [x, z, y, r]);
await go(-6, -44, 18.4, Math.PI + 0.4); await p.waitForTimeout(1500); await shot('upper');
for (const [x, z] of [[-17, -57], [-11, -51], [11, -51], [17, -57]]) { await go(x, z, 19); ok(await until(() => window.__lumora.player.pos.y > 21, null, 5000), `the trampoline at ${x}, ${z} throws you up`); } await shot('jump');
await done();
