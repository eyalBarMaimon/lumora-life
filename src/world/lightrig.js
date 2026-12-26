// The lamps of the world. The graphics card needs a new program for every different NUMBER of lights, and preparing them freezes the game.
// So a Lamp is only a note ("warm light here, this strong") and a fixed set of real lights moves to the lamps that matter most right now.
import * as THREE from 'three';
import { Q } from './mats.js';
const all = [], P = new THREE.Vector3();
export class Lamp extends THREE.Object3D {
  constructor(color, intensity = 1, distance = 0, decay = 2) { super(); this.isLamp = true; this.color = new THREE.Color(color); this.intensity = intensity; this.distance = distance; this.decay = decay; this.born = performance.now(); all.push(this); }
  dispose() { const i = all.indexOf(this); if (i >= 0) all.splice(i, 1); }
}
export const lampCount = (indoor) => (indoor ? { high: 5, medium: 3, low: 2 } : { high: 2, medium: 1, low: 1 })[Q.level] || 2;
export function createLightRig(scene) {
  const slots = Array.from({ length: Math.max(lampCount(true), lampCount(false)) }, () => { const l = new THREE.PointLight(0xffffff, 0, 10, 1.6); scene.add(l); return { l, src: null, k: 0 }; }); let mode = null, chk = 0;
  // true when the lamp hangs in the world and nothing above it is hidden
  const lit = (q) => { let o = q; while (o) { if (!o.visible) return false; if (o === scene) { q.seen = true; return true; } o = o.parent; } if (q.seen || performance.now() - q.born > 60000) q.gone = true; return false; };
  const self = {
    slots,
    update(dt, pos, indoor) {
      const n = lampCount(indoor), jump = mode !== indoor; mode = indoor; slots.forEach((s, i) => { s.l.visible = i < n; });
      const list = []; for (const q of all) { if (q.intensity <= 0.01 || !lit(q)) continue; q.updateWorldMatrix(true, false); q.at = P.setFromMatrixPosition(q.matrixWorld).clone(); const d = q.at.distanceTo(pos); if (q.distance && d > q.distance + 30) continue; q.score = q.intensity * (slots.some((s) => s.src === q) ? 1.3 : 1) / (4 + d * d * 0.35); list.push(q); }
      if ((chk += dt) > 5) { chk = 0; for (let i = all.length - 1; i >= 0; i--) { if (!all[i].seen || all[i].gone) lit(all[i]); if (all[i].gone && !all[i].parent) all.splice(i, 1); } }
      const want = list.sort((a, b) => b.score - a.score).slice(0, n), free = want.filter((q) => !slots.some((s) => s.src === q));
      for (let i = 0; i < n; i++) {
        const s = slots[i]; if (!s.src || !want.includes(s.src)) { s.k = jump || !s.src ? 0 : s.k - dt * 4; if (s.k <= 0) { s.src = free.shift() || null; s.k = jump ? 1 : 0; } } else s.k = Math.min(1, s.k + dt * 4);
        const q = s.src; if (!q) { s.l.intensity = 0; continue; } if (q.at) s.l.position.copy(q.at); s.l.color.copy(q.color); s.l.distance = q.distance; s.l.decay = q.decay; s.l.intensity = q.intensity * s.k;
      }
      for (let i = n; i < slots.length; i++) { slots[i].src = null; slots[i].k = 0; slots[i].l.intensity = 0; }
    },
  };
  return self;
}
