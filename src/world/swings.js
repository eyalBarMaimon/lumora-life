// Garden swings and hammocks: they sway in the wind, and swing properly when you sit in them.
import * as THREE from 'three';
import * as F from './furniture.js';
const P = F.P, PI = Math.PI;
export function makeSwing({ kind = 'bench', color = 0xff7aa2, frame = 0xffffff } = {}) {
  const g = new THREE.Group(), move = new THREE.Group(), stat = new THREE.Group(); g.add(stat, move); let T = Math.random() * 9, amp = 0.05, ang = 0; const on = new Set();
  const ham = kind === 'hammock', H = ham ? 1.75 : 2.35, L = ham ? 1.2 : 1.85, seats = [];
  if (ham) {
    for (const s of [-1, 1]) { P(stat, F.CY(0.08, 0.11, 2.1, 12), 0xb07840, s * 1.85, 1.05, 0); P(stat, F.SP(0.12, 12), 0xffd34e, s * 1.85, 2.12, 0); }
    move.position.y = H; for (let i = 0; i < 13; i++) { const k = (i / 12 - 0.5) * 2, y = -L + k * k * 0.5; P(move, F.RB(0.27, 0.05, 0.95 - k * k * 0.5, 0.02), i % 2 ? 0xffffff : color, k * 1.5, y, 0, 0, 0, k * 0.55); } for (const s of [-1, 1]) for (const z of [-0.2, 0, 0.2]) P(move, F.CY(0.014, 0.014, 1.14, 5), 0xf4e6c8, s * 1.68, -0.16, z * 0.55, 0, -z * 0.8, -s * 0.32); P(move, F.SP(0.18, 14), 0xffffff, -0.98, -L + 0.33, 0).scale.set(0.8, 0.45, 1.5);
    seats.push({ x: 0.05, lie: true, h: L - 0.1, ry: PI / 2 });
  } else {
    for (const s of [-1, 1]) { for (const z of [-1, 1]) P(stat, F.CY(0.06, 0.07, 2.5, 12), frame, s * 1.25, 1.18, z * 0.42, 0, z * -0.33); P(stat, F.SP(0.1, 12), 0xffd34e, s * 1.25, H + 0.04, 0); } P(stat, F.CY(0.06, 0.06, 2.6, 12), frame, 0, H, 0, 0, 0, PI / 2); for (let i = 0; i < 9; i++) P(stat, F.RB(0.33, 0.05, 1.6, 0.02), i % 2 ? 0xffffff : color, -1.32 + i * 0.33, H + 0.2, 0, 0, 0.12); for (let i = 0; i < 9; i++) P(stat, F.SP(0.165, 10), i % 2 ? 0xffffff : color, -1.32 + i * 0.33, H + 0.1, 0.8).scale.set(1, 0.8, 0.25);
    move.position.y = H; P(move, F.RB(1.8, 0.1, 0.56, 0.04), color, 0, -L, 0); P(move, F.RB(1.8, 0.5, 0.09, 0.04), color, 0, -L + 0.36, -0.27, 0, -0.16); for (const s of [-1, 1]) { P(move, F.RB(0.07, 0.07, 0.56, 0.03), 0xffffff, s * 0.88, -L + 0.27, 0); for (const z of [-0.24, 0.24]) P(move, F.CY(0.016, 0.016, L, 6), 0x8a93ad, s * 0.88, -L / 2, z); P(move, F.RB(0.42, 0.36, 0.13, 0.06), 0xffffff, s * 0.6, -L + 0.27, -0.17, 0, -0.2); }
    for (const x of [-0.42, 0.42]) seats.push({ x, h: L - 0.05, ry: 0 });
  }
  const v = new THREE.Vector3();
  return {
    group: g, seats, update(dt) { T += dt; amp += ((on.size ? (ham ? 0.2 : 0.38) : 0.045) - amp) * Math.min(1, dt * 0.8); ang = Math.sin(T * (ham ? 1.5 : 1.75)) * amp; move.rotation.x = ang; on.clear(); },
    // where the i-th seat is right now (the player rides on it)
    follow: (i) => (player) => { on.add(i); const s = seats[i]; g.updateMatrixWorld(); move.localToWorld(v.set(s.x, -s.h, 0)); const down = ham ? 0 : 0.5; player.pos.set(v.x, v.y - down, v.z); player.tilt = ham ? 0 : ang; },
  };
}
