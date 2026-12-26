// Walkable interiors, generated per place type. Built far from the city at IX and swapped on enter/exit.
// Everything is in metres at the same scale as the city and the 1.75 m characters:
// ceiling 4.2, doorway 2.6 high, counters 1.05, tables 0.75, chair seats 0.46, beds 0.5.
import { collectSeats } from './furniture.js';
import * as THREE from 'three';
import { Lamp } from './lightrig.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { buildPetFurniture, buildPetMesh, buildEggMesh } from './creatures.js';
import { toon, basic, mesh, textTexture, disposeTree } from './mats.js';
import { buildCharacter, randomLook } from './character.js';
import { L } from '../core/i18n.js';
import { drawIcon } from '../ui/icons.js';
import { buildMall } from './mall.js';
import { createBatch } from './mats.js';
import { furnish } from './rooms.js';
import { plant as greenery } from './furniture.js';
import { styleOf, wallMat, wallGeo, floorMat, floorGeo, ceilingMat, groundShade, nameSign, enterRoom } from './roomstyle.js';

export const IX = 3000, IZ = 0;
const W = 26, D = 20, CEIL = 4.2, DOOR_W = 3.2, DOOR_H = 2.6;

const THEMES = {
  food: { floor: 0xe8c39a, wall: 0xffe9ef, accent: 0xff7f9e },
  clothing: { floor: 0xead9c8, wall: 0xfbe6ff, accent: 0xc27cff },
  grocery: { floor: 0xe9f5e9, wall: 0xffffff, accent: 0x4caf50 },
  bank: { floor: 0xe6ebf2, wall: 0xf7f9fc, accent: 0x2b6cb0 },
  cityhall: { floor: 0xeadfcf, wall: 0xfffaf0, accent: 0x8b5e34 },
  library: { floor: 0xc9a27a, wall: 0xfff1dc, accent: 0x7a4b2a },
  community: { floor: 0xfff0d9, wall: 0xfff6ec, accent: 0x7c5cff },
  hospital: { floor: 0xeef7fb, wall: 0xffffff, accent: 0x4fc3f7 },
  pets: { floor: 0xf2d7b0, wall: 0xfff0f6, accent: 0xff9f43 },
  school: { floor: 0xf7e9c6, wall: 0xfffbe8, accent: 0x3d9970 },
  cinema: { floor: 0x3b2559, wall: 0x2a1840, accent: 0xff4d6d },
  bowling: { floor: 0xd9b382, wall: 0x2b2d42, accent: 0x5ad1e6 },
  hotel: { floor: 0xf1e4cc, wall: 0xfff1f8, accent: 0xd48ac0 },
  hotelfloor: { floor: 0xf1e4cc, wall: 0xfff6ea, accent: 0xd4af37 },
  dealer: { floor: 0xe6e9ef, wall: 0xffffff, accent: 0x222222 },
  home: { floor: 0xe6c49a, wall: 0xf7e8ff, accent: 0xb48cff },
  lobby: { floor: 0xe9e3f5, wall: 0xfff6ec, accent: 0xb48cff },
  hall: { floor: 0xcbb6f2, wall: 0xfdf3ff, accent: 0xff9ec7 },
  resort: { floor: 0xf1e4cc, wall: 0xe9fbf7, accent: 0x0fb5ba }, museum: { floor: 0xf6efe2, wall: 0xfff8ea, accent: 0xb4233c }, theatre: { floor: 0x7a2340, wall: 0x5b1a36, accent: 0xffc93c },
  cabin: { floor: 0xe2b277, wall: 0xeaf6ff, accent: 0x7c5cff }, bridge: { floor: 0xb9835a, wall: 0xf4f7ff, accent: 0x3b2a86 }, shiplobby: { floor: 0xfff6e6, wall: 0xf2ecff, accent: 0x7c5cff }, crew: { floor: 0xc9a27a, wall: 0xe6f1fa, accent: 0x3b5a7a }, shipgym: { floor: 0xd8b48a, wall: 0xe9fbf2, accent: 0x22a06b },
  gameclub: { floor: 0x2b1f66, wall: 0x35267a, accent: 0xff4fd8 }, cave: { floor: 0x6b5a78, wall: 0x4a3a62, accent: 0x9b6bff }, palace: { floor: 0xf7e7c6, wall: 0xfff3dc, accent: 0xb4233c },
};

const geoCache = new Map();
const rbox = (w, h, d, r = 0.04) => {
  const k = `${w}|${h}|${d}|${r}`;
  if (!geoCache.has(k)) geoCache.set(k, new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.2, h / 2.2, d / 2.2)));
  return geoCache.get(k);
};
const BOX = (w, h, d) => new THREE.BoxGeometry(w, h, d);

export function buildInterior(scene, place, opts = {}) {
  enterRoom();
  if (place.id === 'mall' || place.mall) return buildMall(scene, place, IX, IZ);   // the mall is a full two-storey building of its own
  const g = new THREE.Group(); g.position.set(IX, 0, IZ); scene.add(g);
  const st = styleOf(place);   // floors, walls, ceiling and colours of this very place (roomstyle.js)
  const th = { ...(THEMES[place.type] || THEMES.food) }; if (st) { th.trim = st.trim ?? st.wall.rail ?? 0xffffff; if (place.type === 'hotel' || place.type === 'cinema') th.accent = st.front; if (place.type === 'clothing') th.accent = place.id === 'street' ? 0x7a4a68 : st.front; }
  const zones = [];
  const colliders = [];
  const npcs = [];
  const petIdle = []; let petT = 0;
  const box = (x1, x2, z1, z2) => colliders.push({ minX: IX + x1, maxX: IX + x2, minZ: IZ + z1, maxZ: IZ + z2 });
  const add = (o) => (g.add(o), o);
  const wood = toon(0x8b5e34), dark = toon(0x3a3a40, { roughness: 0.5, metalness: 0.4 }), white = toon(0xffffff), steel = toon(0xb8bec8, { roughness: 0.35, metalness: 0.7 });

  // ---- shell: floor, walls with a real doorway, skirting, ceiling with lights
  // warm plank floor (canvas texture tinted by the theme)
  const plankTex = (() => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 256; const x = c.getContext('2d');
    const base = new THREE.Color(th.floor);
    for (let r = 0; r < 8; r++) for (let k = 0; k < 2; k++) {
      const f = 0.9 + ((r * 7 + k * 3) % 5) * 0.035; const cc = base.clone().multiplyScalar(f);
      x.fillStyle = '#' + cc.getHexString(); const off = (r % 2) * 64; x.fillRect(((k * 128 + off) % 256), r * 32, 128, 32);
      if (off) x.fillRect(((k * 128 + off) % 256) - 256, r * 32, 128, 32);
    }
    x.strokeStyle = 'rgba(80,40,20,.18)'; x.lineWidth = 2;
    for (let r = 0; r <= 8; r++) { x.beginPath(); x.moveTo(0, r * 32); x.lineTo(256, r * 32); x.stroke(); }
    for (let r = 0; r < 8; r++) for (let k = 0; k < 2; k++) { const xx = (k * 128 + (r % 2) * 64) % 256; x.beginPath(); x.moveTo(xx, r * 32); x.lineTo(xx, r * 32 + 32); x.stroke(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(W / 4, D / 4); t.anisotropy = 8; return t;
  })();
  const dark0 = ['cinema', 'bowling', 'theatre', 'gameclub', 'cave'].includes(place.type);
  const floor = add(mesh(BOX(W, 0.2, D), dark0 ? toon(th.floor) : new THREE.MeshStandardMaterial({ map: plankTex, roughness: 0.55 }), 0, -0.1, 0)); floor.receiveShadow = true;
  const wallM = st ? wallMat(st.wall) : toon(th.wall), wbox = (w, h, d, y0 = 0) => (st ? wallGeo(w, h, d, y0) : BOX(w, h, d));
  if (st?.floor) { const fm = floorMat(...st.floor); const f = add(mesh(floorGeo(-W / 2, -D / 2, W / 2, D / 2, fm), fm, 0, 0.004, 0, false)); f.receiveShadow = true; }
  add(mesh(wbox(W, CEIL, 0.3), st?.back ? wallMat(st.back) : wallM, 0, CEIL / 2, -D / 2));
  const balcony = place.type === 'home', BZ1 = 1, BZ2 = 4.2;   // homes get a walk-out balcony through the left wall
  if (balcony) {
    add(mesh(BOX(0.3, CEIL, BZ1 + D / 2), wallM, -W / 2, CEIL / 2, (BZ1 - D / 2) / 2));
    add(mesh(BOX(0.3, CEIL, D / 2 - BZ2), wallM, -W / 2, CEIL / 2, (BZ2 + D / 2) / 2));
    add(mesh(BOX(0.3, CEIL - DOOR_H, BZ2 - BZ1), wallM, -W / 2, DOOR_H + (CEIL - DOOR_H) / 2, (BZ1 + BZ2) / 2));
  } else add(mesh(wbox(0.3, CEIL, D), wallM, -W / 2, CEIL / 2, 0));
  add(mesh(wbox(0.3, CEIL, D), wallM, W / 2, CEIL / 2, 0));
  const side = (W - DOOR_W) / 2;
  add(mesh(wbox(side, CEIL, 0.3), wallM, -W / 2 + side / 2, CEIL / 2, D / 2));
  add(mesh(wbox(side, CEIL, 0.3), wallM, W / 2 - side / 2, CEIL / 2, D / 2));
  add(mesh(wbox(DOOR_W, CEIL - DOOR_H, 0.3, DOOR_H), wallM, 0, DOOR_H + (CEIL - DOOR_H) / 2, D / 2));
  if (st) {
    const cl = add(mesh(new THREE.PlaneGeometry(W, D), ceilingMat(st.ceil), 0, CEIL - 0.001, 0, false)); cl.rotation.x = Math.PI / 2;
    // real beams under the ceiling, and a thin line of warm light along the walls
    const k = st.ceil.kind, bm = toon(k === 'beams' ? new THREE.Color(st.ceil.color).multiplyScalar(0.72).getHex() : k === 'dark' ? 0x4a4458 : 0xffffff);
    if (k === 'beams') for (let i = 0; i < 7; i++) add(mesh(BOX(0.24, 0.2, D - 0.4), bm, -W / 2 + (W * i) / 6 + (i ? 0 : 0.2) - (i === 6 ? 0.2 : 0), CEIL - 0.1, 0, false));
    if (k === 'coffer') { for (let i = 1; i < 6; i++) add(mesh(BOX(0.2, 0.12, D - 0.4), bm, -W / 2 + (W * i) / 6, CEIL - 0.06, 0, false)); for (let i = 1; i < 5; i++) add(mesh(BOX(W - 0.4, 0.12, 0.2), bm, 0, CEIL - 0.061, -D / 2 + (D * i) / 5, false)); }
    const cove = basic(k === 'dark' ? new THREE.Color(st.sign === undefined ? 0xffc27a : st.letters ?? 0xffc27a).getHex() : 0xffe7bd);
    for (const s of [-1, 1]) if (place.type !== 'theatre') add(mesh(BOX(0.05, 0.035, D - 0.5), cove, s * (W / 2 - 0.2), CEIL - 0.2, 0, false));
  }
  if (place.type === 'home') { const cl = add(mesh(new THREE.PlaneGeometry(W, D), ceilingMat({ kind: 'panel', color: 0xf8f2ec }), 0, CEIL - 0.001, 0, false)); cl.rotation.x = Math.PI / 2; for (const s of [-1, 1]) add(mesh(BOX(0.12, 0.12, D - 0.4), white, s * (W / 2 - 0.2), CEIL - 0.06, 0, false)); }
  const ceiling = add(mesh(BOX(W, 0.1, D), toon(dark0 ? new THREE.Color(th.wall).multiplyScalar(0.55).getHex() : 0xfbfaf6), 0, CEIL + 0.05, 0, false)); ceiling.material.side = THREE.DoubleSide;
  // wainscoting: the lower part of the walls in a deeper tint with a white chair rail
  if (!dark0 && !st) {
    const wain = toon(new THREE.Color(th.wall).lerp(new THREE.Color(th.accent), 0.28).getHex()), rail = toon(0xffffff);
    add(mesh(BOX(W - 0.4, 1.1, 0.04), wain, 0, 0.55, -D / 2 + 0.17, false)); add(mesh(BOX(W - 0.4, 0.06, 0.08), rail, 0, 1.12, -D / 2 + 0.18, false));
    for (const s of [-1, 1]) { if (balcony && s < 0) continue; add(mesh(BOX(0.04, 1.1, D - 0.4), wain, s * (W / 2 - 0.17), 0.55, 0, false)); add(mesh(BOX(0.08, 0.06, D - 0.4), rail, s * (W / 2 - 0.18), 1.12, 0, false)); }
  }
  // skirting + cornice
  const trim = toon(th.trim ?? th.accent);
  add(mesh(BOX(W, 0.14, 0.05), trim, 0, 0.07, -D / 2 + 0.17, false));
  for (const s of [-1, 1]) if (!(balcony && s < 0)) add(mesh(BOX(0.05, 0.14, D), trim, s * (W / 2 - 0.17), 0.07, 0, false));
  add(mesh(BOX(W, 0.12, 0.1), white, 0, CEIL - 0.06, -D / 2 + 0.2, false));
  // exit doorway: frame + glass doors standing open + mat
  for (const s of [-1, 1]) add(mesh(BOX(0.12, DOOR_H, 0.4), dark, s * (DOOR_W / 2 + 0.06), DOOR_H / 2, D / 2));
  add(mesh(BOX(DOOR_W + 0.36, 0.12, 0.4), dark, 0, DOOR_H + 0.06, D / 2));
  const glass = new THREE.MeshPhongMaterial({ color: 0xbfe6ff, transparent: true, opacity: 0.35, shininess: 120, side: THREE.DoubleSide });
  for (const s of [-1, 1]) { const d = add(mesh(BOX(DOOR_W / 2 - 0.05, DOOR_H - 0.1, 0.04), glass, s * (DOOR_W / 2 - 0.1), DOOR_H / 2, D / 2 - 0.8, false)); d.rotation.y = s * 1.35; d.position.x = s * (DOOR_W / 2 - 0.05); }
  const daylight = add(mesh(new THREE.PlaneGeometry(DOOR_W, DOOR_H), basic(0xdff2ff), 0, DOOR_H / 2, D / 2 + 0.2, false)); daylight.rotation.y = Math.PI;
  const mat = add(mesh(new THREE.PlaneGeometry(2.4, 1.4), toon(0x5b4a6b), 0, 0.015, D / 2 - 0.9, false)); mat.rotation.x = -Math.PI / 2;
  const ring = add(mesh(new THREE.RingGeometry(1.1, 1.3, 32), basic(0x7c5cff, { transparent: true, opacity: 0.5 }), 0, 0.02, D / 2 - 1.4, false)); ring.rotation.x = -Math.PI / 2;
  zones.push({ kind: 'exit', x: IX, z: IZ + D / 2 - 1.2, r: 1.8 });
  if (balcony) { box(-W / 2 - 1, -W / 2 + 0.3, -D / 2, BZ1); box(-W / 2 - 1, -W / 2 + 0.3, BZ2, D / 2); } else box(-W / 2 - 1, -W / 2 + 0.3, -D / 2, D / 2);
  box(W / 2 - 0.3, W / 2 + 1, -D / 2, D / 2); box(-W / 2, W / 2, -D / 2 - 1, -D / 2 + 0.3);
  box(-W / 2, -DOOR_W / 2, D / 2 - 0.3, D / 2 + 1); box(DOOR_W / 2, W / 2, D / 2 - 0.3, D / 2 + 1);
  box(-DOOR_W / 2, DOOR_W / 2, D / 2 + 0.6, D / 2 + 2);
  // sign on the back wall
  const cave0 = place.type === 'cave';
  const SIGNS = { food: ['cafe', 'burger', 'pizza', 'gelato'].includes(place.id) ? { cafe: 'coffee', burger: 'burger', pizza: 'pizza', gelato: 'icecream' }[place.id] : 'heart', clothing: 'hanger', grocery: 'cart', pets: 'paw', hotel: 'star', cinema: 'film', bowling: 'gamepad', library: 'book', bank: 'coin', hospital: 'heart', dealer: 'car', cityhall: 'star' };
  if (st && !cave0) { const nm = add(nameSign(L(place.name), SIGNS[place.type] || null, st, 5)); nm.position.set(0, 3.72, -D / 2 + 0.21); }
  if (!cave0 && !st && place.type !== 'home') { const title = add(new THREE.Mesh(new THREE.PlaneGeometry(5, 1.25), new THREE.MeshBasicMaterial({ map: textTexture(`${place.icon} ${L(place.name)}`, { bg: '#ffffff', fg: '#3b2d6b' }), transparent: true })));
  title.position.set(0, 3.45, -D / 2 + 0.17); }
  // lights: one point light + visible ceiling panels
  const light = new Lamp(0xffe4cc, cave0 ? 9 : dark0 ? 26 : 50, 32, 1.4); light.position.set(0, CEIL - 0.4, 0); g.add(light);
  const panel = basic(0xfff8e0);
  if (!dark0 && !st && place.type !== 'home') for (const x of [-7, 0, 7]) for (const z of [-5, 3]) add(mesh(BOX(1.2, 0.04, 1.2), panel, x, CEIL - 0.02, z, false));

  function clerk(x, z, look) {
    const c = buildCharacter(look || randomLook());
    c.root.position.set(IX + x, 0, IZ + z);
    scene.add(c.root);
    npcs.push(c);
    return c;
  }
  // service counter: 1.05 m high, worktop overhang, kick plate, a till
  function counter(x, z, w = 8, color = th.accent, tab = 'main', label = null) {
    if (st) {   // panelled front, stone top and a line of light under it
      const fc = tab === 'main' || st.front == null ? st.front ?? color : color, fr = wallMat({ up: 'slats', color: fc, base: 0x2a222a }); add(mesh(wallGeo(w, 0.98, 0.7), fr, x, 0.49, z));
      add(mesh(BOX(w - 0.1, 0.03, 0.02), basic(dark0 ? 0x9ff0ff : 0xffe2ae), x, 0.955, z + 0.365, false)); for (const s of [-1, 1]) add(mesh(rbox(0.09, 0.99, 0.76, 0.02), toon(new THREE.Color(fc).multiplyScalar(0.6).getHex()), x + s * w / 2, 0.495, z));
    } else add(mesh(rbox(w, 0.98, 0.7, 0.03), toon(color), x, 0.49, z));
    add(mesh(BOX(w - 0.1, 0.08, 0.7), dark, x, 0.04, z + 0.02, false));
    add(mesh(rbox(w + 0.1, 0.06, 0.85, 0.02), st ? counterTop() : white, x, 1.02, z + 0.05));
    add(mesh(rbox(0.38, 0.22, 0.32, 0.03), dark, x + w / 2 - 0.6, 1.16, z - 0.05));
    add(mesh(BOX(0.34, 0.2, 0.02), basic(0x7fd6ff), x + w / 2 - 0.6, 1.36, z - 0.12, false)).rotation.x = -0.4;
    box(x - w / 2, x + w / 2, z - 0.45, z + 0.5);
    zones.push({ kind: 'panel', tab, x: IX + x, z: IZ + z + 1.5, r: 1.9, label });
  }
  // shelving unit 2 m high with stocked products
  function shelf(x, z, rot = 0, colors = [0xff7f6e, 0x6ec6ff, 0xffd34e, 0x9dff3a]) {
    const s = new THREE.Group(); s.position.set(x, 0, z); s.rotation.y = rot; g.add(s);
    s.add(mesh(BOX(4, 2, 0.05), white, 0, 1, -0.28));
    for (const sx of [-2, 2]) s.add(mesh(BOX(0.05, 2, 0.6), white, sx, 1, 0));
    for (let r = 0; r < 4; r++) {
      const y = 0.12 + r * 0.5;
      s.add(mesh(BOX(4, 0.03, 0.6), white, 0, y, 0, false));
      for (let i = 0; i < 9; i++) s.add(mesh(BOX(0.3, 0.26 + ((i * 7 + r) % 3) * 0.05, 0.36), toon(colors[(i + r) % colors.length]), -1.8 + i * 0.45, y + 0.16, 0.05, false));
    }
    const hw = rot ? 0.4 : 2.1, hd = rot ? 2.1 : 0.4;
    box(x - hw, x + hw, z - hd, z + hd);
  }
  // chair with seat 0.46 m, facing +z rotated by rot
  function chair(x, z, rot, color = th.accent) {
    const c = new THREE.Group(); c.position.set(x, 0, z); c.rotation.y = rot; g.add(c);
    c.add(mesh(rbox(0.45, 0.06, 0.45, 0.02), toon(color), 0, 0.46, 0));
    c.add(mesh(rbox(0.45, 0.45, 0.05, 0.02), toon(color), 0, 0.72, -0.21));
    c.userData.seats = [[0, 0.02, 0.49]];
    for (const sx of [-0.19, 0.19]) for (const sz of [-0.19, 0.19]) c.add(mesh(BOX(0.035, 0.44, 0.035), dark, sx, 0.22, sz, false));
  }
  // round cafe table 0.75 m with two chairs
  function table(x, z) {
    add(mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.04, 24), white, x, 0.75, z));
    add(mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.72, 8), dark, x, 0.37, z));
    add(mesh(new THREE.CylinderGeometry(0.25, 0.28, 0.03, 16), dark, x, 0.015, z));
    add(mesh(new THREE.CylinderGeometry(0.04, 0.03, 0.1, 10), toon(0xffffff), x + 0.1, 0.82, z)); // cup
    chair(x - 0.75, z, Math.PI / 2); chair(x + 0.75, z, -Math.PI / 2);
    colliders.push({ x: IX + x, z: IZ + z, r: 1.05 });
  }
  const rack = (x, z, color) => {
    add(mesh(new THREE.CylinderGeometry(0.02, 0.02, 2, 8), steel, x, 1.6, z)).rotation.z = Math.PI / 2;
    for (const sx of [-1, 1]) add(mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.6, 8), steel, x + sx, 0.8, z));
    for (let i = 0; i < 7; i++) {
      const c = toon([color, 0xffffff, 0xff9ec7, 0x6ec6ff][i % 4]);
      add(mesh(rbox(0.42, 0.7, 0.08, 0.03), c, x - 0.8 + i * 0.27, 1.18, z)).rotation.y = Math.PI / 2;
      add(mesh(new THREE.TorusGeometry(0.03, 0.006, 4, 8, Math.PI), steel, x - 0.8 + i * 0.27, 1.58, z, false)).rotation.y = Math.PI / 2;
    }
    box(x - 1.1, x + 1.1, z - 0.4, z + 0.4);
  };
  const sofa = (x, z, w, color, rot = 0) => {
    const s = new THREE.Group(); s.position.set(x, 0, z); s.rotation.y = rot; g.add(s);
    s.add(mesh(rbox(w, 0.42, 0.9, 0.06), toon(color), 0, 0.21, 0));
    s.add(mesh(rbox(w, 0.5, 0.22, 0.06), toon(color), 0, 0.62, -0.36));
    for (const sx of [-1, 1]) s.add(mesh(rbox(0.2, 0.62, 0.9, 0.06), toon(color), sx * (w / 2 - 0.1), 0.31, 0));
    const n = Math.max(1, Math.round(w / 0.9)); s.userData.seats = Array.from({ length: n }, (_, i) => [-w / 2 + 0.2 + ((i + 0.5) * (w - 0.4)) / n, 0.1, 0.54]);
    for (let i = 0; i < n; i++) s.add(mesh(rbox((w - 0.4) / n - 0.03, 0.12, 0.65, 0.05), toon(color, { roughness: 0.95 }), -w / 2 + 0.2 + ((i + 0.5) * (w - 0.4)) / n, 0.47, 0.08));
    return s;
  };
  const plant = (x, z) => { add(mesh(new THREE.CylinderGeometry(0.25, 0.18, 0.45, 14), toon(0xe76f51), x, 0.225, z)); for (let i = 0; i < 5; i++) add(mesh(new THREE.IcosahedronGeometry(0.28, 1), toon(0x52b788), x + Math.cos(i * 1.3) * 0.15, 0.75 + (i % 3) * 0.18, z + Math.sin(i * 1.3) * 0.15)); colliders.push({ x: IX + x, z: IZ + z, r: 0.35 }); };

  // ---- rooms: partitions with doorways, furniture, props and people (see rooms.js)
  const deco = new THREE.Group();
  const camWalls = [];
  const K = { THREE, g, deco, add, box, colliders, zones, npcs, petIdle, th, place, opts, W, D, CEIL, IX, IZ, wallM, floor, light, clerk, counter, chair, table, sofa, plant, rack, shelf, toonC: toon, basic, mesh, rbox, BOX, camWalls, BZ1, BZ2, balcony, dark0, lights: [], doors: [], wallMat: st ? wallM : null, st, ticks: [], gates: [], work: null };
  furnish(K);
  const seats = [...collectSeats(deco), ...collectSeats(g)].map((q) => (q.x < 1000 ? { ...q, x: q.x + IX, z: q.z + IZ } : q));
  // ---- cosy decor in every room: pendant lamps, framed pictures, neon signs, plants (the bright "lifestyle game" look)
  const darkRoom = dark0;
  const neonTex = (ic, color) => {
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
    x.shadowColor = color; x.shadowBlur = 28; for (let i = 0; i < 3; i++) drawIcon(x, ic, 128, 128, 190, color, 1.6);
    x.shadowBlur = 0; drawIcon(x, ic, 128, 128, 190, '#ffffff', 0.7);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  };
  const neonIcon = { clothing: 'hanger', food: 'heart', grocery: 'cart', pets: 'paw', home: 'heart', hotel: 'star', hotelfloor: 'star', cinema: 'star', bowling: 'gamepad', school: 'star', library: 'book', community: 'palette', bank: 'coin', hospital: 'heart', cityhall: 'star', dealer: 'car' }[place.type] || 'heart';
  const plain = ['hotelfloor', 'theatre', 'museum', 'palace', 'cave', 'cabin', 'bridge', 'shiplobby', 'crew', 'shipgym'].includes(place.type);   // these floors bring their own windows and signs
  if (!plain && !['bank', 'cityhall', 'hospital', 'library', 'hotel', 'dealer', 'school', 'community', 'lobby', 'hall', 'home'].includes(place.type)) for (const [sx, ic, col] of [[-6.6, neonIcon, '#ff5fc8'], [6.6, place.type === 'clothing' ? 'hanger' : 'sparkle', '#b46bff']]) {
    const n = add(mesh(new THREE.PlaneGeometry(1.5, 1.5), new THREE.MeshBasicMaterial({ map: neonTex(ic, col), transparent: true, depthWrite: false }), sx, 3.3, -D / 2 + 0.2, false));
    n.renderOrder = 2;
  }
  // framed pictures above head height on the side walls
  const artTex = (seed) => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 192; const x = c.getContext('2d'); x.scale(2, 2);
    if (st) {   // calm framed landscapes and arches in the colours of the place
      const PALS = [['#f7dcc4', '#e8956d', '#8a4a4a', '#f9c784'], ['#d6e6ea', '#6fa3ad', '#2f5a6b', '#f3e2b8'], ['#e9e4d0', '#93ab83', '#3f6350', '#e7a65c'], ['#ecdcea', '#a98bc0', '#54407c', '#f4b8a8']], q = PALS[seed % 4], hill = (y, a, f, k) => { x.fillStyle = k; x.beginPath(); x.moveTo(0, 96); for (let i = 0; i <= 32; i++) x.lineTo(i * 4, y + Math.sin(i * f + seed) * a); x.lineTo(128, 96); x.fill(); };
      x.fillStyle = '#fbf6ec'; x.fillRect(0, 0, 128, 96); x.beginPath(); x.rect(9, 9, 110, 78); x.clip(); x.fillStyle = q[0]; x.fillRect(0, 0, 128, 96); x.fillStyle = q[3]; x.beginPath(); x.arc(36 + (seed * 23) % 60, 36, 13, 0, 7); x.fill();
      if (seed % 3 === 2) { for (let i = 4; i > 0; i--) { x.fillStyle = q[1 + (i % 3)]; x.beginPath(); x.arc(64, 88, i * 14, Math.PI, 0); x.fill(); } } else { hill(56, 7, 0.24, q[1] + 'aa'); hill(66, 6, 0.3, q[1]); hill(78, 5, 0.22, q[2]); }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
    }
    const pal = [['#ffd6e8', '#ff8fc4', '#ffe08a'], ['#d9f2ff', '#7cc8ff', '#b69cff'], ['#e8ffd9', '#6fd08c', '#ffd166'], ['#f3e8ff', '#c08cff', '#ff9fb4']][seed % 4];
    x.fillStyle = pal[0]; x.fillRect(0, 0, 128, 96);
    x.fillStyle = pal[1]; x.beginPath(); x.arc(40 + (seed * 17) % 50, 60, 34, 0, 7); x.fill();
    x.fillStyle = pal[2]; x.beginPath(); x.arc(92 - (seed * 11) % 30, 34, 18, 0, 7); x.fill();
    if (seed % 2) drawIcon(x, ['star', 'heart', 'flower', 'sun'][seed % 4], 64, 48, 40, '#ffffff', 2.4);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  };
  const frameM = toon(st ? (darkRoom ? 0xc9a04e : 0x6b4630) : 0xfdf8f2);
  let art = place.id.length;
  if (!plain) for (const s of [-1, 1]) for (const z of [-5.5, 0, 5.5]) {
    add(mesh(BOX(0.06, 1.0, 1.3), frameM, s * (W / 2 - 0.18), 3.0, z, false));
    const pic = add(mesh(new THREE.PlaneGeometry(1.1, 0.82), new THREE.MeshBasicMaterial({ map: artTex(art++) }), s * (W / 2 - 0.22), 3.0, z, false));
    pic.rotation.y = -s * Math.PI / 2;
  }
  // pendant lamps: cord, shade, warm glowing bulb
  if (!darkRoom && !plain) {
    const shadeM = toon(st ? st.metal ?? 0xd9b56a : th.accent, { side: THREE.DoubleSide }), bulbM = basic(0xfff1c4), cordM = basic(0x2b2350);
    for (const x of [-7, -3.5, 3.5, 7]) {
      const z = 1.5;
      add(mesh(BOX(0.02, 0.9, 0.02), cordM, x, CEIL - 0.45, z, false));
      add(mesh(new THREE.ConeGeometry(0.32, 0.3, 20, 1, true), shadeM, x, CEIL - 1.0, z, false));
      add(mesh(new THREE.SphereGeometry(0.11, 12, 8), bulbM, x, CEIL - 1.16, z, false));
    }
  }
  const pink = new Lamp(st?.ceil.kind === 'dark' ? st.letters ?? 0xffc27a : st ? 0xffe0b8 : darkRoom ? 0xb46bff : 0xffb3e0, darkRoom ? 18 : 14, 18, 1.6); pink.position.set(0, 3, -D / 2 + 2); g.add(pink);
  if (K.cinema) K.cinema.beam = pink;
  // plants by the doorway
  for (const s of [-1, 1]) {
    const px = s * (DOOR_W / 2 + 1.3), pz = D / 2 - 0.8;
    if (st) { const q = greenery(2, darkRoom ? 0x2a2432 : 0xf3ede4); q.position.set(px, 0, pz); g.add(q); colliders.push({ x: IX + px, z: IZ + pz, r: 0.4 }); continue; }
    add(mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.5, 16), toon(0xffffff), px, 0.25, pz));
    for (let k = 0; k < 5; k++) add(mesh(new THREE.SphereGeometry(0.32, 10, 8), toon(k % 2 ? 0x3fae5a : 0x5cc26a), px + Math.cos(k * 1.3) * 0.18, 0.75 + k * 0.12, pz + Math.sin(k * 1.3) * 0.18, false)).scale.set(1, 1.3, 1);
    colliders.push({ x: IX + px, z: IZ + pz, r: 0.4 });
  }

  // merge the static furniture per material: hundreds of props cost only a few draw calls
  {
    deco.updateMatrixWorld(true);
    const batch = createBatch(100000), keep = [];
    deco.traverse((o) => { if (!o.isMesh) return; if (Array.isArray(o.material) || o.material.transparent || o.userData.keep) keep.push(o); else batch.addMatrix(o.geometry, o.material, o.matrixWorld, { shadow: o.castShadow, receive: o.receiveShadow }); });
    batch.build(g);
    for (const o of keep) { o.matrixWorld.decompose(o.position, o.quaternion, o.scale); o.removeFromParent(); g.add(o); }
  }
  { const sh = groundShade(colliders, IX, IZ, { x: W / 2, z: D / 2 }); if (sh) g.add(sh); }
  // staff-only doorways: a red rope + a collider that only opens for staff in the right role
  const gateCols = [];
  for (const gt of K.gates) {
    const rope = new THREE.Group(); rope.position.set(gt.x, 0, gt.z); if (!gt.horiz) rope.rotation.y = Math.PI / 2; g.add(rope);
    for (const sx of [-1, 1]) { const post = mesh(new THREE.CylinderGeometry(0.05, 0.07, 1.0, 10), toon(0xffd34e), sx * (gt.w / 2 - 0.05), 0.5, 0, false); rope.add(post); const ball = mesh(new THREE.SphereGeometry(0.08, 10, 8), toon(0xffd34e), sx * (gt.w / 2 - 0.05), 1.03, 0, false); rope.add(ball); }
    const cord = mesh(new THREE.CylinderGeometry(0.035, 0.035, gt.w - 0.1, 8), toon(0xe63946), 0, 0.9, 0, false); cord.rotation.z = Math.PI / 2; rope.add(cord);
    const sg = mesh(new THREE.PlaneGeometry(0.7, 0.32), new THREE.MeshBasicMaterial({ map: staffTex(), transparent: true }), 0, 0.72, 0.04, false); rope.add(sg);
    const sg2 = sg.clone(); sg2.rotation.y = Math.PI; sg2.position.z = -0.04; rope.add(sg2);
    const c = gt.horiz ? { minX: IX + gt.x - gt.w / 2, maxX: IX + gt.x + gt.w / 2, minZ: IZ + gt.z - 0.25, maxZ: IZ + gt.z + 0.25 } : { minX: IX + gt.x - 0.25, maxX: IX + gt.x + 0.25, minZ: IZ + gt.z - gt.w / 2, maxZ: IZ + gt.z + gt.w / 2 };
    gateCols.push({ gt, c, rope });
    zones.push({ kind: 'staffonly', x: IX + gt.x, z: IZ + gt.z, r: 1.1, role: gt.role });
  }
  function setAccess(role) {
    for (const q of gateCols) {
      const open = role === q.gt.role, i = colliders.indexOf(q.c);
      q.rope.visible = !open;
      if (open && i >= 0) colliders.splice(i, 1); else if (!open && i < 0) colliders.push(q.c);
    }
    for (const z of zones) if (z.kind === 'staffonly') z.open = role === z.role;
  }
  setAccess(opts.staffRole || null);
  const spawn = { x: IX, z: IZ + D / 2 - 2.4, rot: Math.PI };
  function update(dt, playerPos) {
    petT += dt;
    for (const f of K.ticks) f(dt);
    petIdle.forEach((o, i) => { const u = o.userData; if (u.tail) u.tail.rotation.z = Math.sin(petT * 5 + i) * 0.4; if (u.head) u.head.rotation.y = Math.sin(petT * 0.6 + i * 2) * 0.5; });
    for (const n of npcs) {
      if (n.busy) continue;
      if (n.pose) n.animate(dt, 0, 'pose', { pose: n.pose(petT) }); else n.animate(dt, 0);
      const dx = playerPos.x - n.root.position.x, dz = playerPos.z - n.root.position.z;
      if (Math.hypot(dx, dz) < 8) n.root.rotation.y = Math.atan2(dx, dz);
    }
  }
  function dispose() {
    K.onDispose?.(); scene.remove(g);
    npcs.forEach((n) => { scene.remove(n.root); disposeTree(n.root); });
    disposeTree(g, geoCacheHas);
    light.dispose(); pink.dispose(); K.lights.forEach((l) => l.dispose());
  }
  // the camera stays inside the room (walls 0.3 thick, ceiling at CEIL)
  const onBalcony = (x, z) => balcony && x > IX - W / 2 - 3.3 && z > IZ + BZ1 - 0.6 && z < IZ + BZ2 + 0.6;
  const blocksCamera = (x, y, z) => {
    if (onBalcony(x, z) && x < IX - W / 2 + 0.45) return y > CEIL - 0.25 || z < IZ + BZ1 - 0.4 || z > IZ + BZ2 + 0.4;
    if (x < IX - W / 2 + 0.45 || x > IX + W / 2 - 0.45 || z < IZ - D / 2 + 0.45 || z > IZ + D / 2 - 0.35 || y > CEIL - 0.25) return true;
    for (const w of camWalls) if (y < w.h && x > w.minX && x < w.maxX && z > w.minZ && z < w.maxZ) return true;
    return false;
  };
  const addPerson = (c) => { scene.add(c.root); npcs.push(c); };
  return { seats, npcs, cinema: K.cinema, addPerson, doors: K.doors, work: K.work, bed: K.bed, hotelParts: K.hotelParts, clinic: K.clinic, setAccess, IX, IZ, group: g, zones, colliders, spawn, update, dispose, blocksCamera, bounds: { minX: IX - W / 2 - (balcony ? 3.4 : 0), maxX: IX + W / 2, minZ: IZ - D / 2, maxZ: IZ + D / 2 + 2 } };
}
const counterTop = () => floorMat('marble', 0xf4efe8, 0xa89a90);
function geoCacheHas(geo) { for (const v of geoCache.values()) if (v === geo) return true; return false; }
function staffTex() {
  if (staffTex.t) return staffTex.t;
  const c = document.createElement('canvas'); c.width = 256; c.height = 116; const x = c.getContext('2d');
  x.fillStyle = '#e63946'; x.beginPath(); x.roundRect(4, 4, 248, 108, 22); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 6; x.stroke();
  x.fillStyle = '#fff'; x.font = 'bold 34px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('STAFF ONLY', 128, 40); x.font = 'bold 30px Arial'; x.fillText('לעובדים בלבד', 128, 80);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; staffTex.t = t; return t;
}
