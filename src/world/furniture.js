// Interior furniture kit: real-size, cartoon-styled 3D furniture and props for the walk-in interiors.
// Every builder returns a THREE.Group standing on the floor at its origin, front facing +z.
// Units are metres (characters are ~1.6 m): seats 0.46, tables 0.75, counters 1.0, doors 2.1.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { toon, basic, mesh, celMaterial, isLow } from './mats.js';
import { drawIcon } from '../ui/icons.js';

const G = new Map();
const geo = (k, f) => { let g = G.get(k); if (!g) { g = f(); g.userData.cached = true; G.set(k, g); } return g; };
export const RB = (w, h, d, r = 0.04) => geo(`rb${w}|${h}|${d}|${r}`, () => new RoundedBoxGeometry(w, h, d, 2, Math.max(0.002, Math.min(r, w / 2.2, h / 2.2, d / 2.2))));
export const BX = (w, h, d) => geo(`bx${w}|${h}|${d}`, () => new THREE.BoxGeometry(w, h, d));
export const CY = (rt, rb, h, s = 18) => geo(`cy${rt}|${rb}|${h}|${s}`, () => new THREE.CylinderGeometry(rt, rb, h, s));
export const SP = (r, s = 14) => geo(`sp${r}|${s}`, () => new THREE.SphereGeometry(r, s, Math.max(6, s - 4)));
const TO = (r, t, a = Math.PI * 2) => geo(`to${r}|${t}|${a}`, () => new THREE.TorusGeometry(r, t, 8, 24, a));
const PL = (w, h) => geo(`pl${w}|${h}`, () => new THREE.PlaneGeometry(w, h));
const CI = (r) => geo(`ci${r}`, () => new THREE.CircleGeometry(r, 36));
export const isCachedGeo = (g) => g?.userData?.cached === true;

export const C = (hex, o) => toon(hex, o);
const WHITE = 0xffffff, DARK = 0x3a3a46, WOOD = 0xc08a5a, LWOOD = 0xe2b98a, STEEL = 0xc5cad4;
const GLASS = () => toon(0xcdeeff, { transparent: true, opacity: 0.38, depthWrite: false });

// wood shows its grain and upholstery its weave, in every colour, everywhere
const WOODS = new Set([0x8b5e34, WOOD, LWOOD, 0xb07a46, 0x9c6644, 0xd9a066, 0x5c3d22, 0x7a5232, 0xc8955a, 0xd9b382, 0xd4a373, 0x7a4b2a, 0xb98150, 0x8a5a35]);
let cloth = null; const grains = new Map();
const GRAIN = {
  wood(x, W, H) { x.fillStyle = '#f4f0ec'; x.fillRect(0, 0, W, H); let s = 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 64; i++) { x.strokeStyle = r() > 0.35 ? '#6b4a34' : '#ffffff'; x.globalAlpha = 0.1 + r() * 0.24; x.lineWidth = 0.6 + r() * 2.2; const y = r() * H, b = (r() - 0.5) * 16; x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(W * 0.3, y + b, W * 0.65, y - b, W, y); x.stroke(); } for (const [a, b] of [[60, 70], [190, 190]]) for (let i = 1; i < 5; i++) { x.strokeStyle = '#5a3a26'; x.globalAlpha = 0.2; x.lineWidth = 1.4; x.beginPath(); x.ellipse(a, b, i * 9, i * 3.2, 0, 0, 7); x.stroke(); } },
  weave(x, W, H) { x.fillStyle = '#f0f0f0'; x.fillRect(0, 0, W, H); for (let j = 0; j < H; j += 6) for (let i = 0; i < W; i += 6) { const o = ((i + j) / 6) % 2; x.fillStyle = o ? '#ffffff' : '#d3d3d8'; x.fillRect(i, j, o ? 5 : 4, o ? 4 : 5); } },
  pleat(x, W, H) { const n = 8, w = W / n; for (let i = 0; i < n; i++) { const g = x.createLinearGradient(i * w, 0, (i + 1) * w, 0); g.addColorStop(0, '#8f8f98'); g.addColorStop(0.28, '#ffffff'); g.addColorStop(0.7, '#ececf0'); g.addColorStop(1, '#85858e'); x.fillStyle = g; x.fillRect(i * w, 0, w, H); } },
};
function grained(hex, kind) { const k = `${isLow() ? 'l' : 'h'}${kind}${hex}`; if (!grains.has(k)) grains.set(k, celMaterial({ color: hex, map: canvasTex('grain-' + kind, 256, 256, GRAIN[kind]) })); return grains.get(k); }

// put a mesh in g: P(g, geo, colorOrMaterial, x, y, z, ry, rx, rz)
export function P(g, gm, c, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) {
  const hex = typeof c === 'number' ? c : c.color && !c.map && !c.transparent && !c.emissive?.getHex() && c.isMeshToonMaterial && c.side === THREE.FrontSide ? c.color.getHex() : null;
  const m = mesh(gm, hex != null && (WOODS.has(hex) || (cloth && hex !== DARK && hex !== STEEL)) ? grained(hex, WOODS.has(hex) ? 'wood' : cloth) : typeof c === 'number' ? toon(c) : c, x, y, z);
  if (ry || rx || rz) m.rotation.set(rx, ry, rz);
  g.add(m); return m;
}
const grp = () => new THREE.Group();
let seed = 11;
export const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
export const reseed = (s) => { seed = (Math.abs(s | 0) % 2147483646) + 1; };
const pick = (a) => a[Math.floor(rnd() * a.length)];
const BRIGHT = [0xff7aa2, 0x6ec6ff, 0xffd34e, 0x8be08b, 0xb69cff, 0xff9f5a, 0x5ad1c6, 0xff6b6b, 0xfff1c9, 0x9ad0ff];

// canvas texture helper
const tcache = new Map();
export function canvasTex(key, w, h, draw) {
  if (tcache.has(key)) return tcache.get(key);
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.userData.shared = true; tcache.set(key, t); return t;
}
const texMat = (t, o = {}) => new THREE.MeshBasicMaterial({ map: t, ...o });

// ---------------- living room ----------------
// places to sit on a piece of furniture: [x, z, height of the seat, direction]; collected when the room is built
const seat = (g, list) => { cloth = null; g.userData.seats = list; return g; };
const sv = new THREE.Vector3(), sq = new THREE.Quaternion(), se = new THREE.Euler();
export function collectSeats(root, out = []) { root.updateMatrixWorld(true); root.traverse((o) => { for (const [x, z, h, r = 0] of o.userData.seats || []) { sv.set(x, 0, z).applyMatrix4(o.matrixWorld); o.getWorldQuaternion(sq); se.setFromQuaternion(sq, 'YXZ'); out.push({ x: sv.x, y: sv.y, z: sv.z, h, rot: se.y + r }); } }); return out; }
export function sofa(w = 2.2, color = 0x9c89b8, opts = {}) {
  const g = grp(), c = C(color); cloth = 'weave'; const cu = C(new THREE.Color(color).multiplyScalar(1.12).getHex());
  P(g, RB(w, 0.4, 0.9, 0.08), c, 0, 0.24, 0);
  P(g, RB(w, 0.55, 0.24, 0.1), c, 0, 0.66, -0.34);
  for (const s of [-1, 1]) P(g, RB(0.22, 0.6, 0.92, 0.1), c, s * (w / 2 - 0.11), 0.36, 0);
  const n = Math.max(1, Math.round((w - 0.44) / 0.75));
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + 0.22 + ((i + 0.5) * (w - 0.44)) / n;
    P(g, RB((w - 0.44) / n - 0.03, 0.14, 0.66, 0.06), cu, x, 0.5, 0.08);
    P(g, RB((w - 0.44) / n - 0.08, 0.4, 0.14, 0.07), cu, x, 0.8, -0.2, 0, -0.18);
  }
  for (const s of [-1, 1]) for (const z of [-0.36, 0.36]) P(g, CY(0.03, 0.025, 0.08, 8), DARK, s * (w / 2 - 0.12), 0.04, z);
  if (opts.pillows !== false) {
    P(g, RB(0.38, 0.34, 0.12, 0.06), opts.pillow ?? 0xffd34e, -w / 2 + 0.45, 0.72, -0.08, 0.2, -0.2);
    P(g, RB(0.36, 0.32, 0.12, 0.06), opts.pillow2 ?? 0xff9ec7, w / 2 - 0.45, 0.72, -0.08, -0.25, -0.2);
  }
  return seat(g, Array.from({ length: n }, (_, i) => [-w / 2 + 0.22 + ((i + 0.5) * (w - 0.44)) / n, 0.1, 0.56]));
}
export function armchair(color = 0xf4a261) {
  const g = grp(), c = C(color); cloth = 'weave';
  P(g, RB(0.85, 0.4, 0.82, 0.08), c, 0, 0.24, 0);
  P(g, RB(0.85, 0.6, 0.2, 0.1), c, 0, 0.7, -0.32);
  for (const s of [-1, 1]) P(g, RB(0.18, 0.58, 0.82, 0.08), c, s * 0.34, 0.38, 0);
  P(g, RB(0.5, 0.12, 0.6, 0.05), C(new THREE.Color(color).multiplyScalar(1.1).getHex()), 0, 0.49, 0.06);
  for (const sx of [-0.34, 0.34]) for (const sz of [-0.32, 0.32]) P(g, CY(0.03, 0.02, 0.08, 8), DARK, sx, 0.04, sz);
  return seat(g, [[0, 0.08, 0.54]]);
}
export function beanbag(color) {
  const g = grp(); cloth = 'weave'; const m = P(g, SP(0.42, 16), color, 0, 0.3, 0); m.scale.set(1, 0.7, 1); return seat(g, [[0, 0, 0.5]]);
}
export function coffeeTable(w = 1.1, d = 0.6, color = LWOOD) {
  const g = grp();
  P(g, RB(w, 0.06, d, 0.03), color, 0, 0.42, 0);
  P(g, RB(w - 0.1, 0.03, d - 0.1, 0.01), color, 0, 0.12, 0);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) P(g, CY(0.025, 0.02, 0.4, 8), DARK, sx * (w / 2 - 0.08), 0.2, sz * (d / 2 - 0.08));
  P(g, CY(0.1, 0.08, 0.04, 16), 0xffffff, -0.2, 0.47, 0);            // tray
  P(g, CY(0.035, 0.03, 0.09, 10), 0xff7aa2, -0.2, 0.53, 0);          // mug
  P(g, RB(0.24, 0.03, 0.17, 0.01), 0x6ec6ff, 0.25, 0.465, 0.05, 0.3); // magazine
  return g;
}
export function tvUnit(w = 1.9) {
  const g = grp();
  P(g, RB(w, 0.48, 0.42, 0.03), LWOOD, 0, 0.26, 0);
  for (const s of [-1, 1]) P(g, BX(w / 2 - 0.08, 0.36, 0.01), 0xf6e7d3, s * w / 4, 0.26, 0.215);
  P(g, BX(1.4, 0.8, 0.05), 0x15151c, 0, 1.08, -0.08);
  const scr = P(g, PL(1.32, 0.72), basic(0xffffff, { map: screenTex('tv') }), 0, 1.08, -0.05); scr.castShadow = false;
  P(g, BX(0.25, 0.04, 0.16), 0x15151c, 0, 0.52, -0.08);
  P(g, RB(0.18, 0.1, 0.12, 0.02), 0xffffff, w / 2 - 0.25, 0.55, 0);   // game console
  P(g, SP(0.08, 10), 0x6ec6ff, -w / 2 + 0.25, 0.58, 0);                // speaker
  return g;
}
export function screenTex(kind) {
  return canvasTex('scr' + kind, 256, 144, (x, w, h) => {
    const gr = x.createLinearGradient(0, 0, w, h);
    const pal = { tv: ['#7c5cff', '#ff7ac8'], pc: ['#3a86ff', '#7fe0ff'], code: ['#1d2b53', '#3a4a8a'], movie: ['#ff9a3c', '#ff4d6d'], score: ['#14213d', '#1f3c88'], menu: ['#2b2b2b', '#3a3a3a'], chart: ['#e8f4ff', '#ffffff'] }[kind] || ['#3a86ff', '#7fe0ff'];
    gr.addColorStop(0, pal[0]); gr.addColorStop(1, pal[1]); x.fillStyle = gr; x.fillRect(0, 0, w, h);
    if (kind === 'tv' || kind === 'movie') { x.fillStyle = '#fff6'; x.beginPath(); x.arc(w * 0.7, h * 0.35, 26, 0, 7); x.fill(); x.fillStyle = '#ffd34e'; x.beginPath(); x.moveTo(0, h); x.lineTo(w * 0.35, h * 0.45); x.lineTo(w * 0.7, h); x.fill(); x.fillStyle = '#8be08b'; x.beginPath(); x.moveTo(w * 0.3, h); x.lineTo(w * 0.7, h * 0.55); x.lineTo(w, h); x.fill(); }
    else if (kind === 'pc') { x.fillStyle = '#fff'; x.fillRect(14, 14, w - 28, 18); for (let i = 0; i < 4; i++) { x.fillStyle = ['#ffd34e', '#ff7aa2', '#8be08b', '#ffffff'][i]; x.fillRect(16 + i * 58, 48, 46, 46); } x.fillStyle = '#ffffffaa'; x.fillRect(16, 106, w - 32, 10); }
    else if (kind === 'code') { for (let i = 0; i < 9; i++) { x.fillStyle = ['#7fe0ff', '#ffd34e', '#ff9ec7', '#8be08b'][i % 4]; x.fillRect(14 + (i % 3) * 12, 12 + i * 14, 60 + ((i * 37) % 120), 6); } }
    else if (kind === 'score') { x.fillStyle = '#ffd34e'; x.font = 'bold 30px Arial'; x.fillText('STRIKE!', 60, 60); x.fillStyle = '#fff'; for (let i = 0; i < 10; i++) x.strokeRect(10 + i * 23.5, 90, 22, 30); x.strokeStyle = '#fff'; }
    else if (kind === 'chart') { x.fillStyle = '#3a86ff'; [40, 70, 55, 95, 80].forEach((v, i) => x.fillRect(30 + i * 42, h - 20 - v, 28, v)); x.strokeStyle = '#ff4d6d'; x.lineWidth = 4; x.beginPath(); x.moveTo(30, 90); x.lineTo(110, 60); x.lineTo(180, 70); x.lineTo(230, 25); x.stroke(); }
  });
}
export function bookcase(w = 1.6, h = 2.0, d = 0.36, color = LWOOD, rows = 5, fill = 0.9) {
  const g = grp(), c = C(color);
  P(g, BX(w, h, 0.03), c, 0, h / 2, -d / 2 + 0.015);
  for (const s of [-1, 1]) P(g, BX(0.04, h, d), c, s * (w / 2 - 0.02), h / 2, 0);
  P(g, BX(w, 0.04, d), c, 0, h - 0.02, 0);
  const rh = (h - 0.08) / rows;
  for (let r = 0; r < rows; r++) {
    const y = 0.04 + r * rh;
    P(g, BX(w - 0.06, 0.03, d), c, 0, y + 0.015, 0);
    let x = -w / 2 + 0.06;
    while (x < w / 2 - 0.1) {
      if (rnd() > fill) { x += 0.12; continue; }
      const bw = 0.035 + rnd() * 0.045, bh = rh * (0.6 + rnd() * 0.3);
      const tilt = rnd() < 0.06 ? 0.25 : 0;
      P(g, BX(bw, bh, d * 0.75), pick(BRIGHT), x + bw / 2, y + 0.03 + bh / 2, 0.02, 0, 0, tilt);
      x += bw + 0.004 + (tilt ? 0.05 : 0);
      if (rnd() < 0.04 && x < w / 2 - 0.3) { P(g, SP(0.06, 10), pick(BRIGHT), x + 0.08, y + 0.1, 0.02); x += 0.18; }
    }
  }
  return g;
}

// ---------------- bedroom ----------------
export function bed(w = 1.6, len = 2.1, blanket = 0x9c89b8, frame = LWOOD) {
  const g = grp(), f = C(frame);
  P(g, RB(w + 0.1, 0.28, len + 0.05, 0.04), f, 0, 0.2, 0);
  P(g, RB(w, 0.22, len - 0.05, 0.08), WHITE, 0, 0.44, 0);
  P(g, RB(w + 0.04, 0.09, len * 0.64, 0.05), blanket, 0, 0.58, len * 0.17);
  P(g, RB(w + 0.05, 0.1, 0.18, 0.05), new THREE.Color(blanket).multiplyScalar(0.85).getHex(), 0, 0.6, -len * 0.14);
  const np = w > 1.2 ? 2 : 1;
  for (let i = 0; i < np; i++) P(g, RB(np > 1 ? w / 2 - 0.12 : w - 0.3, 0.15, 0.4, 0.07), WHITE, np > 1 ? (i ? 1 : -1) * w / 4 : 0, 0.63, -len / 2 + 0.3, 0, -0.25);
  P(g, RB(0.3, 0.26, 0.1, 0.05), 0xffd34e, np > 1 ? w / 4 - 0.1 : 0.1, 0.72, -len / 2 + 0.5, 0.2, -0.3);   // throw pillow
  P(g, RB(w + 0.14, 1.0, 0.1, 0.05), f, 0, 0.62, -len / 2 - 0.02);
  P(g, RB(w - 0.1, 0.55, 0.04, 0.04), new THREE.Color(blanket).lerp(new THREE.Color(0xffffff), 0.5).getHex(), 0, 0.82, -len / 2 + 0.04);
  return g;
}
export function nightstand(lamp = true, color = LWOOD) {
  const g = grp();
  P(g, RB(0.45, 0.5, 0.4, 0.03), color, 0, 0.25, 0);
  P(g, BX(0.36, 0.01, 0.01), 0xffffff, 0, 0.36, 0.2);
  P(g, SP(0.018, 8), DARK, 0, 0.3, 0.205);
  if (lamp) { const l = tableLamp(); l.position.y = 0.5; g.add(l); }
  return g;
}
export function tableLamp(shade = 0xfff1c9) {
  const g = grp();
  P(g, CY(0.08, 0.1, 0.03, 14), DARK, 0, 0.015, 0);
  P(g, CY(0.015, 0.015, 0.26, 8), DARK, 0, 0.15, 0);
  P(g, CY(0.09, 0.15, 0.18, 18), toon(shade, { emissive: shade, emissiveIntensity: 0.35 }), 0, 0.34, 0);
  return g;
}
export function floorLamp(shade = 0xfff1c9) {
  const g = grp();
  P(g, CY(0.16, 0.18, 0.03, 16), DARK, 0, 0.015, 0);
  P(g, CY(0.018, 0.018, 1.5, 8), DARK, 0, 0.76, 0);
  P(g, CY(0.16, 0.26, 0.3, 20), toon(shade, { emissive: shade, emissiveIntensity: 0.4 }), 0, 1.58, 0);
  return g;
}
export function wardrobe(w = 1.8, color = 0xf2d6b3) {
  const g = grp();
  P(g, RB(w, 2.1, 0.6, 0.03), color, 0, 1.05, 0);
  P(g, BX(0.015, 1.95, 0.01), 0x8a6a4a, 0, 1.05, 0.3);
  for (const s of [-1, 1]) { P(g, RB(0.03, 0.3, 0.03, 0.01), STEEL, s * 0.08, 1.1, 0.32); P(g, RB(w / 2 - 0.1, 1.8, 0.01, 0.01), new THREE.Color(color).multiplyScalar(1.06).getHex(), s * w / 4, 1.1, 0.305); }
  P(g, RB(0.5, 0.35, 0.4, 0.04), 0xff9ec7, -w / 4, 2.28, 0);
  P(g, RB(0.4, 0.28, 0.36, 0.04), 0x9ad0ff, w / 4, 2.25, 0);
  return g;
}
export function dresser(w = 1.2, color = 0xf2d6b3) {
  const g = grp();
  P(g, RB(w, 0.85, 0.45, 0.03), color, 0, 0.43, 0);
  for (let r = 0; r < 3; r++) { P(g, BX(w - 0.1, 0.22, 0.01), new THREE.Color(color).multiplyScalar(1.07).getHex(), 0, 0.17 + r * 0.26, 0.226); P(g, BX(0.18, 0.025, 0.03), STEEL, 0, 0.2 + r * 0.26, 0.24); }
  P(g, RB(0.6, 0.75, 0.04, 0.03), 0xdff3ff, 0, 1.3, -0.18);
  P(g, RB(0.66, 0.81, 0.03, 0.03), 0xffffff, 0, 1.3, -0.2);
  P(g, CY(0.05, 0.05, 0.14, 12), 0xff7aa2, -w / 2 + 0.2, 0.92, 0);
  P(g, SP(0.05, 10), 0xb69cff, w / 2 - 0.2, 0.9, 0);
  return g;
}

// ---------------- desks, office ----------------
export function desk(w = 1.4, d = 0.7, color = LWOOD, pc = true, screen = 'pc') {
  const g = grp();
  P(g, RB(w, 0.05, d, 0.02), color, 0, 0.74, 0);
  for (const s of [-1, 1]) P(g, RB(0.05, 0.72, d - 0.05, 0.02), color, s * (w / 2 - 0.04), 0.36, 0);
  P(g, RB(0.42, 0.55, d - 0.1, 0.02), color, w / 2 - 0.3, 0.42, 0);     // drawer block
  if (pc) {
    P(g, RB(0.56, 0.36, 0.03, 0.02), 0x22222a, 0, 1.03, -d / 2 + 0.16);
    const s = P(g, PL(0.52, 0.32), basic(0xffffff, { map: screenTex(screen) }), 0, 1.03, -d / 2 + 0.178); s.castShadow = false;
    P(g, BX(0.04, 0.16, 0.04), 0x22222a, 0, 0.84, -d / 2 + 0.14);
    P(g, BX(0.2, 0.015, 0.14), 0x22222a, 0, 0.77, -d / 2 + 0.14);
    P(g, RB(0.44, 0.02, 0.14, 0.01), 0xf0f0f4, 0, 0.775, 0.06);
    P(g, RB(0.06, 0.02, 0.1, 0.01), 0xf0f0f4, 0.32, 0.775, 0.06);
  }
  P(g, CY(0.035, 0.03, 0.09, 10), 0xffd34e, -w / 2 + 0.18, 0.81, -0.1);
  for (let i = 0; i < 3; i++) P(g, BX(0.03, 0.22, 0.16), pick(BRIGHT), -w / 2 + 0.12 + i * 0.035, 0.88, -d / 2 + 0.12);
  return g;
}
export function officeChair(color = 0x3a86ff) {
  const g = grp();
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; P(g, BX(0.03, 0.03, 0.3), DARK, Math.sin(a) * 0.14, 0.05, Math.cos(a) * 0.14, a); P(g, SP(0.03, 8), DARK, Math.sin(a) * 0.28, 0.03, Math.cos(a) * 0.28); }
  P(g, CY(0.025, 0.025, 0.38, 8), STEEL, 0, 0.25, 0);
  P(g, RB(0.5, 0.09, 0.48, 0.04), color, 0, 0.47, 0);
  P(g, RB(0.46, 0.55, 0.08, 0.05), color, 0, 0.82, -0.24, 0, -0.08);
  for (const s of [-1, 1]) P(g, RB(0.04, 0.04, 0.3, 0.015), DARK, s * 0.26, 0.64, -0.02);
  return seat(g, [[0, 0.02, 0.51]]);
}
export function chair(color = 0xff9f5a, wood = LWOOD) {
  const g = grp();
  P(g, RB(0.44, 0.06, 0.44, 0.03), wood, 0, 0.45, 0);
  P(g, RB(0.4, 0.06, 0.4, 0.03), color, 0, 0.5, 0);
  P(g, RB(0.42, 0.42, 0.05, 0.03), color, 0, 0.75, -0.2);
  for (const sx of [-0.18, 0.18]) for (const sz of [-0.18, 0.18]) P(g, CY(0.022, 0.018, 0.44, 8), wood, sx, 0.22, sz);
  return seat(g, [[0, 0.02, 0.52]]);
}
export function stool(color = 0xff7aa2, h = 0.75) {
  const g = grp();
  P(g, CY(0.19, 0.19, 0.08, 18), color, 0, h, 0);
  P(g, CY(0.03, 0.03, h, 8), STEEL, 0, h / 2, 0);
  P(g, CY(0.17, 0.2, 0.03, 18), STEEL, 0, 0.015, 0);
  P(g, TO(0.15, 0.012), STEEL, 0, h * 0.4, 0, 0, Math.PI / 2);
  return seat(g, [[0, 0, h + 0.03]]);
}
// dining table with chairs around it; set = plates and glasses
export function diningSet(w = 1.6, d = 0.9, seats = 4, chairCol = 0xff9f5a, top = LWOOD, set = true, round = false) {
  const g = grp();
  if (round) { P(g, CY(w / 2, w / 2, 0.05, 30), top, 0, 0.75, 0); P(g, CY(0.06, 0.06, 0.72, 10), DARK, 0, 0.37, 0); P(g, CY(0.3, 0.34, 0.03, 20), DARK, 0, 0.015, 0); }
  else { P(g, RB(w, 0.05, d, 0.02), top, 0, 0.75, 0); for (const sx of [-1, 1]) for (const sz of [-1, 1]) P(g, CY(0.035, 0.03, 0.73, 8), top, sx * (w / 2 - 0.1), 0.37, sz * (d / 2 - 0.1)); }
  const spots = [];
  if (round) for (let i = 0; i < seats; i++) { const a = (i / seats) * Math.PI * 2 + Math.PI / 4; spots.push([Math.sin(a) * (w / 2 + 0.28), Math.cos(a) * (w / 2 + 0.28), a + Math.PI]); }
  else {
    const per = Math.ceil(seats / 2);
    for (let i = 0; i < per; i++) { const x = -w / 2 + ((i + 0.5) * w) / per; spots.push([x, d / 2 + 0.3, Math.PI]); if (spots.length < seats) spots.push([x, -d / 2 - 0.3, 0]); }
  }
  for (const [x, z, a] of spots) {
    const c = chair(chairCol); c.position.set(x, 0, z); c.rotation.y = a; g.add(c);
    if (set) {
      const px = x * (round ? 0.55 : 1), pz = round ? z * 0.55 : z > 0 ? d / 2 - 0.2 : -d / 2 + 0.2;
      P(g, CY(0.12, 0.1, 0.02, 20), WHITE, px, 0.785, pz);
      P(g, CY(0.075, 0.06, 0.022, 16), 0xffd9a8, px, 0.792, pz);
      P(g, CY(0.03, 0.025, 0.1, 10), toon(0xdff3ff, { transparent: true, opacity: 0.6 }), px + 0.17, 0.83, pz);
      P(g, BX(0.015, 0.005, 0.16), STEEL, px - 0.16, 0.78, pz);
    }
  }
  if (set) { P(g, CY(0.05, 0.04, 0.12, 12), 0xffffff, 0, 0.84, 0); P(g, SP(0.06, 10), 0xff7aa2, 0, 0.93, 0); P(g, SP(0.05, 10), 0xffd34e, 0.05, 0.92, 0.03); }
  return g;
}
export function meetingTable(len = 3.6, chairCol = 0x3a86ff) {
  const g = grp();
  P(g, RB(len, 0.06, 1.2, 0.05), 0xf5ead8, 0, 0.75, 0);
  for (const s of [-1, 1]) P(g, RB(0.12, 0.72, 0.8, 0.03), DARK, s * (len / 2 - 0.4), 0.36, 0);
  const n = Math.floor(len / 0.8);
  for (let i = 0; i < n; i++) {
    const x = -len / 2 + ((i + 0.5) * len) / n;
    for (const s of [-1, 1]) {
      const c = officeChair(chairCol); c.position.set(x, 0, s * 0.95); c.rotation.y = s > 0 ? Math.PI : 0; g.add(c);
      P(g, RB(0.21, 0.01, 0.3, 0.005), WHITE, x, 0.785, s * 0.35, 0.1 * s);
      if (i % 2) P(g, CY(0.03, 0.025, 0.1, 10), 0x6ec6ff, x + 0.2, 0.83, s * 0.38);
    }
  }
  P(g, CY(0.05, 0.03, 0.2, 12), toon(0xdff3ff, { transparent: true, opacity: 0.6 }), 0, 0.88, 0);
  P(g, SP(0.09, 12), 0x8be08b, 0, 1.0, 0);
  return g;
}
export function whiteboard(w = 2.2, h = 1.2, kind = 'white', text = '') {
  const g = grp();
  P(g, RB(w + 0.1, h + 0.1, 0.05, 0.02), kind === 'chalk' ? 0xb07a46 : 0xd9dde5, 0, 0, 0);
  const t = canvasTex('wb' + kind + text + w, 512, Math.round(512 * h / w), (x, W, H) => {
    x.fillStyle = kind === 'chalk' ? '#2f5d50' : '#ffffff'; x.fillRect(0, 0, W, H);
    const ink = kind === 'chalk' ? '#ffffffdd' : '#3a86ff';
    x.fillStyle = ink; x.strokeStyle = ink; x.lineWidth = 4; x.font = 'bold 44px Arial'; x.textAlign = 'center';
    if (text) x.fillText(text, W / 2, 64);
    if (kind === 'chalk') { x.font = 'bold 40px Arial'; x.fillText('2 + 3 = 5', W * 0.28, H * 0.55); x.fillText('A B C', W * 0.72, H * 0.55); x.beginPath(); x.arc(W * 0.5, H * 0.8, 30, 0, 7); x.stroke(); }
    else { x.strokeStyle = '#ff4d6d'; x.beginPath(); x.moveTo(40, H - 40); x.lineTo(160, H * 0.5); x.lineTo(260, H * 0.62); x.lineTo(420, H * 0.3); x.stroke(); x.fillStyle = '#ffd34e'; x.fillRect(W - 120, 90, 80, 60); x.fillStyle = '#8be08b'; x.fillRect(W - 120, 160, 80, 60); }
  });
  const s = P(g, PL(w, h), texMat(t), 0, 0, 0.03); s.castShadow = false;
  P(g, RB(w * 0.6, 0.04, 0.08, 0.01), 0xd9dde5, 0, -h / 2 - 0.03, 0.05);
  return g;
}
export function filingCabinet(color = 0x9ad0ff) {
  const g = grp(); P(g, RB(0.45, 1.3, 0.55, 0.02), color, 0, 0.65, 0);
  for (let r = 0; r < 4; r++) P(g, BX(0.16, 0.03, 0.03), STEEL, 0, 0.25 + r * 0.31, 0.28);
  return g;
}
export function waterCooler() {
  const g = grp();
  P(g, RB(0.34, 1.0, 0.34, 0.03), WHITE, 0, 0.5, 0);
  P(g, CY(0.15, 0.15, 0.42, 18), toon(0x9fd9ff, { transparent: true, opacity: 0.7 }), 0, 1.22, 0);
  for (const [x, c] of [[-0.06, 0x6ec6ff], [0.06, 0xff6b6b]]) P(g, BX(0.04, 0.05, 0.04), c, x, 0.82, 0.18);
  return g;
}
export function coffeeMachine() {
  const g = grp();
  P(g, RB(0.45, 0.55, 0.4, 0.04), 0x2b2b30, 0, 0.275, 0);
  P(g, RB(0.38, 0.12, 0.3, 0.03), STEEL, 0, 0.5, 0.02);
  P(g, BX(0.2, 0.08, 0.02), basic(0x7fe0ff), 0, 0.42, 0.205);
  P(g, CY(0.04, 0.035, 0.08, 10), WHITE, 0, 0.12, 0.12);
  return g;
}
export function elevatorDoors(color = 0xd9dde5) {
  const g = grp();
  P(g, RB(1.7, 2.5, 0.12, 0.03), 0xb8a07a, 0, 1.25, 0);
  for (const s of [-1, 1]) P(g, BX(0.62, 2.15, 0.04), toon(color), s * 0.32, 1.08, 0.07);
  P(g, BX(0.01, 2.15, 0.05), 0x777b85, 0, 1.08, 0.08);
  P(g, RB(0.5, 0.18, 0.04, 0.02), 0x1a1a22, 0, 2.35, 0.08);
  P(g, PL(0.4, 0.12), basic(0xffb238), 0, 2.35, 0.105);
  P(g, RB(0.1, 0.22, 0.03, 0.01), STEEL, 0.95, 1.2, 0.07);
  for (const y of [1.25, 1.15]) P(g, CY(0.025, 0.025, 0.02, 10), basic(0xfff1c4), 0.95, y, 0.09, 0, Math.PI / 2);
  return g;
}

// ---------------- kitchen & bathroom ----------------
// kitchen run along a wall: base cabinets, worktop, sink, hob, upper cabinets, hood
export function kitchenRun(len = 3.6, color = 0x9ad0ff, top = 0xf8f4ee) {
  const g = grp(), c = C(color), lc = C(new THREE.Color(color).multiplyScalar(1.08).getHex());
  P(g, RB(len, 0.86, 0.6, 0.02), c, 0, 0.47, 0);
  P(g, BX(len - 0.04, 0.1, 0.5), DARK, 0, 0.05, -0.04);
  P(g, RB(len + 0.04, 0.05, 0.64, 0.015), top, 0, 0.925, 0.02);
  const n = Math.round(len / 0.6);
  for (let i = 0; i < n; i++) { const x = -len / 2 + (i + 0.5) * (len / n); P(g, BX(len / n - 0.04, 0.72, 0.01), lc, x, 0.5, 0.3); P(g, BX(0.14, 0.02, 0.02), STEEL, x, 0.8, 0.31); }
  // sink
  P(g, RB(0.6, 0.04, 0.42, 0.04), STEEL, -len / 4, 0.94, 0.02);
  P(g, BX(0.5, 0.02, 0.32), 0x9aa3b0, -len / 4, 0.955, 0.02);
  P(g, CY(0.015, 0.015, 0.3, 8), STEEL, -len / 4, 1.08, -0.22);
  P(g, CY(0.015, 0.015, 0.18, 8), STEEL, -len / 4, 1.22, -0.14, 0, Math.PI / 2);
  // hob + pan
  P(g, BX(0.6, 0.015, 0.5), 0x1a1a22, len / 4, 0.955, 0.02);
  for (const [x, z] of [[-0.14, -0.1], [0.14, -0.1], [-0.14, 0.13], [0.14, 0.13]]) P(g, TO(0.07, 0.008), 0x666a72, len / 4 + x, 0.965, 0.02 + z, 0, Math.PI / 2);
  P(g, CY(0.13, 0.12, 0.07, 18), 0x2b2b30, len / 4 - 0.14, 1.0, -0.08); P(g, BX(0.25, 0.02, 0.03), 0x2b2b30, len / 4 - 0.4, 1.02, -0.08);
  P(g, CY(0.1, 0.1, 0.16, 16), 0xff6b6b, len / 4 + 0.14, 1.04, 0.13);
  // upper cabinets + hood
  for (let i = 0; i < n; i++) { const x = -len / 2 + (i + 0.5) * (len / n); if (Math.abs(x - len / 4) < 0.35) continue; P(g, RB(len / n - 0.04, 0.7, 0.34, 0.02), lc, x, 1.95, -0.13); P(g, BX(0.02, 0.14, 0.02), STEEL, x + 0.2, 1.75, 0.05); }
  P(g, RB(0.6, 0.3, 0.45, 0.03), STEEL, len / 4, 1.85, -0.08);
  P(g, BX(0.25, 0.55, 0.25), STEEL, len / 4, 2.25, -0.18);
  // backsplash tiles
  P(g, PL(len, 0.6), new THREE.MeshToonMaterial({ map: tileTex(), gradientMap: null }), 0, 1.25, -0.299);
  // countertop props
  P(g, RB(0.3, 0.02, 0.2, 0.01), 0xd9a066, -len / 2 + 0.35, 0.96, 0.05);
  P(g, CY(0.07, 0.06, 0.18, 12), 0xffffff, -len / 2 + 0.7, 1.04, -0.15);
  for (let i = 0; i < 3; i++) P(g, SP(0.05, 10), [0xff4d4d, 0xffd34e, 0x8be08b][i], len / 2 - 0.4 + i * 0.07, 0.99, 0.05);
  return g;
}
const tileTex = () => canvasTex('tiles', 128, 64, (x, w, h) => { x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h); x.strokeStyle = '#cfe3f0'; x.lineWidth = 2; for (let i = 0; i <= 8; i++) { x.beginPath(); x.moveTo(i * 16, 0); x.lineTo(i * 16, h); x.stroke(); } for (let j = 0; j <= 4; j++) { x.beginPath(); x.moveTo(0, j * 16); x.lineTo(w, j * 16); x.stroke(); } });
export function fridge(color = 0xf2f4f8) {
  const g = grp();
  P(g, RB(0.75, 1.9, 0.68, 0.05), color, 0, 0.95, 0);
  P(g, BX(0.72, 0.012, 0.01), 0xb8bec8, 0, 1.25, 0.345);
  for (const y of [0.75, 1.55]) P(g, RB(0.03, 0.35, 0.04, 0.01), STEEL, 0.28, y, 0.36);
  P(g, RB(0.1, 0.1, 0.01, 0.01), 0xff7aa2, -0.15, 1.5, 0.345); P(g, RB(0.08, 0.12, 0.01, 0.01), 0xffd34e, -0.05, 1.62, 0.345);
  return g;
}
export function toilet() {
  const g = grp();
  P(g, CY(0.17, 0.13, 0.38, 18), WHITE, 0, 0.19, 0.05);
  const bowl = P(g, CY(0.21, 0.17, 0.08, 20), WHITE, 0, 0.41, 0.08); bowl.scale.set(1, 1, 1.25);
  P(g, RB(0.42, 0.4, 0.2, 0.05), WHITE, 0, 0.62, -0.22);
  P(g, RB(0.12, 0.03, 0.05, 0.01), STEEL, 0.1, 0.84, -0.22);
  return g;
}
export function vanity(w = 0.9, color = 0xb69cff) {
  const g = grp();
  P(g, RB(w, 0.8, 0.5, 0.03), color, 0, 0.4, 0);
  P(g, RB(w + 0.04, 0.05, 0.54, 0.02), WHITE, 0, 0.83, 0);
  const b = P(g, CY(0.2, 0.15, 0.1, 20), WHITE, 0, 0.88, 0.02); b.scale.set(1, 1, 0.8);
  P(g, CY(0.015, 0.015, 0.2, 8), STEEL, 0, 0.96, -0.18);
  P(g, RB(0.6, 0.8, 0.03, 0.04), 0xdff3ff, 0, 1.55, -0.23);
  P(g, RB(0.66, 0.86, 0.02, 0.04), WHITE, 0, 1.55, -0.245);
  P(g, CY(0.035, 0.035, 0.12, 10), 0x8be08b, w / 2 - 0.12, 0.92, -0.1);
  P(g, CY(0.03, 0.03, 0.1, 10), 0xff9ec7, w / 2 - 0.2, 0.91, -0.12);
  return g;
}
export function bathtub(color = WHITE) {
  const g = grp();
  P(g, RB(0.8, 0.55, 1.7, 0.12), color, 0, 0.3, 0);
  P(g, RB(0.62, 0.05, 1.5, 0.12), toon(0x9fe3ff, { transparent: true, opacity: 0.85 }), 0, 0.5, 0);
  for (let i = 0; i < 6; i++) P(g, SP(0.06 + (i % 3) * 0.02, 10), WHITE, -0.15 + (i % 3) * 0.14, 0.54, -0.3 + Math.floor(i / 3) * 0.2);
  P(g, SP(0.06, 10), 0xffd34e, 0.1, 0.55, 0.35);  // rubber duck
  P(g, SP(0.035, 8), 0xffd34e, 0.1, 0.62, 0.38);
  P(g, CY(0.015, 0.015, 0.25, 8), STEEL, 0, 0.66, -0.78, 0, Math.PI / 2);
  P(g, RB(0.5, 0.9, 0.03, 0.02), 0xff9ec7, 0.45, 0.95, 0.2, Math.PI / 2);    // towel on the side
  return g;
}
export function showerBox() {
  const g = grp();
  P(g, BX(0.95, 0.12, 0.95), WHITE, 0, 0.06, 0);
  for (const [x, z, ry] of [[0, 0.47, 0], [0.47, 0, Math.PI / 2]]) P(g, BX(0.95, 2.0, 0.02), GLASS(), x, 1.1, z, ry);
  P(g, CY(0.015, 0.015, 1.9, 8), STEEL, -0.4, 1.05, -0.4);
  P(g, CY(0.1, 0.06, 0.04, 14), STEEL, -0.3, 2.0, -0.3);
  return g;
}

// ---------------- shops ----------------
export function productShelf(w = 2.4, h = 1.8, rows = 4, palette = BRIGHT, color = WHITE, d = 0.5) {
  const g = grp(), c = C(color);
  P(g, BX(w, h, 0.04), c, 0, h / 2, -d / 2);
  for (const s of [-1, 1]) P(g, BX(0.05, h, d), c, s * w / 2, h / 2, 0);
  P(g, BX(w, 0.12, d), C(0x3a3a46), 0, 0.06, 0);
  const rh = (h - 0.15) / rows;
  for (let r = 0; r < rows; r++) {
    const y = 0.12 + r * rh;
    P(g, BX(w, 0.025, d), c, 0, y, 0);
    P(g, BX(w, 0.05, 0.01), 0xffd34e, 0, y - 0.01, d / 2);       // price strip
    const kind = (r + Math.floor(w * 3)) % 3; let x = -w / 2 + 0.1;
    while (x < w / 2 - 0.12) {
      const col = pick(palette);
      if (kind === 0) { const bh = rh * (0.55 + rnd() * 0.2); P(g, RB(0.16, bh, 0.24, 0.02), col, x + 0.08, y + bh / 2 + 0.01, 0.02); P(g, BX(0.12, bh * 0.35, 0.005), 0xffffff, x + 0.08, y + bh * 0.55, 0.14); x += 0.19; }
      else if (kind === 1) { const bh = rh * 0.55; P(g, CY(0.055, 0.055, bh, 12), col, x + 0.06, y + bh / 2 + 0.01, 0.05); P(g, CY(0.057, 0.057, bh * 0.35, 12), 0xffffff, x + 0.06, y + bh * 0.5, 0.05); x += 0.13; }
      else { const bh = rh * 0.42; P(g, CY(0.035, 0.05, bh, 10), col, x + 0.05, y + bh / 2 + 0.01, 0.05); P(g, CY(0.018, 0.02, 0.08, 8), 0xffffff, x + 0.05, y + bh + 0.04, 0.05); x += 0.11; }
    }
  }
  return g;
}
export function gondola(len = 4, palette, h = 1.6) {
  const g = grp();
  const a = productShelf(len, h, 4, palette, WHITE, 0.45); a.position.z = 0.24; g.add(a);
  const b = productShelf(len, h, 4, palette, WHITE, 0.45); b.position.z = -0.24; b.rotation.y = Math.PI; g.add(b);
  P(g, RB(len + 0.1, 0.4, 0.06, 0.03), 0xffd34e, 0, h + 0.3, 0);
  return g;
}
export function fridgeCase(w = 2.4, palette = [0xffffff, 0x9fd9ff, 0xffd34e, 0xff9ec7]) {
  const g = grp();
  P(g, RB(w, 2.1, 0.75, 0.04), 0xe8ecf2, 0, 1.05, 0);
  P(g, BX(w - 0.1, 1.75, 0.6), toon(0xf4fbff, { emissive: 0xcff0ff, emissiveIntensity: 0.4 }), 0, 1.0, 0.06);
  for (let r = 0; r < 4; r++) for (let i = 0; i < Math.floor(w / 0.16); i++) {
    const x = -w / 2 + 0.15 + i * 0.16, y = 0.3 + r * 0.42;
    if (r % 2) P(g, CY(0.045, 0.045, 0.24, 10), palette[(i + r) % palette.length], x, y + 0.12, 0.2);
    else P(g, RB(0.13, 0.22, 0.1, 0.02), palette[(i + r) % palette.length], x, y + 0.11, 0.2);
  }
  for (let i = 0; i < 3; i++) P(g, BX(w / 3 - 0.04, 1.8, 0.02), GLASS(), -w / 3 + i * (w / 3), 1.02, 0.38);
  P(g, RB(w, 0.25, 0.1, 0.03), 0x3a86ff, 0, 2.15, 0.33);
  return g;
}
export function produceStand(w = 1.6) {
  const g = grp();
  P(g, RB(w, 0.7, 0.9, 0.03), 0xb07a46, 0, 0.35, 0);
  for (let i = 0; i < 2; i++) P(g, RB(w / 2 - 0.06, 0.18, 0.8, 0.02), 0xd9a066, -w / 4 + i * (w / 2), 0.8, 0, 0, -0.15);
  P(g, RB(w + 0.1, 0.06, 0.1, 0.02), 0xffffff, 0, 1.5, 0.4);
  for (const s of [-1, 1]) P(g, CY(0.02, 0.02, 0.85, 8), 0xffffff, s * w / 2, 1.1, 0.4);
  return g;
}
export function checkout(len = 2.2) {
  const g = grp();
  P(g, RB(len, 0.85, 0.7, 0.03), 0xffffff, 0, 0.43, 0);
  P(g, BX(len - 0.6, 0.02, 0.5), 0x2b2b30, -0.25, 0.87, 0);
  P(g, RB(0.4, 0.25, 0.35, 0.03), 0x2b2b30, len / 2 - 0.3, 1.0, -0.1);
  P(g, BX(0.32, 0.18, 0.02), basic(0x7fe0ff), len / 2 - 0.3, 1.18, -0.02, 0, -0.4);
  P(g, CY(0.03, 0.03, 1.2, 8), STEEL, len / 2 - 0.05, 1.45, -0.3);
  P(g, CY(0.13, 0.13, 0.08, 16), basic(0xff4d6d), len / 2 - 0.05, 2.08, -0.3, 0, Math.PI / 2);
  for (let i = 0; i < 3; i++) P(g, RB(0.18, 0.14, 0.14, 0.02), pick(BRIGHT), -0.8 + i * 0.35, 0.95, 0);
  return g;
}
export function cart() {
  const g = grp(), s = C(STEEL);
  P(g, BX(0.5, 0.35, 0.8), toon(0xc5cad4, { transparent: true, opacity: 0.55 }), 0, 0.68, 0);
  P(g, BX(0.5, 0.02, 0.8), s, 0, 0.5, 0);
  P(g, CY(0.02, 0.02, 0.55, 8), 0xff4d6d, 0, 0.95, -0.45, 0, 0, Math.PI / 2);
  for (const sx of [-0.2, 0.2]) for (const sz of [-0.3, 0.3]) { P(g, CY(0.015, 0.015, 0.45, 6), s, sx, 0.25, sz); P(g, CY(0.05, 0.05, 0.03, 10), DARK, sx, 0.05, sz, 0, 0, Math.PI / 2); }
  return g;
}
export function register() {
  const g = grp();
  P(g, RB(0.4, 0.14, 0.36, 0.03), 0x2b2b30, 0, 0.07, 0);
  P(g, RB(0.34, 0.24, 0.03, 0.02), 0x2b2b30, 0, 0.3, -0.08, 0, -0.3);
  P(g, PL(0.3, 0.2), basic(0xffffff, { map: screenTex('pc') }), 0, 0.3, -0.06, 0, -0.3);
  P(g, RB(0.12, 0.08, 0.16, 0.02), 0x3a86ff, 0.26, 0.04, 0.05);
  return g;
}
export function mannequin(top = 0xff7aa2, bottom = 0x3a86ff, accent = 0xffd34e) {
  const g = grp(), skin = C(0xf4efe9);
  P(g, CY(0.2, 0.22, 0.04, 20), 0x2b2b30, 0, 0.02, 0);
  P(g, CY(0.02, 0.02, 0.5, 8), STEEL, 0, 0.27, 0);
  for (const s of [-1, 1]) P(g, CY(0.07, 0.055, 0.62, 12), bottom, s * 0.09, 0.66, 0);
  P(g, RB(0.38, 0.22, 0.22, 0.08), bottom, 0, 1.0, 0);
  P(g, RB(0.42, 0.46, 0.24, 0.1), top, 0, 1.3, 0);
  for (const s of [-1, 1]) P(g, CY(0.055, 0.045, 0.5, 10), top, s * 0.25, 1.28, 0, 0, 0, s * 0.12);
  P(g, CY(0.045, 0.045, 0.1, 10), skin, 0, 1.58, 0);
  P(g, SP(0.13, 16), skin, 0, 1.74, 0);
  P(g, CY(0.15, 0.15, 0.04, 18), accent, 0, 1.84, 0);   // hat brim
  P(g, CY(0.1, 0.12, 0.1, 16), accent, 0, 1.9, 0);
  return g;
}
export function clothesRack(len = 1.6, palette = BRIGHT) {
  const g = grp(), s = C(STEEL);
  P(g, CY(0.018, 0.018, len, 8), s, 0, 1.5, 0, 0, 0, Math.PI / 2);
  for (const sx of [-1, 1]) { P(g, CY(0.022, 0.022, 1.5, 8), s, sx * len / 2, 0.75, 0); P(g, BX(0.04, 0.03, 0.55), s, sx * len / 2, 0.02, 0); }
  const n = Math.floor(len / 0.11);
  for (let i = 0; i < n; i++) {
    const x = -len / 2 + 0.1 + i * ((len - 0.2) / (n - 1)), col = pick(palette), long = rnd() < 0.35;
    P(g, TO(0.03, 0.005, Math.PI), s, x, 1.52, 0, Math.PI / 2);
    P(g, BX(0.02, 0.012, 0.36), s, x, 1.46, 0);
    P(g, RB(0.07, long ? 0.85 : 0.58, 0.4, 0.03), col, x, long ? 1.02 : 1.17, 0);
    P(g, RB(0.07, 0.24, 0.13, 0.02), col, x, 1.36, 0.24, 0, -0.5);
    P(g, RB(0.07, 0.24, 0.13, 0.02), col, x, 1.36, -0.24, 0, 0.5);
  }
  return g;
}
export function foldTable(w = 1.6, d = 0.9, palette = BRIGHT) {
  const g = grp();
  P(g, RB(w, 0.8, d, 0.04), 0xffffff, 0, 0.4, 0);
  P(g, RB(w + 0.04, 0.04, d + 0.04, 0.02), LWOOD, 0, 0.82, 0);
  for (let i = 0; i < 4; i++) { const col = pick(palette); for (let k = 0; k < 3 + (i % 2); k++) P(g, RB(0.32, 0.05, 0.28, 0.02), col, -w / 2 + 0.25 + i * ((w - 0.5) / 3), 0.865 + k * 0.05, (i % 2 ? 0.15 : -0.15)); }
  return g;
}
export function shoeWall(w = 2.4, h = 2.0) {
  const g = grp();
  P(g, BX(w, h, 0.04), 0xfff4ea, 0, h / 2, -0.15);
  for (let r = 0; r < 5; r++) {
    const y = 0.35 + r * 0.36; P(g, BX(w - 0.1, 0.025, 0.3), LWOOD, 0, y, 0);
    for (let i = 0; i < Math.floor(w / 0.42); i++) { const col = pick(BRIGHT), x = -w / 2 + 0.25 + i * 0.42; for (const s of [-1, 1]) { P(g, RB(0.09, 0.08, 0.24, 0.035), col, x + s * 0.055, y + 0.055, 0.02); P(g, RB(0.095, 0.02, 0.25, 0.01), WHITE, x + s * 0.055, y + 0.022, 0.02); } }
  }
  return g;
}
export function fittingRooms(n = 3, curtain = 0xb69cff) {
  const g = grp(), w = 1.3;
  for (let i = 0; i <= n; i++) P(g, BX(0.06, 2.3, 1.4), 0xfff4ea, -n * w / 2 + i * w, 1.15, 0);
  P(g, BX(n * w + 0.06, 2.3, 0.06), 0xfff4ea, 0, 1.15, -0.7);
  P(g, BX(n * w + 0.1, 0.12, 1.5), 0xffffff, 0, 2.36, 0);
  for (let i = 0; i < n; i++) {
    const x = -n * w / 2 + (i + 0.5) * w, open = i === 1;
    P(g, CY(0.012, 0.012, w, 6), STEEL, x, 2.22, 0.66, 0, 0, Math.PI / 2);
    for (let k = 0; k < (open ? 2 : 6); k++) P(g, CY(0.06, 0.06, 2.05, 8), curtain, x - w / 2 + 0.12 + k * (open ? 0.1 : 0.2), 1.18, 0.66);
    P(g, RB(0.5, 1.4, 0.02, 0.03), 0xdff3ff, x, 1.25, -0.66);
    P(g, RB(0.55, 0.06, 0.3, 0.02), LWOOD, x, 0.45, -0.52);
    P(g, SP(0.03, 8), STEEL, x + 0.4, 1.7, -0.66);
  }
  return g;
}
export function glassCase(w = 1.4, items = [0xffd34e, 0xff7aa2, 0x9be7ff]) {
  const g = grp();
  P(g, RB(w, 0.85, 0.6, 0.03), 0xffffff, 0, 0.43, 0);
  P(g, BX(w - 0.04, 0.4, 0.56), GLASS(), 0, 1.06, 0);
  P(g, BX(w - 0.1, 0.02, 0.5), 0x3a2f5a, 0, 0.87, 0);
  for (let i = 0; i < 5; i++) { const x = -w / 2 + 0.2 + i * ((w - 0.4) / 4); P(g, TO(0.035, 0.008), items[i % items.length], x, 0.92, 0.05, 0, -1.1); P(g, SP(0.015, 8), 0xffffff, x, 0.955, 0.05); }
  return g;
}

// ---------------- general decor ----------------
export function plant(kind = 0, pot = 0xffffff) {
  const g = grp();
  if (kind === 0) {          // big leafy floor plant
    P(g, CY(0.24, 0.18, 0.46, 18), pot, 0, 0.23, 0); P(g, CY(0.22, 0.22, 0.03, 18), 0x6b4a2f, 0, 0.45, 0);
    for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.08 + (i % 3) * 0.08; const l = P(g, SP(0.2, 10), i % 2 ? 0x3fae5a : 0x5cc26a, Math.cos(a) * r, 0.7 + (i % 4) * 0.17, Math.sin(a) * r); l.scale.set(1, 1.4, 0.6); l.rotation.set(0.3, a, 0.4); }
  } else if (kind === 1) {   // tall cactus-like plant
    P(g, CY(0.2, 0.16, 0.38, 16), pot, 0, 0.19, 0);
    P(g, CY(0.09, 0.1, 1.0, 12), 0x4caf50, 0, 0.85, 0); P(g, SP(0.09, 12), 0x4caf50, 0, 1.35, 0);
    for (const s of [-1, 1]) { P(g, CY(0.06, 0.06, 0.3, 10), 0x4caf50, s * 0.16, 0.95, 0); P(g, CY(0.06, 0.06, 0.18, 10), 0x4caf50, s * 0.11, 0.85, 0, 0, 0, s * 1.3); P(g, SP(0.06, 10), 0x4caf50, s * 0.16, 1.1, 0); }
    P(g, SP(0.05, 8), 0xff7aa2, 0, 1.45, 0);
  } else if (kind === 2) {   // tree in a planter
    P(g, RB(0.6, 0.5, 0.6, 0.05), pot, 0, 0.25, 0);
    P(g, CY(0.05, 0.07, 1.2, 10), 0x8a5a35, 0, 1.05, 0);
    for (let i = 0; i < 6; i++) P(g, SP(0.3, 12), i % 2 ? 0x52b788 : 0x74c69d, Math.cos(i) * 0.22, 1.7 + (i % 3) * 0.15, Math.sin(i) * 0.22);
  } else {                   // small flower pot (table top)
    P(g, CY(0.08, 0.06, 0.12, 12), pot, 0, 0.06, 0);
    for (let i = 0; i < 5; i++) P(g, SP(0.04, 8), [0xff7aa2, 0xffd34e, 0xb69cff][i % 3], Math.cos(i * 1.26) * 0.05, 0.16 + (i % 2) * 0.03, Math.sin(i * 1.26) * 0.05);
    P(g, SP(0.06, 8), 0x5cc26a, 0, 0.13, 0);
  }
  return g;
}
export function rug(w, d, color = 0xf4a261, color2 = 0xffffff, kind = 'stripe') {
  const g = grp();
  // a woven rug: border bands, a field with a pattern and fringes; drawn in the proportions of the rug itself
  const k = Math.max(w, d), RW = Math.max(96, Math.round((512 * w) / k)), RH = Math.max(96, Math.round((512 * d) / k));
  const t = canvasTex(`rug${color}|${color2}|${kind}|${RW}|${RH}`, RW, RH, (x, W, H) => {
    const q = (c, f) => '#' + new THREE.Color(c).multiplyScalar(f).getHexString(), a = q(color, 0.82), dk = q(color, 0.5), md = q(color, 0.66), b = '#' + new THREE.Color(color2).lerp(new THREE.Color(0xe9d3a4), 0.45).getHexString();
    x.fillStyle = a; x.fillRect(0, 0, W, H);
    if (kind === 'round') { const R = Math.min(W, H) / 2; x.translate(W / 2, H / 2); for (const [r, c] of [[1, dk], [0.95, b], [0.9, a], [0.66, b], [0.63, md], [0.34, b], [0.31, a]]) { x.fillStyle = c; x.beginPath(); x.arc(0, 0, R * r, 0, 7); x.fill(); } for (const [n, r, s, c] of [[24, 0.78, 0.07, b], [12, 0.47, 0.1, a], [8, 0.17, 0.09, b]]) for (let i = 0; i < n; i++) { x.save(); x.rotate((i / n) * Math.PI * 2); x.translate(0, -R * r); x.rotate(Math.PI / 4); x.fillStyle = c; x.fillRect(-R * s / 2, -R * s / 2, R * s, R * s); x.restore(); } x.setTransform(1, 0, 0, 1, 0, 0); }
    else {
      const dia = (X, Y, s, c) => { x.fillStyle = c; x.beginPath(); x.moveTo(X, Y - s); x.lineTo(X + s, Y); x.lineTo(X, Y + s); x.lineTo(X - s, Y); x.fill(); };
      x.fillStyle = dk; x.fillRect(0, 0, W, H); x.fillStyle = b; x.fillRect(9, 9, W - 18, H - 18); x.fillStyle = md; x.fillRect(14, 14, W - 28, H - 28); x.fillStyle = b; x.fillRect(38, 38, W - 76, H - 76); x.fillStyle = a; x.fillRect(42, 42, W - 84, H - 84);
      const n = Math.max(2, Math.round((W - 52) / 30)), m = Math.max(2, Math.round((H - 52) / 30)); for (let i = 0; i <= n; i++) for (const y of [26, H - 26]) dia(26 + ((W - 52) * i) / n, y, 6, b); for (let j = 1; j < m; j++) for (const X of [26, W - 26]) dia(X, 26 + ((H - 52) * j) / m, 6, b);
      x.save(); x.beginPath(); x.rect(42, 42, W - 84, H - 84); x.clip();
      if (kind === 'dots') { for (let j = 0, y = 64; y < H - 50; y += 34, j++) for (let X = 64 + (j % 2) * 17; X < W - 50; X += 34) { x.fillStyle = (j + Math.round(X / 17)) % 3 ? b : md; x.beginPath(); x.arc(X, y, 6, 0, 7); x.fill(); } }
      else { const s = Math.min(W, H) - 100, c = Math.max(1, Math.round((Math.max(W, H) - 100) / Math.max(60, s))); for (let i = 0; i < c; i++) { const f = c > 1 ? (i + 0.5) / c : 0.5, X = W >= H ? 42 + (W - 84) * f : W / 2, Y = W >= H ? H / 2 : 42 + (H - 84) * f; for (const [r, k2] of [[0.5, b], [0.46, md], [0.34, b], [0.31, a], [0.18, b], [0.13, dk]]) dia(X, Y, s * r, k2); } }
      x.restore();
    }
    for (let y = 0; y < H; y += 3) { x.fillStyle = y % 2 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.07)'; x.fillRect(0, y, W, 1.5); }
  });
  const m = P(g, kind === 'round' ? CI(w / 2) : PL(w, d), new THREE.MeshToonMaterial({ map: t, gradientMap: null, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -12 }), 0, 0.032, 0, 0, -Math.PI / 2);
  m.castShadow = false;
  return g;
}
// a window seen from inside, on a wall facing +z: frame, bright sky view, sill, curtains
export function windowView(w = 1.8, h = 1.5, curtain = 0xff9ec7) {
  const g = grp();
  const sky = canvasTex('sky-view', 256, 200, (x, W, H) => {
    const gr = x.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#6ec6ff'); gr.addColorStop(1, '#d4f1ff'); x.fillStyle = gr; x.fillRect(0, 0, W, H);
    x.fillStyle = '#ffffff'; for (const [cx, cy, r] of [[60, 50, 22], [84, 46, 28], [108, 54, 20], [190, 80, 18], [210, 76, 24]]) { x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); }
    x.fillStyle = '#8fd694'; x.beginPath(); x.moveTo(0, H); x.quadraticCurveTo(W * 0.3, H * 0.62, W * 0.6, H * 0.82); x.quadraticCurveTo(W * 0.85, H * 0.65, W, H * 0.78); x.lineTo(W, H); x.fill();
    x.fillStyle = '#ffb3c7'; x.fillRect(W * 0.62, H * 0.6, 34, 40); x.fillStyle = '#ff7aa2'; x.beginPath(); x.moveTo(W * 0.62 - 6, H * 0.6); x.lineTo(W * 0.62 + 17, H * 0.48); x.lineTo(W * 0.62 + 40, H * 0.6); x.fill();
  });
  const v = P(g, PL(w, h), texMat(sky), 0, 0, 0.01); v.castShadow = false;
  const f = C(0xffffff);
  for (const s of [-1, 1]) { P(g, BX(0.08, h + 0.08, 0.1), f, s * (w / 2 + 0.02), 0, 0.03); P(g, BX(w + 0.12, 0.08, 0.1), f, 0, s * (h / 2 + 0.02), 0.03); }
  P(g, BX(0.05, h, 0.06), f, 0, 0, 0.03); P(g, BX(w, 0.05, 0.06), f, 0, 0.1, 0.03);
  P(g, RB(w + 0.3, 0.06, 0.22, 0.02), f, 0, -h / 2 - 0.06, 0.1);
  P(g, CY(0.02, 0.02, w + 0.9, 8), DARK, 0, h / 2 + 0.2, 0.14, 0, 0, Math.PI / 2);
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) P(g, CY(0.06, 0.07, h + 0.5, 8), curtain, s * (w / 2 + 0.12 + k * 0.1), -0.05, 0.15);
  const pl = plant(3, 0xffd34e); pl.position.set(w / 4, -h / 2 - 0.03, 0.1); g.add(pl);
  return g;
}
export function picture(w = 0.9, h = 0.7, seed = 0) {
  const g = grp();
  P(g, RB(w + 0.1, h + 0.1, 0.04, 0.015), [0xffffff, 0xd4a373, 0x2b2b30, 0xffd34e][seed % 4], 0, 0, 0);
  const t = canvasTex('pic' + (seed % 8), 128, 96, (x, W, H) => {
    const pal = [['#ffd6e8', '#ff8fc4', '#ffe08a'], ['#d9f2ff', '#7cc8ff', '#b69cff'], ['#e8ffd9', '#6fd08c', '#ffd166'], ['#f3e8ff', '#c08cff', '#ff9fb4']][seed % 4];
    x.fillStyle = pal[0]; x.fillRect(0, 0, W, H);
    x.fillStyle = pal[1]; x.beginPath(); x.arc(40 + (seed * 17) % 50, 60, 34, 0, 7); x.fill();
    x.fillStyle = pal[2]; x.beginPath(); x.arc(92 - (seed * 11) % 30, 34, 18, 0, 7); x.fill();
    drawIcon(x, ['star', 'heart', 'flower', 'sun', 'paw', 'music', 'leaf', 'sparkle'][seed % 8], 64, 48, 40, '#ffffff', 2.4);
  });
  const s = P(g, PL(w, h), texMat(t), 0, 0, 0.025); s.castShadow = false;
  return g;
}
export function wallClock() {
  const g = grp();
  P(g, CY(0.24, 0.24, 0.05, 24), 0xff7aa2, 0, 0, 0, 0, Math.PI / 2);
  P(g, CY(0.2, 0.2, 0.02, 24), 0xffffff, 0, 0, 0.025, 0, Math.PI / 2);
  P(g, BX(0.02, 0.13, 0.01), DARK, 0, 0.05, 0.04); P(g, BX(0.1, 0.02, 0.01), DARK, 0.04, 0, 0.04);
  return g;
}
export function shelfWall(w = 1.2, items = 4) {
  const g = grp();
  P(g, RB(w, 0.04, 0.24, 0.01), LWOOD, 0, 0, 0);
  for (let i = 0; i < items; i++) {
    const x = -w / 2 + 0.15 + i * ((w - 0.3) / Math.max(1, items - 1)), k = i % 3;
    if (k === 0) { const p = plant(3, pick(BRIGHT)); p.position.set(x, 0.02, 0); g.add(p); }
    else if (k === 1) for (let b = 0; b < 3; b++) P(g, BX(0.035, 0.2, 0.15), pick(BRIGHT), x - 0.04 + b * 0.04, 0.12, 0);
    else P(g, SP(0.07, 12), pick(BRIGHT), x, 0.09, 0);
  }
  return g;
}
export function chandelier(color = 0xffd34e) {
  const g = grp();
  P(g, CY(0.01, 0.01, 0.8, 6), DARK, 0, -0.4, 0);
  P(g, TO(0.45, 0.025), color, 0, -0.85, 0, 0, Math.PI / 2);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; P(g, SP(0.07, 10), basic(0xfff3c4), Math.cos(a) * 0.45, -0.78, Math.sin(a) * 0.45); P(g, SP(0.035, 8), toon(0xdff3ff, { transparent: true, opacity: 0.8 }), Math.cos(a + 0.4) * 0.38, -1.0, Math.sin(a + 0.4) * 0.38); }
  P(g, SP(0.12, 12), basic(0xfff3c4), 0, -0.9, 0);
  return g;
}
export function pendant(color = 0xff9ec7) {
  const g = grp();
  P(g, CY(0.008, 0.008, 0.9, 6), DARK, 0, -0.45, 0);
  P(g, SP(0.22, 16), toon(color, { side: THREE.DoubleSide }), 0, -0.95, 0).scale.set(1, 0.6, 1);
  P(g, SP(0.1, 10), basic(0xfff1c4), 0, -1.05, 0);
  return g;
}
export function bench(len = 1.8, color = 0x6ec6ff) {
  const g = grp();
  P(g, RB(len, 0.1, 0.5, 0.04), color, 0, 0.44, 0);
  P(g, RB(len, 0.36, 0.08, 0.04), color, 0, 0.72, -0.22, 0, -0.12);
  for (const s of [-1, 1]) P(g, RB(0.06, 0.42, 0.45, 0.02), DARK, s * (len / 2 - 0.15), 0.21, 0);
  return seat(g, [[-len / 4, 0, 0.49], [len / 4, 0, 0.49]]);
}
export function waitingRow(n = 4, color = 0x6ec6ff) {
  const g = grp();
  P(g, BX(n * 0.6, 0.05, 0.06), DARK, 0, 0.3, 0);
  for (const s of [-1, 1]) P(g, BX(0.05, 0.3, 0.45), DARK, s * (n * 0.3 - 0.1), 0.15, 0);
  for (let i = 0; i < n; i++) { const x = -n * 0.3 + 0.3 + i * 0.6; P(g, RB(0.5, 0.07, 0.46, 0.03), color, x, 0.45, 0); P(g, RB(0.5, 0.48, 0.06, 0.03), color, x, 0.72, -0.22, 0, -0.1); }
  return seat(g, Array.from({ length: n }, (_, i) => [-n * 0.3 + 0.3 + i * 0.6, 0, 0.49]));
}
export function lockers(n = 6, palette = [0x6ec6ff, 0xffd34e, 0xff7aa2, 0x8be08b]) {
  const g = grp();
  for (let i = 0; i < n; i++) {
    const x = -n * 0.22 + 0.22 + i * 0.44, c = palette[i % palette.length];
    P(g, RB(0.42, 1.9, 0.5, 0.02), c, x, 0.95, 0);
    for (let k = 0; k < 3; k++) P(g, BX(0.25, 0.02, 0.01), new THREE.Color(c).multiplyScalar(0.8).getHex(), x, 1.65 + k * 0.05, 0.255);
    P(g, BX(0.03, 0.1, 0.02), STEEL, x + 0.14, 1.0, 0.26);
  }
  return g;
}
export function noticeBoard(w = 1.6, h = 1.0) {
  const g = grp();
  P(g, RB(w, h, 0.04, 0.02), 0xc8955a, 0, 0, 0);
  P(g, BX(w - 0.1, h - 0.1, 0.01), 0xe8c39a, 0, 0, 0.022);
  for (let i = 0; i < 7; i++) { const c = pick([0xffffff, 0xfff27a, 0xffd6e8, 0xd9f2ff, 0xe8ffd9]); P(g, BX(0.26, 0.3, 0.005), c, -w / 2 + 0.25 + (i % 4) * ((w - 0.5) / 3), (i < 4 ? 0.2 : -0.2) + (rnd() - 0.5) * 0.05, 0.03, 0, 0, (rnd() - 0.5) * 0.2); P(g, SP(0.015, 6), 0xff4d6d, -w / 2 + 0.25 + (i % 4) * ((w - 0.5) / 3), (i < 4 ? 0.33 : -0.07), 0.035); }
  return g;
}
export function flag(color = 0x3a86ff, color2 = 0xffffff) {
  const g = grp();
  P(g, CY(0.15, 0.18, 0.06, 14), DARK, 0, 0.03, 0);
  P(g, CY(0.02, 0.02, 2.3, 8), 0xd4af37, 0, 1.15, 0);
  P(g, SP(0.04, 8), 0xd4af37, 0, 2.32, 0);
  P(g, BX(0.02, 0.6, 0.9), color, 0, 1.9, 0.46);
  P(g, BX(0.025, 0.18, 0.9), color2, 0, 1.9, 0.46);
  return g;
}
export function aquarium(w = 1.6) {
  const g = grp();
  P(g, RB(w, 0.8, 0.5, 0.03), 0x2b2b30, 0, 0.4, 0);
  P(g, BX(w - 0.04, 0.7, 0.46), toon(0x6ed8ff, { transparent: true, opacity: 0.55, emissive: 0x2aa8e0, emissiveIntensity: 0.3 }), 0, 1.16, 0);
  P(g, BX(w - 0.06, 0.08, 0.44), 0xf2d6a2, 0, 0.84, 0);
  for (let i = 0; i < 6; i++) { const f = P(g, SP(0.05, 8), [0xff9f43, 0xffd34e, 0xff4d6d, 0x6ec6ff][i % 4], -w / 2 + 0.25 + i * ((w - 0.5) / 5), 1.0 + (i % 3) * 0.15, (i % 2) * 0.1 - 0.05); f.scale.set(1.6, 1, 0.6); }
  for (let i = 0; i < 4; i++) { const w2 = P(g, CY(0.015, 0.02, 0.3 + (i % 2) * 0.1, 6), 0x3fae5a, -w / 2 + 0.2 + i * 0.4, 1.0, -0.12); w2.rotation.z = (i % 2 ? 0.2 : -0.2); }
  P(g, RB(w, 0.08, 0.5, 0.02), 0x2b2b30, 0, 1.54, 0);
  return g;
}
export function catTree() {
  const g = grp();
  P(g, RB(0.7, 0.08, 0.7, 0.03), 0xd9c2a0, 0, 0.04, 0);
  P(g, CY(0.08, 0.08, 1.5, 10), 0xe8d5b5, 0, 0.8, 0);
  P(g, CY(0.07, 0.07, 0.8, 10), 0xe8d5b5, 0.2, 0.45, 0.15);
  for (const [y, x, c] of [[0.6, 0.2, 0xff9ec7], [1.1, -0.1, 0x9ad0ff], [1.55, 0.05, 0xff9ec7]]) P(g, RB(0.5, 0.08, 0.45, 0.04), c, x, y, 0);
  P(g, RB(0.4, 0.35, 0.4, 0.08), 0xb69cff, -0.05, 1.32, 0);
  P(g, CY(0.1, 0.1, 0.02, 14), 0x3a2f5a, -0.05, 1.32, 0.205, 0, Math.PI / 2);
  P(g, SP(0.05, 8), 0xffd34e, 0.3, 0.45, 0.25);
  return g;
}
export function petCage(color = 0xff9f43) {
  const g = grp();
  P(g, RB(0.9, 0.1, 0.6, 0.03), color, 0, 0.75, 0);
  P(g, RB(0.9, 0.75, 0.6, 0.03), 0xf3e6d0, 0, 0.375, 0);
  for (let i = 0; i < 9; i++) P(g, CY(0.008, 0.008, 0.6, 4), STEEL, -0.4 + i * 0.1, 1.1, 0.29);
  for (let i = 0; i < 9; i++) P(g, CY(0.008, 0.008, 0.6, 4), STEEL, -0.4 + i * 0.1, 1.1, -0.29);
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) P(g, CY(0.008, 0.008, 0.6, 4), STEEL, s * 0.44, 1.1, -0.25 + i * 0.1);
  P(g, RB(0.92, 0.06, 0.62, 0.03), color, 0, 1.42, 0);
  P(g, CY(0.16, 0.16, 0.04, 16), 0xffd34e, 0.2, 0.82, 0.1);
  return g;
}
export function groomingTub() {
  const g = grp();
  P(g, RB(1.3, 0.85, 0.7, 0.04), STEEL, 0, 0.43, 0);
  P(g, RB(1.2, 0.3, 0.6, 0.06), 0xe8ecf2, 0, 0.92, 0);
  P(g, CY(0.015, 0.015, 0.6, 8), STEEL, -0.45, 1.3, -0.25);
  P(g, CY(0.05, 0.04, 0.1, 10), STEEL, -0.45, 1.6, -0.1, 0, Math.PI / 2);
  for (let i = 0; i < 3; i++) P(g, CY(0.035, 0.035, 0.15, 10), [0xff9ec7, 0x9ad0ff, 0x8be08b][i], 0.3 + i * 0.1, 1.15, -0.22);
  return g;
}
export function examBed(sheet = 0x9fd9ff) {
  const g = grp();
  P(g, RB(0.7, 0.12, 1.9, 0.04), 0xe8ecf2, 0, 0.62, 0);
  P(g, RB(0.66, 0.08, 1.4, 0.04), sheet, 0, 0.71, 0.2);
  P(g, RB(0.5, 0.1, 0.32, 0.05), WHITE, 0, 0.75, -0.72);
  for (const sx of [-0.3, 0.3]) for (const sz of [-0.8, 0.8]) P(g, CY(0.02, 0.02, 0.58, 8), STEEL, sx, 0.29, sz);
  return g;
}
export function ivStand() {
  const g = grp();
  P(g, CY(0.2, 0.2, 0.03, 5), STEEL, 0, 0.05, 0);
  P(g, CY(0.015, 0.015, 1.8, 8), STEEL, 0, 0.95, 0);
  P(g, RB(0.12, 0.2, 0.04, 0.02), toon(0xdff3ff, { transparent: true, opacity: 0.75 }), 0.08, 1.7, 0);
  return g;
}
export function curtainScreen(w = 1.8, color = 0x9fd9ff) {
  const g = grp();
  for (const s of [-1, 1]) P(g, CY(0.015, 0.015, 1.9, 6), STEEL, s * w / 2, 0.95, 0);
  P(g, CY(0.012, 0.012, w, 6), STEEL, 0, 1.9, 0, 0, 0, Math.PI / 2);
  for (let i = 0; i < Math.round(w / 0.2); i++) P(g, CY(0.055, 0.055, 1.55, 8), color, -w / 2 + 0.1 + i * 0.2, 1.05, (i % 2) * 0.04);
  return g;
}
export function vaultDoor() {
  const g = grp();
  P(g, CY(1.25, 1.25, 0.3, 40), 0x9aa3b0, 0, 1.4, 0, 0, Math.PI / 2);
  P(g, CY(1.05, 1.05, 0.12, 40), 0xc5cad4, 0, 1.4, 0.18, 0, Math.PI / 2);
  P(g, TO(0.35, 0.04), 0xd4af37, 0, 1.4, 0.28);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; P(g, CY(0.025, 0.025, 0.5, 8), 0xd4af37, Math.cos(a) * 0.2, 1.4 + Math.sin(a) * 0.2, 0.3, 0, 0, a + Math.PI / 2); }
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; P(g, CY(0.05, 0.05, 0.06, 10), 0x6b7280, Math.cos(a) * 0.9, 1.4 + Math.sin(a) * 0.9, 0.25, 0, Math.PI / 2); }
  return g;
}
export function queuePosts(n = 4, spacing = 1.1, rope = 0xd62828) {
  const g = grp();
  for (let i = 0; i < n; i++) { P(g, CY(0.15, 0.17, 0.04, 14), 0xd4af37, i * spacing, 0.02, 0); P(g, CY(0.03, 0.03, 0.95, 8), 0xd4af37, i * spacing, 0.5, 0); P(g, SP(0.05, 10), 0xd4af37, i * spacing, 0.98, 0); }
  for (let i = 0; i < n - 1; i++) { const r = P(g, TO(spacing / 2, 0.02, Math.PI), rope, i * spacing + spacing / 2, 0.92, 0, 0, 0, Math.PI); r.scale.set(1, 0.25, 1); }
  return g;
}
export function popcornMachine() {
  const g = grp();
  P(g, RB(0.7, 0.8, 0.55, 0.03), 0xd62828, 0, 0.4, 0);
  P(g, BX(0.66, 0.65, 0.5), toon(0xfff6d5, { transparent: true, opacity: 0.45 }), 0, 1.13, 0);
  for (let i = 0; i < 40; i++) P(g, SP(0.03, 6), 0xfff3c4, (rnd() - 0.5) * 0.55, 0.85 + rnd() * 0.2, (rnd() - 0.5) * 0.4);
  P(g, RB(0.72, 0.15, 0.57, 0.03), 0xd62828, 0, 1.53, 0);
  P(g, CY(0.1, 0.16, 0.18, 14), 0xffd34e, 0, 1.7, 0);
  return g;
}
export function arcadeCab(color = 0xff4d6d, kind = 'game') {
  const g = grp();
  P(g, RB(0.75, 1.75, 0.75, 0.05), color, 0, 0.88, 0);
  P(g, BX(0.6, 0.45, 0.03), 0x111118, 0, 1.38, 0.36, 0, -0.15);
  P(g, PL(0.55, 0.4), basic(0xffffff, { map: screenTex(kind === 'claw' ? 'tv' : 'code') }), 0, 1.38, 0.385, 0, -0.15);
  P(g, RB(0.7, 0.1, 0.3, 0.03), 0x2b2b30, 0, 1.0, 0.45, 0, 0.3);
  P(g, CY(0.015, 0.015, 0.08, 8), DARK, -0.15, 1.08, 0.47); P(g, SP(0.035, 8), 0xff4d6d, -0.15, 1.13, 0.47);
  for (let i = 0; i < 3; i++) P(g, CY(0.03, 0.03, 0.02, 10), [0xffd34e, 0x6ec6ff, 0x8be08b][i], 0.05 + i * 0.09, 1.06, 0.48);
  P(g, RB(0.8, 0.25, 0.8, 0.05), basic(0xfff27a), 0, 1.86, 0.02);
  return g;
}
export function clawMachine() {
  const g = grp();
  P(g, RB(0.9, 0.9, 0.9, 0.04), 0xff7aa2, 0, 0.45, 0);
  P(g, BX(0.86, 0.9, 0.86), GLASS(), 0, 1.35, 0);
  for (let i = 0; i < 12; i++) P(g, SP(0.09, 10), pick(BRIGHT), (rnd() - 0.5) * 0.6, 0.98 + rnd() * 0.12, (rnd() - 0.5) * 0.6);
  P(g, RB(0.92, 0.2, 0.92, 0.04), 0xff7aa2, 0, 1.9, 0);
  P(g, CY(0.01, 0.01, 0.4, 6), STEEL, 0, 1.6, 0);
  for (let i = 0; i < 3; i++) P(g, BX(0.015, 0.12, 0.015), STEEL, Math.cos(i * 2.1) * 0.05, 1.36, Math.sin(i * 2.1) * 0.05);
  return g;
}
export function ballRack(n = 10) {
  const g = grp();
  P(g, RB(1.6, 0.06, 0.4, 0.02), STEEL, 0, 0.75, 0); P(g, RB(1.6, 0.06, 0.4, 0.02), STEEL, 0, 0.35, 0);
  for (const s of [-1, 1]) P(g, BX(0.04, 0.8, 0.4), STEEL, s * 0.78, 0.4, 0);
  for (let i = 0; i < n; i++) P(g, SP(0.11, 14), BRIGHT[i % BRIGHT.length], -0.65 + (i % 5) * 0.32, i < 5 ? 0.9 : 0.5, 0);
  return g;
}
export function luggageCart() {
  const g = grp();
  P(g, RB(1.0, 0.06, 0.6, 0.02), 0xd4af37, 0, 0.2, 0);
  for (const s of [-1, 1]) { P(g, CY(0.02, 0.02, 1.7, 8), 0xd4af37, s * 0.48, 1.05, 0); P(g, CY(0.06, 0.06, 0.04, 10), DARK, s * 0.4, 0.06, 0.25, 0, 0, Math.PI / 2); P(g, CY(0.06, 0.06, 0.04, 10), DARK, s * 0.4, 0.06, -0.25, 0, 0, Math.PI / 2); }
  P(g, TO(0.48, 0.02, Math.PI), 0xd4af37, 0, 1.9, 0);
  P(g, RB(0.7, 0.45, 0.3, 0.05), 0xff7aa2, -0.05, 0.46, 0); P(g, RB(0.5, 0.35, 0.25, 0.05), 0x6ec6ff, 0.1, 0.86, 0); P(g, RB(0.3, 0.25, 0.2, 0.05), 0xffd34e, -0.1, 1.15, 0);
  return g;
}
export function trophyCase(w = 1.6) {
  const g = grp();
  P(g, RB(w, 1.9, 0.45, 0.03), LWOOD, 0, 0.95, 0);
  P(g, BX(w - 0.1, 1.5, 0.02), GLASS(), 0, 1.1, 0.23);
  for (let r = 0; r < 3; r++) { P(g, BX(w - 0.1, 0.02, 0.4), 0xffffff, 0, 0.45 + r * 0.5, 0); for (let i = 0; i < 3; i++) { const x = -w / 2 + 0.35 + i * ((w - 0.7) / 2); P(g, CY(0.05, 0.04, 0.05, 10), 0xd4af37, x, 0.49 + r * 0.5, 0); P(g, CY(0.09, 0.03, 0.16, 12), 0xffd34e, x, 0.6 + r * 0.5, 0); } }
  return g;
}
export function globe() {
  const g = grp();
  P(g, CY(0.1, 0.12, 0.03, 14), LWOOD, 0, 0.015, 0);
  P(g, CY(0.012, 0.012, 0.25, 6), LWOOD, 0, 0.14, 0);
  P(g, SP(0.15, 16), 0x6ec6ff, 0, 0.36, 0);
  for (let i = 0; i < 3; i++) P(g, SP(0.06, 8), 0x8be08b, Math.cos(i * 2) * 0.11, 0.38 + (i - 1) * 0.06, Math.sin(i * 2) * 0.11);
  return g;
}
export function dinerBooth(len = 1.6, color = 0xff4d6d, top = 0xffffff) {
  const g = grp();
  for (const s of [-1, 1]) {
    P(g, RB(len, 0.45, 0.55, 0.04), color, 0, 0.23, s * 0.9);
    P(g, RB(len, 0.7, 0.16, 0.06), grained(color, 'pleat'), 0, 0.75, s * 1.12); P(g, RB(len + 0.06, 0.05, 0.2, 0.02), 0x5c3d22, 0, 1.12, s * 1.12);
    P(g, RB(len - 0.05, 0.1, 0.5, 0.04), new THREE.Color(color).multiplyScalar(1.1).getHex(), 0, 0.5, s * 0.88);
  }
  P(g, RB(len - 0.1, 0.05, 0.8, 0.03), top, 0, 0.75, 0);
  P(g, CY(0.06, 0.06, 0.72, 10), DARK, 0, 0.37, 0);
  return seat(g, [-1, 1].flatMap((s) => [-len / 4, len / 4].map((x) => [x, s * 0.86, 0.55, s > 0 ? Math.PI : 0])));
}
export function counterBar(len = 4, color = 0xff7aa2, top = 0xffffff) {
  const g = grp();
  P(g, RB(len, 1.0, 0.65, 0.03), color, 0, 0.5, 0);
  P(g, RB(len + 0.1, 0.06, 0.8, 0.02), top, 0, 1.03, 0.04);
  P(g, BX(len - 0.1, 0.1, 0.6), DARK, 0, 0.05, 0.02);
  for (let i = 0; i < Math.floor(len / 0.5); i++) P(g, BX(0.02, 0.8, 0.01), new THREE.Color(color).multiplyScalar(0.88).getHex(), -len / 2 + 0.25 + i * 0.5, 0.5, 0.33);
  return g;
}
export function menuBoard(title, lines, w = 2.6, h = 1.3, bg = '#2b2b33') {
  const g = grp();
  P(g, RB(w + 0.1, h + 0.1, 0.05, 0.03), 0xb07a46, 0, 0, 0);
  const t = canvasTex('menu' + title + lines.join(), 512, Math.round(512 * h / w), (x, W, H) => {
    x.fillStyle = bg; x.fillRect(0, 0, W, H);
    x.fillStyle = '#ffd34e'; x.font = 'bold 40px Rubik, Arial'; x.textAlign = 'center'; x.fillText(title, W / 2, 46);
    x.font = 'bold 26px Rubik, Arial'; x.fillStyle = '#ffffff';
    lines.slice(0, 8).forEach((l, i) => { const col = i % 2, row = Math.floor(i / 2); x.textAlign = 'center'; x.fillText(l, W * (col ? 0.74 : 0.26), 96 + row * 38); });
  });
  const s = P(g, PL(w, h), texMat(t), 0, 0, 0.03); s.castShadow = false;
  return g;
}
export function balloonBunch(colors = [0xff7aa2, 0xffd34e, 0x6ec6ff]) {
  const g = grp();
  colors.forEach((c, i) => { const a = i * 2.1; P(g, CY(0.004, 0.004, 1.2, 4), 0xffffff, Math.cos(a) * 0.08, 0.6, Math.sin(a) * 0.08); const b = P(g, SP(0.2, 14), toon(c), Math.cos(a) * 0.18, 1.3 + (i % 2) * 0.12, Math.sin(a) * 0.18); b.scale.set(1, 1.2, 1); });
  P(g, RB(0.12, 0.1, 0.12, 0.02), 0xffffff, 0, 0.05, 0);
  return g;
}
export function bunting(len = 6, colors = [0xff7aa2, 0xffd34e, 0x6ec6ff, 0x8be08b, 0xb69cff]) {
  const g = grp();
  P(g, CY(0.006, 0.006, len, 4), 0xffffff, 0, 0, 0, 0, 0, Math.PI / 2);
  const n = Math.floor(len / 0.4);
  const tri = geo('bunt', () => { const s = new THREE.Shape(); s.moveTo(-0.14, 0); s.lineTo(0.14, 0); s.lineTo(0, -0.26); s.closePath(); return new THREE.ShapeGeometry(s); });
  for (let i = 0; i < n; i++) { const x = -len / 2 + 0.2 + i * 0.4, sag = -Math.sin(((i + 0.5) / n) * Math.PI) * 0.25; const m = P(g, tri, toon(colors[i % colors.length], { side: THREE.DoubleSide }), x, sag, 0); m.castShadow = false; }
  return g;
}
export function partitionGlass(len, h = 2.6) {
  const g = grp();
  P(g, BX(len, 0.1, 0.1), 0xffffff, 0, 0.05, 0);
  P(g, BX(len, 0.08, 0.1), 0xffffff, 0, h, 0);
  P(g, BX(len, h - 0.1, 0.03), GLASS(), 0, h / 2, 0);
  for (let x = -len / 2; x <= len / 2 + 0.01; x += Math.max(1, len / Math.ceil(len / 1.5))) P(g, BX(0.06, h, 0.1), 0xffffff, x, h / 2, 0);
  return g;
}
export function sign3d(text, w = 2.4, h = 0.55, bg = '#ffffff', fg = '#3b2d6b', icon = null) {
  const t = canvasTex(`sign${text}|${bg}|${fg}|${icon}`, 512, Math.round(512 * h / w), (x, W, H) => {
    x.fillStyle = bg; x.beginPath(); x.roundRect(0, 0, W, H, H * 0.3); x.fill();
    x.fillStyle = fg; x.font = `bold ${Math.round(H * 0.5)}px Rubik, Arial`; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.direction = /[\u0590-\u05FF]/.test(text) ? 'rtl' : 'ltr';
    if (icon) drawIcon(x, icon, H * 0.55, H / 2, H * 0.6, fg, 2.4);
    x.fillText(text, W / 2 + (icon ? H * 0.25 : 0), H / 2 + 2, W - (icon ? H * 1.3 : 20));
  });
  const g = grp(); const m = P(g, PL(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true }), 0, 0, 0); m.castShadow = false;
  return g;
}
