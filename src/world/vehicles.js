// Personal vehicle models (bikes, scooters, motorbikes, cars). Used both for riding in the city and for the
// product photos in the Turbo Motors catalog. Front of every model is +z; 1 unit = 1 m before the 0.72 ride scale.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { toon, basic, mesh } from './mats.js';

export const FINISHES = {
  gloss: { roughness: 0.32, metalness: 0.2 },
  matte: { roughness: 0.9, metalness: 0 },
  metal: { roughness: 0.22, metalness: 0.75 },
  pearl: { roughness: 0.14, metalness: 0.45 },
};

const geoCache = new Map();
const G = (k, f) => { if (!geoCache.has(k)) geoCache.set(k, f()); return geoCache.get(k); };
const RB = (w, h, d, r = 0.12) => G(`rb${w}|${h}|${d}|${r}`, () => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2 - 0.01, h / 2 - 0.01, d / 2 - 0.01)));
const BOX = (w, h, d) => G(`b${w}|${h}|${d}`, () => new THREE.BoxGeometry(w, h, d));
const CYL = (r1, r2, h, n = 18) => G(`c${r1}|${r2}|${h}|${n}`, () => new THREE.CylinderGeometry(r1, r2, h, n));
const TOR = (r, t) => G(`t${r}|${t}`, () => new THREE.TorusGeometry(r, t, 8, 22));
const SPH = (r) => G(`s${r}`, () => new THREE.SphereGeometry(r, 14, 10));

export function buildVehicleMesh(def, color = 0xff4d6d, finish = 'gloss') {
  const g = new THREE.Group();
  const paint = toon(color, FINISHES[finish] || FINISHES.gloss);
  const dark = toon(0x24242c, { roughness: 0.7 });
  const chrome = toon(0xdfe3ea, { roughness: 0.2, metalness: 0.85 });
  const glass = toon(0x9fc6e8, { roughness: 0.08, metalness: 0.3, transparent: true, opacity: 0.6 });
  const seat = toon(0x3a2f2a, { roughness: 0.6 });
  const head = basic(0xfff6cf), tail = basic(0xff3b4e), plate = basic(0xf4f4f0);
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = mesh(geo, mat, x, y, z); m.rotation.set(rx, ry, rz); g.add(m); return m; };
  // every wheel is steer > spin, so the player controller can turn the front ones and roll them all
  const wheels = [];
  const hub = (x, r, z) => { const steer = new THREE.Group(), spin = new THREE.Group(); steer.position.set(x, r, z); steer.add(spin); g.add(steer); wheels.push({ steer, spin, r, front: z > 0 }); return (geo, mat, rx = 0, ry = 0, rz = 0) => { const q = mesh(geo, mat, 0, 0, 0); q.rotation.set(rx, ry, rz); spin.add(q); return q; }; };
  const wheel = (x, z, r = 0.42, w = 0.28, rim = chrome) => {
    const put = hub(x, r, z);
    put(CYL(r, r, w, 22), dark, 0, 0, Math.PI / 2);
    put(CYL(r * 0.62, r * 0.62, w + 0.01, 18), dark, 0, 0, Math.PI / 2);
    for (let i = 0; i < 5; i++) put(BOX(w + 0.035, r * 1.16, r * 0.17), rim, (i * Math.PI) / 5);     // ten-spoke rim
    put(TOR(r * 0.6, 0.03), rim, 0, Math.PI / 2, 0).scale.set(1, 1, (w + 0.04) / 0.06);
    put(CYL(r * 0.17, r * 0.17, w + 0.06, 10), rim, 0, 0, Math.PI / 2);
  };
  const thinWheel = (z, r, t = 0.05) => { const put = hub(0, r, z); put(TOR(r - t, t), dark, 0, Math.PI / 2, 0); put(TOR(r - t * 2, 0.014), chrome, 0, Math.PI / 2, 0); for (let i = 0; i < 4; i++) put(BOX(0.014, (r - t) * 2, 0.014), chrome, (i * Math.PI) / 4); put(CYL(0.05, 0.05, 0.12, 8), chrome, 0, 0, Math.PI / 2); };
  const lights = (len, y, w, back = true) => {
    for (const s of [-1, 1]) { add(SPH(0.11), head, s * w, y, len / 2 - 0.02); if (back) add(BOX(0.28, 0.1, 0.04), tail, s * w, y, -len / 2 + 0.01); }
    add(BOX(0.5, 0.14, 0.03), plate, 0, y - 0.18, len / 2 + 0.01); if (back) add(BOX(0.5, 0.14, 0.03), plate, 0, y - 0.18, -len / 2 - 0.01);
  };
  const m = def.model || def.kind;

  // ---------- two wheels & boards ----------
  if (m === 'bike' || m === 'mtb') {
    const r = m === 'mtb' ? 0.46 : 0.5, t = m === 'mtb' ? 0.08 : 0.045;
    thinWheel(0.85, r, t); thinWheel(-0.85, r, t);
    const tube = (x1, y1, z1, x2, y2, z2, rad = 0.05) => { const a = new THREE.Vector3(x1, y1, z1), b = new THREE.Vector3(x2, y2, z2); const l = a.distanceTo(b); const mm = add(CYL(rad, rad, l, 8), paint, (x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2); mm.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.sub(a).normalize()); };
    tube(0, r, -0.85, 0, 0.62, -0.05); tube(0, 0.62, -0.05, 0, 1.0, -0.3); tube(0, 1.0, -0.3, 0, 1.05, 0.62); tube(0, 0.62, -0.05, 0, 1.05, 0.62);
    tube(0, r, -0.85, 0, 1.0, -0.3, 0.035); tube(0, r, 0.85, 0, 1.25, 0.66, 0.045);
    add(RB(0.22, 0.07, 0.34, 0.03), seat, 0, 1.08, -0.36);
    add(CYL(0.025, 0.025, 0.7, 8), dark, 0, 1.26, 0.66, 0, 0, Math.PI / 2);
    for (const s of [-1, 1]) add(CYL(0.035, 0.035, 0.14, 8), seat, s * 0.36, 1.26, 0.66, 0, 0, Math.PI / 2);
    add(CYL(0.09, 0.09, 0.03, 12), chrome, 0.06, 0.62, -0.05, 0, 0, Math.PI / 2);
    if (m === 'bike') { add(RB(0.36, 0.22, 0.26, 0.04), toon(0xc9a36a), 0, 1.0, 0.95); add(SPH(0.06), head, 0, 1.12, 0.84); }
    else add(CYL(0.04, 0.04, 0.4, 8), chrome, 0, 0.78, 0.76, 0.35, 0, 0);
  } else if (m === 'kick' || m === 'escooter') {
    const e = m === 'escooter';
    thinWheel(0.62, e ? 0.2 : 0.16, 0.06); thinWheel(-0.62, e ? 0.2 : 0.16, 0.06);
    add(RB(0.32, 0.08, 1.15, 0.04), e ? dark : paint, 0, e ? 0.24 : 0.2, 0);
    if (e) add(RB(0.3, 0.05, 1.0, 0.03), paint, 0, 0.3, 0);
    add(CYL(0.04, 0.04, 1.05, 10), e ? paint : chrome, 0, 0.75, 0.6, -0.15, 0, 0);
    add(CYL(0.025, 0.025, 0.58, 8), dark, 0, 1.25, 0.67, 0, 0, Math.PI / 2);
    for (const s of [-1, 1]) add(CYL(0.035, 0.035, 0.12, 8), seat, s * 0.27, 1.25, 0.67, 0, 0, Math.PI / 2);
    if (e) { add(SPH(0.06), head, 0, 1.08, 0.7); add(BOX(0.12, 0.04, 0.08), tail, 0, 0.32, -0.6); }
  } else if (m === 'skate') {
    add(RB(0.36, 0.05, 1.1, 0.025), paint, 0, 0.16, 0);
    add(RB(0.34, 0.012, 1.06, 0.006), dark, 0, 0.19, 0);
    for (const z of [-0.36, 0.36]) { add(BOX(0.22, 0.04, 0.06), chrome, 0, 0.11, z); for (const x of [-0.14, 0.14]) add(CYL(0.05, 0.05, 0.06, 12), toon(0xffe08a), x, 0.06, z, 0, 0, Math.PI / 2); }
  } else if (m === 'moped' || m === 'moto') {
    const moto = m === 'moto';
    wheel(0, 0.82, moto ? 0.4 : 0.32, moto ? 0.2 : 0.16); wheel(0, -0.78, moto ? 0.4 : 0.32, moto ? 0.22 : 0.16);
    if (moto) {
      add(RB(0.42, 0.42, 0.9, 0.18), paint, 0, 0.92, 0.18);            // tank + fairing
      add(RB(0.38, 0.3, 0.5, 0.12), paint, 0, 1.02, 0.58, -0.35);
      add(RB(0.36, 0.14, 0.6, 0.06), seat, 0, 1.0, -0.38);
      add(RB(0.3, 0.2, 0.4, 0.08), paint, 0, 1.02, -0.78, 0.25);
      add(RB(0.34, 0.3, 0.5, 0.1), dark, 0, 0.55, -0.05);              // engine
      add(CYL(0.06, 0.08, 0.7, 10), chrome, 0.2, 0.48, -0.45, Math.PI / 2 + 0.15);
      add(RB(0.3, 0.2, 0.04, 0.02), glass, 0, 1.26, 0.74, -0.6);
      add(SPH(0.1), head, 0, 1.0, 0.86); add(BOX(0.16, 0.06, 0.04), tail, 0, 1.06, -0.99);
      add(CYL(0.03, 0.03, 0.72, 8), dark, 0, 1.18, 0.6, 0, 0, Math.PI / 2);
      add(CYL(0.035, 0.035, 0.75, 8), chrome, 0, 0.75, 0.74, -0.35);
    } else {
      add(RB(0.6, 0.5, 0.95, 0.24), paint, 0, 0.62, -0.38);           // rear body
      add(RB(0.6, 0.08, 0.7, 0.04), paint, 0, 0.36, 0.25);            // floorboard
      add(RB(0.5, 1.0, 0.18, 0.08), paint, 0, 0.78, 0.66, -0.2);        // leg shield
      add(RB(0.42, 0.14, 0.62, 0.06), seat, 0, 0.94, -0.36);
      add(RB(0.36, 0.26, 0.3, 0.1), paint, 0, 0.62, 0.86);              // front mudguard
      add(CYL(0.035, 0.035, 0.66, 8), chrome, 0, 1.26, 0.6, 0, 0, Math.PI / 2);
      add(RB(0.24, 0.16, 0.14, 0.05), paint, 0, 1.28, 0.62);
      add(SPH(0.09), head, 0, 1.28, 0.71); add(BOX(0.16, 0.06, 0.04), tail, 0, 0.74, -0.86);
      add(RB(0.36, 0.26, 0.36, 0.06), chrome, 0, 1.12, -0.78);          // rear rack box
    }
  } else {
    // ---------- cars ----------
    const P = {
      mini: { L: 3.5, W: 1.9, body: 0.75, cab: [1.75, 0.68, 1.7, -0.15], r: 0.4, wb: 1.15 },
      sport: { L: 4.4, W: 2.1, body: 0.6, cab: [1.6, 0.48, 1.6, -0.35], r: 0.42, wb: 1.45, low: true },
      convertible: { L: 4.2, W: 2.0, body: 0.7, cab: null, r: 0.42, wb: 1.35 },
      jeep: { L: 3.9, W: 2.1, body: 0.95, cab: [1.95, 0.8, 2.0, -0.3], r: 0.5, wb: 1.3, tall: true },
      van: { L: 4.5, W: 2.1, body: 1.0, cab: [2.0, 0.95, 3.3, -0.4], r: 0.42, wb: 1.5, van: true },
      pickup: { L: 4.6, W: 2.1, body: 0.9, cab: [1.95, 0.78, 1.7, 0.45], r: 0.48, wb: 1.55, bed: true },
      limo: { L: 6.2, W: 2.1, body: 0.72, cab: [1.9, 0.62, 3.9, -0.3], r: 0.42, wb: 2.3 },
    }[m] || { L: 3.8, W: 2.0, body: 0.8, cab: [1.8, 0.7, 2.0, -0.3], r: 0.42, wb: 1.3 };
    const { L, W, r } = P;
    const baseY = r + 0.12, bodyY = baseY + P.body / 2;
    add(RB(W, P.body, L, P.low ? 0.28 : 0.22), paint, 0, bodyY, 0);
    add(RB(W + 0.04, 0.16, L + 0.06, 0.07), dark, 0, baseY + 0.02, 0);          // skirt / bumpers
    for (const s of [-1, 1]) add(RB(0.36, 0.08, 0.06, 0.03), chrome, s * (W / 2 - 0.35), baseY + 0.12, L / 2 + 0.02);
    if (P.cab) {
      const [cw, ch, cl, cz] = P.cab;
      add(RB(cw, ch, cl, 0.2), paint, 0, baseY + P.body + ch / 2 - 0.02, cz);
      add(RB(cw + 0.02, ch * 0.66, cl - 0.3, 0.12), glass, 0, baseY + P.body + ch * 0.48, cz);    // window band
      add(RB(cw * 0.9, ch * 0.7, 0.06, 0.03), glass, 0, baseY + P.body + ch * 0.45, cz + cl / 2 + 0.01, -0.3);
      if (P.van) { add(RB(cw + 0.03, 0.18, cl * 0.98, 0.06), toon(0xffffff, FINISHES.gloss), 0, baseY + P.body + 0.06, cz); add(RB(1.2, 0.12, 1.4, 0.05), dark, 0, baseY + P.body + ch + 0.04, cz - 0.4); }
      if (P.tall) { add(RB(1.6, 0.08, 1.4, 0.03), dark, 0, baseY + P.body + ch + 0.06, cz); add(CYL(0.42, 0.42, 0.24, 18), dark, 0, bodyY + 0.1, -L / 2 - 0.12, Math.PI / 2); add(CYL(0.24, 0.24, 0.26, 12), chrome, 0, bodyY + 0.1, -L / 2 - 0.12, Math.PI / 2); }
    } else {
      add(RB(W * 0.85, 0.5, 0.06, 0.03), glass, 0, baseY + P.body + 0.22, 0.55, -0.45);
      add(RB(W * 0.8, 0.12, 1.8, 0.05), seat, 0, baseY + P.body - 0.02, -0.4);
      for (const s of [-1, 1]) add(RB(0.6, 0.45, 0.2, 0.08), seat, s * 0.42, baseY + P.body + 0.2, -0.75);
    }
    if (P.bed) { add(RB(W - 0.1, 0.06, 1.7, 0.02), dark, 0, baseY + P.body + 0.02, -L / 2 + 1.0); for (const s of [-1, 1]) add(BOX(0.08, 0.35, 1.8), paint, s * (W / 2 - 0.04), baseY + P.body + 0.16, -L / 2 + 1.0); }
    if (m === 'sport') { add(RB(W * 0.9, 0.06, 0.35, 0.03), paint, 0, baseY + P.body + 0.36, -L / 2 + 0.2); for (const s of [-1, 1]) add(BOX(0.06, 0.32, 0.12), dark, s * 0.7, baseY + P.body + 0.18, -L / 2 + 0.2); add(RB(0.5, 0.06, 1.4, 0.02), dark, 0, bodyY + P.body / 2 + 0.01, 0.95); }
    if (m === 'limo') for (const s of [-1, 1]) add(BOX(0.02, 0.04, L * 0.8), chrome, s * (W / 2 + 0.005), bodyY + 0.1, 0);
    for (const s of [-1, 1]) add(RB(0.08, 0.1, 0.18, 0.03), paint, s * (W / 2 + 0.06), baseY + P.body + 0.05, (P.cab ? P.cab[3] + P.cab[2] / 2 : 0.4) - 0.15);   // mirrors
    lights(L, bodyY + 0.08, W / 2 - 0.32);
    const wz = P.wb;
    for (const s of [-1, 1]) { wheel(s * (W / 2 - 0.12), wz, r); wheel(s * (W / 2 - 0.12), -wz, r); }
  }
  g.userData = { wheels, length: def.kind === 'car' || def.kind === 'sport' ? 4 : 1.6 };
  return g;
}
