// Room layouts for the walk-in interiors: every place gets several real rooms separated by
// partition walls with doorways, filled with real-size 3D furniture (furniture.js), food (foods3d.js),
// pets and people. Room is W x D (26 x 20 m), entrance in the middle of the +z wall.
import { SCREEN } from '../film/hall.js';
import { POSTERS } from '../film/posters.js';
import { nowShowing } from '../film/films.js';
import * as THREE from 'three';
import { Lamp } from './lightrig.js';
import { themeRoom } from './roomtheme.js';
import * as F from './furniture.js';
import { buildFood } from './foods3d.js';
import { buildPetMesh, buildPetFurniture, buildEggMesh } from './creatures.js';
import { buildVehicleMesh } from './vehicles.js';
import { VEHICLES, FOOD_MENUS } from './data.js';
import { randomLook } from './character.js';
import { L } from '../core/i18n.js';
import { buildHomeItem, homeItemById, wallTexture, floorTexture, LIGHTS } from './homeitems.js';
import { buildCityView } from './cityview.js';
import { buildHoodView } from './hoodview.js';
import { pbr } from './mats.js';
import { drawIcon } from '../ui/icons.js';
import { floorMat, floorGeo, wallMat, wallGeo, sunPatch } from './roomstyle.js';
import { furnishCommunity, furnishStage } from './classrooms.js';
import { furnishHotelFloor } from './hotelfloors.js';
import { libraryDay } from '../game/classdata.js';
import { clock } from '../core/time.js';
import { furnishWorldRoom, WORLD_ROOMS } from './worldrooms.js';
import { cabinet, clawBox } from './arcade3d.js';

const tx = (en, he) => ({ en, he });

export function furnish(K) {
  const { deco, box, colliders, zones, th, place, opts, W, D, CEIL, IX, IZ } = K;
  const t = place.type;
  F.reseed(place.id.length * 977 + place.id.charCodeAt(0));
  let wallCol = th.wall;

  // ---------- helpers ----------
  const col = (x, z, ry, c) => {
    if (c == null) return;
    if (typeof c === 'number') { colliders.push({ x: IX + x, z: IZ + z, r: c }); return; }
    let [w, d] = c; if (Math.abs(Math.round(ry / (Math.PI / 2))) % 2) [w, d] = [d, w];
    box(x - w / 2, x + w / 2, z - d / 2, z + d / 2);
  };
  const put = (o, x, z, ry = 0, c, y) => { o.position.x = x; o.position.z = z; if (y != null) o.position.y = y; o.rotation.y = ry; deco.add(o); col(x, z, ry, c); return o; };
  // wall-mounted: side 'B' (back wall), 'L', 'R'; a = position along the wall
  const onWall = (o, side, a, y, off = 0.17) => {
    if (side === 'B') return put(o, a, -D / 2 + off, 0, null, y);
    if (side === 'L') return put(o, -W / 2 + off, a, Math.PI / 2, null, y);
    return put(o, W / 2 - off, a, -Math.PI / 2, null, y);
  };
  const live = (o, x, y, z, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; K.g.add(o); return o; };
  const food = (id, x, y, z, sc = 0.2, ry = 0) => { const f = buildFood(id); if (!f) return null; f.scale.setScalar(sc); f.position.set(x, y, z); f.rotation.y = ry; deco.add(f); return f; };
  const pet = (type, x, z, sc = 0.5, ry = 0, y = 0) => { const p = buildPetMesh(type, {}); p.scale.setScalar(sc); live(p, x, y, z, ry); K.petIdle.push(p); return p; };
  const lamp = (x, y, z, color = 0xffe2c4, i = 14, dist = 11) => { const l = new Lamp(color, i, dist, 1.6); l.position.set(x, y, z); K.g.add(l); K.lights.push(l); };
  const sign = (label, x, y, z, ry = 0, w = 1.6, bg = '#ffffff', fg = '#3b2d6b', icon = null) => put(F.sign3d(L(label), w, w * 0.24, bg, fg, icon), x, z, ry, null, y);
  const npc = (x, z, ry = 0, look) => { const c = K.clerk(x, z, look); c.root.rotation.y = ry; return c; };
  // floor finish for a room (tiles / carpet / wood) as a thin overlay
  let patches = 0;   // every patch lies a hair above the one before it, so that two of them never fight for the same height
  const floorPatch = (x1, z1, x2, z2, kind = 'tile', color = 0xffffff) => {
    if (K.st?.floor && (x2 - x1) * (z2 - z1) > 235) return;   // the whole hall already has its own floor
    const n = Math.min(6, patches++), fm = floorMat(kind, color, undefined, n + 1), m = F.P(deco, floorGeo(x1, z1, x2, z2, fm), fm, 0, 0.009 + n * 0.0035, 0);
    m.castShadow = false; m.receiveShadow = true;
  };
  // partition wall with doorways: wall(x1, z1, x2, z2, { doors: [[center, width]], h, color, glass, label })
  const wall = (x1, z1, x2, z2, o = {}) => {
    const h = o.h ?? CEIL, horiz = z1 === z2, a1 = horiz ? Math.min(x1, x2) : Math.min(z1, z2), a2 = horiz ? Math.max(x1, x2) : Math.max(z1, z2), c = horiz ? z1 : x1;
    const doors = (o.doors || []).map(([m, w]) => [m - w / 2, m + w / 2]).sort((p, q) => p[0] - q[0]);
    const segs = []; let a = a1; for (const [d1, d2] of doors) { if (d1 > a) segs.push([a, d1]); a = d2; } if (a < a2) segs.push([a, a2]);
    const own = o.color != null && K.st, wm = own ? wallMat({ up: 'plaster', color: o.color, low: 'panel', lowColor: new THREE.Color(o.color).multiplyScalar(K.dark0 ? 0.7 : 0.8).getHex(), rail: 0xffffff }) : o.color == null && K.wallMat ? K.wallMat : F.C(o.color ?? wallCol), metres = !!K.st && (own || o.color == null), trimM = F.C(o.trim ?? th.trim ?? th.accent), white = F.C(0xffffff), T = 0.14;
    const at = (m, len, y, hh, mat, thick = T) => { const gm = metres && mat === wm ? wallGeo(horiz ? len : thick, hh, horiz ? thick : len, y - hh / 2, m) : horiz ? F.BX(len, hh, thick) : F.BX(thick, hh, len); return F.P(deco, gm, mat, horiz ? m : c, y, horiz ? c : m); };
    for (const [s1, s2] of segs) {
      const len = s2 - s1, m = (s1 + s2) / 2;
      if (o.glass) { const gg = F.partitionGlass(len, h); put(gg, horiz ? m : c, horiz ? c : m, horiz ? 0 : Math.PI / 2); }
      else {
        at(m, len, h / 2, h, wm);
        at(m, len, 0.07, 0.14, trimM, T + 0.04);
        at(m, len + 0.02, h + 0.03, 0.06, white, T + 0.06);
        K.camWalls.push(horiz ? { minX: IX + s1 - 0.12, maxX: IX + s2 + 0.12, minZ: IZ + c - 0.2, maxZ: IZ + c + 0.2, h: h + 0.15 } : { minX: IX + c - 0.2, maxX: IX + c + 0.2, minZ: IZ + s1 - 0.12, maxZ: IZ + s2 + 0.12, h: h + 0.15 });
      }
      if (horiz) box(s1, s2, c - 0.14, c + 0.14); else box(c - 0.14, c + 0.14, s1, s2);
    }
    for (const [d1, d2] of doors) K.doors.push(horiz ? { x: (d1 + d2) / 2, z: c, horiz } : { x: c, z: (d1 + d2) / 2, horiz });
    // staff-only doorways: closed by a rope unless you work here in that role (interior.setAccess)
    if (o.staff) for (const [d1, d2] of doors) K.gates.push({ x: horiz ? (d1 + d2) / 2 : c, z: horiz ? c : (d1 + d2) / 2, horiz, w: d2 - d1, role: o.staff });
    for (const [d1, d2] of doors) {
      const m = (d1 + d2) / 2, len = d2 - d1;
      if (h > 2.25) at(m, len, (2.2 + h) / 2, h - 2.2, o.glass ? F.C(0xcdeeff, { transparent: true, opacity: 0.38, depthWrite: false }) : wm);   // lintel up to the ceiling
      for (const e of [d1, d2]) at(e, 0.08, 1.1, 2.2, white, T + 0.06);
      at(m, len + 0.16, 2.22, 0.08, white, T + 0.06);
      if (o.leaf !== false && !o.glass && len < 1.6) {   // door leaf standing open
        const leaf = new THREE.Group(); F.P(leaf, F.RB(len - 0.08, 2.1, 0.05, 0.02), o.door ?? 0xfff4ea, (len - 0.08) / 2, 1.05, 0); F.P(leaf, F.SP(0.04, 8), 0xd4af37, len - 0.2, 1.0, 0.04);
        put(leaf, horiz ? d1 + 0.04 : c + (o.swing ?? 1) * 0.05, horiz ? c + (o.swing ?? 1) * 0.05 : d1 + 0.04, horiz ? -(o.swing ?? 1) * 1.35 : Math.PI / 2 - (o.swing ?? 1) * 1.35);
      }
      if (o.label) sign(o.label, horiz ? m : c + 0.09 * (o.swing ?? 1), 2.5, horiz ? c + 0.09 * (o.swing ?? 1) : m, horiz ? ((o.swing ?? 1) < 0 ? Math.PI : 0) : ((o.swing ?? 1) > 0 ? Math.PI / 2 : -Math.PI / 2), 1.3);
    }
  };
  const win = (side, a, y = 1.65, w = 2.0, h = 1.5, curtain = 0xff9ec7) => { if (side !== 'B' && !K.dark0) { const s = sunPatch(w); s.position.set(side === 'L' ? -W / 2 : W / 2, 0.03, a); s.rotation.y = side === 'L' ? Math.PI / 2 : -Math.PI / 2; K.g.add(s); } return onWall(F.windowView(w, h, curtain), side, a, y, 0.16); };
  const pic = (side, a, y = 1.8, seed = 0, w = 0.8, h = 0.62) => onWall(F.picture(w, h, seed), side, a, y, 0.18);
  const plantAt = (x, z, kind = 0, pot = 0xffffff) => put(F.plant(kind, pot), x, z, 0, 0.32);

  // ======================================================================
  if (WORLD_ROOMS[t]) furnishWorldRoom(K, { put, onWall, live, lamp, sign, npc, floorPatch, wall, plantAt, food, win });
  if (t === 'food') {
    const id = place.menu || place.id;
    const S = { cafe: { booth: 0x5f8272, chair: 0xd98f6c, top: 0xf6e7d3, wall: 0xffe9ef, floor: 'wood', fc: 0xd9a066, title: 'Lumora Café' },
      burger: { booth: 0xff4d4d, chair: 0xffd34e, top: 0xffffff, wall: 0xfff3d6, floor: 'check', fc: 0xff4d4d, title: 'Burger Blast' },
      pizza: { booth: 0x3fae5a, chair: 0xff6b6b, top: 0xfff4ea, wall: 0xfff1e0, floor: 'check', fc: 0x3fae5a, title: 'Pizza Party' },
      gelato: { booth: 0xb69cff, chair: 0x9be7ff, top: 0xffffff, wall: 0xfff0fa, floor: 'tile', fc: 0xffd6ec, title: 'Gelato' },
      island: { booth: 0x0fb5ba, chair: 0xffd166, top: 0xfff4dc, wall: 0xe3fbf6, floor: 'wood', fc: 0xe0b878, title: 'Island' }, metro: { booth: 0x5b3df5, chair: 0xff4fd8, top: 0xffffff, wall: 0xe9e4ff, floor: 'check', fc: 0x7a63e8, title: 'Metro' },
      volcano: { booth: 0xe5432f, chair: 0xffb020, top: 0xffe9d2, wall: 0xffe3d0, floor: 'tile', fc: 0xc77a5e, title: 'Volcano' }, orient: { booth: 0xb4233c, chair: 0xf5c65d, top: 0xfff1d6, wall: 0xfff0dc, floor: 'wood', fc: 0xb87a4a, title: 'Orient' },
      sakura: { booth: 0xff5fa2, chair: 0x7fe3ff, top: 0xfff4f8, wall: 0xfff0f6, floor: 'wood', fc: 0xd9b48a, title: 'Sakura' },
      ship: { booth: 0x2f6fd8, chair: 0xffffff, top: 0xffffff, wall: 0xe6f2ff, floor: 'wood', fc: 0xd9b27c, title: 'Ship' }, snow: { booth: 0x5fa8d8, chair: 0xffffff, top: 0xfff4e4, wall: 0xeaf6ff, floor: 'wood', fc: 0xb98758, title: 'Snow' }, woods: { booth: 0x5fae5a, chair: 0xff9ec7, top: 0xf3e0c0, wall: 0xeaf7e0, floor: 'wood', fc: 0xa9784a, title: 'Woods' } }[id] || { booth: 0xff7aa2, chair: 0xffd34e, top: 0xffffff, floor: 'tile', fc: 0xffffff };
    const menu = (FOOD_MENUS[id] || FOOD_MENUS.cafe || []);
    floorPatch(-12.85, -3.4, 12.85, 9.85, S.floor, S.fc);
    // service counter with glass display case, register and food on show
    K.counter(0, -6, 7);
    npc(0, -7.2);
    put(F.register(), 2.6, -6.05, 0, null, 1.05);
    const showcase = menu.map((m) => m.id);
    for (let i = 0; i < 5; i++) { const id2 = showcase[i % Math.max(1, showcase.length)]; if (id2) food(id2, -3 + i * 0.7, 1.08, -5.85, 0.24, 0.3); }
    F.P(deco, F.BX(3.6, 0.42, 0.04), F.C(0xcdeeff, { transparent: true, opacity: 0.35, depthWrite: false }), -1.4, 1.27, -5.55);
    // back bar: cabinets, coffee machine, juice, plates; menu board with real prices
    put(F.counterBar(7, new THREE.Color(S.booth).multiplyScalar(0.85).getHex(), 0xf8f4ee), 0, -9.45);
    put(F.coffeeMachine(), -2.2, -9.45, 0, null, 1.06); put(F.coffeeMachine(), -1.4, -9.45, 0, null, 1.06);
    for (let i = 0; i < 4; i++) { const id2 = showcase[(i + 5) % Math.max(1, showcase.length)]; if (id2) food(id2, 0.6 + i * 0.75, 1.08, -9.5, 0.22); }
    onWall(F.menuBoard(L(tx('MENU', 'תפריט')), menu.slice(0, 8).map((m) => `${L(m.name)} ${m.price}₪`), 4.4, 1.5), 'B', 0, 2.45, 0.2);
    // kitchen (back left): cooking line, fridge, prep island, chef
    wall(-5, -9.85, -5, -3.4, { doors: [[-7.6, 1.2]], label: tx('Kitchen · staff only', 'מטבח · לעובדים בלבד'), swing: 1, staff: 'cook' });
    wall(-12.85, -3.4, -5, -3.4, { doors: [[-6.4, 1.2]], swing: -1, staff: 'cook' });
    floorPatch(-12.85, -9.85, -5, -3.4, 'tile', 0xe8f4ff);
    put(F.kitchenRun(5.2, 0xcfd6e0), -9.6, -9.5);
    put(F.fridge(0xe8ecf2), -12.4, -6.2, Math.PI / 2, [0.75, 0.7]);
    put(F.fridge(0xe8ecf2), -12.4, -5.3, Math.PI / 2, [0.75, 0.7]);
    F.P(deco, F.RB(2.4, 0.92, 0.9, 0.03), 0xc5cad4, -8.8, 0.46, -6.4); F.P(deco, F.RB(2.5, 0.05, 1.0, 0.02), 0xf8f4ee, -8.8, 0.94, -6.4); box(-10, -7.6, -6.9, -5.9);
    for (let i = 0; i < 4; i++) { const id2 = showcase[(i + 2) % Math.max(1, showcase.length)]; if (id2) food(id2, -9.9 + i * 0.7, 0.97, -6.4, 0.2); }
    if (opts.working !== 'cook') { npc(-8.8, -7.6, 0, { ...randomLook(), top: 'top_tee_white', hat: null }); F.P(deco, F.CY(0.14, 0.16, 0.26, 16), 0xffffff, -8.8, 1.83, -7.6); }   // chef + hat (you are the chef on your shift)
    lamp(-9, 3.4, -6.6, 0xfff2dd, 10, 9);
    // restrooms (back right)
    wall(5, -9.85, 5, -3.4, { doors: [] });
    wall(5, -3.4, 12.85, -3.4, { doors: [[6.4, 1.1]], label: tx('WC', 'שירותים'), swing: -1 });
    floorPatch(5, -9.85, 12.85, -3.4, 'tile', 0xdff3ff);
    for (const x of [9.2, 11.6]) { put(F.toilet(), x, -9.45, 0, [0.5, 0.7]); }
    for (const x of [8.0, 10.4]) { F.P(deco, F.BX(0.06, 2.0, 1.6), 0xb69cff, x, 1.05, -9.0); box(x - 0.05, x + 0.05, -9.85, -8.2); }
    put(F.vanity(1.0, 0xff9ec7), 5.45, -6.6, Math.PI / 2, [0.55, 1.0]);
    put(F.vanity(1.0, 0xff9ec7), 5.45, -5.2, Math.PI / 2, [0.55, 1.0]);
    plantAt(12.3, -4.0, 3, 0xffd34e);
    // dining hall: round tables set with real dishes, booths by the side walls, windows
    const tables = [[-8.6, -1.3], [-4.6, 0.6], [4.6, 0.6], [8.6, -1.3], [-8.6, 3.0], [8.6, 3.0], [-4.4, 4.4], [4.4, 4.4]];
    tables.forEach(([x, z], i) => {
      put(F.diningSet(1.0, 1.0, i % 3 ? 4 : 3, S.chair, S.top, true, true), x, z, i * 0.4, 1.0);
      const id2 = showcase[(i * 3) % Math.max(1, showcase.length)]; if (id2 && !opts.working) food(id2, x + 0.12, 0.8, z + 0.05, 0.17, i);
    });
    for (const s of [-1, 1]) for (const z of [7.3]) { put(F.dinerBooth(1.6, S.booth, S.top), s * 10.6, z, 0, [1.7, 2.5]); const id2 = showcase[s > 0 ? 1 : 2]; if (id2) food(id2, s * 10.6, 0.8, z, 0.18); }
    for (const s of [-1, 1]) put(F.dinerBooth(1.6, S.booth, S.top), s * 7.2, 7.5, 0, [1.7, 2.5]);
    win('L', 1.0, 1.7, 2.4, 1.5, S.booth); win('R', 1.0, 1.7, 2.4, 1.5, S.booth); win('L', 5.6, 1.7, 1.6, 1.4, S.booth); win('R', 5.6, 1.7, 1.6, 1.4, S.booth);
    put(F.bunting(24), 0, -1.0, 0, null, 3.7);
    put(F.bunting(24, [0xffd34e, 0xff7aa2, 0x8be08b]), 0, 3.5, 0, null, 3.75);
    plantAt(-12.2, -2.8, 2, 0xffffff); plantAt(12.2, -2.8, 2, 0xffffff); plantAt(-12.2, 9.2, 0); plantAt(12.2, 9.2, 0);
    put(F.balloonBunch(), 3.6, -4.2, 0, 0.3);
    if (!opts.working) { npc(1.8, 2.2, Math.PI * 0.8, { ...randomLook(), top: 'top_tee_white' }); npc(-6.6, 1.9, 2.2); npc(6.9, -0.2, -1.6); }   // waiter + guests (your shift brings its own)
    K.work = { kind: 'food', tables: tables.map(([x, z]) => ({ x, z })), pass: { x: 0, z: -5.05 }, passFood: { x: 0, y: 1.08, z: -5.95 }, stove: { x: -8.8, z: -5.3 }, kitchenOut: { x: -6.4, z: -2.6 }, door: { x: 0, z: 8.2 }, menu: menu.map((m) => m.id) };
  }
  // ======================================================================
  else if (t === 'clothing') {
    const pal = { street: [0x2b2b30, 0xff4d6d, 0xffd34e, 0x6ec6ff, 0xffffff], surf: [0x5ad1c6, 0xffd34e, 0xff9f5a, 0x6ec6ff, 0xffffff], boutique: [0xff9ec7, 0xb69cff, 0xfff1c9, 0xffffff, 0xff7aa2] }[place.id] || [0xff9ec7, 0x6ec6ff, 0xffd34e, 0xb69cff];
    floorPatch(-12.85, -9.85, 12.85, 9.85, 'wood', 0xf1dfc8);
    K.counter(7, -6, 5, th.accent, 'main'); if (!opts.working) npc(7, -7.2);
    K.work = { kind: 'clothing', till: { x: 7, z: -7.1 }, register: { x: 7, z: -4.9 }, browse: [{ x: -3, z: 1 }, { x: 2, z: 3 }, { x: -6, z: 4 }, { x: 4, z: -1 }, { x: -1, z: 5.5 }], door: { x: 0, z: 8.2 } };
    put(F.register(), 8.8, -6.05, 0, null, 1.05);
    onWall(F.shelfWall(4, 6), 'B', 7, 1.9); onWall(F.shelfWall(4, 6), 'B', 7, 1.3);
    // fitting rooms (3 cubicles with curtains, mirrors and benches) + a big standing mirror
    put(F.fittingRooms(3, th.accent), -8.6, -9.1, 0, [4.0, 1.5]);
    sign(tx('Fitting rooms', 'תאי מדידה'), -8.6, 2.75, -8.32, 0, 1.8);
    put(F.armchair(0xfff1c9), -11.9, -5.8, Math.PI / 2, 0.5); put(F.plant(0), -12.2, -7.4, 0, 0.3);
    const mirror = new THREE.Group(); F.P(mirror, F.RB(1.1, 2.1, 0.06, 0.05), 0xffd34e, 0, 1.15, 0); F.P(mirror, F.RB(0.95, 1.95, 0.02, 0.05), F.C(0xe6f6ff, { emissive: 0xbfe6ff, emissiveIntensity: 0.25 }), 0, 1.15, 0.035);
    put(mirror, -5.4, -7.6, -0.5, 0.4);
    zones.push({ kind: 'panel', tab: 'mirror', x: IX - 6.6, z: IZ - 6.4, r: 1.7, label: 'mirror' });
    // racks, folding tables, shoe wall, wall racks, mannequins
    put(F.clothesRack(2.0, pal), -6.5, -2.2, 0, [2.1, 0.7]); put(F.clothesRack(2.0, pal), -6.5, 1.6, 0, [2.1, 0.7]);
    put(F.clothesRack(2.0, pal), -2.8, -1.0, Math.PI / 2, [2.1, 0.7]);
    put(F.foldTable(1.6, 0.9, pal), 3.4, -1.6, 0, [1.7, 1.0]); put(F.foldTable(1.6, 0.9, pal), 3.4, 2.2, 0, [1.7, 1.0]);
    put(F.clothesRack(5, pal), -12.4, 3, Math.PI / 2, [5.1, 0.6]);
    put(F.shoeWall(4.4, 2.0), 12.6, 2.6, -Math.PI / 2, [4.4, 0.4]);
    put(F.bench(1.6, th.accent), 10.6, 2.6, -Math.PI / 2, [0.6, 1.7]);
    put(F.mannequin(pal[0], pal[1], pal[2]), -3.6, 6.6, 0.3, 0.35); put(F.mannequin(pal[1], pal[3] ?? 0xffffff, pal[0]), 3.6, 6.6, -0.3, 0.35);
    put(F.mannequin(pal[2], pal[0], pal[1]), 8.4, 7.4, -0.6, 0.35);
    F.P(deco, F.CY(1.2, 1.25, 0.18, 32), 0xffffff, 0, 0.09, 2.2).scale.set(1, 1, 0.8); col(0, 2.2, 0, 1.0);
    put(F.mannequin(pal[3] ?? 0xffffff, pal[2], pal[1]), -0.5, 2.2, 0.2, null, 0.18); put(F.mannequin(pal[0], pal[3] ?? 0x2b2b30, pal[2]), 0.5, 2.2, -0.2, null, 0.18);
    put(F.rug(4, 2.6, th.accent, 0xffffff, 'stripe'), 9.0, -1.6);
    put(F.glassCase(1.6, pal), 9.5, -1.6, 0, [1.7, 0.7]);
    win('R', 7.5, 1.7, 1.8, 1.5, th.accent); win('L', -1.5, 1.7, 1.8, 1.5, th.accent);
    plantAt(12.2, 9.2, 1); plantAt(-12.2, 9.2, 0);
    put(F.balloonBunch(pal), 5.6, -4.3, 0, 0.3);
    npc(-5.2, -0.2, 1.4); npc(2.6, 0.3, -2.2);
    for (const z of [-4.8, 4.2]) for (const x of [-6, 0, 6]) put(F.pendant(pal[(x + 6) / 6 % pal.length]), x, z, 0, null, CEIL);
  }
  // ======================================================================
  else if (t === 'grocery') {
    floorPatch(-12.85, -9.85, 12.85, 9.85, 'tile', 0xf2f8f2);
    K.counter(6, 5, 3.5); if (!opts.working) npc(6, 4.2, Math.PI);
    zones[zones.length - 1].z = IZ + 6.6;
    K.work = { kind: 'grocery', till: { x: 6, z: 3.9 }, register: { x: 6, z: 6.4 }, browse: [{ x: -2, z: -4.5 }, { x: -2, z: -1.1 }, { x: -2, z: 2.3 }, { x: 2.5, z: -4.5 }, { x: 2.5, z: 2.3 }], door: { x: 0, z: 8.2 } };
    put(F.checkout(2.4), 10.0, 5, 0, [2.4, 0.8]); npc(10.4, 4.2, Math.PI);
    const PAL = [[0xff5252, 0xffeb3b, 0x8bc34a, 0xffffff], [0x29b6f6, 0xffffff, 0xff9ec7], [0xffa726, 0x8d6e63, 0xfff1c9], [0xb69cff, 0xff7aa2, 0x6ec6ff]];
    const labels = [tx('Snacks', 'חטיפים'), tx('Drinks', 'משקאות'), tx('Bakery', 'מאפים'), tx('Home', 'לבית')];
    [-6.2, -2.8, 0.6].forEach((z, i) => { put(F.gondola(5.4, PAL[i]), -6.2, z, 0, [5.6, 1.1]); sign(labels[i], -6.2, 2.45, z, 0, 1.6, '#ffd34e', '#3b2d6b'); });
    for (const z of [-6, -2.6, 0.8]) put(F.fridgeCase(3.2), -12.45, z, Math.PI / 2, [3.3, 0.8]);
    put(F.fridgeCase(4.6, [0xffffff, 0xfff1c9, 0xff9ec7]), -6.4, -9.45, 0, [4.7, 0.8]);
    // fresh produce stands piled with real fruit and veg
    const fruit = ['apple', 'banana', 'orange', 'grapes', 'watermelon', 'carrot', 'tomato', 'avocado', 'mango', 'strawberry'];
    [[2.6, -3.2], [5.6, -3.2], [8.6, -3.2], [11.4, -0.6]].forEach(([x, z], i) => {
      put(F.produceStand(1.6), x, z, i === 3 ? -Math.PI / 2 : 0, [1.7, 1.0]);
      for (let k = 0; k < 6; k++) { const id = fruit[(i * 3 + k) % fruit.length]; const a = (k % 3) - 1, b = Math.floor(k / 3); const px = i === 3 ? x - 0.2 + b * 0.4 : x + a * 0.5, pz = i === 3 ? z + a * 0.5 : z - 0.2 + b * 0.4; food(id, px, 0.95, pz, 0.18, k); }
    });
    // bakery counter + bread on show
    put(F.counterBar(3.6, 0xd9a066, 0xfff4ea), 0.8, -8.0, 0, [3.7, 0.8]); npc(0.8, -9.1, 0);
    ['bread', 'croissant', 'banana_bread', 'donut_box', 'bagel'].forEach((id, i) => food(id, -0.6 + i * 0.7, 1.08, -8.0, 0.22));
    sign(tx('Fresh bakery', 'מאפייה טרייה'), 0.8, 2.6, -9.7, 0, 2.2, '#ffffff', '#b06a2c');
    // stock room
    wall(4.2, -9.85, 4.2, -6.0, { doors: [] });
    wall(4.2, -6.0, 12.85, -6.0, { doors: [[5.4, 1.2]], label: tx('Staff only', 'לעובדים בלבד'), swing: -1, staff: 'cashier' });
    for (let i = 0; i < 10; i++) F.P(deco, F.RB(0.7, 0.55, 0.55, 0.02), i % 3 ? 0xc8955a : 0xd9b382, 7 + (i % 4) * 1.4, 0.28 + Math.floor(i / 4) * 0.56, -9.2 + (i % 2) * 0.1);
    box(6.4, 12.5, -9.8, -8.6);
    put(F.productShelf(3.0, 2.2, 4), 10.5, -6.7, Math.PI, [3.0, 0.5]);
    // carts at the entrance, sale banners
    for (let i = 0; i < 4; i++) put(F.cart(), -4.2 - i * 0.35, 8.2, 0.1, null);
    box(-5.7, -3.8, 7.7, 8.8);
    put(F.cart(), -3.2, 3.6, 0.7, 0.5);
    sign(tx('SALE −30%', 'מבצע −30%'), 6, 3.0, 9.7, Math.PI, 2.4, '#ff4d6d', '#ffffff');
    put(F.bunting(24, [0x8be08b, 0xffd34e, 0xff7aa2]), 0, 7.2, 0, null, 3.7);
    plantAt(12.2, 9.2, 2); npc(-4.4, -4.5, 1.6); npc(5.6, -1.6, Math.PI);
  }
  // ======================================================================
  else if (t === 'bank') {
    floorPatch(-12.85, -9.85, 12.85, 9.85, 'tile', 0xe8eef6);
    K.counter(0, -6, 10); npc(-3, -7.2); npc(3, -7.2);
    for (const x of [-1.6, 1.6]) F.P(deco, F.BX(0.02, 0.7, 0.6), F.C(0xdff3ff, { transparent: true, opacity: 0.4, depthWrite: false }), x, 1.4, -6);
    put(F.vaultDoor(), 0, -9.6, 0, [2.6, 0.5]);
    sign(tx('VAULT', 'כספת'), 0, 2.95, -9.6, 0, 1.2, '#d4af37', '#ffffff');
    // two glass offices: advisor + manager
    for (const s of [-1, 1]) {
      const cx = s * 9.6;
      wall(s * 6.4, -9.85, s * 6.4, -3.6, { glass: true });
      wall(s * 6.4, -3.6, s * 12.85, -3.6, { glass: true, doors: [[s * 7.6, 1.2]] });
      floorPatch(Math.min(s * 6.4, s * 12.85), -9.85, Math.max(s * 6.4, s * 12.85), -3.6, 'carpet', s < 0 ? 0x9ad0ff : 0xb69cff);
      put(F.desk(1.6, 0.8, 0xf6e7d3, true, 'chart'), cx, -7.6, 0, [1.7, 0.9]);
      put(F.officeChair(0x2b6cb0), cx, -8.4, 0, null);
      put(F.chair(0x2b6cb0, 0xf6e7d3), cx - 0.5, -6.6, Math.PI, 0.3); put(F.chair(0x2b6cb0, 0xf6e7d3), cx + 0.5, -6.6, Math.PI, 0.3);
      put(F.filingCabinet(0x9ad0ff), s * 12.4, -9.3, -s * Math.PI / 2, [0.6, 0.6]);
      put(F.plant(1), s * 12.3, -4.3, 0, 0.3);
      pic('B', cx, 2.0, s < 0 ? 1 : 2, 1.2, 0.8);
      npc(cx, -8.6, 0, { ...randomLook(), top: 'top_jacket_white' });
      sign(s < 0 ? tx('Advisor', 'יועץ') : tx('Manager', 'מנהל'), s * 9.6, 2.85, -3.55, 0, 1.4);
    }
    // lobby: queue posts, waiting lounge, ATM, brochure stand
    put(F.queuePosts(5, 1.2), -2.4, -3.6, 0, null); box(-2.6, 2.6, -3.75, -3.45);
    K.sofa(-8, 5, 2.4, 0x4a5d7e, Math.PI / 2); box(-8.5, -7.5, 3.8, 6.2);
    put(F.armchair(0x2b6cb0), -8, 1.8, Math.PI / 2, 0.5); put(F.coffeeTable(0.9, 0.6), -6.6, 4.2, Math.PI / 2, 0.5);
    put(F.rug(3.6, 5, 0x2b6cb0, 0xffffff, 'stripe'), -7.2, 4);
    F.P(deco, F.RB(0.9, 1.7, 0.7, 0.05), 0x2b6cb0, 10, 0.85, 4); F.P(deco, F.BX(0.5, 0.35, 0.02), K.basic(0x9fe6ff), 10, 1.35, 3.64); box(9.5, 10.5, 3.6, 4.4);
    for (const ax of [10, 11.2]) { const ad = F.P(deco, new THREE.PlaneGeometry(0.78, 1.5), new THREE.MeshBasicMaterial({ map: F.canvasTex('atm-back', 128, 246, (x, w, h) => { const q = x.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#2b5fa8'); q.addColorStop(1, '#16294d'); x.fillStyle = q; x.fillRect(0, 0, w, h); drawIcon(x, 'coin', w / 2, 82, 74, '#ffd98a', 2.2); x.fillStyle = '#ffffff'; x.textAlign = 'center'; x.font = 'bold 34px Rubik, Arial'; x.fillText('ATM', w / 2, 168); x.fillStyle = '#ffd98a'; x.fillRect(24, 190, w - 48, 5); x.fillRect(40, 206, w - 80, 5); }) }), ax, 0.88, 4.36); ad.castShadow = false; }
    zones.push({ kind: 'panel', tab: 'atm', x: IX + 10, z: IZ + 2.6, r: 1.5, label: 'atm' });
    F.P(deco, F.RB(0.9, 1.7, 0.7, 0.05), 0x2b6cb0, 11.2, 0.85, 4); F.P(deco, F.BX(0.5, 0.35, 0.02), K.basic(0x9fe6ff), 11.2, 1.35, 3.64); box(10.7, 11.7, 3.6, 4.4);
    sign(tx('ATM 24/7', 'כספומט 24/7'), 10.6, 2.2, 3.62, 0, 1.6, '#2b6cb0', '#ffffff');
    put(F.waterCooler(), 12.3, 7.5, 0, 0.3); put(F.plant(2), 12.2, 9.2, 0, 0.4); put(F.plant(2), -12.2, 9.2, 0, 0.4);
    win('L', -1.5, 1.7, 2.2, 1.5, 0x9ad0ff); win('R', -0.5, 1.7, 2.2, 1.5, 0x9ad0ff);
    put(F.chandelier(0xd4af37), 0, 1.2, 0, null, CEIL);
    onWall(F.wallClock(), 'B', 4.6, 2.9, 0.2);
    npc(-1.2, -2.6, Math.PI); npc(-6.6, 2.0, 1.4);
  }
  // ======================================================================
  else if (t === 'cityhall') {
    floorPatch(-12.85, -9.85, 12.85, 9.85, 'check', 0xd8c3a5);
    K.counter(-4.6, -5, 5, 0x8b5e34, 'tasks'); npc(-4.6, -6.2);
    sign(tx('Reception', 'קבלה'), -4.6, 2.2, -5.3, 0, 1.6, '#8b5e34', '#ffffff');
    // elevators
    for (const x of [-4.6, -2.4]) put(F.elevatorDoors(), x, -9.75, 0, [1.7, 0.3]);
    sign(tx('Elevators', 'מעליות'), -3.5, 2.95, -9.7, 0, 1.6);
    // mayor's office
    wall(3.4, -9.85, 3.4, -2.6, {});
    wall(3.4, -2.6, 12.85, -2.6, { doors: [[5.2, 1.3]], label: tx("Mayor's office", 'לשכת ראש העיר'), swing: -1 });
    floorPatch(3.4, -9.85, 12.85, -2.6, 'carpet', 0x8b2d3a);
    F.P(deco, F.RB(2.4, 0.78, 1.1, 0.03), 0x5c3d22, 7, 0.39, -6); F.P(deco, F.RB(2.5, 0.05, 1.2, 0.02), 0x7a5232, 7, 0.8, -6); box(5.8, 8.2, -6.6, -5.4);
    put(F.officeChair(0x8b2d3a), 7, -7.1, 0);
    put(F.tableLamp(0xfff1c9), 6.1, -6.1, 0, null, 0.82); put(F.globe(), 7.9, -6.0, 0, null, 0.82);
    F.P(deco, F.RB(0.3, 0.02, 0.22, 0.01), 0xffffff, 7, 0.83, -5.8);
    const mayor = K.clerk(7, -7.2, { skin: 0xe0a47a, hair: 'short', hairColor: 0xf4f0e8, eyeColor: 0x3b2a1a, face: 'smile', top: 'top_jacket_white', bottom: 'bot_pants_black', shoes: 'shoes_black', hat: null, glasses: 'glasses_round', bag: null, necklace: null });
    mayor.isMayor = true;
    zones.push({ kind: 'panel', tab: 'mayor', x: IX + 7, z: IZ - 4.2, r: 1.9, label: 'mayor' });
    put(F.flag(0x3a86ff, 0xffffff), 5.0, -9.2, 0.4, 0.25); put(F.flag(0xffd34e, 0x8b5e34), 9.0, -9.2, -0.4, 0.25);
    put(F.bookcase(2.2, 2.2), 12.6, -6.4, -Math.PI / 2, [2.2, 0.4]);
    put(F.armchair(0x8b2d3a), 4.4, -4.0, Math.PI / 2, 0.5); put(F.plant(2), 12.0, -3.3, 0, 0.4);
    pic('B', 7, 2.05, 3, 1.4, 0.9);
    // meeting room (glass)
    wall(-8.4, -9.85, -8.4, -2.6, { glass: true, doors: [[-3.6, 1.2]] });
    wall(-12.85, -2.6, -8.4, -2.6, { glass: true });
    floorPatch(-12.85, -9.85, -8.4, -2.6, 'carpet', 0x6ec6ff);
    put(F.meetingTable(3.2, 0x3a86ff), -10.6, -6.4, Math.PI / 2, [1.4, 3.4]);
    const scr = new THREE.Group(); F.P(scr, F.BX(2.0, 1.15, 0.06), 0x15151c, 0, 0, 0); F.P(scr, new THREE.PlaneGeometry(1.9, 1.05), K.basic(0xffffff, { map: F.screenTex('chart') }), 0, 0, 0.035);
    onWall(scr, 'B', -10.6, 1.7, 0.2);
    sign(tx('Meeting room', 'חדר ישיבות'), -10.6, 2.95, -2.55, 0, 1.8);
    // public hall: projects board, suggestion box, waiting benches, city model, flags
    onWall(F.noticeBoard(2.6, 1.6), 'L', 1.6, 1.7, 0.18);
    sign(tx('City projects', 'פרויקטים בעיר'), -12.65, 2.8, 1.6, Math.PI / 2, 2.2, '#ffd166', '#3b2d6b');
    zones.push({ kind: 'panel', tab: 'projects', x: IX - 11.2, z: IZ + 1.6, r: 1.7, label: 'projects' });
    F.P(deco, F.RB(0.6, 1.1, 0.5, 0.04), 0xd62828, -10, 0.55, 5.4); F.P(deco, F.BX(0.3, 0.03, 0.02), 0x3a3a46, -10, 1.0, 5.66); box(-10.35, -9.65, 5.1, 5.7);
    zones.push({ kind: 'panel', tab: 'suggest', x: IX - 9, z: IZ + 6, r: 1.5, label: 'suggest' });
    put(F.waitingRow(4, 0x8b5e34), -5.5, 1.2, 0, [2.5, 0.6]); put(F.waitingRow(4, 0x8b5e34), -5.5, 3.2, 0, [2.5, 0.6]);
    // city model on a plinth
    F.P(deco, F.RB(2.6, 0.9, 1.8, 0.05), 0xffffff, 6, 0.45, 3.6); box(4.6, 7.4, 2.6, 4.6);
    F.P(deco, F.BX(2.4, 0.04, 1.6), 0x8be08b, 6, 0.92, 3.6);
    for (let i = 0; i < 14; i++) { const hh = 0.1 + F.rnd() * 0.35; F.P(deco, F.BX(0.18, hh, 0.18), [0xff9ec7, 0x9ad0ff, 0xffd34e, 0xfff1c9, 0xb69cff][i % 5], 5.0 + (i % 5) * 0.5, 0.94 + hh / 2, 3.0 + Math.floor(i / 5) * 0.5); }
    F.P(deco, F.CY(0.12, 0.12, 0.02, 16), 0x6ec6ff, 6.5, 0.95, 4.2);
    sign(tx('Our city', 'העיר שלנו'), 6, 1.6, 4.55, 0, 1.4);
    put(F.flag(0x3a86ff, 0xffffff), -3.4, 8.6, 0, 0.25); put(F.flag(0x3a86ff, 0xffffff), 3.4, 8.6, 0, 0.25);
    put(F.rug(2.4, 8, 0xd62828, 0xffd34e, 'stripe'), 0, 4.5);
    put(F.chandelier(0xd4af37), 0, 0, 0, null, CEIL);
    for (const x of [-11, 11]) put(F.plant(2, 0xffffff), x, 9, 0, 0.4);
    win('R', 6.2, 1.7, 2.2, 1.6, 0xd62828);
    npc(-5.5, 1.5, 0); npc(5.8, 5.4, Math.PI);
  }
  // ======================================================================
  else if (t === 'community') furnishCommunity({ put, onWall, wall, floorPatch, sign, npc, plantAt, win, food, lamp, deco, randomLook, L }, K);
  // ======================================================================
  else if (t === 'library') {
    floorPatch(-12.85, -9.85, 12.85, 9.85, 'wood', 0xc9a27a);
    for (let i = 0; i < 7; i++) put(F.bookcase(2.2, 2.6, 0.4, 0x8b5e34, 6), -11.6 + i * 2.25, -9.6, 0, [2.2, 0.45]);
    zones.push({ kind: 'panel', tab: 'books', x: IX - 3, z: IZ - 7.6, r: 2.4, label: 'books' });
    for (const [x, z] of [[-10, -4.4], [-10, -1.4], [-4, -4.4]]) { const a = F.bookcase(3.6, 1.9, 0.36, 0x8b5e34, 5); a.position.z = 0.19; const b = F.bookcase(3.6, 1.9, 0.36, 0x8b5e34, 5); b.position.z = -0.19; b.rotation.y = Math.PI; const gg = new THREE.Group(); gg.add(a, b); put(gg, x, z, 0, [3.7, 0.85]); }
    sign(tx('Fiction', 'סיפורת'), -10, 2.15, -4.4, 0, 1.2, '#7a4b2a', '#ffffff'); sign(tx('Science', 'מדע'), -4, 2.15, -4.4, 0, 1.2, '#2f6690', '#ffffff'); sign(tx('History', 'היסטוריה'), -10, 2.15, -1.4, 0, 1.2, '#3d9970', '#ffffff');
    furnishStage({ put, sign, deco }, libraryDay(clock().weekday));
    // librarian desk
    K.counter(-4, 4.4, 3, 0x7a4b2a, 'main'); npc(-4, 3.2, 0, { ...randomLook(), glasses: 'glasses_round' });
    put(F.register(), -3, 4.35, 0, null, 1.05);
    // study tables with lamps
    put(F.diningSet(2.6, 1.1, 6, 0x2f6690, 0xc08a5a, false), -9.8, 3.6, 0, [3.0, 2.3]);
    for (const x of [-10.6, -9.0]) put(F.tableLamp(0x8be08b), x, 3.6, 0, null, 0.78);
    F.P(deco, F.RB(0.3, 0.04, 0.22, 0.01), 0xff7aa2, -9.8, 0.8, 3.3); F.P(deco, F.RB(0.3, 0.04, 0.22, 0.01), 0x6ec6ff, -10.2, 0.8, 3.95);
    // computers
    for (const x of [5.4, 7.6, 9.8]) { put(F.desk(1.3, 0.7, 0xc08a5a, true, x > 7 ? 'code' : 'pc'), x, 3, 0, [1.35, 0.75]); put(F.officeChair(0x2f6690), x, 3.75, Math.PI); }
    zones.push({ kind: 'panel', tab: 'computer', x: IX + 7.5, z: IZ + 5, r: 1.9, label: 'computer' });
    // glass study rooms
    wall(4.6, -9.85, 4.6, -3.8, { glass: true });
    wall(4.6, -3.8, 12.85, -3.8, { glass: true, doors: [[6, 1.2], [10.6, 1.2]] });
    wall(8.7, -9.85, 8.7, -3.8, { glass: true });
    for (const cx of [6.65, 10.8]) { put(F.diningSet(1.4, 0.9, 4, 0x3d9970, 0xf6e7d3, false), cx, -6.8, 0, [1.6, 1.5]); onWall(F.whiteboard(1.6, 0.9), 'B', cx, 1.6, 0.2); floorPatch(cx - 2, -9.85, cx + 2, -3.8, 'carpet', 0x8be08b); }
    sign(tx('Study rooms', 'חדרי לימוד'), 8.7, 2.95, -3.75, 0, 1.8);
    // reading nook + kids corner
    put(F.rug(3.4, 3.4, 0xff9f5a, 0xfff1c9, 'round'), 5.6, 7.4);
    put(F.armchair(0xff9f5a), 4.4, 7.2, Math.PI / 2, 0.5); put(F.armchair(0x3d9970), 6.8, 7.2, -Math.PI / 2, 0.5);
    put(F.coffeeTable(0.6, 0.6), 5.6, 7.4, 0, 0.4); put(F.floorLamp(), 5.6, 8.9, 0, 0.25);
    put(F.rug(3.4, 3.0, 0x9ad0ff, 0xffffff, 'dots'), 10.8, 7.6);
    put(F.beanbag(0xff7aa2), 10, 7.2, 0, 0.45); put(F.beanbag(0xffd34e), 11.6, 7.6, 0, 0.45);
    put(F.bookcase(2.0, 1.1, 0.35, 0xffd34e, 2), 12.6, 7.6, -Math.PI / 2, [2.0, 0.4]);
    sign(tx('Kids corner', 'פינת ילדים'), 12.66, 2.2, 7.6, -Math.PI / 2, 1.8, '#ff7aa2', '#ffffff');
    put(F.globe(), -1.4, 6.5, 0, 0.3, 0.0);
    win('L', 6.5, 1.7, 1.8, 1.4, 0x3d9970);
    onWall(F.wallClock(), 'B', 4.2, 3.0, 0.18);
    plantAt(-12.2, 9.2, 0); plantAt(12.3, 1.2, 1);
    npc(-10.6, 4.6, Math.PI); npc(7.6, 3.85, Math.PI); npc(-7.2, -3.0, Math.PI / 2);
    lamp(-9.8, 2.6, 3.6, 0xfff2cc, 8, 7);
  }
  // ======================================================================
  else if (t === 'hospital') {
    floorPatch(-12.85, -9.85, 12.85, 9.85, 'tile', 0xeef7fb);
    K.counter(0, -6, 7, 0x4fc3f7, 'main'); npc(0, -7.2, 0, { ...randomLook(), top: 'top_tee_white', bottom: 'bot_pants_black' });
    sign(tx('Reception', 'קבלה'), 0, 2.4, -9.7, 0, 1.6, '#4fc3f7', '#ffffff', 'heart');
    // exam room (back left)
    wall(-5, -9.85, -5, -2.4, {});
    wall(-12.85, -2.4, -5, -2.4, { doors: [[-6.4, 1.3]], label: tx('Exam room', 'חדר בדיקה'), swing: -1 });
    put(F.examBed(), -11.6, -7.6, 0, [0.8, 2.0]); put(F.examBed(0xff9ec7), -8.6, -7.6, 0, [0.8, 2.0]);
    put(F.curtainScreen(2.0, 0x9fd9ff), -10.1, -7.6, Math.PI / 2, null); box(-10.15, -10.05, -8.6, -6.6);
    put(F.ivStand(), -12.4, -5.6, 0, 0.25);
    put(F.desk(1.3, 0.7, 0xffffff, true, 'chart'), -6.6, -4.0, -Math.PI / 2, [0.75, 1.35]); put(F.officeChair(0x4fc3f7), -5.85, -4.0, Math.PI / 2);
    K.clinic = { doctor: npc(-7.6, -4.6, Math.PI, { ...randomLook(), top: 'top_jacket_white', bottom: 'bot_pants_black', hat: null }) };
    onWall(F.picture(0.7, 0.9, 6), 'L', -4.0, 1.8, 0.18);
    // pharmacy (back right)
    wall(5, -9.85, 5, -3.4, {});
    wall(5, -3.4, 12.85, -3.4, { doors: [[8.9, 3.0]], leaf: false, label: tx('Pharmacy', 'בית מרקחת'), swing: -1 });
    put(F.counterBar(4, 0x4fc3f7), 8.9, -5.2, 0, [4.1, 0.8]); npc(8.9, -6.3);
    for (const x of [6.8, 9.2, 11.6]) put(F.productShelf(2.2, 2.0, 5, [0xffffff, 0x9fd9ff, 0xff9ec7, 0x8be08b], 0xffffff, 0.4), x, -9.55, 0, [2.2, 0.45]);
    // patient ward (front right)
    wall(5, 0.4, 5, 9.85, { doors: [[3, 1.3]] });
    wall(5, 0.4, 12.85, 0.4, {});
    floorPatch(5, 0.4, 12.85, 9.85, 'wood', 0xf3e2c8);
    for (const z of [3.0, 7.0]) { put(F.bed(1.0, 2.0, 0x9fd9ff, 0xffffff), 11.8, z, -Math.PI / 2, [2.1, 1.1]); put(F.nightstand(false, 0xffffff), 11.9, z - 1.2, -Math.PI / 2, 0.3); put(F.plant(3, 0xff9ec7), 11.9, z - 1.2, 0, null, 0.5); put(F.ivStand(), 10.2, z + 0.9, 0, 0.2); }
    put(F.curtainScreen(2.2, 0xff9ec7), 10.4, 5, 0, null);
    win('R', 5, 1.8, 2.0, 1.4, 0x9fd9ff);
    put(F.balloonBunch(), 9.6, 1.6, 0, 0.25);
    // waiting area
    for (const z of [1.4, 3.6]) put(F.waitingRow(5, 0x4fc3f7), -7.6, z, 0, [3.1, 0.6]);
    put(F.coffeeTable(1.0, 0.5), -7.6, 5.4, 0, 0.5);
    put(F.waterCooler(), -12.3, 0.2, Math.PI / 2, 0.3);
    put(F.rug(2.6, 2.2, 0xffd34e, 0xff7aa2, 'dots'), -11.0, 7.8); put(F.beanbag(0x8be08b), -11.6, 7.4, 0, 0.4); put(F.beanbag(0xff9ec7), -10.4, 8.4, 0, 0.4);
    const tv = new THREE.Group(); F.P(tv, F.BX(1.5, 0.85, 0.06), 0x15151c, 0, 0, 0); F.P(tv, new THREE.PlaneGeometry(1.4, 0.78), K.basic(0xffffff, { map: F.screenTex('tv') }), 0, 0, 0.035);
    onWall(tv, 'L', 3.0, 2.0, 0.2);
    plantAt(3.6, 9.2, 0); plantAt(-12.2, -1.6, 2);
    npc(-8.2, 1.8, Math.PI); npc(-6.4, 3.9, 0.3);
  }
  // ======================================================================
  else if (t === 'pets') {
    floorPatch(-12.85, -9.85, 12.85, 9.85, 'wood', 0xf2d7b0);
    K.counter(6, -6, 5, 0xff9f43, 'main'); npc(6, -7.2);
    put(F.register(), 7.8, -6.05, 0, null, 1.05);
    // cages with animals, aquariums
    const kinds = ['dog', 'cat', 'hamster', 'rabbit', 'parrot', 'turtle'];
    for (let i = 0; i < 5; i++) { const x = -11.9 + i * 1.05; put(F.petCage([0xff9f43, 0x6ec6ff, 0xff7aa2, 0x8be08b, 0xb69cff][i]), x, -9.4, 0, null); pet(kinds[i], x, -9.35, 0.26, 0.3, 0.8); }
    box(-12.5, -6.8, -9.8, -9.0);
    for (const z of [-5.4, -2.4]) put(F.aquarium(2.2), -12.45, z, Math.PI / 2, [2.3, 0.6]);
    // grooming room (front left)
    wall(-6.4, 3.2, -6.4, 9.85, { doors: [[5.0, 1.3]], swing: 1, label: tx('Grooming', 'מספרה לחיות'), door: 0xff9ec7 });
    wall(-12.85, 3.2, -6.4, 3.2, {});
    floorPatch(-12.85, 3.2, -6.4, 9.85, 'tile', 0xe8f8ff);
    put(F.groomingTub(), -10.6, 4.0, 0, [1.4, 0.8]); pet('dog', -10.6, 4.0, 0.36, 0.4, 0.95);
    for (let i = 0; i < 6; i++) F.P(deco, F.SP(0.06, 8), 0xffffff, -10.9 + i * 0.12, 1.1 + (i % 2) * 0.06, 4.0);
    put(F.productShelf(2.0, 1.8, 4, [0xff9ec7, 0x9fd9ff, 0xffffff]), -12.55, 7.4, Math.PI / 2, [2.0, 0.5]);
    npc(-9.4, 4.8, -2.2, { ...randomLook(), top: 'top_tee_white' });
    put(F.rug(2, 1.4, 0xff9ec7, 0xffffff, 'dots'), -9, 7.6);
    // play pen with live pets and a cat tree
    const pen = new THREE.Group();
    for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; if (Math.abs(a - Math.PI / 2) < 0.3) continue; F.P(pen, F.RB(0.06, 0.7, 0.06, 0.02), 0xffffff, Math.cos(a) * 2.2, 0.35, Math.sin(a) * 2.2); }
    F.P(pen, new THREE.TorusGeometry(2.2, 0.035, 6, 48), 0xff9f43, 0, 0.7, 0, 0, Math.PI / 2);
    put(pen, 2.2, 2.6); colliders.push({ x: IX + 2.2, z: IZ + 2.6, r: 2.3 });
    put(F.rug(4, 4, 0x8be08b, 0xffffff, 'round'), 2.2, 2.6);
    put(F.catTree(), 3.4, 1.8, 0); pet('cat', 1.4, 3.0, 0.42, 0.6); pet('dog', 2.6, 3.3, 0.42, -0.8); pet('rabbit', 1.6, 1.8, 0.4, 2.2);
    for (let i = 0; i < 4; i++) F.P(deco, F.SP(0.08, 10), [0xff4d6d, 0xffd34e, 0x6ec6ff, 0x8be08b][i], 1.2 + i * 0.6, 0.08, 2.0 + (i % 2) * 1.2);
    // supplies shelving + pet furniture on show
    put(F.productShelf(4.4, 2.0, 5, [0xff9f43, 0x8d6e63, 0xffd34e, 0x6ec6ff, 0xff7aa2]), 12.55, 2.6, -Math.PI / 2, [4.4, 0.55]);
    put(F.productShelf(3.6, 1.6, 4, [0xff9f43, 0xffffff, 0x8be08b]), 9.0, 0.6, Math.PI / 2, [3.6, 0.55]);
    ['petfood', 'pettreat', 'petcake', 'pettoy', 'petfrisbee'].forEach((id, i) => food(id, 7.6 + i * 0.4, 1.1, -5.95, 0.2));
    [{ style: 'roundbed', color: 0xff9ec7, accent: 0xffffff }, { style: 'roundbed', color: 0x9ad0ff, accent: 0xfff1c9 }].forEach((it, i) => { try { const o = buildPetFurniture(it); put(o, 9.8 + i * 1.3, 7.6, 0, 0.5); } catch { /* style may be unknown */ } });
    win('R', 6.8, 1.7, 2.0, 1.4, 0xff9f43);
    put(F.bunting(10), 2.2, 2.6, 0, null, 3.6);
    plantAt(12.2, 9.2, 0); npc(0.0, 5.6, Math.PI); npc(10.6, 4.0, -1.6);
  }
  // ======================================================================
  else if (t === 'school') {
    // the pupils, the teacher and the live blackboard come from game/school.js (same places as ROOM there)
    const C = [0xff5c9d, 0x3f9bff, 0xffb52e, 0x2fbf8a, 0x7c5cff], P = F.P, stripe = (x1, z1, x2, z2, c, y = 1.15) => { const hz = z1 === z2; P(deco, F.BX(hz ? x2 - x1 : 0.03, 0.16, hz ? 0.03 : z2 - z1), c, (x1 + x2) / 2, y, (z1 + z2) / 2).castShadow = false; };
    const poster = (key, w, h, draw) => { const g = new THREE.Group(); P(g, F.RB(w + 0.12, h + 0.12, 0.05, 0.02), 0xffffff, 0, 0, 0); const m = P(g, new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: F.canvasTex('sch' + key + L(tx('e', 'h')), 512, Math.round(512 * h / w), draw) }), 0, 0, 0.035); m.castShadow = false; return g; };
    // ---------- the classroom
    wall(1.6, -9.85, 1.6, 1.2, { doors: [[0.2, 1.5]], swing: 1 });
    wall(-12.85, 1.2, 1.6, 1.2, { doors: [[-1.0, 1.5]], swing: 1, label: tx('Classroom', 'כיתה') });
    floorPatch(-12.85, -9.85, 1.6, 1.2, 'wood', 0xf6dcae); put(F.rug(8.2, 1.7, 0x7fd8c4, 0xffffff, 'dots'), -5.4, -7.2);
    { const g = new THREE.Group(); P(g, F.RB(6.6, 2.42, 0.08, 0.04), 0xb8793f, 0, 0, 0); P(g, F.RB(6.6, 0.08, 0.22, 0.03), 0xb8793f, 0, -1.2, 0.1); for (let i = 0; i < 6; i++) P(g, F.CY(0.022, 0.022, 0.16, 8), [0xffffff, 0xffe27a, 0xff9fc4, 0x9fe3ff][i % 4], -2.2 + i * 0.3, -1.13, 0.12, 0, 0, Math.PI / 2); P(g, F.RB(0.34, 0.08, 0.12, 0.02), 0x3a5bff, 1.6, -1.12, 0.12); put(g, -5.4, -9.78, 0, null, 1.95); }
    { const g = new THREE.Group(), txt = L(tx('ABCDEFGHIJKLMNOPQR', 'אבגדהוזחטיכלמנסעפצקרשת')); const list = [...txt]; list.forEach((ch, i) => { const k = L(tx('e', 'h')) === 'h' ? list.length - 1 - i : i, m = P(g, new THREE.PlaneGeometry(0.42, 0.42), new THREE.MeshBasicMaterial({ map: F.canvasTex('let' + ch, 96, 96, (x) => { x.fillStyle = ['#ff8fb8', '#7cc4ff', '#ffd05e', '#7fdcab', '#b39cff'][i % 5]; x.beginPath(); x.roundRect(4, 4, 88, 88, 18); x.fill(); x.fillStyle = '#fff'; x.font = '800 60px Rubik, Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ch, 48, 52); }), transparent: true }), (k - (list.length - 1) / 2) * 0.56, 0, 0); m.castShadow = false; }); put(g, -5.4, -9.72, 0, null, 3.42); }
    // the teacher's corner
    put(F.desk(1.7, 0.8, 0xc98a52, true, 'pc'), -10.9, -7.7, 0.5, [1.7, 1.2]); put(F.globe(), -10.4, -7.5, 0, null, 0.78); { const g = new THREE.Group(); P(g, F.SP(0.09, 14), 0xff4d5e, 0, 0.09, 0); P(g, F.CY(0.012, 0.012, 0.07, 6), 0x6b4a2f, 0, 0.19, 0); put(g, -11.4, -7.55, 0, null, 0.78); }
    // fifteen desks with books, pencil cups and bright chairs; yours is in the middle of the front row, with a gold star
    [-4.95, -2.95, -0.95].forEach((z, r) => [-10.8, -8.1, -5.4, -2.7, 0].forEach((x, c) => {
      const col = C[(r * 2 + c) % 5], mine = r === 0 && c === 2; put(F.desk(1.25, 0.6, mine ? 0xffe39a : 0xfbe9cf, false), x, z, 0, [1.25, 0.6]); put(F.chair(mine ? 0xffb52e : col, 0xd9a06a), x, z + 0.62, Math.PI);
      const g = new THREE.Group(); P(g, F.RB(0.34, 0.025, 0.25, 0.01), 0xffffff, -0.12, 0.012, 0, 0.1); P(g, F.RB(0.3, 0.05, 0.22, 0.01), C[(r + c + 1) % 5], 0.36, 0.025, -0.05, -0.2); P(g, F.CY(0.05, 0.045, 0.12, 14), C[(c + 3) % 5], -0.48, 0.06, -0.14); for (let i = 0; i < 3; i++) P(g, F.CY(0.009, 0.009, 0.2, 6), [0xffd34e, 0xff5c9d, 0x3f9bff][i], -0.5 + i * 0.02, 0.17, -0.14, 0, 0, (i - 1) * 0.16); put(g, x, z, 0, null, 0.76);
      if (mine) { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5 - Math.PI / 2, q = i % 2 ? 0.07 : 0.16; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, -Math.sin(a) * q); } P(deco, new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false }), 0xffb52e, x, 0.55, z + 0.31); }
    }));
    // posters: world map, times table, the sun and its planets
    onWall(poster('map', 2.6, 1.4, (x, w, h) => { x.fillStyle = '#8fd6ff'; x.fillRect(0, 0, w, h); x.fillStyle = '#7ccf8a'; for (const [a, b, c, d, r] of [[110, 90, 66, 44, 0.3], [160, 195, 34, 58, 0.2], [275, 78, 40, 26, 0], [285, 165, 42, 60, 0], [385, 88, 88, 48, 0.1], [430, 212, 40, 24, 0]]) { x.beginPath(); x.ellipse(a, b, c, d, r, 0, 7); x.fill(); } x.strokeStyle = '#ffffffaa'; x.lineWidth = 2; for (let i = 1; i < 6; i++) { x.beginPath(); x.moveTo(0, (h * i) / 6); x.lineTo(w, (h * i) / 6); x.moveTo((w * i) / 6, 0); x.lineTo((w * i) / 6, h); x.stroke(); } x.fillStyle = '#fff'; x.beginPath(); x.moveTo(470, 30); x.lineTo(482, 62); x.lineTo(458, 62); x.fill(); }), 'L', -4.6, 2.15, 0.1);
    onWall(poster('mul', 1.5, 1.5, (x, w, h) => { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.font = '800 40px Rubik, Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; for (let r = 1; r < 8; r++) for (let c = 1; c < 8; c++) { x.fillStyle = r === 1 || c === 1 ? ['#ff8fb8', '#7cc4ff', '#ffd05e', '#7fdcab', '#b39cff', '#ffb27c', '#8fe3e0'][(r === 1 ? c : r) - 1] : r === c ? '#fff1bf' : '#f4f1ff'; x.fillRect((c - 1) * 73 + 3, (r - 1) * 73 + 3, 68, 68); x.fillStyle = '#3b2d6b'; x.fillText(String(r * c), (c - 1) * 73 + 37, (r - 1) * 73 + 39); } }), 'L', -1.4, 2.1, 0.1);
    win('L', -7.4, 1.7, 1.6, 1.4, 0x2fbf8a);
    { const g = new THREE.Group(); P(g, F.SP(0.42, 24), 0xffb52e, 0, 0, 0); [[0.8, 0.09, 0xc9b8a8], [1.15, 0.13, 0xff9a5a], [1.5, 0.15, 0x3f9bff], [1.85, 0.11, 0xe05a3a], [2.35, 0.27, 0xe0b080], [2.95, 0.22, 0xf2d48a]].forEach(([r, q, c], i) => { const a = i * 1.35, x = Math.cos(a) * r, z = Math.sin(a) * r * 0.7; P(g, F.SP(q, 18), c, x, 0, z); P(g, F.CY(0.006, 0.006, 0.7, 4), 0xffffff, x, 0.36 + q, z); if (i === 5) P(g, new THREE.TorusGeometry(0.36, 0.035, 6, 32), 0xd9b066, x, 0, z, 0, 1.25); }); P(g, F.CY(0.006, 0.006, 0.6, 4), 0xffffff, 0, 0.6, 0); put(g, -5.4, -2.6, 0, null, CEIL - 0.95); }
    put(F.bookcase(2.0, 1.1, 0.35, 0xffffff, 2), 0.55, -9.55, 0, [2.0, 0.4]); { const g = new THREE.Group(); P(g, F.CY(0.12, 0.09, 0.18, 14), 0xffffff, 0, 0.09, 0); for (let i = 0; i < 6; i++) P(g, F.SP(0.09, 10), i % 2 ? 0x3fae5a : 0x7fdcab, Math.cos(i) * 0.09, 0.24 + (i % 3) * 0.05, Math.sin(i) * 0.09); put(g, 1.1, -9.5, 0, null, 1.1); }
    onWall(F.wallClock(), 'B', -1.3, 2.75, 0.2); stripe(-12.82, -9.8, -12.82, 1.1, 0x2fbf8a, 1.0); stripe(-12.8, 1.1, -1.9, 1.1, 0xffb52e, 1.0);
    // ---------- science and computer lab
    wall(1.6, -2.0, 12.85, -2.0, { doors: [[3.2, 1.5]], swing: -1, label: tx('Science and computers', 'מדעים ומחשבים') });
    floorPatch(1.6, -9.85, 12.85, -2.0, 'tile', 0xd9f1ff);
    for (const x of [4.4, 7.0, 9.6]) { put(F.desk(1.5, 0.7, 0xffffff, true, x > 8 ? 'code' : 'pc'), x, -9.3, 0, [1.55, 0.75]); put(F.officeChair(x > 8 ? 0xff5c9d : 0x3f9bff), x, -8.5, Math.PI); }
    { const g = new THREE.Group(); P(g, F.RB(4.6, 0.9, 1.3, 0.06), 0xffffff, 0, 0.45, 0); P(g, F.RB(4.8, 0.07, 1.5, 0.03), 0x2fbf8a, 0, 0.93, 0); [[-1.9, 0xff5c9d], [-1.5, 0x3f9bff], [-1.1, 0xffd34e]].forEach(([x, c], i) => { P(g, F.CY(0.035, 0.15, 0.3, 18), new THREE.MeshToonMaterial({ color: 0xe8f8ff, transparent: true, opacity: 0.45 }), x, 1.12, -0.2); P(g, F.CY(0.05, 0.12, 0.16, 18), c, x, 1.05, -0.2); P(g, F.CY(0.035, 0.035, 0.16, 12), 0xe8f8ff, x, 1.3, -0.2); if (i === 1) for (let k = 0; k < 3; k++) P(g, F.SP(0.03 + k * 0.01, 8), 0xbfe6ff, x + (k - 1) * 0.05, 1.44 + k * 0.1, -0.2); });
      for (const x of [0.4, 1.7]) { P(g, F.RB(0.26, 0.05, 0.3, 0.02), 0x3b3f58, x, 0.99, 0.1); P(g, F.RB(0.07, 0.38, 0.07, 0.02), 0x3b3f58, x, 1.17, 0); P(g, F.CY(0.045, 0.045, 0.3, 14), 0xffffff, x, 1.32, 0.12, 0, 0.35); P(g, F.CY(0.05, 0.05, 0.05, 14), 0x3f9bff, x, 1.46, 0.07, 0, 0.35); P(g, F.BX(0.18, 0.02, 0.16), 0x9aa3b5, x, 1.1, 0.14); } put(g, 7.2, -5.2, 0, [4.8, 1.5]); }
    for (const x of [5.6, 7.2, 8.8]) put(F.stool([0xff5c9d, 0xffb52e, 0x7c5cff][Math.round((x - 5.6) / 1.6)], 0.62), x, -3.9, Math.PI, 0.22);
    { const g = new THREE.Group(); P(g, F.CY(0.05, 0.05, 1.7, 10), 0x9aa3b5, 0, 0.85, 0); P(g, F.CY(0.28, 0.3, 0.06, 20), 0x3b3f58, 0, 0.03, 0); for (let i = 0; i < 14; i++) for (const s of [0, Math.PI]) { const a = i * 0.5 + s; P(g, F.SP(0.075, 10), s ? 0xff5c9d : 0x3f9bff, Math.cos(a) * 0.3, 0.45 + i * 0.13, Math.sin(a) * 0.3); } put(g, 12.1, -9.1, 0, 0.35); }
    onWall(poster('per', 2.6, 1.4, (x, w, h) => { x.fillStyle = '#2b2350'; x.fillRect(0, 0, w, h); const e = ['H', 'He', 'Li', 'Be', 'B', 'C', 'N', 'O', 'F', 'Ne', 'Na', 'Mg', 'Al', 'Si', 'P', 'S', 'Cl', 'Ar', 'K', 'Ca', 'Sc', 'Ti', 'V', 'Cr', 'Mn', 'Fe', 'Co', 'Ni', 'Cu', 'Zn']; x.font = '800 24px Arial'; x.textAlign = 'center'; e.forEach((q, i) => { const a = 14 + (i % 8) * 61, b = 16 + Math.floor(i / 8) * 63; x.fillStyle = ['#ff8fb8', '#7cc4ff', '#ffd05e', '#7fdcab', '#b39cff'][(i * 2) % 5]; x.beginPath(); x.roundRect(a, b, 55, 56, 8); x.fill(); x.fillStyle = '#2b2350'; x.fillText(q, a + 27, b + 37); }); }), 'R', -5.4, 2.05, 0.1);
    npc(9.6, -7.7, Math.PI); npc(5.6, -3.5, Math.PI);
    // ---------- the hall: reception, lockers, trophies, the canteen and a reading corner
    K.counter(-3.6, 4.0, 3.0, 0x3f9bff, 'main', tx('School office: timetable and report card', 'מזכירות: מערכת ותעודה')); npc(-3.6, 3.0, 0, { ...randomLook(), glasses: 'glasses_round' });
    { const g = poster('week', 2.7, 1.35, (x, w, h) => { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); for (let c = 0; c < 7; c++) for (let r = 0; r < 5; r++) { x.fillStyle = r ? ['#ff8fb8', '#7cc4ff', '#ffd05e', '#7fdcab', '#b39cff', '#8fe3e0'][(c * 2 + r * 5) % 6] : '#7c5cff'; x.beginPath(); x.roundRect(10 + c * 71, 12 + r * 48, 64, 40, 8); x.fill(); } }); put(g, 4.6, -1.86, 0, null, 2.0); zones.push({ kind: 'panel', tab: 'week', x: IX + 5.4, z: IZ - 0.7, r: 1.4, label: L(tx('Weekly timetable', 'מערכת שבועית')) }); }
    put(F.lockers(9), 9.4, -1.7, 0, [4.0, 0.55]); put(F.trophyCase(1.8), 12.55, 0.4, -Math.PI / 2, [1.8, 0.5]);
    // canteen
    { const g = new THREE.Group(); P(g, F.RB(4.4, 1, 0.9, 0.08), 0xffb52e, 0, 0.5, 0); P(g, F.RB(4.6, 0.08, 1.05, 0.03), 0xffffff, 0, 1.03, 0); for (let i = 0; i < 6; i++) P(g, F.BX(0.77, 0.08, 1.2), i % 2 ? 0xffffff : 0xff5c9d, -1.92 + i * 0.77, 2.5, 0.1, 0, 0.2); for (const s of [-1, 1]) P(g, F.CY(0.05, 0.05, 2.5, 10), 0xffffff, s * 2.2, 1.25, -0.2); put(g, 12.1, 5.4, -Math.PI / 2, [4.6, 1.1]); ['apple', 'sandwich_cafe', 'juice', 'muffin'].forEach((f, i) => food(f, 12.0, 1.08, 3.9 + i * 1.0, 0.45, -Math.PI / 2)); npc(12.75, 5.4, -Math.PI / 2, { ...randomLook(), top: 'top_shirt_white' }); }
    for (const [x, z, c] of [[8.2, 4.0, 0x7fdcab], [8.2, 7.2, 0x7cc4ff]]) { const g = new THREE.Group(); P(g, F.RB(2.4, 0.07, 0.95, 0.03), c, 0, 0.74, 0); for (const s of [-1, 1]) P(g, F.RB(0.12, 0.72, 0.7, 0.03), 0xffffff, s * 0.95, 0.37, 0); put(g, x, z, 0, [2.4, 0.95]); for (const s of [-1, 1]) put(F.bench(2.2, c), x, z + s * 0.85, s > 0 ? Math.PI : 0, [2.2, 0.45]); food('apple', x - 0.5, 0.78, z, 0.3); food('juice', x + 0.5, 0.78, z, 0.3); }
    // reading corner
    put(F.rug(4.2, 3.6, 0x9fd8ff, 0xffffff, 'dots'), -10.0, 6.0); [[0xff7aa2, -11.0, 5.4], [0xffd34e, -9.2, 6.6], [0x8be08b, -10.6, 7.4]].forEach(([c, x, z]) => put(F.beanbag(c), x, z, 0, 0.45));
    put(F.bookcase(2.4, 1.3, 0.35, 0xffffff, 3), -12.6, 6.0, Math.PI / 2, [2.4, 0.4]); { const g = new THREE.Group(); P(g, F.CY(0.12, 0.16, 1.9, 12), 0x9a6a42, 0, 0.95, 0); for (let i = 0; i < 9; i++) P(g, F.SP(0.5 + (i % 3) * 0.08, 14), [0x7fd48a, 0x5fc073, 0xa5e3a0][i % 3], Math.cos(i * 0.9) * 0.55, 2.2 + (i % 3) * 0.28, Math.sin(i * 0.9) * 0.5); for (let i = 0; i < 6; i++) P(g, F.SP(0.07, 8), 0xff5c5c, Math.cos(i * 1.2) * 0.9, 2.0 + (i % 3) * 0.3, Math.sin(i * 1.2) * 0.8); put(g, -12.0, 8.7, 0, 0.3); }
    onWall(F.noticeBoard(2.2, 1.2), 'L', 3.0, 1.8, 0.18); put(F.waterCooler(), 2.6, -1.4, 0, 0.3); put(F.bunting(9, C), -7.6, 1.5, 0, null, 3.2); put(F.bunting(9, C), 7.4, -1.7, 0, null, 3.2);
    [[-6.5, 5.4], [0.5, 6.4], [5.4, 5.2]].forEach(([x, z], i) => { const g = new THREE.Group(), s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.5, -0.36, 0.1, -0.4, 0, 0, -0.34, 0, 0, 0.5, 0, 0, -0.34, 0.36, 0.1, -0.4, 0, 0, 0.5, 0, -0.16, -0.36, 0, 0, -0.34], 3)); s.computeVertexNormals(); P(g, s, new THREE.MeshToonMaterial({ color: C[i], side: THREE.DoubleSide }), 0, 0, 0); put(g, x, z, 0.8 + i * 1.7, null, CEIL - 0.7); });
    sign(tx('Lumora School', 'בית ספר לומורה'), 0.2, 2.7, 1.36, 0, 2.6, '#7c5cff', '#ffffff', 'star');
    plantAt(-6.4, 9.2, 0); plantAt(5.0, 9.2, 2); npc(-9.4, 4.4, 0.6); npc(6.4, 8.8, 2.6);
  }
  // ======================================================================
  else if (t === 'cinema') {
    // theatre (back) behind a dark wall with two doorways
    wall(-12.85, 1.8, 12.85, 1.8, { doors: [[-10.4, 2.0], [10.4, 2.0]], leaf: false });
    const screen = F.P(deco, new THREE.PlaneGeometry(SCREEN.w, SCREEN.h), new THREE.MeshBasicMaterial({ color: 0xffffff }), 0, SCREEN.y, SCREEN.z); screen.castShadow = false; screen.receiveShadow = false; screen.userData.keep = true; K.cinema = { screen };
    F.P(deco, F.BX(SCREEN.w + 0.5, SCREEN.h + 0.3, 0.1), 0x111118, 0, SCREEN.y, SCREEN.z - 0.08);
    for (const s of [-1, 1]) for (let k = 0; k < 22; k++) F.P(deco, F.CY(0.14, 0.14, 4.1, 8), k % 2 ? 0x9b1d35 : 0xb5243f, s * (4.98 + k * 0.23), 2.06, SCREEN.z + 0.06 + (k % 2) * 0.1);   // curtains
    for (let k = 0; k < 24; k++) F.P(deco, F.SP(0.3, 10), k % 2 ? 0xc62f4c : 0xb5243f, -5.4 + k * 0.47, 4.15, SCREEN.z + 0.1).scale.set(0.8, 0.75, 0.5);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 10; c++) {
      const x = -6.75 + c * 1.5, z = -4.3 + r * 1.55, y = r * 0.25;
      if (c === 0) F.P(deco, F.BX(16, y + 0.01, 1.55), 0x3a1822, 0, y / 2, z + 0.25);
      F.P(deco, F.RB(0.62, 0.14, 0.56, 0.05), 0xc1121f, x, y + 0.45, z); F.P(deco, F.RB(0.62, 0.7, 0.14, 0.06), 0xc1121f, x, y + 0.8, z + 0.3);
      F.P(deco, F.RB(0.08, 0.25, 0.5, 0.03), 0x3a3a46, x + 0.37, y + 0.55, z + 0.05);
    }
    box(-8, 8, -4.8, 1.6);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) F.P(deco, F.SP(0.06, 8), K.basic(0xffd34e), s * 12.7, 0.3, -8.5 + i * 2.4);   // aisle lights
    // lobby: concession stand, ticket booth, posters, arcade, benches
    K.counter(7.4, 4.2, 4, th.accent, 'snacks', 'counter'); npc(7.4, 3.0);
    put(F.popcornMachine(), 9.6, 2.5, 0, null); put(F.coffeeMachine(), 5.6, 2.4, 0, null, 0.8);
    F.P(deco, F.RB(1.2, 0.8, 0.5, 0.03), 0x2b2b30, 5.6, 0.4, 2.4);
    ['popcorn', 'soda', 'cotton', 'hotdog', 'nuggets'].forEach((id, i) => food(id, 5.9 + i * 0.6, 1.08, 4.1, 0.22));
    put(F.menuBoard(L(tx('SNACKS', 'חטיפים')), [`${L(tx('Popcorn', 'פופקורן'))} 6₪`, `${L(tx('Soda', 'שתייה'))} 4₪`, `${L(tx('Hot dog', 'נקניקייה'))} 7₪`, `${L(tx('Cotton candy', 'סוכר'))} 3₪`], 3.2, 1.0), 7.4, 1.95, 0, null, 2.6);
    put(F.counterBar(2.4, 0xff4d6d), -7.4, 4.2, 0, [2.5, 0.8]); K.zones.push({ kind: 'panel', tab: 'tickets', x: K.IX - 7.4, z: K.IZ + 5.6, r: 1.9, label: 'counter' }); npc(-7.4, 3.0);
    sign(tx('Tickets', 'כרטיסים'), -7.4, 2.4, 1.98, 0, 1.6, '#ff4d6d', '#ffffff', 'star');
    const now = nowShowing().map((f) => f.id), posters = [0, 1, 2, 3].map((i) => now[i % now.length]), ptex = {}; for (let i = 0; i < 4; i++) { const s = i < 2 ? -1 : 1, z = 3.6 + (i % 2) * 3.4, id = posters[i], map = ptex[id] ||= Object.assign(new THREE.TextureLoader().load(POSTERS[id].tall), { colorSpace: THREE.SRGBColorSpace }); const pg = new THREE.Group(); F.P(pg, F.RB(1.1, 1.55, 0.05, 0.02), 0xffd34e, 0, 0, 0); F.P(pg, new THREE.PlaneGeometry(1.0, 1.42), new THREE.MeshBasicMaterial({ map }), 0, 0, 0.03); onWall(pg, s < 0 ? 'L' : 'R', z, 1.8, 0.18); }
    put(clawBox(), -11.9, 8.6, 0.3, 0.6); put(cabinet('space'), -10.7, 8.9, 0, 0.5);
    put(F.bench(2.0, 0xff4d6d), -3.6, 4.0, 0, [2.0, 0.6]); put(F.bench(2.0, 0xff4d6d), 3.2, 7.0, Math.PI, [2.0, 0.6]);
    put(F.rug(2.4, 6, 0xc1121f, 0xffd34e, 'stripe'), 0, 6.4);
    for (const s of [-1, 1]) put(F.queuePosts(3, 1.0, 0xffd34e), s * 2.2, 3.0, Math.PI / 2, null);
    npc(-2.4, 6.0, 0.5); npc(5.2, 5.8, Math.PI);
    K.light.intensity = 18;
    lamp(0, 3.2, 5.8, 0xffd6a8, 18, 12);
  }
  // ======================================================================
  else if (t === 'bowling') {
    for (let i = 0; i < 3; i++) {
      const x = -8 + i * 4;
      F.P(deco, F.BX(1.1, 0.04, 14), F.C(0xe9c891), x, 0.02, -2.5);
      for (const s of [-1, 1]) F.P(deco, F.BX(0.25, 0.06, 14), 0x555555, x + s * 0.68, 0.03, -2.5);
      for (let k = 0; k < 10; k++) { const row = k < 1 ? 0 : k < 3 ? 1 : k < 6 ? 2 : 3; const idx = k - [0, 1, 3, 6][row]; const pin = new THREE.Group(); F.P(pin, F.CY(0.03, 0.06, 0.38, 10), 0xffffff, 0, 0.19, 0); F.P(pin, F.CY(0.032, 0.032, 0.04, 10), 0xff4d4d, 0, 0.3, 0); put(pin, x - row * 0.15 + idx * 0.3, -8.8 - row * 0.26); }
      box(x - 0.8, x + 0.8, -9.5, 4.5);
      // score screen + ball return
      const sc = new THREE.Group(); F.P(sc, F.BX(1.6, 0.9, 0.08), 0x15151c, 0, 0, 0); F.P(sc, new THREE.PlaneGeometry(1.5, 0.8), K.basic(0xffffff, { map: F.screenTex('score') }), 0, 0, 0.045);
      put(sc, x + 2, 3.2, Math.PI, null, 3.1);
      F.P(deco, F.RB(0.62, 0.5, 1.5, 0.12), 0x262a44, x + 2, 0.25, 4.6); F.P(deco, F.RB(0.5, 0.08, 1.36, 0.04), 0xc5cad4, x + 2, 0.53, 4.6); F.P(deco, F.RB(0.64, 0.05, 1.52, 0.02), K.basic(0x5ad1e6), x + 2, 0.12, 4.6);
      for (const sx of [-1, 1]) F.P(deco, F.CY(0.025, 0.025, 1.4, 8), 0xd9dde5, x + 2 + sx * 0.25, 0.64, 4.6, 0, Math.PI / 2);
      for (let b = 0; b < 5; b++) { F.P(deco, F.SP(0.12, 18), [0xff4d6d, 0xffb52e, 0x7c5cff, 0x2fbf8a, 0x3a86ff][(b + i * 2) % 5], x + 2, 0.68, 4.04 + b * 0.27); }
    }
    for (const s of [-1, 1]) F.P(deco, F.BX(12, 0.3, 0.08), K.basic(s < 0 ? 0xff4d6d : 0x5ad1e6), -4, 3.6 + s * 0.2, -9.8);
    zones.push({ kind: 'panel', tab: 'bowl', x: IX - 4, z: IZ + 6.5, r: 2.6, label: 'bowl' });
    put(F.sofa(3.0, 0x5ad1e6, { pillow: 0xff4d6d }), -7.9, 8.6, Math.PI, [3.0, 1.0]); put(F.sofa(3.0, 0xff4d6d, { pillow: 0x5ad1e6 }), -4.7, 8.6, Math.PI, [3.0, 1.0]);
    put(F.coffeeTable(1.2, 0.6), -6.3, 7.3, 0, 0.5);
    put(F.ballRack(10), -10.8, 6.0, Math.PI / 2, [0.5, 1.7]);
    // arcade corner
    ['race', 'space', 'hoops'].forEach((c, i) => put(cabinet(c), 7.4 + i * 1.1, -8.9, 0, [0.85, 0.85]));
    put(clawBox(), 11.4, -8.8, 0, [1, 1]);
    zones.push({ kind: 'panel', tab: 'arcade', x: IX + 8.7, z: IZ - 7.0, r: 1.8, label: 'arcade' });
    sign(tx('Arcade', 'ארקייד'), 9.2, 2.9, -9.7, 0, 1.8, '#ff4d6d', '#ffffff', 'gamepad');
    // shoe rental + snack bar
    K.counter(9, 4, 3, th.accent, 'main'); npc(9, 3);
    zones[zones.length - 1].z = IZ + 5.6;
    put(F.shoeWall(3.2, 2.0), 9, 2.1, 0, [3.2, 0.4]);
    sign(tx('Shoe rental', 'השכרת נעליים'), 9, 2.4, 1.85, 0, 1.8, '#5ad1e6', '#2b2d42');
    put(F.counterBar(3.2, 0xffd34e, 0xffffff), 11.9, -2.0, -Math.PI / 2, [0.8, 3.3]); npc(12.4, -2.0, -Math.PI / 2);
    for (const z of [-3.2, -2.0, -0.8]) put(F.stool(0xff4d6d, 0.72), 11.0, z, 0, 0.25);
    ['hotdog', 'fries', 'soda', 'nuggets'].forEach((id, i) => food(id, 11.9, 1.08, -3.2 + i * 0.8, 0.2, -Math.PI / 2));
    npc(-4, 5.6, Math.PI); npc(-2.2, 5.9, Math.PI + 0.4);
    lamp(-4, 3.2, 6, 0xb46bff, 12, 10);
  }
  // ======================================================================
  else if (t === 'hotelfloor') furnishHotelFloor(K, { put, onWall, live, food, lamp, sign, npc, floorPatch, wall, win, pic, plantAt, col });
  else if (t === 'hotel') {
    floorPatch(-12.85, -9.85, 12.85, 9.85, 'check', 0xe8d5b5);
    K.counter(0, -6, 6, th.accent, 'main'); npc(0, -7.2, 0, { ...randomLook(), top: 'top_jacket_white' });
    put(F.register(), 2, -6.05, 0, null, 1.05);
    for (let i = 0; i < 3; i++) onWall(F.wallClock(), 'B', -1.6 + i * 1.6, 2.6, 0.2);
    onWall(F.shelfWall(2.6, 5), 'B', 0, 1.7, 0.25);
    // two elevators, one on each side of the lobby
    for (const [side, s] of [['L', -1], ['R', 1]]) { onWall(F.elevatorDoors(0xd4af37), side, 0.7, 0, 0.16); sign(tx('Elevator · floors 1–6', 'מעלית · קומות 1–6'), s * 12.7, 2.66, 0.7, -s * Math.PI / 2, 1.9, '#3b2d6b', '#ffffff'); zones.push({ kind: 'elevator', x: IX + s * 11.4, z: IZ + 0.7, r: 1.5 }); put(F.rug(1.8, 1.6, 0xd4af37, 0xfff1c9, 'stripe'), s * 11.6, 0.7); }
    put(F.chandelier(0xd4af37), 0, 2.6, 0, null, CEIL);
    // lounge
    for (const x of [-8, 8]) { K.sofa(x, 4, 2.6, 0x9c6644, Math.PI); box(x - 1.3, x + 1.3, 3.5, 4.5); put(F.coffeeTable(1.2, 0.7), x, 2.6, 0, null); put(F.armchair(0xd48ac0), x - 2.1, 2.4, Math.PI / 2, 0.45); put(F.armchair(0xd48ac0), x + 2.1, 2.4, -Math.PI / 2, 0.45); put(F.rug(5, 3.6, 0xd48ac0, 0xfff1c9, 'stripe'), x, 3.0); }
    zones.push({ kind: 'panel', tab: 'rest', x: IX - 8, z: IZ + 1.4, r: 1.8, label: 'rest' });
    put(F.luggageCart(), 3.4, 7.8, 0.4, 0.6);
    put(F.floorLamp(), -11.2, 4.9, 0, 0.25); put(F.floorLamp(), 11.2, 4.9, 0, 0.25);
    // breakfast room (back left, open)
    floorPatch(-12.85, -9.85, -5.2, -2.6, 'wood', 0xd9a066);
    put(F.counterBar(4.4, 0xd48ac0, 0xffffff), -9.6, -9.3, 0, [4.5, 0.8]);
    ['croissant', 'pancakes', 'juice', 'muffin', 'bagel', 'latte'].forEach((id, i) => food(id, -11.4 + i * 0.72, 1.08, -9.3, 0.22));
    sign(tx('Lobby café', 'קפה הלובי'), -9.6, 2.6, -9.7, 0, 1.8);
    for (const [x, z] of [[-11, -5.6], [-7.6, -5.6], [-9.3, -3.6]]) put(F.diningSet(0.9, 0.9, 3, 0xd48ac0, 0xffffff, true, true), x, z, 0.3, 0.95);
    // sample suite (back right)
    wall(5.2, -9.85, 5.2, -1.0, { doors: [[-3.0, 1.2]], swing: -1, label: tx('Show room', 'חדר לדוגמה'), door: 0xd48ac0 });
    wall(5.2, -1.0, 12.85, -1.0, {});
    floorPatch(5.2, -9.85, 12.85, -1.0, 'carpet', 0xd48ac0);
    put(F.bed(1.8, 2.1, 0xd48ac0, 0xf6e7d3), 9.6, -8.75, 0, [1.9, 2.2]);
    put(F.nightstand(true), 8.2, -9.5, 0, 0.3); put(F.nightstand(true), 11.0, -9.5, 0, 0.3);
    put(F.tvUnit(1.6), 12.6, -5.6, -Math.PI / 2, [1.6, 0.45]);
    put(F.armchair(0xfff1c9), 7.0, -3.2, Math.PI * 0.75, 0.5); put(F.desk(1.2, 0.6, 0xf6e7d3, false), 6.0, -6.4, Math.PI / 2, [0.65, 1.25]);
    F.P(deco, F.RB(0.5, 0.65, 0.28, 0.06), 0x6ec6ff, 8.4, 0.33, -4.6); box(8.1, 8.7, -4.8, -4.4);
    win('R', -2.6, 1.7, 1.8, 1.4, 0xd48ac0);
    put(F.rug(2.6, 1.8, 0xfff1c9, 0xd48ac0, 'dots'), 9.6, -6.4);
    plantAt(-12.2, -1.6, 2); plantAt(12.2, 9.2, 2); plantAt(-12.2, 9.2, 0);
    put(F.balloonBunch([0xd48ac0, 0xffd34e, 0xffffff]), 4.0, -4.6, 0, 0.3);
    npc(-7.6, -4.8, 0.5); npc(6.6, 6.6, -2.4);
  }
  // ======================================================================
  else if (t === 'dealer') {
    floorPatch(-12.85, -9.85, 12.85, 9.85, 'tile', 0xf0f2f6);
    K.counter(8.6, -6, 4, 0x222222, 'main'); npc(8.6, -7.2, 0, { ...randomLook(), top: 'top_jacket_white' });
    put(F.register(), 10.0, -6.05, 0, null, 1.05);
    const cars = ['convertible', 'sport', 'jeep'].map((id) => VEHICLES.find((v) => v.id === id));
    const cols = [0xff4d6d, 0x3a86ff, 0xffbe0b];
    cols.forEach((c, i) => {
      const x = -8 + i * 6, z = 2.4;
      F.P(deco, F.CY(2.8, 2.8, 0.12, 40), 0xdddddd, x, 0.06, z);
      F.P(deco, new THREE.TorusGeometry(2.8, 0.05, 6, 48), K.basic(0x7fd6ff), x, 0.12, z, 0, Math.PI / 2);
      let car = null; try { if (cars[i]) car = buildVehicleMesh(cars[i], c, 'gloss'); } catch { car = null; }
      if (car) { car.position.set(x, 0.12, z); car.rotation.y = 0.6 + i * 0.4; K.g.add(car); }
      else { F.P(deco, F.RB(1.8, 0.7, 4.3, 0.2), c, x, 0.6, z); F.P(deco, F.RB(1.6, 0.55, 2.3, 0.2), 0xcfe8ff, x, 1.18, z - 0.2); }
      colliders.push({ x: IX + x, z: IZ + z, r: 2.4 });
      sign(tx(['NEW!', 'HOT DEAL', 'TOP PICK'][i], ['חדש!', 'מבצע חם', 'הכי נמכר'][i]), x, 2.9, z, 0, 1.4, ['#ff4d6d', '#ffbe0b', '#3a86ff'][i], '#ffffff');
    });
    // sales offices (glass)
    wall(-12.85, -4.4, 2.6, -4.4, { glass: true, doors: [[-8.4, 1.3], [-1.6, 1.3]] });
    wall(-5, -9.85, -5, -4.4, { glass: true });
    for (const cx of [-8.9, -1.2]) { put(F.desk(1.6, 0.8, 0xffffff, true, 'chart'), cx, -7.4, 0, [1.7, 0.9]); put(F.officeChair(0x222222), cx, -8.2, 0); put(F.chair(0xff4d6d, 0x3a3a46), cx - 0.5, -6.4, Math.PI, 0.3); put(F.chair(0xff4d6d, 0x3a3a46), cx + 0.5, -6.4, Math.PI, 0.3); put(F.plant(1), cx + 2.6, -9.3, 0, 0.3); npc(cx, -8.4, 0, { ...randomLook(), top: 'top_jacket_white' }); }
    floorPatch(-12.85, -9.85, 2.6, -4.4, 'carpet', 0x9aa3b0);
    // waiting lounge + tyre display
    put(F.sofa(2.4, 0x2b2b30, { pillow: 0xff4d6d, pillow2: 0xffbe0b }), 10.4, 8.6, Math.PI, [2.4, 1.0]);
    put(F.coffeeTable(1.0, 0.6), 10.4, 7.3, 0, 0.5); put(F.coffeeMachine(), 12.4, 5.8, -Math.PI / 2, null, 0.85);
    F.P(deco, F.RB(0.6, 0.85, 0.5, 0.03), 0x2b2b30, 12.5, 0.43, 5.8); box(12.2, 12.85, 5.5, 6.1);
    for (let i = 0; i < 4; i++) F.P(deco, new THREE.TorusGeometry(0.33, 0.13, 10, 24), 0x2b2b30, 12.4, 0.46 + i * 0.0, 1.0 + i * 0.75, 0, Math.PI / 2);
    box(12.0, 12.85, 0.5, 3.6);
    win('L', 2.0, 1.8, 3.0, 1.6, 0x2b2b30); win('R', -1.2, 1.8, 2.2, 1.4, 0x2b2b30);
    put(F.bunting(24, [0xff4d6d, 0xffffff, 0x3a86ff]), 0, 2.4, 0, null, 3.8);
    plantAt(-12.2, 9.2, 2); plantAt(8.6, 9.2, 0);
    npc(-2.6, 5.6, -2.4); npc(4.8, -0.8, 2.6);
  }
  // ======================================================================
  else if (t === 'home') furnishHome();
  else if (t === 'lobby') furnishLobby();
  else if (t === 'hall') furnishHall();

  // strings of little pizzas, cups, paws... whatever this place is about
  themeRoom(place, K);

  // ---------- apartment building: lobby with a reception, mailboxes, elevator and real stairs
  function furnishLobby() {
    floorPatch(-12.85, -9.85, 12.85, 9.85, 'check', 0xe9e3f5);
    put(F.rug(6, 3.6, 0xb48cff, 0xffffff, 'dots'), -1.5, 3.2);
    // elevators on the back wall
    for (const ex of [-2.2, 2.2]) onWall(F.elevatorDoors(0xd9dde5), 'B', ex, 0, 0.16);
    sign(tx('Elevators', 'מעליות'), 0, 1.75, -9.75, 0, 1.6, '#3b2d6b', '#ffffff');
    zones.push({ kind: 'elevator', x: IX, z: IZ - 8.0, r: 2.2 });
    // real staircase along the left wall, climbing towards the back into the ceiling
    const steps = 13, run = 0.55, rise = CEIL / steps, sx = -11.4, z0 = 3.6;
    const stepM = 0xf4efe8, railC = 0x8b5e34;
    for (let i = 0; i < steps; i++) {
      F.P(deco, F.RB(2.6, rise * (i + 1), run, 0.01), i % 2 ? stepM : 0xece5da, sx, rise * (i + 1) / 2, z0 - i * run - run / 2);
    }
    F.P(deco, F.RB(0.08, 0.95, steps * run + 0.4, 0.02), railC, sx + 1.35, CEIL * 0.5 + 0.5, z0 - (steps * run) / 2, 0, Math.atan2(CEIL, steps * run));
    box(sx - 1.3, sx + 1.4, z0 - steps * run, z0);
    zones.push({ kind: 'stairs', x: IX + sx + 0.2, z: IZ + z0 + 0.3, r: 1.7 });
    sign(tx('Stairs', 'מדרגות'), sx + 1.45, 2.4, z0 + 0.2, Math.PI / 2, 1.3, '#ffffff', '#3b2d6b');
    // reception desk with a friendly concierge
    F.P(deco, F.RB(4.2, 1.05, 0.8, 0.04), 0xb48cff, 7.5, 0.525, -2.6); F.P(deco, F.RB(4.4, 0.07, 1.0, 0.02), 0xffffff, 7.5, 1.08, -2.6); box(5.3, 9.7, -3.1, -2.1);
    sign(tx('Reception', 'קבלה'), 7.5, 1.35, -2.15, 0, 1.4, '#ffd34e', '#3b2d6b');
    npc(7.5, -3.8, 0);
    // mailboxes on the right wall
    onWall(F.lockers(8, [0xffd34e, 0xff9ec7, 0x9ad0ff, 0xb4f0a8]), 'R', 4.5, 0, 0.3);
    sign(tx('Mailboxes', 'תיבות דואר'), 12.6, 2.45, 4.5, -Math.PI / 2, 1.6, '#ffffff', '#3b2d6b');
    // waiting corner
    put(F.sofa(2.4, 0xff9ec7), -2.5, 5.2, Math.PI, [2.5, 0.95]); put(F.armchair(0xffd34e), -5.6, 3.2, Math.PI / 2, 0.5); put(F.coffeeTable(1.2, 0.7), -2.5, 3.4, 0, [1.2, 0.7]);
    put(F.chandelier(0xffd34e), 0, 0, 0, null, CEIL - 0.1);
    plantAt(-12, 9, 2); plantAt(12, 9, 1); plantAt(4.2, -9.2, 0); plantAt(-4.2, -9.2, 0); plantAt(12.2, -9.2, 2);
    pic('R', -2, 1.9, 3, 1.4, 1); pic('B', 8, 2.0, 5, 1.2, 0.9);
    lamp(0, 3.4, 0, 0xfff1d6, 22, 16);
  }
  // ---------- a floor: hallway with the apartment doors (number + who lives there), elevator and stairwell
  function furnishHall() {
    const units = place.apts?.units || 4, floor = place.floor || 1, bid = place.building || place.id;
    floorPatch(-12.85, -9.85, 12.85, 9.85, 'carpet', 0xcbb6f2);
    put(F.rug(22, 2.2, 0xff9ec7, 0xffffff, 'stripe'), 0, -7.6);
    const xs = Array.from({ length: units }, (_, i) => -6.6 + (i * 13.6) / Math.max(1, units - 1) + (units === 1 ? 6.6 : 0));
    xs.forEach((x, i) => {
      const id = `${bid}#${floor}-${i + 1}`, num = `${floor}${String.fromCharCode(65 + i)}`;
      const owner = opts.ownerOf?.(id), mine = opts.isMine?.(id);
      // door: frame + panel + handle
      F.P(deco, F.RB(1.5, 2.45, 0.1, 0.02), 0xffffff, x, 1.22, -9.8);
      F.P(deco, F.RB(1.2, 2.25, 0.06, 0.02), mine ? 0xff6fb1 : [0x8b5e34, 0x6a4fb8, 0x3f7f6a, 0xc8553d][i % 4], x, 1.13, -9.74);
      F.P(deco, F.RB(0.08, 0.08, 0.1, 0.02), 0xffd34e, x + 0.42, 1.1, -9.68);
      sign(num, x, 2.62, -9.7, 0, 0.6, '#3b2d6b', '#ffffff');
      sign(owner ? (mine ? tx('My home ♥', 'הבית שלי ♥') : owner) : tx('Free!', 'פנויה!'), x, 1.75, -9.68, 0, 0.9, mine ? '#ff6fb1' : owner ? '#ffffff' : '#c8f7c5', mine ? '#ffffff' : '#3b2d6b');
      F.P(deco, F.RB(1.1, 0.02, 0.7, 0.01), mine ? 0xff9ec7 : 0x8a7a6b, x, 0.012, -9.1);
      zones.push({ kind: 'aptdoor', id, x: IX + x, z: IZ - 8.4, r: 1.2 });
      lamp(x, 3.2, -8.6, 0xffe4c4, 5, 5);
    });
    onWall(F.elevatorDoors(0xd9dde5), 'B', -11.0, 0, 0.16);
    zones.push({ kind: 'elevator', x: IX - 11.0, z: IZ - 8.0, r: 1.4 });
    F.P(deco, F.RB(1.6, 2.45, 0.1, 0.02), 0xdfe6ee, 11.0, 1.22, -9.8);
    sign(tx('Stairs', 'מדרגות'), 11.0, 2.62, -9.7, 0, 1.0, '#3b2d6b', '#ffffff');
    zones.push({ kind: 'stairs', x: IX + 11.0, z: IZ - 8.0, r: 1.4 });
    // a sitting corner on both sides, bookcases, a runner to the elevator and chandeliers
    put(F.rug(2.6, 14, 0x7a5aa8, 0xffffff, 'stripe'), 0, 1.4); put(F.chandelier(0xd4af37), 0, 1.2, 0, null, CEIL); put(F.chandelier(0xd4af37), 0, -5.2, 0, null, CEIL);
    for (const s of [-1, 1]) {
      put(F.rug(5.4, 4.2, s < 0 ? 0x5f8a8c : 0xb9707c, 0xffffff, 'stripe'), s * 8, 2.4);
      put(F.sofa(2.6, s < 0 ? 0x5f8a8c : 0xb9707c), s * 8, 4.0, Math.PI, [2.7, 0.95]); put(F.coffeeTable(1.2, 0.7), s * 8, 2.4, 0, [1.2, 0.7]);
      put(F.armchair(0xe0c08c), s * 10.4, 2.0, -s * Math.PI / 2, 0.5); put(F.armchair(0xe0c08c), s * 5.6, 2.0, s * Math.PI / 2, 0.5); put(F.floorLamp(), s * 10.6, 4.1, 0, 0.25);
      put(F.bookcase(2.2, 2.2), s * 12.62, -4.4, -s * Math.PI / 2, [2.2, 0.4]); pic(s < 0 ? 'L' : 'R', 7.4, 1.9, 4 + s, 1.4, 1);
      plantAt(s * 12, -1.8, 2); plantAt(s * 3.2, 8.9, 0);
    }
    plantAt(-12, 9, 2); plantAt(12, 9, 2);
    win('L', 0, 1.7, 2.2, 1.5, 0xb48cff); win('R', 0, 1.7, 2.2, 1.5, 0xb48cff);
    pic('B', -8.8, 1.8, floor, 0.7, 0.55);
  }

  function furnishHome() {
    const s = opts.home || {};
    wallCol = s.wall ?? th.wall;
    // wallpaper (colour + pattern) and floor (colour + kind) from the home design studio
    const wTex = wallTexture(wallCol, s.wallPattern || 'plain').clone(); wTex.wrapS = wTex.wrapT = THREE.RepeatWrapping; wTex.repeat.set(6, 1.6); wTex.needsUpdate = true;
    K.wallMat = pbr({ color: 0xffffff, map: wTex });
    K.g.children.forEach((c) => { if (c.material === K.wallM) c.material = K.wallMat; });
    if (s.floorKind) { const fTex = floorTexture(s.floor ?? th.floor, s.floorKind).clone(); fTex.wrapS = fTex.wrapT = THREE.RepeatWrapping; fTex.repeat.set(W / 3, D / 3); fTex.needsUpdate = true; K.floor.material = pbr({ color: 0xffffff, map: fTex }); }
    else { const fm = floorMat('planks', s.floor ?? th.floor), f = F.P(K.g, floorGeo(-W / 2, -D / 2, W / 2, D / 2, fm), fm, 0, 0.004, 0); f.castShadow = false; }
    const lt = LIGHTS.find((l) => l[0] === (s.light || 'warm')); if (lt && K.light) { K.light.color.setHex(lt[2]); K.light.intensity *= lt[3]; }
    const acc = s.accent ?? 0x9c89b8;
    // bedroom (back left)
    wall(-5, -9.85, -5, -3.0, {});
    wall(-12.85, -3.0, -5, -3.0, { doors: [[-6.3, 1.2]], swing: -1, label: tx('Bedroom', 'חדר שינה') });
    floorPatch(-12.85, -9.85, -5, -3.0, 'carpet', s.rug ?? 0xf4c6d9);
    put(F.bed(1.6, 2.1, acc), -9, -8.7, 0, [1.8, 2.2]);
    K.bed = { x: IX - 9.32, z: IZ - 8.62, y: 0.57, color: acc, up: [IX - 9, IZ - 6.7] };   // where you lie down
    zones.push({ kind: 'panel', tab: 'sleep', x: IX - 9, z: IZ - 6.5, r: 1.7, label: 'sleep' });
    put(F.nightstand(true), -10.35, -9.5, 0, 0.3); put(F.nightstand(true), -7.65, -9.5, 0, 0.3);
    put(F.wardrobe(1.8), -12.5, -5.0, Math.PI / 2, [1.9, 0.65]);
    zones.push({ kind: 'panel', tab: 'wardrobe', x: IX - 11.0, z: IZ - 5.0, r: 1.4, label: 'wardrobe' });
    put(F.dresser(1.2), -5.5, -7.8, -Math.PI / 2, [0.5, 1.25]);
    put(F.rug(2.4, 1.6, 0xffffff, acc, 'dots'), -9, -6.8);
    win('L', -8.4, 1.7, 1.6, 1.4, acc); pic('B', -9, 2.15, 5, 1.1, 0.7);
    put(F.plant(1), -6.0, -9.3, 0, 0.3);
    // bathroom (back middle)
    wall(1.0, -9.85, 1.0, -4.6, {});
    wall(-5, -4.6, 1.0, -4.6, { doors: [[-2.6, 1.1]], swing: -1, label: tx('Bathroom', 'חדר רחצה') });
    floorPatch(-5, -9.85, 1.0, -4.6, 'tile', 0xdff3ff);
    put(F.bathtub(), -4.3, -8.95, 0, [0.85, 1.75]);
    put(F.toilet(), 0.3, -9.4, 0, [0.5, 0.7]);
    put(F.vanity(0.9, acc), -1.6, -9.55, 0, [0.95, 0.55]);
    put(F.showerBox(), 0.45, -5.6, Math.PI, [0.95, 0.95]);
    put(F.plant(3, 0xffffff), -3.4, -9.7, 0, null, 0.9);
    F.P(deco, F.RB(0.5, 0.8, 0.03, 0.02), 0xff9ec7, -4.94, 1.2, -6.6, Math.PI / 2);
    // kitchen + dining (back right, open plan)
    floorPatch(1.0, -9.85, 12.85, -3.6, 'tile', 0xfff1dc);
    put(F.kitchenRun(5.4, s.accent ? acc : 0x9ad0ff), 4.6, -9.5, 0, [5.5, 0.7]);
    put(F.fridge(), 7.9, -9.45, 0, [0.8, 0.7]);
    F.P(deco, F.RB(2.4, 0.92, 0.9, 0.03), s.accent ? acc : 0x9ad0ff, 4.6, 0.46, -6.6); F.P(deco, F.RB(2.5, 0.05, 1.0, 0.02), 0xf8f4ee, 4.6, 0.94, -6.6); box(3.35, 5.85, -7.1, -6.1);
    for (const x of [3.8, 5.4]) put(F.stool(0xffd34e, 0.72), x, -5.75, 0, 0.22);
    ['bread', 'apple', 'banana', 'juice'].forEach((id, i) => food(id, 3.6 + i * 0.65, 0.97, -6.6, 0.2));
    put(F.diningSet(1.6, 0.9, 4, acc, 0xf6e7d3, true), 10.4, -7.2, 0, [2.0, 1.9]);
    put(F.pendant(0xffd34e), 10.4, -7.2, 0, null, CEIL); put(F.pendant(0xff9ec7), 4.6, -6.6, 0, null, CEIL);
    win('R', -7.2, 1.7, 1.8, 1.4, acc); onWall(F.wallClock(), 'B', 9.8, 2.3, 0.2);
    // living room (front left)
    put(F.tvUnit(1.9), -9.6, -2.65, 0, [1.9, 0.45]);
    put(F.sofa(2.4, acc), -9.6, 1.6, Math.PI, [2.4, 1.0]);
    put(F.coffeeTable(1.1, 0.6), -9.6, 0.1, 0, 0.55);
    put(F.armchair(s.rug ?? 0xf4a261), -6.6, -0.3, -Math.PI / 2, 0.5);
    put(F.rug(4.0, 3.0, s.rug ?? 0xf4a261, 0xffffff, 'stripe'), -9.0, 0.0);
    zones.push({ kind: 'panel', tab: 'decor', x: IX - 4.2, z: IZ + 0.4, r: 1.6, label: 'decor' });
    put(F.floorLamp(), -11.9, -2.4, 0, 0.25);
    put(F.bookcase(1.8, 2.0), -12.6, 7.2, Math.PI / 2, [1.8, 0.4]);
    put(F.plant(0), -12.2, 9.2, 0, 0.3); put(F.plant(2), -4.3, -2.4, 0, 0.35);
    pic('L', -1.6, 1.9, 2, 1.0, 0.7);
    // balcony through the left wall
    const bal = new THREE.Group();
    F.P(bal, F.BX(3.3, 0.2, K.BZ2 - K.BZ1 + 1.2), 0xe2c9a6, -1.65, -0.1, 0);
    for (let i = 0; i <= 8; i++) F.P(bal, F.BX(0.04, 1.0, 0.04), 0xffffff, -3.2, 0.5, -(K.BZ2 - K.BZ1 + 1.1) / 2 + i * ((K.BZ2 - K.BZ1 + 1.1) / 8));
    F.P(bal, F.BX(0.08, 0.06, K.BZ2 - K.BZ1 + 1.2), 0xffffff, -3.2, 1.02, 0);
    for (const sgn of [-1, 1]) { F.P(bal, F.BX(3.3, 0.06, 0.08), 0xffffff, -1.65, 1.02, sgn * (K.BZ2 - K.BZ1 + 1.1) / 2); F.P(bal, F.BX(3.3, 1.0, 0.04), F.C(0xcdeeff, { transparent: true, opacity: 0.3, depthWrite: false }), -1.65, 0.5, sgn * (K.BZ2 - K.BZ1 + 1.1) / 2); }
    const view = place.area === 'hoods' ? buildHoodView(deco, live(new THREE.Group(), 0, 0, 0), W, D, place.hood) : buildCityView(deco, live(new THREE.Group(), 0, 0, 0), W, D); K.ticks.push(view.update);
    for (const [px, pz, k] of [[-0.6, -1.6, 0], [-2.8, 1.5, 2]]) { const p = F.plant(k, 0xffd34e); p.position.set(px, 0, pz); bal.add(p); }
    const ch1 = F.chair(0xff9f5a, 0xffffff); ch1.position.set(-1.9, 0, -0.6); ch1.rotation.y = 0.3; bal.add(ch1);
    const ch2 = F.chair(0x6ec6ff, 0xffffff); ch2.position.set(-1.9, 0, 0.9); ch2.rotation.y = Math.PI - 0.3; bal.add(ch2);
    F.P(bal, F.CY(0.32, 0.32, 0.04, 20), 0xffffff, -2.0, 0.6, 0.15); F.P(bal, F.CY(0.03, 0.03, 0.6, 8), 0x3a3a46, -2.0, 0.3, 0.15); F.P(bal, F.CY(0.04, 0.035, 0.1, 10), 0xff7aa2, -2.0, 0.67, 0.15);
    put(bal, -W / 2, (K.BZ1 + K.BZ2) / 2, 0);
    const bz = (K.BZ1 + K.BZ2) / 2, half = (K.BZ2 - K.BZ1 + 1.2) / 2;
    box(-W / 2 - 3.6, -W / 2 - 3.15, bz - half, bz + half); box(-W / 2 - 3.6, -W / 2 + 0.1, bz - half - 0.3, bz - half + 0.02); box(-W / 2 - 3.6, -W / 2 + 0.1, bz + half - 0.02, bz + half + 0.3);
    colliders.push({ x: IX - W / 2 - 2.0, z: IZ + bz + 0.15, r: 0.55 });
    // sliding glass doors standing open
    for (const zz of [K.BZ1 + 0.05, K.BZ2 - 0.05]) F.P(deco, F.BX(0.1, 2.6, 0.1), 0xffffff, -W / 2, 1.3, zz);
    F.P(deco, F.BX(0.04, 2.5, 1.5), F.C(0xcdeeff, { transparent: true, opacity: 0.35, depthWrite: false }), -W / 2 + 0.12, 1.3, K.BZ1 + 0.8);
    for (let k = 0; k < 3; k++) for (const zz of [K.BZ1 - 0.35, K.BZ2 + 0.35]) F.P(deco, F.CY(0.07, 0.08, 2.6, 8), acc, -W / 2 + 0.22, 1.35, zz + (zz < K.BZ1 ? -k * 0.12 : k * 0.12));
    sign(tx('Balcony', 'מרפסת'), -W / 2 + 0.18, 2.85, bz, Math.PI / 2, 1.3);
    lamp(-8.6, 3.0, 0.4, 0xffe2c4, 10, 9);
    // pet corner: furniture bought at Paw Palace, pets that stay home and eggs in the nursery (front right)
    const pc = opts.petCorner || {};
    const DZ = 6.4;
    const spots = [[10.8, -5.6], [8.4, -5.6], [10.8, -3], [8.4, -3], [10.8, -0.4], [8.4, -0.4], [10.8, 2.2], [8.4, 2.2], [6.2, -5.6], [6.2, 2.2]].map(([x, z]) => [x, z + DZ - 0.6]);
    const corner = F.P(K.g, new THREE.CircleGeometry(3.6, 40), F.C(0xfff1d6), 9.4, 0.012, -1.6 + DZ - 0.6, 0, -Math.PI / 2); corner.scale.set(1, 1.2, 1); corner.castShadow = false;
    (pc.furniture || []).slice(0, spots.length).forEach((f, i) => { const [x, z] = spots[i]; const o = buildPetFurniture(f); o.position.set(x, 0, z); o.rotation.y = -Math.PI / 2 + (x < 9 ? Math.PI / 6 : 0); K.g.add(o); colliders.push({ x: IX + x, z: IZ + z, r: 0.55 }); });
    const eggHolder = (pc.furniture || []).find((f) => f.cat === 'egg');
    (pc.eggs || []).forEach((e, i) => { const o = buildEggMesh(e.def, { cracks: e.cracks }); o.scale.setScalar(0.55); o.position.set(6.6 + i * 0.75, eggHolder ? 0.12 : 0.02, -2.2 + DZ - 0.6); K.g.add(o); });
    (pc.pets || []).slice(0, 6).forEach((p, i) => { const o = buildPetMesh(p.type, { shiny: p.shiny, wear: p.wear }); o.scale.setScalar(0.48); o.position.set(7.2 + (i % 3) * 1.3, 0, 0.8 + DZ - 0.6 + Math.floor(i / 3) * 1.2); o.rotation.y = Math.PI + 0.4 - (i % 3) * 0.4; K.g.add(o); K.petIdle.push(o); });
    zones.push({ kind: 'panel', tab: 'pets', x: IX + 7.6, z: IZ - 1.2 + DZ - 0.6, r: 1.6, label: 'pets' });
    win('R', 3.0, 1.7, 2.0, 1.4, acc);
    put(F.plant(0), 12.2, 9.2, 0, 0.3);
    for (const p of s.items || []) {
      const it = homeItemById[p.id]; if (!it) continue;
      const o = buildHomeItem(p.id); let [w, d] = it.size; if (Math.abs(Math.round(p.r / (Math.PI / 2))) % 2) [w, d] = [d, w];
      put(o, p.x, p.z, p.r, it.flat || it.y ? null : [w * 0.9, d * 0.9], it.y || 0);
    }
  }
}
