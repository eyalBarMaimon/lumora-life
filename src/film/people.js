// Human actors for the films made in Lumora, giant ducks, and the look of the star: whoever played the part on the shooting day.
import * as THREE from 'three';
import * as F from '../world/furniture.js';
import { toon, basic } from '../world/mats.js';
import { buildCharacter, normalizeLook } from '../world/character.js';
import { st } from '../core/state.js';
const PI = Math.PI, P = F.P, S = (s, o = {}) => ({ s, ...o });
const BASE = { hat: null, coat: null, bag: null, glasses: null, necklace: null, beard: null };
export const MODES = {
  idle: (t) => S([0, 0, 0.04, 0.04, 0.05, 0.05, -0.2, -0.2, 0.05, 0.05], { sx: Math.sin(t * 2) * 0.015 }), cheer: (t) => S([0, 0, 0.15, 0.15, -2.8, -2.8, -0.2, -0.2, 0.35 + Math.sin(t * 9) * 0.15, 0.35 - Math.sin(t * 9) * 0.15], { y: Math.abs(Math.sin(t * 6)) * 0.16 }), wave: (t) => S([0, 0, 0.04, 0.04, 0.05, -2.6, -0.2, -0.3, 0.05, 0.25 + Math.sin(t * 9) * 0.3]),
  point: () => S([-0.15, 0.1, 0.2, 0.1, -0.3, -1.55, -1.2, -0.05, 0.4, 0.05], { sy: 0.25 }), sad: () => S([0, 0, 0.1, 0.1, -0.1, -0.1, -0.1, -0.1, 0, 0], { sx: 0.18, hx: 0.42 }), sit: () => S([-1.42, -1.42, 1.45, 1.45, -0.5, -0.5, -0.7, -0.7, 0.1, 0.1], { y: -0.3 }), shiver: (t) => S([-0.15, -0.15, 0.35, 0.35, -0.9, -0.9, -1.8, -1.8, Math.sin(t * 34) * 0.05 - 0.15, Math.sin(t * 34) * 0.05 - 0.15], { y: -0.05, sz: Math.sin(t * 30) * 0.03 }),
  hold: () => S([0, 0, 0.05, 0.05, -1.25, -1.25, -0.5, -0.5, -0.1, -0.1]), spy: () => S([-0.7, 0.45, 1.1, 0.5, -1.45, -1.3, -1.5, -1.6, -0.15, -0.2], { y: -0.16, sx: 0.25, hx: -0.2 }), think: () => S([0, 0, 0.05, 0.05, -0.5, -1.5, -1.5, -2.1, 0, -0.2], { hx: 0.1, hy: 0.25 }), shock: () => S([-0.1, 0.1, 0.15, 0.15, -1.6, -1.6, -2.1, -2.1, 0.5, 0.5], { sx: -0.18, hx: -0.12 }), hug: () => S([0, 0, 0.05, 0.05, -1.35, -1.35, -0.7, -0.7, 0.25, 0.25], { sx: 0.1 }), fly: () => S([0.1, 0.1, 0.2, 0.2, 0, 0, 0, 0, 1.5, 1.5], { sx: 0.2 }), crouch: () => S([-1.4, -0.4, 1.9, 1.8, -1.2, -0.4, -0.6, -1, 0.1, 0.2], { y: -0.36, sx: 0.3, hx: -0.2 }),
  dance: (t) => { const k = Math.floor(t * 2.4) % 8, a = k % 2; return [S([0, -0.2, 0.15, 0.35, -0.4, 0, -1.4, -0.1, 0.3, a ? 2.3 : 1.5], { ls: [0.05, 0.3], sz: -0.18 }), S([-0.2, 0, 0.35, 0.15, 0, -0.4, -0.1, -1.4, a ? 2.3 : 1.5, 0.3], { ls: [0.3, 0.05], sz: 0.18 }), S([-0.4, -0.4, 0.8, 0.8, -2.8, -2.8, -0.2, -0.2, a ? 0.5 : -0.1, a ? 0.5 : -0.1], { y: -0.08 }), S([0, 0, 0, 0, 0, 0, 0, 0, 2.4, 2.4], { ls: [0.4, 0.4], y: a ? 0.14 : 0 })][k >> 1]; },
};
export function human(look, { size = 1, extra } = {}) {
  const c = buildCharacter(normalizeLook({ ...BASE, ...look })), g = new THREE.Group(); g.add(c.root); g.scale.setScalar(size); extra?.(c.root); const A = { g, c, face: {}, h: 1.78 * size, mode: 'idle', t: Math.random() * 4, nod: 0, turn: 0 };
  A.update = (dt) => { A.t += dt; const m = A.mode; if (m === 'walk' || m === 'run') { c.animate(dt, m === 'run' ? 1.9 : 0.75, 'ground'); return; } const p = (MODES[m] || MODES.idle)(A.t); p.hx = (p.hx || 0) + (A.nod || 0) + (A.face.talk ? Math.sin(A.t * 9) * 0.05 : 0); p.hy = (p.hy || 0) + (A.turn || 0) + (A.face.lookX || 0) * 0.35; if (A.face.talk && m === 'idle') { const k = Math.sin(A.t * 3.1); p.s = [0, 0, 0.04, 0.04, -0.55 + k * 0.25, -0.35 - k * 0.3, -1.1, -0.9, 0.25, 0.2]; } c.animate(dt, 0, 'pose', { pose: p }); };
  return A;
}
// a duck as big as a house (or as small as a duck)
export function duck({ c = 0xffd42e, size = 1, bow = null } = {}) {
  const g = new THREE.Group(), B = new THREE.Group(), H = new THREE.Group(); g.add(B); B.add(H); H.position.set(0, 1.25, 0.32); const m = toon(c); P(B, F.SP(0.72, 28), m, 0, 0.7, 0).scale.set(0.95, 0.82, 1.15); P(B, new THREE.ConeGeometry(0.34, 0.6, 14).rotateX(-1.1), m, 0, 0.95, -0.82); P(H, F.SP(0.46, 28), m, 0, 0.12, 0); P(H, F.SP(0.2, 18), 0xff8a1a, 0, 0.03, 0.44).scale.set(1.35, 0.42, 1.25); for (const s of [-1, 1]) { P(H, F.SP(0.105, 16), 0xffffff, s * 0.19, 0.23, 0.35); P(H, F.SP(0.062, 12), 0x1a1424, s * 0.195, 0.235, 0.435); P(H, F.SP(0.02, 8), basic(0xffffff), s * 0.18, 0.265, 0.488); }
  const wings = [-1, 1].map((s) => { const w = new THREE.Group(); w.position.set(s * 0.62, 0.82, 0); P(w, F.SP(0.38, 18), toon(new THREE.Color(c).multiplyScalar(0.93).getHex()), s * 0.05, -0.08, -0.08).scale.set(0.35, 0.75, 1.15); B.add(w); return [w, s]; }); const feet = [-1, 1].map((s) => { const f = new THREE.Group(); f.position.set(s * 0.27, 0.16, 0.05); P(f, F.CY(0.05, 0.05, 0.24, 8), 0xff8a1a, 0, 0, 0); P(f, F.SP(0.17, 14), 0xff8a1a, 0, -0.11, 0.1).scale.set(1, 0.3, 1.4); g.add(f); return f; }); if (bow !== null) { for (const s of [-1, 1]) P(H, F.SP(0.14, 12), bow, s * 0.14, 0.6, 0).scale.set(1.2, 0.8, 0.5); P(H, F.SP(0.07, 10), 0xffffff, 0, 0.6, 0.04); }
  g.scale.setScalar(size); const A = { g, B, H, face: {}, h: 1.9 * size, mode: 'idle', t: Math.random() * 3, nod: 0, turn: 0 };
  A.update = (dt) => { A.t += dt; const t = A.t, m = A.mode, w = m === 'walk' || m === 'run' ? 7 : m === 'dance' || m === 'cheer' ? 9 : 2, k = Math.sin(t * w), a = m === 'idle' ? 0.03 : 0.16; B.rotation.z = k * a; B.position.y = m === 'dance' || m === 'cheer' ? Math.abs(k) * 0.24 : m === 'walk' ? Math.abs(k) * 0.05 : 0; feet.forEach((f, i) => { f.rotation.x = m === 'walk' || m === 'run' || m === 'dance' ? k * (i ? 0.6 : -0.6) : 0; f.position.y = 0.16 + B.position.y * 0.6; }); wings.forEach(([q, s]) => { q.rotation.z = s * (m === 'cheer' || m === 'dance' ? 0.7 + k * 0.6 : m === 'sad' ? -0.1 : 0.05 + Math.abs(k) * a); }); H.rotation.set((A.nod || 0) + (m === 'sad' ? 0.45 : 0) + (A.face.talk ? Math.sin(t * 12) * 0.12 : 0), (A.turn || 0) + (A.face.lookX || 0) * 0.4, 0); };
  return A;
}
// who plays the lead: the player, if they acted on the shooting day, or a Lumora actor
export const roleOf = (id) => st().movies?.roles?.[id] || null;
export const leadLook = (id, dress, actor) => { const r = roleOf(id), me = r ? st().look : null; const o = me ? { ...me } : { ...actor }; return { ...o, ...dress, hat: dress.hat ?? null }; };
export const leadName = (id, name) => { const n = roleOf(id) && st().profile?.charName; return n ? { en: n, he: n } : name; };
