// Everything a concert is made of: a crowd of hundreds in one draw call, a band with instruments, dancers with a choreography, a live lyrics screen.
import * as THREE from 'three';
import * as F from './furniture.js';
import { toon, basic, disposeTree } from './mats.js';
import { buildCharacter, normalizeLook, randomLook } from './character.js';
import { guitar, drums, piano } from './classrooms.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { L } from '../core/i18n.js';
const PI = Math.PI, TAU = PI * 2, P = F.P;

// ---------- the crowd. spots = [x, y, z, facing]; every person jumps, claps and waves a light stick with the music
export function crowdMesh(spots, { sticks = true, lo = false, U: share } = {}) {
  const parts = [], add = (g, part, arm = 0) => { const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute('uv'); const n = q.attributes.position.count; q.setAttribute('part', new THREE.BufferAttribute(new Float32Array(n).fill(part), 1)); q.setAttribute('arm', new THREE.BufferAttribute(new Float32Array(n).fill(arm), 1)); parts.push(q); };
  if (lo) { add(new THREE.CylinderGeometry(0.17, 0.2, 0.7, 6, 1).translate(0, 0.98, 0), 0); add(new THREE.CylinderGeometry(0.17, 0.15, 0.66, 5, 1, true).translate(0, 0.36, 0), 3); add(new THREE.SphereGeometry(0.24, 7, 5).translate(0, 1.55, 0), 1); add(new THREE.SphereGeometry(0.268, 7, 3, 0, TAU, 0, PI * 0.56).rotateX(-0.42).translate(0, 1.57, -0.015), 2); for (const s of [-1, 1]) { add(new THREE.CylinderGeometry(0.05, 0.06, 0.62, 4, 1, true).translate(s * 0.24, 1.5, 0), 1, s); } if (sticks) add(new THREE.CylinderGeometry(0.035, 0.035, 0.42, 4, 1, true).translate(0.24, 2.0, 0), 4, 1); }
  else {
  add(new THREE.CapsuleGeometry(0.2, 0.34, 3, 9).translate(0, 0.98, 0), 0); for (const s of [-1, 1]) add(new THREE.CylinderGeometry(0.085, 0.075, 0.66, 6).translate(s * 0.1, 0.4, 0), 3); for (const s of [-1, 1]) add(new THREE.SphereGeometry(0.1, 6, 4).scale(1, 0.6, 1.5).translate(s * 0.1, 0.05, 0.04), 5);
  add(new THREE.SphereGeometry(0.24, 12, 9).translate(0, 1.55, 0), 1); add(new THREE.SphereGeometry(0.262, 12, 7, 0, TAU, 0, PI * 0.56).rotateX(-0.42).translate(0, 1.57, -0.015), 2); for (const s of [-1, 1]) add(new THREE.SphereGeometry(0.028, 6, 5).translate(s * 0.085, 1.55, 0.225), 5);
  for (const s of [-1, 1]) { add(new THREE.CylinderGeometry(0.055, 0.06, 0.3, 6).translate(s * 0.24, 1.34, 0), 0, s); add(new THREE.CylinderGeometry(0.048, 0.05, 0.34, 6).translate(s * 0.24, 1.64, 0), 1, s); add(new THREE.SphereGeometry(0.066, 6, 5).translate(s * 0.24, 1.83, 0), 1, s); }
  if (sticks) add(new THREE.CapsuleGeometry(0.03, 0.34, 2, 6).translate(0.24, 2.08, 0), 4, 1);
  }
  const base = mergeGeometries(parts), g = new THREE.InstancedBufferGeometry(); for (const k of Object.keys(base.attributes)) g.setAttribute(k, base.attributes[k]); const n = spots.length; g.instanceCount = n;
  const col = (a) => new THREE.Color(a[Math.floor(Math.random() * a.length)]), arr = { iShirt: [0xff5c8a, 0x3f9bff, 0xffd34e, 0x7c5cff, 0x3fc79a, 0xff8a3d, 0xffffff, 0x29d3ff], iSkin: [0xf5cfae, 0xe0ac7e, 0xc98d62, 0x8d5a3b, 0xf0c39c], iHair: [0x24150f, 0x3b2516, 0x6b2f1a, 0xd9a441, 0xb3261e, 0xff8fc8, 0x15151c], iPants: [0x2f4a8a, 0x2b2b3a, 0x5a6b8c, 0x7a5236] };
  for (const [k, c] of Object.entries(arr)) { const d = new Float32Array(n * 3); for (let i = 0; i < n; i++) col(c).toArray(d, i * 3); g.setAttribute(k, new THREE.InstancedBufferAttribute(d, 3)); }
  const pos = new Float32Array(n * 4), rnd = new Float32Array(n * 4); spots.forEach(([x, y, z, r], i) => { pos.set([x, y, z, r], i * 4); rnd.set([Math.random(), Math.random(), Math.random(), 0.92 + Math.random() * 0.16], i * 4); }); g.setAttribute('iPos', new THREE.InstancedBufferAttribute(pos, 4)); g.setAttribute('iRnd', new THREE.InstancedBufferAttribute(rnd, 4));
  const U = share || { uBeat: { value: 0 }, uE: { value: 0.3 }, uT: { value: 0 }, uP: { value: new THREE.Vector3(0, 0, 999) }, uA: { value: new THREE.Color(0xff4fa3) }, uB: { value: new THREE.Color(0xffd34e) } }, m = toon(0xffffff).clone();
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute float part; attribute float arm; attribute vec3 iShirt, iSkin, iHair, iPants; attribute vec4 iPos, iRnd; uniform float uBeat, uE, uT; uniform vec3 uP; varying vec3 vC; varying float vGlow; varying float vPick;
      mat2 rt(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
      float ph = iRnd.x * 0.5, joy = clamp(uE * 1.35 - iRnd.y * 0.45, 0.0, 1.0), swing = sin((uBeat * 0.5 + ph * 0.2) * 6.28318);
      float down = (1.0 - joy) * (arm > 0.0 ? step(0.55, iRnd.z) : 1.0); float aR = arm * (0.12 + swing * 0.3 * joy) * 1.0 + arm * down * 2.75;
      objectNormal.xz = rt(iPos.w) * objectNormal.xz;`)
      .replace('#include <begin_vertex>', `vec3 transformed = vec3(position);
      if (arm != 0.0) { vec2 q = transformed.xy - vec2(arm * 0.24, 1.22); q = rt(-aR * -1.0) * q; transformed.xy = q + vec2(arm * 0.24, 1.22); }
      transformed.y *= iRnd.w; float hop = abs(sin((uBeat * 0.5 + ph) * 3.14159 * 2.0)); transformed.y += hop * 0.3 * joy * joy; transformed.x += swing * 0.09 * (transformed.y / 1.5);
      transformed.xz = rt(iPos.w) * transformed.xz; vec3 w = iPos.xyz; vec2 away = w.xz - uP.xz; float dd = length(away); if (dd < 1.7 && abs(w.y - uP.y) < 1.6) w.xz += normalize(away + vec2(0.001)) * (1.7 - dd); transformed += w;
      vC = part < 0.5 ? iShirt : part < 1.5 ? iSkin : part < 2.5 ? iHair : part < 3.5 ? iPants : vec3(0.05); vGlow = part > 3.5 && part < 4.5 ? 1.0 : 0.0; vPick = iRnd.z;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vC; varying float vGlow; varying float vPick; uniform vec3 uA, uB; uniform float uE;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = vC;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vGlow * mix(uA, uB, step(0.5, vPick)) * 2.2 + (1.0 - vGlow) * vC * 0.16;'); };
  m.customProgramCacheKey = () => 'lumora-crowd'; const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = false; mesh.userData.keep = true;
  return { mesh, U, dispose() { g.dispose(); m.dispose(); } };
}

// ---------- the choreography: every pose is one beat pair, the same for the whole troupe
const S = (s, o = {}) => ({ s, ...o });
export const STEPS = {
  clap: (k) => S([-0.1, -0.1, 0.2, 0.2, -2.75, -2.75, k ? -0.15 : -0.6, k ? -0.15 : -0.6, k ? 0.5 : -0.12, k ? 0.5 : -0.12], { y: k ? 0.04 : -0.05 }), right: (k) => S([0, -0.25, 0.15, 0.4, -0.4, 0, -1.4, -0.1, 0.3, k ? 2.3 : 1.4], { ls: [0.05, 0.36], sz: -0.2, y: -0.04, hy: 0.5 }), left: (k) => S([-0.25, 0, 0.4, 0.15, 0, -0.4, -0.1, -1.4, k ? 2.3 : 1.4, 0.3], { ls: [0.36, 0.05], sz: 0.2, y: -0.04, hy: -0.5 }),
  wide: (k) => S([-0.35, -0.35, 0.7, 0.7, 0, 0, -0.1, -0.1, k ? 1.55 : 0.5, k ? 1.55 : 0.5], { ls: [0.42, 0.42], y: k ? -0.12 : -0.06 }), kickR: (k) => S([0.05, k ? -1.35 : -0.5, 0.1, k ? 0.05 : 1.2, -1.3, 0.8, -0.5, -0.3, 0.2, 0.3], { sx: -0.12 }), kickL: (k) => S([k ? -1.35 : -0.5, 0.05, k ? 0.05 : 1.2, 0.1, 0.8, -1.3, -0.3, -0.5, 0.3, 0.2], { sx: -0.12 }),
  punch: (k) => S([-0.45, 0.2, 0.7, 0.2, k ? -1.6 : -0.3, k ? -0.3 : -1.6, k ? 0 : -2, k ? -2 : 0, 0.05, 0.05], { sy: k ? 0.45 : -0.45, y: -0.08 }), low: (k) => S([-1.1, -1.1, 1.75, 1.75, -1.5, -1.5, -0.3, -0.3, k ? 0.7 : 0.1, k ? 0.7 : 0.1], { y: -0.27, sx: 0.24 }), star: (k) => S([0, 0, 0, 0, 0, 0, 0, 0, 2.45, 2.45], { ls: [0.46, 0.46], y: k ? 0.16 : 0 }), wave: (k) => S([-0.08, -0.08, 0.16, 0.16, -2.7, -2.7, -0.15, -0.15, k ? 0.65 : -0.35, k ? -0.35 : 0.65], { sz: k ? 0.24 : -0.24 }),
  body: (k) => S([-0.3, -0.3, 0.6, 0.6, -0.5, -0.5, -1.7, -1.7, 0.8, 0.8], { sx: k ? 0.32 : -0.22, y: -0.08, hx: k ? 0.3 : -0.2 }), sway: (k) => S([0, 0, 0.08, 0.08, -0.25, -0.25, -0.5, -0.5, k ? 0.8 : 0.25, k ? 0.25 : 0.8], { sz: k ? 0.12 : -0.12 }),
};
const ROUTINE = { verse: ['right', 'left', 'body', 'clap', 'right', 'left', 'wide', 'punch'], chorus: ['star', 'clap', 'wave', 'wave', 'kickR', 'kickL', 'punch', 'low'], solo: ['kickR', 'kickL', 'low', 'star', 'wide', 'wide', 'punch', 'body'], calm: ['sway', 'wave', 'sway', 'right', 'sway', 'wave', 'sway', 'left'] };
// where the dancers stand, a new picture every four bars
const FORMS = [(i, n) => [(i - (n - 1) / 2) * 2.5, 0.6 + Math.abs(i - (n - 1) / 2) * -0.35], (i, n) => [(i % 2 ? 1 : -1) * (3 + (i >> 1) * 1.6), 1.8 - (i >> 1) * 1.6], (i, n) => { const a = PI + (i / (n - 1)) * PI; return [Math.cos(a) * 7, 0.6 + Math.sin(a) * -2.6 - 1]; }, (i, n) => [((i % 4) - 1.5) * 3.2, i < 4 ? 1.4 : -0.9]];
const PLAY = {
  guitar: (k, t) => S([-0.1, 0.12, 0.15, 0.1, -0.5, -0.72 + Math.sin(t * 17) * 0.13, -1.3, -1.4, 0.35, 0.1], { sz: k ? 0.09 : -0.07, y: k ? 0.02 : -0.03, hx: k ? 0.2 : -0.12 }), keys: (k, t) => S([0, 0, 0.1, 0.1, -0.8 + Math.sin(t * 9) * 0.08, -0.8 - Math.sin(t * 11) * 0.08, -0.6, -0.6, 0.12, 0.12], { sz: k ? 0.08 : -0.08, hx: k ? 0.16 : -0.05 }),
  drums: (k, t) => S([-1.35, -1.35, 1.4, 1.4, -1.1 + Math.sin(t * 13) * 0.4, -1.1 - Math.sin(t * 13) * 0.4, -0.7, -0.7, 0.12, 0.12], { y: -0.28, hx: k ? 0.16 : -0.1 }), dj: (k, t) => S([0, 0, 0.1, 0.1, k ? -2.7 : -0.8, -0.85 + Math.sin(t * 6) * 0.1, k ? -0.2 : -0.6, -0.6, 0.2, 0.15], { y: k ? 0.05 : -0.04, hx: 0.2 }),
};
const SING = [(k) => S([-0.05, 0.05, 0.1, 0.1, 0, -2.05, 0, -1.75, k ? 0.9 : 0.55, 0.15], { sz: k ? 0.06 : -0.06 }), (k) => S([-0.2, 0.1, 0.35, 0.1, -2.7, -2.05, -0.1, -1.75, 0.25, 0.15], { y: k ? 0.03 : -0.02 }), (k) => S([0, -0.1, 0.1, 0.2, -1.5, -2.05, 0, -1.75, 0.1, 0.15], { sy: k ? 0.2 : -0.2 }), (k) => S([-0.1, -0.1, 0.25, 0.25, 0, -2.05, -0.1, -1.75, 1.5, 0.15], { ls: [0.15, 0.15], sz: 0.08 })];
export function micModel() { const g = new THREE.Group(); P(g, F.CY(0.022, 0.016, 0.2, 10), 0x2b2b3a, 0, 0, 0); P(g, F.SP(0.044, 12), 0xd9dde5, 0, 0.12, 0); return g; }

// ---------- a whole act: the band with its instruments and the dancers. root faces +z
export function troupe(act, root, { dancers = 8, k = 1, layer = 0 } = {}) {
  const g = new THREE.Group(); root.add(g); const cast = [], extra = [];
  const person = (look, x, z) => { const c = buildCharacter(normalizeLook({ ...randomLook(), hat: null, coat: null, bag: null, beard: null, ...look })); c.root.position.set(x, 0, z); g.add(c.root); return c; };
  for (const [role, x0, z0, look] of act.band) {
    const x = x0 * k, z = z0 * k, c = person(look, x, z), p = { c, role, x, z, solo: role.startsWith('sing') }; cast.push(p);
    if (role === 'guitar' || role === 'singguitar') { const q = guitar([0xe63946, 0x3f9bff, 0xffd34e, 0x9a5bff][cast.length % 4]); q.position.set(0.02, 0.62, 0.28); q.rotation.z = -1.15; q.rotation.y = 0.05; c.root.add(q); }
    if (role === 'drums') { const q = drums(); q.position.set(x, 0, z + 0.85); q.scale.setScalar(1.05); g.add(q); }
    if (role === 'piano') { const q = piano(); q.position.set(x, 0, z + 0.75); g.add(q); q.rotation.y = PI; }
    if (role === 'keys') { const q = new THREE.Group(); P(q, F.RB(1.5, 0.12, 0.42, 0.04), 0x2b2350, 0, 0.98, 0); P(q, F.BX(1.36, 0.03, 0.24), 0xffffff, 0, 1.055, -0.05); for (let i = 0; i < 12; i++) if (i % 7 !== 2 && i % 7 !== 6) P(q, F.BX(0.05, 0.03, 0.14), 0x1b1b2b, -0.6 + i * 0.11, 1.075, 0.0); for (const s of [-1, 1]) P(q, F.CY(0.03, 0.03, 1, 8), 0x9aa3b5, s * 0.6, 0.48, 0, 0, 0, s * 0.18); q.position.set(x, 0, z + 0.55); g.add(q); }
    if (role === 'dj') { const q = new THREE.Group(); P(q, F.RB(4.4, 1.05, 1.1, 0.12), 0x1b1640, 0, 0.52, 0); const e = P(q, F.BX(4.1, 0.7, 0.03), basic(act.color), 0, 0.52, 0.56); P(q, F.RB(4.6, 0.08, 1.2, 0.03), 0x3a3170, 0, 1.08, 0); for (const s of [-1, 1]) { P(q, F.CY(0.36, 0.36, 0.05, 28), 0x15151c, s * 1.2, 1.14, 0); const d = P(q, F.CY(0.12, 0.12, 0.06, 18), act.color2, s * 1.2, 1.15, 0); extra.push((t) => { d.rotation.y = t * 6; }); } P(q, F.RB(0.8, 0.07, 0.6, 0.02), 0x2b2350, 0, 1.15, 0); for (let i = 0; i < 6; i++) P(q, F.CY(0.03, 0.03, 0.04, 8), [0xff4fa3, 0x29d3ff, 0xffd34e][i % 3], -0.25 + (i % 3) * 0.25, 1.2, i < 3 ? -0.12 : 0.12); q.position.set(x, 0, z + 0.95); g.add(q); void e; }
    if (p.solo) { const m = micModel(); if (role === 'singguitar') { const st = new THREE.Group(); P(st, F.CY(0.018, 0.018, 1.42, 8), 0x3b3f58, 0, 0.71, 0); P(st, F.CY(0.2, 0.22, 0.04, 18), 0x3b3f58, 0, 0.02, 0); m.position.set(0, 1.46, -0.03); m.rotation.x = -0.9; st.add(m); st.position.set(x, 0, z + 0.52); g.add(st); } else { m.position.set(0.17, 1.33, 0.27); m.rotation.set(-0.5, 0, 0.35); c.root.add(m); } }
  }
  const D = Array.from({ length: dancers }, (_, i) => { const [x, z] = FORMS[0](i, dancers), c = person({ ...act.dancers, hair: ['pony', 'short', 'bun', 'curly', 'bob', 'spiky', 'long', 'short'][i % 8] }, x * k, z * k); return { c, i, x: x * k, z: z * k }; });
  if (layer) g.traverse((o) => { o.layers.enable(layer); }); cast.concat(D).forEach((p) => p.c.setShadow?.(false));
  return {
    g, cast, dancers: D, lead: cast.find((p) => p.solo),
    update(dt, st, meet = false) {
      const t = st?.t || performance.now() / 1000, beat = st ? Math.max(0, st.beat) : t * 2, half = Math.floor(beat) % 2, two = Math.floor(beat / 2), bar = Math.floor(beat / 4), part = st?.part || 'verse', idle = !st || st.t < 0; for (const f of extra) f(t);
      for (const p of cast) { let pose; if (idle && !(meet && p.solo)) pose = null; else if (meet) pose = STEPS.wave(half); else if (p.role === 'sing') pose = SING[Math.floor(bar / 2) % 4](half); else if (p.role === 'singguitar') pose = PLAY.guitar(half, t); else pose = (PLAY[p.role] || PLAY.keys)(half, t); if (p.role === 'piano' && pose) pose = { ...PLAY.keys(half, t), s: [-1.4, -1.4, 1.45, 1.45, -0.8 + Math.sin(t * 7) * 0.1, -0.8 - Math.sin(t * 8) * 0.1, -0.6, -0.6, 0.12, 0.12], y: -0.27 };
        if (p.solo && p.walk && (!idle || meet)) { const q = p.walk(bar, meet ? 'meet' : part), dx = q[0] - p.x, dz = q[1] - p.z, l = Math.hypot(dx, dz); if (l > 0.06) { const v = Math.min(l, 1.9 * dt); p.x += (dx / l) * v; p.z += (dz / l) * v; } p.c.root.position.x = p.x; p.c.root.position.z = p.z; }
        if (pose) p.c.animate(dt, 0, 'pose', { pose }); else p.c.animate(dt, 0, p.role === 'drums' || p.role === 'piano' ? 'pose' : 'ground', { pose: PLAY.drums(0, 0) }); }
      const R = ROUTINE[act.calm ? 'calm' : part === 'chorus' || part === 'outro' ? 'chorus' : part === 'solo' ? 'solo' : 'verse'], name = R[two % 8], F1 = FORMS[Math.floor(bar / 4) % 4];
      for (const d of D) { const [fx, fz] = F1(d.i, D.length), tx = fx * k, tz = (fz + (act.calm ? -0.8 : 0)) * k, dx = tx - d.x, dz = tz - d.z, l = Math.hypot(dx, dz), v = Math.min(l, 3.2 * dt); if (l > 0.01) { d.x += (dx / l) * v; d.z += (dz / l) * v; } d.c.root.position.set(d.x, 0, d.z); const canon = part === 'solo' && bar % 4 > 1 ? d.i % 2 : 0; const kk = (half + canon) % 2; d.c.root.rotation.y = !idle && name === 'body' && two % 8 === 7 ? ((beat % 2) / 2) * TAU : 0; if (idle) d.c.animate(dt, 0, 'ground'); else d.c.animate(dt, 0, 'pose', { pose: STEPS[name](kk) }); }
    },
    dispose() { root.remove(g); for (const p of [...cast, ...D]) disposeTree(p.c.root); disposeTree(g); },
  };
}

// ---------- the big screen: moving colours to the beat, the name of the artist and the words, sung syllable by syllable
export function liveScreen(W = 1024, H = 420) {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d'), tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; let last = 0;
  const fit = (s, max, w) => { let z = max; do { x.font = `800 ${z}px Rubik, Arial`; z -= 3; } while (x.measureText(s).width > w && z > 18); };
  return {
    tex, dispose: () => tex.dispose(),
    draw(act, st, o = {}) {
      const now = performance.now(); if (now - last < 70) return; last = now; const c1 = '#' + new THREE.Color(act?.color ?? 0x7c5cff).getHexString(), c2 = '#' + new THREE.Color(act?.color2 ?? 0x29d3ff).getHexString(), b = st ? Math.max(0, st.beat) : now / 600, hit = 1 - (b % 1), rtl = L({ en: 'e', he: 'h' }) === 'h'; x.direction = rtl ? 'rtl' : 'ltr'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillStyle = '#120b34'; x.fillRect(0, 0, W, H); const mode = Math.floor(b / 16) % 4; x.save(); x.translate(W / 2, H / 2);
      if (mode === 0) for (let i = 9; i > 0; i--) { x.strokeStyle = i % 2 ? c1 : c2; x.globalAlpha = 0.25 + (i % 3) * 0.14; x.lineWidth = 16; x.beginPath(); x.arc(0, 0, ((i * 70 + b * 40) % 640) + hit * 14, 0, 7); x.stroke(); }
      else if (mode === 1) for (let i = 0; i < 32; i++) { const h = (0.25 + 0.75 * Math.abs(Math.sin(i * 1.7 + b * 2.1) * Math.sin(i * 0.6 - b))) * H * (0.45 + hit * 0.35); x.globalAlpha = 0.55; x.fillStyle = i % 2 ? c1 : c2; x.fillRect(-W / 2 + i * 32 + 4, H / 2 - h, 24, h); }
      else if (mode === 2) for (let i = 0; i < 18; i++) { x.globalAlpha = 0.34; x.fillStyle = i % 2 ? c1 : c2; x.rotate(TAU / 18); x.beginPath(); x.moveTo(0, 0); x.lineTo(900, -70 - hit * 40); x.lineTo(900, 70 + hit * 40); x.fill(); if (i === 0) x.rotate(b * 0.06); }
      else for (let i = 0; i < 46; i++) { const a = i * 2.4, r = ((i * 31 + b * 60) % 620); x.globalAlpha = 0.75; x.fillStyle = i % 3 ? c1 : '#ffffff'; const q = 5 + (i % 4) * 3 + hit * 5; x.beginPath(); x.arc(Math.cos(a) * r, Math.sin(a) * r * 0.55, q, 0, 7); x.fill(); }
      x.restore(); x.globalAlpha = 1;
      if (o.count != null) { x.fillStyle = '#fff'; x.font = `800 ${220 + hit * 40}px Rubik, Arial`; x.fillText(String(o.count), W / 2, H / 2 + 10); if (o.title) { fit(o.title, 50, W - 80); x.fillText(o.title, W / 2, 48); } tex.needsUpdate = true; return; }
      const title = act ? L(act.name) : 'LUMORA ARENA'; if (!st || !st.line) { x.fillStyle = '#00000055'; x.fillRect(0, H * 0.24, W, H * 0.52); x.fillStyle = '#fff'; fit(o.big || title, 118 + hit * 8, W - 90); x.fillText(o.big || title, W / 2, H * 0.43); const sub = o.sub || (st ? L(st.song.name) : ''); if (sub) { x.fillStyle = '#ffe27a'; fit(sub, 58, W - 120); x.fillText(sub, W / 2, H * 0.64); } }
      else { const s = L(st.line), y = H * 0.52; x.fillStyle = '#0b062699'; x.fillRect(0, H * 0.26, W, H * 0.58); fit(s, 104, W - 90); const w = x.measureText(s).width; x.fillStyle = '#ffffff'; x.fillText(s, W / 2, y); x.save(); x.beginPath(); const done = w * st.k; x.rect(rtl ? W / 2 + w / 2 - done : W / 2 - w / 2, 0, done, H); x.clip(); x.fillStyle = st.part === 'chorus' ? '#ffe14a' : c2 === '#ffffff' ? '#ffe14a' : c2; x.fillText(s, W / 2, y); x.restore(); x.fillStyle = '#ffffffcc'; x.font = '700 34px Rubik, Arial'; x.fillText(`${title} · ${L(st.song.name)}`, W / 2, 48); if (st.next) { x.fillStyle = '#ffffff99'; fit(L(st.next), 42, W - 160); x.fillText(L(st.next), W / 2, H * 0.76); } }
      tex.needsUpdate = true;
    },
  };
}
