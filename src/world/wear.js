// Things people put on over their body and hair: glasses, hats and hair pieces, bags, socks, gloves, beards and face marks.
// Hair pieces ask the hairstyle how far it reaches in each direction (K.reach), so a band or a crown always rests on the hair.
// K = the drawing kit made by character.js for one look: A/C add body parts, H/HC add head parts (head units).
import * as THREE from 'three';

const PI = Math.PI, V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), FWD = V(0, 0, 1);
const c01 = (v) => Math.max(0, Math.min(1, v)), sm = (a, b, x) => { const t = c01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const dirOf = (az, el) => { const a = az * PI / 180, e = el * PI / 180; return V(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)); };
const _q = new THREE.Quaternion(), _e = new THREE.Euler();
const turn = (from, to) => { _e.setFromQuaternion(_q.setFromUnitVectors(from, to.clone().normalize())); return [_e.x, _e.y, _e.z]; };
const curveGeo = (pts, r, n = 20, closed = false, rs = 6) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed, 'centripetal'), n, r, rs, closed);
// a tube that swells in the middle and ends in a point
const taper = (pts, r, n = 20, rs = 8) => { const cv = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), g = new THREE.TubeGeometry(cv, n, 1, rs), p = g.attributes.position; for (let i = 0; i <= n; i++) { const c = cv.getPointAt(i / n), k = r * Math.pow(Math.max(0.02, Math.sin(PI * (0.3 + 0.7 * i / n))), 0.8); for (let j = 0; j <= rs; j++) { const q = i * (rs + 1) + j; p.setXYZ(q, c.x + (p.getX(q) - c.x) * k, c.y + (p.getY(q) - c.y) * k, c.z + (p.getZ(q) - c.z) * k); } } g.computeVertexNormals(); return g; };
const starPath = (R, k = 0.45, n = 5) => (s) => { for (let i = 0; i < n * 2; i++) { const a = (i / n) * PI + PI / 2, r = i % 2 ? R * k : R; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } };
const heartPath = (k) => (s) => { s.moveTo(0, -0.9 * k); s.bezierCurveTo(-1.6 * k, 0.1 * k, -0.75 * k, 1.2 * k, 0, 0.4 * k); s.bezierCurveTo(0.75 * k, 1.2 * k, 1.6 * k, 0.1 * k, 0, -0.9 * k); };

// ---------------- glasses ----------------
const sup = (n) => (t) => { const c = Math.cos(t), s = Math.sin(t); return [Math.sign(c) * Math.abs(c) ** (2 / n), Math.sign(s) * Math.abs(s) ** (2 / n)]; };
const LENS = {   // outline in -1..1, x grows towards the ear
  round: (t) => [Math.cos(t), Math.sin(t)], square: (t) => { const [x, y] = sup(5)(t); return [x, y * 0.86]; },
  sun: (t) => { const [x, y] = sup(3.4)(t); return [x * (1 + 0.07 * y), y * 0.84]; },
  cateye: (t) => { const x = Math.cos(t), y = Math.sin(t); return [x * 1.02, y * 0.8 + 0.34 * Math.max(0, x) ** 2 * (y > -0.2 ? 1 : 0.5)]; },
  aviator: (t) => { const x = Math.cos(t), y = Math.sin(t); return [x * (1 + 0.1 * y) + (y < 0 ? 0.1 * y : 0), y > 0 ? y * 0.78 : y * 1.02]; },
  heart: (t) => { const a = t - PI / 2; return [Math.sin(a) ** 3 * 1.08, (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 15.5]; },
  star: (t) => { const k = ((t - PI / 2) / (PI * 2) * 5 % 1 + 1) % 1, m = Math.abs(k - 0.5) * 2, r = 0.62 + 0.56 * m ** 1.4; return [Math.cos(t) * r, Math.sin(t) * r]; },
};
export function glasses(K, item, color) {
  const { H, geo, faceZ, fs, eye, mix, darker } = K, st = LENS[item.style] ? item.style : 'round', dark = ['sun', 'aviator'].includes(st), tint = ['heart', 'star'].includes(st);
  const a = Math.min(0.176, eye.r + 0.05), b = Math.max(0.15, Math.min(0.2, eye.h + 0.022)), y = 0.03, cx = 0.19 * fs(0.03), z = eye.front + 0.03, key = `${st}${a.toFixed(3)}${b.toFixed(3)}`;
  const thin = st === 'aviator' ? 0.0085 : 0.0145;
  for (const s of [-1, 1]) {
    const x = s * cx, yaw = s * 0.16, pts = () => Array.from({ length: 40 }, (_, i) => { const [u, v] = LENS[st]((i / 40) * PI * 2); return V(u * a * s, v * b, 0); });
    H(geo(`glf${key}${s}`, () => curveGeo(pts(), thin, 60, true, 6)), color, x, y, z, 0, yaw, 0, 1, 1, 1, { shiny: true });
    const lens = geo(`gll${key}${s}`, () => { const p = pts().map((q) => new THREE.Vector2(q.x, q.y)); return new THREE.ShapeGeometry(new THREE.Shape(p), 1); });
    if (dark || tint) H(lens, tint ? mix(color, 0x2a1038, 0.35) : 0x17121f, x, y, z - 0.002, 0, yaw, 0, 1, 1, 1, { shiny: true, dsShiny: true });
    else H(lens, 0xdff2ff, x, y, z - 0.002, 0, yaw, 0, 1, 1, 1, { glass: true });
    if (dark) H(geo(`glg${key}${s}`, () => curveGeo([V(-0.55 * a, 0.42 * b, 0), V(-0.2 * a, 0.58 * b, 0), V(0.15 * a, 0.6 * b, 0)], 0.006, 8)), 0x8d84a8, x, y, z + 0.002, 0, yaw, 0);
    // the arm bends round the temple and rests on the ear
    const hx = s * (cx + a * Math.cos(yaw)), hz = z - a * Math.sin(Math.abs(yaw)), ex = s * (0.5 * fs(0) + 0.035);
    H(geo(`gla${key}${K.shape}${s}`, () => curveGeo([V(hx, y + 0.03, hz), V(s * Math.max(Math.abs(hx) + 0.03, 0.47 * fs(0)), y + 0.035, 0.27), V(ex, y + 0.03, 0.08), V(ex, y - 0.01, -0.06)], 0.011, 14)), darker(color, 0.92), 0, 0, 0, 0, 0, 0, 1, 1, 1, { shiny: true });
  }
  const w = cx - a, g = geo(`glb${key}${K.shape}`, () => curveGeo([V(-w - 0.015, 0, 0), V(0, 0.022, 0.006), V(w + 0.015, 0, 0)], 0.011, 8));
  H(g, color, 0, y + 0.03, z + 0.012, 0, 0, 0, 1, 1, 1, { shiny: true });
  if (st === 'aviator') H(geo(`glt${key}`, () => curveGeo([V(-cx, 0, -0.012), V(0, 0.012, 0.004), V(cx, 0, -0.012)], 0.0085, 10)), color, 0, y + b * 0.78, z + 0.004, 0, 0, 0, 1, 1, 1, { shiny: true });
  void faceZ;
}

// ---------------- hats and hair pieces ----------------
export const OVER_HAIR = ['headband', 'bow', 'crown', 'party', 'catears', 'bunnyears', 'flowercrown', 'tiara', 'headphones', 'clips'];
// a band from ear to ear that follows the hair
function band(K, color, { r = 0.03, wide = 1.7, off = 0, from = -94, to = 94, z = 0.13, o = {} } = {}) {
  const n = 18, rad = Array.from({ length: n + 1 }, (_, i) => { const a = (from + (to - from) * i / n) * PI / 180; return K.slab(Math.sin(a), Math.cos(a), z); });
  const soft = rad.map((v, i) => Math.max(v - 0.012, (rad[Math.max(0, i - 1)] + v * 2 + rad[Math.min(n, i + 1)]) / 4) - (i === 0 || i === n ? 0.02 : 0));
  const pts = soft.map((v, i) => { const a = (from + (to - from) * i / n) * PI / 180; return V(Math.sin(a) * (v + off), Math.cos(a) * (v + off), 0); });
  const g = taperEnds(pts, r); K.H(g, color, 0, 0, z, 0, 0, 0, 1, 1, wide, o); g.dispose(); return pts;
}
function taperEnds(pts, r) { const n = 44, cv = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), g = new THREE.TubeGeometry(cv, n, 1, 8), p = g.attributes.position; for (let i = 0; i <= n; i++) { const c = cv.getPointAt(i / n), k = r * Math.sqrt(Math.min(1, Math.min(i, n - i) / 4 + 0.05)); for (let j = 0; j <= 8; j++) { const q = i * 9 + j; p.setXYZ(q, c.x + (p.getX(q) - c.x) * k, c.y + (p.getY(q) - c.y) * k, c.z + (p.getZ(q) - c.z) * k); } } g.computeVertexNormals(); return g; }
const onHair = (K, az, el, lift = 0) => { const d = dirOf(az, el); return d.multiplyScalar(K.reach(d) + lift); };
function flower(K, p, dir, c, size = 1, put = K.H, mid = 0xffd34e) {
  const [rx, ry, rz] = turn(FWD, dir), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), g = K.low();
  for (let i = 0; i < 5; i++) { const a = (i / 5) * PI * 2, o = V(Math.cos(a), Math.sin(a), 0).multiplyScalar(0.034 * size).applyQuaternion(q); put(g, i % 2 ? c : K.mix(c, 0xffffff, 0.16), p.x + o.x, p.y + o.y, p.z + o.z, rx, ry, rz, 0.028 * size, 0.028 * size, 0.013 * size); }
  const o = V(0, 0, 0.011 * size).applyQuaternion(q); put(g, mid, p.x + o.x, p.y + o.y, p.z + o.z, 0, 0, 0, 0.018 * size, 0.018 * size, 0.018 * size);
}
export function hairPiece(K, item, c) {
  const { H, HC, geo, mix, darker, accentOf, shapeGeo, prim: { SPH, CYL, CONE, TOR, RBOX, HEMI } } = K, st = item.style, sh = { shiny: true };
  if (st === 'headband') band(K, c, { r: 0.034 });
  else if (st === 'bow') {
    band(K, darker(c, 0.94), { r: 0.018, wide: 1.4 });
    const p = onHair(K, 34, 52, 0.035), [rx, ry, rz] = turn(FWD, dirOf(26, 34)), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), at = (x, y, z) => V(x, y, z).applyQuaternion(q).add(p);
    const loop = geo('bowloop', () => { const g = new THREE.SphereGeometry(1, 16, 12), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), k = 0.34 + 0.66 * sm(-1, 0.5, x); a.setY(i, a.getY(i) * k); a.setZ(i, a.getZ(i) * (0.6 + 0.4 * k)); } g.computeVertexNormals(); return g; });
    const spin = (r) => { _e.setFromQuaternion(q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(FWD, r))); return [_e.x, _e.y, _e.z]; };
    for (const s of [-1, 1]) { const w = at(s * 0.105, 0.015, 0.012); H(loop, c, w.x, w.y, w.z, ...spin(s > 0 ? 0.22 : PI - 0.22), 0.112, 0.092, 0.045, { cloth: true }); const t = at(s * 0.05, -0.085, 0.004); H(RBOX(), darker(c, 0.9), t.x, t.y, t.z, ...spin(s * 0.4), 0.052, 0.13, 0.02, { cloth: true }); }
    const m = at(0, 0, 0.026); H(SPH(), darker(c, 0.82), m.x, m.y, m.z, rx, ry, rz, 0.036, 0.042, 0.032, { cloth: true });
  } else if (st === 'catears' || st === 'bunnyears') {
    band(K, darker(c, 0.8), { r: 0.02, wide: 1.4 }); const cat = st === 'catears';
    for (const s of [-1, 1]) {
      const p = onHair(K, s * (cat ? 82 : 78), cat ? 50 : 62, -0.02), d = cat ? V(s * 0.42, 1, 0.06) : V(s * 0.2, 1, -0.04), [rx, ry, rz] = turn(UP, d), u = d.clone().normalize();
      if (cat) { const g = geo('catear', () => { const q = new THREE.ConeGeometry(0.15, 0.27, 20, 5), a = q.attributes.position; for (let i = 0; i < a.count; i++) { const k = (a.getY(i) + 0.135) / 0.27, b = 1 + Math.sin(k * PI) * 0.2; a.setX(i, a.getX(i) * b); a.setZ(i, a.getZ(i) * b * 0.42); } q.computeVertexNormals(); return q; }); H(g, c, p.x + u.x * 0.11, p.y + u.y * 0.11, p.z + 0.02, rx, ry, rz, 1, 1, 1, { cloth: true }); H(g, 0xffb3cf, p.x + u.x * 0.105, p.y + u.y * 0.105, p.z + 0.05, rx, ry, rz, 0.64, 0.7, 0.8, { cloth: true }); }
      else { const fold = s > 0; for (const [k, cc, w, zz] of [[1, c, 0.075, 0], [0.8, 0xffb3cf, 0.046, 0.03]]) H(SPH(), cc, p.x + u.x * 0.23, p.y + u.y * 0.23, p.z + 0.02 + zz, rx, ry, rz, w, 0.25 * k, 0.036, { cloth: true }); if (fold) { H(SPH(), c, p.x + 0.12, p.y + 0.45, p.z + 0.04, 0, 0, -1.25, 0.066, 0.11, 0.038, { cloth: true }); } }
    }
  } else if (st === 'flowercrown') {
    const n = 15, cols = [c, mix(c, 0xffffff, 0.55), accentOf(c)]; const ring = Array.from({ length: 30 }, (_, i) => { const az = i * 12; return onHair(K, az, 38 - 9 * Math.cos(az * PI / 180) * -1, 0.004); }), g = curveGeo(ring, 0.016, 60, true, 5); H(g, 0x4f9a5a, 0, 0, 0); g.dispose();
    for (let i = 0; i < n; i++) { const az = (i / n) * 360, el = 38 + 9 * Math.cos(az * PI / 180), p = onHair(K, az, el, 0.024), size = i % 3 === 0 ? 2.1 : 1.6; flower(K, p, dirOf(az, el * 0.8), cols[i % 3], size, H, i % 3 === 1 ? 0xffb347 : 0xffe48a); const q = onHair(K, az + 12, el - 3, 0.014), [rx, ry, rz] = turn(FWD, dirOf(az + 12, el)); H(K.low(), 0x5fb56a, q.x, q.y, q.z, rx, ry, rz + (i % 2 ? 0.7 : -0.7), 0.026, 0.052, 0.01); }
  } else if (st === 'tiara' || st === 'crown') {
    if (st === 'tiara') {
      const pts = Array.from({ length: 21 }, (_, i) => onHair(K, -80 + i * 8, 50, 0.01)), g = curveGeo(pts, 0.014, 50, false, 6); H(g, c, 0, 0, 0, 0, 0, 0, 1, 1, 1, sh); g.dispose();
      for (let i = -4; i <= 4; i++) { const h = 0.17 - Math.abs(i) * 0.026, p = onHair(K, i * 15, 50, 0.012), jewel = [0x7fdcff, 0xff8fc4, 0xffffff][Math.abs(i) % 3]; H(CONE(0.03, 1, 8), c, p.x, p.y + h * 0.5, p.z - 0.01, -0.12, 0, 0, 1, h, 0.6, sh); H(SPH(), jewel, p.x, p.y + h + 0.008, p.z - 0.02 - h * 0.06, 0, 0, 0, 0.022, 0.026, 0.022, sh); if (i % 2 === 0) H(SPH(), jewel, p.x, p.y + 0.028, p.z + 0.012, 0, 0, 0, 0.02, 0.026, 0.014, sh); }
    } else {   // the crown stands on the hair, wherever the hair is highest under its rim
      const y = Math.max(...Array.from({ length: 12 }, (_, i) => K.top(Math.sin(i * PI / 6) * 0.33, Math.cos(i * PI / 6) * 0.33 - 0.02))) - 0.03;
      H(CYL(0.37, 0.34, 0.19, 28, true), c, 0, y + 0.095, -0.02, 0, 0, 0, 1, 1, 1, { dsShiny: true }); for (const [yy, r] of [[0.01, 0.342], [0.18, 0.37]]) H(TOR(r, 0.016, PI * 2, 6, 30), c, 0, y + yy, -0.02, PI / 2, 0, 0, 1, 1, 1, sh);
      H(CYL(0.325, 0.325, 0.05, 24), 0xb3263e, 0, y + 0.03, -0.02, 0, 0, 0, 1, 1, 1, { cloth: true });
      for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2, x = Math.sin(a), z = Math.cos(a); H(CONE(0.062, 0.17, 10), c, x * 0.375, y + 0.26, z * 0.375 - 0.02, 0, 0, 0, 1, 1, 1, sh); H(SPH(), 0xfff3c4, x * 0.375, y + 0.35, z * 0.375 - 0.02, 0, 0, 0, 0.026, 0.026, 0.026, sh); H(SPH(), [0xe8384f, 0x3fb6ff, 0x6aca5a][i % 3], x * 0.362, y + 0.095, z * 0.362 - 0.02, 0, 0, 0, 0.034, 0.034, 0.034, sh); }
    }
  } else if (st === 'headphones') {
    const pts = band(K, darker(c, 0.85), { r: 0.026, wide: 1.6, off: 0.016 });
    for (const s of [-1, 1]) { const x = s * Math.max(0.56, K.reach(dirOf(s * 84, -3)) + 0.015), e = pts[s < 0 ? 0 : pts.length - 1]; void e; H(CYL(0.125, 0.135, 0.075, 24), 0x3a3450, x, -0.03, 0.06, 0, 0, PI / 2, 1, 1, 1, { cloth: true }); H(CYL(0.12, 0.12, 0.05, 24), c, x + s * 0.05, -0.03, 0.06, 0, 0, PI / 2, 1, 1, 1, sh); H(CYL(0.066, 0.066, 0.012, 20), mix(c, 0xffffff, 0.6), x + s * 0.078, -0.03, 0.06, 0, 0, PI / 2, 1, 1, 1, sh); }
  } else if (st === 'clips') {
    const forms = [['clipstar', starPath(0.09)], ['clipheart', heartPath(0.06)]];
    for (const [i, [az, el]] of [[52, 40], [62, 25]].entries()) { const p = onHair(K, az, el, 0.004), [rx, ry, rz] = turn(FWD, dirOf(az, el)); H(shapeGeo(forms[i][0], forms[i][1], 0.022), i ? accentOf(c) : c, p.x, p.y, p.z, rx, ry, rz, 1, 1, 1, sh); }
    const p = onHair(K, -56, 34, 0.008), [rx, ry, rz] = turn(FWD, dirOf(-56, 34)); H(RBOX(), c, p.x, p.y, p.z, rx, ry, rz - 0.5, 0.16, 0.03, 0.02, sh); H(RBOX(), mix(c, 0xffffff, 0.45), p.x, p.y - 0.045, p.z + 0.004, rx, ry, rz - 0.5, 0.13, 0.026, 0.02, sh);
  } else if (st === 'cowboy') {
    const brim = geo('cowbrim', () => { const p = [], ix = [], n = 40, m = 6, R = n + 1; for (let l = 0; l < 2; l++) for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const a = (i / n) * PI * 2, k = j / m, r = 0.5 + k * (0.42 + 0.08 * Math.abs(Math.cos(a))), side = Math.sin(a) ** 2; p.push(Math.sin(a) * r * (1 - 0.1 * side * k), 0.02 + 0.24 * side * k * k - 0.07 * (1 - side) * k * k - l * 0.022, Math.cos(a) * r); } const L = R * (m + 1); for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * R + i, b = a + R; ix.push(a, b, a + 1, a + 1, b, b + 1, a + L, a + 1 + L, b + L, a + 1 + L, b + 1 + L, b + L); } for (let i = 0; i < n; i++) { const a = m * R + i; ix.push(a, a + L, a + 1, a + 1, a + L, a + 1 + L); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; });
    const dome = geo('cowdome', () => { const g = new THREE.SphereGeometry(1, 30, 16, 0, PI * 2, 0, PI / 2), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i), dent = Math.exp(-((x / 0.22) ** 2)) * sm(0.45, 1, y) * 0.24; a.setXYZ(i, x * (1 - 0.16 * sm(0.4, 1, y) * sm(0, 0.8, z)), Math.pow(y, 0.62) - dent, z); } g.computeVertexNormals(); return g; });
    H(brim, darker(c, 0.93), 0, 0.24, -0.02, -0.1, 0, 0, 1, 1, 1, { cloth: true, ds: true }); HC(dome, item, c, 0, 0.24, -0.02, -0.1, 0, 0, 0.555, 0.5, 0.57); H(CYL(0.562, 0.568, 0.07, 32, true), darker(c, 0.45), 0, 0.285, -0.025, -0.1, 0, 0, 1, 1, 1.02, { cloth: true, ds: true }); H(shapeGeo('cowstar', starPath(0.05), 0.014), 0xffd34e, 0, 0.342, 0.56, -0.12, 0, 0, 1, 1, 1, sh);
  } else if (st === 'bandana') {
    HC(HEMI(), item, c, 0, 0.16, -0.015, -0.16, 0, 0, 0.562, 0.43, 0.565); H(TOR(0.561, 0.018, PI * 2, 6, 36), darker(c, 0.86), 0, 0.165, -0.015, PI / 2 - 0.16, 0, 0, 1, 1.005, 1, { cloth: true });
    H(SPH(), darker(c, 0.9), 0, 0.07, -0.6, 0, 0, 0, 0.055, 0.05, 0.045, { cloth: true }); for (const s of [-1, 1]) HC(RBOX(), item, c, s * 0.07, -0.05, -0.62, 0.15, 0, s * 0.45, 0.085, 0.24, 0.022);
  } else if (st === 'party') {
    const y = K.top(0, -0.02) - 0.06; H(CONE(0.25, 0.58, 24), c, 0, y + 0.29, -0.02, -0.04); for (let i = 0; i < 12; i++) { const a = i * 2.2, k = i / 13; H(K.low(), [0xffd34e, 0xffffff, 0x3fb6ff][i % 3], Math.sin(a) * 0.245 * (1 - k), y + 0.03 + k * 0.56, Math.cos(a) * 0.245 * (1 - k) - 0.02, 0, 0, 0, 0.032, 0.032, 0.032); }
    for (let i = 0; i < 18; i++) { const a = (i / 18) * PI * 2; H(K.low(), i % 2 ? 0xffffff : 0xffe48a, Math.sin(a) * 0.25, y + 0.01, Math.cos(a) * 0.25 - 0.02, 0, 0, 0, 0.04, 0.03, 0.04); } H(K.low(), 0xffd34e, 0, y + 0.59, -0.045, 0, 0, 0, 0.08, 0.08, 0.08);
  } else return false;
  return true;
}

// ---------------- bags ----------------
// g = how thick the clothes under the strap are
export function carry(K, item, c, g) {
  const { A, C, geo, mix, darker, accentOf, shapeGeo, sf, prim: { SPH, CYL, TOR, RBOX } } = K, st = item.style, cl = { cloth: true }, gk = g.toFixed(2), trim = darker(c, 0.72);
  const straps = (col) => { const s0 = geo('bpstrap' + gk, () => curveGeo([V(0.082, 0.1, -sf(0.082, 0.1, g) - 0.01), V(0.112, 0.15, 0), V(0.105, 0.2, sf(0.105, 0.2, g) + 0.004), V(0.1, 0.3, sf(0.1, 0.3, g) + 0.004), V(0.096, 0.39, sf(0.09, 0.39, g) + 0.006), V(0.092, 0.455 + (g - 1.1) * 0.06, 0.005), V(0.085, 0.4, -sf(0.085, 0.4, g) - 0.01)].map((p, i) => (i === 1 ? V(Math.max(0.112, 0.146 * g), 0.13, -0.01) : p)), 0.0125, 40, false, 6)); for (const s of [-1, 1]) A('spine', s > 0 ? s0 : geo('bpstrapL' + gk, () => { const q = s0.clone().scale(-1, 1, 1), ix = q.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } q.computeVertexNormals(); return q; }), col, 0, 0, 0, 0, 0, 0, 1, 1, 1, cl); };
  const bz = -sf(0, 0.25, g);
  const across = (col, r = 0.007) => A('spine', geo('across' + gk + r, () => { const p = [], at = (k) => [-0.094 + 0.25 * k, 0.452 - 0.47 * k]; for (let i = 0; i <= 8; i++) { const [x, y] = at(i / 8); p.push(V(x, y, i === 0 ? 0.03 : sf(x * 0.94, y, g) + 0.006)); } for (let i = 8; i >= 0; i--) { const [x, y] = at(i / 8); p.push(V(x, y, i === 0 ? -0.03 : -sf(x * 0.94, y, g) - 0.006)); } return curveGeo(p, r, 60, true, 5); }), col, 0, 0, 0, 0, 0, 0, 1, 1, 1, cl);
  if (st === 'backpack') {
    C('spine', RBOX(), item, c, 0, 0.23, bz - 0.055, 0, 0, 0, 0.27, 0.32, 0.12); C('spine', RBOX(), item, darker(c, 0.86), 0, 0.15, bz - 0.12, 0, 0, 0, 0.2, 0.13, 0.05); A('spine', RBOX(), darker(c, 0.6), 0, 0.33, bz - 0.103, 0.1, 0, 0, 0.2, 0.008, 0.022); A('spine', RBOX(), 0xe8c766, 0, 0.2, bz - 0.146, 0, 0, 0, 0.03, 0.018, 0.008, { shiny: true }); A('spine', TOR(0.035, 0.007, PI, 6, 14), trim, 0, 0.385, bz - 0.05); straps(trim);
  } else if (st === 'bearpack') {
    const z = bz - 0.085, lt = mix(c, 0xffffff, 0.6); A('spine', SPH(), c, 0, 0.18, z, 0, 0, 0, 0.12, 0.13, 0.08, cl); A('spine', SPH(), c, 0, 0.335, z, 0, 0, 0, 0.1, 0.088, 0.075, cl); for (const s of [-1, 1]) { A('spine', SPH(), c, s * 0.075, 0.41, z, 0, 0, 0, 0.034, 0.034, 0.02, cl); A('spine', SPH(), lt, s * 0.075, 0.41, z - 0.012, 0, 0, 0, 0.02, 0.02, 0.012, cl); A('spine', SPH(), c, s * 0.115, 0.2, z - 0.02, 0, 0, s * 0.6, 0.034, 0.06, 0.034, cl); A('spine', SPH(), 0x221a30, s * 0.036, 0.35, z - 0.07, 0, 0, 0, 0.011, 0.013, 0.008, { shiny: true }); A('spine', SPH(), c, s * 0.07, 0.075, z - 0.03, 0, 0, 0, 0.042, 0.035, 0.045, cl); } A('spine', SPH(), lt, 0, 0.315, z - 0.062, 0, 0, 0, 0.042, 0.032, 0.024, cl); A('spine', SPH(), 0x221a30, 0, 0.327, z - 0.084, 0, 0, 0, 0.013, 0.01, 0.008, { shiny: true }); A('spine', SPH(), lt, 0, 0.17, z - 0.05, 0, 0, 0, 0.075, 0.085, 0.036, cl); straps(darker(c, 0.8));
  } else if (st === 'wings') {
    const lobe = (k, f) => shapeGeo('wing' + k, f, 0.012), up = (q) => (s) => { s.moveTo(0, 0); s.bezierCurveTo(0.05 * q, 0.2 * q, 0.2 * q, 0.34 * q, 0.34 * q, 0.31 * q); s.bezierCurveTo(0.42 * q, 0.28 * q, 0.36 * q, 0.05 * q, 0, 0); }, dn = (q) => (s) => { s.moveTo(0, 0); s.bezierCurveTo(0.16 * q, 0.03 * q, 0.29 * q, -0.06 * q, 0.25 * q, -0.17 * q); s.bezierCurveTo(0.2 * q, -0.27 * q, 0.05 * q, -0.14 * q, 0, 0); };
    for (const s of [-1, 1]) for (const [k, f] of [['u', up], ['d', dn]]) for (const [q, col, o] of [[1, c, 0], [0.76, mix(c, 0xffffff, 0.5), 0.007], [0.42, accentOf(c), 0.013]]) for (const face of o ? [-1, 1] : [1]) A('spine', lobe(k + q, f(q)), col, s * (0.012 + (1 - q) * 0.035), (k === 'u' ? 0.3 : 0.28) + (1 - q) * (k === 'u' ? 0.05 : -0.02), bz - 0.028 + face * o, 0, s > 0 ? 0.42 : PI - 0.42, 0, 1, 1, 0.8, { shiny: true });
    A('spine', RBOX(), mix(c, 0xffffff, 0.4), 0, 0.28, bz - 0.022, 0, 0, 0, 0.04, 0.12, 0.03, cl); straps(mix(c, 0xffffff, 0.4));
  } else if (st === 'handbag') {
    const y = -0.245, x = 0.035; C('ha1', geo('hbag', () => { const q = new THREE.BoxGeometry(1, 1, 1, 6, 6, 6), a = q.attributes.position; for (let i = 0; i < a.count; i++) { const v = V(a.getX(i), a.getY(i), a.getZ(i)), n = v.clone().normalize().multiplyScalar(0.62); v.lerp(n, 0.35); const k = 1 - 0.16 * (v.y + 0.5); a.setXYZ(i, v.x * k, v.y, v.z * k); } q.computeVertexNormals(); return q; }), item, c, x, y, 0, 0, 0, 0, 0.09, 0.15, 0.21); for (const s of [-1, 1]) A('ha1', TOR(0.05, 0.0065, PI, 6, 18), trim, x + s * 0.02, y + 0.062, 0, 0, PI / 2, 0, 1, 1.5, 1, { shiny: true }); A('ha1', RBOX(), 0xe8c766, x + 0.047, y + 0.02, 0, 0, 0, 0, 0.008, 0.026, 0.034, { shiny: true });
  } else if (st === 'crossbody' || st === 'heartbag') {
    across(trim); const x = 0.146 * g + 0.018, z = 0.045;
    if (st === 'heartbag') { A('spine', shapeGeo('hrtbag', heartPath(0.062), 0.05), c, x + 0.02, -0.02, z, 0, PI / 2 - 0.35, 0, 1, 1, 1, { shiny: true }); A('spine', SPH(), 0xe8c766, x + 0.058, 0.015, z + 0.006, 0, 0, 0, 0.01, 0.01, 0.01, { shiny: true }); }
    else { C('spine', RBOX(), item, c, x + 0.01, -0.02, z, 0, 0.3, 0, 0.055, 0.12, 0.16); C('spine', RBOX(), item, darker(c, 0.86), x + 0.026, 0.005, z + 0.004, 0, 0.3, 0, 0.034, 0.075, 0.163); A('spine', RBOX(), 0xe8c766, x + 0.048, -0.025, z + 0.012, 0, 0.3, 0, 0.008, 0.016, 0.028, { shiny: true }); }
  } else if (st === 'tote') {
    const x = 0.085 + (g - 1.1) * 0.1; C('sh1', RBOX(), item, c, x, -0.33, -0.01, 0, 0, 0, 0.055, 0.25, 0.25); A('sh1', RBOX(), darker(c, 0.82), x, -0.212, -0.01, 0, 0, 0, 0.05, 0.018, 0.235, cl); for (const s of [-1, 1]) A('sh1', geo('totestrap' + gk + s, () => curveGeo([V(x + s * 0.012, -0.21, 0.07), V(x - 0.005, -0.06, 0.062 * g), V(0.0, 0.052 + (g - 1.1) * 0.05, 0.012 * s), V(x - 0.005, -0.06, -0.068 * g), V(x + s * 0.012, -0.21, -0.09)], 0.0075, 26, false, 6)), darker(c, 0.82), 0, 0, 0, 0, 0, 0, 1, 1, 1, cl);
  } else if (st === 'fannypack') {
    A('spine', geo('fanny' + gk, () => curveGeo(Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * PI * 2, r = 0.153 * g + 0.004; return V(Math.sin(a) * r, 0.035, Math.cos(a) * r * 0.72); }), 0.011, 48, true, 6)), trim, 0, 0, 0, 0, 0, 0, 1, 1, 1, cl);
    const z = 0.153 * g * 0.72 + 0.022; C('spine', RBOX(), item, c, 0.03, 0.02, z, 0.05, 0.12, 0, 0.17, 0.09, 0.06); A('spine', RBOX(), darker(c, 0.6), 0.036, 0.038, z + 0.031, 0.05, 0.12, 0, 0.12, 0.007, 0.006); A('spine', SPH(), 0xe8c766, 0.09, 0.037, z + 0.03, 0, 0, 0, 0.009, 0.009, 0.007, { shiny: true });
  }
}

// ---------------- beards ----------------
export function beard(K, kind, color, skin) {
  if (!kind || kind === 'none') return;
  const { H, geo, shape, fs, sy, mix, darker } = K, short = kind === 'stubble';
  if (kind === 'mustache' || kind === 'curled') {
    const z = K.faceZ(shape, 0, -0.14);
    const line = kind === 'curled' ? [[0.006, 0.012, 0.02], [0.05, -0.002, 0.022], [0.1, -0.012, 0.004], [0.15, 0.012, -0.022], [0.155, 0.045, -0.03], [0.128, 0.046, -0.014]] : [[0.004, 0.012, 0.02], [0.045, 0.004, 0.022], [0.085, -0.016, 0.006], [0.115, -0.042, -0.014]];
    for (const s of [-1, 1]) H(geo('must' + kind + s, () => taper(line.map(([x, y, q]) => V(x * s, y, q)), kind === 'curled' ? 0.022 : 0.031)), color, 0, -0.135, z, 0, 0, 0, 1, 1, 1);
    return;
  }
  // a shell over the jaw: thick in the middle of the beard, melting into the skin at its edge, open around the mouth
  const g = geo(`beard${kind}${shape}`, () => {
    const nu = 64, nv = 34, p = [], uv = [], ix = [], keep = [], R = nu + 1, goat = kind === 'goatee', thick = { stubble: 0.006, short: 0.03, goatee: 0.04, full: 0.05 }[kind];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const az = (i / nu * 2 - 1) * 1.62, el = 0.12 - (j / nv) * 1.5, y0 = Math.sin(el) * 0.5, a = Math.abs(az), x0 = Math.sin(az) * Math.cos(el) * 0.5;
      const line = goat ? -0.12 : -0.235 + 0.27 * sm(0.62, 1.4, a), edge = goat ? sm(0.15, 0.1, Math.abs(x0)) : sm(1.62, 1.42, a);
      let m = sm(line + 0.02, line - 0.04, y0) * edge; if (!goat) m = Math.max(m, sm(-0.115, -0.145, y0) * sm(0.165, 0.12, Math.abs(x0)) * 0.8 * (y0 > -0.3 ? 1 : 0));   // cheeks stay clean, the moustache joins the beard
      m *= sm(0.75, 1.25, Math.hypot(x0 / 0.1, (y0 + 0.205) / 0.056));
      const tuft = 0.75 + 0.25 * Math.sin(az * 46 + Math.sin(el * 9) * 1.5), r = 1 + ((m > 0 ? -0.012 + (thick * 2 * tuft + 0.012) * Math.sqrt(m) : -0.02));
      const yy = y0 * sy, xx = x0 * fs(y0), zz = Math.cos(az) * Math.cos(el) * 0.5 * 0.95, drop = kind === 'full' ? 0.1 * sm(-0.28, -0.5, y0) * m : goat ? 0.05 * sm(-0.3, -0.48, y0) * m : 0;
      p.push(xx * r, yy * r - drop, zz * r + (kind === 'full' || goat ? 0.03 * sm(-0.3, -0.46, y0) * m : 0)); uv.push(0.3, 0.82 + 0.26 * tuft); keep.push(m > 0.02);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * R + i, b = a + R; if (keep[a] || keep[a + 1] || keep[b] || keep[b + 1]) ix.push(a, b, a + 1, a + 1, b, b + 1); }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); q.setIndex(ix); q.computeVertexNormals(); return q;
  });
  const cc = new THREE.Color(short ? mix(skin, color, 0.42) : darker(color, 0.96));
  H(g, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, { hair: !short, fn: (x, y, z, c, i, q) => c.copy(cc).multiplyScalar(short ? 1 : q.attributes.uv.getY(i)) });
}

// ---------------- painted and glued-on face marks ----------------
export function faceMark(K, mark, c) {
  const { H, shapeGeo, geo, mix, accentOf } = K, at = (x, y) => [x * K.fs(y), y, K.faceZ(K.shape, x * K.fs(y), y)], stick = (g, col, x, y, s = 1, rz = 0, up = 0) => { const p = at(x, y); H(g, col, p[0], p[1], p[2] - 0.006 + up, 0, x * 1.9, rz, s, s, 1); };
  if (mark === 'butterfly') { for (const s of [-1, 1]) { stick(shapeGeo('bf1', (q) => { q.moveTo(0, 0); q.bezierCurveTo(0.03, 0.06, 0.085, 0.065, 0.08, 0.025); q.bezierCurveTo(0.075, 0.0, 0.03, -0.004, 0, 0); }, 0.01), c, 0.265, -0.125, s * 1.45, 0, 0); stick(shapeGeo('bf2', (q) => { q.moveTo(0, 0); q.bezierCurveTo(0.04, 0.0, 0.062, -0.03, 0.045, -0.05); q.bezierCurveTo(0.02, -0.06, 0.004, -0.03, 0, 0); }, 0.01), mix(c, 0xffffff, 0.4), 0.265, -0.125, s * 1.45, 0, 0); } }
  else if (mark === 'flower') { for (let i = 0; i < 5; i++) { const a = (i / 5) * PI * 2; stick(geo('petal', () => new THREE.SphereGeometry(0.024, 8, 6).scale(1, 1, 0.35)), mix(c, 0xffffff, 0.25), 0.265 + Math.cos(a) * 0.036, -0.12 + Math.sin(a) * 0.036, 1.4, 0, 0.002); } stick(geo('petal', () => new THREE.SphereGeometry(0.024, 8, 6).scale(1, 1, 0.35)), 0xffd34e, 0.265, -0.12, 1.1, 0, 0.008); }
  else if (mark === 'rainbow') [0xff5c6c, 0xffc845, 0x4fc97a, 0x4aa8ff].forEach((col, i) => stick(geo('rb' + i, () => new THREE.TorusGeometry(0.075 - i * 0.0145, 0.0078, 5, 18, PI)), col, 0.265, -0.155, 1.35, 0, 0.004));
  else if (mark === 'whiskers') { for (const s of [-1, 1]) for (let k = 0; k < 3; k++) stick(geo('whisk', () => new THREE.CapsuleGeometry(0.007, 0.12, 3, 6).rotateZ(PI / 2)), 0x3a2a3a, s * 0.29, -0.07 - k * 0.04, 1, s * (0.22 - k * 0.2) * 1, 0.004); const z = K.faceZ(K.shape, 0, -0.08); H(shapeGeo('catnose', heartPath(0.026), 0.016), 0xff7fa0, 0, -0.08, z + 0.004); }
  else if (mark === 'gems') for (const s of [-1, 1]) for (let k = 0; k < 4; k++) stick(geo('gem', () => new THREE.SphereGeometry(0.014, 8, 6)), [c, 0xffffff, accentOf(c), 0xffffff][k], s * (0.2 + k * 0.045), -0.135 + k * k * 0.009, 1 - k * 0.12, 0, 0.004);
  else if (mark === 'stars') [[0.21, -0.14, 0.85], [0.285, -0.105, 1.15], [0.335, -0.165, 0.7]].forEach(([x, y, k], i) => { for (const s of [-1, 1]) stick(shapeGeo('mstar', starPath(0.042), 0.01), i === 1 ? 0xffd34e : mix(c, 0xffffff, 0.2), s * x, y, k, i * 0.4); });
  else if (mark === 'hearts') for (const s of [-1, 1]) [[0.25, -0.14, 1.35], [0.335, -0.1, 0.85]].forEach(([x, y, k]) => stick(shapeGeo('mheart', heartPath(0.034), 0.01), 0xff5c8a, s * x, y, k, s * 0.15));
  else return false;
  return true;
}

// ---------------- socks and hands ----------------
export const SOCK_TOP = { ankle: -0.7, crew: -0.6, knee: -0.44, thigh: -0.24, tights: 0.05, legwarmer: -0.45 };
export { flower, starPath, heartPath, curveGeo, turn };
