// The snow mountain exists only in winter and the desert only in summer. node tools/season-test.mjs [picture-prefix]
import { boot } from './_boot.mjs';
const { p, ev, until, ok, shot, done } = await boot({ out: process.argv[2] });
const G = await ev(async () => { const d = await import('/src/world/data.js'); return ['g_snow', 'g_desert'].map((id) => ({ id, season: d.placeById[id].season, ...d.doorOf(d.placeById[id]) })); });
const state = (g) => ev((g) => { const l = window.__lumora, q = l.city.gates.seasonal.find((x) => x.p.id === g.id); return { seen: q.hold.visible, zone: l.city.zones.some((z) => z.id === g.id), bump: q.mine.filter((c) => l.city.colliders.includes(c)).length, badge: l.city.badges.list.some((b) => b.place.id === g.id && !b.off) }; }, g);
for (const g of G) for (const s of [0, 1, 2, 3]) {
  await ev((s) => { window.__lumora.st().time.minutes = (s * 7 + 2) * 1440 + 11 * 60 + 58; }, s); await until((s) => window.__lumora.city.gates.seasonal.some((q) => q.p.season === s && q.on) || (s % 2 === 0 && window.__lumora.city.gates.seasonal.every((q) => !q.on)), s, 9000);
  const q = await state(g), on = s === g.season; ok(on ? q.seen && q.zone && q.bump > 5 && q.badge : !q.seen && !q.zone && !q.bump && !q.badge, `${g.id} in season ${s}: ${on ? 'here' : 'not there at all'}`);
  if (on || s === (g.season + 1) % 4) { await ev((g) => { const l = window.__lumora; l.player.teleport(g.x + Math.sin(g.rot) * 44, g.z + Math.cos(g.rot) * 44, g.rot + Math.PI); l.cam.yaw = g.rot; l.cam.pitch = 0.08; l.cam.targetDist = 9; }, g); await p.waitForTimeout(1500); await shot(`${g.id}-${s}`); }
}
await done();
