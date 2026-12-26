// The plaza festival in 3D: lit stalls with their sellers, gates, light strings, a carousel you can ride, stage shows,
// floating lanterns and fireworks. Everything is built when a festival opens and removed when it closes.
import { createBigShow } from './bigshow.js';
import * as THREE from 'three';
import { Lamp } from './lightrig.js';
import * as F from './furniture.js';
import { buildFood } from './foods3d.js';
import { buildCharacter, randomLook, normalizeLook } from './character.js';
import { stripedTexture, pbr, toon, createBatch, disposeTree, charRange, Q } from './mats.js';
import { PLAZA_TOP, groundAt } from './terrain.js';
import { STALLS, SHOWS } from '../game/festdata.js';
import { MOVES } from '../game/classdata.js';
import { guitar, drums } from './classrooms.js';
import { tone } from '../game/work.js';
import { st } from '../core/state.js';
import { L } from '../core/i18n.js';

const PI = Math.PI, TAU = PI * 2, tx = (en, he) => ({ en, he });
const R = 19, CAR = { x: Math.cos(2.96) * 13.2, z: Math.sin(2.96) * 13.2 }, STAGE = { x: 18, z: 16, ry: -PI * 0.75 };
const glowMat = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending });
const bright = (c) => new THREE.MeshBasicMaterial({ color: c });

// ---------- theme ornaments that hang on the light poles and the gates
function ornament(id, col, k) {
  const g = new THREE.Group();
  if (id === 'candy') { F.P(g, F.CY(0.42, 0.42, 0.14, 28), bright(col), 0, 0, 0, 0, PI / 2); const s = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.05, 8, 28, PI * 1.6), bright(0xffffff)); s.position.z = 0.08; g.add(s); F.P(g, F.CY(0.03, 0.03, 0.75, 8), 0xffffff, 0, -0.75, 0); }
  else if (id === 'sea') { const b = new THREE.Mesh(new THREE.SphereGeometry(0.36, 18, 12), bright(col)); b.scale.set(1.3, 0.85, 0.5); g.add(b); const t = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.42, 4), bright(col)); t.rotation.z = -PI / 2; t.scale.z = 0.35; t.position.x = -0.62; g.add(t); F.P(g, new THREE.SphereGeometry(0.06, 8, 8), 0x1b1b2b, 0.28, 0.08, 0.16); }
  else if (id === 'space') { g.add(new THREE.Mesh(new THREE.SphereGeometry(0.34, 20, 14), bright(col))); const r = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.05, 6, 32), bright(0xffe9a8)); r.rotation.set(1.2, 0.3 + k, 0); g.add(r); }
  else if (id === 'flower') { for (let i = 0; i < 6; i++) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), bright(col)); p.position.set(Math.cos(i * PI / 3) * 0.29, Math.sin(i * PI / 3) * 0.29, 0); p.scale.z = 0.4; g.add(p); } F.P(g, new THREE.SphereGeometry(0.17, 12, 10), bright(0xffe27a), 0, 0, 0.07); }
  else { const b = new THREE.Mesh(new THREE.SphereGeometry(0.4, 18, 12), bright(col)); b.scale.y = 0.82; g.add(b); for (const s of [-1, 1]) F.P(g, F.CY(0.17, 0.17, 0.08, 14), 0x6b3a1f, 0, s * 0.33, 0); F.P(g, F.CY(0.02, 0.05, 0.36, 8), 0xffd34e, 0, -0.55, 0); }
  return g;
}

// a real menu item, sized for the counter
function meal(id) { const g = new THREE.Group(), f = buildFood(id), b = new THREE.Box3().setFromObject(f), s = b.getSize(new THREE.Vector3()), k = Math.min(0.46 / Math.max(s.x, s.z), 0.52 / s.y); f.scale.multiplyScalar(k); f.position.y = -b.min.y * k; g.add(f); return g; }
// ---------- one stall: counter, striped roof, bulbs, sign and its own props. Faces local +z.
function stallMesh(s, c1, c2) {
  const g = new THREE.Group(), W = 3.5;
  F.P(g, F.RB(W, 1.02, 0.85, 0.05), 0xfffaf2, 0, 0.51, 0.55); F.P(g, F.RB(W + 0.16, 0.09, 1.0, 0.03), 0xd9a066, 0, 1.06, 0.55);
  for (let i = 0; i < 7; i++) F.P(g, F.BX(W / 14, 0.94, 0.03), c1, -W / 2 + W / 14 + i * (W / 7), 0.5, 0.985);
  F.P(g, F.BX(W, 2.5, 0.06), c2, 0, 1.25, -1.05); for (const x of [-1, 1]) { F.P(g, F.CY(0.05, 0.05, 2.75, 10), 0xffffff, x * W / 2, 1.37, 0.95); F.P(g, F.CY(0.05, 0.05, 3.2, 10), 0xffffff, x * W / 2, 1.6, -1.05); }
  const roofM = pbr({ map: stripedTexture(c1, 0xffffff, 10), side: THREE.DoubleSide });
  const roof = new THREE.Mesh(new THREE.PlaneGeometry(W + 0.5, 2.6), roofM); roof.position.set(0, 3.0, 0.02); roof.rotation.x = -PI / 2 + 0.24; g.add(roof);
  for (let i = 0; i < 9; i++) { const v = new THREE.Mesh(new THREE.CircleGeometry(0.22, 14, PI, PI), toon(i % 2 ? 0xffffff : c1, { side: THREE.DoubleSide })); v.position.set(-(W + 0.5) / 2 + 0.22 + i * 0.445, 2.7, 1.29); g.add(v); }
  for (let i = 0; i < 12; i++) F.P(g, new THREE.SphereGeometry(0.055, 8, 6), bright([0xfff0a8, 0xffffff][i % 2]), -W / 2 + 0.06 + i * (W - 0.12) / 11, 2.52, 1.3).castShadow = false;
  const sg = F.sign3d(L(s.name), 2.9, 0.62, '#ffffff', '#3b2d6b', s.icon); sg.position.set(0, 3.42, 0.95); g.add(sg);
  const mv = [], on = (o, x, y, z, k = 1, ry = 0) => { o.position.set(x, y, z); o.scale.multiplyScalar(k); o.rotation.y = ry; g.add(o); return o; };
  if (s.menu) s.menu.forEach((id, i) => { for (const d of [-0.28, 0.28]) on(meal(id), -1.15 + i * 1.15 + d, 1.11, 0.62 + (d > 0 ? 0.14 : -0.1), 1, i); });
  if (s.id === 'sweets') { for (let i = 0; i < 5; i++) { const p = new THREE.Mesh(new THREE.IcosahedronGeometry(0.26, 1), toon([0xff9fd0, 0x9fe0ff, 0xffe08a, 0xd3b0ff, 0xaef0c0][i])); on(p, -1.4 + i * 0.7, 2.05, -0.85); F.P(g, F.CY(0.02, 0.02, 0.6, 6), 0xffffff, -1.4 + i * 0.7, 1.65, -0.85); } }
  if (s.id === 'popcorn') { F.P(g, F.RB(0.95, 1.0, 0.55, 0.04), 0xe5383b, -1.1, 1.75, -0.7); F.P(g, F.BX(0.8, 0.66, 0.5), 0xfff3b8, -1.1, 1.75, -0.62); F.P(g, F.RB(1.05, 0.2, 0.65, 0.05), 0xffd34e, -1.1, 2.32, -0.7); for (let i = 0; i < 18; i++) F.P(g, new THREE.IcosahedronGeometry(0.07, 0), 0xfffbe6, -1.42 + (i % 6) * 0.13, 1.5 + Math.floor(i / 6) * 0.1, -0.36); }
  if (s.id === 'grill') { F.P(g, F.RB(1.5, 0.95, 0.55, 0.04), 0x39404f, 0.9, 0.5, -0.7); F.P(g, F.BX(1.3, 0.05, 0.42), bright(0xff6a2b), 0.9, 1.0, -0.7); for (let i = 0; i < 5; i++) F.P(g, new THREE.CapsuleGeometry(0.045, 0.24, 4, 8), 0xb5541f, 0.42 + i * 0.24, 1.07, -0.7, 0, PI / 2); }
  if (s.id === 'darts') { for (let r = 0; r < 3; r++) for (let i = 0; i < 7; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), toon([0xff4d6d, 0xffd166, 0x06d6a0, 0x3fb6ff, 0xc77dff][(i + r) % 5])); b.scale.y = 1.18; on(b, -1.35 + i * 0.45, 1.35 + r * 0.42, -0.85); } }
  if (s.id === 'ducks') { F.P(g, F.RB(2.9, 0.12, 0.66, 0.05), bright(0x58cdf2), 0, 1.13, 0.6); for (let i = 0; i < 6; i++) { const d = new THREE.Group(); F.P(d, new THREE.SphereGeometry(0.13, 14, 10), 0xffd21a, 0, 0.08, 0).scale.set(1.25, 0.85, 0.9); F.P(d, new THREE.SphereGeometry(0.085, 12, 10), 0xffd21a, 0.11, 0.2, 0); F.P(d, new THREE.ConeGeometry(0.035, 0.09, 8), 0xff8a1f, 0.21, 0.2, 0, 0, 0, -PI / 2); on(d, -1.15 + i * 0.46, 1.19, 0.6); mv.push((dt, t) => { d.position.x = ((i * 0.46 + t * 0.25) % 2.7) - 1.35; d.position.y = 1.19 + Math.sin(t * 3 + i) * 0.015; }); } }
  if (s.id === 'rings') { for (let i = 0; i < 6; i++) { F.P(g, F.CY(0.09, 0.11, 0.42, 14), [0x2f9e67, 0x8f3f9e, 0x2f6fb5][i % 3], -1.2 + i * 0.48, 1.32, 0.45); F.P(g, F.CY(0.035, 0.05, 0.16, 10), 0xffffff, -1.2 + i * 0.48, 1.6, 0.45); } for (let i = 0; i < 4; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.025, 8, 24), toon([0xff4d6d, 0xffd34e][i % 2])); r.position.set(1.2, 1.13 + i * 0.05, 0.8); r.rotation.x = PI / 2; g.add(r); } }
  if (['rings', 'gifts', 'wheel', 'hammer'].includes(s.id)) for (let i = 0; i < 4; i++) on(teddy([0xc98a4b, 0xffa9c9, 0x9fd0ff, 0xfff1d6][i]), -1.2 + i * 0.8, 1.72, -0.82, s.id === 'gifts' ? 1 : 0.85);
  if (s.id === 'gifts') for (let i = 0; i < 5; i++) giftBox(g, -1.35 + i * 0.66, 1.1, 0.6, [0xff5c8a, 0x7c5cff, 0x3fc79a, 0xffb84d, 0x3f9bff][i], 0.36);
  if (s.id === 'free') { for (let i = 0; i < 6; i++) giftBox(g, -1.1 + (i % 3) * 1.05, 1.1 + Math.floor(i / 3) * 0.42, 0.55, [0xff5c8a, 0x7c5cff, 0x3fc79a, 0xffb84d, 0x3f9bff, 0xe5383b][i], 0.44); const ht = heart(0xff4d6d); on(ht, 0, 2.0, -0.6, 1); mv.push((dt, t) => { ht.scale.setScalar(1 + Math.sin(t * 4) * 0.08); }); }
  if (s.id === 'hammer') { F.P(g, F.RB(0.5, 3.6, 0.16, 0.04), 0xfffaf2, 2.35, 1.8, 0.9); for (let i = 0; i < 9; i++) F.P(g, F.BX(0.34, 0.24, 0.05), bright(new THREE.Color().setHSL(0.33 - i * 0.04, 0.85, 0.55).getHex()), 2.35, 0.55 + i * 0.32, 1.0); F.P(g, new THREE.SphereGeometry(0.24, 16, 12), 0xffd34e, 2.35, 3.75, 0.9); F.P(g, F.CY(0.32, 0.36, 0.22, 20), 0xe5383b, 2.35, 0.11, 1.45); const puck = F.P(g, F.RB(0.42, 0.12, 0.08, 0.02), 0x2b2350, 2.35, 0.5, 1.06); mv.push((dt, t) => { puck.position.y = 0.45 + Math.abs(Math.sin(t * 0.9)) * 2.7; }); }
  if (s.id === 'wheel') { const w = new THREE.Group(); for (let i = 0; i < 10; i++) { const m = new THREE.Mesh(new THREE.CircleGeometry(0.95, 10, i * TAU / 10, TAU / 10), bright([0xff5c8a, 0xffd34e, 0x3fc79a, 0x3f9bff, 0x9a80ff][i % 5])); w.add(m); } F.P(w, F.CY(0.14, 0.14, 0.1, 18), 0xffffff, 0, 0, 0.03, 0, PI / 2); w.add(new THREE.Mesh(new THREE.TorusGeometry(0.97, 0.05, 8, 40), toon(0xffffff))); w.position.set(0, 1.95, -0.3); g.add(w); mv.push((dt, t) => { w.rotation.z = t * 0.7; }); }
  if (s.id === 'photo') { const fr = new THREE.Group(); for (const [a, b, w, h] of [[0, 1.15, 2.6, 0.2], [0, -0.75, 2.6, 0.2], [-1.25, 0.2, 0.2, 2.0], [1.25, 0.2, 0.2, 2.0]]) F.P(fr, F.RB(w, h, 0.1, 0.04), 0xffd34e, a, b, 0); for (let i = 0; i < 10; i++) F.P(fr, new THREE.SphereGeometry(0.13, 10, 8), [0xff5c8a, 0xffffff, 0x9a80ff][i % 3], Math.cos(i * TAU / 10) * 1.32, 0.2 + Math.sin(i * TAU / 10) * 1.05, 0.08); fr.position.set(0, 1.62, 0.4); g.add(fr); }
  return { g, mv };
}
function teddy(c) { const g = new THREE.Group(); F.P(g, new THREE.SphereGeometry(0.17, 14, 12), c, 0, 0.16, 0); F.P(g, new THREE.SphereGeometry(0.14, 14, 12), c, 0, 0.4, 0); for (const s of [-1, 1]) { F.P(g, new THREE.SphereGeometry(0.055, 10, 8), c, s * 0.11, 0.52, 0); F.P(g, new THREE.SphereGeometry(0.065, 10, 8), c, s * 0.17, 0.2, 0.06); F.P(g, new THREE.SphereGeometry(0.075, 10, 8), c, s * 0.1, 0.05, 0.12); F.P(g, new THREE.SphereGeometry(0.018, 6, 6), 0x1b1b2b, s * 0.05, 0.43, 0.13); } F.P(g, new THREE.SphereGeometry(0.055, 10, 8), 0xfff1dc, 0, 0.37, 0.115); return g; }
function giftBox(g, x, y, z, c, k) { F.P(g, F.RB(k, k * 0.8, k, 0.03), c, x, y + k * 0.4, z); F.P(g, F.BX(k * 0.2, k * 0.82, k * 1.02), 0xffffff, x, y + k * 0.41, z); F.P(g, F.BX(k * 1.02, k * 0.82, k * 0.2), 0xffffff, x, y + k * 0.41, z); for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.TorusGeometry(k * 0.15, k * 0.05, 6, 14), toon(0xffffff)); b.position.set(x + s * k * 0.15, y + k * 0.92, z); b.rotation.y = s * 0.5; g.add(b); } }
function heart(c) { const s = new THREE.Shape(); s.moveTo(0, -0.35); s.bezierCurveTo(-0.6, 0.05, -0.35, 0.5, 0, 0.2); s.bezierCurveTo(0.35, 0.5, 0.6, 0.05, 0, -0.35); const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.14, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 }), bright(c))); return g; }

// ---------- the carousel
function carousel(cols) {
  const g = new THREE.Group(), spin = new THREE.Group(), horses = []; g.add(spin);
  F.P(g, F.CY(3.0, 3.1, 0.18, 48), 0xffe3f0, 0, 0.09, 0); F.P(spin, F.CY(2.85, 2.85, 0.1, 48), 0xfff6e6, 0, 0.23, 0); F.P(spin, F.CY(0.5, 0.6, 3.3, 24), cols[0], 0, 1.9, 0);
  for (let i = 0; i < 8; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 1.7), bright(i % 2 ? 0xffe9a8 : 0xffffff)); m.position.set(Math.sin(i * PI / 4) * 0.6, 1.8, Math.cos(i * PI / 4) * 0.6); m.rotation.y = i * PI / 4; spin.add(m); }
  const roof = new THREE.Mesh(new THREE.ConeGeometry(3.35, 1.3, 16, 1, true), pbr({ map: stripedTexture(cols[0], 0xffffff, 16), side: THREE.DoubleSide })); roof.position.y = 4.25; spin.add(roof);
  F.P(spin, F.CY(3.35, 3.35, 0.34, 48, true), cols[2], 0, 3.5, 0).material.side = THREE.DoubleSide; F.P(spin, new THREE.SphereGeometry(0.22, 16, 12), 0xffd34e, 0, 5.0, 0);
  for (let i = 0; i < 28; i++) F.P(spin, new THREE.SphereGeometry(0.06, 8, 6), bright(i % 2 ? 0xfff0a8 : 0xffffff), Math.cos(i * TAU / 28) * 3.38, 3.5, Math.sin(i * TAU / 28) * 3.38).castShadow = false;
  for (let i = 0; i < 8; i++) {
    const a = i * TAU / 8, h = new THREE.Group(), c = [0xffffff, 0xffc8dd, 0xbde0fe, 0xfff1c9][i % 4], m = [0x8a5a3c, 0xff5c8a, 0x5b6ee1, 0xffa62b][i % 4];
    F.P(h, new THREE.CapsuleGeometry(0.2, 0.62, 6, 14), c, 0, 0.72, 0, 0, PI / 2); F.P(h, new THREE.CapsuleGeometry(0.11, 0.36, 6, 12), c, 0, 1.02, 0.42, 0, 0.5); F.P(h, new THREE.CapsuleGeometry(0.1, 0.2, 6, 12), c, 0, 1.24, 0.62, 0, 1.3);
    for (let k = 0; k < 5; k++) F.P(h, new THREE.SphereGeometry(0.075, 8, 8), m, 0, 1.36 - k * 0.1, 0.42 - k * 0.06); F.P(h, new THREE.CapsuleGeometry(0.06, 0.34, 4, 8), m, 0, 0.68, -0.6, 0, -0.5);
    for (const s of [-1, 1]) { F.P(h, F.CY(0.05, 0.04, 0.5, 8), c, s * 0.12, 0.36, 0.34, 0, -0.5); F.P(h, F.CY(0.05, 0.04, 0.5, 8), c, s * 0.12, 0.36, -0.34, 0, 0.5); F.P(h, new THREE.SphereGeometry(0.022, 6, 6), 0x1b1b2b, s * 0.085, 1.28, 0.64); F.P(h, new THREE.ConeGeometry(0.035, 0.1, 6), c, s * 0.05, 1.38, 0.54); }
    F.P(h, F.RB(0.44, 0.08, 0.4, 0.03), cols[i % 4], 0, 0.93, 0); F.P(h, F.CY(0.025, 0.025, 3.2, 8), 0xffd34e, 0, 1.7, 0.12);
    const hold = new THREE.Group(); hold.position.set(Math.cos(a) * 2.1, 0.25, Math.sin(a) * 2.1); hold.rotation.y = -a + PI; hold.add(h); spin.add(hold); horses.push({ h, a, i });
  }
  return { g, spin, horses };
}

// the artists of a show, standing around the origin of g and facing +z (also used by the hotel's evening show)
export function stageCast(id, g, cast = [], fx = []) {
    const P = (look, x, z, mode, pose) => { const c = buildCharacter(normalizeLook({ ...randomLook(), hat: null, ...look })); c.root.position.set(x, 0, z); g.add(c.root); cast.push({ c, mode, pose }); return c; };
    if (id === 'concert') {
      P({ top: 'top_dress_gold', hair: 'long' }, 0, 1.6, 'pose', (t) => ({ s: [0, -0.15, 0.1, 0.3, -1.1, -2.2 + Math.sin(t * 2) * 0.4, -1.9, -0.3, 0.1, 0.5], bob: 0.12 })); F.P(g, F.CY(0.02, 0.02, 1.35, 8), 0x333344, 0, 0.67, 1.95); F.P(g, new THREE.SphereGeometry(0.06, 10, 8), 0x22222a, 0, 1.38, 1.93);
      P({}, -2.8, 0.7, 'pose', (t) => ({ s: [-0.1, 0.1, 0.1, 0.1, -0.5, -0.7 + Math.sin(t * 9) * 0.12, -1.3, -1.4, 0.35, 0.1], bob: 0.1 })); const gt = guitar(0xe63946); gt.position.set(-2.8, 0.62, 0.98); gt.rotation.z = -1.15; g.add(gt);
      P({}, 2.8, 0.7, 'pose', (t) => ({ s: [-0.1, 0.1, 0.1, 0.1, -0.7 + Math.sin(t * 7) * 0.12, -0.5, -1.4, -1.3, 0.1, 0.35], bob: 0.1 })); const g2 = guitar(0x3f9bff); g2.position.set(2.8, 0.62, 0.98); g2.rotation.z = 1.15; g.add(g2);
      P({}, 0, -2.0, 'pose', (t) => ({ s: [-1.35, -1.35, 1.4, 1.4, -1.1 + Math.sin(t * 10) * 0.35, -1.1 - Math.sin(t * 10) * 0.35, -0.7, -0.7, 0.1, 0.1], y: -0.28 })); const dr = drums(); dr.position.set(0, 0, -1.25); g.add(dr);
    }
    if (id === 'dance') [[0, 1.4], [-2.4, 0.2], [2.4, 0.2], [-1.3, -1.4], [1.3, -1.4]].forEach(([x, z], i) => P({ top: 'top_crop_pink', bottom: 'bot_joggers', shoes: 'shoes_white' }, x, z, 'pose', (t) => MOVES.dance[Math.floor(t / 1.2 + (i > 2 ? 0 : 0)) % 5].pose));
    if (id === 'magic') {
      P({ top: 'top_shirt_white', bottom: 'bot_pants_black', shoes: 'shoes_black', hat: 'hat_top' }, -0.6, 0.4, 'pose', (t) => ({ s: [0, 0, 0, 0, -1.3 + Math.sin(t * 1.6) * 0.5, -2.1 + Math.cos(t * 1.3) * 0.4, -0.5, -0.5, 0.3, 0.5] })); P({ top: 'top_dress_gold' }, 3.0, -0.4, 'pose', (t) => ({ s: [0, 0, 0, 0, 0, -0.2, 0, -0.2, 0.3, 1.5 + Math.sin(t) * 0.2] }));
      F.P(g, F.RB(1.5, 0.95, 0.7, 0.04), 0x5b3fe0, 0.9, 0.48, 1.0); F.P(g, F.RB(1.6, 0.06, 0.8, 0.02), 0xffd34e, 0.9, 0.98, 1.0); F.P(g, F.CY(0.24, 0.24, 0.4, 24, true), 0x1b1b2b, 0.9, 1.22, 1.0).material.side = THREE.DoubleSide; F.P(g, F.CY(0.4, 0.4, 0.03, 24), 0x1b1b2b, 0.9, 1.02, 1.0);
      const bun = new THREE.Group(); F.P(bun, new THREE.SphereGeometry(0.15, 14, 12), 0xffffff, 0, 0, 0); for (const s of [-1, 1]) { F.P(bun, new THREE.CapsuleGeometry(0.035, 0.2, 4, 8), 0xffffff, s * 0.06, 0.23, 0, 0, 0, -s * 0.15); F.P(bun, new THREE.SphereGeometry(0.02, 6, 6), 0x1b1b2b, s * 0.055, 0.03, 0.135); } F.P(bun, new THREE.SphereGeometry(0.02, 6, 6), 0xff7aa2, 0, -0.02, 0.15); g.add(bun); fx.push((dt, t) => bun.position.set(0.9, 1.22 + Math.max(-0.12, Math.sin(t * 1.1)) * 0.36, 1.0));
      for (let i = 0; i < 12; i++) { const c = F.P(g, F.RB(0.24, 0.34, 0.012, 0.005), i % 2 ? 0xffffff : 0xff5c8a, 0, 0, 0); fx.push((dt, t) => { const a = t * 0.9 + i * TAU / 12; c.position.set(-0.6 + Math.cos(a) * 1.7, 2.1 + Math.sin(t * 1.7 + i) * 0.35, 0.4 + Math.sin(a) * 1.7); c.rotation.y = -a + PI / 2; }); }
    }
    if (id === 'circus') {
      const colr = { hair: 'curly', hairColor: 0xff5a2b, top: 'top_tee_stripe', bottom: 'bot_joggers', hat: 'hat_party' }; P(colr, -1.6, 1.2, 'pose', (t) => ({ s: [0, 0, 0.1, 0.1, -0.7 + Math.sin(t * 6) * 0.25, -0.7 - Math.sin(t * 6) * 0.25, -1.1, -1.1, 0.15, 0.15], bob: 0.05 }));
      for (let i = 0; i < 5; i++) { const b = F.P(g, new THREE.SphereGeometry(0.12, 14, 10), [0xff4d6d, 0xffd34e, 0x3fc79a, 0x3f9bff, 0x9a80ff][i], 0, 0, 0); fx.push((dt, t) => { const k = (t * 0.75 + i / 5) % 1, d = Math.floor(t * 0.75 + i / 5) % 2 ? 1 : -1; b.position.set(-1.6 + d * (k - 0.5) * 0.8, 1.15 + Math.sin(k * PI) * 1.7, 1.62); }); }
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.62, 28, 20), pbr({ map: stripedTexture(0xe5383b, 0xffffff, 8) })); g.add(ball); const cl = P({ ...colr, hairColor: 0x3f9bff }, 1.8, 0.6, 'pose', (t) => ({ s: [Math.sin(t * 3) * 0.2, -Math.sin(t * 3) * 0.2, 0.2, 0.2, 0, 0, 0, 0, 1.4 + Math.sin(t * 2.2) * 0.25, 1.4 - Math.sin(t * 2.2) * 0.25] })); fx.push((dt, t) => { const x = 1.9 + Math.sin(t * 0.9) * 1.5; ball.position.set(x, 0.62, 0.4); ball.rotation.z = -x / 0.62; cl.root.position.set(x, 1.24, 0.4); });
    }
    return { cast, fx };
}

export function createFestival({ scene, colliders, zones, player, cam, onStall, onShow, onRide }) {
  let fest = null, show = null, t = 0, fireOn = false, ride = null, musicT = 0, beatN = 0; const sky = [];
  const add = (list, arr) => list.push(...arr), drop = (list, arr) => arr.forEach((x) => { const i = list.indexOf(x); if (i >= 0) list.splice(i, 1); });

  function open(theme) {
    if (fest?.theme.id === theme.id) return; close();
    const root = new THREE.Group(), anim = [], cols = [], zs = [], people = [], [c1, c2, c3, c4] = theme.cols, pal = [c1, c2, c3, c4], B = createBatch(60); root.position.y = PLAZA_TOP; scene.add(root);
    // stalls and sellers
    STALLS.forEach((s, i) => {
      const a = (s.a * PI) / 180, x = Math.cos(a) * R, z = Math.sin(a) * R, ry = Math.atan2(-Math.cos(a), -Math.sin(a)), { g, mv } = stallMesh(s, pal[i % 4], new THREE.Color(pal[(i + 1) % 4]).lerp(new THREE.Color(0xffffff), 0.45).getHex());
      g.position.set(x, 0, z); g.rotation.y = ry; root.add(g); if (mv.length) anim.push((dt, tt) => mv.forEach((f) => f(dt, tt)));
      const P = buildCharacter({ ...randomLook(), hat: 'hat_party' }); P.root.position.set(x + Math.sin(ry) * -0.45, PLAZA_TOP, z + Math.cos(ry) * -0.45); P.root.rotation.y = ry; scene.add(P.root); people.push({ c: P, w: 2 + i * 1.7 });
      const w = Math.abs(Math.cos(ry)) * 1.8 + Math.abs(Math.sin(ry)) * 1.0, d = Math.abs(Math.sin(ry)) * 1.8 + Math.abs(Math.cos(ry)) * 1.0; cols.push({ minX: x - w, maxX: x + w, minZ: z - d, maxZ: z + d, h: 0 });
      zs.push({ kind: 'stall', id: 'fs_' + s.id, active: true, x: Math.cos(a) * 16.6, z: Math.sin(a) * 16.6, r: 2.1, label: s.act, act: () => onStall(s) });
    });
    // visitors strolling from stall to stall, stopping to look
    const nv = { high: 14, medium: 9, low: 5 }[Q.level] || 9;
    for (let i = 0; i < nv; i++) { const P = buildCharacter({ ...randomLook(), ...(i % 4 === 0 ? { hat: 'hat_party' } : {}) }); scene.add(P.root); people.push({ c: P, w: 99, a: (i / nv) * TAU, dir: i % 2 ? 1 : -1, r: i % 2 ? 16.9 : 16.2, stop: Math.random() * 6, go: 4 + Math.random() * 8 }); }
    // light poles, strings of bulbs and hanging ornaments
    const bulbs = [], lineP = [], N = 12, top = [0, 8.4, 0], hang = (p, q, n, sag) => { let prev = null; for (let i = 0; i <= n; i++) { const k = i / n, v = [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k - Math.sin(k * PI) * sag, p[2] + (q[2] - p[2]) * k]; if (prev) lineP.push(...prev, ...v); if (i && i < n) bulbs.push(v); prev = v; } };
    const poles = Array.from({ length: N }, (_, i) => { const a = (i * TAU) / N + 0.2; return [Math.cos(a) * 22.2, 5.3, Math.sin(a) * 22.2]; });
    poles[1] = [18 - 2.3, 8.1, 16 - 2.3];   // the stage frame carries the strings here
    poles.forEach((p, i) => { hang(p, top, 20, 1.3); hang(p, poles[(i + 1) % N], 11, 0.8); if (i === 1) return; B.add(F.CY(0.07, 0.1, 5.4, 10), toon(0xffffff), p[0], 2.7, p[2]); B.add(F.CY(0.3, 0.34, 0.25, 14), toon(pal[i % 4]), p[0], 0.12, p[2]); const o = ornament(theme.id, pal[i % 4], i); o.position.set(p[0], 5.85, p[2]); o.rotation.y = Math.atan2(-p[0], -p[2]); root.add(o); anim.push((dt, tt) => { o.rotation.z = Math.sin(tt * 1.4 + i) * 0.12; }); cols.push({ x: p[0], z: p[2], r: 0.25 }); });
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lineP, 3)); root.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x4a3f7a })));
    const im = new THREE.InstancedMesh(new THREE.SphereGeometry(0.105, 8, 6), bright(0xffffff), bulbs.length), m4 = new THREE.Matrix4(), cc = [...pal, 0xfff3c0].map((c) => new THREE.Color(c).lerp(new THREE.Color(0xffffff), 0.25)); bulbs.forEach(([x, y, z], i) => { im.setMatrixAt(i, m4.makeTranslation(x, y, z)); im.setColorAt(i, cc[i % 5]); }); root.add(im);
    let step = 0, stepT = 0; anim.push((dt) => { stepT += dt; if (stepT < 0.5) return; stepT = 0; step++; for (let i = 0; i < bulbs.length; i++) im.setColorAt(i, cc[(i + step) % 5]); im.instanceColor.needsUpdate = true; });
    // flags between the poles
    for (let i = 0; i < N; i++) { const p = poles[i], q = poles[(i + 1) % N]; for (let k = 1; k < 9; k++) { const u = k / 9, f = new THREE.Shape(); f.moveTo(-0.17, 0); f.lineTo(0.17, 0); f.lineTo(0, -0.42); B.add(new THREE.ShapeGeometry(f), toon(pal[k % 4], { side: THREE.DoubleSide }), p[0] + (q[0] - p[0]) * u, 4.75 - Math.sin(u * PI) * 0.7, p[2] + (q[2] - p[2]) * u, Math.atan2(-(p[0] + q[0]), -(p[2] + q[2]))); } }
    // three gates
    for (const deg of [15, 75, 225]) { const a = (deg * PI) / 180, g = new THREE.Group(); for (const s of [-1, 1]) { F.P(g, F.CY(0.28, 0.34, 4.4, 18), pal[0], s * 3, 2.2, 0); for (let k = 0; k < 5; k++) F.P(g, F.CY(0.3, 0.32, 0.3, 18), 0xffffff, s * 3, 0.5 + k * 0.85, 0); const o = ornament(theme.id, pal[2], k3(s)); o.position.set(s * 3, 4.95, 0); o.scale.setScalar(1.35); g.add(o); cols.push({ x: Math.cos(a) * 27.8 - Math.sin(a) * s * 3, z: Math.sin(a) * 27.8 + Math.cos(a) * s * 3, r: 0.4 }); }
      const sg = F.sign3d(L(theme.name), 5.2, 1.05, '#' + new THREE.Color(pal[0]).getHexString(), '#ffffff', 'star'); sg.position.set(0, 4.5, 0.12); g.add(sg); const s2 = F.sign3d(L(theme.name), 5.2, 1.05, '#' + new THREE.Color(pal[0]).getHexString(), '#ffffff', 'star'); s2.position.set(0, 4.5, -0.12); s2.rotation.y = PI; g.add(s2);
      for (let k = 0; k < 13; k++) F.P(g, new THREE.SphereGeometry(0.09, 8, 6), bright(0xfff0a8), -2.6 + k * 0.433, 5.1, 0).castShadow = false; g.position.set(Math.cos(a) * 27.8, 0, Math.sin(a) * 27.8); g.rotation.y = PI / 2 - a; root.add(g); }
    // the carousel
    const car = carousel(pal); car.g.position.set(CAR.x, 0, CAR.z); root.add(car.g); cols.push({ x: CAR.x, z: CAR.z, r: 3.15 }); anim.push((dt, tt) => { car.spin.rotation.y = tt * 0.55; for (const h of car.horses) h.h.position.y = Math.sin(tt * 2.2 + h.i * 1.6) * 0.17; });
    zs.push({ kind: 'stall', id: 'fs_carousel', active: true, x: CAR.x * 0.7, z: CAR.z * 0.7, r: 2.3, label: tx('Ride the carousel (4 ₪)', 'לעלות על הקרוסלה (4 ₪)'), act: () => onRide() });
    // warm light on the ground
    const gm = glowMat(0xffc46b, 0); STALLS.forEach((s) => { const a = (s.a * PI) / 180, c = new THREE.Mesh(new THREE.CircleGeometry(2.7, 28).rotateX(-PI / 2), gm); c.position.set(Math.cos(a) * 17.2, 0.03, Math.sin(a) * 17.2); c.renderOrder = 3; root.add(c); });
    const lights = [[12, 0], [-12, 0], [0, -14]].map(([x, z]) => { const l = new Lamp(0xffd9a0, 0, 26, 1.4); l.position.set(x, 5, z); root.add(l); return l; });
    // helium balloons
    const bal = new THREE.InstancedMesh(new THREE.SphereGeometry(0.34, 14, 10), toon(0xffffff), 30); for (let i = 0; i < 30; i++) bal.setColorAt(i, new THREE.Color(pal[i % 4])); root.add(bal); anim.push((dt, tt) => { for (let i = 0; i < 30; i++) { const s = STALLS[i % STALLS.length], a = (s.a * PI) / 180 + (i % 3 - 1) * 0.045; bal.setMatrixAt(i, m4.makeTranslation(Math.cos(a) * 19.9 + Math.sin(tt + i) * 0.08, 4.3 + (i % 3) * 0.34 + Math.sin(tt * 1.3 + i) * 0.1, Math.sin(a) * 19.9)); } bal.instanceMatrix.needsUpdate = true; });
    // Thursday: lanterns rise over the whole plaza
    if (theme.id === 'lantern') { const n = 70, l = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.26, 0.2, 0.5, 8), bright(0xffb454), n); root.add(l); anim.push((dt, tt) => { for (let i = 0; i < n; i++) { const y = 5 + ((i * 3.7 + tt * 0.5) % 34), a = i * 2.4 + tt * 0.02; l.setMatrixAt(i, m4.makeTranslation(Math.cos(a) * (7 + (i % 9) * 2.6), y, Math.sin(a) * (7 + (i % 9) * 2.6))); } l.instanceMatrix.needsUpdate = true; }); zs.push({ kind: 'stall', id: 'fs_wish', active: true, x: 0, z: -9.6, r: 2.4, label: tx('Launch a wish lantern', 'להפריח פנס משאלות'), act: () => onStall({ kind: 'wish' }) }); }
    B.build(root); add(colliders, cols); add(zones, zs); fest = { theme, root, anim, cols, zs, people, gm, lights, car };
  }
  const k3 = (s) => (s + 1) / 2;
  function close() { if (!fest) return; if (ride) endRide(); drop(colliders, fest.cols); drop(zones, fest.zs); for (const p of fest.people) { scene.remove(p.c.root); disposeTree(p.c.root); } scene.remove(fest.root); disposeTree(fest.root); fest = null; }

  // ---------- stage shows
  function setShow(id) {
    if (show?.id === id) return; if (show) { show.band?.dispose(); drop(zones, [show.zone]); scene.remove(show.g); disposeTree(show.g); show = null; } if (!id) return;
    const g = new THREE.Group(); g.position.set(STAGE.x, PLAZA_TOP + 1.2, STAGE.z); g.rotation.y = STAGE.ry; scene.add(g); const cast = [], fx = [];
    const D = Math.floor(st().time.minutes / 1440), four = ['stars', 'bolts', 'mika', 'neon'], live = id === 'concert' || id === 'dance' ? createBigShow({ g, ids: id === 'dance' ? ['neon', 'stars'] : four.map((q, i) => four[(i + D) % 4]), stage: STAGE, colliders, zones, player, cam, burst }) : null; if (!live) stageCast(id, g, cast, fx);
        // the crowd in front of the stage
    const na = { high: 10, medium: 7, low: 4 }[Q.level] || 7;
    if (!live) for (let i = 0; i < na; i++) { const c = buildCharacter(randomLook()), x = (i % 2 ? 1 : -1) * (2.3 + Math.floor(i / 2) % 3 * 1.35), z = 5.9 + Math.floor(i / 6) * 1.7 + (i % 3) * 0.3; c.root.position.set(x, -1.2, z); c.root.rotation.y = PI + Math.atan2(x, z) * 0.7; g.add(c.root); cast.push({ c, mode: 'pose', pose: (t) => { const u = t + i * 1.7, up = Math.sin(u * 0.9) > 0.2; return { s: up ? [0, 0, 0, 0, -2.7 + Math.sin(u * 7) * 0.2, -2.7 - Math.sin(u * 7) * 0.2, -0.3, -0.3, 0.25, 0.25] : [0, 0, 0.05, 0.05, -1.1, -1.1, -1.2 + Math.sin(u * 11) * 0.12, -1.2 + Math.sin(u * 11) * 0.12, -0.12, -0.12], bob: 0.06 }; } }); }
    const S = SHOWS[id], zone = { kind: 'stall', id: 'show_' + id, active: true, x: STAGE.x - 5.6, z: STAGE.z - 5.6, r: 3.4, label: S.act, act: () => onShow(id) }; zones.push(zone); const spot = new Lamp(0xfff0dc, 0, 13, 1.3); spot.position.set(0, 4.2, 4.6); g.add(spot); show = { id, g, cast, fx, zone, spot, band: live };
  }

  // ---------- fireworks and wish lanterns
  const FN = 90, bursts = Array.from({ length: 7 }, () => { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(FN * 3), 3)); const m = new THREE.Points(geo, new THREE.PointsMaterial({ size: 1.0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); m.frustumCulled = false; m.visible = false; scene.add(m); return { m, life: 0, v: new Float32Array(FN * 3) }; }); let fireT = 0;
  function burst() { const b = bursts.find((x) => x.life <= 0); if (!b) return; b.life = 2.4; b.o = [(Math.random() - 0.5) * 60, 30 + Math.random() * 16, -30 - Math.random() * 25]; b.m.material.color.setHSL(Math.random(), 1, 0.52); b.m.visible = true; const heartShape = Math.random() < 0.2; for (let i = 0; i < FN; i++) { let x, y, z; if (heartShape) { const a = (i / FN) * TAU; x = 0.055 * 16 * Math.sin(a) ** 3; y = 0.055 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)); z = 0; } else { const u = Math.random() * 2 - 1, a = Math.random() * TAU, q = Math.sqrt(1 - u * u); x = Math.cos(a) * q; y = u; z = Math.sin(a) * q; } const s = heartShape ? 9 : 8 + Math.random() * 3; b.v[i * 3] = x * s; b.v[i * 3 + 1] = y * s; b.v[i * 3 + 2] = z * s; } if (Math.hypot(player.pos.x, player.pos.z) < 90 && sound()) { tone(90, 0.5, 'triangle', 0.12); tone(55, 0.7, 'sine', 0.16, 0.05); } }
  function launch() { const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.32, 0.8, 10), bright(0xffb454))); F.P(g, F.CY(0.34, 0.34, 0.05, 10), 0x7a3f1f, 0, -0.42, 0); for (const r of [0.75, 1.05]) g.add(new THREE.Mesh(new THREE.SphereGeometry(r, 18, 14), glowMat(0xffa040, 0.1))); g.position.set(player.pos.x + Math.sin(player.rot) * 0.8, player.pos.y + 1.6, player.pos.z + Math.cos(player.rot) * 0.8); scene.add(g); sky.push({ g, t: 0 }); }
  const sound = () => st().settings.sound !== false;

  // ---------- carousel ride: about 14 seconds
  function startRide() { if (!fest || ride) return false; const k = fest.car.horses.reduce((b, h) => { const w = h.h.getWorldPosition(new THREE.Vector3()), d = Math.hypot(w.x - player.pos.x, w.z - player.pos.z); return d < b.d ? { h, d } : b; }, { d: 1e9 }).h; ride = { h: k, t: 14, seat: { x: 0, z: 0, rot: 0, y: 0, seatY: 0.95 } }; player.sitAt(ride.seat); return true; }
  function endRide() { ride = null; player.seat = null; player.teleport(CAR.x * 0.66, CAR.z * 0.66, Math.atan2(-CAR.x, -CAR.z)); }
  const v3 = new THREE.Vector3(), q4 = new THREE.Quaternion(), fw = new THREE.Vector3();

  function update(dt, night, indoor) {
    t += dt; const d = Math.hypot(player.pos.x, player.pos.z), near = !indoor && d < 130;
    if (fest) {
      fest.root.visible = !indoor; if (near) for (const f of fest.anim) f(dt, t);
      fest.gm.opacity = Math.max(0, night - 0.2) * 0.42; for (const l of fest.lights) l.intensity = near ? Math.max(0, night - 0.15) * 70 : 0;
      for (const p of fest.people) { const vis = !indoor && Math.hypot(p.c.root.position.x - player.pos.x, p.c.root.position.z - player.pos.z) < charRange(); p.c.root.visible = vis;
        if (p.a !== undefined) {
          let k = 0; if (p.stop > 0) { p.stop -= dt; p.go = 5 + Math.random() * 9; } else if ((p.go -= dt) <= 0) { p.stop = 3 + Math.random() * 5; if (Math.random() < 0.4) p.c.wave = 1.2; } else if (Math.hypot(p.c.root.position.x - player.pos.x, p.c.root.position.z - player.pos.z) > 1.1) { p.a += (p.dir * 1.25 * dt) / p.r; k = 0.32; }
          p.c.root.position.set(Math.cos(p.a) * p.r, groundAt(Math.cos(p.a) * p.r, Math.sin(p.a) * p.r), Math.sin(p.a) * p.r); p.c.root.rotation.y = k ? Math.atan2(-Math.sin(p.a) * p.dir, Math.cos(p.a) * p.dir) : Math.atan2(Math.cos(p.a), Math.sin(p.a)); if (vis) p.c.animate(dt, k, 'ground'); continue;
        }
        if (!vis) continue; p.w -= dt; if (p.w < 0) { p.w = 7 + Math.random() * 9; p.c.wave = 1.3; } p.c.animate(dt, 0, 'ground'); }
      if (ride) { ride.t -= dt; if (ride.t <= 0 || player.seat !== ride.seat) endRide(); else { ride.h.h.getWorldPosition(v3); ride.h.h.getWorldQuaternion(q4); fw.set(0, 0, 1).applyQuaternion(q4); player.pos.set(v3.x, v3.y, v3.z); player.rot = Math.atan2(fw.x, fw.z); } }
    }
    show?.band?.update(dt, near, night);
    if (show) { show.g.visible = near; if (near) { show.spot.intensity = 6 + night * 34; for (const c of show.cast) c.c.animate(dt, 0, c.mode, { pose: c.pose(t) }); for (const f of show.fx) f(dt, t); } }
    // a soft party beat close to the stage or the carousel
    if (near && ((show && !show.band) || (fest && !show)) && sound()) { const ds = show ? Math.hypot(player.pos.x - STAGE.x, player.pos.z - STAGE.z) : Math.hypot(player.pos.x - CAR.x, player.pos.z - CAR.z), vol = Math.max(0, 1 - ds / 30); if ((musicT -= dt) <= 0) { musicT = show ? 0.24 : 0.3; const k = beatN++; if (vol > 0.02) { const S = show ? [523, 659, 784, 659, 587, 698, 880, 698, 523, 659, 784, 1047, 988, 784, 698, 587] : [523, 659, 784, 1047, 784, 659, 587, 698, 880, 698, 587, 494]; tone(S[k % S.length] * (show?.id === 'magic' ? 0.75 : 1), 0.22, show ? 'triangle' : 'sine', 0.045 * vol); if (show && show.id !== 'magic') { if (k % 2 === 0) tone(k % 4 ? 180 : 75, 0.12, 'sine', 0.13 * vol); } } } }
    if (fireOn && !indoor && (fireT -= dt) <= 0) { fireT = 0.35 + Math.random() * 0.55; burst(); }
    for (const b of bursts) { if (b.life <= 0) continue; b.life -= dt; const a = 2.4 - b.life, k = 1 - Math.exp(-a * 1.7), p = b.m.geometry.attributes.position; for (let i = 0; i < FN; i++) p.setXYZ(i, b.o[0] + b.v[i * 3] * k, b.o[1] + b.v[i * 3 + 1] * k - a * a * 0.9, b.o[2] + b.v[i * 3 + 2] * k); p.needsUpdate = true; b.m.material.opacity = Math.min(1, b.life / 1.1); if (b.life <= 0) b.m.visible = false; }
    for (let i = sky.length - 1; i >= 0; i--) { const s = sky[i]; s.t += dt; s.g.position.y += dt * Math.min(1.6, 0.4 + s.t * 0.25); s.g.position.x += Math.sin(s.t * 0.7) * dt * 0.3; if (s.t > 45) { scene.remove(s.g); disposeTree(s.g); sky.splice(i, 1); } }
  }
  return { open, close, setShow, update, startRide, launch, refresh() { if (!fest) return; const th = fest.theme; close(); open(th); }, set fireworks(v) { fireOn = v; }, get fireworks() { return fireOn; }, get theme() { return fest?.theme || null; }, get show() { return show?.id || null; }, get band() { return show?.band || null; }, get riding() { return !!ride; }, burst };
}
