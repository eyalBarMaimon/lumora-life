// The finishes of every walk-in room: real floors (oak herringbone, marble, terrazzo, tiles, carpets), walls with panels, bricks,
// tiles and wallpaper, designed ceilings, a lit name on the back wall and soft shadows under everything that stands on the floor.
import * as THREE from 'three';
import { Q } from './mats.js';
import { drawIcon } from '../ui/icons.js';

const TAU = Math.PI * 2, H = 4.2;
const css = (c, f = 1) => { const q = new THREE.Color(c); if (f <= 1) q.multiplyScalar(f); else q.lerp(new THREE.Color(0xffffff), Math.min(1, f - 1)); return '#' + q.getHexString(); };
const rng = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
const rep = (t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const big = () => (Q.level === 'high' ? 1024 : Q.level === 'medium' ? 768 : 512);

// ---------- floors: a square picture that covers `size` metres ----------
const grain = (x, r, X, Y, w, h, dark, along = w >= h) => {   // one wooden board
  x.save(); x.beginPath(); x.rect(X, Y, w, h); x.clip(); x.strokeStyle = dark; const n = Math.round((along ? h : w) / 5);
  for (let i = 0; i < n; i++) { x.globalAlpha = 0.06 + r() * 0.16; x.lineWidth = 0.8 + r() * 1.6; const o = (i + r()) * 5, b = (r() - 0.5) * 7; x.beginPath(); if (along) { x.moveTo(X, Y + o); x.bezierCurveTo(X + w * 0.3, Y + o + b, X + w * 0.6, Y + o - b, X + w, Y + o); } else { x.moveTo(X + o, Y); x.bezierCurveTo(X + o + b, Y + h * 0.3, X + o - b, Y + h * 0.6, X + o, Y + h); } x.stroke(); }
  if (r() > 0.72) { const kx = X + w * (0.2 + r() * 0.6), ky = Y + h * (0.3 + r() * 0.4); x.globalAlpha = 0.22; x.lineWidth = 1.4; for (let i = 1; i < 4; i++) { x.beginPath(); x.ellipse(kx, ky, i * (along ? 5 : 2.4), i * (along ? 2.4 : 5), 0, 0, TAU); x.stroke(); } }
  x.globalAlpha = 0.5; x.lineWidth = 1.6; x.strokeStyle = 'rgba(30,14,6,.75)'; x.strokeRect(X, Y, w, h); x.globalAlpha = 0.28; x.strokeStyle = '#fff'; x.lineWidth = 1; x.beginPath(); x.moveTo(X + 2, Y + 2); x.lineTo(X + w - 2, Y + 2); x.stroke(); x.restore();
};
const tone = (r, c, spread = 0.14) => css(c, 1 - spread + r() * spread);
const veins = (x, r, X, Y, w, h, c, n = 5) => { x.save(); x.beginPath(); x.rect(X, Y, w, h); x.clip(); x.strokeStyle = c; for (let i = 0; i < n; i++) { let a = X + r() * w, b = Y - 8, d = 0.5 + r(); x.globalAlpha = 0.1 + r() * 0.26; x.lineWidth = 0.7 + r() * 2.6; x.beginPath(); x.moveTo(a, b); while (b < Y + h) { a += (r() - 0.42) * 34 * d; b += 9 + r() * 20; x.lineTo(a, b); if (r() > 0.86) { x.moveTo(a, b); } } x.stroke(); } x.globalAlpha = 0.09; x.fillStyle = c; for (let i = 0; i < 4; i++) { x.beginPath(); x.ellipse(X + r() * w, Y + r() * h, w * 0.22, h * 0.07, r() * 3, 0, TAU); x.fill(); } x.restore(); };
const bevel = (x, X, Y, w, h, a = 0.35) => { x.strokeStyle = `rgba(255,255,255,${a})`; x.lineWidth = 2; x.beginPath(); x.moveTo(X + 2, Y + h - 2); x.lineTo(X + 2, Y + 2); x.lineTo(X + w - 2, Y + 2); x.stroke(); x.strokeStyle = `rgba(20,10,30,${a * 0.7})`; x.beginPath(); x.moveTo(X + w - 1, Y + 1); x.lineTo(X + w - 1, Y + h - 1); x.lineTo(X + 1, Y + h - 1); x.stroke(); };
const FLOORS = {
  planks: { size: 3, rough: 0.42, draw(x, S, r, c) { const n = 14, h = S / n; for (let i = 0; i < n; i++) { let X = -r() * S * 0.5; while (X < S) { const w = S * (0.32 + r() * 0.3); x.fillStyle = tone(r, c, 0.2); x.fillRect(X, i * h, w, h); grain(x, r, X, i * h, w, h, css(c, 0.42)); X += w; } } } },
  herring: { size: 1.92, rough: 0.34, turn: true, draw(x, S, r, c) { const N = 16, u = S / N, n = 4; for (let a = -n; a < N; a++) for (let b = -2 * n; b < N; b++) { const d = (((a - b) % (2 * n)) + 2 * n) % (2 * n); if (d === 0) { x.fillStyle = tone(r, c, 0.22); x.fillRect(a * u, b * u, n * u, u); grain(x, r, a * u, b * u, n * u, u, css(c, 0.4)); } else if (d === 2 * n - 1) { x.fillStyle = tone(r, c, 0.22); x.fillRect(a * u, b * u, u, n * u); grain(x, r, a * u, b * u, u, n * u, css(c, 0.4), false); } } } },
  marble: { size: 3.6, rough: 0.16, draw(x, S, r, c, c2) { const n = 3, w = S / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { x.fillStyle = tone(r, c, 0.05); x.fillRect(i * w, j * w, w, w); veins(x, r, i * w, j * w, w, w, css(c2 ?? c, c2 ? 1 : 0.5), 6); bevel(x, i * w, j * w, w, w, 0.3); } x.fillStyle = '#c9a552'; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { x.save(); x.translate(i * w, j * w); for (const [a, b] of [[0, 0], [S, 0], [0, S], [S, S]]) if ((i || !a) && 1) { x.save(); x.translate(i ? 0 : a, j ? 0 : b); x.rotate(Math.PI / 4); x.fillRect(-11, -11, 22, 22); x.restore(); } x.restore(); } } },
  checks: { size: 2.4, rough: 0.2, draw(x, S, r, c, c2 = 0xf6efe4) { const n = 4, w = S / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const q = (i + j) % 2 ? c : c2; x.fillStyle = tone(r, q, 0.06); x.fillRect(i * w, j * w, w, w); veins(x, r, i * w, j * w, w, w, css(q, 0.55), 4); bevel(x, i * w, j * w, w, w, 0.32); } } },
  terrazzo: { size: 3, rough: 0.24, draw(x, S, r, c, c2) { x.fillStyle = css(c); x.fillRect(0, 0, S, S); const P = [css(c, 0.62), css(c, 1.7), css(c2 ?? 0xd98a6a), css(c2 ?? 0xd98a6a, 0.6), css(0x6d7f8f), css(0xc9a552)]; for (let i = 0; i < 1500; i++) { const X = r() * S, Y = r() * S, q = 2 + r() * r() * 12, a = r() * 6; x.fillStyle = P[i % P.length]; x.globalAlpha = 0.75; for (const [ox, oy] of [[0, 0], [X > S - 14 ? -S : 0, Y > S - 14 ? -S : 0]]) { x.beginPath(); for (let k = 0; k < 5; k++) { const t = a + (k / 5) * TAU, l = q * (0.6 + ((i * 7 + k * 3) % 5) / 9); x[k ? 'lineTo' : 'moveTo'](X + ox + Math.cos(t) * l, Y + oy + Math.sin(t) * l * 0.8); } x.fill(); } } x.globalAlpha = 1; x.strokeStyle = '#c4a45c'; x.lineWidth = 4; x.strokeRect(0, 0, S, S); } },
  tiles: { size: 2.4, rough: 0.26, draw(x, S, r, c) { const n = 4, w = S / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const g = x.createLinearGradient(i * w, j * w, (i + 1) * w, (j + 1) * w); const t = 0.94 + r() * 0.06; g.addColorStop(0, css(c, t)); g.addColorStop(1, css(c, t * 0.95)); x.fillStyle = g; x.fillRect(i * w, j * w, w, w); veins(x, r, i * w, j * w, w, w, css(c, 0.6), 1); bevel(x, i * w, j * w, w, w, 0.5); } x.strokeStyle = css(c, 0.72); x.lineWidth = 4; for (let i = 0; i <= n; i++) { x.beginPath(); x.moveTo(i * w, 0); x.lineTo(i * w, S); x.moveTo(0, i * w); x.lineTo(S, i * w); x.stroke(); } } },
  terracotta: { size: 1.8, rough: 0.5, draw(x, S, r, c) { x.fillStyle = css(c, 0.55); x.fillRect(0, 0, S, S); const n = 6, w = S / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { x.fillStyle = tone(r, c, 0.26); x.beginPath(); x.roundRect(i * w + 4, j * w + 4, w - 8, w - 8, 9); x.fill(); x.globalAlpha = 0.14; for (let k = 0; k < 12; k++) { x.fillStyle = k % 2 ? '#3a1508' : '#ffe2c4'; x.beginPath(); x.arc(i * w + 10 + r() * (w - 20), j * w + 10 + r() * (w - 20), 1 + r() * 5, 0, TAU); x.fill(); } x.globalAlpha = 1; bevel(x, i * w + 4, j * w + 4, w - 8, w - 8, 0.18); } } },
  concrete: { size: 5, rough: 0.3, draw(x, S, r, c) { x.fillStyle = css(c); x.fillRect(0, 0, S, S); for (let i = 0; i < 260; i++) { const X = r() * S, Y = r() * S, q = 30 + r() * 130; for (const ox of [0, -S, S]) for (const oy of [0, -S, S]) { if (X + ox + q < 0 || X + ox - q > S || Y + oy + q < 0 || Y + oy - q > S) continue; const g = x.createRadialGradient(X + ox, Y + oy, 0, X + ox, Y + oy, q); g.addColorStop(0, i % 2 ? 'rgba(255,255,255,.03)' : 'rgba(20,20,40,.028)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(X + ox - q, Y + oy - q, q * 2, q * 2); } } x.strokeStyle = css(c, 0.72); x.lineWidth = 3; x.strokeRect(0, 0, S, S); for (let i = 0; i < 1200; i++) { x.fillStyle = i % 2 ? 'rgba(255,255,255,.2)' : 'rgba(0,0,0,.12)'; x.fillRect(r() * S, r() * S, 1.5, 1.5); } } },
  carpet: { size: 1.6, rough: 1, draw(x, S, r, c) { x.fillStyle = css(c); x.fillRect(0, 0, S, S); for (let j = 0; j < S; j += 6) for (let i = 0; i < S; i += 6) { x.fillStyle = css(c, 0.82 + r() * 0.3); x.beginPath(); x.ellipse(i + 3, j + 3, 3, 2.3, ((i + j) / 6) % 2 ? 0.7 : -0.7, 0, TAU); x.fill(); } } },
  deco: { size: 2, rough: 1, draw(x, S, r, c, c2 = 0xd4a24a) { FLOORS.carpet.draw(x, S, r, c); const n = 4, w = S / n; x.lineCap = 'round'; for (let j = -1; j <= n * 2; j++) for (let i = -1; i <= n; i++) { const X = (i + (j % 2 ? 0.5 : 0)) * w + w / 2, Y = j * w * 0.5; for (let k = 0; k < 4; k++) { x.strokeStyle = k % 2 ? css(c, 1.25) : css(c2, 0.95); x.globalAlpha = 0.85; x.lineWidth = k ? 3 : 6; x.beginPath(); x.arc(X, Y + w * 0.5, w * (0.5 - k * 0.11), Math.PI, TAU); x.stroke(); } } x.globalAlpha = 1; } },
};
// kinds that the older room plans ask for
const KIND = { tile: 'tiles', check: 'checks', wood: 'planks' };

// what a shiny floor mirrors: a bright ceiling with lamps over a calm room (one tiny painted cube for all rooms)
let cube = null;
function roomCube() {
  if (cube) return cube;
  const face = (k) => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 64); if (k === 2) { x.fillStyle = '#cfc4bc'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#ffffff'; for (const a of [8, 28, 48]) for (const b of [8, 28, 48]) x.fillRect(a, b, 9, 9); } else if (k === 3) { x.fillStyle = '#8d8078'; x.fillRect(0, 0, 64, 64); } else { g.addColorStop(0, '#f3e9e0'); g.addColorStop(0.5, '#c0aea4'); g.addColorStop(1, '#6d625e'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); x.fillStyle = '#fff6e6'; x.fillRect(6 + k * 4, 16, 14, 12); } return c; };
  cube = new THREE.CubeTexture([0, 1, 2, 3, 4, 5].map(face)); cube.colorSpace = THREE.SRGBColorSpace; cube.needsUpdate = true; cube.userData.shared = true; return cube;
}
// The pictures are big, so only those of the last two rooms stay in memory. The materials themselves stay (their programs are ready), and a
// picture that was let go is simply painted again when somebody comes back to the room.
const pics = new Map(); let room = 0;
function canvasTex(key, w, h, draw) {
  let q = pics.get(key);
  if (!q) { const c = document.createElement('canvas'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.userData.shared = true; q = { t, c, w, h, draw, gone: true }; t.userData.pic = q; pics.set(key, q); }
  return wake(q);
}
function wake(q) { q.used = room; if (q.gone) { q.gone = false; q.c.width = q.w; q.c.height = q.h; q.draw(q.c.getContext('2d'), q.w, q.h); q.t.needsUpdate = true; } return q.t; }
export function enterRoom() { room++; for (const q of pics.values()) if (!q.gone && q.used < room - 1) { q.gone = true; q.t.dispose(); q.c.width = q.c.height = 1; } }
const mats = new Map();
const keep = (k, make) => { k = Q.level[0] + k; if (!mats.has(k)) mats.set(k, make()); const m = mats.get(k); if (m.map?.userData.pic) wake(m.map.userData.pic); return m; };
export function floorMat(kind, color = 0xffffff, c2, lift = 0) {
  kind = KIND[kind] || kind; const F = FLOORS[kind] || FLOORS.tiles;
  return keep(`f${kind}|${color}|${c2}|${lift}`, () => {
    const map = rep(canvasTex(`fin-${kind}|${color}|${c2}|${big()}`, big(), big(), (x, S) => F.draw(x, S, rng(97 + (color % 9973)), color, c2)));
    const o = { map, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 - lift };
    const m = Q.level === 'low' ? new THREE.MeshLambertMaterial(o) : new THREE.MeshStandardMaterial({ ...o, roughness: Math.min(1, F.rough + 0.3), metalness: 0, envMap: roomCube(), envMapIntensity: F.rough > 0.9 ? 0.25 : 0.5, color: 0xe6e3e0 });
    m.userData.size = F.size; m.userData.turn = !!F.turn; return m;
  });
}
// a flat piece whose picture keeps its real size: boards and tiles are equally big in every room
export function floorGeo(x1, z1, x2, z2, m) {
  const g = new THREE.PlaneGeometry(x2 - x1, z2 - z1).rotateX(-Math.PI / 2).translate((x1 + x2) / 2, 0, (z1 + z2) / 2), p = g.attributes.position, u = g.attributes.uv, s = 1 / m.userData.size, q = m.userData.turn ? Math.SQRT1_2 : 0;
  for (let i = 0; i < u.count; i++) { const a = p.getX(i) * s, b = -p.getZ(i) * s; if (q) u.setXY(i, (a - b) * q, (a + b) * q); else u.setXY(i, a, b); } return g;
}

// ---------- walls: one picture shows 4.2 m of wall from the floor to the ceiling ----------
const UP = {   // the upper part
  plaster(x, S, r, c) { x.fillStyle = css(c); x.fillRect(0, 0, S, S); for (let i = 0; i < 700; i++) { x.globalAlpha = 0.018; x.fillStyle = i % 2 ? '#fff' : '#402030'; x.beginPath(); x.ellipse(r() * S, r() * S, 8 + r() * 26, 4 + r() * 10, r() * 3, 0, TAU); x.fill(); } x.globalAlpha = 1; },
  brick(x, S, r, c) { x.fillStyle = css(c, 1.55); x.fillRect(0, 0, S, S); const n = 48, h = S / n, w = S / 16; for (let j = 0; j < n; j++) for (let i = -1; i < 16; i++) { const X = i * w + (j % 2 ? w / 2 : 0), s = (((i + 16) % 16) * 31 + j * 17) % 23; x.fillStyle = css(c, 0.74 + s / 82); x.fillRect(X + 1.6, j * h + 1.6, w - 3.2, h - 3.2); x.fillStyle = 'rgba(255,255,255,.14)'; x.fillRect(X + 1.6, j * h + 1.6, w - 3.2, 2); x.fillStyle = 'rgba(0,0,0,.2)'; x.fillRect(X + 1.6, (j + 1) * h - 3.4, w - 3.2, 2); } },
  slats(x, S, r, c) { x.fillStyle = css(c, 0.32); x.fillRect(0, 0, S, S); const n = 42, w = S / n; for (let i = 0; i < n; i++) { const g = x.createLinearGradient(i * w, 0, i * w + w * 0.74, 0), t = 0.84 + ((i * 7) % 5) * 0.04; g.addColorStop(0, css(c, t * 1.0)); g.addColorStop(0.75, css(c, t * 0.88)); g.addColorStop(1, css(c, t * 0.58)); x.fillStyle = g; x.fillRect(i * w, 0, w * 0.74, S); x.strokeStyle = css(c, 0.45); x.globalAlpha = 0.25; x.lineWidth = 1; for (let k = 0; k < 3; k++) { const a = i * w + r() * w * 0.7; x.beginPath(); x.moveTo(a, 0); x.lineTo(a + (r() - 0.5) * 4, S); x.stroke(); } x.globalAlpha = 1; } },
  tiles(x, S, r, c) { x.fillStyle = css(c, 0.8); x.fillRect(0, 0, S, S); const n = 40, h = S / n, w = S / 14; for (let j = 0; j < n; j++) for (let i = -1; i < 14; i++) { const X = i * w + (j % 2 ? w / 2 : 0), g = x.createLinearGradient(0, j * h, 0, (j + 1) * h), t = 0.95 + (((i + 14) % 14) * 5 + j * 3) % 7 / 140; g.addColorStop(0, css(c, 1.25)); g.addColorStop(0.3, css(c, t)); g.addColorStop(1, css(c, t * 0.93)); x.fillStyle = g; x.beginPath(); x.roundRect(X + 1.5, j * h + 1.5, w - 3, h - 3, 3); x.fill(); } },
  mould(x, S, r, c) { UP.plaster(x, S, r, c); for (let i = 0; i < 2; i++) { const X = i * S / 2 + S * 0.05, Y = S * 0.11, w = S * 0.4, h = S * 0.55; frame(x, X, Y, w, h); frame(x, X + 16, Y + 16, w - 32, h - 32, 0.5); } },
  shiplap(x, S, r, c) { const n = 21, h = S / n; for (let j = 0; j < n; j++) { x.fillStyle = tone(r, c, 0.06); x.fillRect(0, j * h, S, h); x.strokeStyle = css(c, 0.6); for (let k = 0; k < 6; k++) { x.globalAlpha = 0.1; x.lineWidth = 1; const y = j * h + r() * h; x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(S * 0.3, y + 5, S * 0.7, y - 5, S, y); x.stroke(); } x.globalAlpha = 1; x.fillStyle = 'rgba(20,20,40,.26)'; x.fillRect(0, (j + 1) * h - 4, S, 4); x.fillStyle = 'rgba(255,255,255,.5)'; x.fillRect(0, j * h, S, 2); } },
  padded(x, S, r, c) { const n = 6, w = S / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const g = x.createRadialGradient((i + 0.42) * w, (j + 0.36) * w, 4, (i + 0.5) * w, (j + 0.5) * w, w * 0.78); g.addColorStop(0, css(c, 1.14)); g.addColorStop(0.6, css(c)); g.addColorStop(1, css(c, 0.5)); x.fillStyle = g; x.fillRect(i * w, j * w, w, w); } },
  paper(x, S, r, c, motif) { UP.plaster(x, S, r, c); const n = 8, w = S / n; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const X = (i + (j % 2 ? 0.5 : 0)) * w + w * 0.25, Y = (j + 0.5) * w; x.globalAlpha = 0.5; x.save(); x.translate(X, Y); x.rotate(((i * 3 + j) % 5 - 2) * 0.12); drawIcon(x, motif || 'star', 0, 0, w * 0.38, css(c, 0.72), 2); x.restore(); } x.globalAlpha = 1; },
  stripes(x, S, r, c) { const n = 12, w = S / n; for (let i = 0; i < n; i++) { x.fillStyle = css(c, i % 2 ? 1 : 0.92); x.fillRect(i * w, 0, w, S); x.fillStyle = 'rgba(255,255,255,.4)'; x.fillRect(i * w, 0, 2, S); } },
};
// a raised frame on the wall: light on one side, shade on the other
function frame(x, X, Y, w, h, k = 1) { x.lineWidth = 5; x.strokeStyle = `rgba(60,30,50,${0.3 * k})`; x.strokeRect(X + 3, Y + 3, w, h); x.strokeStyle = `rgba(255,255,255,${0.85 * k})`; x.strokeRect(X, Y, w, h); }
const LOW = {   // the lower part, up to the rail (1.1 m)
  panel(x, S, y, c) { const h = S - y; x.fillStyle = css(c); x.fillRect(0, y, S, h); for (let i = 0; i < 4; i++) { const X = i * S / 4 + 18; frame(x, X, y + 34, S / 4 - 36, h - 92); const g = x.createLinearGradient(0, y + 34, 0, S - 58); g.addColorStop(0, 'rgba(0,0,0,.13)'); g.addColorStop(0.25, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(255,255,255,.08)'); x.fillStyle = g; x.fillRect(X + 4, y + 38, S / 4 - 44, h - 100); } },
  wood(x, S, y, c, r) { const n = 14, w = S / n; for (let i = 0; i < n; i++) { x.fillStyle = tone(r, c, 0.16); x.fillRect(i * w, y, w, S - y); grain(x, r, i * w, y, w, S - y, css(c, 0.4), false); } },
  tiles(x, S, y, c) { x.fillStyle = css(c, 0.72); x.fillRect(0, y, S, S - y); const w = S / 14, h = w / 2, n = Math.ceil((S - y) / h); for (let j = 0; j < n; j++) for (let i = -1; i < 14; i++) { const X = i * w + (j % 2 ? w / 2 : 0), Y = y + j * h, g = x.createLinearGradient(0, Y, 0, Y + h); g.addColorStop(0, css(c, 1.3)); g.addColorStop(0.35, css(c)); g.addColorStop(1, css(c, 0.88)); x.fillStyle = g; x.beginPath(); x.roundRect(X + 1.6, Y + 1.6, w - 3.2, h - 3.2, 4); x.fill(); } },
};
export function wallMat(s) {   // s = { up, color, low, lowColor, rail, motif, base }
  return keep('w' + JSON.stringify(s), () => {
    const map = rep(canvasTex('fin-wall' + JSON.stringify(s) + big(), big(), big(), (x, S) => {
      const r = rng(31 + (s.color % 997)); (UP[s.up] || UP.plaster)(x, S, r, s.color, s.motif);
      const y = Math.round(S * (1 - 1.1 / H));
      if (s.low) { LOW[s.low](x, S, y, s.lowColor, r); const c = s.rail ?? 0xffffff; x.fillStyle = 'rgba(30,10,30,.28)'; x.fillRect(0, y + 14, S, 9); x.fillStyle = css(c, 0.86); x.fillRect(0, y - 4, S, 19); x.fillStyle = css(c); x.fillRect(0, y - 4, S, 11); }
      // baseboard
      const b = s.base ?? s.rail ?? 0xffffff; x.fillStyle = css(b, 0.9); x.fillRect(0, S * 0.966, S, S * 0.034); x.fillStyle = css(b, 1.2); x.fillRect(0, S * 0.966, S, 3); x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(0, S - 4, S, 4);
      // light from the ceiling, shade in the corners
      let g = x.createLinearGradient(0, 0, 0, S); g.addColorStop(0, 'rgba(255,240,214,.42)'); g.addColorStop(0.1, 'rgba(255,240,214,.16)'); g.addColorStop(0.3, 'rgba(255,240,214,0)'); x.fillStyle = g; x.fillRect(0, 0, S, S);
      g = x.createLinearGradient(0, S * 0.72, 0, S); g.addColorStop(0, 'rgba(30,14,40,0)'); g.addColorStop(1, 'rgba(30,14,40,.2)'); x.fillStyle = g; x.fillRect(0, S * 0.72, S, S * 0.28);
    }));
    return Q.level === 'low' ? new THREE.MeshLambertMaterial({ map }) : new THREE.MeshStandardMaterial({ map, roughness: 0.9, metalness: 0, emissive: 0xffe9d2, emissiveMap: map, emissiveIntensity: 0.34 });
  });
}
// one shared neutral picture in the colour of a shop: thirty shops do not need thirty pictures
export function brandWall(up, color) { return keep(`b${up}|${color}`, () => { const m = wallMat({ up, color: 0xf2eee9, base: 0xe6ded6 }).clone(); m.color.set(color); m.emissive?.set(color); if (m.emissiveIntensity) m.emissiveIntensity = 0.3; return m; }); }
// a wall box whose picture is glued to real metres: y0 = how high its foot is
export function wallGeo(w, h, d, y0 = 0, shift = 0) {
  const g = new THREE.BoxGeometry(w, h, d), p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv;
  for (let i = 0; i < p.count; i++) { const along = Math.abs(n.getX(i)) > 0.5 ? p.getZ(i) : p.getX(i); u.setXY(i, (along + shift) / H, Math.min(0.998, Math.max(0.002, (p.getY(i) + h / 2 + y0) / H))); } return g;
}

// ---------- the ceiling: painted beams, boards or panels with soft lamps, never darker or lighter than designed ----------
export function ceilingMat(s) {   // s = { kind, color, lamp }
  return keep('c' + JSON.stringify(s), () => new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, map: canvasTex('fin-ceil' + JSON.stringify(s), 1300, 1000, (x, W, D) => {
    const m = W / 26, c = s.color, lamp = s.lamp ?? 0xfff0d0, r = rng(5), glow = (X, Y, q, a) => { const g = x.createRadialGradient(X, Y, 0, X, Y, q), k = new THREE.Color(lamp), t = `${Math.round(k.r * 255)},${Math.round(k.g * 255)},${Math.round(k.b * 255)}`; g.addColorStop(0, `rgba(${t},${a})`); g.addColorStop(1, `rgba(${t},0)`); x.fillStyle = g; x.fillRect(X - q, Y - q, q * 2, q * 2); };
    x.fillStyle = css(c); x.fillRect(0, 0, W, D);
    if (s.kind === 'beams') { for (let i = 0; i < 40; i++) { x.fillStyle = tone(r, c, 0.12); x.fillRect(0, (i * D) / 40, W, D / 40); x.fillStyle = 'rgba(30,10,0,.25)'; x.fillRect(0, (i * D) / 40, W, 1.5); } }
    else if (s.kind === 'dark') { for (let i = 0; i < 500; i++) { x.fillStyle = `rgba(255,255,255,${r() * 0.05})`; x.fillRect(r() * W, r() * D, 3, 3); } }
    const nx = 6, ny = 5;
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      const X = ((i + 0.5) * W) / nx, Y = ((j + 0.5) * D) / ny, w = W / nx, d = D / ny;
      if (s.kind === 'coffer') { x.fillStyle = css(c, 0.8); x.fillRect(X - w * 0.42, Y - d * 0.4, w * 0.84, d * 0.8); x.fillStyle = css(c, 0.9); x.fillRect(X - w * 0.42, Y - d * 0.4 + 9, w * 0.84, d * 0.8 - 9); x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineWidth = 4; x.strokeRect(X - w * 0.42, Y - d * 0.4, w * 0.84, d * 0.8); }
      if ((i + j) % 2 && s.kind !== 'coffer') continue; glow(X, Y, m * 2.1, s.kind === 'dark' ? 0.3 : 0.75); x.fillStyle = '#ffffff'; x.beginPath(); x.arc(X, Y, m * 0.17, 0, TAU); x.fill(); x.strokeStyle = 'rgba(80,60,60,.4)'; x.lineWidth = 3; x.stroke();
    }
    x.strokeStyle = 'rgba(60,30,50,.2)'; x.lineWidth = 26; x.strokeRect(0, 0, W, D);
  }) }));
}

// ---------- soft shadows on the floor, one mesh for the whole room ----------
let blobTex = null;
export function groundShade(colliders, IX, IZ, bounds) {
  blobTex = canvasTex('fin-blob', 64, 64, (x, S) => { const im = x.createImageData(S, S); for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const a = Math.max(0, (S / 2 - Math.min(i, S - 1 - i) - 0.5) / (S / 2)), b = Math.max(0, (S / 2 - Math.min(j, S - 1 - j) - 0.5) / (S / 2)), d = Math.max(0, 1 - Math.hypot(a, b)); im.data.set([24, 10, 34, Math.round(255 * d * d * (3 - 2 * d))], (j * S + i) * 4); } x.putImageData(im, 0, 0); });
  const pos = [], uv = [], ix = [], M = 0.42; let n = 0;
  for (const c of colliders) {
    let x1, x2, z1, z2; if (c.r != null) { x1 = c.x - IX - c.r * 0.72; x2 = c.x - IX + c.r * 0.72; z1 = c.z - IZ - c.r * 0.72; z2 = c.z - IZ + c.r * 0.72; } else { x1 = c.minX - IX; x2 = c.maxX - IX; z1 = c.minZ - IZ; z2 = c.maxZ - IZ; }
    if (c.noShade || c.y != null || x2 < -bounds.x || x1 > bounds.x || z2 < -bounds.z || z1 > bounds.z) continue;
    const xs = [x1 - M, Math.min((x1 + x2) / 2, x1 + 0.25), Math.max((x1 + x2) / 2, x2 - 0.25), x2 + M], zs = [z1 - M, Math.min((z1 + z2) / 2, z1 + 0.25), Math.max((z1 + z2) / 2, z2 - 0.25), z2 + M], t = [0, 0.5, 0.5, 1];
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { pos.push(xs[i], 0, zs[j]); uv.push(t[i], t[j]); }
    for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { const a = n + j * 4 + i; ix.push(a, a + 4, a + 1, a + 1, a + 4, a + 5); } n += 16;
  }
  if (!n) return null;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
  const m = new THREE.Mesh(g, keep('shade', () => new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -16 }))); m.position.y = 0.034; m.renderOrder = 1; return m;
}
// daylight that falls through a window onto the floor
export function sunPatch(w) {
  const t = canvasTex('fin-sun', 128, 128, (x, S) => { const g = x.createLinearGradient(0, 0, 0, S); g.addColorStop(0, 'rgba(255,226,160,.85)'); g.addColorStop(1, 'rgba(255,226,160,0)'); x.fillStyle = g; x.fillRect(8, 0, 52, S); x.fillRect(68, 0, 52, S); });
  const g = new THREE.BufferGeometry(), a = w / 2, L = 3.4, k = 0.9; g.setAttribute('position', new THREE.Float32BufferAttribute([-a, 0, 0.5, a, 0, 0.5, -a + k, 0, L, a + k, 0, L], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, 0, 0, 1, 0], 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); g.setIndex([0, 2, 1, 1, 2, 3]);
  const m = new THREE.Mesh(g, keep('sun', () => new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }))); m.position.y = 0.03; m.renderOrder = 1; return m;
}

// ---------- the name of the place in lit letters on a plaque ----------
export function nameSign(text, icon, s, w = 6) {
  const bg = s.sign ?? 0x2b2036, fg = s.letters ?? 0xfff1d0, key = `fin-name${text}|${icon}|${bg}|${fg}`;
  const t = canvasTex(key, 1024, 176, (x, W, HH) => {
    const g = x.createLinearGradient(0, 0, 0, HH); g.addColorStop(0, css(bg, 1.14)); g.addColorStop(0.5, css(bg)); g.addColorStop(1, css(bg, 0.8)); x.fillStyle = g; x.beginPath(); x.roundRect(6, 6, W - 12, HH - 12, 26); x.fill(); x.strokeStyle = css(s.metal ?? 0xd9b56a); x.lineWidth = 5; x.beginPath(); x.roundRect(12, 12, W - 24, HH - 24, 21); x.stroke();
    const rtl = /[\u0590-\u05FF]/.test(text); x.direction = rtl ? 'rtl' : 'ltr'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '800 92px Rubik, Heebo, Arial, sans-serif'; const tw = Math.min(W - 230, x.measureText(text).width), off = icon ? 62 : 0, dir = rtl ? -1 : 1;
    x.shadowColor = css(fg); x.shadowBlur = 26; x.fillStyle = css(fg); x.fillText(text, W / 2 + off * dir, HH / 2 + 5, W - 230); x.shadowBlur = 0; x.fillText(text, W / 2 + off * dir, HH / 2 + 5, W - 230);
    if (icon) drawIcon(x, icon, W / 2 - dir * (tw / 2 + 14), HH / 2, 88, css(fg), 2.4);
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 176 / 1024), new THREE.MeshBasicMaterial({ map: t, transparent: true })); return m;
}

// ---------- which finishes every place gets ----------
const OAK = 0xc99a66, WALNUT = 0x8a5a38, PALE = 0xe2c39a, CREAM = 0xf3e6d2, WHITE = 0xf5f1ea, BRASS = 0xd9b56a;
const S = (floor, wall, back, ceil, o = {}) => ({ floor, wall, back, ceil, ...o });
const W = (up, color, low, lowColor, rail, o) => ({ up, color, low, lowColor, rail, ...o });
export const STYLES = {
  cafe: S(['herring', OAK], W('plaster', 0xefdcc6, 'panel', 0x9cb8a4, 0xf7efe2), W('brick', 0xb0684c), { kind: 'beams', color: 0xb98a5c }, { sign: 0x3d2a20, front: 0x7a4f33, metal: BRASS }),
  burger: S(['checks', 0xc23a36, 0xf4ece0], W('tiles', 0xf6efe4, 'tiles', 0xc23a36, 0x3a2a2a), W('brick', 0xa8492f), { kind: 'panel', color: 0xf0e4d2 }, { sign: 0xb3261e, letters: 0xffe9a8, front: 0xb3322c, metal: 0xf5f0e8 }),
  pizza: S(['terracotta', 0xc07a54], W('plaster', 0xf2dfc2, 'wood', 0x4f7a55, 0xf4e8d6), W('brick', 0xb8674a), { kind: 'beams', color: 0x9c6b43 }, { sign: 0x2f5a3a, front: 0x3f6b48 }),
  gelato: S(['terrazzo', 0xf4dfe2, 0xe58aa6], W('stripes', 0xf6d3dc, 'panel', 0xa6dccf, 0xffffff), W('tiles', 0xa6dccf), { kind: 'panel', color: 0xfaf0ec }, { sign: 0xd96a90, letters: 0xffffff, front: 0xd98aa6, metal: 0xffffff }),
  market: S(['tiles', 0xe6e3da], W('plaster', 0xeef0e2, 'tiles', 0x6fa877, 0xffffff), W('tiles', 0xf2efe6), { kind: 'panel', color: 0xf2f0ea }, { sign: 0x2f7a45, letters: 0xffffff, front: 0x3f8a55, metal: 0xffffff }),
  street: S(['concrete', 0xa9a6ab], W('brick', 0x96939c), W('slats', 0x3a3542), { kind: 'dark', color: 0x2c2933 }, { sign: 0x17141c, letters: 0xff6fa8, front: 0x2c2833, metal: 0xff6fa8, trim: 0x2c2833 }),
  boutique: S(['marble', 0xf4ece6, 0xb89a86], W('mould', 0xeccfcf, 'panel', 0xe4bfc2, 0xfff8f2), W('padded', 0xd9a3ae), { kind: 'coffer', color: 0xf8efe8 }, { sign: 0x7d3f55, front: 0xcf98a5 }),
  surf: S(['planks', 0xe3d2b4], W('shiplap', 0xe6f1ee, 'wood', 0x6bb9b8, 0xffffff), W('shiplap', 0x5fb0b4), { kind: 'beams', color: 0xdcc39a }, { sign: 0xf08a4b, letters: 0xffffff, front: 0x4fa3a8, metal: 0xffffff }),
  bank: S(['marble', 0xe9e6e1, 0x8b93a3], W('plaster', 0xe9e4da, 'panel', 0x2d4468, BRASS), W('slats', 0x5c4030), { kind: 'coffer', color: 0xf3eee4 }, { sign: 0x22365a, front: 0x2d4468 }),
  cityhall: S(['checks', 0xb99572, 0xf1e7d6], W('mould', 0xf0e4cb, 'panel', 0x7a4e30, BRASS), W('slats', 0x7a4e30), { kind: 'coffer', color: 0xf6eedd }, { sign: 0x4a2c1b, front: 0x7a4e30 }),
  library: S(['herring', WALNUT], W('plaster', 0xeadfc4, 'panel', 0x35584a, BRASS), W('slats', 0x6d4429), { kind: 'beams', color: 0x8d6040 }, { sign: 0x24443a, front: 0x6d4429 }),
  community: S(['planks', PALE], W('plaster', 0xf3e4d6, 'panel', 0x9a86cf, 0xffffff), W('slats', 0xc08a5a), { kind: 'panel', color: 0xf7f0e6 }, { sign: 0x5a44a0, front: 0xb98aa0 }),
  hospital: S(['terrazzo', 0xe9efee, 0x74bcc4], W('plaster', 0xeef4f2, 'panel', 0x86c8cc, 0xffffff), W('slats', 0xd2ab7c), { kind: 'panel', color: 0xf4f8f7 }, { sign: 0x237c8a, letters: 0xffffff, front: 0x5fb4bc, metal: 0xffffff }),
  school: S(['terrazzo', 0xeee6d6, 0x5f97c9], W('plaster', 0xf4e8cc, 'panel', 0x4f8f7a, 0xffffff), W('brick', 0xc77a55), { kind: 'panel', color: 0xf7f2e8 }, { sign: 0x2f6a58, front: 0x3f78a8 }),
  cinema: S(['deco', 0x5c1830, 0xd4a24a], W('padded', 0x6b1c38, 'wood', 0x3a2026, BRASS), W('slats', 0x3a2026), { kind: 'dark', color: 0x1c0f18 }, { sign: 0x1a0c14, letters: 0xffd27a, front: 0x7a2036, trim: 0x2a141c }),
  bowling: S(['planks', 0xcf9f68], W('brick', 0x3c3f5e, 'panel', 0x2a2c48, 0x5ad1e6), W('padded', 0x2c2f52), { kind: 'dark', color: 0x15162a, lamp: 0x8fdcff }, { sign: 0x14142a, letters: 0x7fe6ff, front: 0x2c5a80, metal: 0x5ad1e6, trim: 0x20223c }),
  hotel: S(['marble', 0xf1e7da, 0xb8926a], W('mould', 0xf0ddd0, 'panel', 0xc98a80, BRASS), W('slats', 0x9c6a48), { kind: 'coffer', color: 0xf9f0e4 }, { sign: 0x6b2f3c, front: 0xa8665c }),
  dealer: S(['concrete', 0x8f939b], W('plaster', 0xe4e6ea, 'panel', 0x3c414c, 0xd64545), W('slats', 0x33363f), { kind: 'panel', color: 0xe9ebef }, { sign: 0x1d2027, letters: 0xffffff, front: 0x33363f, metal: 0xd64545 }),
  petshop: S(['planks', 0xdcb78a], W('paper', 0xf4e2cc, 'panel', 0xe9a35c, 0xffffff, { motif: 'paw' }), W('shiplap', 0x8cc3b4), { kind: 'panel', color: 0xf8f1e6 }, { sign: 0xb9602c, front: 0xc77a3c }),
};
// the same for kinds of places (rooms of other worlds, blocks of flats, the ship)
export const KINDS = {
  food: STYLES.cafe, clothing: STYLES.boutique, grocery: STYLES.market, hotel: STYLES.hotel,
  lobby: S(['marble', 0xece4ee, 0x9b8bb4], W('mould', 0xefe4ee, 'panel', 0x8d78b8, BRASS), W('slats', 0x9c6a48), { kind: 'coffer', color: 0xf8f3f8 }, { sign: 0x4a3578, front: 0x7a64ac }),
  hall: S(['carpet', 0x8d78b8], W('stripes', 0xefe3ec, 'panel', 0xb7a0cf, 0xffffff), W('stripes', 0xefe3ec, 'panel', 0xb7a0cf, 0xffffff), { kind: 'coffer', color: 0xf8f3f8 }, { sign: 0x4a3578 }),
  hotelfloor: S(null, W('mould', 0xf3e6d6, 'panel', 0xc9a07a, BRASS), null, { kind: 'coffer', color: 0xf9f1e6 }),
  museum: S(['herring', 0xb98a58], W('plaster', 0xf0e9dc, 'panel', 0x7c2f3c, BRASS), W('plaster', 0x8a3444), { kind: 'coffer', color: 0xf5efe4 }, { sign: 0x4a1a26 }),
  theatre: S(['deco', 0x6a1a34, 0xd4a24a], W('padded', 0x6b1c38, 'wood', 0x4a2a22, BRASS), null, { kind: 'dark', color: 0x1e0e18 }, { trim: 0x3a1c1c }),
  resort: S(['tiles', 0xeadfca], W('shiplap', 0xe8f2ec, 'wood', 0x5fb0b0, 0xffffff), W('slats', 0xb98a5a), { kind: 'beams', color: 0xc9a273 }, { sign: 0x1f7f86, front: 0x3f9aa0 }),
  cabin: S(null, W('shiplap', 0xe6eef4, 'wood', 0xb98a5a, 0xffffff), null, { kind: 'panel', color: 0xf4f6f8 }),
  bridge: S(null, W('plaster', 0xe6eaf2, 'wood', 0x7a4e30, 0xffffff), null, { kind: 'panel', color: 0xeef1f6 }),
  shiplobby: S(null, W('mould', 0xeee6f2, 'panel', 0x6a5aa8, BRASS), null, { kind: 'coffer', color: 0xf8f3f6 }),
  gameclub: S(['deco', 0x2a1a5c, 0xff4fd8], W('padded', 0x33246e, 'panel', 0x1f1648, 0xff4fd8), W('brick', 0x40307c), { kind: 'dark', color: 0x140d30, lamp: 0xff9fe8 }, { sign: 0x140d30, letters: 0xff8fe4, metal: 0x5ad1e6, trim: 0x1f1648 }),
  palace: S(['marble', 0xf3e4c4, 0xb4823c], W('mould', 0xf4e4c8, 'panel', 0xa8364a, BRASS), W('padded', 0xa8364a), { kind: 'coffer', color: 0xf9efda }, { sign: 0x6b1626 }),
};
// restaurants of the other worlds, by their menu
const FOOD = {
  island: S(['planks', 0xd9b98a], W('shiplap', 0xe3f0e8, 'wood', 0x3f9a9c, 0xffffff), W('slats', 0xa87848), { kind: 'beams', color: 0xc99f68 }, { sign: 0x1c7a80, front: 0x2f8f94 }),
  metro: S(['terrazzo', 0xd9d2ea, 0x7a63e8], W('tiles', 0xefeaf8, 'tiles', 0x4b3a9c, 0xff8fd8), W('padded', 0x4b3a9c), { kind: 'panel', color: 0xf3f0fa }, { sign: 0x2a1c66, letters: 0xff9fe4, front: 0x5844b0, metal: 0xff8fd8 }),
  volcano: S(['terracotta', 0x9c5a48], W('plaster', 0xf0cdb0, 'wood', 0x7a3a2c, 0xffb45c), W('brick', 0x6e3a34), { kind: 'beams', color: 0x7a4a36 }, { sign: 0x4a1c18, letters: 0xffb45c, front: 0x8a3a2a, metal: 0xffa04c }),
  orient: S(['planks', 0x9c6844], W('plaster', 0xf2e6cc, 'wood', 0x7a2a2c, BRASS), W('slats', 0x5c2a24), { kind: 'beams', color: 0x8a4a34 }, { sign: 0x5c1620, front: 0x8a2c34 }),
  sakura: S(['planks', 0xd9b48a], W('plaster', 0xfff3f6, 'wood', 0x5a3a34, 0xff8fc4), W('slats', 0x8a5a44), { kind: 'beams', color: 0x6a4236 }, { sign: 0x3a1c34, letters: 0xffb3dc, front: 0xd9528a, metal: 0xff8fc4 }),
  ship: S(['planks', 0xc99a62], W('shiplap', 0xe9f0f6, 'panel', 0x2c4f86, BRASS), W('slats', 0x7a5232), { kind: 'beams', color: 0xb98a5a }, { sign: 0x1c3560, front: 0x2c4f86 }),
  snow: S(['planks', 0xa8784c], W('slats', 0xb98a5c, 'wood', 0x7a5232, 0xf4f8fa), W('brick', 0x8d8f98), { kind: 'beams', color: 0x9c6c44 }, { sign: 0x2c4f6e, letters: 0xf4fbff, front: 0x5c8aa8, metal: 0xf4fbff }),
  woods: S(['planks', 0x94683f], W('plaster', 0xe9e8c8, 'wood', 0x6b4a2c, 0xc8d8a0), W('slats', 0x5f7a46), { kind: 'beams', color: 0x7f5a38 }, { sign: 0x33502c, front: 0x5f7a46 }),
  air: S(['terrazzo', 0xe4e6ea, 0x7c8fc0], W('plaster', 0xf0eff2, 'panel', 0x5c6fa8, 0xffffff), W('slats', 0xb08a64), { kind: 'panel', color: 0xf5f5f7 }, { sign: 0x2c3a6a, front: 0x5c6fa8 }),
  fair: S(['checks', 0x5c4a94, 0xe9e0f0], W('stripes', 0xd9cdea, 'panel', 0x4b3a80, 0xffc93c), W('padded', 0x5c4a94), { kind: 'coffer', color: 0xf0eaf6 }, { sign: 0x2a1c52, letters: 0xffd86a, front: 0x5c4a94 }),
};
// what the shops and hotels of a world look like: the start of the id tells the world
const LAND = {
  met: { clothing: STYLES.street, resort: STYLES.hotel }, vol: { clothing: { ...STYLES.street, letters: 0xffa04c, metal: 0xffa04c, front: 0x7a3a2c }, resort: { ...FOOD.volcano }, grocery: { ...STYLES.market, floor: ['terracotta', 0xb0705a] } },
  ori: { clothing: { ...STYLES.boutique, floor: ['herring', 0x9c6844], wall: W('mould', 0xf0e2c8, 'panel', 0x8a2c34, BRASS), back: W('padded', 0x8a2c34), sign: 0x5c1620, front: 0x8a2c34 }, resort: { ...FOOD.orient }, grocery: { ...FOOD.orient } },
  sak: { clothing: { ...STYLES.street, letters: 0xff8fd8, metal: 0x7fe3ff, front: 0xd9528a }, grocery: { ...FOOD.sakura }, resort: { ...FOOD.sakura }, palace: { ...FOOD.sakura } },
  isl: { clothing: STYLES.surf }, wha: { resort: { ...FOOD.ship } }, pir: { clothing: { ...FOOD.ship } }, ship: { clothing: { ...STYLES.boutique, wall: W('mould', 0xe6ebf4, 'panel', 0x2c4f86, BRASS), back: W('slats', 0x7a5232), sign: 0x1c3560, front: 0x2c4f86 } },
  snow: { clothing: { ...FOOD.snow }, resort: { ...FOOD.snow } }, wood: { clothing: { ...FOOD.woods }, resort: { ...FOOD.woods } }, des: { clothing: { ...FOOD.volcano, wall: W('plaster', 0xf2dcb4, 'panel', 0xc08a4a, 0xfff0d0) }, resort: { ...FOOD.volcano, wall: W('plaster', 0xf2dcb4, 'panel', 0xc08a4a, 0xfff0d0) } },
  sha: { clothing: { ...FOOD.fair }, palace: { ...FOOD.fair } }, sky: { palace: { ...KINDS.palace, wall: W('mould', 0xf6e2ee, 'panel', 0xd98ab8, BRASS), back: W('padded', 0xd98ab8), sign: 0x8a3f6b } },
};
const LAND_FLOORS = { met: [0xe9e2fb, 0x7c5cff], ori: [0xf6e4cc, 0x8a2c34], sak: [0xfbeef0, 0xb8465e], isl: [0xe6f6f2, 0x2f9f9a], vol: [0xf0d9c6, 0xa8482f] };
for (const [k, [w, p]] of Object.entries(LAND_FLOORS)) { const base = (LAND[k] ||= {}); base.hotel = base.resort || { ...STYLES.surf }; base.hotelfloor = { ...KINDS.hotelfloor, wall: W('mould', w, 'panel', p, BRASS) }; }
export const styleOf = (place) => STYLES[place.id] || LAND[/^[a-z]+(?=_)/.exec(place.id || '')?.[0]]?.[place.type] || (place.type === 'food' && place.menu && (FOOD[place.menu] || STYLES[place.menu])) || STYLES[place.building === 'hotel' && place.type === 'hotel' ? 'hotel' : ''] || KINDS[place.type] || null;
