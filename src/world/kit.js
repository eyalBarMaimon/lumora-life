// World kit: everything a region outside the city (the airport, the four worlds, the special areas, the ship…) is made of.
// A region is built in local coordinates around 0,0 and stands far away from the city at x = RX; colliders, zones and
// places are stored in world coordinates. Heights come from the same grid that is drawn, so feet always touch the ground.
import * as THREE from 'three';
import { Lamp } from './lightrig.js';
import * as F from './furniture.js';
import { toon, pbr, basic, mesh, createBatch, textTexture, facadeTextures, stripedTexture, noiseTexture, disposeTree, charRange, Q } from './mats.js';
import { buildCharacter, randomLook } from './character.js';
import { placeById } from './data.js';
import { PROPS } from './props.js';
import { L } from '../core/i18n.js';
import { createBadges } from './badges.js';
import { WILD, WILD_OF, WILD_H, HAT_OF, TWO_FACED, wildHouse } from './wild.js';

export const RX = -1600;
const PI = Math.PI, TAU = PI * 2;
export const tx = (en, he) => ({ en, he });
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const shade = (c, f) => new THREE.Color(c).multiplyScalar(f).getHex();
export const mix = (a, b, k) => new THREE.Color(a).lerp(new THREE.Color(b), k).getHex();
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const smooth = (a, b, v) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
const FACES = ['s', 'e', 'n', 'w'];

export function createKit(scene, def) {
  let seed = def.seed || 77;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const rr = (a, b) => a + rnd() * (b - a), pick = (a) => a[Math.floor(rnd() * a.length)];
  const root = new THREE.Group(); root.position.x = RX; root.name = 'region:' + def.id; scene.add(root);
  const B = createBatch(def.chunk || 90);
  const colliders = [], zones = [], places = [], floors = [], ticks = [], people = [], nightMats = [], lights = [], signs = [], blockers = [], mapShapes = [], seats = [];
  const many = new Map();
  const S = def.size || 320, half = S / 2;
  const K = { def, root, B, colliders, zones, places, floors, ticks, people, rnd, rr, pick, F, tx, V, size: S, mapShapes, signs };
  const add = (o) => (root.add(o), o);
  K.add = add; K.tick = (f) => ticks.push(f);

  // ---------- ground ----------
  let N = 0, step = 1, H = null, colorAt = null, hFn = () => 0;
  K.ground = ({ h = () => 0, color = () => 0x7ccf6e, res = 2.5, tex = null, skirt = 0, hide = false } = {}) => {
    N = Math.round(S / res); step = S / N; H = new Float32Array((N + 1) * (N + 1)); hFn = h; colorAt = color;
    const pos = new Float32Array((N + 1) ** 2 * 3), col = new Float32Array((N + 1) ** 2 * 3), uv = new Float32Array((N + 1) ** 2 * 2), idx = [], c = new THREE.Color();
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
      const k = j * (N + 1) + i, x = -half + i * step, z = -half + j * step, y = h(x, z); H[k] = y;
      pos.set([x, y, z], k * 3); uv.set([x / 7, z / 7], k * 2);
    }
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const k = j * (N + 1) + i; c.setHex(color(pos[k * 3], pos[k * 3 + 2], H[k])); col.set([c.r, c.g, c.b], k * 3); }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + 1, d = a + N + 1, e = d + 1; idx.push(a, d, b, b, d, e); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, pbr({ vertexColors: true, map: tex || noiseTexture(0xffffff, 0.1, 128, 2600, 'rg') })); m.receiveShadow = true; m.name = 'ground'; if (hide) { g.dispose(); } else add(m);
    if (skirt) { const s = new THREE.Mesh(new THREE.RingGeometry(half * 0.98, half * 3.4, 48).rotateX(-PI / 2), toon(skirt)); s.position.y = -0.35; add(s); }
  };
  // the drawn surface at a point (two triangles per cell, split like the mesh)
  const terrain = (x, z) => {
    if (!H) return hFn(x, z);
    const fx = clamp((x + half) / step, 0, N - 0.0001), fz = clamp((z + half) / step, 0, N - 0.0001), i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, k = j * (N + 1) + i;
    const a = H[k], b = H[k + 1], d = H[k + N + 1], e = H[k + N + 2];
    return u + v <= 1 ? a + (b - a) * u + (d - a) * v : e + (d - e) * (1 - u) + (b - e) * (1 - v);
  };
  K.h = terrain; K.wet = (x, z) => waterLocal(x, z);
  // floors above the terrain: decks, bridges, stairs. top = number or f(x,z)
  K.floor = (x1, x2, z1, z2, top, o = {}) => { floors.push({ x1, x2, z1, z2, top, ...o }); };
  K.disc = (x, z, r, top) => floors.push({ x1: x - r, x2: x + r, z1: z - r, z2: z + r, cx: x, cz: z, r, top });
  function groundLocal(x, z, y = 0) {
    let g = terrain(x, z);
    for (const f of floors) {
      if (x < f.x1 || x > f.x2 || z < f.z1 || z > f.z2) continue;
      if (f.r && Math.hypot(x - f.cx, z - f.cz) > f.r) continue;
      const t = typeof f.top === 'number' ? f.top : f.top(x, z);
      if (t == null) continue;
      if (t > g ? t <= y + 0.75 : f.cut) g = t;            // reachable from where you stand (storeys above are ignored)
    }
    return g;
  }
  K.groundAt = groundLocal;
  // ---------- water ----------
  const waters = [];
  K.water = ({ level = 0, x = 0, z = 0, w = S * 2.4, d = S * 2.4, r = 0, color = 0x1fc6d8, opacity = 0.8, wave = 0.1, kind = 'sea', hot = false, seg = 40 }) => {
    const g = r ? new THREE.CircleGeometry(r, 48) : new THREE.PlaneGeometry(w, d, wave ? seg : 1, wave ? seg : 1); g.rotateX(-PI / 2);
    const mat = hot ? lavaMaterial() : new THREE.MeshPhongMaterial({ color, transparent: true, opacity, shininess: 90, specular: 0xffffff, side: THREE.DoubleSide });
    const m = new THREE.Mesh(g, mat); m.position.set(x, level, z); m.renderOrder = 2; add(m);
    const W = { level, x, z, w, d, r, wave, kind, hot, mesh: m }; waters.push(W);
    if (wave && !r) { const p = g.attributes.position; let fr = 0; ticks.push((dt, t) => { if (fr++ & 1) return; for (let i = 0; i < p.count; i++) p.setY(i, Math.sin(p.getX(i) * 0.08 + t * 1.2) * wave + Math.cos(p.getZ(i) * 0.1 + t) * wave * 0.8); p.needsUpdate = true; }); }
    return m;
  };
  function waterLocal(x, z, t = 0, y = 0) {
    for (const w of waters) {
      if (w.hot || w.off) continue;
      if (w.r ? Math.hypot(x - w.x, z - w.z) > w.r : Math.abs(x - w.x) > w.w / 2 || Math.abs(z - w.z) > w.d / 2) continue;
      const lv = w.level + (w.wave && !w.r ? Math.sin((x - w.x) * 0.08 + t * 1.2) * w.wave + Math.cos((z - w.z) * 0.1 + t) * w.wave * 0.8 : 0);
      if (groundLocal(x, z, y) < lv) return lv;
    }
    return null;
  }
  // glowing lava with slowly drifting crusts
  let lavaM = null;
  function lavaMaterial() {
    if (lavaM) return lavaM;
    const tex = F.canvasTex('lava', 256, 256, (g, w, h) => {
      g.fillStyle = '#ff6a00'; g.fillRect(0, 0, w, h); let s = 5; const R = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
      for (let i = 0; i < 60; i++) { const x = R() * w, y = R() * h, r = 10 + R() * 30, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, i % 3 ? '#ffd23f' : '#fff2a0'); gr.addColorStop(1, 'rgba(255,120,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
      for (let i = 0; i < 34; i++) { g.fillStyle = 'rgba(150,30,20,.55)'; g.beginPath(); const x = R() * w, y = R() * h; for (let k = 0; k < 7; k++) { const a = (k / 7) * TAU, r = 6 + R() * 15; g[k ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r); } g.fill(); }
    }).clone(); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(S / 26, S / 26); tex.needsUpdate = true;
    lavaM = new THREE.MeshBasicMaterial({ map: tex }); ticks.push((dt, t) => { tex.offset.set(Math.sin(t * 0.05) * 0.4, t * 0.012); const k = 0.92 + Math.sin(t * 1.4) * 0.08; lavaM.color.setRGB(k, k, k); });
    return lavaM;
  }
  K.lava = lavaMaterial;

  // ---------- colliders ----------
  K.box = (x1, x2, z1, z2, h = 0, y0, y1) => { const c = { minX: RX + x1, maxX: RX + x2, minZ: z1, maxZ: z2, h }; if (y0 !== undefined) { c.y0 = y0; c.y1 = y1 ?? 99; } colliders.push(c); return c; };
  K.circ = (x, z, r, y0, y1) => { const c = { x: RX + x, z, r }; if (y0 !== undefined) { c.y0 = y0; c.y1 = y1 ?? 99; } colliders.push(c); return c; };
  // ---------- static things ----------
  // put(group, x, z, ry, {y, c}): c = collider radius or [w,d]
  K.sitSpots = [];   // seats of ordinary furniture (benches, chairs, café tables)
  K.put = (g, x, z, ry = 0, o = {}) => {
    const y = o.y ?? groundLocal(x, z, o.near ?? 99); g.position.set(x, y, z); g.rotation.y = ry; if (o.s) g.scale.setScalar(o.s);
    if (!K.noSeats) for (const q of F.collectSeats(g)) K.sitSpots.push({ ...q, x: q.x + RX });
    if (o.live) add(g); else { g.updateMatrixWorld(true); const keep = []; g.traverse((m) => { if (!m.isMesh) return; if (m.userData.keep || Array.isArray(m.material)) keep.push(m); else B.addMatrix(m.geometry, m.material, m.matrixWorld, { shadow: m.castShadow, receive: m.receiveShadow }); }); for (const m of keep) { const w = m.matrixWorld.clone(); m.removeFromParent(); w.decompose(m.position, m.quaternion, m.scale); add(m); } }
    if (typeof o.c === 'number') K.circ(x, z, o.c); else if (o.c) { let [w, d] = o.c; if (Math.abs(Math.round(ry / (PI / 2))) % 2) [w, d] = [d, w]; K.box(x - w / 2, x + w / 2, z - d / 2, z + d / 2, o.h || 0); }
    return g;
  };
  // the same prop many times (instanced): pts = [[x, z, scale=1, ry?, y?]]
  K.many = (kind, pts, { r = 0, shadow = true, opts } = {}) => {
    const key = kind + JSON.stringify(opts || 0); if (!many.has(key)) many.set(key, { kind, opts, pts: [], shadow });
    for (const p of pts) { const [x, z, s = 1, ry = rnd() * TAU, y] = p; many.get(key).pts.push([x, y ?? groundLocal(x, z, 99) - 0.03, z, s, ry]); if (r) K.circ(x, z, r * s); }
  };
  // random points that stay clear of colliders, roads and water
  K.scatter = (n, { x1 = -half + 6, x2 = half - 6, z1 = -half + 6, z2 = half - 6, ok = () => true, s = [0.8, 1.3], gap = 2, dry = true } = {}) => {
    const out = [];
    for (let i = 0, tries = 0; i < n && tries < n * 12; tries++) {
      const x = rr(x1, x2), z = rr(z1, z2); if (!ok(x, z) || (dry && waterLocal(x, z) != null)) continue;
      if (zones.some((q) => Math.hypot(RX + x - q.x, z - q.z) < (q.r || 1.5) + gap * 0.5 + (q.kind === 'door' ? 3 : 0.4))) continue;
      if (hit(x, z, gap) || floors.some((f) => x > f.x1 - 1 && x < f.x2 + 1 && z > f.z1 - 1 && z < f.z2 + 1) || paths.some((p) => segDist(x, z, p) < p.w / 2 + gap * 0.6)) continue;
      out.push([x, z, rr(...s)]); i++;
    }
    return out;
  };
  const hit = (x, z, r, y) => colliders.some((c) => (y !== undefined && c.y0 !== undefined && (y < c.y0 || y > c.y1)) ? false : (c.r !== undefined ? Math.hypot(RX + x - c.x, z - c.z) < c.r + r : RX + x > c.minX - r && RX + x < c.maxX + r && z > c.minZ - r && z < c.maxZ + r));
  K.free = (x, z, r = 0.5, y) => !hit(x, z, r, y);
  // paths / roads: ribbons that follow the ground
  const paths = K.paths = [];
  const segDist = (px, pz, s) => { let best = 1e9; for (let i = 0; i + 1 < s.pts.length; i++) { const [x1, z1] = s.pts[i], [x2, z2] = s.pts[i + 1], dx = x2 - x1, dz = z2 - z1, t = clamp(((px - x1) * dx + (pz - z1) * dz) / (dx * dx + dz * dz || 1), 0, 1); best = Math.min(best, Math.hypot(px - x1 - t * dx, pz - z1 - t * dz)); } return best; };
  K.pathDist = (x, z) => paths.reduce((m, p) => Math.min(m, segDist(x, z, p) - p.w / 2), 1e9);
  K.path = (pts, w = 5, color = 0xe8d6ae, { curve = true, y = 0.05, mat = null, edge = null, dash = false } = {}) => {
    const line = curve && pts.length > 2 ? new THREE.CatmullRomCurve3(pts.map(([x, z]) => V(x, 0, z))).getSpacedPoints(pts.length * 10).map((p) => [p.x, p.z]) : pts.flatMap((p, i) => { if (!i) return [p]; const q = pts[i - 1], n = Math.max(1, Math.ceil(Math.hypot(p[0] - q[0], p[1] - q[1]) / 3)); return Array.from({ length: n }, (_, k) => [q[0] + ((p[0] - q[0]) * (k + 1)) / n, q[1] + ((p[1] - q[1]) * (k + 1)) / n]); });
    paths.push({ pts: line, w });
    const strip = (off, ww, m, yy) => {
      const pos = [], uv = [], idx = [], C = Math.max(1, Math.ceil(ww / 2.4)); let len = 0;
      line.forEach(([x, z], i) => {
        const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l; if (i) len += Math.hypot(x - line[i - 1][0], z - line[i - 1][1]);
        for (let c = 0; c <= C; c++) { const o = off + (c / C - 0.5) * ww, px = x + nx * o, pz = z + nz * o; pos.push(px, terrain(px, pz) + yy, pz); uv.push(c / C * ww / 3, len / 3); if (i && c < C) { const q = (i - 1) * (C + 1) + c; idx.push(q, q + 1, q + C + 1, q + 1, q + C + 2, q + C + 1); } }
      });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
      if (g.attributes.normal.getY(0) < 0) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } g.computeVertexNormals(); }
      const me = new THREE.Mesh(g, m); me.receiveShadow = true; add(me);
    };
    strip(0, w, mat || pbr({ color, map: noiseTexture(0xffffff, 0.08, 64, 800, 'path') }), y);
    if (edge) for (const s of [-1, 1]) strip(s * (w / 2 - 0.15), 0.32, toon(edge), y + 0.02);
    if (dash) { const m = basic(0xffe27a); for (let i = 1; i < line.length - 1; i += 2) { const [x, z] = line[i], [x2, z2] = line[i + 1]; B.add(new THREE.PlaneGeometry(0.28, 2).rotateX(-PI / 2), m, x, terrain(x, z) + y + 0.035, z, Math.atan2(x2 - x, z2 - z), 1, 1, 1, 0, 0, { shadow: false }); } }
    mapShapes.push({ line, w, color });
  };
  K.plaza = (x, z, r, color = 0xf3e3c3, ring = 0xffffff, y = 0.06) => { const t = terrain(x, z); for (const [rr2, c, dy] of [[r, ring, 0], [r - 0.6, color, 0.012], [r * 0.55, mix(color, ring, 0.5), 0.024], [r * 0.5, color, 0.036]]) { const m = new THREE.Mesh(new THREE.CircleGeometry(rr2, 48).rotateX(-PI / 2), toon(c)); m.position.set(x, t + y + dy, z); m.receiveShadow = true; add(m); } mapShapes.push({ cx: x, cz: z, r, color }); };

  // ---------- zones & seats ----------
  let zn = 0;
  K.zone = (x, z, r, label, act, o = {}) => { const q = { kind: 'stall', id: `${def.id}_z${zn++}`, x: RX + x, z, r, label, act, active: true, ...o }; zones.push(q); return q; };
  // somewhere to sit / lie: the player's seat is given in local coordinates
  K.seat = (x, z, ry, o = {}) => {
    const y = o.y ?? groundLocal(x, z, o.near ?? 99); seats.push({ x, z });
    return K.zone(o.zx ?? x + Math.sin(ry) * 0.5, o.zz ?? z + Math.cos(ry) * 0.5, o.r || 1.3, o.label || (o.lie ? tx('Lie down', 'לשכב') : tx('Sit down', 'לשבת')), () => K.api.sit({ x: RX + x, z, y, rot: ry, seatY: o.seatY ?? 0.5, lie: o.lie, anim: o.anim }, o), { seat: true, ...(o.y !== undefined ? { y0: y - 1, y1: y + 2.4 } : {}) });
  };
  K.bench = (x, z, ry = 0, color) => { K.put(PROPS.bench({ color }), x, z, ry, { c: [1.9, 0.5] }); for (const s of [-0.45, 0.45]) K.seat(x + Math.cos(ry) * s, z - Math.sin(ry) * s, ry, { r: 1.25, zx: x + Math.cos(ry) * s + Math.sin(ry) * 0.7, zz: z - Math.sin(ry) * s + Math.cos(ry) * 0.7 }); };
  K.lounger = (x, z, ry = 0, color = 0xffd34e, parasol = 0xff5c7a) => { K.put(PROPS.lounger({ color }), x, z, ry); if (parasol) K.put(PROPS.umbrella({ color: parasol }), x + Math.cos(ry) * 1.15, z - Math.sin(ry) * 1.15, 0, { c: 0.1 }); K.seat(x, z, ry, { lie: true, r: 1.6, seatY: 0.4, y: groundLocal(x, z, 99) + 0.34, label: tx('Relax on the sun lounger', 'להשתזף על המיטה') }); };
  // ---------- signs ----------
  const txt = (v) => L(typeof v === 'function' ? v() : v);
  K.sign = (text, x, y, z, ry = 0, w = 6, o = {}) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w / (o.ratio || 4)), new THREE.MeshBasicMaterial({ transparent: true, map: textTexture(txt(text), { bg: '#ffffff', fg: '#3b2d6b', ...o }) }));
    m.position.set(x, y, z); m.rotation.y = ry; add(m); signs.push({ m, text, o, was: typeof text === 'function' ? txt(text) : '' });
    if (o.both !== false) { const b = new THREE.Mesh(m.geometry, m.material); b.rotation.y = PI; m.add(b); }   // readable from behind too
    return m;
  };
  K.lamp = (x, y, z, color = 0xffd9a0, i = 18, dist = 14) => { if (lights.length >= (Q.level === 'high' ? 5 : 2)) return null; const l = new Lamp(color, i, dist, 1.6); l.position.set(x, y, z); add(l); lights.push({ l, i }); return l; };

  // ---------- buildings ----------
  const facs = new Map();
  const facade = (style, color, w, h) => {
    const k = style + color; if (!facs.has(k)) { const { map, emissiveMap } = facadeTextures(style, color); const m = pbr({ color: 0xffffff, map, emissiveMap, emissive: 0xffffff, emissiveIntensity: 0 }); facs.set(k, m); nightMats.push(m); }
    return facs.get(k);
  };
  const wallBox = (w, h, d, bay = 14) => { const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv; const fw = [d, d, w, w, w, w]; for (let i = 0; i < 24; i++) { const f = i >> 2, top = f === 2 || f === 3; uv.setXY(i, top ? 0.01 : uv.getX(i) * Math.max(0.25, Math.round((fw[f] / bay) * 4) / 4), top ? 0.01 : uv.getY(i) * Math.max(0.25, Math.round((h / bay) * 4) / 4)); } return g; };
  // building({x,z,w,d,h,ry,style,color,roof,roofColor,place,awning,sign,front}) – the front faces +z before ry
  K.building = (o) => {
    const wild = o.wild ?? WILD_OF[o.place?.id], hat = HAT_OF[o.place?.id], Y1 = 5.6, h = wild ? Y1 + (WILD_H[o.place?.id] ?? Math.max((o.h ?? 8) - Y1, Math.min(o.w, o.d * 1.5) * 0.62)) : o.h ?? 8;
    const { x, z, w, d, ry = 0, style = 'modern', color = 0xfff1d6, roof = 'flat', roofColor = 0xff7a6b, place = null, awning = null, plain = false } = o;
    const g = new THREE.Group(), y0 = o.y ?? terrain(x, z), trim = o.trim ?? 0xffffff;
    if (wild) wildHouse(g, wild, { w, d, h: h - Y1, y1: Y1, color, accent: o.accent ?? roofColor });
    else if (style === 'solid' || style === 'stone') F.P(g, wallBox(w, h, d), pbr({ color, map: style === 'stone' ? noiseTexture(0xffffff, 0.16, 128, 2600, 'stone') : null }), 0, h / 2, 0);
    else F.P(g, wallBox(w, h, d), facade(style, color), 0, h / 2, 0);
    F.P(g, F.BX(w + 0.5, 0.5, d + 0.5), shade(color, 0.7), 0, 0.05, 0);
    if (!wild) roofOn(g, roof, w, d, h, roofColor, trim); if (hat) { const m = Math.min(w, d) * 0.72; WILD[hat](g, { w: m, d: m, h: m * 0.75, y: h + (roof === 'pagoda' ? 2.4 : 0.4), c: o.accent ?? roofColor, a: 0xffd34e }); }
    if (!plain) frontOf(g, w, d, h, o);
    if (!wild) o.extra?.(g, F);
    K.put(g, x, z, ry, { y: y0, c: [w, d], h: h + y0 }); if (o.y !== undefined) { const c = colliders.at(-1); c.y0 = y0 - 1; c.y1 = y0 + h - 0.1; }
    const q = ((Math.round(ry / (PI / 2)) % 4) + 4) % 4, face = FACES[q], size = q % 2 ? [d, w, h] : [w, d, h];
    mapShapes.push({ b: [x - size[0] / 2, z - size[1] / 2, size[0], size[1]], color: roof === 'flat' ? color : roofColor });
    const dx = Math.sin(ry), dz = Math.cos(ry);
    if (place) {
      const inn = place.type === 'resort' && def.world && !/villa/.test(place.id);   // the big hotels abroad work like the hotel in the city
      const p = place.fixed ? place : { ...place, ...(inn ? { type: 'hotel', inn: true } : {}), region: def.id, pos: [RX + x, z], size, face, color, hours: place.hours || [0, 24], district: 'plaza', icon: place.icon || '🏪', desc: place.desc || place.name };
      placeById[p.id] = p; if (!p.fixed) places.push(p); K.sign(o.signText || p.name, x + dx * (d / 2 + 0.42), y0 + (wild ? 4.6 : o.signY ?? Math.min(h - 0.9, 4.7)), z + dz * (d / 2 + 0.42), ry, o.signW ?? Math.min(w * 0.8, 11), { icon: p.icon, bg: o.signBg || '#ffffff', fg: o.signFg || '#3b2d6b', border: '#' + new THREE.Color(o.accent ?? roofColor).getHexString() });
      zones.push({ kind: 'door', id: p.id, x: RX + x + dx * (d / 2 + 1.8), z: z + dz * (d / 2 + 1.8), r: 2.4, place: p, ...(o.y !== undefined ? { y0: y0 - 1.5, y1: y0 + 3.5 } : {}) });
      const pad = new THREE.Mesh(new THREE.RingGeometry(1.1, 1.35, 32).rotateX(-PI / 2), basic(0x7c5cff, { transparent: true, opacity: 0.55 })); pad.position.set(x + dx * (d / 2 + 1.9), terrain(x + dx * (d / 2 + 1.9), z + dz * (d / 2 + 1.9)) + 0.12, z + dz * (d / 2 + 1.9)); add(pad);
      if (o.badge !== false && !p.fixed) badgeItems.push({ place: p, x: RX + x, y: y0 + h + (wild ? 4 : o.top ?? 3), z, scale: 9 });
      return p;
    }
    if (o.sign) K.sign(o.sign, x + dx * (d / 2 + 0.42), y0 + (o.signY ?? Math.min(h - 0.9, 4.7)), z + dz * (d / 2 + 0.42), ry, o.signW ?? Math.min(w * 0.8, 10), { icon: o.icon, bg: o.signBg || '#ffffff', fg: o.signFg || '#3b2d6b' });
    return g;
  };
  function roofOn(g, roof, w, d, h, c, trim) {
    const hip = (ww, dd, hh, y, col) => { const m = F.P(g, new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1).rotateY(PI / 4), col, 0, y + hh / 2, 0); m.scale.set(ww, hh, dd); return m; };
    if (roof === 'flat') { F.P(g, F.BX(w + 0.4, 0.5, d + 0.4), trim, 0, h + 0.1, 0); F.P(g, F.BX(w - 0.5, 0.2, d - 0.5), 0xd9d3e8, 0, h + 0.32, 0); if (w > 9) { F.P(g, F.RB(2, 1.1, 1.6, 0.1), 0xc5cad4, w * 0.22, h + 0.9, -d * 0.15); F.P(g, F.CY(0.4, 0.4, 0.2, 16), 0x8b93a5, w * 0.22, h + 1.5, -d * 0.15); } }
    else if (roof === 'hip') { F.P(g, F.BX(w + 1.2, 0.3, d + 1.2), trim, 0, h + 0.1, 0); hip(w + 1.5, d + 1.5, Math.min(w, d) * 0.42, h + 0.2, c); }
    else if (roof === 'thatch') { hip(w + 2.4, d + 2.4, Math.min(w, d) * 0.55, h - 0.1, 0xc89b52); hip(w + 1.2, d + 1.2, Math.min(w, d) * 0.5, h + 0.45, 0xe0b767); F.P(g, F.SP(0.35), 0xb68640, 0, h + Math.min(w, d) * 0.55 + 0.3, 0); }
    else if (roof === 'gable') { const s = new THREE.Shape(); const rh = w * 0.34; s.moveTo(-w / 2 - 0.7, 0); s.lineTo(0, rh); s.lineTo(w / 2 + 0.7, 0); s.closePath(); F.P(g, new THREE.ExtrudeGeometry(s, { depth: d + 1, bevelEnabled: false }).translate(0, 0, -d / 2 - 0.5), c, 0, h, 0); F.P(g, F.BX(w + 1.6, 0.18, d + 1.2), trim, 0, h, 0); }
    else if (roof === 'dome') { F.P(g, F.BX(w + 0.6, 0.6, d + 0.6), trim, 0, h + 0.2, 0); const r = Math.min(w, d) * 0.36; F.P(g, F.CY(r, r, 1.4, 32), trim, 0, h + 1.1, 0); const pts = []; for (let i = 0; i <= 14; i++) { const a = i / 14; pts.push(new THREE.Vector2(Math.max(0.001, r * (Math.cos(a * PI / 2) ** 0.8) * (1 + Math.sin(a * PI) * 0.12)), a * r * 1.35)); } F.P(g, new THREE.LatheGeometry(pts, 32), c, 0, h + 1.8, 0); F.P(g, F.CY(0.08, 0.14, 1.6, 10), 0xffc93c, 0, h + 1.8 + r * 1.35 + 0.6, 0); F.P(g, F.SP(0.28), 0xffc93c, 0, h + 1.8 + r * 1.35 + 0.5, 0); }
    else if (roof === 'pagoda') {
      let ww = w, dd = d, y = h; const n = Math.max(1, Math.min(3, Math.round(h / 6)));
      for (let i = 0; i <= n; i++) { const e = curved(ww + 2.6, dd + 2.6, 1.7); const m = F.P(g, e, c, 0, y, 0); m.material = toon(c, { side: THREE.DoubleSide }); F.P(g, F.BX(ww + 0.4, 0.25, dd + 0.4), 0xffc93c, 0, y - 0.05, 0); if (i === n) { hip(ww * 0.75, dd * 0.75, 1.5, y + 1.55, c); F.P(g, F.CY(0.08, 0.16, 1.8, 10), 0xffc93c, 0, y + 3.6, 0); F.P(g, F.SP(0.3), 0xffc93c, 0, y + 3.3, 0); } else { ww *= 0.72; dd *= 0.72; F.P(g, F.BX(ww, 2.6, dd), 0xfff3e0, 0, y + 2.2, 0); for (const s of [-1, 1]) for (let k = 0; k < 4; k++) F.P(g, F.BX(0.7, 1.1, 0.1), 0x9c2f2f, (k - 1.5) * ww * 0.22, y + 2.5, s * dd / 2); y += 3.3; } }
    }
  }
  // a square roof with lifted corners
  const curved = (w, d, h) => { const n = 10, pos = [], idx = []; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const u = (i / n) * 2 - 1, v = (j / n) * 2 - 1, m = Math.max(Math.abs(u), Math.abs(v)); pos.push((u * w) / 2, h * (1 - m) ** 0.75 * 1.1 + 0.9 * (Math.abs(u * v) ** 3) * m, (v * d) / 2); if (i < n && j < n) { const a = j * (n + 1) + i; idx.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; };
  function frontOf(g, w, d, h, o) {
    const z = d / 2, acc = o.accent ?? o.roofColor ?? 0xff7a6b, glassM = toon(0x9fdcff, { emissive: 0x3a86c8, emissiveIntensity: 0.25 }), top = Math.min(3.4, h - 0.5);
    if (o.shop !== false) F.P(g, F.BX(w - 0.3, top + 0.2, 0.18), shade(o.color ?? 0xfff1d6, 1.02), 0, (top + 0.2) / 2, z + 0.08);
    F.P(g, F.RB(3.5, 3.1, 0.3, 0.12), acc, 0, 1.5, z + 0.16); F.P(g, F.BX(2.9, 2.75, 0.12), glassM, 0, 1.38, z + 0.3); F.P(g, F.BX(0.08, 2.75, 0.16), 0xffffff, 0, 1.38, z + 0.32); for (const s of [-1, 1]) F.P(g, F.CY(0.04, 0.04, 0.8, 8), 0xffd34e, s * 0.22, 1.3, z + 0.42);
    F.P(g, F.BX(4.4, 0.14, 1.6), 0xe8e0ee, 0, 0.05, z + 0.9);
    const side = (w - 4.2) / 2;
    if (side > 1.4) for (const s of [-1, 1]) { const ww = side - 0.7, xx = s * (2.1 + side / 2); F.P(g, F.RB(ww + 0.3, 2.0, 0.2, 0.08), 0xffffff, xx, 1.75, z + 0.12); F.P(g, F.BX(ww, 1.7, 0.1), glassM, xx, 1.75, z + 0.22); F.P(g, F.BX(0.07, 1.7, 0.14), 0xffffff, xx, 1.75, z + 0.24); F.P(g, F.RB(ww + 0.4, 0.4, 0.5, 0.08), 0x8a5a35, xx, 0.42, z + 0.4); for (let i = 0; i < Math.floor(ww / 0.5); i++) F.P(g, F.SP(0.2, 8), [0xff7aa2, 0xffd34e, 0xffffff, 0xb69cff][i % 4], xx - ww / 2 + 0.3 + i * 0.5, 0.7, z + 0.4); }
    const aw = o.awning; if (aw) { const a = Array.isArray(aw) ? aw : [aw, 0xffffff], m = pbr({ map: stripedTexture(a[0], a[1], 8), side: THREE.DoubleSide }); const aG = new THREE.PlaneGeometry(w * 0.94, 1.9); aG.attributes.uv.array.forEach((v, i, r) => { if (!(i % 2)) r[i] = v * Math.max(1, Math.round(w / 6)); }); F.P(g, aG, m, 0, 3.35, z + 0.95, 0, -PI / 2 + 0.42); F.P(g, F.BX(w * 0.94, 0.28, 0.06), a[0], 0, 2.86, z + 1.82); }
  }
  // a tall tower made of stepped blocks
  K.tower = ({ x, z, w, d, h, color = 0x9ec5ff, style = 'glass', steps = 2, crown = 'spire', crownColor = 0xffffff, glow = 0xff5fc8, form = null, ry = 0 }) => {
    const g = new THREE.Group(), y0 = terrain(x, z);
    if (form) { F.P(g, F.RB(w, 0.8, d, 0.3), crownColor, 0, 0.3, 0); WILD[form](g, { w, d, h, y: 0.6, c: color, a: glow }); if (TWO_FACED.includes(form)) { const q = new THREE.Group(); WILD[form](q, { w, d, h, y: 0.6, c: color, a: glow }); q.rotation.y = PI; g.add(q); } K.put(g, x, z, ry, { y: y0, c: [w, d], h: h + y0 }); mapShapes.push({ b: [x - w / 2, z - d / 2, w, d], color }); return; }
     let ww = w, dd = d, y = 0;
    for (let i = 0; i < steps; i++) { const hh = h * (steps === 1 ? 1 : i ? 0.45 / (steps - 1) : 0.55); F.P(g, wallBox(ww, hh, dd), facade(style, color), 0, y + hh / 2, 0); F.P(g, F.BX(ww + 0.5, 0.5, dd + 0.5), crownColor, 0, y + hh, 0); if (glow) F.P(g, F.BX(ww + 0.6, 0.16, dd + 0.6), basic(glow), 0, y + hh - 0.5, 0); y += hh; ww *= 0.76; dd *= 0.76; }
    ww /= 0.76; dd /= 0.76;
    if (crown === 'spire') { F.P(g, new THREE.ConeGeometry(ww * 0.42, h * 0.12, 4).rotateY(PI / 4), crownColor, 0, y + h * 0.06, 0); F.P(g, F.CY(0.1, 0.25, h * 0.2, 8), 0xdfe6f5, 0, y + h * 0.2, 0); F.P(g, F.SP(0.4), basic(0xff4d6d), 0, y + h * 0.3, 0); }
    else if (crown === 'garden') for (let i = 0; i < 6; i++) { F.P(g, F.SP(1.1, 10), [0x5cbf60, 0x3f9f52][i % 2], (rnd() - 0.5) * ww * 0.7, y + 0.9, (rnd() - 0.5) * dd * 0.7); }
    else if (crown === 'ball') { F.P(g, F.CY(ww * 0.2, ww * 0.3, 2, 20), crownColor, 0, y + 1, 0); F.P(g, F.SP(ww * 0.34, 24), glow ? basic(glow) : crownColor, 0, y + 2 + ww * 0.28, 0); }
    else if (crown === 'heli') { F.P(g, F.CY(ww * 0.42, ww * 0.42, 0.3, 32), 0x5b6072, 0, y + 0.4, 0); F.P(g, new THREE.TorusGeometry(ww * 0.34, 0.16, 6, 32).rotateX(PI / 2), 0xffd34e, 0, y + 0.6, 0); }
    K.put(g, x, z, 0, { y: y0, c: [w, d], h: h + y0 }); mapShapes.push({ b: [x - w / 2, z - d / 2, w, d], color });
  };

  // a room that is entered from something other than a building (a cave mouth, a hatch…)
  K.cave = (p) => { placeById[p.id] = p; places.push(p); return p; };

  // a floating name badge over something that is not a building
  const badgeItems = [];
  K.badge = (name, icon, color, x, y, z, scale = 8) => badgeItems.push({ place: { name, badge: [icon, color] }, x: RX + x, y, z, scale });

  // ---------- people ----------
  // a named character you can talk to
  K.npc = ({ x, z, ry = 0, name, lines = [], look, act, label, y, anim, seatY, r = 2.4, walks = false }) => {
    const c = buildCharacter(look || randomLook()); const gy = y ?? groundLocal(x, z, 99); c.root.position.set(RX + x, gy, z); c.root.rotation.y = ry; scene.add(c.root);
    const n = { c, x, z, ry, home: ry, anim, seatY, fixed: true, talk: 0 }; people.push(n); let k = 0; if (!anim && !walks) K.circ(x, z, 0.35, gy - 1, gy + 2); if (r < 0.2) return n;   // staff behind a counter: the counter has its own zone
    n.zone = K.zone(x + Math.sin(ry) * 0.6, z + Math.cos(ry) * 0.6, r, label || tx(`Talk to ${name.en}`, `לדבר עם ${name.he}`), () => { n.talk = 6; c.wave = 1; if (act) return act(n); K.api.say(name, lines[k++ % Math.max(1, lines.length)]); }, { y0: gy - 1.5, y1: gy + 2.4 });
    return n;
  };
  // walkers who stroll between random free spots around a centre
  K.crowd = (n, { x = 0, z = 0, r = 40, look, y = 0, ok = () => true, speed = 0.42 } = {}) => {
    n = Math.round(n * ({ high: 1, medium: 0.75, low: 0.5 })[Q.level] || n);
    const spot = () => { for (let i = 0; i < 30; i++) { const a = rnd() * TAU, q = Math.sqrt(rnd()) * r, px = x + Math.cos(a) * q, pz = z + Math.sin(a) * q; if (Math.abs(px) < half - 6 && Math.abs(pz) < half - 6 && K.free(px, pz, 0.7, y || undefined) && ok(px, pz) && waterLocal(px, pz, 0, y) == null) return [px, pz]; } return null; };
    for (let i = 0; i < n; i++) { const s = spot(); if (!s) continue; const c = buildCharacter(look ? look(i) : randomLook()); scene.add(c.root); people.push({ c, x: s[0], z: s[1], y, ry: rnd() * TAU, to: null, wait: rnd() * 5, spot, speed: speed * rr(0.8, 1.2) }); }
  };
  K.walk = (n, pts, { speed = 2.2, done } = {}) => { n.path = { pts: pts.map((q) => [...q]), speed, done }; };
  // performers and animals: any object with its own update
  const lineFree = (a, b, c, d, y) => { const n = Math.ceil(Math.hypot(c - a, d - b) / 0.8); for (let i = 1; i <= n; i++) if (hit(a + ((c - a) * i) / n, b + ((d - b) * i) / n, 0.5, y)) return false; return true; };
  let capT = 0, capR = 1e9;
  function updatePeople(dt, p) {
    // only the nearest people are drawn, and only the closest ones cast a shadow
    if ((capT -= dt) < 0) { capT = 0.4; const cap = K.maxPeople || { high: 30, medium: 22, low: 13 }[Q.level] || 22; const d = people.map((n) => Math.hypot(p.x - RX - n.x, p.z - n.z)).sort((a, b) => a - b); capR = d.length > cap ? d[cap] : 1e9; }
    const range = Math.min(charRange(), capR);
    for (const n of people) {
      const dx = p.x - (RX + n.x), dz = p.z - n.z, dist = Math.hypot(dx, dz), vis = dist < range && !K.hidePeople; if (n.c.root.visible !== vis) n.c.root.visible = vis; if (vis) n.c.setShadow?.(dist < 15);
      if (n.talk > 0) n.talk -= dt;
      if (n.path) {   // on the way somewhere: K.walk(person, points)
        const q = n.path.pts[0], ex = q[0] - n.x, ez = q[1] - n.z, l = Math.hypot(ex, ez), v = n.path.speed * dt; const w = Math.atan2(ex, ez);
        if (l <= v) { n.x = q[0]; n.z = q[1]; n.path.pts.shift(); if (!n.path.pts.length) { const d = n.path.done; n.path = null; n.c.root.position.set(RX + n.x, n.c.root.position.y, n.z); d?.(n); continue; } } else { n.x += (ex / l) * v; n.z += (ez / l) * v; n.ry += Math.atan2(Math.sin(w - n.ry), Math.cos(w - n.ry)) * Math.min(1, dt * 9); }
        n.c.root.position.set(RX + n.x, n.c.root.position.y, n.z); n.c.root.rotation.y = n.ry; if (vis) n.c.animate(dt, Math.min(0.6, n.path.speed / 5), 'ground'); continue;
      }
      if (n.fixed) { if (vis) { if (!n.anim && dist < 6) { const w = Math.atan2(dx, dz); n.ry += Math.atan2(Math.sin(w - n.ry), Math.cos(w - n.ry)) * Math.min(1, dt * 4); } else if (!n.anim) n.ry += Math.atan2(Math.sin(n.home - n.ry), Math.cos(n.home - n.ry)) * Math.min(1, dt * 3); n.c.root.rotation.y = n.ry; n.c.animate(dt, 0, n.anim || 'ground', { seatY: n.seatY }); } continue; }
      let walk = 0;
      if (n.to) {
        const ex = n.to[0] - n.x, ez = n.to[1] - n.z, l = Math.hypot(ex, ez);
        if (l < 0.3) { n.to = null; n.wait = rr(1.5, 7); }
        else if (dist > 1.1) { const v = n.speed * 4.4 * dt; n.x += (ex / l) * v; n.z += (ez / l) * v; const w = Math.atan2(ex, ez); n.ry += Math.atan2(Math.sin(w - n.ry), Math.cos(w - n.ry)) * Math.min(1, dt * 6); walk = n.speed; }
      } else if ((n.wait -= dt) < 0) { const q = n.spot(); n.wait = 1; if (q && lineFree(n.x, n.z, q[0], q[1], n.y || undefined)) n.to = q; }
      if (vis) { n.c.root.position.set(RX + n.x, groundLocal(n.x, n.z, n.y + 0.5), n.z); n.c.root.rotation.y = n.ry; n.c.animate(dt, walk, 'ground'); }
    }
  }

  // ---------- finishing ----------
  K.finish = () => {
    for (const { kind, opts, pts, shadow } of many.values()) {
      const proto = PROPS[kind](opts || {}); proto.updateMatrixWorld(true); const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = V(0, 0, 0), s = V(1, 1, 1), out = new THREE.Matrix4();
      // instances are grouped in map chunks so that far groups are skipped
      const cells = new Map(); for (const a of pts) { const k = `${Math.floor(a[0] / 80)},${Math.floor(a[2] / 80)}`; if (!cells.has(k)) cells.set(k, []); cells.get(k).push(a); }
      const parts = []; proto.traverse((o) => { if (o.isMesh) parts.push(o); });
      const byMat = new Map(); for (const o of parts) { if (!byMat.has(o.material)) byMat.set(o.material, []); byMat.get(o.material).push(o); }
      for (const [mat, list] of byMat) {
        const bb = createBatch(1e6); for (const o of list) bb.addMatrix(o.geometry, mat, o.matrixWorld, { shadow }); const tmp = new THREE.Group(); bb.build(tmp); const geo = tmp.children[0]?.geometry; if (!geo) continue;
        for (const cell of cells.values()) { const im = new THREE.InstancedMesh(geo, mat, cell.length); cell.forEach(([x, y, z, sc, ry], i) => { m.compose(p.set(x, y, z), q.setFromEuler(e.set(0, ry, 0)), s.setScalar(sc)); out.copy(m); im.setMatrixAt(i, out); }); im.castShadow = shadow; im.receiveShadow = true; im.computeBoundingSphere(); add(im); }
      }
    }
    B.build(root);
    if (badgeItems.length) K.badges = createBadges(scene, badgeItems);
  };
  let t = 0, lastN = -1;
  K.update = (dt, pos) => { t += dt; for (const f of ticks) f(dt, t, pos); updatePeople(dt, pos); K.badges?.update(t, pos); };
  K.time = () => t;
  K.setNight = (f) => { if (Math.abs(f - lastN) < 0.01) return; lastN = f; for (const m of nightMats) m.emissiveIntensity = f * 1.05; for (const { l, i } of lights) l.intensity = i * (def.dark ? 1 : 0.25 + f); K.onNight?.(f); };
  K.refreshSigns = (changed) => { if (!changed) K.badges?.refresh(); for (const s of signs) { if (changed && (typeof s.text !== 'function' || s.was === txt(s.text))) continue; s.m.material.map?.dispose(); s.m.material.map = textTexture(s.was = txt(s.text), { bg: '#ffffff', fg: '#3b2d6b', ...s.o }); s.m.material.needsUpdate = true; } };
  K.dispose = () => {
    K.onDispose?.(); for (const n of people) { scene.remove(n.c.root); disposeTree(n.c.root); } for (const p of places) if (placeById[p.id] === p) delete placeById[p.id];
    if (K.badges) { scene.remove(K.badges.root); disposeTree(K.badges.root); }
    scene.remove(root); disposeTree(root, F.isCachedGeo); for (const { l } of lights) l.dispose();
  };
  // ---------- the interface the game uses (world coordinates) ----------
  K.blockers = blockers;
  K.out = {
    seats: K.sitSpots,
    colliders, zones, bounds: { minX: RX - half + 3, maxX: RX + half - 3, minZ: -half + 3, maxZ: half - 3, ...(def.bounds ? { minX: RX + def.bounds[0], maxX: RX + def.bounds[1], minZ: def.bounds[2], maxZ: def.bounds[3] } : {}) },
    ground: (x, z, y) => groundLocal(x - RX, z, y), water: (x, z, tt, y) => waterLocal(x - RX, z, tt, y), waterKind: (x, z) => { const l = x - RX; for (const w of waters) if (w.r ? Math.hypot(l - w.x, z - w.z) < w.r : Math.abs(l - w.x) < w.w / 2 && Math.abs(z - w.z) < w.d / 2) return w.kind; return 'sea'; },
    hot: (x, z, y) => { const l = x - RX; for (const w of waters) if (w.hot && (w.r ? Math.hypot(l - w.x, z - w.z) < w.r : Math.abs(l - w.x) < w.w / 2 && Math.abs(z - w.z) < w.d / 2) && groundLocal(l, z, y) < w.level) return true; return false; },
    blocksCamera: (x, y, z) => { for (const c of colliders) if (c.h && y < c.h && x > c.minX - 0.4 && x < c.maxX + 0.4 && z > c.minZ - 0.4 && z < c.maxZ + 0.4) return true; for (const f of blockers) if (f(x - RX, y, z)) return true; return false; },
  };
  K.colorAt = (x, z) => (colorAt ? colorAt(x, z, terrain(x, z)) : 0x7ccf6e);
  K.wet = (x, z) => { for (const w of waters) if (w.r ? Math.hypot(x - w.x, z - w.z) < w.r : Math.abs(x - w.x) < w.w / 2 && Math.abs(z - w.z) < w.d / 2) if (terrain(x, z) < w.level) return w.hot ? 0xff7a1a : 0x4fc9ea; return null; };
  return K;
}
