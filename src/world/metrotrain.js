// The metro train. Local axes: z = along the train, the platform is on the -x side, the floor is y = 0.
import * as THREE from 'three';
import * as F from './furniture.js';
import { toon, basic, createBatch } from './mats.js';
const P = F.P, PI = Math.PI;
export const MT = { L: 30, W: 3.1, H: 2.55, cab: 13.2, doors: [-10.5, -3.5, 3.5, 10.5], dw: 2 };
let model = null;
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);

export function trainModel() {
  if (model) return model;
  const g = new THREE.Group(), X = MT.W / 2, L = MT.L, W = 0xf7f4ff, A = 0x7c5cff, K = 0xff70c8, gl = toon(0xbfe8ff, { transparent: true, opacity: 0.22, depthWrite: false }), dark = 0x2b2350;
  P(g, box(MT.W, 0.12, L - 1), 0xcfc6ee, 0, -0.06, 0); P(g, box(1, 0.02, 25), 0xb39cff, 0.1, 0.01, 0); P(g, box(MT.W - 0.2, 0.6, L - 3), 0x3b3560, 0, -0.45, 0);
  for (const z of [-11, -8.6, -1.2, 1.2, 8.6, 11]) for (const s of [-1, 1]) P(g, F.CY(0.4, 0.4, 0.2, 18), 0x55506e, s * 1.05, -0.72, z, 0, 0, PI / 2);
  // outer side (+x): one long wall with big windows
  P(g, box(0.1, 0.9, L - 1), W, X, 0.45, 0); P(g, box(0.1, 0.6, L - 1), W, X, 2.2, 0); P(g, box(0.12, 0.2, L - 1), A, X + 0.02, 0.62, 0); P(g, box(0.12, 0.08, L - 1), K, X + 0.02, 0.8, 0);
  for (let i = 0; i <= 8; i++) P(g, box(0.1, 1.05, 0.5), W, X, 1.4, -14 + i * 3.5); P(g, box(0.03, 1.05, L - 2), gl, X, 1.4, 0);
  // platform side: walls between the doors
  const e = [-L / 2 + 0.5, ...MT.doors.flatMap((z) => [z - 1, z + 1]), L / 2 - 0.5];
  for (let i = 0; i < e.length; i += 2) { const a = e[i], b = e[i + 1], w = b - a, m = (a + b) / 2; P(g, box(0.1, 0.9, w), W, -X, 0.45, m); P(g, box(0.12, 0.2, w), A, -X - 0.02, 0.62, m); P(g, box(0.12, 0.08, w), K, -X - 0.02, 0.8, m); for (const z of [a + 0.15, b - 0.15]) P(g, box(0.1, 1.05, 0.3), W, -X, 1.4, z); P(g, box(0.03, 1.05, w), gl, -X, 1.4, m); }
  P(g, box(0.1, 0.4, L - 1), W, -X, 2.3, 0); for (const z of MT.doors) for (const s of [-1, 1]) P(g, box(0.16, 2.1, 0.08), 0xffd34e, -X, 1.05, z + s * 1.02);
  // roof, lights, poles and straps
  P(g, F.RB(MT.W + 0.1, 0.3, L - 0.8, 0.12), W, 0, MT.H + 0.1, 0); P(g, box(1, 0.16, L - 6), 0xd8cff5, 0, MT.H + 0.3, 0); P(g, box(0.5, 0.04, 25), basic(0xfff6e0), 0, MT.H - 0.08, 0);
  for (const s of [-1, 1]) { P(g, F.CY(0.022, 0.022, 25, 8), 0xffd34e, s * 0.72, 2.1, 0, 0, PI / 2); for (let i = 0; i < 16; i++) { const z = -11.6 + i * 1.55; P(g, box(0.03, 0.2, 0.05), 0xffffff, s * 0.72, 1.98, z); P(g, new THREE.TorusGeometry(0.075, 0.018, 6, 14), K, s * 0.72, 1.82, z); } }
  for (const z of [-7, 0, 7]) P(g, F.CY(0.03, 0.03, 2.5, 10), 0xffd34e, -0.1, 1.25, z);
  // seats: a long row by the windows, short ones between the doors
  for (const [x, z] of seatSpots()) { const s = x > 0 ? 1 : -1; P(g, F.RB(0.5, 0.12, 0.62, 0.05), z % 2 > 0.6 ? A : K, x + s * 0.02, 0.44, z); P(g, F.RB(0.1, 0.55, 0.62, 0.04), z % 2 > 0.6 ? A : K, x + s * 0.26, 0.82, z); P(g, box(0.3, 0.38, 0.1), 0x8d83b5, x, 0.2, z); }
  // both ends: driver's cabin behind a wall, sloped nose, lights
  for (const s of [-1, 1]) {
    P(g, box(MT.W, MT.H, 0.1), 0xe4daff, 0, MT.H / 2, s * MT.cab); P(g, box(0.9, 2, 0.12), A, 0.5, 1, s * MT.cab); P(g, F.CY(0.2, 0.2, 0.14, 18), gl, 0.5, 1.5, s * MT.cab, 0, PI / 2);
    P(g, F.RB(MT.W, 1.15, 0.9, 0.3), W, 0, 0.4, s * (L / 2 - 0.2)); P(g, F.RB(MT.W, 0.45, 0.7, 0.2), W, 0, 2.4, s * (L / 2 - 0.45)); P(g, box(MT.W - 0.3, 1.25, 0.08), toon(0x35407a, { emissive: 0x1d2a66, emissiveIntensity: 0.5 }), 0, 1.6, s * (L / 2 - 0.05), 0, s * -0.12); P(g, box(MT.W - 0.1, 0.16, 0.1), K, 0, 0.75, s * (L / 2 + 0.25));
    for (const q of [-1, 1]) P(g, F.SP(0.17, 14), basic(s > 0 ? 0xfff3c4 : 0xff3a4a), q * 1.1, 0.42, s * (L / 2 + 0.22)); P(g, box(1.7, 0.3, 0.06), dark, 0, 2.36, s * (L / 2 - 0.08));
  }
  const out = new THREE.Group(), b = createBatch(1e6); b.addObject(g); b.build(out); out.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.geometry.userData.cached = true; } }); return (model = out);
}
// [x, z] of every seat; people on the window side look at the platform side
export function seatSpots() { const a = []; for (let i = 0; i < 36; i++) { const z = -12.4 + i * 0.7; if (i % 9 !== 4) a.push([1.2, z]); } for (const c of [-7, 0, 7]) for (const d of [-0.9, 0.9]) a.push([-1.2, c + d]); return a; }

export function makeTrain() {
  const g = trainModel().clone(), leaves = [];
  const lm = toon(0xffffff), pm = toon(0x7c5cff), gm = toon(0xbfe8ff, { transparent: true, opacity: 0.3 });
  for (const z of MT.doors) for (const s of [-1, 1]) { const d = new THREE.Group(); P(d, box(0.07, 0.95, 0.99), lm, 0, 0.48, 0); P(d, box(0.08, 0.2, 0.99), pm, 0, 0.62, 0); P(d, box(0.07, 0.25, 0.99), lm, 0, 1.98, 0); for (const q of [-1, 1]) P(d, box(0.07, 1, 0.12), lm, 0, 1.4, q * 0.435); P(d, box(0.03, 1, 0.8), gm, 0, 1.4, 0); d.position.set(-MT.W / 2 - 0.02, 0, z + s * 0.5); g.add(d); leaves.push({ d, z: z + s * 0.5, s }); }
  const c = document.createElement('canvas'); c.width = 768; c.height = 128; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const sm = new THREE.MeshBasicMaterial({ map: t }), geo = new THREE.PlaneGeometry(2.1, 0.35);
  for (const s of [-1, 1]) { const m = new THREE.Mesh(geo, sm); m.position.set(-0.55, 2.24, s * (MT.cab - 0.07)); m.rotation.y = s > 0 ? PI : 0; g.add(m); }
  for (const z of MT.doors) { const m = new THREE.Mesh(geo, sm); m.position.set(-MT.W / 2 + 0.07, 2.3, z); m.rotation.y = PI / 2; g.add(m); }
  return { g, leaves, canvas: c, tex: t, open: (k) => { for (const l of leaves) l.d.position.z = l.z + l.s * k * 0.94; } };
}
