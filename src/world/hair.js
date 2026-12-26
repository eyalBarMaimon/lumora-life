// Sculpted hair: a grooved scalp cap that follows a real hairline, and tapered locks swept along curves.
// Everything is authored in head units (head radius 0.5, face towards +z). uv.x = root..tip (0..1), uv.y = tone (light and dark strands).
import * as THREE from 'three';
import { Q } from './mats.js';

const D = Math.PI / 180, V = (x, y, z) => new THREE.Vector3(x, y, z);
const c01 = (v) => Math.max(0, Math.min(1, v)), sm = (a, b, x) => { const t = c01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const rnd = (i) => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };   // the same style always grows the same way
// a point over the scalp: azimuth (0 = face, 90 = left ear, 180 = back), elevation and distance from the head's centre
const S = (az, el, r = 0.55) => V(Math.sin(az * D) * Math.cos(el * D) * r, Math.sin(el * D) * r, Math.cos(az * D) * Math.cos(el * D) * r * (Math.abs(az) < 90 ? 0.97 : 1.02));
const LINE = [[0, 42], [30, 41], [48, 33], [62, 17], [74, 0], [84, 4], [96, 10], [108, 0], [122, -20], [145, -31], [180, -34]];
function hairline(az, line = LINE) { const a = Math.abs(az); for (let i = 1; i < line.length; i++) if (a <= line[i][0]) { const [a0, e0] = line[i - 1], [a1, e1] = line[i]; return lerp(e0, e1, sm(a0, a1, a)); } return line[line.length - 1][1]; }

class Sculpt {
  constructor() { this.p = []; this.n = []; this.u = []; this.i = []; }
  get count() { return this.p.length / 3; }
  vert(p, n, u, v) { this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.u.push(u, v); }
  // a tapered strand along a smooth curve; w = half width, t = half thickness, both may be functions of 0..1
  lock(pts, w, t, { seg = 10, round = 7, tone = 1, from = 0, to = 1, up = null, centre = null, blunt = 0, cone = false } = {}) {
    if (Q.level === 'low') { seg = Math.max(5, Math.round(seg * 0.65)); round = 5; }
    const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), base = this.count, N = V(), Bn = V(), nn = V(), pp = V();
    const prof = (k) => (cone ? Math.pow(1 - k * 0.97, 0.8) : 1) * Math.pow(Math.sin(Math.PI * lerp(cone ? 0.42 : 0.2, cone ? 0.55 : blunt ? 0.5 + 0.44 * (1 - blunt) : 0.985, k)), 0.75);
    for (let s = 0; s <= seg; s++) {
      const k = s / seg, c = curve.getPoint(k), T = curve.getTangent(k);
      if (up) N.copy(up); else if (centre) N.subVectors(c, centre); else N.set(c.x, c.y * (0.45 + 0.55 * sm(-0.1, 0.25, c.y)), c.z + 0.02);
      N.addScaledVector(T, -N.dot(T)); if (N.lengthSq() < 1e-6) N.set(0, 0, 1); N.normalize(); Bn.crossVectors(T, N).normalize();
      const f = prof(k), W = (typeof w === 'function' ? w(k) : w) * f, H = (typeof t === 'function' ? t(k) : t) * Math.max(0.35, f) * (k > 0.97 && !blunt ? 0.2 : 1);
      for (let r = 0; r <= round; r++) {
        const a = (r / round) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
        pp.copy(c).addScaledVector(Bn, ca * W).addScaledVector(N, sa * H);
        nn.set(0, 0, 0).addScaledVector(Bn, ca / Math.max(W, 0.004)).addScaledVector(N, sa / Math.max(H, 0.004)).normalize();
        this.vert(pp, nn, lerp(from, to, k), tone * (0.86 + 0.14 * c01(sa + 0.35)));   // the edge of each strand is a little darker, so strands read from afar
      }
    }
    const R = round + 1; for (let s = 0; s < seg; s++) for (let r = 0; r < round; r++) { const a = base + s * R + r, b = a + R; this.i.push(a, b, a + 1, a + 1, b, b + 1); }
    if (blunt) { const c = curve.getPoint(1), T = curve.getTangent(1), m = this.count; this.vert(c, T, to, tone * 0.8); const o = base + seg * R; for (let r = 0; r < round; r++) this.i.push(o + r + 1, o + r, m); }
    return this;
  }
  // a closed grid surface from a function (u, v) -> [point, tone, along]
  grid(nu, nv, f, wrap = true) {
    const base = this.count, pts = [], ex = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const [p, tone, al] = f(i / nu, j / nv); pts.push(p); ex.push([al, tone]); }
    const R = nu + 1, nor = pts.map(() => V()), a = V(), b = V();
    const tri = (x, y, z) => { a.subVectors(pts[y], pts[x]); b.subVectors(pts[z], pts[x]); a.cross(b); nor[x].add(a); nor[y].add(a); nor[z].add(a); this.i.push(base + x, base + y, base + z); };
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const q = j * R + i; tri(q, q + R, q + 1); tri(q + 1, q + R, q + R + 1); }
    for (let j = 0; j <= nv; j++) if (wrap) { const q = nor[j * R], z = nor[j * R + nu]; q.add(z); z.copy(q); }
    const pole = V(); for (let i = 0; i <= nu; i++) pole.add(nor[i]); for (let i = 0; i <= nu; i++) nor[i].copy(pole);
    pts.forEach((p, k) => this.vert(p, nor[k].normalize(), ex[k][0], ex[k][1]));
    return this;
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.setIndex(this.i); return g;
  }
}

// ---------------- pieces ----------------
// the scalp: strands are combed towards `gather` (the crown by default, or the hair tie)
function cap(H, { vol = 0.05, groove = 0.009, lines = 22, gather = V(0, 0.92, -0.4), part = null, line = LINE, top = 0, end = 0.12 } = {}) {
  const G = gather.clone().normalize(), X = V(1, 0, 0), Y = V().crossVectors(G, X).normalize(); X.crossVectors(Y, G).normalize();
  H.grid(Q.level === 'low' ? 36 : 60, Q.level === 'low' ? 10 : 16, (u, v) => {
    const az = -180 + u * 360, k = Math.pow(v, 0.92), el = lerp(90, hairline(az, line), k), d = S(az, el, 1);
    const ang = Math.atan2(d.dot(X), d.dot(Y)), near = c01(1 - d.dot(G));
    const g = (Math.sin(ang * lines) * 0.65 + Math.sin(ang * lines * 1.7 + 1.3) * 0.35) * sm(0.02, 0.25, near);
    let r = 0.5 + 0.007 + vol * sm(0, 0.26, 1 - k) + groove * g * sm(0, 0.12, 1 - k) + top * sm(0.45, 1, d.y);
    let tone = 0.93 + 0.09 * g - 0.12 * sm(0.86, 1, k);
    if (part != null) { const w = Math.abs(d.x - part) / 0.05; if (w < 1 && d.z > -0.25) { const c = (1 - w * w) * sm(-0.25, 0, d.z); r -= vol * 0.72 * c; tone -= 0.22 * c; } }
    return [S(az, el, r), tone, end * k];
  });
}
// hair combed down from the crown all round the back, hanging to `len` below the ears
function fall(H, { len = 1.1, flare = 0.06, kind = 'straight', from = 82, n = 17, w = 0.13, blunt = 0, front = false, vol = 0.055, inward = 0, seed = 0 } = {}) {
  const amp = kind === 'wave' ? 0.05 : kind === 'curl' ? 0.052 : 0.008, freq = kind === 'curl' ? 21 : 8.5, yE = 0.12 - len;
  for (let layer = 0; layer < 2; layer++) for (let i = 0; i < n - layer; i++) {
    const s = (i + 0.5 * layer) / (n - 1), a = from + s * (360 - from * 2), side = Math.sin(a * D), back = -Math.cos(a * D), id = i + layer * 40 + seed, ph = kind === 'wave' ? a * 0.035 + rnd(id) * 0.9 + layer * 1.6 : rnd(id) * 6.28;
    const R = 0.5 + vol + (layer ? 0.022 : 0), end = yE + rnd(id + 7) * (blunt ? 0.02 : 0.13) * Math.min(1, len) + (layer ? 0.04 : 0);
    const pts = [S(a, 86, R - 0.03), S(a, 68, R - 0.012), S(a, 48, R - 0.002), S(a, 28, R + 0.006), S(a, 12, R + 0.01)], steps = kind === 'straight' ? Math.max(2, Math.ceil(len * 4)) : Math.max(3, Math.ceil(len * (kind === 'curl' ? 16 : 7)));
    const edge = Math.min(i, n - 1 - layer - i), drape = front && edge < 2 - layer;   // the two front strands rest on the chest
    for (let j = 1; j <= steps; j++) {
      const y = lerp(0.02, end, j / steps), q = j / steps, low = sm(-0.22, -0.55, y);
      let x = side * lerp(R + 0.012, 0.43 + flare * 1.6, low) + side * flare * q * 0.6, z = -back * lerp(R + 0.012, 0.42, low);
      if (drape) { const o = edge * 2 + layer; z = lerp(z, 0.31 - o * 0.035, sm(0.05, -0.45, y)); x = lerp(x, Math.sign(side) * (0.3 + o * 0.075), low); } else z = lerp(z, Math.min(z, -0.3 - 0.1 * back) - flare * q, low);
      if (inward) { const c = sm(0.55, 1, q) * inward; x *= 1 - c * 0.2; z *= 1 - c * 0.2; }
      const wv = sm(0.05, 0.4, q) * amp; x += Math.cos(y * freq + ph) * wv * (0.5 + Math.abs(back)); z += Math.sin(y * freq + ph) * wv * (kind === 'curl' ? 1 : 0.35);
      pts.push(V(x, y, z));
    }
    H.lock(pts, (k) => w * (kind === 'curl' ? 0.5 : 1) * (0.3 + 0.7 * sm(0, 0.3 / Math.max(0.6, len), k)) * (1 + rnd(id + 3) * 0.25), kind === 'curl' ? 0.056 : kind === 'wave' ? 0.045 : 0.036, { seg: Math.min(34, 6 + steps * (kind === 'straight' ? 1 : 2)), tone: 0.9 + rnd(id + 1) * 0.14, blunt });
  }
}
const fringe = (H, { low = 22, spread = 52, n = 8, w = 0.095, tilt = 0, vol = 0.062 } = {}) => { for (let l = 0; l < 2; l++) for (let i = 0; i < n - l; i++) { const s = ((i + l * 0.5) / (n - 1)) * 2 - 1, a = s * spread, e = low + Math.abs(s) ** 3 * -9 + rnd(i + l * 9 + 60) * 3.5 + l * 3, r = 0.5 + vol + l * 0.014; H.lock([S(a * 0.45 + tilt * -14, 78, 0.5), S(a * 0.6 + tilt * -11, 70, r - 0.004), S(a * 0.75 + tilt * -8, 58, r + 0.014), S(a + tilt * 2, 42, r + 0.012), S(a * 1.02 + tilt * 9, e, r - 0.03)], w, 0.03, { seg: 8, tone: 0.92 + rnd(i + l * 5) * 0.12, to: 0.35 }); } };
// strands swept from a parting across the forehead to the temple; s = the side they fall to
const sweep = (H, s, { n = 5, px = 24, low = 24, w = 0.105, lift = 0.02 } = {}) => {
  for (let i = 0; i < n; i++) { const q = i / (n - 1), r = 0.565 + lift * (1 - q) + 0.012 * (i % 2); H.lock([S(-s * px * 1.15, lerp(58, 86, q), 0.505), S(lerp(-s * 4, s * 22, q), lerp(47, 66, q), r + 0.02), S(s * lerp(28, 52, q), lerp(37, 48, q), r + 0.016), S(s * lerp(58, 78, q), lerp(low, 24, q), r - 0.022)], w, 0.038, { seg: 9, tone: 0.93 + rnd(i + 20) * 0.12, to: 0.3 }); }
  for (let i = 0; i < 3; i++) H.lock([S(-s * px * 0.8, 62 + i * 11, 0.505), S(-s * (40 + i * 5), 46 + i * 7, 0.572), S(-s * (62 + i * 8), 24 + i * 6, 0.548)], w * 0.9, 0.03, { seg: 7, tone: 0.95 + 0.06 * i, to: 0.25 });
};
// long centre-parted bangs that open like a curtain and end at the cheekbones
const curtain = (H, { low = -8, w = 0.09 } = {}) => { for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const q = i / 3, r = 0.572 + 0.01 * (i % 2); H.lock([S(s * 1.5, 47 + q * 32, 0.515), S(s * (18 + q * 16), 50 + q * 9, r + 0.018), S(s * (44 + q * 14), 32 + q * 6, r + 0.014), S(s * (64 + q * 10), 10 + q * 6, r + 0.004), S(s * (70 + q * 10), lerp(low, low - 12, q), r + 0.02)], w, 0.032, { seg: 10, tone: 0.93 + rnd(i + s * 3 + 9) * 0.12, to: 0.4 }); } };
// layers of short strands that give a short cut its shape
const layers = (H, { n = 13, from = 66, e0 = 48, e1 = -4, w = 0.1, vol = 0.05, out = 0, seed = 0 } = {}) => { for (let l = 0; l < 2; l++) for (let i = 0; i < n; i++) { const a = from + ((i + l * 0.5) / (n - 0.5)) * (360 - 2 * from), b = Math.min(1, Math.abs(Math.sin(((a - from) / (360 - 2 * from)) * Math.PI)) * 1.6), r = 0.5 + vol + (1 - l) * 0.012, e = lerp(4, e1 - 22, b) + l * 20 + rnd(i + l * 20 + seed) * 7; H.lock([S(a, 84, 0.525), S(a + 1, e0 + l * 14, r), S(a + 3, lerp(e0 + l * 14, e, 0.55), r + 0.016), S(a + (rnd(i + seed) - 0.5) * 9, e, r - 0.02 + out)], (k) => w * (0.35 + 0.65 * sm(0, 0.35, k)), 0.03, { seg: 8, tone: 0.9 + rnd(i + l * 7 + seed) * 0.14, to: 0.3 }); } };
// a mass of curls: one bumpy surface; the crease between curls is dark
function curls(H, { R = 0.62, bump = 0.07, n = 90, centre = V(0, 0.06, -0.04), face = true, sq = 1, seed = 0, res = 1 } = {}) {
  const pts = []; for (let i = 0; i < n; i++) { const y = 1 - ((i + 0.5) / n) * 2, r = Math.sqrt(1 - y * y), t = i * 2.39996 + seed; pts.push(V(Math.cos(t) * r, y, Math.sin(t) * r)); }
  const size = 2.15 / Math.sqrt(n), lo = Q.level === 'low' ? 0.6 : 1;
  H.grid(Math.round(56 * res * lo), Math.round(36 * res * lo), (u, v) => {
    const az = -Math.PI + u * Math.PI * 2, end = face ? Math.max(-46, hairline(az / D) - 3) * D : -Math.PI / 2, el = lerp(Math.PI / 2, end, v), d = V(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
    let m = 9; for (const q of pts) { const x = d.distanceToSquared(q); if (x < m) m = x; }
    const roll = face ? Math.sqrt(1 - Math.min(1, Math.max(0, (v - 0.76) / 0.24)) ** 2) : 1;   // the mass rolls in at the hairline and leaves the face clear
    const k = c01(1 - Math.sqrt(m) / size), b = Math.sqrt(k), r = face ? 0.485 + (R - 0.485 + bump * b) * roll : R + bump * b;
    const p = d.clone().multiplyScalar(r); p.y *= sq; p.addScaledVector(centre, face ? roll : 1);
    return [p, 0.72 + 0.34 * b, 0.25 + 0.3 * c01(0.5 - d.y)];
  });
}
function braid(H, at, { n = 8, w = 0.085, step = 0.1, dir = V(0, -1, -0.12), out = V(0, 0, -1) } = {}) {
  const dn = dir.clone().normalize(), side = V().crossVectors(dn, out).normalize();
  for (let k = 0; k < n; k++) { const f = 1 - (k / n) * 0.4, c = at.clone().addScaledVector(dn, k * step); for (const s of [-1, 1]) H.lock([c.clone().addScaledVector(side, s * w * 0.95 * f).addScaledVector(dn, -step * 0.35), c.clone().addScaledVector(side, s * w * 0.72 * f).addScaledVector(dn, step * 0.35).addScaledVector(out, w * 0.42 * f), c.clone().addScaledVector(side, -s * w * 0.25 * f).addScaledVector(dn, step * 1.15).addScaledVector(out, w * 0.08)], w * 0.62 * f, w * 0.5 * f, { seg: 5, round: 6, up: out, tone: 0.96 + s * 0.05, from: k / n, to: (k + 1) / n }); }
  const e = at.clone().addScaledVector(dn, n * step + 0.02); for (let i = 0; i < 4; i++) H.lock([e, e.clone().addScaledVector(dn, 0.09).addScaledVector(side, (i - 1.5) * 0.022), e.clone().addScaledVector(dn, 0.2 + rnd(i) * 0.04).addScaledVector(side, (i - 1.5) * 0.012)], 0.034, 0.03, { seg: 5, up: out, from: 0.95, to: 1 });
  return e;
}
// hair gathered in a tie: strands burst out, arch and drop
function tail(H, at, { len = 0.75, out = V(0, 0.25, -1), n = 14, w = 0.1, curl = 0.03, drop = 1 } = {}) {
  const o = out.clone().normalize(), side = V().crossVectors(o, V(0, 1, 0)).normalize(), up = V().crossVectors(side, o).normalize();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + 0.3, m = i % 3 === 0 ? 0.35 : 1, sx = Math.cos(a) * m, sy = Math.sin(a) * m, L = len * (0.86 + rnd(i + 80) * 0.2), f = V().addScaledVector(side, sx).addScaledVector(up, sy);
    const p = (t, y, s) => at.clone().addScaledVector(o, t).add(V(0, y, 0)).addScaledVector(f, s);
    H.lock([p(0, 0, 0.025), p(0.09, 0.012, 0.07), p(0.17, -0.09 * drop - L * 0.1, 0.13), p(0.2, -L * 0.45, 0.13), p(0.18 + curl, -L * 0.76, 0.085), p(0.1 + curl * 2.4, -L, 0.018)], w, w * 0.62, { seg: 12, up: f.clone().add(o.clone().multiplyScalar(0.3)), tone: 0.88 + rnd(i + 31) * 0.17 });
  }
}
// a coiled bun: thick strands wound round a ball
function bun(H, c, r, axis = V(0, 1, 0)) {
  const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), axis.clone().normalize());
  H.grid(16, 10, (u, v) => { const a = -Math.PI + u * Math.PI * 2, e = Math.PI / 2 - v * Math.PI; return [V(Math.sin(a) * Math.cos(e), Math.sin(e) * 0.82, Math.cos(a) * Math.cos(e)).multiplyScalar(r * 0.86).applyQuaternion(q).add(c), 0.72, 0.5]; });
  for (let i = 0; i < 4; i++) { const pts = []; for (let k = 0; k <= 10; k++) { const t = k / 10, e = lerp(-38, 74, t) * D, a = i * (Math.PI / 2) + t * Math.PI * 1.35; pts.push(V(Math.sin(a) * Math.cos(e), Math.sin(e) * 0.82, Math.cos(a) * Math.cos(e)).multiplyScalar(r * 0.93).applyQuaternion(q).add(c)); } H.lock(pts, r * 0.36, r * 0.2, { seg: 16, centre: c, tone: 0.92 + (i % 2) * 0.1, from: 0.2, to: 0.6 }); }
}

// ---------------- the styles ----------------
// H = hair fixed to the head, T = hair that sways (tails), hat = something covers the top of the head
const TIED = { vol: 0.022, groove: 0.007, lines: 30 }, BUZZ = (H) => cap(H, { vol: 0.012, groove: 0.0015, lines: 60 });
const shortBack = (H, o = {}) => layers(H, { n: 13, from: 72, ...o });
const wisps = (H) => { for (const s of [-1, 1]) H.lock([S(s * 60, 24, 0.53), S(s * 68, 6, 0.56), S(s * 74, -14, 0.575), S(s * 70, -30, 0.56)], 0.032, 0.016, { seg: 7, tone: 1, to: 0.5 }); };
const spike = (H, az, el, L, lean, w = 0.085, k = 0) => { const a = S(az, el, 0.5), d = S(az, el, 1).normalize().add(lean).normalize(); H.lock([a, a.clone().addScaledVector(d, L * 0.5).add(V(0, 0.015, 0)), a.clone().addScaledVector(d, L)], w, w * 0.62, { seg: 6, up: V(0, 0.3, 1), cone: true, tone: 0.88 + rnd(k + 3) * 0.18, to: 0.5 }); };
export const RECIPES = {
  buzz: (H) => BUZZ(H),
  short: (H) => { cap(H); shortBack(H); fringe(H, { low: 34, spread: 46, n: 7, tilt: 1 }); },
  sidepart: (H) => { cap(H, { part: 0.2 }); shortBack(H); sweep(H, -1, { low: 28 }); },
  quiff: (H, T, hat) => { cap(H, { vol: 0.035 }); shortBack(H, { vol: 0.03, e1: 4 }); if (hat) return; for (let l = 0; l < 2; l++) for (let i = 0; i < 7; i++) { const q = (i + l * 0.5) / 6.5 * 2 - 1, r = rnd(i + l * 9); H.lock([S(q * 42, 38 + l * 12, 0.49), S(q * 40, 48 + l * 12, 0.62 + r * 0.03 - l * 0.02), S(q * 42, 63 + l * 8, 0.68 + r * 0.03 - Math.abs(q) * 0.05), S(q * 70, 80, 0.635 - Math.abs(q) * 0.02), S(180 - q * 80, 66 - l * 8, 0.54)], 0.115, 0.05, { seg: 11, tone: 0.9 + r * 0.14, to: 0.45 }); } },
  spiky: (H, T, hat) => { cap(H, { vol: 0.03 }); shortBack(H, { vol: 0.03 }); if (hat) return; let k = 0; for (const [el, n, L, off] of [[88, 1, 0.3, 0], [64, 7, 0.33, 10], [42, 11, 0.3, 0], [18, 11, 0.2, 16]]) for (let i = 0; i < n; i++) { const az = off + (i / n) * 360, a = ((az + 180) % 360) - 180; if (el < 40 && Math.abs(a) < 60) continue; spike(H, a, el, L + rnd(k) * 0.07, V((rnd(k + 5) - 0.5) * 0.4, 0.45, 0.1), 0.115, k++); } },
  pixie: (H) => { cap(H, { part: -0.18 }); layers(H, { n: 14, from: 70, e1: -14, vol: 0.045 }); sweep(H, 1, { low: 17, n: 6, w: 0.11 }); wisps(H); },
  wavyshort: (H) => { cap(H, { part: 0.12 }); fall(H, { len: 0.42, kind: 'wave', from: 78, n: 15, w: 0.11, flare: 0.04 }); sweep(H, -1, { low: 22, n: 6 }); },
  undercut: (H, T, hat) => { BUZZ(H); if (hat) return; for (let l = 0; l < 2; l++) for (let i = 0; i < 8; i++) { const q = (i + l * 0.5) / 7.5, a = lerp(-34, 34, q), r = rnd(i + l * 11); H.lock([S(a, 40 + l * 12, 0.505), S(a * 0.9 + 6, 58 + l * 9, 0.6 + r * 0.02), S(a + 26, 80, 0.61), S(100 + a, 68, 0.585), S(128 + a * 0.6, 40 + l * 10, 0.54)], 0.1, 0.045, { seg: 10, tone: 0.9 + r * 0.14, to: 0.45 }); } },
  mohawk: (H, T, hat) => { BUZZ(H); if (hat) return; for (let i = 0; i < 13; i++) { const e = 38 + i * 13.5, az = e > 90 ? 180 : 0, el = e > 90 ? 180 - e : e; for (const s of [-1, 0, 1]) { const b = S(az, el, 0.49); b.x += s * 0.055; const d = S(az, el, 1).add(V(s * 0.12, 0, -0.25)).normalize(), L = 0.33 - Math.abs(i - 5) * 0.018 + (s ? 0 : 0.05); H.lock([b, b.clone().addScaledVector(d, L * 0.55), b.clone().addScaledVector(d, L).add(V(0, 0, -0.05))], 0.085, 0.045, { seg: 6, cone: true, up: V(1, 0, 0.2), tone: 0.88 + rnd(i * 3 + s) * 0.18, to: 1 }); } } },
  curly: (H) => { BUZZ(H); curls(H, { R: 0.565, bump: 0.075, n: 110 }); },
  afro: (H, T, hat) => { BUZZ(H); curls(H, { R: hat ? 0.6 : 0.74, bump: 0.05, n: 240, centre: V(0, 0.12, -0.06), res: 1.25 }); },
  afropuff: (H, T, hat) => { cap(H, { ...TIED, gather: V(0, 0.85, -0.45) }); if (!hat) curls(H, { R: 0.27, bump: 0.05, n: 90, centre: V(0, 0.66, -0.24), face: false, sq: 0.88 }); },
  dreads: (H) => { cap(H, { vol: 0.03, lines: 16, groove: 0.014 }); for (let l = 0; l < 2; l++) for (let i = 0; i < 15 - l; i++) { const a = 74 + ((i + l * 0.5) / 14) * 212, r = rnd(i + l * 17), L = 0.62 + r * 0.16, s = Math.sin(a * D), b = Math.cos(a * D), kn = (k) => 0.043 * (1 + 0.13 * Math.sin(k * 40 + r * 9)); H.lock([S(a, 62 - l * 14, 0.53), S(a, 34, 0.57), S(a, 6, 0.585), V(s * 0.58, -0.22, b * 0.58), V(s * 0.5, -L * 0.75, Math.min(b * 0.56, -0.16)), V(s * 0.48, -L, Math.min(b * 0.56, -0.24))], kn, kn, { seg: 20, round: 6, tone: 0.86 + r * 0.2, blunt: 0.5 }); } },
  mullet: (H) => { cap(H); layers(H, { n: 12, from: 66, e1: 2 }); fringe(H, { low: 28, spread: 46 }); fall(H, { len: 0.72, from: 118, n: 11, w: 0.11, flare: 0.09 }); },
  bob: (H) => { cap(H, { part: 0.17 }); fall(H, { len: 0.52, from: 72, n: 19, w: 0.125, blunt: 0.7, inward: 0.55, flare: 0.05, vol: 0.06 }); sweep(H, -1, { low: 20 }); },
  bobfringe: (H) => { cap(H); fall(H, { len: 0.52, from: 70, n: 19, w: 0.125, blunt: 0.7, inward: 0.55, flare: 0.05, vol: 0.06 }); fringe(H, { low: 20, spread: 56, n: 10, w: 0.085 }); },
  lob: (H) => { cap(H, { part: 0.15 }); fall(H, { len: 0.74, from: 74, flare: 0.05 }); sweep(H, -1); },
  shoulderwavy: (H) => { cap(H, { part: 0 }); fall(H, { len: 0.8, kind: 'wave', from: 76, flare: 0.08, vol: 0.06 }); curtain(H); },
  long: (H) => { cap(H, { part: 0.15 }); fall(H, { len: 1.2, from: 74, front: true }); sweep(H, -1); },
  longwavy: (H) => { cap(H, { part: 0.16, vol: 0.055 }); fall(H, { len: 1.2, kind: 'wave', from: 74, flare: 0.11, front: true, vol: 0.06 }); sweep(H, 1, { n: 6 }); },
  longcurly: (H) => { cap(H, { part: 0, vol: 0.06, groove: 0.013 }); fall(H, { len: 1.05, kind: 'curl', from: 70, flare: 0.13, n: 21, front: true, vol: 0.075 }); curtain(H, { low: 2 }); },
  verylong: (H) => { cap(H, { part: 0 }); fall(H, { len: 1.68, from: 74, flare: 0.07, front: true }); curtain(H, { low: -2 }); },
  longfringe: (H) => { cap(H); fall(H, { len: 1.2, from: 72, front: true }); fringe(H, { low: 20, spread: 55, n: 10, w: 0.085 }); },
  curtain: (H) => { cap(H, { part: 0, vol: 0.055 }); fall(H, { len: 1.15, from: 75, flare: 0.09, inward: 0.25, front: true }); curtain(H); },
  ponyhigh: (H, T, hat) => { const at = hat ? V(0, 0.02, -0.53) : V(0, 0.4, -0.42); cap(H, { ...TIED, gather: at }); wisps(H); H.tie(at, at.clone().normalize(), 0.075); tail(T, at, { len: 0.82, out: V(0, 0.55, -1) }); },
  ponylow: (H, T) => { const at = V(0, -0.05, -0.53); cap(H, { ...TIED, part: 0.15, gather: at }); sweep(H, -1, { n: 3, lift: 0, low: 24 }); H.tie(at, V(0, 0, -1), 0.07); tail(T, at, { len: 0.72, out: V(0, -0.15, -1) }); },
  sidepony: (H, T) => { const at = V(0.42, 0.1, -0.33); cap(H, { ...TIED, part: -0.18, gather: at }); sweep(H, 1, { n: 3, lift: 0 }); H.tie(at, V(1, 0.1, -0.7), 0.07); tail(T, at, { len: 0.7, out: V(1, 0.15, -0.55), n: 13, w: 0.092 }); },
  pigtails: (H, T) => { cap(H, { ...TIED, part: 0 }); fringe(H, { low: 24, spread: 46, vol: 0.04 }); for (const s of [-1, 1]) { const at = V(s * 0.47, 0.17, -0.16); H.tie(at, V(s, 0.2, -0.3), 0.062); tail(T, at, { len: 0.56, out: V(s, 0.35, -0.3), n: 12, w: 0.085 }); } },
  braid: (H, T) => { const at = V(0, 0.0, -0.55); cap(H, { ...TIED, part: 0.16, gather: at }); sweep(H, 1, { n: 3, lift: 0 }); wisps(H); T.tie(braid(T, at, { n: 9, w: 0.1 }), V(0, 1, 0.12), 0.04); },
  twinbraids: (H, T) => { cap(H, { ...TIED, part: 0 }); fringe(H, { low: 23, spread: 48, vol: 0.045 }); for (const s of [-1, 1]) { const at = V(s * 0.46, -0.1, -0.2); T.tie(braid(T, at, { n: 7, w: 0.075, step: 0.09, dir: V(s * 0.12, -1, 0.02), out: V(s, 0, -0.5) }), V(0, 1, 0), 0.034); } },
  bun: (H, T, hat) => { const at = hat ? V(0, -0.02, -0.6) : V(0, 0.66, -0.14); cap(H, { ...TIED, gather: at }); wisps(H); bun(H, at, 0.2, at.clone().normalize()); H.tie(at.clone().multiplyScalar(hat ? 0.86 : 0.8), at.clone().normalize(), 0.13); },
  lowbun: (H) => { const at = V(0, -0.08, -0.63); cap(H, { ...TIED, part: 0.15, gather: at }); sweep(H, -1, { n: 4, lift: 0, low: 14 }); bun(H, at, 0.18, V(0, -0.1, -1)); },
  spacebuns: (H, T, hat) => { cap(H, { ...TIED, part: 0 }); fringe(H, { low: 25, spread: 44, vol: 0.04 }); if (!hat) for (const s of [-1, 1]) { const at = V(s * 0.34, 0.52, -0.08); bun(H, at, 0.165, V(s * 0.55, 1, -0.1)); H.tie(at.clone().multiplyScalar(0.84), at.clone().normalize(), 0.1); } },
  halfup: (H) => { const at = V(0, 0.3, -0.56); cap(H, { vol: 0.04, gather: V(0, 0.62, -0.7), part: null }); fall(H, { len: 1.12, kind: 'wave', from: 80, flare: 0.08, front: true }); wisps(H); bun(H, at, 0.12, V(0, 0.4, -1)); },
  slickback: (H) => { const g = V(0, -0.1, -0.6); cap(H, { vol: 0.055, groove: 0.013, lines: 34, gather: g }); for (let i = 0; i < 9; i++) { const a = lerp(-64, 64, i / 8), r = rnd(i + 90); H.lock([S(a, 53 - Math.abs(a) * 0.36, 0.525), S(a * 0.95, 64, 0.578 + r * 0.012), S(a * 0.9, 82, 0.582), S(180 - a * 0.7, 52, 0.572), S(180 - a * 0.55, 20, 0.545)], 0.1, 0.03, { seg: 12, tone: 0.92 + r * 0.14 }); } fall(H, { len: 0.34, from: 128, n: 9, w: 0.1, flare: 0.05 }); },
  middlepart: (H) => { cap(H, { part: 0, vol: 0.055 }); shortBack(H, { e1: -10, vol: 0.05 }); curtain(H, { low: 8, w: 0.1 }); },
  wolfcut: (H) => { cap(H, { part: 0.05, vol: 0.07 }); fall(H, { len: 0.86, kind: 'wave', from: 88, n: 15, w: 0.1, flare: 0.12, front: false }); layers(H, { n: 14, from: 68, e0: 54, e1: -22, w: 0.11, vol: 0.085, out: 0.05, seed: 5 }); curtain(H, { low: -4, w: 0.085 }); },
  hime: (H) => { cap(H); fall(H, { len: 1.35, from: 84, n: 17, blunt: 0.8 }); fringe(H, { low: 17, spread: 50, n: 11, w: 0.082 }); for (const s of [-1, 1]) for (let i = 0; i < 2; i++) H.lock([S(s * (56 + i * 12), 52, 0.53), S(s * (62 + i * 12), 24, 0.585), V(s * (0.535 + i * 0.02), -0.08, 0.27 - i * 0.12), V(s * (0.51 + i * 0.02), -0.27, 0.25 - i * 0.12)], 0.088, 0.034, { seg: 9, tone: 0.95 + i * 0.08, to: 0.4, blunt: 0.85 }); },
  longbuns: (H, T, hat) => { cap(H, { part: 0, vol: 0.045 }); fall(H, { len: 1.1, kind: 'wave', from: 76, flare: 0.08, front: true }); fringe(H, { low: 25, spread: 44, vol: 0.05 }); if (!hat) for (const s of [-1, 1]) { const at = V(s * 0.33, 0.55, -0.06); bun(H, at, 0.15, V(s * 0.55, 1, -0.1)); H.tie(at.clone().multiplyScalar(0.86), at.clone().normalize(), 0.09); } },
  boxbraids: (H) => { cap(H, { vol: 0.028, lines: 26, groove: 0.016, part: 0 }); for (let l = 0; l < 2; l++) for (let i = 0; i < 21 - l; i++) { const a = 70 + ((i + l * 0.5) / 20) * 220, r = rnd(i + l * 23), L = 1.02 + r * 0.12, s = Math.sin(a * D), b = Math.cos(a * D), dr = l === 0 && (i < 2 || i > 18), kn = (k) => 0.031 * (1 + 0.2 * Math.abs(Math.sin(k * 34 + r * 9))); H.lock([S(a, 64 - l * 14, 0.525), S(a, 34, 0.562), S(a, 6, 0.575), V(s * 0.56, -0.22, b * 0.57), V(s * (dr ? 0.38 : 0.5), -L * 0.62, dr ? 0.27 : Math.min(b * 0.56, -0.2)), V(s * (dr ? 0.36 : 0.47), -L, dr ? 0.3 : Math.min(b * 0.56, -0.29))], kn, kn, { seg: 26, round: 5, tone: 0.84 + r * 0.24, blunt: 0.5 }); } },
  puffs: (H, T, hat) => { cap(H, { ...TIED, part: 0 }); for (const s of [-1, 1]) { const at = hat ? V(s * 0.56, -0.05, -0.2) : V(s * 0.42, 0.44, -0.16), d = at.clone().normalize(); H.tie(at.clone().multiplyScalar(0.87), d, 0.09); curls(H, { R: 0.205, bump: 0.045, n: 60, centre: at.clone().addScaledVector(d, 0.1), face: false, seed: s, res: 0.7 }); } wisps(H); },
  bubblepony: (H, T, hat) => { const at = hat ? V(0, 0.02, -0.53) : V(0, 0.4, -0.42); cap(H, { ...TIED, gather: at }); wisps(H); H.tie(at, at.clone().normalize(), 0.075); const line = [V(0, 0.05, -0.14), V(0, -0.14, -0.25), V(0, -0.35, -0.3), V(0, -0.55, -0.3), V(0, -0.73, -0.27)]; line.forEach((o, k) => { const c = at.clone().add(o), r = 0.125 - k * 0.012; bun(T, c, r, k ? V(0, 1, 0.15) : V(0, 0.6, -1)); if (k < 4) T.tie(at.clone().add(o.clone().lerp(line[k + 1], 0.52)), line[k + 1].clone().sub(o).normalize(), 0.04); }); const e = at.clone().add(line[4]); for (let i = 0; i < 5; i++) T.lock([e, e.clone().add(V((i - 2) * 0.02, -0.12, 0)), e.clone().add(V((i - 2) * 0.03, -0.24 - rnd(i) * 0.04, 0.02))], 0.035, 0.025, { seg: 6, up: V(0, 0, -1), from: 0.7 }); },
  sidebraid: (H, T) => { const at = V(0.4, -0.14, 0.0); cap(H, { ...TIED, vol: 0.04, part: -0.16, gather: V(0.6, -0.3, -0.5) }); sweep(H, 1, { n: 5, low: 16 }); sweep(H, -1, { n: 2, lift: 0, low: 14 }); T.tie(braid(T, at, { n: 10, w: 0.098, step: 0.088, dir: V(-0.05, -1, 0.34), out: V(0.45, 0, 1) }), V(0, 1, -0.3), 0.04); },
  crownbraid: (H, T, hat) => { cap(H, { ...TIED, part: 0.12, gather: V(0, 0.1, -0.6) }); sweep(H, -1, { n: 4, lift: 0, low: 18 }); wisps(H); const n = 26, el = (a) => (hat ? 4 : 47 - 25 * (1 - Math.cos(a * D)) / 2 * 1.2); for (let k = 0; k < n; k++) { const a = (k / n) * 360, b = a + 26; for (const o of [-1, 1]) H.lock([S(a, el(a) + o * 8, 0.545), S((a + b) / 2, el((a + b) / 2) + o * 5, 0.605), S(b, el(b) - o * 5, 0.548)], 0.05, 0.042, { seg: 7, round: 6, tone: 0.86 + 0.1 * (k % 2) + (o > 0 ? 0.08 : 0), from: 0.2, to: 0.5 }); } },
  bald: null,
};

// how far the hair reaches from the centre of the head in direction d, and how high it stands at (x, z); hats and bands rest there
const skull = (d, [sx, sy]) => 0.5 / Math.hypot(d.x / sx, d.y / (d.y > 0 ? sy : 1), d.z / 0.97);
export function hairReach(G, d, shape) {
  let m = skull(d, shape); const pos = G?.head.attributes.position; if (!pos) return m + 0.004; const p = pos.array;
  for (let i = 0; i < p.length; i += 3) { const k = p[i] * d.x + p[i + 1] * d.y + p[i + 2] * d.z; if (k > m && k * k > 0.982 * (p[i] * p[i] + p[i + 1] * p[i + 1] + p[i + 2] * p[i + 2])) m = k; }
  return m;
}
// the same in a thin slice of the head at depth z: direction (dx, dy)
export function hairSlab(G, dx, dy, z, [sx, sy]) {
  let m = Math.sqrt(Math.max(0.01, 0.25 - z * z)) / Math.hypot(dx / sx, dy / (dy > 0 ? sy : 1)); const pos = G?.head.attributes.position; if (!pos) return m; const p = pos.array;
  for (let i = 0; i < p.length; i += 3) { if (Math.abs(p[i + 2] - z) > 0.05) continue; const x = p[i], y = p[i + 1], k = x * dx + y * dy; if (k > m && k * k > 0.988 * (x * x + y * y)) m = k; }
  return m;
}
export function hairTop(G, x, z, [sx, sy]) {
  let m = sy * Math.sqrt(Math.max(0, 0.25 - (x / sx) ** 2 - z * z)); const pos = G?.head.attributes.position; if (!pos) return m; const p = pos.array;
  for (let i = 0; i < p.length; i += 3) if (p[i + 1] > m && (p[i] - x) ** 2 + (p[i + 2] - z) ** 2 < 0.0049) m = p[i + 1];
  return m;
}
const cache = new Map(), EMPTY = new THREE.BufferGeometry();
// -> { head, tails, ties: [[bone, x, y, z, qx, qy, qz, qw, radius]] }; the shape stretches with the face, and a hat presses the top flat
export function hairGeometry(id, shape, hat = false) {
  const recipe = RECIPES[id]; if (!recipe) return null;
  const key = `${id}|${shape}|${hat}|${Q.level}`; let r = cache.get(key); if (r) return r;
  const [sx, sy] = shape, H = new Sculpt(), T = new Sculpt(), ties = [];
  H.tie = (c, dir, rad) => ties.push(['head', c, dir, rad]); T.tie = (c, dir, rad) => ties.push(['tails', c, dir, rad]);
  recipe(H, T, hat);
  for (const K of [H, T]) for (let i = 0; i < K.p.length; i += 3) {
    if (hat && K === H && K.p[i + 1] > 0.12) { const y = K.p[i + 1], l = Math.hypot(K.p[i], y, K.p[i + 2]), m = lerp(l, Math.min(l, 0.532), sm(0.12, 0.24, y)) / l; K.p[i] *= m; K.p[i + 1] *= m; K.p[i + 2] *= m; }
    K.p[i] *= lerp(1, sx, sm(-0.6, 0, K.p[i + 1])); K.p[i + 1] *= K.p[i + 1] > 0 ? sy : 1;
  }
  for (const t of ties) { t[1] = t[1].clone(); t[1].x *= sx; if (t[1].y > 0) t[1].y *= sy; }
  r = { head: H.count ? H.build() : EMPTY, tails: T.count ? T.build() : null, ties }; cache.set(key, r); return r;
}
