// Attractions that every region can use: pools with a real deck and steps, towers with stairs, water slides,
// boat trips, bridges, piers and shop stalls you can buy from.
import * as THREE from 'three';
import * as F from './furniture.js';
import { toon, pbr, stripedTexture } from './mats.js';
import { PROPS } from './props.js';
import { drawIcon } from '../ui/icons.js';
import { L } from '../core/i18n.js';
import { V, tx, shade } from './kit.js';
const PI = Math.PI, P = F.P;

// the ground under a pool must be dug out before the ground is drawn: h = dig(pools, x, z, height)
export const dig = (pools, x, z, h) => { for (const p of pools) if (Math.abs(x - p.x) < p.w / 2 + 2.6 && Math.abs(z - p.z) < p.d / 2 + 2.6) return p.base - (p.depth || 2.1); return h; };
// steps on the side 's' | 'n' | 'e' | 'w'
export function pool(K, { x, z, w, d, base = 0, depth = 2.1, side = 's', color = 0x38d6ee, deck = 0xfff3dc, rim = 0xffffff, hot = false }) {
  const top = base + 0.12, lv = base - 0.12, D = 5.6, x1 = x - w / 2, x2 = x + w / 2, z1 = z - d / 2, z2 = z + d / 2, g = new THREE.Group(), m = pbr({ color: deck }), H = depth + 0.4;
  for (const [a, b, c, e] of [[x1 - D, x2 + D, z1 - D, z1], [x1 - D, x2 + D, z2, z2 + D], [x1 - D, x1, z1, z2], [x2, x2 + D, z1, z2]]) { P(g, F.BX(b - a, H, e - c), m, (a + b) / 2, top - H / 2, (c + e) / 2); K.floor(a, b, c, e, top); }
  for (const s of [-1, 1]) { P(g, F.BX(w + 0.7, 0.12, 0.35), rim, x, top + 0.03, z + s * (d / 2 + 0.17)); P(g, F.BX(0.35, 0.12, d), rim, x + s * (w / 2 + 0.17), top + 0.03, z); }
  P(g, F.BX(w, 0.1, d), hot ? 0x9fe0d8 : 0x7fe3f4, x, base - depth + 0.08, z).castShadow = false;
  const v = side === 's' || side === 'n', q = side === 's' || side === 'e' ? 1 : -1, L0 = 3.4, sw = Math.min(5, (v ? w : d) - 1);
  for (let i = 0; i < 6; i++) { const y = top - 0.35 * (i + 1), o = (v ? d : w) / 2 - 0.28 - i * 0.56; P(g, v ? F.BX(sw, 0.35, 0.58) : F.BX(0.58, 0.35, sw), 0xffffff, x + (v ? 0 : q * o), y + 0.1, z + (v ? q * o : 0)); }
  K.floor(v ? x - sw / 2 : q > 0 ? x2 - L0 : x1, v ? x + sw / 2 : q > 0 ? x2 : x1 + L0, v ? (q > 0 ? z2 - L0 : z1) : z - sw / 2, v ? (q > 0 ? z2 : z1 + L0) : z + sw / 2, (px, pz) => { const o = v ? (q > 0 ? z2 - pz : pz - z1) : q > 0 ? x2 - px : px - x1; return top - (o / L0) * depth; });
  K.floor(x1, x2, z1, z2, base - depth + 0.13, { cut: true });
  // the walls of the basin, open where the steps are
  const y0 = base - depth - 1, y1 = top - 0.45, wall = (a, b, c, e) => K.box(a, b, c, e, 0, y0, y1);
  for (const [s, a, b, c, e] of [['n', x1 - 2, x2 + 2, z1 - 2, z1], ['s', x1 - 2, x2 + 2, z2, z2 + 2], ['w', x1 - 2, x1, z1, z2], ['e', x2, x2 + 2, z1, z2]]) { if (s !== side) wall(a, b, c, e); else if (v) { wall(a, x - sw / 2, c, e); wall(x + sw / 2, b, c, e); } else { wall(a, b, c, z - sw / 2); wall(a, b, z + sw / 2, e); } }
  K.put(g, 0, 0, 0, { y: 0 }); K.water({ level: lv, x, z, w, d, wave: 0.02, color, opacity: 0.62, kind: 'pool', seg: 14 });
  K.mapShapes.push({ b: [x1 - D, z1 - D, w + D * 2, d + D * 2], color: deck }, { b: [x1, z1, w, d], color: 0x4fd6f0 });
}

// a platform on legs with stairs going down in direction ry; returns the platform height above the world
export function tower(K, x, z, h, { ry = 0, w = 5, color = 0xff7aa2, roof = 0xffd34e, len = h * 1.7, sw = 2.2, floor = 0xfff3dc } = {}) {
  const y0 = K.h(x, z), top = y0 + h, g = new THREE.Group(), r = Math.round(ry / (PI / 2)) * PI / 2, s = Math.round(Math.sin(r)), c = Math.round(Math.cos(r)), e = w / 2;
  P(g, F.BX(w, 0.3, w), floor, 0, h - 0.15, 0); for (const a of [-1, 1]) for (const b of [-1, 1]) { P(g, F.CY(0.2, 0.26, h, 12), color, a * (e - 0.3), h / 2, b * (e - 0.3)); P(g, F.CY(0.1, 0.1, 3, 10), color, a * (e - 0.2), h + 1.5, b * (e - 0.2)); }
  for (let y = 2.5; y < h - 1; y += 3) for (const a of [-1, 1]) { P(g, F.BX(w - 0.4, 0.14, 0.14), 0xffffff, 0, y, a * (e - 0.3)); P(g, F.BX(0.14, 0.14, w - 0.4), 0xffffff, a * (e - 0.3), y, 0); }
  if (roof) P(g, new THREE.ConeGeometry(e * 1.5, 2, 4).rotateY(PI / 4), roof, 0, h + 4, 0);
  const N = Math.ceil(h / 0.32); for (let i = 0; i < N; i++) P(g, F.BX(sw, 0.12, len / N + 0.06), i % 2 ? 0xffffff : floor, 0, h - (i + 0.5) * (h / N) - 0.02, e + (i + 0.5) * (len / N));
  const a = Math.atan2(h, len), l = Math.hypot(h, len); for (const q of [-1, 1]) { P(g, F.BX(0.12, 0.3, l), color, q * sw / 2, h / 2, e + len / 2, 0, a); P(g, F.BX(0.1, 0.1, l), color, q * sw / 2, h / 2 + 1.05, e + len / 2, 0, a); }
  K.put(g, x, z, r, { y: y0 }); K.floor(x - e, x + e, z - e, z + e, top);
  const F2 = (u, v) => [x + u * c + v * s, z - u * s + v * c], [ax, az] = F2(-sw / 2, e), [bx, bz] = F2(sw / 2, e + len), X1 = Math.min(ax, bx), X2 = Math.max(ax, bx), Z1 = Math.min(az, bz), Z2 = Math.max(az, bz);
  K.floor(X1, X2, Z1, Z2, (px, pz) => top - (((px - x) * s + (pz - z) * c - e) / len) * h);
  for (const [a2, b2] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) K.circ(x + a2 * (e - 0.3), z + b2 * (e - 0.3), 0.3);
  return { top, x, z, e, at: F2 };
}

// an open water slide. pts = [[x, y, z]…]; you slide down and land at the end
export function slide(K, pts, { color = 0xff7aa2, w = 1.5, label = tx('Slide down!', 'להתגלש!'), end, fun = 9, speed = 9, water = 0x7fe3f4, poles = true, tube = false, start } = {}) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => V(...p))), n = Math.ceil(curve.getLength() * 1.4), pos = [], idx = [], wpos = [], widx = [], M = 9, up = V(0, 1, 0), T = V(0, 0, 0), S = V(0, 0, 0), U = V(0, 0, 0), C = V(0, 0, 0), span = tube ? 1.9 : 1.05;
  for (let i = 0; i <= n; i++) { curve.getPointAt(i / n, C); curve.getTangentAt(i / n, T); S.crossVectors(T, up).normalize(); U.crossVectors(S, T).normalize(); for (let j = 0; j <= M; j++) { const a = ((j / M) * 2 - 1) * PI * 0.5 * span, r = w / 2; pos.push(C.x + S.x * Math.sin(a) * r + U.x * (r - Math.cos(a) * r), C.y + S.y * Math.sin(a) * r + U.y * (r - Math.cos(a) * r), C.z + S.z * Math.sin(a) * r + U.z * (r - Math.cos(a) * r)); if (i && j < M) { const q = (i - 1) * (M + 1) + j; idx.push(q, q + 1, q + M + 1, q + 1, q + M + 2, q + M + 1); } }
    for (const s of [-1, 1]) wpos.push(C.x + S.x * s * w * 0.36 + U.x * 0.13, C.y + S.y * s * w * 0.36 + U.y * 0.13, C.z + S.z * s * w * 0.36 + U.z * 0.13); if (i) { const q = (i - 1) * 2; widx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } }
  const mk = (p, ix, m) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; return K.add(o); };
  mk(pos, idx, toon(color, { side: THREE.DoubleSide, ...(tube ? { transparent: true, opacity: 0.72 } : {}) })); if (water) mk(wpos, widx, toon(water, { side: THREE.DoubleSide, emissive: water, emissiveIntensity: 0.25 }));
  if (poles) { const g = new THREE.Group(); for (let i = 1; i < n; i += 7) { curve.getPointAt(i / n, C); const gy = K.h(C.x, C.z); if (C.y - gy > 1.4) P(g, F.CY(0.12, 0.16, C.y - gy, 10), 0xffffff, C.x, (C.y + gy) / 2 - 0.05, C.z); } K.put(g, 0, 0, 0, { y: 0 }); }
  const [sx, sy, sz] = start || pts[0]; return K.zone(sx, sz, 1.5, label, () => { K.api.ride({ curve, speed, lie: false, anim: 'sit', seatY: 0.16, offset: [0, 0.12, 0], end, done: () => { K.api.changeNeeds({ fun }); K.api.addXP(3); }, step: (k, dt, r) => { r.t += dt * k * 0.9; } }); }, { y0: sy - 1.5, y1: sy + 2.5 });
}

// a boat that waits at the pier and takes you along a route; both ends work
export function ferry(K, { route, mesh, labels, seat = 0.75, speed = 8, price = 0, ends, y = 0.05 }) {
  let at = 0; const pts = route.map(([x, z]) => V(x, y, z)), fw = new THREE.CatmullRomCurve3(pts), bw = new THREE.CatmullRomCurve3([...pts].reverse()), yaw = (c, k) => { const t = c.getTangentAt(k); return Math.atan2(t.x, t.z); };
  K.add(mesh); mesh.position.copy(pts[0]); mesh.rotation.y = yaw(fw, 0); K.tick((dt, t) => { if (!K.api.riding?.()) { mesh.position.y = y + Math.sin(t * 1.3 + pts[0].x) * 0.08; mesh.rotation.z = Math.sin(t * 1.1 + pts[0].z) * 0.03; } });
  const go = (d) => { const c = d ? bw : fw, e = ends[1 - d]; if (price && !K.api.buy(price, tx('Boat trip', 'שיט בסירה'))) return; if (at !== d) { mesh.position.copy(c.getPointAt(0)); } K.api.ride({ curve: c, mesh, speed, seatY: 0.45, offset: [0, seat, -0.3], ease: true, dist: 9, end: [e[0], e[1], 99], done: () => { at = 1 - d; mesh.rotation.y = yaw(d ? fw : bw, 0); K.api.changeNeeds({ fun: 6 }); } }); };
  ends.forEach((e, i) => K.zone(e[0], e[1], 2.6, labels[i], () => go(i)));
}

// wooden pier / bridge with railings. ax, az → bx, bz (straight along x or z), top height
export function pier(K, ax, az, bx, bz, { w = 3, top = 0.9, color = 0xc98a5a, rail = true, arch = 0, legs = true, railColor = 0xffffff } = {}) {
  const alongX = Math.abs(bx - ax) > Math.abs(bz - az), len = alongX ? Math.abs(bx - ax) : Math.abs(bz - az), x1 = Math.min(ax, bx), z1 = Math.min(az, bz), g = new THREE.Group(), n = Math.ceil(len / 0.5), at = (k) => top + Math.sin(k * PI) * arch;
  for (let i = 0; i < n; i++) { const k = (i + 0.5) / n, u = k * len, sl = Math.atan2(at(k + 0.01) - at(k - 0.01), 0.02 * len); const m = P(g, alongX ? F.BX(0.47, 0.14, w) : F.BX(w, 0.14, 0.47), i % 2 ? color : shade(color, 0.93), alongX ? x1 + u : ax, at(k) - 0.07, alongX ? az : z1 + u); if (arch) alongX ? (m.rotation.z = sl) : (m.rotation.x = -sl); }
  const step = Math.max(1, Math.round(len / 3.2)); for (let i = 0; i <= step; i++) { const k = i / step, u = k * len; for (const s of [-1, 1]) { const px = alongX ? x1 + u : ax + s * (w / 2 - 0.1), pz = alongX ? az + s * (w / 2 - 0.1) : z1 + u; if (legs) P(g, F.CY(0.14, 0.16, at(k) + 4, 8), shade(color, 0.75), px, at(k) / 2 - 2, pz); if (rail) { P(g, F.CY(0.07, 0.07, 1.1, 8), railColor, px, at(k) + 0.5, pz); if (i < step) { const k2 = (i + 1) / step, l = len / step, dy = at(k2) - at(k), m = P(g, alongX ? F.BX(Math.hypot(l, dy), 0.08, 0.08) : F.BX(0.08, 0.08, Math.hypot(l, dy)), railColor, alongX ? px + l / 2 : px, at(k) + 1.0 + dy / 2, alongX ? pz : pz + l / 2); alongX ? (m.rotation.z = Math.atan2(dy, l)) : (m.rotation.x = -Math.atan2(dy, l)); } } } }
  K.put(g, 0, 0, 0, { y: 0 }); const f = (px, pz) => at((alongX ? px - x1 : pz - z1) / len);
  if (alongX) { K.floor(x1, x1 + len, az - w / 2, az + w / 2, f); if (rail) for (const s of [-1, 1]) K.box(x1, x1 + len, az + s * w / 2 - 0.08, az + s * w / 2 + 0.08, 0, top - 0.6, top + arch + 2); } else { K.floor(ax - w / 2, ax + w / 2, z1, z1 + len, f); if (rail) for (const s of [-1, 1]) K.box(ax + s * w / 2 - 0.08, ax + s * w / 2 + 0.08, z1, z1 + len, 0, top - 0.6, top + arch + 2); }
  K.mapShapes.push({ line: [[ax, az], [bx, bz]], w, color });
}

// a market stall you really buy from
export function shopStall(K, x, z, ry, { name, icon = '🍽', c = 0xff5c7a, goods = [], place, w = 3.2, look }) {
  K.put(PROPS.stall({ c, goods, w }), x, z, ry, { c: [w, 1.4] }); const s = Math.sin(ry), q = Math.cos(ry);
  K.npc({ x: x - s * 0.9, z: z - q * 0.9, ry, name, look, r: 0.1 }); K.sign(name, x + s * 0.95, K.groundAt(x, z, 99) + 3.05, z + q * 0.95, ry, w * 0.95, { icon });
  K.zone(x + s * 1.9, z + q * 1.9, 2.0, tx(`Buy at ${name.en}`, `לקנות ב${name.he}`), () => K.api.G.openPlace({ id: `${K.def.id}_st${Math.round(x)}_${Math.round(z)}`, type: 'food', ...place, name, icon, hours: null }));
}
// flags on a string between two points
export function garland(K, a, b, colors = [0xff5c7a, 0xffd34e, 0x4fc3f7, 0x8be08b, 0xb69cff], lit = false) {
  const g = new THREE.Group(), n = Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]) / 0.9), ry = Math.atan2(b[0] - a[0], b[2] - a[2]) + PI / 2;
  for (let i = 0; i < n; i++) { const k = (i + 0.5) / n, x = a[0] + (b[0] - a[0]) * k, z = a[2] + (b[2] - a[2]) * k, y = a[1] + (b[1] - a[1]) * k - Math.sin(k * PI) * 1.1; if (lit) P(g, F.SP(0.13, 8), toon(colors[i % colors.length], { emissive: colors[i % colors.length], emissiveIntensity: 0.8 }), x, y, z); else P(g, new THREE.ConeGeometry(0.26, 0.55, 3).rotateX(PI), colors[i % colors.length], x, y - 0.25, z, ry).scale.z = 0.12; }
  K.put(g, 0, 0, 0, { y: 0 });
}
void stripedTexture;

// cars that drive round a closed road loop and stop for people who cross
export function traffic(K, loop, cars, { speed = 7, r = 9 } = {}) {
  const c = new THREE.CatmullRomCurve3(loop.map(([x, z]) => V(x, 0, z)), true, 'catmullrom', 0.12), len = c.getLength(), up = V(0, 0, 0), tn = V(0, 0, 0);
  cars.forEach((m, i) => { K.add(m); m.userData.k = i / cars.length; m.userData.v = speed; });
  K.tick((dt, t, p) => { const px = p.x - K.root.position.x; for (const m of cars) { const u = m.userData, dx = px - m.position.x, dz = p.z - m.position.z, ahead = dx * Math.sin(m.rotation.y) + dz * Math.cos(m.rotation.y), side = Math.abs(dx * Math.cos(m.rotation.y) - dz * Math.sin(m.rotation.y)); const stop = (ahead > -1 && ahead < r && side < 2.4) || cars.some((o) => { if (o === m) return false; const d = (o.userData.k - u.k + 1) % 1; return d * len < 8; }); u.v += ((stop ? 0 : speed) - u.v) * Math.min(1, dt * 4); u.k = (u.k + (u.v * dt) / len) % 1; c.getPointAt(u.k, up); c.getTangentAt(u.k, tn); m.position.set(up.x, K.h(up.x, up.z) + 0.08, up.z); m.rotation.y = Math.atan2(tn.x, tn.z); } });
}
// a lift that carries you between two levels: [x, z] at the bottom, top = [x, y, z] where you get off
export function lift(K, x, z, topY, { exit, ground, color = 0x7c5cff, labels }) {
  const y0 = K.h(x, z), g = new THREE.Group(); P(g, F.BX(2.6, 0.16, 2.6), color, 0, 0.08, 0); P(g, F.BX(2.6, 0.14, 2.6), color, 0, 3, 0); for (const a of [-1, 1]) { P(g, F.BX(0.06, 2.8, 2.5), toon(0xbfe6ff, { transparent: true, opacity: 0.35, depthWrite: false }), a * 1.25, 1.5, 0); for (const b of [-1, 1]) P(g, F.CY(0.07, 0.07, 3, 8), 0xffffff, a * 1.25, 1.5, b * 1.25); }
  K.add(g); g.position.set(x, y0, z); const go = (up) => K.api.ride({ curve: new THREE.LineCurve3(V(x, up ? y0 : topY, z), V(x, up ? topY : y0, z)), mesh: g, speed: 9, ease: true, anim: 'ground', seatY: 0, offset: [0, 0.16, 0], keepYaw: true, yaw: 0, end: up ? exit : ground, follow: false });
  K.zone(ground[0], ground[1], 2, labels[0], () => go(true)); K.zone(exit[0], exit[1], 1.8, labels[1], () => go(false), { y0: topY - 1.5, y1: topY + 3 });
}
// big animated advertising screen
export function billboard(K, x, y, z, ry, w, h, ads) {
  const c = document.createElement('canvas'); c.width = 512; c.height = Math.round((512 * h) / w); const g = c.getContext('2d'), tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex })); m.position.set(x, y, z); m.rotation.y = ry; K.add(m); let i = 0, a = 9;
  K.tick((dt, t, p) => { if ((a += dt) < (Math.hypot(p.x - K.root.position.x - x, p.z - z) > 120 ? 5 : 0.12)) return; a = 0; i = Math.floor(t / 5) % ads.length; const [txt, c1, c2, icon] = ads[i], H = c.height, q = g.createLinearGradient(0, 0, 512, H); q.addColorStop(0, c1); q.addColorStop(1, c2); g.fillStyle = q; g.fillRect(0, 0, 512, H); for (let k = 0; k < 14; k++) { g.fillStyle = 'rgba(255,255,255,.28)'; g.beginPath(); g.arc((k * 97 + t * 40) % 560 - 20, (k * 61) % H, 6 + (k % 4) * 5, 0, 7); g.fill(); } const s = 1 + Math.sin(t * 3) * 0.05; drawIcon(g, icon, 256, H * 0.36, H * 0.42 * s, '#ffffff', 2.2); g.fillStyle = '#fff'; g.font = `bold ${Math.round(H * 0.17)}px Rubik, Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(L(txt), 256, H * 0.78, 480); tex.needsUpdate = true; });
}
