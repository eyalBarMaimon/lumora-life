// Special areas that are part of the city itself: the magic forest, the light park and the cloud path. They are made with the same
// kit as the far regions (local coordinates around 0,0) and are moved as a whole to their place on the city map. Each one is built
// once, when the player first comes near or when the game has a quiet moment, and is drawn only when it is close enough to be seen.
import * as THREE from 'three';
import { createKit, RX } from '../world/kit.js';
import { setEmbeds } from '../world/terrain.js';
import { AREAS, inArea, areaGap } from '../world/areas/index.js';
import { deferCharacters } from '../world/character.js';

export function createEmbeds({ scene, player, city, makeApi, bindQuests, onBuilt }) {
  const list = Object.values(AREAS).map((def) => {
    const [ax, az] = def.at, dx = ax - RX, dz = az, a = { def, id: def.id, x: ax, z: az, dx, dz, R: def.radius, K: null, busy: false, near: false, holder: new THREE.Group(), view: null, wrap: new WeakMap() };
    a.holder.position.set(dx, 0, dz); a.holder.name = 'area:' + def.id; a.host = { get K() { return a.K; }, get id() { return def.id; }, dx, dz }; return a;
  });
  // what the terrain asks: only answers inside the circle of an area that is ready
  setEmbeds(list.map((a) => ({ in: (x, z) => inArea(a.def, x, z), sea: a.id === 'hoods', get on() { return !!a.K; }, ground: (x, z, y) => a.K.out.ground(x - a.dx, z - a.dz, y), water: (x, z, t, y) => a.K.out.water(x - a.dx, z - a.dz, t, y), kind: (x, z) => a.K.out.waterKind(x - a.dx, z - a.dz) })));
  async function build(a) {
    if (a.K || a.busy) return; a.busy = true;
    try {
      const mod = await a.def.load(); const K = createKit(a.holder, a.def); K.api = makeApi(a.host); K.params = {}; K.embedded = true; deferCharacters(true); a.K = null;
      try { mod.build(K); bindQuests(K, a.host); K.finish(); } finally { deferCharacters(false); }
      for (const p of K.places) { p.pos = [p.pos[0] + a.dx, p.pos[1] + a.dz]; delete p.region; p.area = a.id; }
      a.K = K; K.spots = (K.spots || []).map((s) => ({ ...s, x: s.x + a.x, z: s.z + a.z })); scene.add(a.holder); a.stamp = 0; onBuilt?.(a);
    } catch (e) { console.error('[area]', a.id, e); a.failed = true; } finally { a.busy = false; }
  }
  // zones keep moving with their animals, so each one is wrapped once and reads the live position
  const wrapZone = (a, q) => { let w = a.wrap.get(q); if (!w) { w = Object.create(q, { x: { get: () => q.x + a.dx }, z: { get: () => q.z + a.dz } }); a.wrap.set(q, w); } return w; };
  const shiftC = (a, c) => (c.r !== undefined ? { ...c, x: c.x + a.dx, z: c.z + a.dz } : { ...c, minX: c.minX + a.dx, maxX: c.maxX + a.dx, minZ: c.minZ + a.dz, maxZ: c.maxZ + a.dz });
  function refresh(a) {
    const o = a.K.out, M = 14, close = city.colliders.filter((c) => { const x = c.r !== undefined ? c.x : (c.minX + c.maxX) / 2, z = c.r !== undefined ? c.z : (c.minZ + c.maxZ) / 2; return areaGap(a.def, x, z) < M + 40; });
    if (a.n !== o.colliders.length) { a.n = o.colliders.length; a.cols = o.colliders.map((c) => shiftC(a, c)); }
    a.view = { ...city, colliders: [...close, ...a.cols], zones: [...city.zones, ...o.zones.map((q) => wrapZone(a, q))], seats: [...(city.seats || []), ...(a.seats ||= o.seats.map((s) => ({ ...s, x: s.x + a.dx, z: s.z + a.dz })))], blocksCamera: (x, y, z) => city.blocksCamera(x, y, z) || o.blocksCamera(x - a.dx, y, z - a.dz) };
  }
  const pos = new THREE.Vector3(); let T = 0;
  const self = {
    list, get: (id) => list.find((a) => a.id === id), build,
    get ready() { return list.every((a) => a.K || a.failed); },
    // colliders, zones and seats of the area the player is in (together with those of the city around it)
    at(p) { for (const a of list) if (a.near && a.view && inArea(a.def, p.x, p.z, 8)) return a; return null; },
    async all() { for (const a of list) await build(a); },
    update(dt, p, night, away) {
      T += dt;
      for (const a of list) {
        const d = away ? 1e9 : areaGap(a.def, p.x, p.z), K = a.K;
        if (!K) { if (d < 90 && !a.failed) build(a); continue; }
        const show = d < (a.def.view || 210); if (a.holder.visible !== show) a.holder.visible = show; a.near = d < 12;
        if (!show) continue;
        if (a.near && T > a.stamp) { a.stamp = T + 0.4; refresh(a); }
        if (d < (a.def.live || 70)) { pos.set(p.x - a.dx, p.y, p.z - a.dz); K.update(dt, pos); } K.setNight(night);
      }
    },
    // some corners colour the sky (the sunset promenade)
    pal() { for (const a of list) if (a.near && a.K?.glow > 0.01) return { sky: a.K.glowColor, k: a.K.glow, fixed: true }; return null; },
    // solid things of an area around a point, in city coordinates
    solids(x, z) { const a = list.find((q) => inArea(q.def, x, z)); return a ? (a.K ? a.K.out.colliders.map((c) => shiftC(a, c)) : null) : []; },
    refreshSigns(c) { for (const a of list) a.K?.refreshSigns(c); }, setBadges(v) { for (const a of list) a.K?.badges?.setVisible?.(v); },
    // the areas on the maps: pictures made from their own ground, paths and houses
    draw(g, image) { for (const a of list) { if (!a.K) continue; const S = a.K.size; g.save(); g.beginPath(); if (a.def.half) g.rect(a.x - a.def.half[0], a.z - a.def.half[1], a.def.half[0] * 2, a.def.half[1] * 2); else g.arc(a.x, a.z, a.R - 1, 0, 7); g.clip(); g.drawImage(image(a.K), a.x - S / 2, a.z - S / 2, S, S); g.restore(); } },
    // houses and sights of the areas, for the pins of the map
    pins() { return list.flatMap((a) => (a.K ? [...a.K.places.map((p) => ({ p, area: a })), ...a.K.spots.map((s) => ({ s, area: a }))] : [])); },
  };
  return self;
}
