// Rainbow Park playground: a castle with two slides, swings, a roundabout, a seesaw, trampolines, spring riders,
// a sandbox and a splash pad. Every piece can really be used; children play on whatever the player is not using.
import * as THREE from 'three';
import { Lamp } from './lightrig.js';
import * as F from './furniture.js';
import { buildCharacter, randomLook } from './character.js';
import { pbr, toon, stripedTexture, createBatch, charRange } from './mats.js';
import { groundAt, BLOCK_TOP } from './terrain.js';
import { tone } from '../game/work.js';
import { st, markDirty, addXP, changeNeeds, earn } from '../core/state.js';
import { clock } from '../core/time.js';

const PI = Math.PI, TAU = PI * 2, tx = (en, he) => ({ en, he }), V = (x, y, z) => new THREE.Vector3(x, y, z);
export const PARK = { x: -80, z: 80 };
const RAIN = [0xff5c7a, 0xff9f45, 0xffd34e, 0x57cc7a, 0x3fa9f5, 0x8f6bff];
export const RIDES = ['slide', 'spiral', 'swing', 'round', 'seesaw', 'tramp', 'spring', 'sand'];

// an open slide: half a pipe swept along a curve
function trough(curve, n, r) {
  const pos = [], idx = [], K = 10;
  for (let i = 0; i <= n; i++) {
    const p = curve.getPointAt(i / n), T = curve.getTangentAt(i / n), side = V(0, 1, 0).cross(T).normalize(), up = T.clone().cross(side).normalize();
    for (let k = 0; k <= K; k++) { const a = PI + (k / K) * PI, q = p.clone().addScaledVector(side, Math.cos(a) * r).addScaledVector(up, Math.sin(a) * r * 0.75 + r * 0.6); pos.push(q.x, q.y, q.z); if (i < n && k < K) { const v = i * (K + 1) + k; idx.push(v, v + 1, v + K + 1, v + 1, v + K + 2, v + K + 1); } }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

export function createPlayground({ root, colliders, zones }) {
  const Y = BLOCK_TOP + 0.09, g = new THREE.Group(); g.position.set(PARK.x, Y, PARK.z); root.add(g);
  const S = new THREE.Group(), anim = [], B = createBatch(60); let player = null, ride = null, t = 0, onDone = null;
  const both = (c) => pbr({ color: c, side: THREE.DoubleSide, roughness: 0.45 });
  const col = (x, z, r) => colliders.push({ x: PARK.x + x, z: PARK.z + z, r }), box = (a, b, c, d) => colliders.push({ minX: PARK.x + a, maxX: PARK.x + b, minZ: PARK.z + c, maxZ: PARK.z + d, h: 0 });
  // ---- soft floor in rainbow rings with play shapes
  const disc = (r, c, y, x = 0, z = 0) => { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 56).rotateX(-PI / 2), toon(c)); m.position.set(x, y, z); m.receiveShadow = true; g.add(m); };
  [[15.4, 0xffffff], [15.1, 0xff8fa3], [14.5, 0xffb877], [13.9, 0xffe08a], [13.3, 0x9be3b0], [12.7, 0x9ad4fb], [12.1, 0xf7d9b0]].forEach(([r, c], i) => disc(r, c, -0.06 + i * 0.008));
  disc(3.3, 0xbfeaff, 0.002, 1.6, 1.6); disc(3.0, 0x7fd4f7, 0.01, 1.6, 1.6); disc(2.9, 0xffd1dc, 0.004, 8.6, 4.4); disc(3.4, 0xcdeecb, 0.004, -9.2, 3.2); disc(3.0, 0xd9ccff, 0.004, 5.3, 10);
  for (let i = 0; i < 8; i++) disc(0.34, RAIN[i % 6], 0.012, -3.4 + Math.sin(i * 1.3) * 0.35, 1.2 + i * 0.95);
  // crayons mark the four ways in
  for (const a of [0, 1, 2, 3]) for (const s of [-1, 1]) { const q = a * PI / 2 + s * 0.17, x = Math.cos(q) * 15.2, z = Math.sin(q) * 15.2, c = RAIN[(a * 2 + (s > 0 ? 1 : 0)) % 6]; F.P(S, F.CY(0.24, 0.24, 1.7, 18), c, x, 0.85, z); F.P(S, F.CY(0.245, 0.245, 0.14, 18), 0xffffff, x, 1.45, z); F.P(S, F.CY(0.07, 0.24, 0.42, 18), 0xffe2bd, x, 1.9, z); F.P(S, F.CY(0.01, 0.07, 0.14, 12), c, x, 2.16, z); col(x, z, 0.3); }

  // ---- the castle: two towers, a bridge, a wave slide, a spiral slide and a climbing wall
  const tower = (x, z, h, c, roof) => {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) F.P(S, F.CY(0.13, 0.13, h + 2.5, 14), 0xffffff, x + sx * 1.5, (h + 2.5) / 2, z + sz * 1.5);
    F.P(S, F.RB(3.3, 0.18, 3.3, 0.05), 0xf0b26b, x, h - 0.09, z); F.P(S, new THREE.ConeGeometry(2.55, 2.1, 4), roof, x, h + 3.5, z, PI / 4); F.P(S, F.CY(0.03, 0.03, 1.1, 8), 0xffffff, x, h + 5, z);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 0.45), toon(c, { side: THREE.DoubleSide })); f.position.set(x + 0.43, h + 5.25, z); g.add(f); anim.push((dt, T) => { f.rotation.y = Math.sin(T * 2.3 + x) * 0.35; });
    for (let i = 0; i < 4; i++) F.P(S, F.RB(0.42, 0.34, 0.14, 0.03), c, x - 1.2 + i * 0.8, h + 2.45, z + 1.56);
  };
  const rail = (x, z, w, y, c, ry = 0) => { F.P(S, F.RB(w, 0.12, 0.1, 0.03), c, x, y + 0.95, z, ry); for (let i = 0; i <= Math.round(w / 0.32); i++) { const k = -w / 2 + 0.06 + i * ((w - 0.12) / Math.round(w / 0.32)); F.P(S, F.CY(0.03, 0.03, 0.9, 8), 0xffffff, x + Math.cos(ry) * k, y + 0.45, z - Math.sin(ry) * k); } };
  tower(-7, -6, 2.4, 0x3fa9f5, 0xff5c7a); tower(0, -7, 3, 0xffd34e, 0x8f6bff);
  rail(-8.5, -6, 3, 2.4, 0x3fa9f5, PI / 2); rail(-6.0, -4.5, 0.9, 2.4, 0x3fa9f5); rail(-8.0, -4.5, 0.9, 2.4, 0x3fa9f5); rail(1.5, -7, 3, 3, 0xffd34e, PI / 2); rail(-1.05, -5.5, 0.9, 3, 0xffd34e); rail(1.05, -5.5, 0.9, 3, 0xffd34e);
  for (let i = 0; i < 12; i++) { const k = (i + 0.5) / 12, x = -5.4 + k * 3.8, y = 2.36 + k * 0.6 - Math.sin(k * PI) * 0.22; F.P(S, F.RB(0.28, 0.09, 1.5, 0.03), RAIN[i % 6], x, y, -6.6, 0, 0, 0.12); for (const s of [-1, 1]) { F.P(S, F.CY(0.022, 0.022, 0.86, 6), 0xffffff, x, y + 0.45, -6.6 + s * 0.74); F.P(S, F.CY(0.035, 0.035, 0.36, 6), 0x8a5a3c, x, y + 0.9, -6.6 + s * 0.74, 0, 0, PI / 2 + 0.12); } }
  for (let i = 0; i < 8; i++) F.P(S, F.RB(1.5, 0.1, 0.34, 0.03), RAIN[i % 6], -7, 0.26 + i * 0.29, -9.7 + i * 0.27); for (const s of [-1, 1]) F.P(S, F.CY(0.05, 0.05, 3.4, 10), 0xffffff, -7 + s * 0.82, 1.95, -8.7, 0, 0.75);
  F.P(S, F.RB(2.8, 3.0, 0.18, 0.05), 0x57cc7a, 0, 1.5, -8.68); for (let i = 0; i < 20; i++) F.P(S, new THREE.IcosahedronGeometry(0.11, 1), RAIN[(i * 5) % 6], -1.1 + (i % 5) * 0.55 + (Math.floor(i / 5) % 2) * 0.2, 0.45 + Math.floor(i / 5) * 0.68, -8.82);
  { const c = document.createElement('canvas'); c.width = 512; c.height = 512; const q = c.getContext('2d'); q.fillStyle = '#fff3d6'; q.fillRect(0, 0, 512, 512); q.lineWidth = 9; q.strokeStyle = '#7a5bd0'; for (let i = 0; i < 9; i++) { q.strokeStyle = '#' + RAIN[i % 6].toString(16).padStart(6, '0'); q.strokeRect(28 + (i % 3) * 160, 28 + Math.floor(i / 3) * 160, 136, 136); q.beginPath(); q.arc(96 + (i % 3) * 160, 96 + Math.floor(i / 3) * 160, 40, 0, 7); q.fillStyle = q.strokeStyle; if ((i * 7) % 3) q.fill(); else q.stroke(); } const T = new THREE.CanvasTexture(c); T.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(F.BX(2.6, 1.7, 0.08), pbr({ map: T })); m.position.set(-7, 1.1, -7.45); g.add(m); }
  const slideC = new THREE.CatmullRomCurve3([V(-7, 2.42, -4.7), V(-7, 2.3, -4.0), V(-7, 1.62, -2.8), V(-7, 1.42, -2.0), V(-7, 0.72, -0.7), V(-7, 0.3, 0.5), V(-7, 0.24, 1.9)]);
  const spC = new THREE.CatmullRomCurve3([V(0, 3.02, -5.75), ...Array.from({ length: 21 }, (_, i) => { const a = PI - (i / 20) * TAU; return V(2.3 + Math.cos(a) * 2.3, 2.95 - (i / 20) * 2.45, -5.2 + Math.sin(a) * 2.3); }), V(0, 0.32, -4.0), V(0, 0.24, -2.6)]);
  B.add(trough(slideC, 60, 0.58), both(0xffd34e)); B.add(trough(spC, 120, 0.6), both(0xff5c7a));
  F.P(S, F.CY(0.12, 0.12, 3.4, 14), 0xffffff, 2.3, 1.7, -5.2); F.P(S, new THREE.SphereGeometry(0.26, 16, 12), 0xffd34e, 2.3, 3.5, -5.2); for (let i = 0; i < 6; i++) { const a = PI - ((i + 1) / 7) * TAU, y = 2.6 - ((i + 1) / 7) * 2.4; F.P(S, F.CY(0.04, 0.04, 2.2, 8), 0xffffff, 2.3 + Math.cos(a) * 1.1, y, -5.2 + Math.sin(a) * 1.1, -a, 0, PI / 2); }
  box(-8.7, -5.3, -9.9, -4.3); box(-5.3, -1.7, -7.4, -5.8); box(-1.7, 1.7, -8.8, -5.3); box(-7.6, -6.4, -4.4, 1.9); col(2.6, -5.2, 2.6); box(-0.6, 0.6, -5.3, -2.6);

  // ---- swings
  const SW = { y: 3.5, L: 2.85, z: -5.2, x: [8.0, 9.9, 11.8] };
  for (const s of [-1, 1]) for (const z of [-1, 1]) F.P(S, F.CY(0.1, 0.1, 3.8, 14), 0x8f6bff, 9.9 + s * 3.0, 1.75, SW.z + z * 0.85, 0, z * -0.47); F.P(S, F.CY(0.1, 0.1, 6.3, 14), 0xffd34e, 9.9, SW.y, SW.z, 0, 0, PI / 2);
  const swings = SW.x.map((x, i) => { const s = new THREE.Group(); s.position.set(x, SW.y, SW.z); g.add(s); F.P(s, F.RB(0.72, 0.08, 0.36, 0.03), RAIN[i * 2], 0, -SW.L, 0); for (const k of [-1, 1]) F.P(s, F.CY(0.018, 0.018, SW.L, 6), 0x77788a, k * 0.32, -SW.L / 2, 0); return { s, a: 0, amp: 0.35 + i * 0.08, ph: i * 1.7 }; });
  const swingZ = SW.z; anim.push((dt, T) => swings.forEach((w, i) => { const on = ride?.id === 'swing' && ride.i === i, amp = on ? Math.min(0.95, 0.15 + ride.t * 0.11) : w.amp; w.a = Math.sin((on ? ride.t : T + w.ph) * 1.9) * amp; w.s.rotation.x = -w.a; }));
  for (const s of [-1, 1]) for (const z of [-1, 1]) col(9.9 + s * 3.0, SW.z + z * 1.6, 0.16);

  // ---- roundabout
  const MG = { x: 8.6, z: 4.4 }, mg = new THREE.Group(); mg.position.set(MG.x, 0, MG.z); g.add(mg); for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 0.14, 12, 1, false, i * TAU / 6, TAU / 6), toon(RAIN[i])); m.position.y = 0.28; m.castShadow = m.receiveShadow = true; mg.add(m); const a = (i + 0.5) * TAU / 6; F.P(mg, F.CY(0.035, 0.035, 0.85, 8), 0xffffff, Math.cos(a) * 1.85, 0.75, Math.sin(a) * 1.85); F.P(mg, F.CY(0.035, 0.035, 1.75, 8), 0xffffff, Math.cos(a) * 1.0, 1.17, Math.sin(a) * 1.0, -a, 0, PI / 2); } F.P(mg, F.CY(0.16, 0.2, 1.2, 16), 0xffd34e, 0, 0.8, 0); F.P(mg, F.CY(0.5, 0.5, 0.06, 24), 0xffd34e, 0, 1.4, 0);
  let mgV = 0.7; anim.push((dt) => { const want = ride?.id === 'round' ? 2.6 : 0.7; mgV += (want - mgV) * Math.min(1, dt * 0.6); mg.rotation.y += dt * mgV; }); col(MG.x, MG.z, 2.2);

  // ---- seesaw
  const SS = { x: -2.2, z: 11.2 }, ss = new THREE.Group(); ss.position.set(SS.x, 0.72, SS.z); g.add(ss); F.P(S, F.CY(0.1, 0.42, 0.72, 20), 0x57cc7a, SS.x, 0.36, SS.z); F.P(ss, F.RB(4.6, 0.12, 0.42, 0.05), 0xff9f45, 0, 0.03, 0); for (const s of [-1, 1]) { F.P(ss, F.RB(0.5, 0.08, 0.5, 0.03), 0x3fa9f5, s * 1.95, 0.12, 0); F.P(ss, F.CY(0.03, 0.03, 0.5, 8), 0xffffff, s * 1.5, 0.3, 0); F.P(ss, F.CY(0.03, 0.03, 0.44, 8), 0xff5c7a, s * 1.5, 0.52, 0, 0, PI / 2); }
  anim.push((dt, T) => { ss.rotation.z = Math.sin(T * 1.7) * 0.27; }); box(SS.x - 2.2, SS.x + 2.2, SS.z - 0.25, SS.z + 0.25);

  // ---- trampolines, spring riders, sandbox
  const TR = [[-10.3, 2.2], [-8.4, 4.6]]; TR.forEach(([x, z], i) => { F.P(S, F.CY(1.35, 1.35, 0.16, 36), RAIN[4 - i * 4], x, 0.05, z); F.P(S, F.CY(1.05, 1.05, 0.18, 36), 0x2d3046, x, 0.055, z); });
  const springs = [[4.2, 9.6, 0xffd21a, 'duck'], [6.5, 10.6, 0xff8fb4, 'pony']].map(([x, z, c, k], i) => { F.P(S, F.CY(0.4, 0.45, 0.1, 20), 0x77788a, x, 0.05, z); const s = new THREE.Group(); s.position.set(x, 0.1, z); s.rotation.y = 0.5 - i; g.add(s); const inn = new THREE.Group(); s.add(inn); for (let j = 0; j < 5; j++) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.03, 8, 20), toon(0x9aa0b4)); r.rotation.x = PI / 2; r.position.y = 0.06 + j * 0.08; inn.add(r); }
    F.P(inn, new THREE.SphereGeometry(0.42, 20, 14), c, 0, 0.66, 0).scale.set(0.72, 0.6, 1.25); F.P(inn, new THREE.SphereGeometry(0.24, 18, 14), c, 0, 1.12, 0.52); if (k === 'duck') { F.P(inn, new THREE.SphereGeometry(0.13, 14, 10), 0xff8a1f, 0, 1.08, 0.76).scale.set(1, 0.4, 1); } else { for (let j = 0; j < 4; j++) F.P(inn, new THREE.SphereGeometry(0.1, 10, 8), 0x8f6bff, 0, 1.34 - j * 0.13, 0.42 - j * 0.09); for (const q of [-1, 1]) F.P(inn, new THREE.ConeGeometry(0.06, 0.16, 8), c, q * 0.11, 1.36, 0.5); }
    for (const q of [-1, 1]) { F.P(inn, new THREE.SphereGeometry(0.035, 8, 8), 0x1b1b2b, q * 0.13, 1.18, 0.7); F.P(inn, F.CY(0.028, 0.028, 0.3, 8), 0xffffff, q * 0.3, 0.98, 0.34, 0, 0, PI / 2); } F.P(inn, F.RB(0.42, 0.08, 0.42, 0.03), 0xffffff, 0, 0.9, -0.08); col(x, z, 0.5); anim.push((dt, T) => { const on = ride?.id === 'spring' && ride.i === i; inn.rotation.x = Math.sin(T * (on ? 5 : 1.2)) * (on ? 0.3 : 0.03); inn.rotation.z = on ? Math.sin(T * 3.1) * 0.12 : 0; }); return { x, z, ry: 0.5 - i, inn }; });
  const SB = { x: -8.4, z: 8.8 }; for (let i = 0; i < 12; i++) { const a = i * TAU / 12; F.P(S, F.RB(1.1, 0.34, 0.3, 0.08), RAIN[i % 6], SB.x + Math.cos(a) * 2.05, 0.12, SB.z + Math.sin(a) * 2.05, -a + PI / 2); } disc(1.98, 0xf3dc9c, 0.14, SB.x, SB.z); const sandM = 0xe9c97e, castle = new THREE.Group(); castle.position.set(SB.x + 0.5, 0.14, SB.z + 0.2); g.add(castle);
  for (const [x, z, h] of [[-0.4, -0.4, 0.5], [0.4, -0.4, 0.5], [-0.4, 0.4, 0.5], [0.4, 0.4, 0.5], [0, 0, 0.75]]) { F.P(castle, F.CY(0.17, 0.2, h, 14), sandM, x, h / 2, z); F.P(castle, new THREE.ConeGeometry(0.2, 0.24, 14), sandM, x, h + 0.1, z); } F.P(castle, F.BX(0.8, 0.3, 0.8), sandM, 0, 0.15, 0); F.P(castle, F.CY(0.01, 0.01, 0.4, 6), 0xffffff, 0, 1.1, 0); F.P(castle, F.BX(0.2, 0.12, 0.01), 0xff5c7a, 0.1, 1.24, 0);
  F.P(S, F.CY(0.16, 0.12, 0.26, 16), 0x3fa9f5, SB.x - 1.2, 0.27, SB.z + 0.6); F.P(S, F.CY(0.16, 0.12, 0.26, 16), 0xff5c7a, SB.x - 0.3, 0.27, SB.z + 1.3); F.P(S, F.RB(0.1, 0.03, 0.5, 0.01), 0xffd34e, SB.x - 0.9, 0.17, SB.z - 0.9, 0.7);

  // ---- splash pad: arcs of water that come and go; running through them is fun
  const SPL = { x: 1.6, z: 1.6 }, NJ = 7, PJ = 16, drops = new THREE.InstancedMesh(new THREE.SphereGeometry(0.07, 8, 6), new THREE.MeshBasicMaterial({ color: 0xe8f8ff, transparent: true, opacity: 0.85 }), NJ * PJ), m4 = new THREE.Matrix4(); drops.frustumCulled = false; g.add(drops); for (let i = 0; i < NJ; i++) { const a = i * TAU / NJ; F.P(S, F.CY(0.12, 0.14, 0.06, 16), RAIN[i % 6], SPL.x + Math.cos(a) * 2.2, 0.04, SPL.z + Math.sin(a) * 2.2); }
  anim.push((dt, T) => { for (let i = 0; i < NJ; i++) { const a = i * TAU / NJ, pw = Math.max(0, Math.sin(T * 0.9 + i * 0.9)); for (let j = 0; j < PJ; j++) { const k = (T * 0.8 + j / PJ) % 1, r = 2.2 * (1 - k * 1.3); m4.makeScale(pw > 0.05 ? 1 : 0, pw > 0.05 ? 1 : 0, pw > 0.05 ? 1 : 0); m4.setPosition(SPL.x + Math.cos(a) * r, 0.08 + Math.sin(k * PI) * 2.1 * pw, SPL.z + Math.sin(a) * r); drops.setMatrixAt(i * PJ + j, m4); } } drops.instanceMatrix.needsUpdate = true; });
  // ---- lamp mushrooms for the evening
  const lampM = new THREE.MeshBasicMaterial({ color: 0xfff4d0 }); for (const a of [0.8, 2.75, 3.9, 5.5]) { const x = Math.cos(a) * 13.6, z = Math.sin(a) * 13.6; F.P(S, F.CY(0.16, 0.22, 1.5, 16), lampM, x, 0.75, z); F.P(S, new THREE.SphereGeometry(0.85, 24, 12, 0, TAU, 0, PI / 2), 0xff5c7a, x, 1.4, z); for (let i = 0; i < 6; i++) F.P(S, new THREE.SphereGeometry(0.12, 10, 8), 0xffffff, x + Math.cos(i * 1.05) * 0.58, 1.98, z + Math.sin(i * 1.05) * 0.58); col(x, z, 0.4); }
  const light = new Lamp(0xffdca8, 0, 30, 1.3); light.position.set(0, 6, 1); g.add(light);
  B.addObject(S); B.build(g);

  // ---- where a rider sits on each piece (local coordinates; y is the height of the feet)
  const seatOf = {
    swing: (i) => { const a = swings[i].a; return { x: SW.x[i], y: SW.y - Math.cos(a) * SW.L + 0.04, z: SW.z + Math.sin(a) * SW.L, rot: 0, tilt: -a }; },
    round: (i) => { const a = -mg.rotation.y + i * TAU / 6 + TAU / 12; return { x: MG.x + Math.cos(a) * 1.35, y: 0.37, z: MG.z + Math.sin(a) * 1.35, rot: Math.atan2(-Math.cos(a), -Math.sin(a)) + PI, low: true }; },
    seesaw: (i) => { const s = i ? 1 : -1, a = ss.rotation.z; return { x: SS.x + Math.cos(a) * 1.95 * s, y: 0.72 + Math.sin(a) * 1.95 * s + 0.16, z: SS.z, rot: -s * PI / 2 }; },
    spring: (i) => { const s = springs[i], a = s.inn.rotation.x; return { x: s.x + Math.sin(s.ry) * Math.sin(a) * 0.9, y: 1.03, z: s.z + Math.cos(s.ry) * Math.sin(a) * 0.9, rot: s.ry, tilt: a }; },
  };
  // ---- the children
  const kids = [['swing', 0], ['swing', 1], ['round', 1], ['round', 4], ['seesaw', 1], ['tramp', 1], ['spring', 1], ['sand', 0], ['run', 0], ['run', 2]].map(([on, i], n) => { const c = buildCharacter(randomLook()); c.root.scale.multiplyScalar(0.7); c.root.rotation.order = 'YXZ'; root.add(c.root); return { on, i, c, n }; });
  const KID_SIT = 0.5;
  function placeKid(k, dt) {
    let p, mode = 'sit', walk = 0, pose = null; const c = k.c;
    if (seatOf[k.on]) { p = seatOf[k.on](k.i); p.y -= p.low ? 0.2 : KID_SIT * 0.7; }
    else if (k.on === 'tramp') { const u = (t * 0.8) % 1, [x, z] = TR[1]; p = { x, z, y: 0.14 + Math.sin(u * PI) * 1.15, rot: t * 0.6 }; mode = 'pose'; const q = Math.sin(u * PI); pose = { s: [0.1 * q, 0.1 * q, 0.5 * (1 - q), 0.5 * (1 - q), -2.6 * q, -2.6 * q, -0.2, -0.2, 0.4, 0.4] }; }
    else if (k.on === 'sand') { p = { x: SB.x + 0.5, z: SB.z - 1.0, y: 0.14, rot: 0 }; mode = 'pose'; pose = kneel(t); }
    else { const a = t * 0.42 + k.i; p = { x: SPL.x + Math.cos(a) * 1.7, z: SPL.z + Math.sin(a) * 1.7, y: 0, rot: -a }; mode = 'ground'; walk = 0.6; }
    c.root.position.set(PARK.x + p.x, Y + p.y, PARK.z + p.z); c.root.rotation.set(p.tilt || 0, p.rot, 0); c.animate(dt, walk, mode, { seatY: p.low ? 0.28 : KID_SIT, pose });
  }
  const kneel = (T) => ({ s: [-1.5, -1.5, 2.3, 2.3, -0.9 + Math.sin(T * 4) * 0.25, -0.9 - Math.sin(T * 4) * 0.25, -0.6, -0.6, 0.1, 0.1], y: -0.42 });

  // ---- the player on a piece of equipment
  const stairs = [V(-7, 0, -10.4), V(-7, 2.42, -7.4), V(-7, 2.42, -5.0)], wall = [V(0, 0, -9.35), V(0, 3.02, -9.2), V(0, 3.02, -7.6), V(0, 3.02, -6.1)];
  const along = (pts, k) => { let d = pts.slice(1).map((p, i) => p.distanceTo(pts[i])), L = d.reduce((a, b) => a + b), u = k * L; for (let i = 0; i < d.length; i++) { if (u <= d[i] || i === d.length - 1) return { p: pts[i].clone().lerp(pts[i + 1], Math.min(1, u / d[i])), i }; u -= d[i]; } };
  const sit = 0.5, set = (p, rot, o = {}) => { const s = ride.seat; player.pos.set(PARK.x + p.x, Y + p.y, PARK.z + p.z); player.rot = rot; s.anim = o.anim; s.walk = o.walk; s.pose = o.pose; s.seatY = o.seatY ?? sit; player.char.root.rotation.x = o.tilt || 0; };
  const slideRide = (pts, curve, up, down, face) => (R) => { if (R.t < up) { const { p, i } = along(pts, R.t / up); if (face === 'wall' && i === 0) set(p, 0, { anim: 'pose', pose: { s: [-0.9 + Math.sin(t * 7) * 0.5, -0.9 - Math.sin(t * 7) * 0.5, 1.2, 1.2, -2.6 + Math.sin(t * 7) * 0.4, -2.6 - Math.sin(t * 7) * 0.4, -0.3, -0.3, 0.2, 0.2] } }); else set(p, 0, { anim: 'ground', walk: 0.55 }); return; }
    const k = Math.min(1, (R.t - up) / down), e = k * k * (3 - 2 * k) * 0.55 + k * 0.45, p = curve.getPointAt(e), T = curve.getTangentAt(e); if (!R.whee) { R.whee = true; sound(() => { for (let i = 0; i < 8; i++) tone(900 - i * 75, 0.16, 'sine', 0.05, i * down / 9); }); } set(V(p.x, p.y - sit + 0.18, p.z), Math.atan2(T.x, T.z), { tilt: Math.min(0.6, Math.max(0, -T.y)) * -0.4 }); if (k >= 1) R.over = true; };
  const DEF = {
    slide: { label: tx('Go down the wave slide', 'לגלוש במגלשת הגלים'), at: [-7, -10.6], end: [-7, 2.9, 0], run: slideRide(stairs, slideC, 2.6, 2.1) },
    spiral: { label: tx('Climb the wall to the spiral slide', 'לטפס בקיר למגלשת הספירלה'), at: [0, -10.0], end: [0, -1.7, 0], run: slideRide(wall, spC, 3.4, 4.2, 'wall') },
    swing: { label: tx('Sit on the swing', 'להתנדנד בנדנדה'), at: [11.8, -3.6], i: 2, end: [11.8, -3.0, 0], dur: 22, run: () => { const q = seatOf.swing(2); set(V(q.x, q.y - sit, q.z), 0, { tilt: q.tilt }); } },
    round: { label: tx('Ride the roundabout', 'לעלות על הסחרחרה'), at: [6.0, 3.4], end: [5.6, 3.2, -PI / 2], dur: 16, run: () => { const q = seatOf.round(0); set(V(q.x, q.y - 0.2, q.z), q.rot, { seatY: 0.28 }); } },
    seesaw: { label: tx('Play on the seesaw', 'לשחק בנדנדת הקרש'), at: [-4.4, 10.4], end: [-4.9, 10.0, PI], dur: 16, run: () => { const q = seatOf.seesaw(0); set(V(q.x, q.y - sit, q.z), q.rot); } },
    tramp: { label: tx('Jump on the trampoline', 'לקפוץ בטרמפולינה'), at: [...TR[0]], end: [-8.9, 1.2, PI / 2], dur: 13, run: (R) => { const n = Math.floor(R.t / 1.1), u = (R.t / 1.1) % 1, H = Math.min(3.0, 0.8 + n * 0.32), q = Math.sin(u * PI); if (n !== R.n) { R.n = n; sound(() => { tone(180, 0.2, 'sine', 0.16); tone(320 + n * 30, 0.22, 'sine', 0.09, 0.05); }); } const trick = n > 2 ? n % 3 : 0; set(V(TR[0][0], 0.14 + q * H - (q < 0.12 ? 0.08 : 0), TR[0][1]), trick === 1 ? u * TAU : 0, { anim: 'pose', pose: trick === 2 ? { s: [-1.5 * q, -1.5 * q, 0, 0, -1.3 * q, -1.3 * q, 0, 0, 0.9 * q, 0.9 * q], ls: [0.8 * q, 0.8 * q] } : { s: [0.15 * q, 0.15 * q, 0.7 * (1 - q), 0.7 * (1 - q), -2.8 * q, -2.8 * q, -0.1, -0.1, 0.35, 0.35] } }); } },
    spring: { label: tx('Ride the bouncy duck', 'לרכוב על ברווז הקפיץ'), at: [4.2, 8.7], i: 0, end: [3.4, 8.4, PI], dur: 14, run: () => { const q = seatOf.spring(0); set(V(q.x, q.y - sit, q.z), q.rot, { tilt: q.tilt }); } },
    sand: { label: tx('Build a sandcastle', 'לבנות ארמון חול'), at: [SB.x - 0.6, SB.z + 0.2], end: [SB.x + 1.6, SB.z + 2.6, 0], dur: 11, run: (R) => { castle.scale.setScalar(Math.max(0.05, Math.min(1.25, R.t / 8))); set(V(SB.x - 0.55, 0.14, SB.z + 0.2), PI / 2, { anim: 'pose', pose: kneel(t) }); } },
  };
  for (const id of RIDES) { const d = DEF[id]; zones.push({ kind: 'stall', id: 'pg_' + id, active: true, x: PARK.x + d.at[0], z: PARK.z + d.at[1], r: 1.9, label: d.label, act: () => start(id) }); }
  const sound = (f) => { if (st().settings.sound !== false) f(); };
  function start(id) { if (ride || !player) return false; ride = { id, i: DEF[id].i, t: 0, seat: {} }; player.sitAt({ x: player.pos.x, z: player.pos.z, rot: player.rot }); ride.seat = player.seat; player.char.root.rotation.order = 'YXZ'; return true; }
  function stop() {
    const d = DEF[ride.id], done = ride.over || ride.t > 4, id = ride.id; ride = null; player.seat = null; player.char.root.rotation.x = 0; player.char.root.rotation.order = 'XYZ'; castle.scale.setScalar(1); player.teleport(PARK.x + d.end[0], PARK.z + d.end[1], d.end[2]); if (!done) return;
    const s = st(), day = clock().day; if (s.play?.day !== day) s.play = { day, done: [], prize: false }; const first = !s.play.done.includes(id); changeNeeds({ fun: first ? 14 : 5 }); if (first) { s.play.done.push(id); addXP(6); } const all = s.play.done.length === RIDES.length && !s.play.prize; if (all) { s.play.prize = true; earn(40, 'fair_prize'); addXP(30); } markDirty(); onDone?.({ id, n: s.play.done.length, first, all });
  }
  let wet = 0;
  function update(dt, night, indoor) {
    if (!player) return; t += dt; const near = !indoor && Math.hypot(player.pos.x - PARK.x, player.pos.z - PARK.z) < 95; drops.visible = near; light.intensity = near ? night * 90 : 0; lampM.color.setHex(night > 0.3 ? 0xffe9a8 : 0xfff4d0);
    if (near) for (const f of anim) f(dt, t);
    for (const k of kids) { const vis = near && night < 0.55 && !(ride && ride.id === k.on && ride.i === k.i && k.on !== 'round') && Math.hypot(PARK.x - player.pos.x, PARK.z - player.pos.z) < charRange() + 5; k.c.root.visible = vis; if (vis) placeKid(k, dt); }
    if (ride) { ride.t += dt; if (player.seat !== ride.seat || (DEF[ride.id].dur && ride.t > DEF[ride.id].dur)) return stop(); DEF[ride.id].run(ride); if (ride?.over) stop(); }
    else if (near && Math.hypot(player.pos.x - PARK.x - SPL.x, player.pos.z - PARK.z - SPL.z) < 2.6 && (wet -= dt) < 0) { wet = 4; changeNeeds({ fun: 2 }); sound(() => { for (let i = 0; i < 4; i++) tone(1200 + Math.random() * 900, 0.06, 'sine', 0.03, i * 0.07); }); }
  }
  void groundAt; void stripedTexture;
  return { bind(p, cb) { player = p; onDone = cb; }, update, start, get riding() { return ride?.id || null; }, kids };
}
