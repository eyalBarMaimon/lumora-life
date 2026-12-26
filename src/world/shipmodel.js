// The Lumora Star: one hull for the real ship you walk on (region "ship") and for the ship that waits at every port.
import * as THREE from 'three';
import * as F from './furniture.js';
import { toon, createBatch } from './mats.js';
import { PROPS } from './props.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PI = Math.PI, P = F.P;
export const DA = 8, DB = 14, DC = 19;                                  // heights of the decks above the water
export const hw = (z) => (z < -50 ? 20 * Math.sqrt(Math.max(0.03, 1 - ((-50 - z) / 37) ** 2)) : z > 72 ? 20 - (z - 72) * 0.3 : 20);   // half width at z, bow = -z
const outline = (k = 1, s = new THREE.Shape()) => { const L = []; for (let z = -87; z <= 84; z += 1.5) L.push([hw(Math.max(-86.4, z)) * k, z]); L.forEach(([x, z], i) => s[i ? 'lineTo' : 'moveTo'](x, -z)); [...L].reverse().forEach(([x, z]) => s.lineTo(-x, -z)); return s; };
export function hull(g, { deck = true } = {}) {
  const rows = [[0.0, 0.62], [0.12, 0.8], [0.4, 0.93], [1, 1]], y0 = -4, n = 116, pos = [], idx = [];
  for (const s of [-1, 1]) rows.forEach(([v, k], r) => { for (let i = 0; i <= n; i++) { const z0 = -87 + (171 * i) / n, x = hw(Math.max(-86.6, z0)) * k * s, z = z0 + (i / n < 0.5 ? (1 - v) * 9 * (1 - (i / n) * 2) : 0); pos.push(x, y0 + (DA + 1.15 - y0) * v, z); if (i < n && r < 3) { const a = pos.length / 3 - 1, b = a + n + 1; s > 0 ? idx.push(a, a + 1, b, a + 1, b + 1, b) : idx.push(a, b, a + 1, a + 1, b, b + 1); } } });
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals(); P(g, geo, toon(0xffffff, { side: THREE.DoubleSide }), 0, 0, 0);
  const band = (y, h, c, k) => { const q = [], ix = []; for (const s of [-1, 1]) for (let i = 0; i <= n; i++) { const z = -87 + (171 * i) / n, x = (hw(Math.max(-86.6, z)) * k + 0.09) * s, zz = z + (i / n < 0.5 ? (1 - (y - y0) / 13.2) * 9 * (1 - (i / n) * 2) : 0); q.push(x, y, zz, x, y + h, zz - (i / n < 0.5 ? (h / 13.2) * 9 * (1 - (i / n) * 2) : 0)); if (i < n) { const a = q.length / 3 - 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)); m.setIndex(ix); m.computeVertexNormals(); P(g, m, toon(c, { side: THREE.DoubleSide }), 0, 0, 0); };
  band(5.9, 0.9, 0x7c5cff, 1.0); band(4.7, 0.5, 0xff70c8, 0.99); band(-1, 1.7, 0x2f3a8c, 0.95);
  for (let i = 0; i < 30; i++) for (const s of [-1, 1]) { const z = -44 + i * 3.9; P(g, F.CY(0.62, 0.62, 0.2, 18), 0xffd34e, s * (hw(z) * 0.965 + 0.05), 2.9, z, 0, 0, PI / 2); P(g, F.CY(0.46, 0.46, 0.26, 18), toon(0x9fe8ff, { emissive: 0x58c8ff, emissiveIntensity: 0.5 }), s * (hw(z) * 0.965 + 0.08), 2.9, z, 0, 0, PI / 2); }
  P(g, F.BX(34, 12.6, 0.3), 0xffffff, 0, 2.6, 84); if (deck) P(g, new THREE.ExtrudeGeometry(outline(0.985), { depth: 0.3, bevelEnabled: false }).rotateX(-PI / 2), 0xe2b277, 0, DA - 0.3, 0);
  for (const s of [-1, 1]) { P(g, F.SP(1.1, 14), 0xffd34e, s * 9.6, 4.4, -78).scale.set(0.5, 1, 1); P(g, F.CY(0.12, 0.12, 2.6, 8), 0x5b6072, s * 10, 3, -78.4); }
}
export function funnel(g, x, y, z, s = 1) { P(g, F.CY(2.2 * s, 2.9 * s, 7 * s, 26), 0xff70c8, x, y + 3.5 * s, z, 0, 0.12); P(g, F.CY(2.32 * s, 2.45 * s, 1.5 * s, 26), 0xffffff, x, y + 5.0 * s, z + 0.17 * s, 0, 0.12); P(g, F.CY(2.25 * s, 2.25 * s, 0.7 * s, 26), 0x3b2a86, x, y + 7.1 * s, z + 0.42 * s, 0, 0.12); const st = PROPS.star({}); st.scale.setScalar(2.1 * s); st.position.set(x + 2.35 * s, y + 2.2 * s, z); st.rotation.y = PI / 2; g.add(st); const s2 = st.clone(); s2.position.x = x - 2.35 * s; g.add(s2); }
// the whole ship as one light model (for ports and the city): 171 m long, bow towards -z
export function shipModel() {
  const g = new THREE.Group(); hull(g); const box = (w, h, d, x, y, z, c = 0xffffff) => P(g, F.RB(w, h, d, 0.3), c, x, y + h / 2, z), glass = toon(0x9fdcff, { emissive: 0x3a86c8, emissiveIntensity: 0.35 });
  box(24, 6, 92, 0, DA, 0); P(g, F.BX(26.4, 0.4, 97), 0xffe2b8, 0, DB, 0); box(18, 5, 24, 0, DB, -30); P(g, F.BX(19, 0.4, 25), 0xffe2b8, 0, DC, -30);
  for (let i = 0; i < 21; i++) for (const s of [-1, 1]) { P(g, F.BX(0.2, 1.7, 2.9), glass, s * 12.05, DA + 2, -40 + i * 4); P(g, F.BX(0.24, 1.1, 2.9), glass, s * 12.05, DA + 4.6, -40 + i * 4); } P(g, F.BX(16, 1.8, 0.2), glass, 0, DB + 2.8, -42.1); for (const s of [-1, 1]) P(g, F.BX(0.2, 1.8, 20), glass, s * 9.05, DB + 2.8, -30);
  P(g, F.BX(8, 0.1, 12), 0x38d6ee, 0, DB + 0.3, 10); for (let i = 0; i < 12; i++) { const u = PROPS.umbrella ? PROPS.umbrella({ c: [0xff70c8, 0xffd34e, 0x4fc3f7][i % 3] }) : new THREE.Group(); u.position.set((i % 2 ? 1 : -1) * 8, DB + 0.2, -8 + i * 2.8); g.add(u); }
  funnel(g, 0, DC, -24, 1); const sl = new THREE.CatmullRomCurve3([V(0, DB + 6, 33), V(8, DB + 5, 30), V(9, DB + 3.4, 24), V(3, DB + 1, 17)]); P(g, new THREE.TubeGeometry(sl, 40, 0.8, 10), 0xffd34e, 0, 0, 0); P(g, F.CY(0.3, 0.3, 6, 10), 0xff7aa2, 0, DB + 3, 35); P(g, new THREE.ConeGeometry(3, 2, 4), 0xffd34e, 0, DB + 9, 35);
  for (let i = 0; i < 7; i++) for (const s of [-1, 1]) { P(g, F.SP(1, 14), 0xff8f3d, s * 15.6, DA + 4.6, -36 + i * 12).scale.set(0.9, 0.7, 2.6); P(g, F.CY(0.1, 0.1, 4.4, 8), 0xffffff, s * 14.6, DA + 2.4, -36 + i * 12); }
  P(g, F.CY(0.16, 0.2, 9, 8), 0xffffff, 0, DC + 4, -38); for (let i = 0; i < 26; i++) { const k = i / 25; P(g, new THREE.ConeGeometry(0.4, 0.8, 3).rotateX(PI), [0xff5c7a, 0xffd34e, 0x4fc3f7, 0x8be08b][i % 4], 0, DC + 8.4 - k * 10.6, -38 - k * 44).scale.z = 0.15; }
  const bb = createBatch(1e6), out = new THREE.Group(); bb.addObject(g); bb.build(out); return out;
}
