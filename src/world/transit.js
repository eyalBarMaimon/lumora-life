// Public transport + road traffic. Buses drive real loops on the road network (right-hand lanes), stop at every
// stop of their line on a schedule, open/close their doors, show line + destination, and carry passengers
// (the player and AI residents). Cars drive block loops. All vehicles brake for vehicles and people ahead.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ROAD_LINES, BUS_STOPS, BUS_LINES } from './data.js';
import { findPath } from '../game/nav.js';
import { toon, flatGeo, joinGeos, gpuOnly, pack } from './mats.js';
import { L } from '../core/i18n.js';
import { drawIcon } from '../ui/icons.js';
import { buildCharacter, randomLook } from './character.js';
import { taxiModel } from './taximodel.js';

const LANE = 3;
export const BUS_SPEED = 11, DWELL = 9;
export const stopById = Object.fromEntries(BUS_STOPS.map((s) => [s.id, s]));
export const lineById = Object.fromEntries(BUS_LINES.map((l) => [l.id, l]));
export const linesAt = (stopId) => BUS_LINES.filter((l) => l.stops.includes(stopId));

// ---------- route geometry ----------
function roadPoint(p) {
  let best = null, bd = Infinity;
  for (const v of ROAD_LINES) {
    const z = Math.max(-200, Math.min(200, p.z)); let d = Math.hypot(p.x - v, p.z - z);
    if (d < bd) { bd = d; best = { x: v, z }; }
    const x = Math.max(-200, Math.min(200, p.x)); d = Math.hypot(p.x - x, p.z - v);
    if (d < bd) { bd = d; best = { x, z: v }; }
  }
  return best;
}
const onRoad = (p) => ROAD_LINES.some((v) => Math.abs(p.x - v) < 0.5 || Math.abs(p.z - v) < 0.5);
function gridPath(a, b) {
  const pts = findPath(a, b);
  const out = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const p = out[out.length - 1], c = pts[i];
    if (Math.abs(p.x - c.x) > 0.5 && Math.abs(p.z - c.z) > 0.5) { // make every leg axis-aligned on a road
      const k1 = { x: p.x, z: c.z }, k2 = { x: c.x, z: p.z };
      out.push(onRoad(k1) && ROAD_LINES.some((v) => Math.abs(p.x - v) < 0.5) ? k1 : k2);
    }
    out.push(c);
  }
  return out;
}
// closed centerline loop -> offset right-hand lane with rounded corners
function laneLoop(center) {
  const pts = [];
  for (const p of center) if (!pts.length || Math.hypot(p.x - pts.at(-1).x, p.z - pts.at(-1).z) > 0.3) pts.push(p);
  if (Math.hypot(pts[0].x - pts.at(-1).x, pts[0].z - pts.at(-1).z) < 0.3) pts.pop();
  // drop collinear points
  const n0 = pts.length, simple = [];
  for (let i = 0; i < n0; i++) {
    const a = pts[(i - 1 + n0) % n0], p = pts[i], c = pts[(i + 1) % n0];
    const d1x = Math.sign(Math.round(p.x - a.x)), d1z = Math.sign(Math.round(p.z - a.z)), d2x = Math.sign(Math.round(c.x - p.x)), d2z = Math.sign(Math.round(c.z - p.z));
    if (d1x === d2x && d1z === d2z) continue;
    simple.push(p);
  }
  const n = simple.length, off = [];
  for (let i = 0; i < n; i++) {
    const a = simple[(i - 1 + n) % n], p = simple[i], c = simple[(i + 1) % n];
    const l1 = Math.hypot(p.x - a.x, p.z - a.z), l2 = Math.hypot(c.x - p.x, c.z - p.z);
    const d1 = { x: (p.x - a.x) / l1, z: (p.z - a.z) / l1 }, d2 = { x: (c.x - p.x) / l2, z: (c.z - p.z) / l2 };
    const r1 = { x: -d1.z, z: d1.x }, r2 = { x: -d2.z, z: d2.x };
    const dot = d1.x * d2.x + d1.z * d2.z;
    if (dot < -0.9) { // U-turn: swing around past the point
      off.push({ x: p.x + r1.x * LANE + d1.x * 3, z: p.z + r1.z * LANE + d1.z * 3 });
      off.push({ x: p.x + d1.x * 6, z: p.z + d1.z * 6 });
      off.push({ x: p.x + r2.x * LANE + d1.x * 3, z: p.z + r2.z * LANE + d1.z * 3 });
    } else off.push({ x: p.x + (r1.x + r2.x) * LANE, z: p.z + (r1.z + r2.z) * LANE });
  }
  // round corners with quadratic curves
  const out = [], m = off.length;
  for (let i = 0; i < m; i++) {
    const a = off[(i - 1 + m) % m], p = off[i], c = off[(i + 1) % m];
    const la = Math.hypot(a.x - p.x, a.z - p.z), lc = Math.hypot(c.x - p.x, c.z - p.z);
    const r = Math.min(6.5, la / 2.1, lc / 2.1);
    const p1 = { x: p.x + ((a.x - p.x) / la) * r, z: p.z + ((a.z - p.z) / la) * r }, p2 = { x: p.x + ((c.x - p.x) / lc) * r, z: p.z + ((c.z - p.z) / lc) * r };
    for (let k = 0; k <= 6; k++) { const t = k / 6, u = 1 - t; out.push({ x: u * u * p1.x + 2 * u * t * p.x + t * t * p2.x, z: u * u * p1.z + 2 * u * t * p.z + t * t * p2.z, turn: k > 0 && k < 6 }); }
  }
  const cum = [0];
  for (let i = 1; i <= out.length; i++) { const a = out[i - 1], b = out[i % out.length]; cum.push(cum[i - 1] + Math.hypot(b.x - a.x, b.z - a.z)); }
  return { pts: out, cum, len: cum[out.length] };
}
function sample(route, s, outP, outD) {
  const { pts, cum, len } = route;
  s = ((s % len) + len) % len;
  let lo = 0, hi = pts.length; // binary search segment
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (cum[mid] <= s) lo = mid; else hi = mid; }
  const a = pts[lo], b = pts[(lo + 1) % pts.length]; const segL = cum[lo + 1] - cum[lo] || 1; const t = (s - cum[lo]) / segL;
  outP.x = a.x + (b.x - a.x) * t; outP.z = a.z + (b.z - a.z) * t;
  if (outD) { outD.x = (b.x - a.x) / segL; outD.z = (b.z - a.z) / segL; }
  return lo;
}
function closestS(route, p, from = 0) {
  let best = 0, bd = Infinity; const P = { x: 0, z: 0 };
  for (let s = 0; s < route.len; s += 1) { sample(route, from + s, P); const d = Math.hypot(P.x - p.x, P.z - p.z); if (d < bd - 0.01) { bd = d; best = (from + s) % route.len; } if (bd < 4.5 && d > bd + 20) break; }
  return best;
}
// ---------- one-way trips (taxis) ----------
// from one point to another along the roads, in the right-hand lane. null when both are at the same spot
export function drivePath(a, b) {
  const A = roadPoint(a), Z = roadPoint(b); if (Math.hypot(A.x - Z.x, A.z - Z.z) < 3) return null; const pts = [];
  for (const p of gridPath(A, Z)) { const l = pts.at(-1); if (l && Math.hypot(p.x - l.x, p.z - l.z) < 0.6) continue; const k = pts.at(-2); if (k && Math.sign(Math.round(l.x - k.x)) === Math.sign(Math.round(p.x - l.x)) && Math.sign(Math.round(l.z - k.z)) === Math.sign(Math.round(p.z - l.z))) pts.pop(); pts.push(p); }
  if (pts.length < 2) return null; const n = pts.length, off = pts.map((p, i) => { const f = (u, w) => { const l = Math.hypot(w.x - u.x, w.z - u.z) || 1; return { x: -(w.z - u.z) / l, z: (w.x - u.x) / l }; }, r1 = i ? f(pts[i - 1], p) : null, r2 = i < n - 1 ? f(p, pts[i + 1]) : null; if (!r1 || !r2) { const r = r1 || r2; return { x: p.x + r.x * LANE, z: p.z + r.z * LANE }; } return r1.x * r2.x + r1.z * r2.z < -0.9 ? { x: p.x + r1.x * LANE, z: p.z + r1.z * LANE } : { x: p.x + (r1.x + r2.x) * LANE, z: p.z + (r1.z + r2.z) * LANE }; });
  const out = [off[0]], turns = []; for (let i = 1; i < n - 1; i++) { const u = off[i - 1], p = off[i], w = off[i + 1], la = Math.hypot(u.x - p.x, u.z - p.z) || 1, lc = Math.hypot(w.x - p.x, w.z - p.z) || 1, r = Math.min(6.5, la / 2.1, lc / 2.1), p1 = { x: p.x + ((u.x - p.x) / la) * r, z: p.z + ((u.z - p.z) / la) * r }, p2 = { x: p.x + ((w.x - p.x) / lc) * r, z: p.z + ((w.z - p.z) / lc) * r }; for (let k = 0; k <= 8; k++) { const t = k / 8, q = 1 - t; out.push({ x: q * q * p1.x + 2 * q * t * p.x + t * t * p2.x, z: q * q * p1.z + 2 * q * t * p.z + t * t * p2.z }); if (k === 4) turns.push(out.length - 1); } } out.push(off[n - 1]);
  const cum = [0]; for (let i = 1; i < out.length; i++) cum.push(cum[i - 1] + Math.hypot(out[i].x - out[i - 1].x, out[i].z - out[i - 1].z)); const at = turns.map((i) => cum[i]);
  return { pts: out, cum, len: cum.at(-1), turnIn: (s) => { for (const t of at) if (t > s - 3) return Math.max(0, t - s); return 999; } };
}
const _a = { x: 0, z: 0 }, _b = { x: 0, z: 0 };
function openAt({ pts, cum, len }, s, o) { s = Math.max(0, Math.min(len, s)); let i = 0; while (i < cum.length - 2 && cum[i + 1] <= s) i++; const k = (s - cum[i]) / (cum[i + 1] - cum[i] || 1); o.x = pts[i].x + (pts[i + 1].x - pts[i].x) * k; o.z = pts[i].z + (pts[i + 1].z - pts[i].z) * k; }
export function driveAt(route, s, pos, dir) { openAt(route, s, pos); openAt(route, s + 1.6, _a); openAt(route, s - 1.6, _b); const dx = _a.x - _b.x, dz = _a.z - _b.z, l = Math.hypot(dx, dz) || 1; dir.x = dx / l; dir.z = dz / l; }
const ahead = (route, from, to) => ((to - from) % route.len + route.len) % route.len;

// ---------- meshes ----------
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();
function colored(parts) {
  const list = parts.map(([g, color, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0]) => {
    const gg = flatGeo(g).clone();
    gg.applyMatrix4(_m.compose(_v.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz)));
    _c.set(color); const n = gg.attributes.position.count, arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { arr[i * 3] = _c.r; arr[i * 3 + 1] = _c.g; arr[i * 3 + 2] = _c.b; }
    gg.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    return gg;
  });
  const out = joinGeos(list); out.computeBoundingSphere(); out.computeBoundingBox(); return gpuOnly(pack(out, false));
}
const busGeo = new Map();   // the buses of a line share one shape
const G = { box: new THREE.BoxGeometry(1, 1, 1), wheel: new THREE.CylinderGeometry(1, 1, 1, 16).rotateZ(Math.PI / 2), rb: new RoundedBoxGeometry(1, 1, 1, 3, 0.18), hub: new THREE.CylinderGeometry(1, 1, 1, 8).rotateZ(Math.PI / 2), cyl: new THREE.CylinderGeometry(1, 1, 1, 10) };
let bodyMat, lightMat;
function mats() {
  bodyMat ||= toon(0xffffff, { vertexColors: true, roughness: 0.35, metalness: 0.2 });
  lightMat ||= new THREE.MeshBasicMaterial({ vertexColors: true });
}
function wheels(list, xs, zs, r) { for (const x of xs) for (const z of zs) { list.push([G.wheel, 0x1c1c22, x, r, z, 0.32, r, r]); list.push([G.hub, 0xc9ccd6, x + Math.sign(x) * 0.05, r, z, 0.3, r * 0.5, r * 0.5]); } }
// The side of a car, drawn once and pulled to its width: rounded corners, a cabin that narrows to the roof and real wheel arches.
// pts: [z, y, corner radius]; arches: [z, r] cut out of the bottom; from/top: above this height the shape narrows by `narrow`
function carShape(pts, w, { arches = [], from = 9, top = 10, narrow = 0, bevel = 0.09 } = {}) {
  const sh = new THREE.Shape(), n = pts.length, V = (i) => new THREE.Vector2(pts[(i + n) % n][0], pts[(i + n) % n][1]);
  for (let i = 0; i < n; i++) { const c = V(i), u = V(i - 1).sub(c), v = V(i + 1).sub(c), r = Math.min(pts[i][2] ?? 0.08, u.length() / 2.05, v.length() / 2.05), p1 = u.setLength(r).add(c), p2 = v.setLength(r).add(c); if (i) sh.lineTo(p1.x, p1.y); else sh.moveTo(p1.x, p1.y); sh.quadraticCurveTo(c.x, c.y, p2.x, p2.y);
    if (i === 0) for (const [z, R] of arches) { sh.lineTo(z - R, c.y); sh.absarc(z, c.y + 0.04, R, Math.PI, 0, true); sh.lineTo(z + R, c.y); } }
  sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, { depth: w - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * 0.7, bevelOffset: -bevel * 0.7, bevelSegments: 3, curveSegments: 7 }).translate(0, 0, -w / 2 + bevel).rotateY(-Math.PI / 2);
  const q = g.attributes.position; for (let i = 0; i < q.count; i++) { const k = Math.max(0, Math.min(1, (q.getY(i) - from) / (top - from))); q.setX(i, q.getX(i) * (1 - narrow * k)); }
  g.deleteAttribute('uv'); return toCreasedNormals(g, 0.6);
}
const carGeo = new Map();   // cars of the same kind and colour share one shape
// kind: car (a family car), van (a delivery van), mini (a small round city car), suv
export function makeCar(color, kind) {
  mats();
  const K = { car: { W: 1.9, L: 4.5, wb: 1.36, r: 0.36 }, van: { W: 2.1, L: 4.9, wb: 1.5, r: 0.38 }, mini: { W: 1.8, L: 3.7, wb: 1.14, r: 0.36 }, suv: { W: 2.0, L: 4.6, wb: 1.38, r: 0.42 } }[kind], { W, L: Ln, wb, r } = K, h = Ln / 2, key = kind + color;
  if (!carGeo.has(key)) {
    const up = kind === 'suv' ? 0.1 : 0, y0 = 0.27 + up, belt = (kind === 'van' ? 1.1 : kind === 'mini' ? 0.98 : 0.93) + up, arches = [[-wb, r + 0.09], [wb, r + 0.09]], glass = 0x48688c, dark = 0x25262e, chrome = 0xd5dae4, lite = new THREE.Color(color).lerp(new THREE.Color(0xffffff), 0.04).getHex();
    // lower body, from the back at the bottom to the front and over the bonnet
    const nose = kind === 'van' ? belt + 0.02 : belt - 0.13, low = carShape([[-h + 0.05, y0, 0.12], [h - 0.05, y0, 0.12], [h, y0 + 0.3, 0.16], [h - 0.08, nose, 0.2], [h - (kind === 'van' ? 0.75 : 1.3), belt, 0.3], [-h + 0.12, belt + 0.02, 0.18], [-h, y0 + 0.32, 0.16]], W, { arches, from: y0 + 0.35, top: belt, narrow: 0.05, bevel: 0.12 });
    // cabin: dark glass all around, a painted roof and painted pillars
    const roof = belt + { car: 0.56, van: 1.02, mini: 0.6, suv: 0.62 }[kind], C = { car: [-1.72, -1.02, 0.42, 1.05], van: [-2.32, -2.24, 1.1, 1.72], mini: [-1.68, -1.42, 0.35, 0.92], suv: [-2.12, -1.86, 0.5, 1.1] }[kind];
    const cab = (d, y1, y2, z) => carShape([[C[0] + d, y1, 0.02], [C[3] - d, y1, 0.02], [z ? z[1] : C[2] - d, y2, 0.16], [z ? z[0] : C[1] + d, y2, 0.16]], W - 0.14 - d * 0.6, { from: belt, top: roof, narrow: 0.13, bevel: 0.05 });
    const at = (y, i, j) => C[i] + (C[j] - C[i]) * ((y - belt) / (roof - belt)), slab = roof - 0.1;
    const p = [[low, color], [cab(0.03, belt - 0.05, roof - 0.03), glass], [carShape([[at(slab, 0, 1), slab, 0.03], [at(slab, 3, 2), slab, 0.03], [C[2] - 0.04, roof + 0.03, 0.12], [C[1] + 0.04, roof + 0.03, 0.12]], W - 0.13, { from: belt, top: roof, narrow: 0.13, bevel: 0.06 }), lite]];
    for (const s of [-1, 1]) {
      const px = (y) => s * ((W - 0.13) / 2) * (1 - 0.13 * ((y - belt) / (roof - belt))), my = (belt + slab) / 2, len = Math.hypot(at(slab, 0, 1) - C[0], slab - belt) + 0.06, tilt = Math.atan2(px(slab) - px(belt), slab - belt);
      for (const [i, j, t] of [[0, 1, 0.13], [3, 2, 0.09]]) { const z1 = C[i], z2 = at(slab, i, j), l = Math.hypot(z2 - z1, slab - belt) + 0.05; p.push([G.rb, color, px(my), my, (z1 + z2) / 2, 0.06, l, t * 1.5, Math.atan2(z2 - z1, slab - belt), 0, -tilt]); }
      if (kind !== 'van') p.push([G.box, dark, px(my) * 1.0, my, -0.32, 0.035, slab - belt + 0.02, 0.1, 0, 0, -tilt]); else p.push([G.box, color, px(my), my, -1.0, 0.045, slab - belt + 0.04, 2.3, 0, 0, -tilt]);
      p.push([G.box, dark, s * W / 2 * 0.985, belt - 0.045, (C[0] + C[3]) / 2, 0.035, 0.03, C[3] - C[0] - 0.1]);   // belt line
      for (const z of [0.86, -0.32, ...(kind === 'mini' ? [] : [-1.12])]) p.push([G.box, dark, s * (W / 2 - 0.012), (y0 + belt) / 2 + 0.12, z, 0.02, belt - y0 - 0.34, 0.014]);   // door gaps
      for (const z of [0.0, ...(kind === 'mini' ? [] : [-0.98])]) p.push([G.rb, chrome, s * (W / 2 - 0.005), belt - 0.16, z - 0.12, 0.05, 0.045, 0.2]);
      p.push([G.rb, dark, s * (W / 2 + 0.1), belt + 0.09, C[3] - 0.22, 0.24, 0.15, 0.12], [G.box, dark, s * (W / 2 - 0.03), y0 + 0.07, 0, 0.09, 0.1, wb * 2 - r * 2 - 0.2]);
      for (const z of [-wb, wb]) { const X = s * (W / 2 - 0.13); p.push([G.wheel, 0x1b1b21, X, r, z, 0.24, r, r], [G.wheel, 0x34353f, X + s * 0.02, r, z, 0.215, r * 0.7, r * 0.7], [G.hub, chrome, X + s * 0.035, r, z, 0.21, r * 0.17, r * 0.17]); for (let k = 0; k < 5; k++) p.push([G.box, chrome, X + s * 0.028, r + Math.cos(k * 1.2566) * r * 0.36, z + Math.sin(k * 1.2566) * r * 0.36, 0.2, r * 0.58, r * 0.15, k * 1.2566]); }
    }
    p.push([G.rb, dark, 0, y0 + 0.12, h - 0.02, W * 0.86, 0.2, 0.1], [G.rb, dark, 0, y0 + 0.12, -h + 0.02, W * 0.86, 0.2, 0.1], [G.rb, dark, 0, y0 + 0.36, h - 0.02, W * 0.42, 0.13, 0.07], [G.box, chrome, 0, y0 + 0.36, h + 0.018, W * 0.38, 0.018, 0.02]);
    p.push([G.box, 0xf4f4f0, 0, y0 + 0.14, h + 0.035, 0.46, 0.11, 0.02], [G.box, 0xf4f4f0, 0, y0 + 0.34, -h + 0.0, 0.46, 0.11, 0.03]);
    if (kind === 'suv') for (const s of [-1, 1]) p.push([G.rb, dark, s * W * 0.36, roof + 0.09, (C[1] + C[2]) / 2, 0.05, 0.05, C[2] - C[1] - 0.2]);
    const hy = y0 + 0.37, lp = []; for (const s of [-1, 1]) lp.push(kind === 'mini' ? [G.hub, 0xfff6d2, s * W * 0.33, hy + 0.05, h - 0.03, 0.1, 0.14, 0.14, 0, Math.PI / 2] : [G.rb, 0xfff6d2, s * W * 0.355, hy + 0.03, h - 0.05, W * 0.19, 0.12, 0.14], [G.rb, 0xff2f38, s * W * 0.39, y0 + 0.42, -h + 0.05, W * 0.14, kind === 'van' ? 0.3 : 0.12, 0.13]);
    carGeo.set(key, [colored(p), colored(lp)]);
  }
  const [bg, lg] = carGeo.get(key), g = new THREE.Group(), body = new THREE.Mesh(bg, bodyMat); body.castShadow = true; g.add(body, new THREE.Mesh(lg, lightMat));
  g.userData.half = kind === 'van' ? { w: 1.1, l: 2.4 } : { w: 1, l: 2.15 };   // one size for the traffic rules: keeps the distances between the vehicles as they are
  return g;
}
function ledCanvas() { const c = document.createElement('canvas'); c.width = 512; c.height = 80; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return { c, t }; }
function drawLed({ c, t }, line) {
  const g = c.getContext('2d');
  g.fillStyle = '#14121a'; g.fillRect(0, 0, 512, 80);
  g.fillStyle = line.color; g.beginPath(); g.roundRect(8, 8, 84, 64, 10); g.fill();
  g.fillStyle = '#fff'; g.font = 'bold 54px Rubik, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(line.id, 50, 44);
  g.fillStyle = '#ffb020'; g.font = 'bold 42px Rubik, Arial'; const txt = L(line.dest); const rtl = /[\u0590-\u05FF]/.test(txt); g.direction = rtl ? 'rtl' : 'ltr';
  g.fillText(txt, 302, 44, 400);
  t.needsUpdate = true;
}
// ---------- the city bus: a 12 m low-floor bus, real size, with a walkable interior ----------
// Local frame: +z is forward, the doors are on the right (local -x, the kerb side), y=0 is the road.
export const BUS = {
  W: 2.55, L: 12, FLOOR: 0.36, ROOF: 2.95,
  doors: [{ z: 4.95, w: 1.2 }, { z: -0.25, w: 1.3 }],   // front + middle double doors (centre z, clear width)
  inner: { minX: -1.16, maxX: 1.16, minZ: -5.75, maxZ: 5.7 },
  seats: [], colliders: [], poles: [],
};
{
  // seats: two-seat rows facing forward, a back bench; the free areas are by the doors and the driver
  const leftRows = [3.3, 2.5, 1.7, 0.9, 0.1, -0.7, -1.5, -2.3, -3.1, -3.9, -4.7];
  const rightRows = [3.3, 2.5, 1.7, 0.9, -1.7, -2.5, -3.3, -4.1];
  for (const z of leftRows) for (const x of [0.66, 1.06]) BUS.seats.push({ x, z, rot: 0 });
  for (const z of rightRows) for (const x of [-0.66, -1.06]) BUS.seats.push({ x, z, rot: 0 });
  for (const x of [-1.0, -0.5, 0, 0.5, 1.0]) BUS.seats.push({ x, z: -5.35, rot: 0, bench: true });
  // walk colliders (local AABBs); seats are entered by sitting, the aisle stays free (|x| < 0.55)
  BUS.colliders.push({ minX: 0.1, maxX: 1.4, minZ: 4.0, maxZ: 6.2 });          // driver cabin
  BUS.colliders.push({ minX: 0.55, maxX: 1.4, minZ: -5.05, maxZ: 3.62 });      // left seat block
  BUS.colliders.push({ minX: -1.4, maxX: -0.55, minZ: 0.6, maxZ: 3.62 });      // right, between the doors
  BUS.colliders.push({ minX: -1.4, maxX: -0.55, minZ: -4.4, maxZ: -1.4 });     // right, behind the middle door
  BUS.colliders.push({ minX: -1.4, maxX: 1.4, minZ: -6.2, maxZ: -5.1 });       // back bench
  for (const z of [3.85, 2.1, 0.5, -1.2, -2.9, -4.5]) for (const s of [-1, 1]) if (!(s < 0 && z < 0.5 && z > -1.2)) BUS.poles.push({ x: s * 0.5, z });
}
let glassMat, seatTex;
function busMats() {
  glassMat ||= new THREE.MeshStandardMaterial({ color: 0x9cc3d6, transparent: true, opacity: 0.3, roughness: 0.05, metalness: 0.3, depthWrite: false, side: THREE.DoubleSide });
  if (!seatTex) {
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 64);
    for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(0,0,0,${0.05 + Math.random() * 0.12})`; g.fillRect(Math.random() * 64, Math.random() * 64, 3, 3); }
    seatTex = new THREE.CanvasTexture(c); seatTex.wrapS = seatTex.wrapT = THREE.RepeatWrapping; seatTex.colorSpace = THREE.SRGBColorSpace;
  }
}
function makeBus(line) {
  mats(); busMats();
  const g = new THREE.Group();
  const { W, L: Ln, FLOOR, ROOF } = BUS, hw = W / 2, col = new THREE.Color(line.color).getHex();
  const WHITE = 0xf4f5f8, DARK = 0x23262e, GREY = 0x5d6470, YEL = 0xf2c230;
  const p = [];   // painted shell + interior (one merged mesh)
  const B = (c, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) => p.push([G.box, c, x, y, z, sx, sy, sz, rx, ry, rz]);
  const RB = (c, x, y, z, sx, sy, sz) => p.push([G.rb, c, x, y, z, sx, sy, sz]);
  const WIN0 = 1.15, WIN1 = 2.4, SKIRT0 = 0.28;
  const axles = [3.85, -2.95];
  const doorSpan = BUS.doors.map((d) => [d.z - d.w / 2 - 0.06, d.z + d.w / 2 + 0.06]);
  const inDoor = (z) => doorSpan.some(([a, b]) => z > a && z < b);
  // chassis + floor
  B(DARK, 0, 0.3, 0, W - 0.1, 0.12, Ln - 0.2);
  B(0x59606c, 0, FLOOR - 0.01, 0, W - 0.1, 0.02, Ln - 0.12);
  for (const d of BUS.doors) B(YEL, -hw + 0.12, FLOOR + 0.002, d.z, 0.1, 0.012, d.w);
  B(0x4c525d, 0, FLOOR + 0.002, -0.1, 0.9, 0.006, Ln - 1.8);    // aisle runner
  // sides: skirt (with wheel arches), window pillars, upper band; right side open at the doors
  for (const s of [-1, 1]) {
    const x = s * (hw - 0.03);
    const cuts = [];   // z intervals that are not skirt (door openings on the right, arches handled below)
    if (s < 0) cuts.push(...doorSpan);
    const edges = [-Ln / 2, Ln / 2];
    let segs = [[edges[0], edges[1]]];
    for (const [a, b] of cuts) segs = segs.flatMap(([u, v]) => (b <= u || a >= v ? [[u, v]] : [[u, a], [b, v]].filter(([m, n]) => n - m > 0.02)));
    for (const [u, v] of segs) {
      // wheel arches: skirt starts higher over the wheels
      let z = u;
      const stops = [];
      for (const az of axles) { const a0 = az - 0.62, a1 = az + 0.62; if (a1 > u && a0 < v) stops.push([Math.max(u, a0), Math.min(v, a1)]); }
      for (const [a0, a1] of stops) {
        if (a0 - z > 0.01) B(WHITE, x, (SKIRT0 + WIN0) / 2, (z + a0) / 2, 0.06, WIN0 - SKIRT0, a0 - z);
        B(WHITE, x, (1.08 + WIN0) / 2, (a0 + a1) / 2, 0.06, WIN0 - 1.08, a1 - a0);
        B(DARK, x + s * 0.015, 1.06, (a0 + a1) / 2, 0.05, 0.05, a1 - a0);
        z = a1;
      }
      if (v - z > 0.01) B(WHITE, x, (SKIRT0 + WIN0) / 2, (z + v) / 2, 0.06, WIN0 - SKIRT0, v - z);
      // window pillars
      const n = Math.max(1, Math.round((v - u) / 1.45));
      for (let k = 0; k <= n; k++) { const pz = u + ((v - u) * k) / n; B(DARK, x, (WIN0 + WIN1) / 2, Math.min(v - 0.05, Math.max(u + 0.05, pz)), 0.07, WIN1 - WIN0, 0.1); }
      B(DARK, x, WIN0 + 0.02, (u + v) / 2, 0.08, 0.05, v - u);
    }
    B(WHITE, x, (WIN1 + ROOF) / 2, 0, 0.06, ROOF - WIN1, Ln);
    // colour stripes
    for (const [u, v] of segs) { B(col, x + s * 0.012, 0.62, (u + v) / 2, 0.04, 0.22, v - u); }
    B(col, x + s * 0.012, WIN1 + 0.12, 0, 0.04, 0.12, Ln - 0.1);
    // inner wall lining below the windows (lighter, so the inside reads)
    for (const [u, v] of segs) B(0xdfe2e8, x - s * 0.04, (FLOOR + WIN0) / 2, (u + v) / 2, 0.02, WIN0 - FLOOR, v - u);
  }
  // front: bumper, panel, windshield frame, destination band; back: bumper, engine panel, rear window
  B(DARK, 0, 0.42, Ln / 2 + 0.03, W, 0.3, 0.12);
  B(WHITE, 0, 0.82, Ln / 2 - 0.02, W - 0.04, 0.5, 0.06);
  B(col, 0, 0.98, Ln / 2 + 0.005, W - 0.3, 0.1, 0.04);
  for (const s of [-1, 1]) B(DARK, s * (hw - 0.06), 1.8, Ln / 2 - 0.03, 0.12, 1.55, 0.08);
  B(DARK, 0, 1.06, Ln / 2 - 0.03, W, 0.08, 0.08);
  B(WHITE, 0, (2.55 + ROOF) / 2, Ln / 2 - 0.03, W, ROOF - 2.55, 0.06);
  B(DARK, 0, 0.42, -Ln / 2 - 0.03, W, 0.3, 0.12);
  B(WHITE, 0, (SKIRT0 + 1.6) / 2, -Ln / 2 + 0.02, W - 0.04, 1.6 - SKIRT0, 0.06);
  B(WHITE, 0, (2.35 + ROOF) / 2, -Ln / 2 + 0.02, W - 0.04, ROOF - 2.35, 0.06);
  for (const s of [-1, 1]) B(WHITE, s * (hw - 0.3), 1.98, -Ln / 2 + 0.02, 0.6, 0.76, 0.06);
  B(GREY, 0, 0.9, -Ln / 2 - 0.01, 1.6, 0.5, 0.03);                   // engine grille
  // roof + AC unit + light strips inside
  RB(WHITE, 0, ROOF + 0.04, 0, W, 0.12, Ln);
  RB(0xd9dce2, 0, ROOF + 0.22, -1.6, 1.7, 0.28, 3.4);
  B(0xeef0f4, 0, ROOF - 0.03, 0, W - 0.14, 0.03, Ln - 0.2);          // ceiling panel
  wheels(p, [-hw + 0.22, hw - 0.22], axles, 0.5);
  // ---- interior ----
  const seatC = col, frame = 0x8c929c;
  for (const st of BUS.seats) {
    const y = FLOOR + (st.bench ? 0.62 : 0.45);
    RB(seatC, st.x, y - 0.04, st.z + 0.03, 0.42, 0.09, 0.42);
    RB(seatC, st.x, y + 0.33, st.z - 0.2, 0.42, 0.62, 0.08);
    B(frame, st.x, y + 0.66, st.z - 0.2, 0.36, 0.03, 0.03);       // grab handle on the backrest
  }
  // seat plinths (wheel housings / rails under the rows)
  B(0x6b717c, 0.86, FLOOR + 0.18, -0.7, 0.8, 0.36, 8.5);
  for (const [a, b] of [[0.6, 3.62], [-4.4, -1.4]]) B(0x6b717c, -0.86, FLOOR + 0.18, (a + b) / 2, 0.8, 0.36, b - a);
  B(0x6b717c, 0, FLOOR + 0.3, -5.45, W - 0.2, 0.6, 0.7);           // raised back
  // poles + ceiling rails + stop buttons
  for (const pl of BUS.poles) { p.push([G.cyl, YEL, pl.x, FLOOR + 1.15, pl.z, 0.022, 2.3, 0.022]); }
  for (const s of [-1, 1]) p.push([G.cyl, YEL, s * 0.5, 2.25, -0.4, 0.02, Ln - 2.4, 0.02, Math.PI / 2, 0, 0]);
  for (const pl of BUS.poles.filter((_, i) => i % 3 === 0)) B(0xe53935, pl.x, FLOOR + 1.35, pl.z, 0.06, 0.09, 0.06);
  // driver cabin: low wall, glass partition (in glass mesh), seat, dashboard, wheel
  B(0x3a3f49, 0.13, FLOOR + 0.55, 5.05, 0.05, 1.1, 1.8);
  B(0x3a3f49, 0.7, FLOOR + 0.55, 4.12, 1.15, 1.1, 0.05);
  RB(0x2b2f37, 0.72, FLOOR + 0.48, 5.05, 0.5, 0.12, 0.5);
  RB(0x2b2f37, 0.72, FLOOR + 0.85, 4.78, 0.5, 0.75, 0.1);
  RB(0x2f333c, 0.66, FLOOR + 0.82, 5.78, 1.2, 0.36, 0.34);           // dashboard
  B(0x1b1d22, 0.72, FLOOR + 0.62, 5.5, 0.12, 0.5, 0.12, -0.5, 0, 0); // steering column
  B(0x5a6070, -0.55, FLOOR + 0.52, 4.25, 0.18, 1.0, 0.18);           // ticket validator
  if (!busGeo.has(line.id)) busGeo.set(line.id, colored(p)); const body = new THREE.Mesh(busGeo.get(line.id), bodyMat); body.castShadow = true; body.receiveShadow = true; g.add(body);
  // glass (side windows, windshield, rear window, cabin partition)
  const gp = [];
  for (const s of [-1, 1]) {
    const x = s * (hw - 0.03);
    let segs = [[-Ln / 2 + 0.05, Ln / 2 - 0.1]];
    if (s < 0) for (const [a, b] of doorSpan) segs = segs.flatMap(([u, v]) => (b <= u || a >= v ? [[u, v]] : [[u, a], [b, v]].filter(([m, n]) => n - m > 0.02)));
    for (const [u, v] of segs) gp.push([G.box, 0xffffff, x, (WIN0 + WIN1) / 2, (u + v) / 2, 0.02, WIN1 - WIN0, v - u]);
  }
  gp.push([G.box, 0xffffff, 0, 1.8, Ln / 2 - 0.03, W - 0.2, 1.48, 0.02]);
  gp.push([G.box, 0xffffff, 0, 1.98, -Ln / 2 + 0.02, 1.3, 0.76, 0.02]);
  gp.push([G.box, 0xffffff, 0.7, FLOOR + 1.45, 4.12, 1.1, 0.8, 0.02]);
  const glass = new THREE.Mesh(colored(gp), glassMat); glass.renderOrder = 2; g.add(glass);
  // steering wheel
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.025, 6, 20), toon(0x16181c)); wheel.position.set(0.72, FLOOR + 0.9, 5.42); wheel.rotation.x = -0.9; g.add(wheel);
  // lights
  const lp = [[G.box, 0xfff4c2, -0.95, 0.78, Ln / 2 + 0.02, 0.42, 0.2, 0.04], [G.box, 0xfff4c2, 0.95, 0.78, Ln / 2 + 0.02, 0.42, 0.2, 0.04], [G.box, 0xff2a2a, -1.05, 1.0, -Ln / 2 - 0.02, 0.26, 0.5, 0.04], [G.box, 0xff2a2a, 1.05, 1.0, -Ln / 2 - 0.02, 0.26, 0.5, 0.04],
    [G.box, 0xfff8e6, 0.62, ROOF - 0.06, 0, 0.14, 0.02, Ln - 1.5], [G.box, 0xfff8e6, -0.62, ROOF - 0.06, 0, 0.14, 0.02, Ln - 1.5],
    [G.box, 0x7fe0ff, 0.5, FLOOR + 1.0, 5.94, 0.34, 0.14, 0.02, -0.4], [G.box, 0x9dff7a, 0.95, FLOOR + 1.0, 5.94, 0.22, 0.12, 0.02, -0.4]];
  g.add(new THREE.Mesh(colored(lp), lightMat));
  // doors: double glass leaves on the right, sliding outward/along the body; a step plate folds out
  const leafFrame = toon(DARK, { roughness: 0.4, metalness: 0.4 });
  const doors = [], steps = [];
  for (const d of BUS.doors) {
    for (const s of [-1, 1]) {
      const leaf = new THREE.Group();
      const lw = d.w / 2;
      const fr = new THREE.Mesh(G.box, leafFrame); fr.scale.set(0.05, 2.0, lw); fr.position.y = 0; leaf.add(fr);
      const gl = new THREE.Mesh(G.box, glassMat); gl.scale.set(0.06, 1.7, lw - 0.12); gl.position.y = 0.08; gl.renderOrder = 2; leaf.add(gl);
      const hd = new THREE.Mesh(G.box, toon(0xb8bec8, { metalness: 0.7, roughness: 0.3 })); hd.scale.set(0.08, 0.9, 0.04); hd.position.set(0.02, 0.05, -s * (lw / 2 - 0.08)); leaf.add(hd);
      const base = d.z + s * lw / 2;
      leaf.position.set(-hw + 0.01, FLOOR + 1.0, base);
      leaf.userData = { base, dir: s, w: lw };
      g.add(leaf); doors.push(leaf);
    }
    const step = new THREE.Mesh(G.box, toon(0x8d939e, { metalness: 0.5, roughness: 0.5 })); step.scale.set(0.36, 0.04, d.w); step.position.set(-hw - 0.05, 0.2, d.z); step.visible = false; g.add(step); steps.push(step);
  }
  // LED signs (front + both sides + back) and an inside next-stop display
  const led = ledCanvas(); drawLed(led, line);
  const ledMat = new THREE.MeshBasicMaterial({ map: led.t });
  const front = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 0.3), ledMat); front.position.set(0, 2.74, Ln / 2 + 0.01); g.add(front);
  const side = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.32), ledMat); side.position.set(-hw - 0.01, 2.66, 2.6); side.rotation.y = -Math.PI / 2; g.add(side);
  const side2 = side.clone(); side2.position.x = hw + 0.01; side2.rotation.y = Math.PI / 2; g.add(side2);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.4), ledMat); back.position.set(0, 2.62, -Ln / 2 - 0.01); back.rotation.y = Math.PI; g.add(back);
  const inside = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.19), ledMat); inside.position.set(0, 2.62, 3.95); inside.rotation.y = Math.PI; g.add(inside);
  // the driver, seated at the wheel (animated only near the camera)
  const driver = buildCharacter(randomLook());
  driver.root.position.set(0.72, FLOOR, 5.0); driver.setShadow?.(false); g.add(driver.root);
  g.userData = { half: { w: hw, l: Ln / 2 }, doors, steps, led, line, driver, seatsTaken: new Array(BUS.seats.length).fill(null) };
  return g;
}

// ---------- the system ----------
export function createTransit(scene, city) {
  const root = new THREE.Group(); scene.add(root);
  const routes = {};
  for (const line of BUS_LINES) {
    const rp = line.stops.map((id) => roadPoint({ x: stopById[id].pos[0], z: stopById[id].pos[1] }));
    const center = [];
    for (let i = 0; i < rp.length; i++) { const seg = gridPath(rp[i], rp[(i + 1) % rp.length]); center.push(...(i ? seg.slice(1) : seg)); }
    const route = laneLoop(center);
    let from = 0;
    route.stops = line.stops.map((id) => { const s = closestS(route, rp[line.stops.indexOf(id)], from); from = s; return { id, s }; });
    routes[line.id] = route;
  }
  const vehicles = [];
  // buses: spaced evenly along their loop
  for (const line of BUS_LINES) {
    const route = routes[line.id];
    for (let k = 0; k < (line.buses || 2); k++) {
      const mesh = makeBus(line); root.add(mesh);
      const startStop = Math.floor((k * route.stops.length) / (line.buses || 2));
      vehicles.push({ kind: 'bus', line, route, mesh, s: route.stops[startStop].s - 30 - k, speed: 0, max: BUS_SPEED, next: startStop, dwell: 0, door: 0, blockedT: 0, passengers: [], half: mesh.userData.half, id: `${line.id}-${k}` });
    }
  }
  // cars: loops around blocks
  let seed = 99; const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const carColors = [0xff4d6d, 0x3a86ff, 0xffbe0b, 0x8338ec, 0x06d6a0, 0xf4f4f8, 0xfb5607, 0x2b2d42, 0x9ad0ff];
  for (let i = 0; i < 18; i++) {
    const a = Math.floor(rnd() * 5), b = Math.min(5, a + 1 + Math.floor(rnd() * 2)), c = Math.floor(rnd() * 5), d = Math.min(5, c + 1 + Math.floor(rnd() * 2));
    const X = [ROAD_LINES[a], ROAD_LINES[b]], Z = [ROAD_LINES[c], ROAD_LINES[d]];
    let loop = [{ x: X[0], z: Z[0] }, { x: X[1], z: Z[0] }, { x: X[1], z: Z[1] }, { x: X[0], z: Z[1] }];
    if (i === 5 || i === 11) loop = [{ x: 200, z: 0 }, { x: 262, z: 0 }, { x: 262, z: 60 }, { x: 200, z: 60 }];   // two cars drive on the eastern streets
    if (rnd() < 0.5) loop = loop.reverse();
    const route = laneLoop(loop);
    const taxi = i % 6 === 2, mesh = taxi ? taxiModel() : makeCar(carColors[i % carColors.length], ['van', 'mini', 'car', 'suv', 'car'][i % 5]); root.add(mesh);
    vehicles.push({ kind: 'car', taxi, route, mesh, s: rnd() * route.len, speed: 0, max: 9 + rnd() * 5, blockedT: 0, half: mesh.userData.half, id: 'car' + i });
  }

  const P = { x: 0, z: 0 }, D = { x: 0, z: 0 }, P2 = { x: 0, z: 0 };
  for (const v of vehicles) { v.pos = { x: 0, z: 0 }; v.dir = { x: 0, z: 1 }; place(v); }
  // never start a car on top of another vehicle: slide it forward along its loop until it is clear
  for (const v of vehicles) {
    if (v.kind !== 'car') continue;
    for (let k = 0; k < 40; k++) {
      const clash = vehicles.some((o) => o !== v && Math.hypot(o.pos.x - v.pos.x, o.pos.z - v.pos.z) < o.half.l + v.half.l + 3);
      if (!clash) break;
      v.s = (v.s + 9) % v.route.len; place(v);
    }
  }
  function place(v) {
    sample(v.route, v.s, v.pos, v.dir);
    sample(v.route, v.s + 2.5, P2); sample(v.route, v.s - 2.5, P);
    const hx = P2.x - P.x, hz = P2.z - P.z, hl = Math.hypot(hx, hz) || 1; v.dir.x = hx / hl; v.dir.z = hz / hl;
    v.mesh.position.set(v.pos.x, 0.035, v.pos.z);
    v.mesh.rotation.y = Math.atan2(v.dir.x, v.dir.z);
  }
  const nextTurnDist = (v) => { // distance to the next rounded corner point
    const { pts, cum } = v.route; const i = sample(v.route, v.s, P);
    for (let k = 1; k < 30; k++) { const j = (i + k) % pts.length; if (pts[j].turn) return ahead(v.route, v.s, cum[j]); }
    return 999;
  };

  const NP = { x: 0, z: 0, dir: { x: 0, z: 1 } }, Q1 = { x: 0, z: 0 }, Q2 = { x: 0, z: 0 };
  function poseAt(v, s2, out) {
    sample(v.route, s2, out); sample(v.route, s2 + 2.5, Q2); sample(v.route, s2 - 2.5, Q1);
    const hx = Q2.x - Q1.x, hz = Q2.z - Q1.z, hl = Math.hypot(hx, hz) || 1; out.dir.x = hx / hl; out.dir.z = hz / hl;
    return out;
  }
  // separating-axis test of two oriented rectangles (half sizes w, l; heading dir), with a little margin
  function obbHit(pa, ha, pb, db, hb, da = pa.dir, m = 0.25) {
    const ax = [[da.x, da.z], [da.z, -da.x], [db.x, db.z], [db.z, -db.x]], dx = pb.x - pa.x, dz = pb.z - pa.z;
    for (const [nx, nz] of ax) {
      const ra = Math.abs(da.x * nx + da.z * nz) * (ha.l + m) + Math.abs(da.z * nx - da.x * nz) * (ha.w + m);
      const rb = Math.abs(db.x * nx + db.z * nz) * (hb.l + m) + Math.abs(db.z * nx - db.x * nz) * (hb.w + m);
      if (Math.abs(dx * nx + dz * nz) > ra + rb) return false;
    }
    return true;
  }
  const state = { ridingBus: null, waiting: null, alightAt: null, onBoard: null, onAlight: null, night: 0 };
  function update(dt, player, peds = [], focus = player) {
    for (const v of vehicles) {
      let target = v.max;
      const turn = nextTurnDist(v); if (turn < 14) target = Math.min(target, 5 + turn * 0.4);
      if (v.kind === 'bus') {
        const st = v.route.stops[v.next];
        if (v.dwell > 0) {
          v.dwell -= dt; target = 0; v.speed = 0;
          // hold the doors open (up to 30 s) while the player is about to get on or off
          if (v.dwell < 2.2 && (v.holdT || 0) < 10 && state.holdBus?.(v)) { v.holdT = (v.holdT || 0) + dt; v.dwell = 2.2; }
          v.door = Math.min(1, Math.max(0, v.dwell > 1.4 ? v.door + dt * 1.6 : v.door - dt * 1.6));
          if (v.dwell <= 0) { v.atStop = null; v.next = (v.next + 1) % v.route.stops.length; }
        } else {
          v.door = Math.max(0, v.door - dt * 2);
          const d = ahead(v.route, v.s, st.s);
          if (d < 30) target = Math.min(target, Math.max(1.2, d * 0.55));
          if (d < 0.6 || d > v.route.len - 0.5) { v.dwell = DWELL; v.holdT = 0; v.atStop = st.id; v.arrived = performance.now(); v.speed = 0; onArrive(v, st.id); }
        }
        const ud = v.mesh.userData, k = Math.min(1, v.door * 1.4), out = Math.min(1, v.door * 4);
        ud.doors.forEach((m) => { m.position.x = -BUS.W / 2 + 0.01 - out * 0.09; m.position.z = m.userData.base + m.userData.dir * k * m.userData.w * 0.92; });
        ud.steps.forEach((m) => { m.visible = v.door > 0.3; m.scale.x = 0.36 * Math.min(1, v.door * 1.5); });
        // seat riding residents, animate the driver and passengers near the camera
        for (const ps of v.passengers) if (ps.char && ps.seat == null) seatPassenger(v, ps);
        const near = focus && Math.hypot(focus.x - v.pos.x, focus.z - v.pos.z) < 70;
        ud.driver.root.visible = !!near;
        if (near) { ud.driver.animate(dt, 0, 'drive', { seatY: 0.5 }); for (const ps of v.passengers) if (ps.char) ps.char.animate(dt, 0, 'sit', { seatY: 0.47 }); }
      }
      // obstacles: vehicles, the player and pedestrians in our lane ahead
      if (v.dwell <= 0 || v.kind === 'car') {
        const look = v.kind === 'bus' ? 15 : 11; let block = Infinity;
        const check = (x, z, w) => { const rx = x - v.pos.x, rz = z - v.pos.z; const a = rx * v.dir.x + rz * v.dir.z; if (a <= 0 || a > look + v.half.l) return; const lat = Math.abs(rx * v.dir.z - rz * v.dir.x); if (lat < w) block = Math.min(block, a - v.half.l); };
        // other vehicles are checked along their whole body (rear, middle, front, and quarters of a bus), so a car
        // stops behind the rear bumper of a 12 m bus instead of at its centre. A long deadlock only lets us ignore
        // crossing traffic, never a vehicle in our own lane.
        for (const o of vehicles) {
          if (o === v) continue;
          const dot = o.dir.x * v.dir.x + o.dir.z * v.dir.z, rx = o.pos.x - v.pos.x, rz = o.pos.z - v.pos.z, ca = rx * v.dir.x + rz * v.dir.z;
          if (v.ghostT > 0 && dot < 0.5 && o.kind === 'bus') continue;   // gridlock breaker (bus vs bus; stuck cars hop away instead): this vehicle has right of way through the crossing
          if (dot > 0.5) {               // same lane: stop behind its rear bumper
            if (ca <= 0) continue;
            const w = o.half.w + v.half.w + 0.7, hl = o.half.l, n = o.kind === 'bus' ? 4 : 2;
            for (let k = 0; k <= n; k++) { const f = -1 + (2 * k) / n; check(o.pos.x + o.dir.x * hl * f, o.pos.z + o.dir.z * hl * f, w); }
            if (dot > 0.9) continue;     // straight follow; in a bend also run the crossing test below
          }
          const sideNow = Math.abs(rx * v.dir.z - rz * v.dir.x);
          if (dot < -0.5 && sideNow > 3.2) continue;      // oncoming lane
          // crossing traffic: whoever reaches the crossing point first goes; ties go to the lower id
          if (ca < -1 || ca > look + 10) continue;
          if (v.blockedT >= 6 && o.id > v.id) continue;
          const side = rx * v.dir.z - rz * v.dir.x, lat = Math.abs(side), vl = o.dir.x * v.dir.z - o.dir.z * v.dir.x;
          const reach = o.half.l + v.half.w + 0.8;
          let yieldTo = lat < reach;
          if (!yieldTo && side * vl < 0 && lat < reach + 16) {
            const tO = (lat - reach) / Math.max(0.6, o.speed), tV = Math.max(0, ca - v.half.l - o.half.w - 1) / Math.max(0.6, v.speed);
            yieldTo = tO < tV - 0.25 || (Math.abs(tO - tV) <= 0.25 && o.id < v.id);
          }
          if (yieldTo) block = Math.min(block, ca - v.half.l - o.half.w - 1.2);
        }
        if (player && !state.ridingBus) check(player.x, player.z, 2.3);
        for (const pd of peds) check(pd.x, pd.z, 1.9);
        if (block < look) { target = Math.min(target, Math.max(0, (block - 3) * 1.2)); }
        if (target < 0.3 && v.dwell <= 0) v.blockedT += dt; else v.blockedT = Math.max(0, v.blockedT - dt * 2);
        if (v.blockedT > 14) v.blockedT = 0;
      }
      const acc = target > v.speed ? 4.5 : 11;
      v.speed += Math.max(-acc * dt, Math.min(acc * dt, target - v.speed));
      // hard guard: never step into another vehicle's body (oriented boxes); a car stuck for long hops ahead on its loop
      if (v.speed > 0.01) {
        const ns = (v.s + v.speed * dt) % v.route.len;
        poseAt(v, ns, NP);
        for (const o of vehicles) {
          if (o === v || Math.abs(o.pos.x - NP.x) + Math.abs(o.pos.z - NP.z) > 22) continue;
          if (v.kind === 'bus' && o.kind === 'car' && v.blockedT > 8) continue;
          if (v.ghostT > 0 && o.kind === 'bus' && o.dir.x * v.dir.x + o.dir.z * v.dir.z < 0.5) continue;   // a bus never waits forever on a car (the car hops away)
          if (obbHit(NP, v.half, o.pos, o.dir, o.half) && !(obbHit(v.pos, v.half, o.pos, o.dir, o.half, v.dir) && Math.hypot(NP.x - o.pos.x, NP.z - o.pos.z) > Math.hypot(v.pos.x - o.pos.x, v.pos.z - o.pos.z))) { v.speed = 0; v.blockedT += dt; break; }
        }
      }
      // watchdog against gridlock: a stuck car hops ahead on its loop, a stuck bus gets right of way for a few seconds
      v.stuckT = v.speed < 0.05 && !(v.dwell > 0) ? (v.stuckT || 0) + dt : 0;
      if (v.ghostT > 0) v.ghostT -= dt;
      if (v.kind === 'bus' && v.stuckT > 6) { v.stuckT = 0; v.ghostT = 6; }
      if (v.kind === 'car' && (v.blockedT > 12 || v.stuckT > 6)) {
        v.blockedT = 0; v.stuckT = 0;
        for (let k = 0; k < 40; k++) { v.s = (v.s + 11) % v.route.len; poseAt(v, v.s, NP); if (!vehicles.some((o) => o !== v && obbHit(NP, v.half, o.pos, o.dir, o.half, NP.dir, 2))) break; }
      }
      v.s = (v.s + v.speed * dt) % v.route.len;
      place(v);
      // wheels spin feel: slight body bob
      v.mesh.children[0].position.y = Math.sin(v.s * 2) * 0.01 * Math.min(1, v.speed);
    }
  }
  function onArrive(v, stopId) {
    // alight passengers for this stop
    for (let i = v.passengers.length - 1; i >= 0; i--) { const p = v.passengers[i]; if (p.dest === stopId) { v.passengers.splice(i, 1); unseatPassenger(v, p); p.onAlight?.(stopId, v); } }
    // the player gets off by walking to a door (see main.js); at the requested stop the doors stay open longer
    if (state.ridingBus === v && state.alightAt === stopId) { v.dwell = Math.max(v.dwell, 10); /* doors close after 10 s if nobody gets off */ state.onReachStop?.(v, stopId); }
    // waiting player boards when within reach of the stop
    if (state.waiting && state.waiting.stop === stopId && (!state.waiting.line || state.waiting.line === v.line.id)) state.waiting.ready = v;
  }
  function boardPlayer(v, destStop) {
    state.ridingBus = v; state.waiting = null; state.alightAt = destStop || nextStopOf(v, 1);
    state.onBoard?.(v);
  }
  function alightPlayer(v, stopId) {
    state.ridingBus = null; state.alightAt = null;
    state.onAlight?.(stopId, v);
  }
  // residents ride seated where you can see them
  function seatPassenger(v, ps) {
    const taken = v.mesh.userData.seatsTaken; const free = [];
    taken.forEach((x, i) => { if (!x && !(state.playerSeat === i && state.ridingBus === v)) free.push(i); });
    if (!free.length) { ps.seat = -1; ps.char.root.visible = false; return; }
    const i = free[Math.floor(Math.random() * free.length)]; taken[i] = ps; ps.seat = i;
    const st = BUS.seats[i]; ps.prevParent = ps.char.root.parent;
    v.mesh.add(ps.char.root); ps.char.root.position.set(st.x, BUS.FLOOR + (st.bench ? 0.17 : 0), st.z + 0.02); ps.char.root.rotation.set(0, st.rot, 0); ps.char.root.visible = true;
  }
  function unseatPassenger(v, ps) {
    if (!ps.char) return;
    if (ps.seat >= 0) v.mesh.userData.seatsTaken[ps.seat] = null;
    (ps.prevParent || scene).add(ps.char.root); ps.char.root.rotation.set(0, 0, 0); ps.seat = null;
  }
  // bus-local <-> world (local +z forward, -x = door side)
  function toWorld(v, lx, lz, out = {}) { const a = v.mesh.rotation.y, c = Math.cos(a), s = Math.sin(a); out.x = v.mesh.position.x + lx * c + lz * s; out.z = v.mesh.position.z - lx * s + lz * c; return out; }
  function toLocal(v, x, z, out = {}) { const a = v.mesh.rotation.y, c = Math.cos(a), s = Math.sin(a), dx = x - v.mesh.position.x, dz = z - v.mesh.position.z; out.x = dx * c - dz * s; out.z = dx * s + dz * c; return out; }
  const doorsOpen = (v) => v.kind === 'bus' && v.dwell > 0.6 && v.door > 0.6;
  const nextStopOf = (v, k = 1) => v.route.stops[(v.next + (v.dwell > 0 ? k : k - 1)) % v.route.stops.length].id;
  // ETA (game minutes = real seconds) from a bus to a stop
  function etaBus(v, stopId) {
    const r = v.route; const idx = r.stops.findIndex((x) => x.id === stopId); if (idx < 0) return Infinity;
    if (v.atStop === stopId && v.dwell > 0) return 0;
    const dist = ahead(r, v.s, r.stops[idx].s);
    let stopsBetween = 0; for (let k = 0; k < r.stops.length; k++) { const d = ahead(r, v.s, r.stops[k].s); if (d > 0.5 && d < dist) stopsBetween++; }
    return Math.max(1, Math.round(dist / (BUS_SPEED * 0.78) + stopsBetween * (DWELL + 3) + (v.dwell > 0 ? v.dwell : 0)));
  }
  function eta(lineId, stopId) { let best = Infinity, bus = null; for (const v of vehicles) if (v.kind === 'bus' && v.line.id === lineId) { const e = etaBus(v, stopId); if (e < best) { best = e; bus = v; } } return { min: best, bus }; }
  function arrivals(stopId) { return linesAt(stopId).map((l) => ({ line: l, ...eta(l.id, stopId) })).sort((a, b) => a.min - b.min); }
  function busAtStop(stopId, lineId) { return vehicles.find((v) => v.kind === 'bus' && v.atStop === stopId && v.dwell > 1.2 && (!lineId || v.line.id === lineId)) || null; }

  // ---------- stop boards ----------
  let boardT = 0;
  function drawBoards(player) {
    for (const b of city.stopBoards) {
      if (player && Math.hypot(b.stop.pos[0] - player.x, b.stop.pos[1] - player.z) > 40) continue;
      const key = L(b.stop.name) + arrivals(b.stop.id).slice(0, 4).map((a) => a.line.id + a.min); if (b.key === key) continue; b.key = key;   // sending a picture to the card makes it wait: only when something changed
      const g = b.canvas.getContext('2d');
      g.fillStyle = '#14121a'; g.fillRect(0, 0, 256, 160);
      g.fillStyle = '#2b7fff'; g.fillRect(0, 0, 256, 34);
      drawIcon(g, 'bus', 20, 17, 22, '#ffffff', 2.2);
      g.fillStyle = '#fff'; g.font = 'bold 20px Rubik, Arial'; g.textBaseline = 'middle'; const nm = L(b.stop.name); g.direction = /[\u0590-\u05FF]/.test(nm) ? 'rtl' : 'ltr'; g.textAlign = 'center'; g.fillText(nm, 140, 18, 200);
      arrivals(b.stop.id).slice(0, 4).forEach((a, i) => {
        const y = 52 + i * 28;
        g.fillStyle = a.line.color; g.beginPath(); g.roundRect(8, y - 11, 34, 22, 5); g.fill();
        g.fillStyle = '#fff'; g.font = 'bold 17px Rubik, Arial'; g.textAlign = 'center'; g.direction = 'ltr'; g.fillText(a.line.id, 25, y + 1);
        g.fillStyle = '#ffb020'; g.font = 'bold 16px Rubik, Arial'; const d = L(a.line.dest); g.direction = /[\u0590-\u05FF]/.test(d) ? 'rtl' : 'ltr'; g.textAlign = 'center'; g.fillText(d, 128, y + 1, 140);
        g.direction = 'ltr'; g.textAlign = 'right'; g.fillStyle = a.min === 0 ? '#3ddc97' : '#ffffff'; g.fillText(a.min === 0 ? '●' : `${a.min}'`, 248, y + 1);
      });
      b.tex.needsUpdate = true;
    }
  }
  function tickBoards(dt, player) { boardT -= dt; if (boardT <= 0) { boardT = 3; drawBoards(player); } }
  function refreshSigns() { for (const v of vehicles) if (v.kind === 'bus') drawLed(v.mesh.userData.led, v.line); drawBoards(null); }
  function setNight(f) { if (Math.abs(f - state.night) < 0.02) return; state.night = f; lightMat.color.setScalar(f > 0.35 ? 1.6 : 0.85); }
  // push a walker out of vehicle bodies
  function pushOut(pos, r) {
    for (const v of vehicles) {
      const rx = pos.x - v.pos.x, rz = pos.z - v.pos.z; if (rx * rx + rz * rz > 64) continue;
      const a = rx * v.dir.x + rz * v.dir.z, lat = rx * v.dir.z - rz * v.dir.x;
      const hl = v.half.l + r, hw = v.half.w + r;
      if (Math.abs(a) < hl && Math.abs(lat) < hw) {
        const pa = hl - Math.abs(a), pl = hw - Math.abs(lat);
        if (pl < pa) { const s = Math.sign(lat) * pl; pos.x += v.dir.z * s; pos.z -= v.dir.x * s; } else { const s = Math.sign(a) * pa; pos.x += v.dir.x * s; pos.z += v.dir.z * s; }
      }
    }
  }
  return { unseatPassenger, root, vehicles, routes, update, toWorld, toLocal, doorsOpen, tickBoards, refreshSigns, setNight, pushOut, eta, arrivals, busAtStop, boardPlayer, alightPlayer, nextStopOf, state, linesAt, etaBus, buses: () => vehicles.filter((v) => v.kind === 'bus') };
}
