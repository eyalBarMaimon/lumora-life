// Painted surfaces of the airport hall: polished stone tiles for the floor and big travel posters for the side walls.
import * as THREE from 'three';
import { canvasTex } from './furniture.js';
import { pbr } from './mats.js';
import { getLang } from '../core/i18n.js';
const TAU = Math.PI * 2, mats = new Map();
const stone = () => {
  const t = canvasTex('air-stone', 512, 512, (x, w, h) => {
    let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const v = 243 + Math.floor(r() * 12); x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect((i * w) / 2, (j * h) / 2, w / 2, h / 2); }
    for (let i = 0; i < 900; i++) { x.fillStyle = ['rgba(120,100,170,.20)', 'rgba(255,255,255,.9)', 'rgba(230,170,190,.28)', 'rgba(110,150,190,.20)'][i % 4]; x.beginPath(); x.ellipse(r() * w, r() * h, 1 + r() * 3.4, 1 + r() * 2.2, r() * 3, 0, TAU); x.fill(); }
    x.strokeStyle = 'rgba(120,104,160,.35)'; x.lineWidth = 3; for (const k of [0, 0.5, 1]) { x.beginPath(); x.moveTo(k * w, 0); x.lineTo(k * w, h); x.moveTo(0, k * h); x.lineTo(w, k * h); x.stroke(); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
};
export const stoneMat = (colour) => { if (!mats.has(colour)) mats.set(colour, pbr({ color: colour, map: stone() })); return mats.get(colour); };
// a floor piece whose tiles keep the same size everywhere
export function stoneFloor(w, d) { const g = new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, (u.getX(i) * w) / 4, (u.getY(i) * d) / 4); return g; }

const grad = (x, y0, y1, a) => { const g = x.createLinearGradient(0, y0, 0, y1); a.forEach((c, i) => g.addColorStop(i / (a.length - 1), c)); return g; };
const sun = (x, cx, cy, r, c) => { for (let i = 4; i >= 0; i--) { x.globalAlpha = i ? 0.1 : 1; x.fillStyle = c; x.beginPath(); x.arc(cx, cy, r * (1 + i * 0.35), 0, TAU); x.fill(); } x.globalAlpha = 1; };
const hill = (x, w, h, y, a, f, c, p = 0) => { x.fillStyle = c; x.beginPath(); x.moveTo(0, h); for (let i = 0; i <= 60; i++) x.lineTo((i / 60) * w, y + Math.sin(i * f + p) * a + Math.sin(i * f * 2.3 + p) * a * 0.35); x.lineTo(w, h); x.fill(); };
const ART = {
  sakura(x, w, h) { x.fillStyle = grad(x, 0, h, ['#3a1c66', '#ff6fa8', '#ffd9e6']); x.fillRect(0, 0, w, h); sun(x, w * 0.5, h * 0.42, 120, '#ff4d6d'); x.fillStyle = '#5a6fb5'; x.beginPath(); x.moveTo(w * 0.1, h); x.quadraticCurveTo(w * 0.38, h * 0.5, w * 0.45, h * 0.24); x.lineTo(w * 0.55, h * 0.24); x.quadraticCurveTo(w * 0.62, h * 0.5, w * 0.9, h); x.fill(); x.fillStyle = '#ffffff'; x.beginPath(); x.moveTo(w * 0.45, h * 0.24); x.lineTo(w * 0.55, h * 0.24); x.lineTo(w * 0.585, h * 0.4); x.lineTo(w * 0.545, h * 0.36); x.lineTo(w * 0.51, h * 0.42); x.lineTo(w * 0.47, h * 0.36); x.lineTo(w * 0.415, h * 0.4); x.fill();
    x.fillStyle = '#e5323f'; for (const s of [0, 1]) x.fillRect(w * (0.72 + s * 0.15), h * 0.4, 20, h * 0.6); x.fillRect(w * 0.67, h * 0.46, w * 0.25, 16); x.beginPath(); x.moveTo(w * 0.64, h * 0.33); x.quadraticCurveTo(w * 0.8, h * 0.4, w * 0.95, h * 0.33); x.lineTo(w * 0.935, h * 0.4); x.quadraticCurveTo(w * 0.8, h * 0.45, w * 0.655, h * 0.4); x.fill();
    for (let i = 0; i < 60; i++) { x.save(); x.globalAlpha = 0.9; x.translate((i * 173) % w, (i * 97 + (i % 7) * 31) % h); x.rotate(i); x.fillStyle = i % 3 ? '#ffc2dc' : '#ffffff'; x.beginPath(); x.ellipse(0, 0, 9 + (i % 4) * 2, 5, 0, 0, TAU); x.fill(); x.restore(); } x.globalAlpha = 1; },
  paradise(x, w, h) { x.fillStyle = grad(x, 0, h, ['#3bb7ff', '#a9ecff', '#ffe9b8']); x.fillRect(0, 0, w, h); sun(x, w * 0.76, h * 0.3, 58, '#fff3b0'); x.fillStyle = grad(x, h * 0.55, h, ['#16b8c9', '#0b7fb5']); x.fillRect(0, h * 0.55, w, h); hill(x, w, h, h * 0.8, 14, 0.07, '#ffe2a0');
    for (const [px, s] of [[w * 0.2, 1], [w * 0.31, 0.72]]) { x.strokeStyle = '#8a5a35'; x.lineWidth = 17 * s; x.beginPath(); x.moveTo(px, h * 0.84); x.quadraticCurveTo(px + 14, h * 0.6, px + 44 * s, h * 0.84 - 250 * s); x.stroke(); x.fillStyle = '#1f9d5c'; for (let i = 0; i < 8; i++) { x.save(); x.translate(px + 44 * s, h * 0.84 - 250 * s); x.rotate(-0.5 + i * 0.6); x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(60 * s, -44 * s, 128 * s, 16 * s); x.quadraticCurveTo(58 * s, -10 * s, 0, 0); x.fill(); x.restore(); } } },
  metropolis(x, w, h) { x.fillStyle = grad(x, 0, h, ['#1c1250', '#6b35b8', '#ff9fb0']); x.fillRect(0, 0, w, h); sun(x, w * 0.24, h * 0.3, 44, '#fff6d8'); let s = 3; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (const [c, hh, bw] of [['#4b2a94', 0.5, 62], ['#26124f', 0.36, 84]]) for (let px = -10; px < w; px += bw) { const t = h * (1 - hh - r() * 0.24); x.fillStyle = c; x.fillRect(px, t, bw - 7, h); x.fillStyle = '#ffd97a'; for (let a = px + 9; a < px + bw - 20; a += 17) for (let b = t + 14; b < h - 20; b += 21) if (r() > 0.48) x.fillRect(a, b, 8, 11); } },
  volcania(x, w, h) { x.fillStyle = grad(x, 0, h, ['#35103f', '#c23a4a', '#ffb35c']); x.fillRect(0, 0, w, h); x.fillStyle = '#4a2438'; x.beginPath(); x.moveTo(w * 0.12, h); x.lineTo(w * 0.42, h * 0.32); x.lineTo(w * 0.58, h * 0.32); x.lineTo(w * 0.92, h); x.fill(); x.strokeStyle = '#ffca4d'; x.lineCap = 'round'; for (const [a, b, c] of [[0.5, 0.52, 20], [0.46, 0.38, 12], [0.55, 0.66, 12]]) { x.lineWidth = c; x.beginPath(); x.moveTo(w * a, h * 0.33); x.quadraticCurveTo(w * (a + 0.05), h * 0.6, w * b, h); x.stroke(); }
    for (let i = 0; i < 7; i++) { x.globalAlpha = 0.5; x.fillStyle = '#ffe2d0'; x.beginPath(); x.arc(w * (0.5 + Math.sin(i * 1.7) * 0.07 + i * 0.022), h * (0.27 - i * 0.036), 25 + i * 7, 0, TAU); x.fill(); } x.globalAlpha = 1; },
  orienta(x, w, h) { x.fillStyle = grad(x, 0, h, ['#ff9ec4', '#ffd9c7', '#fff3dc']); x.fillRect(0, 0, w, h); sun(x, w * 0.66, h * 0.36, 78, '#ff5d5d'); hill(x, w, h, h * 0.66, 34, 0.12, '#b9a2dc'); hill(x, w, h, h * 0.78, 24, 0.09, '#6fb98a', 2);
    for (let i = 0; i < 4; i++) { const y = h * 0.86 - i * 68, W = 118 - i * 19; x.fillStyle = '#fff4e2'; x.fillRect(w * 0.3 - W * 0.55, y - 40, W * 1.1, 42); x.fillStyle = '#c8364f'; x.beginPath(); x.moveTo(w * 0.3 - W - 14, y - 38); x.quadraticCurveTo(w * 0.3 - W * 0.6, y - 46, w * 0.3 - W * 0.5, y - 72); x.lineTo(w * 0.3 + W * 0.5, y - 72); x.quadraticCurveTo(w * 0.3 + W * 0.6, y - 46, w * 0.3 + W + 14, y - 38); x.fill(); } },
};
// a poster for one of the worlds, 10 x 5 metres
export function travelPoster(d) {
  const he = getLang() === 'he', k = `poster-${d.id}-${he}`; if (mats.has(k)) return mats.get(k);
  const m = new THREE.MeshBasicMaterial({ map: canvasTex(k, 1024, 512, (x, w, h) => {
    (ART[d.id] || ART.metropolis)(x, w, h); x.fillStyle = grad(x, h * 0.58, h, ['rgba(20,8,50,0)', 'rgba(20,8,50,.72)']); x.fillRect(0, h * 0.58, w, h * 0.42);
    x.direction = he ? 'rtl' : 'ltr'; x.textAlign = he ? 'right' : 'left'; x.fillStyle = '#ffffff'; x.font = '800 84px Rubik, Heebo, Arial, sans-serif'; x.fillText(he ? d.name.he : d.name.en, he ? w - 44 : 44, h - 72, w - 90); x.font = '600 34px Rubik, Heebo, Arial, sans-serif'; x.fillText(he ? 'טסים עם לומורה אייר' : 'Fly there with Lumora Air', he ? w - 46 : 46, h - 26);
  }) }); mats.set(k, m); return m;
}
