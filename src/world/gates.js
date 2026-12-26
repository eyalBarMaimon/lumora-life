// The entrances in the city to the special areas: a cable car station, a glowing forest gate, a cave behind the waterfall,
// a hot-air balloon, a sandstone arch with a camel, an arch of light bulbs and a crystal boat landing.
import * as THREE from 'three';
import * as F from './furniture.js';
import { toon, basic, createBatch } from './mats.js';
import { PROPS } from './props.js';
import { ANIMALS } from './wonders.js';
import { shipModel } from './shipmodel.js';
import { L } from '../core/i18n.js';
import { PLACES, doorOf } from './data.js';
const PI = Math.PI, P = F.P, em = (c, k = 0.8, o = {}) => toon(c, { emissive: c, emissiveIntensity: k, ...o });

export const BUILD = {
  snow(g, live, tick) {
    P(g, F.RB(9, 0.5, 8, 0.2), 0xe6ecf5, 0, 0.2, -4); P(g, F.BX(8, 4, 0.4), 0x9c6b43, 0, 2.4, -7.6); for (const s of [-1, 1]) { P(g, F.BX(0.4, 4, 7), 0xb07d50, s * 3.9, 2.4, -4.2); P(g, F.BX(0.12, 1.6, 4), 0xbfe9ff, s * 4.12, 2.8, -4.2); } const s = new THREE.Shape(); s.moveTo(-5.4, 0); s.lineTo(0, 3.4); s.lineTo(5.4, 0); s.closePath(); P(g, new THREE.ExtrudeGeometry(s, { depth: 9, bevelEnabled: false }).translate(0, 0, -8.6), 0xffffff, 0, 4.4, 0); P(g, F.BX(11, 0.25, 9.2), 0x5fa8d8, 0, 4.35, -4.1);
    const A = new THREE.Vector3(0, 9.2, -5), B = new THREE.Vector3(0, 58, -44); P(g, F.CY(0.3, 0.5, 9.6, 12), 0x5b6072, 0, 4.8, -8.2); P(g, new THREE.TubeGeometry(new THREE.LineCurve3(A, B), 1, 0.06, 5), 0x2b2b33); for (let i = 0; i < 3; i++) { const c = PROPS.gondola({ c: [0xff5c7a, 0xffd34e, 0x4fc3f7][i] }); live.add(c); tick((dt, t) => { const k = (t * 0.022 + i / 3) % 1; c.position.lerpVectors(A, B, k); c.position.y -= 4.4; c.visible = k > 0.03 && k < 0.95; c.scale.setScalar(1 - k * 0.5); }); } const c = PROPS.gondola({ c: 0x5fa8d8 }); c.position.set(0, 0.45, -3.6); g.add(c); for (const q of [-1, 1]) { const m = PROPS.snowman(); m.position.set(q * 5.4, 0, 0.6); m.rotation.y = -q * 0.4; g.add(m); } return [[-4, -4.2, 0.6], [4, -4.2, 0.6], [0, -7.6, 2], [-3, -7.6, 2], [3, -7.6, 2], [-4, -1.5, 0.5], [4, -1.5, 0.5], [0, -3.6, 1.4], [-5.4, 0.6, 0.8], [5.4, 0.6, 0.8]];
  },
  hidden(g, live, tick) {
    const r = toon(0x8c7464, { flatShading: true }); for (let i = 0; i < 9; i++) { const a = i / 8 * PI; P(g, new THREE.IcosahedronGeometry(1.25, 0), r, Math.cos(a) * 2.9, Math.sin(a) * 3.3 + 0.2, -0.4, i); } const d = P(g, new THREE.CircleGeometry(2.6, 28), basic(0x1b1030), 0, 1.7, -0.3); d.scale.y = 1.15; d.castShadow = false; for (const [x, h, c] of [[-3.6, 1, 0x7fe3ff], [3.7, 1.2, 0xb18cff], [2.9, 0.6, 0x7fe3ff]]) { const q = PROPS.crystal({ c }); q.position.set(x, 0, 0.9); q.scale.setScalar(h * 0.55); g.add(q); } const e = [-1, 1].map((s) => { const m = new THREE.Mesh(F.SP(0.12, 8), basic(0xfff59a)); m.position.set(s * 0.3, 1.6, 0); live.add(m); return m; }); tick((dt, t) => { const k = Math.sin(t * 0.7) > -0.6 && t % 4 > 0.15 ? 1 : 0.05; e.forEach((m) => m.scale.set(1, k, 1)); }); return [[-3, 0, 1.2], [3, 0, 1.2]];
  },
  desert(g, live, tick) {
    const c = 0xe3b56b; for (const s of [-1, 1]) { P(g, F.BX(2.4, 6.2, 2.4), c, s * 3.9, 3.1, 0); P(g, F.BX(2.8, 0.5, 2.8), 0xc98a4a, s * 3.9, 6.3, 0); for (let i = 0; i < 3; i++) P(g, F.BX(2.5, 0.25, 2.5), 0xc98a4a, s * 3.9, 1.4 + i * 1.5, 0); const p = PROPS.palm(); p.position.set(s * 6.8, 0, 0.4); g.add(p); } P(g, F.BX(11, 1.6, 2.2), c, 0, 7.3, 0); P(g, F.CY(1.1, 1.1, 0.3, 28), em(0xffc93c, 0.6), 0, 7.4, 1.15, 0, PI / 2); const v = new THREE.Mesh(new THREE.PlaneGeometry(5.3, 6), basic(0xffe08a, { transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false })); v.position.y = 3; live.add(v); tick((dt, t) => { v.material.opacity = 0.32 + Math.sin(t * 1.8) * 0.1; }); const m = ANIMALS.camel(); m.g.position.set(-4.6, 0, 4); m.g.rotation.y = 0.5; live.add(m.g); tick((dt, t) => { m.g.rotation.z = Math.sin(t) * 0.015; m.g.scale.y = 1 + Math.sin(t * 1.6) * 0.012; }); return [[-3.9, 0, 1.6], [3.9, 0, 1.6], [-6.8, 0.4, 0.4], [6.8, 0.4, 0.4], [-4.6, 4, 1.4]];
  },
  crystal(g, live, tick) {
    for (const s of [-1, 1]) for (const [x, k, c] of [[4.4, 1.5, 0x7fe3ff], [6, 1, 0xff9ee0], [3.6, 0.7, 0xb18cff]]) { const q = PROPS.crystal({ c }); q.position.set(s * x, 0, x === 6 ? 0.8 : -0.3); q.scale.setScalar(k); q.rotation.y = x * s; g.add(q); } P(g, F.RB(6, 0.25, 4, 0.1), 0xd9b27c, 0, 0.15, -1); const v = new THREE.Mesh(new THREE.TorusGeometry(3, 0.2, 10, 48), em(0x7fe3ff, 0.8)); v.position.y = 3; live.add(v); const w = new THREE.Mesh(new THREE.CircleGeometry(2.9, 40), basic(0x7ff0ff, { transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false })); w.position.y = 3; live.add(w); tick((dt, t) => { v.rotation.z = t * 0.4; w.material.opacity = 0.34 + Math.sin(t * 2.2) * 0.1; }); return [[-4.4, 0, 1.2], [4.4, 0, 1.2], [-6, 0.8, 0.9], [6, 0.8, 0.9]];
  },
  // the cruise terminal on the beach; behind it the pier and the big ship at anchor
  // a glass metro entrance: striped roof, open doors with a lit stairwell behind them, and a tall turning M
  metro(g, live, tick, p) {
    const c = parseInt(p.badge[1].slice(1), 16), gl = toon(0xbfe8ff, { transparent: true, opacity: 0.32, depthWrite: false }), W = 0xffffff;
    P(g, F.RB(6.6, 0.2, 6.6, 0.08), 0xe9e4f8, 0, 0.06, 0); P(g, F.BX(2.2, 0.03, 6.4), c, 0, 0.17, 0.1);
    for (const s of [-1, 1]) { P(g, F.RB(0.3, 0.8, 5.6, 0.08), W, s * 2.9, 0.5, 0); P(g, F.BX(0.08, 2.1, 5.4), gl, s * 2.9, 1.95, 0); for (const z of [-2.6, 0, 2.6]) P(g, F.CY(0.1, 0.1, 3.1, 10), W, s * 2.9, 1.55, z); P(g, F.RB(0.9, 0.7, 0.9, 0.1), c, s * 2.4, 0.45, 3.5); for (let i = 0; i < 4; i++) P(g, F.SP(0.17, 10), [0xff7eb6, 0xffd34e, 0xffffff, 0xff9f45][i], s * 2.4 - 0.2 + (i % 2) * 0.4, 0.95, 3.32 + (i >> 1) * 0.36); }
    for (let i = 0; i < 9; i++) { const a = -1.2 + i * 0.3; P(g, F.RB(1.02, 0.14, 7, 0.05), i % 2 ? W : c, Math.sin(a) * 3.5, 1.95 + Math.cos(a) * 1.9, 0.3, 0, 0, -a * 0.62); }
    P(g, F.BX(5.6, 3.2, 0.14), 0x3b3560, 0, 1.6, -2.8); P(g, F.BX(5.5, 0.9, 0.2), 0x2b2350, 0, 3.3, 2.7); P(g, F.BX(5.3, 0.1, 0.24), basic(0xffe9a8), 0, 2.82, 2.7);
    // the escalators going down: bright steps in a dark well, seen through the doors
    P(g, F.BX(4.6, 2.5, 0.1), 0x1d1840, 0, 1.35, -1.6); for (let i = 0; i < 6; i++) P(g, F.BX(4.2 - i * 0.42, 0.16, 0.12), basic([0xfff0c4, 0xffdf9a, 0xf5c76e, 0xd19f55, 0x9c743f, 0x644a30][i]), 0, 0.3 + i * 0.24, -1.5); for (const s of [-1, 0, 1]) P(g, F.BX(0.09, 1.9, 0.1), 0xff70c8, s * 1.55 * 0.82, 1.1, -1.44, 0, 0, s * 0.2); P(g, F.BX(1.2, 0.5, 0.06), basic(0x6dffb0), 0, 2.2, -1.5);
    const m = new THREE.Group(); m.position.set(4.1, 0, 3.6); for (const s of [-1, 1]) { P(m, F.BX(0.28, 1.5, 0.24), basic(W), s * 0.62, 0, 0); P(m, F.BX(0.26, 1.15, 0.24), basic(W), s * 0.3, 0.18, 0, 0, 0, s * 0.58); } P(m, F.CY(1.35, 1.35, 0.18, 32), c, 0, 0, 0, 0, PI / 2); P(m, new THREE.TorusGeometry(1.35, 0.12, 10, 36), W, 0, 0, 0); m.position.y = 5.2; live.add(m); P(g, F.CY(0.13, 0.17, 3.9, 12), W, 4.1, 1.95, 3.6);
    tick((dt, t) => { m.rotation.y = t * 0.7; });
    const o = [[4.1, 3.6, 0.3], [-2.4, 3.5, 0.55], [2.4, 3.5, 0.55]]; for (const s of [-1, 1]) for (let i = 0; i < 6; i++) o.push([s * 2.9, -2.6 + i * 1.04, 0.35]); for (let i = 0; i < 6; i++) o.push([-2.4 + i * 0.96, -1.7, 0.5]); return o;
  },
  // sky cable station: an open hall with a big wheel; the ropes and cabins come from game/skycable.js. The cabins leave to -z
  cable(g, live, tick, p) {
    const c = parseInt(p.badge[1].slice(1), 16), W = 0xffffff; P(g, F.RB(12.4, 0.24, 13, 0.08), 0xe9e4f8, 0, 0.06, 0); P(g, F.BX(2.4, 0.03, 4), c, 0, 0.19, 5); for (const s of [-1, 1]) for (let i = 0; i < 9; i++) P(g, F.BX(0.22, 0.03, 0.8), 0xffd34e, s * 1.5, 0.19, -5.6 + i * 1.1);
    for (const s of [-1, 1]) for (const z of [-5.6, 5.6]) { P(g, F.CY(0.26, 0.32, 6.4, 14), W, s * 5.7, 3.2, z); P(g, F.CY(0.4, 0.4, 0.6, 14), c, s * 5.7, 0.4, z); } P(g, F.CY(0.5, 0.7, 6.2, 18), W, 0, 3.1, 0); P(g, F.CY(0.75, 0.75, 0.5, 18), c, 0, 0.4, 0);
    for (let i = 0; i < 13; i++) { const a = -1.05 + i * 0.175; P(g, F.RB(1.25, 0.2, 13.4, 0.08), i % 2 ? W : c, Math.sin(a) * 7.2, 3.35 + Math.cos(a) * 4.4, 0, 0, 0, -a * 0.7); } for (const z of [-6.2, 6.2]) { P(g, F.BX(11.6, 0.4, 0.3), W, 0, 6.2, z); for (let i = 0; i < 11; i++) P(g, F.SP(0.12, 8), basic([0xffd34e, 0xff70c8, 0x4fd8ff][i % 3]), -5 + i, 6.0, z + 0.2); }
    for (const s of [-1, 1]) { P(g, F.BX(0.1, 0.1, 11), W, s * 5.7, 1.1, 0); for (let i = 0; i < 8; i++) P(g, F.CY(0.05, 0.05, 1.1, 6), W, s * 5.7, 0.55, -5 + i * 1.43); P(g, F.RB(0.5, 0.5, 2, 0.1), 0xffd34e, s * 3.4, 0.42, 6.2); }
    P(g, F.RB(1.5, 2.3, 1.3, 0.12), c, 4.6, 1.3, 7); P(g, F.BX(1.1, 0.8, 0.06), basic(0x9fe8ff), 4.6, 1.6, 7.67); P(g, F.RB(1.8, 0.2, 1.6, 0.08), W, 4.6, 2.5, 7);
    const o = [[0, 0, 0.9], [4.6, 7, 0.95], [-3.4, 6.2, 0.8], [3.4, 6.2, 0.6]]; for (const s of [-1, 1]) for (let i = 0; i < 10; i++) o.push([s * 5.7, -5.4 + i * 1.2, 0.35]); return o;
  },
  // a car park with six bays, a desk, a charger and, at the big garage, a roof, a workshop and a car wash
  parking(g, live, tick, p) {
    const W = 0xffffff, B = 0x2b7fff; P(g, F.BX(24, 0.08, 13.6), 0x5b5e70, 0, 0.0, 0); P(g, F.BX(24.4, 0.05, 14), 0xe9e4f8, 0, -0.01, 0); for (let i = 0; i < 7; i++) P(g, F.BX(0.14, 0.02, 5), W, -10.2 + i * 3.4, 0.05, -3.2); P(g, F.BX(20.4, 0.02, 0.14), W, 0, 0.05, -5.7); for (let i = 0; i < 6; i++) { P(g, F.RB(1.8, 0.16, 0.28, 0.06), 0xffd34e, -8.5 + i * 3.4, 0.1, -5.9); if (!p.wash) continue; P(g, F.BX(3, 0.012, 4.6), [0xff8fc0, 0xffc56b, 0x8fdc9a, 0x7fcfff, 0xb79cff, 0xff9f8a][i], -8.5 + i * 3.4, 0.048, -3.3); }
    for (const x of [-6, 0, 6]) { P(g, F.BX(1.6, 0.015, 0.22), W, x, 0.05, 3.2); P(g, F.CY(0.001, 0.42, 0.015, 3), W, x + 1.1, 0.05, 3.2, PI / 2); }
    // the desk with its big P
    P(g, F.RB(2.4, 2.5, 2.2, 0.14), W, 10.4, 1.25, -2.6); P(g, F.BX(1.7, 0.9, 0.08), basic(0x9fe8ff), 10.4, 1.6, -1.48); P(g, F.RB(2.1, 0.14, 0.6, 0.05), B, 10.4, 1.05, -1.35); P(g, F.RB(2.9, 0.22, 2.7, 0.08), B, 10.4, 2.6, -2.6); for (let i = 0; i < 5; i++) P(g, F.BX(0.56, 0.08, 1.1), i % 2 ? W : B, 9.28 + i * 0.56, 2.42, -1, 0, 0.35);
    const sg = new THREE.Group(); sg.position.set(11.3, 5, 5.6); P(sg, F.RB(1.9, 1.9, 0.24, 0.12), B); for (const s of [-1, 1]) { P(sg, F.BX(0.26, 1.2, 0.05), basic(W), -s * 0.32, 0, s * 0.14); P(sg, new THREE.TorusGeometry(0.3, 0.12, 8, 20, PI).rotateZ(s > 0 ? -PI / 2 : PI / 2), basic(W), -s * 0.2, 0.28, s * 0.14); } live.add(sg); tick((dt, t) => { sg.rotation.y = Math.sin(t * 0.6) * 0.5; }); P(g, F.CY(0.11, 0.14, 4.1, 12), W, 11.3, 2.05, 5.6);
    for (const x of [-11.4, 11.4]) { P(g, F.RB(0.8, 0.6, 2, 0.1), 0x9b6bff, x, 0.3, x > 0 ? 2.4 : -5.2); for (let i = 0; i < 5; i++) P(g, F.SP(0.32, 10), i % 2 ? 0x57b95c : 0x7ddc6a, x, 0.72, (x > 0 ? 2.4 : -5.2) - 0.7 + i * 0.35); }
    P(g, F.RB(0.5, 1.5, 0.4, 0.08), 0x34c77b, -11.2, 0.75, -2.6); P(g, F.BX(0.32, 0.4, 0.03), basic(0xcfffe4), -11.2, 1.1, -2.38);
    const o = [[10.4, -2.6, 1.5], [11.3, 5.6, 0.25], [11.4, 2.4, 0.8], [-11.4, -5.2, 0.9], [-11.2, -2.6, 0.4]]; if (!p.wash) return o;
    // the garage: a roof over the bays, tyres, a tool wall, and a car wash tunnel on the west side
    for (const x of [-10.8, -3.4, 3.4, 8.6]) { P(g, F.CY(0.16, 0.2, 4.6, 12), W, x, 2.3, -6.3); P(g, F.CY(0.16, 0.2, 4.6, 12), W, x, 2.3, -0.4); o.push([x, -0.4, 0.25]); } P(g, F.RB(20.6, 0.3, 7.6, 0.1), B, -1, 4.7, -3.3); P(g, F.RB(20.2, 0.5, 0.3, 0.08), 0xffd34e, -1, 4.6, 0.55); P(g, F.BX(20.2, 3.6, 0.16), 0xf0ecff, -1, 1.9, -6.7); for (let i = 0; i < 6; i++) { P(g, F.BX(2.4, 0.12, 0.3), basic(0xfff6e0), -8.5 + i * 3.4, 4.5, -3.3); for (const k of [0, 1]) P(g, new THREE.TorusGeometry(0.34, 0.14, 10, 22), 0x24242c, -9 + i * 3.4 + k * 0.9, 2.6, -6.5); }
    { const X = 0, c1 = 0x2fb4f0, G0 = g, L0 = live, [wx, wz] = p.wash; g = new THREE.Group(); live = new THREE.Group(); for (const q of [g, live]) q.position.set(wx, 0, wz); G0.add(g); L0.add(live); P(g, F.BX(5.2, 0.05, 5), 0x5b5e70, 0, 0.0, 6.6); P(g, F.BX(5.2, 0.06, 9.4), 0x4a7fb5, X, 0.02, 0); for (const s of [-1, 1]) { P(g, F.RB(0.4, 3.6, 8.4, 0.12), c1, X + s * 2.5, 1.8, 0); P(g, F.BX(0.1, 0.8, 8), basic(0xbdf1ff), X + s * 2.28, 2.4, 0); for (let i = 0; i < 8; i++) o.push([wx + s * 2.5, wz - 3.8 + i * 1.08, 0.45]); } P(g, F.RB(5.6, 0.4, 8.8, 0.15), W, X, 3.7, 0); P(g, F.RB(5.2, 0.9, 0.4, 0.15), 0xff70c8, X, 4.1, 4.2); for (let i = 0; i < 9; i++) P(g, F.SP(0.2 + (i % 3) * 0.1, 10), W, X - 2.2 + i * 0.55, 4.55 + (i % 2) * 0.2, 4.2);
      const br = []; for (const s of [-1, 1]) for (const z of [-1.6, 1.6]) { const b = new THREE.Group(); P(b, F.CY(0.08, 0.08, 3, 8), W, 0, 1.6, 0); for (let i = 0; i < 9; i++) for (let k = 0; k < 6; k++) { const a = k * PI / 3 + i * 0.4; P(b, F.BX(0.5, 0.2, 0.07), k % 2 ? 0xff70c8 : 0xffd34e, Math.cos(a) * 0.28, 0.5 + i * 0.28, -Math.sin(a) * 0.28, a); } b.position.set(X + s * 1.85, 0, z); live.add(b); br.push([b, s]); } tick((dt) => { for (const [b, s] of br) b.rotation.y += dt * s * (p.brushing?.() ? 9 : 0.8); }); }
    return o;
  },
  port(g, live, tick) {
    const W = 0xffffff; P(g, F.RB(17, 0.4, 11, 0.15), 0xe9edf7, 0, 0.1, -0.5); P(g, F.RB(15, 5, 7, 0.3), W, 0, 2.7, -1.6); P(g, F.BX(15.2, 0.7, 7.2), 0x7c5cff, 0, 4.5, -1.6); P(g, F.BX(15.2, 0.3, 7.2), 0xff70c8, 0, 3.9, -1.6); P(g, F.RB(16, 0.4, 8.4, 0.15), 0xffe2b8, 0, 5.35, -1.6);
    const gl = toon(0x9fdcff, { emissive: 0x3a86c8, emissiveIntensity: 0.3 }); for (const s of [-1, 1]) { for (let i = 0; i < 2; i++) { P(g, F.CY(0.95, 0.95, 0.14, 28), 0xffd34e, s * (3.4 + i * 2.6), 2.4, 1.92, 0, PI / 2); P(g, F.CY(0.76, 0.76, 0.2, 28), gl, s * (3.4 + i * 2.6), 2.4, 1.94, 0, PI / 2); } P(g, F.CY(0.12, 0.14, 4.4, 10), W, s * 2, 2.2, 4.2); } P(g, F.RB(3, 3.3, 0.2, 0.08), 0x3b2a86, 0, 1.75, 1.9); for (const s of [-1, 1]) P(g, F.BX(1.25, 2.9, 0.1), gl, s * 0.68, 1.6, 2.02);
    for (let i = 0; i < 6; i++) P(g, F.BX(0.82, 0.12, 2.9), i % 2 ? W : 0x7c5cff, -2.05 + i * 0.82, 4.35, 3.0, 0, 0.12); const a = new THREE.Group(); P(a, F.CY(0.22, 0.22, 3.4, 12), 0xffc93c, 0, 0, 0); P(a, new THREE.TorusGeometry(0.45, 0.13, 10, 26), 0xffc93c, 0, 2.05, 0); P(a, F.CY(0.16, 0.16, 2, 10), 0xffc93c, 0, 1.0, 0, 0, 0, PI / 2); P(a, new THREE.TorusGeometry(1.25, 0.2, 10, 30, PI), 0xffc93c, 0, -0.5, 0, 0, 0, PI); a.position.set(0, 7.9, -1.6); g.add(a); const sg = F.sign3d(L({ en: 'Lumora Star Cruises', he: 'הפלגות לומורה סטאר' }), 7.4, 1.0, '#7c5cff', '#ffffff', 'pier'); sg.position.set(0, 4.85, 2.15); g.add(sg);
    for (let i = 0; i < 44; i++) P(g, F.BX(4, 0.16, 0.92), i % 2 ? 0xc98a5a : 0xb97a4a, 0, 0.95, -5.6 - i * 0.95); for (let i = 0; i < 15; i++) for (const s of [-1, 1]) { P(g, F.CY(0.12, 0.15, 7, 8), 0x8a5a35, s * 1.9, -1.4, -5.8 - i * 2.95); if (i < 14) P(g, F.BX(0.07, 0.07, 2.95), W, s * 1.9, 1.95, -7.3 - i * 2.95); }
    const sh = shipModel(); sh.scale.setScalar(0.62); sh.position.set(0, -0.4, -76); sh.rotation.y = PI / 2; live.add(sh); tick((dt, t) => { sh.position.y = -0.4 + Math.sin(t * 0.7) * 0.22; sh.rotation.z = Math.sin(t * 0.5) * 0.006; });
    const c = []; for (let i = 0; i < 6; i++) for (const z of [0, -3.2]) c.push([-6.3 + i * 2.52, z, 1.9]); return c;
  },
};
// What stands behind an entrance that exists for one season only: a real snowy mountain in winter, dunes with pyramids in summer.
// Returns colliders in the entrance's own space, like BUILD.
const SEASONAL = {
  snow(g) {
    const rock = [0x77839b, 0x8b97ad, 0x66718a].map((c) => new THREE.Color(c)), snow = [0xffffff, 0xeaf4ff, 0xd8e9fb].map((c) => new THREE.Color(c)), col = new THREE.Color();
    const peak = (x, z, r, h, seed) => { const q = new THREE.ConeGeometry(r, h, 34, 16).toNonIndexed(), p = q.attributes.position, n = (a, b) => Math.sin(a * 5 + seed) * 0.5 + Math.sin(a * 11 + b * 9 + seed * 2) * 0.32 + Math.sin(a * 3 - b * 14 + seed) * 0.3, c = new Float32Array(p.count * 3);
      for (let i = 0; i < p.count; i++) { const y = p.getY(i) / h + 0.5, a = Math.atan2(p.getX(i), p.getZ(i)), k = 1 + n(a, y) * 0.16 * Math.sin(Math.min(1, y * 1.15) * PI * 0.9 + 0.25); p.setXYZ(i, p.getX(i) * k, p.getY(i) + (y > 0.02 && y < 0.99 ? n(a * 2, y) * h * 0.022 : 0), p.getZ(i) * k); }
      for (let i = 0; i < p.count; i += 3) { const y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3 / h + 0.5, a = Math.atan2(p.getX(i), p.getZ(i)), line = 0.42 + n(a, 0) * 0.13; col.copy((y > line ? snow : y < 0.09 ? snow : rock)[(i / 3) % 3]); for (let j = 0; j < 3; j++) col.toArray(c, (i + j) * 3); } q.setAttribute('color', new THREE.BufferAttribute(c, 3)); q.computeVertexNormals(); const m = new THREE.Mesh(q, toon(0xffffff, { vertexColors: true, flatShading: true })); m.position.set(x, h / 2 - 1, z); m.castShadow = false; m.receiveShadow = true; g.add(m); };
    peak(0, -60, 45, 80, 1.3); peak(-26, -56, 26, 44, 4.1); peak(27, -62, 27, 51, 2.2); peak(8, -84, 30, 46, 5.4);
    P(g, new THREE.CylinderGeometry(20, 22, 0.24, 40), 0xf6fbff, 0, 0.02, 2).castShadow = false; for (let i = 0; i < 16; i++) { const a = (i / 15 - 0.5) * 2.6, t = PROPS.pine ? PROPS.pine() : null; if (!t || Math.abs(a) < 0.35) continue; t.position.set(Math.sin(a) * (17 + (i % 3) * 4), 0, 6 - Math.cos(a) * (14 + (i % 4) * 2)); t.scale.setScalar(0.9 + (i % 4) * 0.2); g.add(t); }
    return [[0, -60, 42], [-26, -56, 24], [27, -62, 25], [8, -84, 28]];
  },
  desert(g) {
    const sand = toon(0xf0cb80), d = P(g, new THREE.CylinderGeometry(24, 26, 0.26, 44), 0xf3d28d, 0, 0.02, -14); d.scale.z = 1.05; d.castShadow = false;
    for (const [x, z, r, h] of [[-19, -20, 11, 3.6], [20, -18, 12, 4.2], [-13, -38, 15, 5], [15, -38, 14, 4.6], [0, -46, 13, 3.8]]) { const m = new THREE.Mesh(F.SP(1, 26), sand); m.scale.set(r, h, r * 0.72); m.position.set(x, 0, z); m.rotation.y = x; m.receiveShadow = true; g.add(m); }
    for (const [x, z, r, h] of [[-9, -29, 11, 14], [10, -32, 9, 11], [1, -40, 6, 7.5]]) { const n = 9; for (let i = 0; i < n; i++) { const k = 1 - i / n; P(g, F.BX(r * 1.5 * k, h / n + 0.02, r * 1.5 * k), i % 2 ? 0xe2b264 : 0xd9a552, x, (i + 0.5) * h / n, z); } P(g, new THREE.ConeGeometry(r * 0.13, h / n * 1.3, 4).rotateY(PI / 4), em(0xffd34e, 0.5), x, h + 0.4, z); }
    for (const [x, z, k] of [[-14, -8, 1], [15, -6, 1.2], [18, -12, 0.8]]) { const c = PROPS.cactus ? PROPS.cactus() : PROPS.palm(); c.position.set(x, 0.1, z); c.scale.setScalar(k); g.add(c); }
    return [[-19, -20, 8.5], [20, -18, 9.5], [-9, -29, 9.5], [10, -32, 8], [-13, -38, 11], [15, -38, 11], [0, -44, 9]];
  },
};
export const GATES = PLACES.filter((p) => p.gate);
export function buildGates(root, { B, colliders, zones, animated, groundAt }) {
  const seasonal = [];
  for (const p of GATES) {
    const [x, z] = p.pos, ry = p.rot || 0, g = new THREE.Group(), live = new THREE.Group(), y = groundAt(x, z); for (const o of [g, live]) { o.position.set(x, y, z); o.rotation.y = ry; }
    const near = []; const cols = BUILD[p.gate](g, live, (f) => near.push(f), p); const once = p.season != null, hold = once ? new THREE.Group() : root; if (once) { cols.push(...SEASONAL[p.gate](g)); root.add(hold); const Q = createBatch(400), far = new THREE.Group(); for (const m of [...g.children]) if (m.material?.vertexColors) { g.remove(m); far.add(m); } far.position.copy(g.position); far.rotation.y = ry; hold.add(far); Q.addObject(g); Q.build(hold); } else B.addObject(g); hold.add(live); const s = Math.sin(ry), c = Math.cos(ry), mine = [];
    for (const [a, b, r] of cols) { const q = { x: x + a * c + b * s, z: z - a * s + b * c, r }; mine.push(q); if (!once) colliders.push(q); }
    const d = doorOf(p), pad = new THREE.Mesh(new THREE.RingGeometry(1.2, 1.45, 32).rotateX(-PI / 2), basic(0x7c5cff, { transparent: true, opacity: 0.55 })); pad.position.set(d.x, y + 0.09, d.z); hold.add(pad); const zone = { kind: 'door', id: p.id, x: d.x, z: d.z, r: 2.3, place: p }; if (once) { hold.visible = false; seasonal.push({ p, hold, mine, zone, on: false }); } else zones.push(zone);
    animated.push((dt, t, pos) => { if (!hold.visible) return; if (pos && Math.hypot(pos.x - x, pos.z - z) > 160) return; for (const f of near) f(dt, t); });
  }
  // an entrance of another season is not there at all: nothing to see, to bump into or to press
  return { seasonal, setSeason(season) {
    for (const q of seasonal) { const on = q.p.season === season; if (on === q.on) continue; q.on = q.hold.visible = on; if (on) { colliders.push(...q.mine); zones.push(q.zone); } else { for (const m of q.mine) { const i = colliders.indexOf(m); if (i >= 0) colliders.splice(i, 1); } const i = zones.indexOf(q.zone); if (i >= 0) zones.splice(i, 1); } }
  } };
}
