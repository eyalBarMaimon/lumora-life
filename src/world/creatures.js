// Pets, pet wearables, pet furniture and eggs as 3D models. Used by the pet follower, the home pet corner and the
// catalog product photos. Pets face +z and stand on y = 0 (about 1.3 m long before the follower's scale).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { toon, basic, mesh } from './mats.js';
import { PET_WEAR } from './data.js';

const geoCache = new Map();
const G = (k, f) => { if (!geoCache.has(k)) geoCache.set(k, f()); return geoCache.get(k); };
const SPH = (r, w = 16, h = 12) => G(`s${r}|${w}`, () => new THREE.SphereGeometry(r, w, h));
const CAP = (r, l) => G(`c${r}|${l}`, () => new THREE.CapsuleGeometry(r, l, 6, 12));
const CONE = (r, h, n = 10) => G(`k${r}|${h}|${n}`, () => new THREE.ConeGeometry(r, h, n));
const CYL = (a, b, h, n = 16) => G(`y${a}|${b}|${h}|${n}`, () => new THREE.CylinderGeometry(a, b, h, n));
const TOR = (r, t, arc = Math.PI * 2) => G(`t${r}|${t}|${arc}`, () => new THREE.TorusGeometry(r, t, 8, 24, arc));
const RB = (w, h, d, r = 0.05) => G(`rb${w}|${h}|${d}|${r}`, () => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2 - 0.005, h / 2 - 0.005, d / 2 - 0.005)));
const BOX = (w, h, d) => G(`b${w}|${h}|${d}`, () => new THREE.BoxGeometry(w, h, d));
const glow = (c) => basic(c);

// ---------------- species ----------------
// plan: quad (four legs), bird, turtle. Colors and parts give every species its own look.
export const SPECIES = {
  dog: { plan: 'quad', col: 0xd2a679, light: 0xfff3e0, ears: 'flop', earCol: 0x8a5a35, tail: 'thin' },
  cat: { plan: 'quad', col: 0x9a9aa8, light: 0xe4e4ec, ears: 'point', tail: 'long', whisk: true },
  rabbit: { plan: 'quad', col: 0xffffff, light: 0xffe4ec, ears: 'long', tail: 'puff', inner: 0xffb3c7 },
  hamster: { plan: 'quad', col: 0xf0b36b, light: 0xfff1da, ears: 'round', tail: 'none', chubby: 1.25, legs: 0.6 },
  fox: { plan: 'quad', col: 0xffa64d, light: 0xfff3e0, ears: 'point', tail: 'fluffy', glow: true },
  redpanda: { plan: 'quad', col: 0xc8502a, light: 0xfff1e6, ears: 'point', tail: 'ringed', ring: 0x7a2c14, legCol: 0x3a1f14 },
  panda: { plan: 'quad', col: 0xffffff, light: 0xffffff, ears: 'round', earCol: 0x232328, legCol: 0x232328, patches: 0x232328, tail: 'puff', chubby: 1.15 },
  koala: { plan: 'quad', col: 0x9ea3ad, light: 0xe8e8ee, ears: 'fluffy', tail: 'none', bigNose: true, chubby: 1.1 },
  lion: { plan: 'quad', col: 0xe8b04a, light: 0xfff0cc, ears: 'round', tail: 'tuft', mane: 0xb5651d },
  axolotl: { plan: 'quad', col: 0xffa3c7, light: 0xffd3e4, ears: 'none', tail: 'flat', gills: 0xff5c8a, legs: 0.55 },
  unicorn: { plan: 'quad', col: 0xffffff, light: 0xfff0fa, ears: 'point', tail: 'mane', mane: 'rainbow', horn: 0xffd34e, legs: 1.35 },
  moonunicorn: { plan: 'quad', col: 0xc9d8ff, light: 0xeef3ff, ears: 'point', tail: 'mane', mane: 0x9b7bff, horn: 0x9be7ff, legs: 1.35, glowHorn: true, sparkle: 0xffffff },
  dragon: { plan: 'quad', col: 0x2ec4b6, light: 0xbff5e8, ears: 'none', tail: 'dragon', horns: 0xfff1c9, wings: 0x1b8f84, spikes: 0xffd34e },
  stardragon: { plan: 'quad', col: 0x3a2f8f, light: 0x9b7bff, ears: 'none', tail: 'dragon', horns: 0xffe08a, wings: 0x7c5cff, spikes: 0x9be7ff, sparkle: 0xfff6cf, glowEyes: 0x9be7ff },
  galaxycat: { plan: 'quad', col: 0x1f1a4a, light: 0x7c5cff, ears: 'point', tail: 'long', sparkle: 0xffffff, glowEyes: 0xffd34e, inner: 0xff7eb6 },
  parrot: { plan: 'bird', col: 0x2ecc71, belly: 0xffd34e, wing: 0x3a86ff, beak: 0x3a3a40, crest: 0xff4d6d, tailCol: 0xff4d6d },
  owl: { plan: 'bird', col: 0x9a7556, belly: 0xeedcbc, wing: 0x7a5a3e, beak: 0xffb238, tufts: true, bigEyes: true },
  penguin: { plan: 'bird', col: 0x26262e, belly: 0xffffff, wing: 0x26262e, beak: 0xffa53b, short: true },
  phoenix: { plan: 'bird', col: 0xff6b35, belly: 0xffd23f, wing: 0xff3d2e, beak: 0xffd34e, crest: 0xffd23f, tailCol: 0xffd23f, glowWings: true, longTail: true },
  turtle: { plan: 'turtle', col: 0x8bc34a, shell: 0x6b8f3a, rim: 0xc9a66b },
};

export function buildPetMesh(type, opts = {}) {
  const sp = SPECIES[type] || SPECIES.dog;
  const g = new THREE.Group();
  const shiny = opts.shiny;
  const T = (c) => (shiny ? toon(c, { roughness: 0.3, metalness: 0.55 }) : toon(c));
  const m = sp.glow ? glow(sp.col) : T(shiny ? shinyCol(sp.col) : sp.col);
  const light = T(sp.light ?? 0xffffff);
  const body = new THREE.Group(); g.add(body);
  const head = new THREE.Group(); body.add(head);
  const anchors = { hat: new THREE.Group(), neck: new THREE.Group(), back: new THREE.Group() };
  const legs = [], wings = [];
  let tail = new THREE.Group();
  const add = (parent, geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, s) => { const o = mesh(geo, mat, x, y, z); o.rotation.set(rx, ry, rz); if (s) o.scale.set(...s); parent.add(o); return o; };
  // big cartoon eyes: dark oval, coloured iris, two sparkles; pink blush under each eye
  const IRIS = { cat: 0x58c46a, fox: 0xd98a2b, dragon: 0xffc83d, stardragon: 0x9be7ff, unicorn: 0x9b7bff, moonunicorn: 0x6ec6ff, axolotl: 0xff5c8a, parrot: 0x3a86ff, owl: 0xffb238, phoenix: 0xffb238, turtle: 0x3d8b3d, lion: 0xc27a1a, rabbit: 0xff7aa2 };
  const blushM = toon(0xff9fb8, { transparent: true, opacity: 0.8 });
  const eyes = (parent, y, z, spread, r = 0.065) => {
    r *= 1.35;
    for (const x of [-spread, spread]) {
      add(parent, SPH(r, 14, 10), sp.glowEyes ? glow(sp.glowEyes) : toon(0x1a1226), x, y, z, 0, 0, 0, [1, 1.2, 0.7]);
      if (!sp.glowEyes) add(parent, SPH(r * 0.66, 12, 8), toon(IRIS[type] ?? 0x8a5530), x, y - r * 0.28, z + r * 0.36, 0, 0, 0, [1, 1, 0.5]);
      add(parent, SPH(r * 0.36, 8, 6), basic(0xffffff), x + r * 0.3, y + r * 0.45, z + r * 0.6);
      add(parent, SPH(r * 0.17, 6, 4), basic(0xffffff), x - r * 0.32, y - r * 0.4, z + r * 0.64);
    }
    for (const x of [-spread * 1.5, spread * 1.5]) add(parent, SPH(r * 0.72, 10, 8), blushM, x, y - r * 1.7, z - r * 0.45, 0, 0, 0, [1, 0.55, 0.35]);
  };
  const smile = (parent, y, z, w = 0.034) => { for (const x of [-w, w]) add(parent, TOR(w, 0.009, Math.PI), toon(0x2b2350), x, y, z, 0, 0, Math.PI); };

  if (sp.plan === 'quad') {
    const ch = sp.chubby || 1, lg = sp.legs || 1;
    const legH = 0.21 * lg, bodyY = 0.38 + legH;
    add(body, CAP(0.34 * ch, 0.42), m, 0, bodyY, 0, Math.PI / 2);
    add(body, SPH(0.22 * ch, 12, 10), light, 0, bodyY + 0.12, 0.36, 0, 0, 0, [1.1, 1, 0.7]);   // chest fluff
    add(body, SPH(0.28 * ch, 12, 10), light, 0, bodyY - 0.08, 0.28);
    head.position.set(0, bodyY + 0.42, 0.46 + (ch - 1) * 0.2); head.scale.setScalar(1.2);   // chibi: big round head
    add(head, SPH(0.36, 22, 16), m, 0, 0, 0, 0, 0, 0, [1.06, 0.96, 1]);
    add(head, SPH(sp.bigNose ? 0.12 : 0.2, 12, 10), sp.bigNose ? toon(0x2b2350) : light, 0, -0.1, 0.26, 0, 0, 0, sp.bigNose ? [1, 1.3, 0.8] : null);
    if (!sp.bigNose) { add(head, SPH(0.06, 10, 8), toon(sp.inner && sp.ears === 'long' ? 0xff8fb0 : 0x2b2350), 0, -0.02, 0.45, 0, 0, 0, [1.25, 0.85, 1]); add(head, SPH(0.018, 6, 4), basic(0xffffff), 0.02, 0.0, 0.5); }
    smile(head, -0.1, sp.bigNose ? 0.33 : 0.44);
    if (!sp.horn && !sp.horns && !sp.mane) for (const [x, y, z, r] of [[-0.07, 0.3, 0.06, 0.08], [0.07, 0.31, 0.04, 0.08], [0, 0.35, 0.0, 0.07]]) add(head, SPH(r, 10, 8), m, x, y, z);   // fur tuft
    if (sp.patches) for (const x of [-0.14, 0.14]) add(head, SPH(0.1, 10, 8), toon(sp.patches), x, 0.07, 0.27, 0, 0, x > 0 ? -0.5 : 0.5, [1, 1.3, 0.6]);
    eyes(head, 0.08, 0.31, 0.14, sp.bigEyes ? 0.09 : 0.065);
    if (sp.whisk) for (const s of [-1, 1]) for (const k of [-1, 1]) add(head, CYL(0.006, 0.006, 0.3, 4), toon(0x2b2350), s * 0.2, -0.08 + k * 0.03, 0.36, 0, 0, Math.PI / 2 + k * 0.15 * s);
    const earM = sp.earCol ? T(sp.earCol) : m;
    if (sp.ears === 'long') for (const x of [-0.12, 0.12]) { add(head, CAP(0.08, 0.45), m, x, 0.45, -0.05); add(head, CAP(0.04, 0.38), toon(sp.inner || 0xffb3c7), x, 0.46, -0.0); }
    else if (sp.ears === 'flop') for (const x of [-0.3, 0.3]) add(head, CAP(0.09, 0.22), earM, x, 0.05, -0.02, 0, 0, x > 0 ? -0.4 : 0.4);
    else if (sp.ears === 'point') for (const x of [-0.18, 0.18]) { add(head, CONE(0.12, 0.28, 12), earM, x, 0.33, 0, 0, 0, x > 0 ? -0.25 : 0.25); add(head, CONE(0.065, 0.17, 10), toon(sp.inner || 0xffb3c7), x * 0.97, 0.31, 0.05, 0, 0, x > 0 ? -0.25 : 0.25); }
    else if (sp.ears === 'round') for (const x of [-0.24, 0.24]) { add(head, SPH(0.12, 12, 10), earM, x, 0.27, -0.02, 0, 0, 0, [1, 1, 0.5]); add(head, SPH(0.07, 10, 8), toon(sp.earCol ? 0x4a4a55 : 0xffb3c7), x, 0.27, 0.03, 0, 0, 0, [1, 1, 0.35]); }
    else if (sp.ears === 'fluffy') for (const x of [-0.33, 0.33]) { add(head, SPH(0.17, 10, 8), m, x, 0.2, -0.02, 0, 0, 0, [1, 1, 0.45]); add(head, SPH(0.1, 8, 6), light, x * 1.02, 0.2, 0.04, 0, 0, 0, [1, 1, 0.4]); }
    if (sp.mane === 'rainbow' || typeof sp.mane === 'number') {
      const cols = sp.mane === 'rainbow' ? [0xff5c8a, 0xffbe0b, 0x8ac926, 0x3a86ff, 0x9b5de5] : [sp.mane];
      if (type === 'lion') add(head, TOR(0.33, 0.14), T(sp.mane), 0, 0, -0.08, 0, 0, 0);
      else { for (let i = 0; i < 5; i++) add(head, SPH(0.12, 10, 8), T(cols[i % cols.length]), 0, 0.36 - i * 0.04, 0.12 - i * 0.13, 0, 0, 0, [0.7, 1, 1]); for (let i = 0; i < 5; i++) add(body, SPH(0.11, 10, 8), T(cols[(i + 2) % cols.length]), 0, head.position.y - 0.05 - i * 0.07, head.position.z - 0.35 - i * 0.08, 0, 0, 0, [0.6, 1, 1]); }
    }
    if (sp.horn) add(head, CONE(0.06, 0.4, 8), sp.glowHorn ? glow(sp.horn) : toon(sp.horn, { roughness: 0.3, metalness: 0.5 }), 0, 0.42, 0.14, 0.35);
    if (sp.horns) for (const x of [-0.16, 0.16]) add(head, CONE(0.05, 0.28, 6), toon(sp.horns), x, 0.36, -0.08, -0.5);
    if (sp.gills) for (const s of [-1, 1]) for (let k = 0; k < 3; k++) add(head, CAP(0.03, 0.16), toon(sp.gills), s * 0.34, 0.12 - k * 0.1, -0.05, 0, 0, s * (0.9 + k * 0.35));
    if (sp.wings) for (const s of [-1, 1]) { const w = new THREE.Group(); w.position.set(s * 0.28, bodyY + 0.25, 0.05); body.add(w); add(w, RB(0.6, 0.04, 0.42, 0.02), T(sp.wings), s * 0.3, 0.05, 0, 0, 0, s * 0.35); for (let k = 0; k < 3; k++) add(w, CONE(0.05, 0.22, 4), T(sp.wings), s * (0.15 + k * 0.18), -0.02, -0.25, Math.PI / 2); wings.push(w); }
    if (sp.spikes) for (let k = 0; k < 4; k++) add(body, CONE(0.06, 0.16, 5), toon(sp.spikes), 0, bodyY + 0.36, 0.25 - k * 0.2);
    if (sp.sparkle) for (let k = 0; k < 7; k++) add(body, SPH(0.03, 6, 4), glow(sp.sparkle), Math.sin(k * 2.3) * 0.36, bodyY + Math.cos(k * 1.7) * 0.25, Math.sin(k * 1.1) * 0.45);
    // tail
    tail = new THREE.Group(); tail.position.set(0, bodyY + 0.12, -0.55); body.add(tail);
    const tt = sp.tail;
    if (tt === 'thin' || tt === 'long') add(tail, CAP(0.06, tt === 'long' ? 0.5 : 0.35), m, 0, 0.15, -0.12, -0.9);
    else if (tt === 'puff') add(tail, SPH(0.13, 10, 8), sp.legCol ? T(sp.col) : light, 0, 0, -0.06);
    else if (tt === 'fluffy') { add(tail, CAP(0.13, 0.55), m, 0, 0.15, -0.2, -1.0); add(tail, SPH(0.12, 10, 8), light, 0, 0.42, -0.42); }
    else if (tt === 'ringed') for (let k = 0; k < 5; k++) add(tail, SPH(0.13, 10, 8), toon(k % 2 ? sp.ring : sp.col), 0, 0.06 + k * 0.08, -0.08 - k * 0.11);
    else if (tt === 'tuft') { add(tail, CAP(0.04, 0.5), m, 0, 0.12, -0.2, -1.1); add(tail, SPH(0.08, 8, 6), T(sp.mane), 0, 0.12, -0.5); }
    else if (tt === 'mane') { const cols = sp.mane === 'rainbow' ? [0xff5c8a, 0xffbe0b, 0x8ac926, 0x3a86ff, 0x9b5de5] : [sp.mane, sp.light]; for (let k = 0; k < 5; k++) add(tail, SPH(0.1, 8, 6), T(cols[k % cols.length]), 0, -k * 0.09, -0.06 - k * 0.07); }
    else if (tt === 'dragon') { for (let k = 0; k < 5; k++) add(tail, SPH(0.15 - k * 0.025, 10, 8), m, 0, -k * 0.05, -0.08 - k * 0.15); add(tail, CONE(0.1, 0.22, 4), toon(sp.spikes), 0, -0.25, -0.85, -Math.PI / 2); }
    else if (tt === 'flat') add(tail, RB(0.06, 0.32, 0.6, 0.03), toon(sp.gills || sp.col), 0, 0.02, -0.3);
    // legs
    const legM = sp.legCol ? T(sp.legCol) : m;
    for (const [x, z] of [[-0.2, 0.26], [0.2, 0.26], [-0.2, -0.26], [0.2, -0.26]]) { const l = add(body, CAP(0.095, legH), legM, x * ch, legH / 2 + 0.08, z); add(l, SPH(0.1, 12, 8), light, 0, -legH / 2 - 0.035, 0.03, 0, 0, 0, [1.15, 0.6, 1.3]); legs.push(l); }   // round paws
    anchors.hat.position.set(0, 0.33, 0); head.add(anchors.hat);
    anchors.neck.position.set(0, bodyY + 0.22, 0.38); body.add(anchors.neck);
    anchors.back.position.set(0, bodyY + 0.3 * ch, -0.05); body.add(anchors.back);
    g.userData.size = 1.3;
  } else if (sp.plan === 'bird') {
    const bm = sp.glowWings ? glow(sp.col) : m;
    add(body, SPH(0.42, 18, 14), bm, 0, 0.62, 0, 0, 0, 0, [1, 1.15, 1]);
    add(body, SPH(0.32, 14, 10), T(sp.belly), 0, 0.56, 0.16, 0, 0, 0, [1, 1.2, 0.8]);
    head.position.set(0, 1.12, 0.06); body.add(head);
    add(head, SPH(0.3, 16, 12), bm, 0, 0, 0);
    if (sp.bigEyes) for (const x of [-0.12, 0.12]) add(head, SPH(0.11, 10, 8), toon(0xfff3c4), x, 0.03, 0.22, 0, 0, 0, [1, 1, 0.4]);
    eyes(head, 0.04, sp.bigEyes ? 0.27 : 0.24, sp.bigEyes ? 0.12 : 0.13, sp.bigEyes ? 0.07 : 0.055);
    add(head, CONE(0.07, 0.2, 6), toon(sp.beak), 0, -0.05, 0.32, Math.PI / 2);
    if (sp.crest) for (let k = 0; k < 3; k++) add(head, CAP(0.035, 0.18), sp.glowWings ? glow(sp.crest) : toon(sp.crest), (k - 1) * 0.05, 0.32, -0.05 - k * 0.03, -0.4 - k * 0.15);
    if (sp.tufts) for (const x of [-0.18, 0.18]) add(head, CONE(0.07, 0.2, 5), m, x, 0.27, -0.02, 0, 0, x > 0 ? -0.3 : 0.3);
    for (const s of [-1, 1]) { const w = new THREE.Group(); w.position.set(s * 0.38, 0.8, 0); body.add(w); add(w, SPH(0.24, 12, 8), sp.glowWings ? glow(sp.wing) : T(sp.wing), s * 0.05, -0.15, -0.02, 0, 0, 0, [0.35, sp.short ? 0.9 : 1.3, 0.85]); wings.push(w); }
    tail = new THREE.Group(); tail.position.set(0, 0.45, -0.38); body.add(tail);
    const tc = sp.tailCol || sp.wing;
    for (let k = -1; k <= 1; k++) add(tail, CAP(0.05, sp.longTail ? 0.75 : sp.short ? 0.08 : 0.35), sp.glowWings ? glow(tc) : T(tc), k * 0.08, -0.1, -0.15, sp.longTail ? -1.2 : -0.9, 0, k * 0.25);
    for (const x of [-0.13, 0.13]) { const l = add(body, CYL(0.035, 0.035, 0.24, 6), toon(sp.beak), x, 0.14, 0.05); add(l, BOX(0.12, 0.03, 0.16), toon(sp.beak), 0, -0.12, 0.04); legs.push(l); }
    anchors.hat.position.set(0, 0.27, 0); head.add(anchors.hat);
    anchors.neck.position.set(0, 0.92, 0.12); body.add(anchors.neck);
    anchors.back.position.set(0, 0.82, -0.25); body.add(anchors.back);
    g.userData.size = 1.2;
  } else {
    // turtle
    add(body, SPH(0.5, 18, 12, 0), toon(sp.shell), 0, 0.42, 0, 0, 0, 0, [1, 0.62, 1.15]);
    add(body, CYL(0.52, 0.52, 0.08, 24), toon(sp.rim), 0, 0.3, 0, 0, 0, 0, [1, 1, 1.15]);
    for (let k = 0; k < 6; k++) add(body, CYL(0.12, 0.12, 0.03, 6), toon(shinyCol(sp.shell)), Math.sin(k * 1.05) * 0.28, 0.68 - (k === 0 ? 0 : 0.04), Math.cos(k * 1.05) * 0.3, -0.15 * Math.cos(k * 1.05), 0, 0.15 * Math.sin(k * 1.05));
    head.position.set(0, 0.42, 0.62); body.add(head);
    add(head, SPH(0.2, 14, 10), m, 0, 0, 0, 0, 0, 0, [1, 0.9, 1.15]);
    eyes(head, 0.06, 0.18, 0.09, 0.045);
    for (const [x, z] of [[-0.38, 0.38], [0.38, 0.38], [-0.38, -0.38], [0.38, -0.38]]) { const l = add(body, CAP(0.1, 0.1), m, x, 0.16, z); legs.push(l); }
    tail = new THREE.Group(); tail.position.set(0, 0.3, -0.58); body.add(tail); add(tail, CONE(0.07, 0.2, 6), m, 0, 0, -0.08, -Math.PI / 2);
    anchors.hat.position.set(0, 0.17, 0); head.add(anchors.hat); anchors.hat.scale.setScalar(0.7);
    anchors.neck.position.set(0, 0.38, 0.5); body.add(anchors.neck); anchors.neck.scale.setScalar(0.75);
    anchors.back.position.set(0, 0.74, 0); body.add(anchors.back);
    g.userData.size = 1.2;
  }
  if (shiny) for (let k = 0; k < 5; k++) add(body, SPH(0.035, 6, 4), glow(0xfff1a8), Math.sin(k * 2.1) * 0.5, 0.9 + Math.cos(k * 1.3) * 0.2, Math.cos(k * 2.7) * 0.5);
  Object.assign(g.userData, { tail, legs, body, head, wings, anchors, plan: sp.plan });
  if (opts.wear) dressPet(g, opts.wear);
  return g;
}
const shinyCol = (c) => new THREE.Color(c).lerp(new THREE.Color(0xffe27a), 0.35).getHex();

// ---------------- pet wearables ----------------
export function buildWearable(item) {
  const g = new THREE.Group();
  const c = toon(item.color, item.metal ? { roughness: 0.25, metalness: 0.7 } : {});
  const a = toon(item.accent ?? 0xffffff, item.metalAccent ? { roughness: 0.25, metalness: 0.7 } : {});
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, s) => { const o = mesh(geo, mat, x, y, z); o.rotation.set(rx, ry, rz); if (s) o.scale.set(...s); g.add(o); return o; };
  switch (item.style) {
    case 'party': add(CONE(0.14, 0.38, 16), c, 0, 0.17, 0); add(SPH(0.05, 8, 6), a, 0, 0.38, 0); add(TOR(0.13, 0.025), a, 0, 0.0, 0, Math.PI / 2); break;
    case 'crown': add(CYL(0.16, 0.15, 0.12, 14, true), c, 0, 0.05, 0); for (let k = 0; k < 6; k++) { const th = (k / 6) * Math.PI * 2; add(CONE(0.04, 0.1, 4), c, Math.sin(th) * 0.15, 0.15, Math.cos(th) * 0.15); add(SPH(0.025, 6, 4), a, Math.sin(th) * 0.16, 0.06, Math.cos(th) * 0.16); } break;
    case 'beanie': add(SPH(0.24, 16, 10), c, 0, -0.04, 0, 0, 0, 0, [1, 0.75, 1]); add(TOR(0.22, 0.04), a, 0, -0.04, 0, Math.PI / 2); add(SPH(0.07, 8, 6), a, 0, 0.16, 0); break;
    case 'tophat': add(CYL(0.24, 0.24, 0.025, 20), c, 0, 0, 0); add(CYL(0.14, 0.14, 0.28, 18), c, 0, 0.14, 0); add(CYL(0.145, 0.145, 0.05, 18), a, 0, 0.05, 0); break;
    case 'wizard': add(CONE(0.2, 0.5, 16), c, 0, 0.22, -0.03, -0.2); add(CYL(0.28, 0.28, 0.02, 20), c, 0, 0, 0); for (let k = 0; k < 4; k++) add(SPH(0.025, 6, 4), basic(item.accent ?? 0xffd34e), Math.sin(k * 1.6) * 0.12, 0.12 + k * 0.07, 0.08); break;
    case 'flowers': for (let k = 0; k < 8; k++) { const th = (k / 8) * Math.PI * 2; add(SPH(0.055, 8, 6), toon([item.color, item.accent ?? 0xffffff, 0xffd34e][k % 3]), Math.sin(th) * 0.2, 0, Math.cos(th) * 0.2); } add(TOR(0.2, 0.02), toon(0x5fae5a), 0, -0.01, 0, Math.PI / 2); break;
    case 'bow': add(SPH(0.09, 10, 8), c, -0.09, 0.02, 0.05, 0, 0, 0, [1.2, 0.8, 0.5]); add(SPH(0.09, 10, 8), c, 0.09, 0.02, 0.05, 0, 0, 0, [1.2, 0.8, 0.5]); add(SPH(0.045, 8, 6), a, 0, 0.02, 0.07); g.position.x = 0.14; break;
    case 'cap': add(SPH(0.22, 16, 10, 0), c, 0, -0.02, 0, 0, 0, 0, [1, 0.6, 1]); add(CYL(0.2, 0.2, 0.025, 16), a, 0, -0.05, 0.16, 0, 0, 0, [0.8, 1, 0.7]); break;
    case 'collar': add(TOR(0.2, 0.035), c, 0, 0, 0, Math.PI / 2 + 0.5); add(CYL(0.06, 0.06, 0.015, 12), a, 0, -0.17, 0.12, Math.PI / 2 - 0.3); break;
    case 'bandana': add(TOR(0.2, 0.03), c, 0, 0, 0, Math.PI / 2 + 0.5); add(CONE(0.17, 0.25, 3), c, 0, -0.17, 0.12, Math.PI + 0.4, 0, 0, [1, 1, 0.25]); for (let k = 0; k < 4; k++) add(SPH(0.02, 6, 4), a, (k - 1.5) * 0.06, -0.12 - (k % 2) * 0.05, 0.16); break;
    case 'bowtie': add(TOR(0.2, 0.02), toon(0xffffff), 0, 0, 0, Math.PI / 2 + 0.5); add(CONE(0.07, 0.12, 4), c, -0.07, -0.12, 0.17, 0, 0, Math.PI / 2); add(CONE(0.07, 0.12, 4), c, 0.07, -0.12, 0.17, 0, 0, -Math.PI / 2); add(SPH(0.03, 6, 4), a, 0, -0.12, 0.18); break;
    case 'scarf': add(TOR(0.21, 0.06), c, 0, 0, 0, Math.PI / 2 + 0.5); add(RB(0.1, 0.3, 0.04, 0.02), c, 0.1, -0.2, 0.12, 0.3, 0, 0.2); add(RB(0.1, 0.03, 0.045, 0.01), a, 0.1, -0.3, 0.12, 0.3, 0, 0.2); break;
    case 'pearls': for (let k = 0; k < 16; k++) { const th = (k / 16) * Math.PI * 2; const o = add(SPH(0.032, 8, 6), c, Math.sin(th) * 0.2, 0, Math.cos(th) * 0.2); o.position.applyAxisAngle(new THREE.Vector3(1, 0, 0), 0.5); } break;
    case 'cape': add(RB(0.55, 0.04, 0.62, 0.02), c, 0, 0.02, -0.1, 0.1); add(RB(0.5, 0.02, 0.56, 0.02), a, 0, -0.005, -0.1, 0.1); add(TOR(0.08, 0.02), toon(0xffd34e, { metalness: 0.6, roughness: 0.3 }), 0, 0.03, 0.22, Math.PI / 2); break;
    case 'angelwings': for (const s of [-1, 1]) for (let k = 0; k < 3; k++) add(SPH(0.16 - k * 0.03, 10, 8), c, s * (0.18 + k * 0.12), 0.15 + k * 0.06, -0.05, 0, 0, s * 0.5, [1, 0.5, 0.25]); break;
    case 'backpack': add(RB(0.36, 0.22, 0.3, 0.06), c, 0, 0.06, -0.05); add(RB(0.3, 0.08, 0.14, 0.03), a, 0, 0.02, 0.14); for (const s of [-1, 1]) add(RB(0.03, 0.03, 0.4, 0.01), a, s * 0.12, 0.0, -0.05); break;
    case 'sweater': add(CAP(0.4, 0.3), c, 0, -0.32, 0.02, Math.PI / 2, 0, 0, [1, 1, 0.9]); add(TOR(0.3, 0.05), a, 0, -0.3, 0.32, 0, 0, 0); break;
    case 'tutu': for (let k = 0; k < 14; k++) { const th = (k / 14) * Math.PI * 2; add(CONE(0.1, 0.22, 4), c, Math.sin(th) * 0.4, -0.3, Math.cos(th) * 0.45, Math.cos(th) * 1.2, 0, -Math.sin(th) * 1.2); } break;
    default: add(SPH(0.08), c, 0, 0, 0);
  }
  return g;
}
export function dressPet(petMesh, wear = {}, items) {
  const { anchors } = petMesh.userData;
  if (!anchors) return;
  for (const slot of ['hat', 'neck', 'back']) {
    anchors[slot].clear();
    const id = wear[slot]; if (!id) continue;
    const def = (items || PET_WEAR).find((x) => x.id === id);
    if (def) anchors[slot].add(buildWearable(def));
  }
}

// ---------------- pet furniture ----------------
export function buildPetFurniture(item) {
  const g = new THREE.Group();
  const c = toon(item.color), a = toon(item.accent ?? 0xffffff);
  const wood = toon(0xb07a46), dark = toon(0x3a3a40);
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, s) => { const o = mesh(geo, mat, x, y, z); o.rotation.set(rx, ry, rz); if (s) o.scale.set(...s); g.add(o); return o; };
  switch (item.style) {
    case 'roundbed': add(TOR(0.42, 0.16), c, 0, 0.16, 0, Math.PI / 2); add(CYL(0.45, 0.45, 0.12, 24), a, 0, 0.08, 0); add(SPH(0.12, 10, 8), toon(0xffffff), 0.15, 0.2, 0.1, 0, 0, 0, [1.4, 0.5, 1]); break;
    case 'basket': add(CYL(0.5, 0.42, 0.34, 20, true), wood, 0, 0.17, 0); add(TOR(0.5, 0.04), wood, 0, 0.34, 0, Math.PI / 2); add(CYL(0.44, 0.44, 0.1, 20), c, 0, 0.1, 0); add(SPH(0.4, 14, 8), a, 0, 0.12, 0, 0, 0, 0, [1, 0.25, 1]); break;
    case 'castle': add(RB(1.0, 0.18, 0.9, 0.05), c, 0, 0.09, 0); for (const [x, z] of [[-0.42, -0.36], [0.42, -0.36], [-0.42, 0.36], [0.42, 0.36]]) { add(CYL(0.1, 0.1, 0.8, 12), a, x, 0.4, z); add(CONE(0.14, 0.26, 12), c, x, 0.93, z); } add(RB(0.8, 0.5, 0.06, 0.02), a, 0, 0.42, -0.4); add(CYL(0.36, 0.36, 0.1, 20), toon(0xfff3c4), 0, 0.22, 0.05); break;
    case 'canopy': add(RB(0.9, 0.16, 0.7, 0.06), wood, 0, 0.08, 0); add(RB(0.8, 0.12, 0.6, 0.06), a, 0, 0.2, 0); for (const [x, z] of [[-0.4, -0.3], [0.4, -0.3], [-0.4, 0.3], [0.4, 0.3]]) add(CYL(0.025, 0.025, 1.0, 8), wood, x, 0.6, z); add(RB(0.9, 0.04, 0.7, 0.02), c, 0, 1.1, 0); add(CONE(0.55, 0.3, 4), c, 0, 1.25, 0, 0, Math.PI / 4); break;
    case 'bowl': add(CYL(0.22, 0.16, 0.12, 20), c, 0, 0.06, 0); add(CYL(0.18, 0.18, 0.02, 16), toon(item.food ?? 0xa0522d), 0, 0.11, 0); break;
    case 'doublebowl': add(RB(0.8, 0.08, 0.38, 0.03), wood, 0, 0.04, 0); for (const x of [-0.2, 0.2]) { add(CYL(0.15, 0.12, 0.1, 18), c, x, 0.12, 0); add(CYL(0.12, 0.12, 0.02, 14), toon(x < 0 ? 0xa0522d : 0x7fc8ff), x, 0.16, 0); } break;
    case 'tower': add(RB(0.7, 0.08, 0.7, 0.03), c, 0, 0.04, 0); add(CYL(0.08, 0.08, 1.3, 12), toon(0xd9b98a), 0, 0.7, 0); add(CYL(0.08, 0.08, 0.8, 12), toon(0xd9b98a), 0.25, 0.45, 0.2); add(RB(0.5, 0.06, 0.5, 0.03), c, 0, 1.38, 0); add(RB(0.36, 0.06, 0.36, 0.03), c, 0.25, 0.86, 0.2); add(SPH(0.07, 8, 6), a, -0.18, 1.2, 0.1); add(CYL(0.005, 0.005, 0.2, 4), a, -0.18, 1.3, 0.1); break;
    case 'house': add(RB(0.9, 0.7, 0.9, 0.04), c, 0, 0.35, 0); add(CONE(0.75, 0.45, 4), a, 0, 0.92, 0, 0, Math.PI / 4); add(RB(0.36, 0.42, 0.04, 0.15), dark, 0, 0.24, 0.45); add(RB(0.3, 0.1, 0.03, 0.02), toon(0xffffff), 0, 0.6, 0.46); break;
    case 'tunnel': add(TOR(0.3, 0.05, Math.PI), c, 0, 0, -0.4); add(TOR(0.3, 0.05, Math.PI), c, 0, 0, 0.4); add(G('tunnel', () => new THREE.CylinderGeometry(0.3, 0.3, 0.8, 20, 1, true, -Math.PI / 2, Math.PI)), toon(item.accent ?? 0xffffff, { side: THREE.DoubleSide }), 0, 0, 0, Math.PI / 2); g.position.y = 0; g.children.forEach((o) => (o.position.y += 0)); break;
    case 'toybox': add(RB(0.6, 0.4, 0.4, 0.04), c, 0, 0.2, 0); add(SPH(0.09, 10, 8), toon(0xffd34e), -0.12, 0.45, 0); add(SPH(0.07, 10, 8), toon(0x3a86ff), 0.1, 0.44, 0.05); add(CAP(0.04, 0.18), toon(0xff5c8a), 0.05, 0.46, -0.08, 0, 0, 1.2); break;
    case 'aquarium': add(RB(0.9, 0.08, 0.5, 0.02), dark, 0, 0.04, 0); add(BOX(0.86, 0.5, 0.46), toon(0x7fd0ff, { transparent: true, opacity: 0.45, roughness: 0.05 }), 0, 0.33, 0); add(RB(0.9, 0.05, 0.5, 0.02), dark, 0, 0.6, 0); add(SPH(0.05, 8, 6), toon(0xff8a3d), 0.1, 0.35, 0); add(CONE(0.06, 0.25, 5), toon(0x2ecc71), -0.25, 0.2, 0); break;
    case 'incubator': add(CYL(0.4, 0.45, 0.2, 24), c, 0, 0.1, 0); add(CYL(0.34, 0.34, 0.06, 20), toon(0xfff3c4), 0, 0.22, 0); add(G('dome', () => new THREE.SphereGeometry(0.4, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2)), toon(0xcfeaff, { transparent: true, opacity: 0.4, roughness: 0.05 }), 0, 0.2, 0); add(SPH(0.05, 8, 6), basic(0xff8a3d), 0, 0.62, 0); add(RB(0.2, 0.06, 0.04, 0.02), a, 0, 0.12, 0.44); break;
    case 'nest': add(TOR(0.32, 0.12), wood, 0, 0.12, 0, Math.PI / 2); add(CYL(0.3, 0.3, 0.08, 20), c, 0, 0.06, 0); for (let k = 0; k < 10; k++) add(CYL(0.012, 0.012, 0.3, 4), toon(0xd9b98a), Math.sin(k) * 0.32, 0.2, Math.cos(k) * 0.32, 0.4, k, 1.2); break;
    case 'playmat': add(CYL(0.6, 0.6, 0.03, 24), c, 0, 0.015, 0); for (const s of [-1, 1]) add(TOR(0.5, 0.025, Math.PI), a, 0, 0, 0, 0, s * Math.PI / 2 + Math.PI / 4, 0); add(SPH(0.06, 8, 6), toon(0xffd34e), 0, 0.42, 0); break;
    default: add(RB(0.5, 0.3, 0.5), c, 0, 0.15, 0);
  }
  return g;
}

// ---------------- eggs ----------------
const eggGeo = () => G('egg', () => {
  const pts = []; for (let i = 0; i <= 24; i++) { const v = i / 24; const y = -Math.cos(v * Math.PI); const r = Math.sin(v * Math.PI) * (1 - 0.18 * y); pts.push(new THREE.Vector2(r * 0.34, y * 0.44)); }
  return new THREE.LatheGeometry(pts, 28);
});
const eggTex = new Map();
function eggTexture(egg) {
  if (eggTex.has(egg.id)) return eggTex.get(egg.id);
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d');
  const hex = (n) => '#' + n.toString(16).padStart(6, '0');
  const gr = x.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, hex(egg.colors[0])); gr.addColorStop(1, hex(egg.colors[1])); x.fillStyle = gr; x.fillRect(0, 0, 256, 128);
  x.fillStyle = hex(egg.colors[2]); x.strokeStyle = hex(egg.colors[2]); x.lineWidth = 7;
  let s = 3; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  if (egg.pattern === 'spots') for (let i = 0; i < 26; i++) { x.beginPath(); x.arc(r() * 256, 10 + r() * 108, 5 + r() * 9, 0, 7); x.fill(); }
  if (egg.pattern === 'stripes') for (let i = 0; i < 4; i++) { x.beginPath(); for (let k = 0; k <= 256; k += 8) x.lineTo(k, 22 + i * 28 + Math.sin(k / 20) * 6); x.stroke(); }
  if (egg.pattern === 'waves') for (let i = 0; i < 5; i++) { x.beginPath(); for (let k = 0; k <= 256; k += 4) x.lineTo(k, 14 + i * 24 + Math.sin(k / 10 + i) * 5); x.stroke(); }
  if (egg.pattern === 'leaves') for (let i = 0; i < 18; i++) { x.save(); x.translate(r() * 256, 10 + r() * 108); x.rotate(r() * 6); x.beginPath(); x.ellipse(0, 0, 12, 5, 0, 0, 7); x.fill(); x.restore(); }
  if (egg.pattern === 'stars' || egg.pattern === 'galaxy') {
    if (egg.pattern === 'galaxy') for (let i = 0; i < 6; i++) { const g2 = x.createRadialGradient(r() * 256, r() * 128, 2, r() * 256, r() * 128, 40); g2.addColorStop(0, 'rgba(255,126,182,.55)'); g2.addColorStop(1, 'rgba(255,126,182,0)'); x.fillStyle = g2; x.fillRect(0, 0, 256, 128); }
    x.fillStyle = hex(egg.colors[2]);
    for (let i = 0; i < 22; i++) { const cx = r() * 256, cy = 8 + r() * 112, R = 3 + r() * 6; x.beginPath(); for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2, rr = k % 2 ? R * 0.45 : R; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.fill(); }
  }
  if (egg.pattern === 'hearts') for (let i = 0; i < 16; i++) { const cx = r() * 256, cy = 12 + r() * 104, R = 5 + r() * 4; x.beginPath(); x.moveTo(cx, cy + R); x.bezierCurveTo(cx - R * 2, cy - R * 0.5, cx - R * 0.6, cy - R * 1.8, cx, cy - R * 0.5); x.bezierCurveTo(cx + R * 0.6, cy - R * 1.8, cx + R * 2, cy - R * 0.5, cx, cy + R); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping;
  t.userData.shared = true; eggTex.set(egg.id, t); return t;
}
export function buildEggMesh(egg, { cracks = 0 } = {}) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ map: eggTexture(egg), roughness: egg.glow ? 0.25 : 0.55, metalness: egg.glow ? 0.25 : 0, emissive: egg.glow ? new THREE.Color(egg.glow) : new THREE.Color(0), emissiveIntensity: egg.glow ? 0.25 : 0 });
  const e = mesh(eggGeo(), mat, 0, 0.44, 0); g.add(e);
  if (cracks > 0) {
    const cm = basic(0x2b2350);
    const n = Math.round(cracks * 7);
    for (let k = 0; k < n; k++) { const a = k * 2.4; const seg = mesh(BOX(0.012, 0.09, 0.012), cm, Math.sin(a) * 0.335, 0.5 + Math.sin(k * 1.7) * 0.08, Math.cos(a) * 0.335, 0, 0, (k % 2 ? 0.6 : -0.6)); seg.lookAt(0, seg.position.y, 0); seg.rotateZ(k % 2 ? 0.7 : -0.7); g.add(seg); }
  }
  if (egg.glow) for (let k = 0; k < 6; k++) g.add(mesh(SPH(0.025, 6, 4), basic(egg.colors[2]), Math.sin(k * 1.05) * 0.5, 0.3 + (k % 3) * 0.25, Math.cos(k * 1.05) * 0.5, false));
  g.userData.egg = e;
  return g;
}
