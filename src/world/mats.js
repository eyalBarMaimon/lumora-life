// Materials and procedural textures. Cartoon cel shading (MeshToonMaterial) on high/medium, Lambert on low.
import * as THREE from 'three';
import { drawIcon } from '../ui/icons.js';

export const Q = { level: 'high', far: 1 };
export function setQuality(q) { Q.level = q; }
export const isLow = () => Q.level === 'low';
// how far away characters are drawn (the biggest rendering cost), per quality level
export const charRange = () => (({ high: 72, medium: 56, low: 42 })[Q.level] || 70) * Q.far;

const cache = new Map();
// main stylized material (name kept from the first version: toon)
// Cartoon look: light that turns softly into shade (MeshToonMaterial + a shared gradient ramp) on every tier;
// metalness / roughness are dropped. Low quality keeps cheap Lambert shading.
let ramp = null;
export function toonRamp() {
  if (!ramp) {
    ramp = new THREE.DataTexture(new Uint8Array([138, 146, 160, 182, 208, 230, 246, 255]), 8, 1, THREE.RedFormat);
    ramp.minFilter = ramp.magFilter = THREE.LinearFilter; ramp.generateMipmaps = false; ramp.needsUpdate = true;
  }
  return ramp;
}
const cel = (o) => {
  const x = { ...o }; delete x.roughness; delete x.metalness; delete x.envMapIntensity; delete x.shininess;
  return Q.level === 'low' ? new THREE.MeshLambertMaterial(x) : new THREE.MeshToonMaterial({ gradientMap: toonRamp(), ...x });
};
export const celMaterial = cel;
export function toon(color, opts = {}) {
  const key = Q.level[0] + color + JSON.stringify(opts);
  let m = cache.get(key);
  if (!m) { m = cel({ color, ...opts }); cache.set(key, m); }
  return m;
}
// textured / custom materials (not cached), cel shaded as well
export function pbr(o = {}) { return cel(o); }
export function basic(color, opts = {}) {
  const key = 'b' + color + JSON.stringify(opts);
  if (!cache.has(key)) cache.set(key, new THREE.MeshBasicMaterial({ color, ...opts }));
  return cache.get(key);
}
export function mesh(geo, mat, x = 0, y = 0, z = 0, shadow = true) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  if (shadow) { m.castShadow = true; m.receiveShadow = true; }
  return m;
}

// ---------- canvas helpers ----------
const cnv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
function tex(c, repeat = true) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
const css = (c) => '#' + new THREE.Color(c).getHexString();
const shade = (c, f) => '#' + new THREE.Color(c).multiplyScalar(f).getHexString();
const tcache = new Map();
const memo = (k, f) => { if (!tcache.has(k)) { const v = f(); tcache.set(k, v); for (const t of v?.isTexture ? [v] : Object.values(v || {})) if (t?.isTexture) t.userData.shared = true; } return tcache.get(k); };
// free everything a removed room / character holds on the graphics card; cached (shared) geometries and textures stay
export function disposeTree(root, keep = () => false) {
  root.traverse((o) => {
    if (o.geometry && o.geometry.userData?.cached !== true && !keep(o.geometry)) o.geometry.dispose();
    if (o.isInstancedMesh) o.dispose();
    o.skeleton?.dispose();
    for (const m of Array.isArray(o.material) ? o.material : o.material ? [o.material] : []) for (const k of ['map', 'emissiveMap', 'alphaMap']) if (m[k] && !m[k].userData.shared) m[k].dispose();
  });
}

// speckled noise texture (asphalt, grass, sand, plaster)
export function noiseTexture(base, spread = 0.08, size = 128, dots = 2200, key = '') {
  return memo(`n${base}${spread}${key}`, () => {
    const [c, g] = cnv(size, size);
    g.fillStyle = css(base); g.fillRect(0, 0, size, size);
    seed = 11;
    for (let i = 0; i < dots; i++) {
      const f = 1 + (rnd() - 0.5) * spread * 2;
      g.fillStyle = shade(base, f); g.globalAlpha = 0.6;
      g.fillRect(rnd() * size, rnd() * size, 1 + rnd() * 2, 1 + rnd() * 2);
    }
    g.globalAlpha = 1;
    return tex(c);
  });
}
// paving tiles for sidewalks and the plaza
// ground with real detail. All of these are nearly white and get their colour from the material, so the seasons can tint them.
// wrap: draws a mark again on the other side of the edge, so the tiles never show a seam
const wrap = (s, x, y, r, f) => { for (const dx of x < r ? [0, s] : x > s - r ? [0, -s] : [0]) for (const dy of y < r ? [0, s] : y > s - r ? [0, -s] : [0]) f(x + dx, y + dy); };
const blotch = (g, s, n, r0, r1, col, a) => { for (let i = 0; i < n; i++) { const x = rnd() * s, y = rnd() * s, r = r0 + rnd() * (r1 - r0); wrap(s, x, y, r, (u, v) => { const q = g.createRadialGradient(u, v, 0, u, v, r); q.addColorStop(0, `rgba(${col},${a})`); q.addColorStop(1, `rgba(${col},0)`); g.fillStyle = q; g.fillRect(u - r, v - r, r * 2, r * 2); }); } };
export function grassTexture() {
  return memo('grass2', () => {
    const s = 1024, [c, g] = cnv(s, s); seed = 21; g.fillStyle = '#d9dfd0'; g.fillRect(0, 0, s, s);
    blotch(g, s, 26, 90, 230, '150,172,120', 0.34); blotch(g, s, 22, 80, 200, '255,255,214', 0.4);
    g.lineCap = 'round';
    for (let i = 0; i < 15000; i++) { const x = rnd() * s, y = rnd() * s, a = -Math.PI / 2 + (rnd() - 0.5) * 1.7, l = 7 + rnd() * 13, k = rnd(); g.strokeStyle = k < 0.42 ? 'rgba(128,160,104,.42)' : k < 0.8 ? 'rgba(255,255,226,.42)' : 'rgba(214,236,168,.5)'; g.lineWidth = 1.2 + rnd() * 1.6;
      wrap(s, x, y, 22, (u, v) => { g.beginPath(); g.moveTo(u, v); g.quadraticCurveTo(u + Math.cos(a) * l * 0.5, v + Math.sin(a) * l * 0.6, u + Math.cos(a) * l + 2, v + Math.sin(a) * l); g.stroke(); }); }
    return tex(c);
  });
}
export function asphaltTexture() {
  return memo('asphalt2', () => {
    const s = 512, [c, g] = cnv(s, s); seed = 33; g.fillStyle = '#dcdce2'; g.fillRect(0, 0, s, s);
    blotch(g, s, 12, 60, 150, '120,118,140', 0.2); blotch(g, s, 10, 50, 130, '255,255,255', 0.22);
    for (let i = 0; i < 9000; i++) { const k = rnd(), r = 0.6 + rnd() * 1.3; g.fillStyle = k < 0.5 ? 'rgba(90,88,112,.35)' : 'rgba(255,255,255,.4)'; g.beginPath(); g.arc(rnd() * s, rnd() * s, r, 0, 7); g.fill(); }
    return tex(c);
  });
}
// paving stones with worn, lit edges and small differences between the stones
export function tileTexture(base, line, n = 4, key = 't') {
  return memo(`tile${base}${line}${n}${key}`, () => {
    const s = 512; const [c, g] = cnv(s, s);
    g.fillStyle = css(line); g.fillRect(0, 0, s, s);
    seed = 5; const step = s / n, j = Math.max(2, step * 0.018), e = Math.max(1.5, step * 0.02);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const X = x * step + j, Y = y * step + j, W = step - j * 2;
      g.fillStyle = shade(base, 0.91 + rnd() * 0.13); g.beginPath(); g.roundRect(X, Y, W, W, step * 0.035); g.fill();
      g.fillStyle = 'rgba(255,255,255,.42)'; g.fillRect(X + e, Y, W - e * 2, e); g.fillRect(X, Y + e, e, W - e * 2);
      g.fillStyle = 'rgba(60,30,90,.13)'; g.fillRect(X + e, Y + W - e, W - e * 2, e); g.fillRect(X + W - e, Y + e, e, W - e * 2);
    }
    for (let i = 0; i < 2600; i++) { g.fillStyle = rnd() < 0.5 ? 'rgba(70,40,100,.10)' : 'rgba(255,255,255,.22)'; g.beginPath(); g.arc(rnd() * s, rnd() * s, 0.7 + rnd() * 1.5, 0, 7); g.fill(); }
    return tex(c);
  });
}

// ---------- leaves ----------
// small overlapping leaves for the crowns of trees and for bushes
export function leafTexture() {
  return memo('leaves', () => {
    const s = 512, [c, g] = cnv(s, s); seed = 17; g.fillStyle = '#d2d6ce'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 1500; i++) { const x = rnd() * s, y = rnd() * s, a = rnd() * 6.3, r = 13 + rnd() * 10, k = 196 + Math.floor(rnd() * 59 * Math.min(1, 0.45 + i / 1500)); g.fillStyle = `rgb(${k},${k},${k - 8})`;
      wrap(s, x, y, 22, (u, v) => { g.save(); g.translate(u, v); g.rotate(a); g.beginPath(); g.moveTo(-r, 0); g.quadraticCurveTo(0, -r * 0.62, r, 0); g.quadraticCurveTo(0, r * 0.62, -r, 0); g.fill(); g.strokeStyle = 'rgba(90,90,90,.13)'; g.lineWidth = 1.2; g.stroke(); g.restore(); }); }
    return tex(c);
  });
}
// ---------- fabric patterns for clothes ----------
// a fabric that nobody has worn for a while leaves the store; whoever still wears it keeps it, and it is freed together with them
export function dropFabric(color, pattern) { const k = `f${color}${pattern}`, t = tcache.get(k); if (!t) return; tcache.delete(k); t.userData.shared = false; t.dispose(); }
export function fabricTexture(color, pattern) {
  if (!pattern || pattern === 'solid') return null;
  return memo(`f${color}${pattern}`, () => {
    const s = 128; const [c, g] = cnv(s, s);
    const base = css(color), dark = shade(color, 0.78), light = shade(color, 1.18);
    g.fillStyle = base; g.fillRect(0, 0, s, s);
    if (pattern === 'stripes') { g.fillStyle = '#ffffff'; for (let y = 0; y < s; y += 32) g.fillRect(0, y, s, 12); }
    else if (pattern === 'dots') { g.fillStyle = '#ffffff'; for (let y = 8; y < s; y += 32) for (let x = (y / 32) % 2 ? 24 : 8; x < s; x += 32) { g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); } }
    else if (pattern === 'plaid') { g.globalAlpha = 0.35; g.fillStyle = dark; for (let i = 0; i < s; i += 32) { g.fillRect(i, 0, 12, s); g.fillRect(0, i, s, 12); } g.fillStyle = '#ffffff'; for (let i = 20; i < s; i += 32) { g.fillRect(i, 0, 2, s); g.fillRect(0, i, s, 2); } g.globalAlpha = 1; }
    else if (pattern === 'denim') { seed = 3; for (let i = 0; i < 900; i++) { g.strokeStyle = rnd() < 0.5 ? dark : light; g.globalAlpha = 0.5; const x = rnd() * s, y = rnd() * s; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 4, y + 4); g.stroke(); } g.globalAlpha = 1; }
    else if (pattern === 'knit') { g.strokeStyle = dark; g.lineWidth = 2; g.globalAlpha = 0.45; for (let y = 0; y < s; y += 8) for (let x = 0; x < s; x += 8) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + 4, y + 6); g.lineTo(x + 8, y); g.stroke(); } g.globalAlpha = 1; }
    else if (pattern === 'floral') { seed = 9; const cols = ['#ffffff', '#ffd34e', '#ff8fb4']; for (let i = 0; i < 14; i++) { const x = rnd() * s, y = rnd() * s; g.fillStyle = cols[i % 3]; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x + Math.cos(k * 1.26) * 5, y + Math.sin(k * 1.26) * 5, 3.5, 0, 7); g.fill(); } g.fillStyle = '#ffd34e'; g.beginPath(); g.arc(x, y, 2.5, 0, 7); g.fill(); } }
    else if (pattern === 'camo') { seed = 4; for (let i = 0; i < 26; i++) { g.fillStyle = [dark, light, shade(color, 0.6)][i % 3]; g.beginPath(); g.ellipse(rnd() * s, rnd() * s, 8 + rnd() * 14, 5 + rnd() * 9, rnd() * 3, 0, 7); g.fill(); } }
    else if (pattern === 'sequin') { for (let y = 0; y < s; y += 6) for (let x = (y / 6) % 2 ? 3 : 0; x < s; x += 6) { g.fillStyle = (x + y) % 18 ? light : '#ffffff'; g.beginPath(); g.arc(x, y, 2.2, 0, 7); g.fill(); } }
    const t = tex(c); t.repeat.set(2, 2);
    return t;
  });
}

// ---------- building facades ----------
// returns { map, emissiveMap } for a 4x4 window tile; UVs of walls are scaled so one tile = 4 window bays x 4 floors
export function facadeTextures(style, color) {
  return memo(`fac${style}${color}`, () => {
    const s = 512, bay = s / 4; const [c, g] = cnv(256, 256); const [ce, ge] = cnv(256, 256); g.scale(0.5, 0.5); ge.scale(0.5, 0.5);
    const wall = css(color), dark = shade(color, 0.82), light = shade(color, 1.08);
    g.fillStyle = wall; g.fillRect(0, 0, s, s);
    ge.fillStyle = '#000'; ge.fillRect(0, 0, s, s);
    seed = style.length * 31 + (color % 997);
    // subtle plaster / brick texture
    if (style === 'brick') {
      for (let y = 0; y < s; y += 10) for (let x = (y / 10) % 2 ? -12 : 0; x < s; x += 24) { g.fillStyle = shade(color, 0.9 + rnd() * 0.16); g.fillRect(x + 1, y + 1, 22, 8); }
    } else for (let i = 0; i < 1500; i++) { g.fillStyle = rnd() < 0.5 ? dark : light; g.globalAlpha = 0.18; g.fillRect(rnd() * s, rnd() * s, 2, 2); }
    g.globalAlpha = 1;
    for (let fy = 0; fy < 4; fy++) {
      // floor band
      g.fillStyle = dark; g.fillRect(0, fy * bay + bay - 6, s, 6);
      for (let fx = 0; fx < 4; fx++) {
        const x0 = fx * bay, y0 = fy * bay;
        let wx, wy, ww, wh;
        if (style === 'glass') { wx = x0 + 6; wy = y0 + 8; ww = bay - 12; wh = bay - 20; }
        else if (style === 'modern') { wx = x0 + 10; wy = y0 + 18; ww = bay - 20; wh = bay - 34; }
        else { wx = x0 + 34; wy = y0 + 22; ww = bay - 68; wh = bay - 46; }
        // frame
        g.fillStyle = style === 'glass' ? shade(color, 0.6) : '#ffffff'; g.fillRect(wx - 5, wy - 5, ww + 10, wh + 10);
        // glass with sky reflection gradient
        const gr = g.createLinearGradient(wx, wy, wx + ww, wy + wh);
        gr.addColorStop(0, '#cfe9ff'); gr.addColorStop(0.5, '#7fb0e0'); gr.addColorStop(1, '#5a86c0');
        g.fillStyle = gr; g.fillRect(wx, wy, ww, wh);
        g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.moveTo(wx, wy + wh * 0.7); g.lineTo(wx + ww * 0.5, wy); g.lineTo(wx + ww * 0.7, wy); g.lineTo(wx, wy + wh); g.fill();
        // curtains
        if (rnd() < 0.35 && style !== 'glass') { g.fillStyle = ['#f7e3c4', '#ffd6e0', '#e3f2ff', '#fff3c4'][Math.floor(rnd() * 4)]; g.fillRect(wx, wy, ww * 0.28, wh); g.fillRect(wx + ww * 0.72, wy, ww * 0.28, wh); }
        // mullions
        g.fillStyle = style === 'glass' ? shade(color, 0.6) : '#ffffff';
        if (style !== 'glass') { g.fillRect(wx + ww / 2 - 2, wy, 4, wh); g.fillRect(wx, wy + wh * 0.4, ww, 3); }
        else g.fillRect(wx, wy + wh / 2 - 1, ww, 2);
        // sill + shutters for houses
        if (style === 'plaster') { g.fillStyle = '#ffffff'; g.fillRect(wx - 9, wy + wh + 4, ww + 18, 7); g.fillStyle = shade(color, 0.62); g.fillRect(wx - 22, wy - 4, 15, wh + 8); g.fillRect(wx + ww + 7, wy - 4, 15, wh + 8); }
        // night: random lit windows
        if (rnd() < 0.55) { ge.fillStyle = ['#ffd98a', '#ffe9b8', '#ffc46b', '#fff0d0'][Math.floor(rnd() * 4)]; ge.fillRect(wx, wy, ww, wh); }
      }
    }
    return { map: tex(c), emissiveMap: tex(ce) };
  });
}
// storefront band (ground floor) for shops: big windows, door
export function storefrontTexture(color, awning) {
  return memo(`sf${color}${awning}`, () => {
    const w = 512, hgt = 128; const [c, g] = cnv(w, hgt);
    g.fillStyle = css(color); g.fillRect(0, 0, w, hgt);
    g.fillStyle = shade(color, 0.7); g.fillRect(0, hgt - 10, w, 10);
    for (let i = 0; i < 3; i++) {
      const x = 20 + i * 165;
      g.fillStyle = '#ffffff'; g.fillRect(x - 4, 26, 150, 92);
      const gr = g.createLinearGradient(0, 30, 0, 118); gr.addColorStop(0, '#d8ecff'); gr.addColorStop(1, '#6f94c4');
      g.fillStyle = gr; g.fillRect(x, 30, 142, 84);
      g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(x + 10, 30, 18, 84);
      if (i === 1) { g.fillStyle = '#ffffff'; g.fillRect(x + 69, 30, 4, 84); }
    }
    // awning stripes
    for (let x = 0; x < w; x += 32) { g.fillStyle = (x / 32) % 2 ? '#ffffff' : css(awning); g.fillRect(x, 0, 32, 20); }
    return tex(c, false);
  });
}
export function stripedTexture(a, b, n = 8) {
  return memo(`st${a}${b}${n}`, () => {
    const [c, g] = cnv(128, 32);
    for (let i = 0; i < n; i++) { g.fillStyle = css(i % 2 ? b : a); g.fillRect((i * 128) / n, 0, 128 / n + 1, 32); }
    return tex(c);
  });
}

// ---------- text signs (icon + text) ----------
export function textTexture(text, { bg = '#ffffff', fg = '#222', font = 'bold 64px Rubik, Arial', w = 512, h = 128, radius = 24, icon = null, iconColor = null, border = null } = {}) {
  const [c, g] = cnv(w, h);
  g.fillStyle = bg;
  g.beginPath(); g.roundRect(0, 0, w, h, radius); g.fill();
  if (border) { g.strokeStyle = border; g.lineWidth = 8; g.beginPath(); g.roundRect(4, 4, w - 8, h - 8, radius - 4); g.stroke(); }
  g.fillStyle = fg; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle';
  const rtl = /[\u0590-\u05FF]/.test(text);
  g.direction = rtl ? 'rtl' : 'ltr';
  let cx = w / 2;
  if (icon) {
    const isz = h * 0.62; const tw = Math.min(g.measureText(text).width, w - isz - 50);
    const total = isz + 18 + tw;
    const ix = rtl ? w / 2 + total / 2 - isz / 2 : w / 2 - total / 2 + isz / 2;
    drawIcon(g, icon, ix, h / 2, isz, iconColor || fg, 2.4);
    cx = rtl ? ix - isz / 2 - 18 - tw / 2 : ix + isz / 2 + 18 + tw / 2;
    g.fillText(text, cx, h / 2 + 4, w - isz - 50);
  } else g.fillText(text, cx, h / 2 + 4, w - 20);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// ---------- static geometry batching ----------
// Collect many static meshes and merge them per material (and per map chunk) into few draw calls.
// a lean copy of a geometry for merging: only position / normal / uv, always indexed (corners are shared, so it is several times
// smaller than loose triangles). Made once per shape and reused: the same box or wheel goes into the city thousands of times.
const leanCache = new WeakMap();
export function flatGeo(g) {
  const v = g.attributes.position.version, c = leanCache.get(g); if (c && c.v === v) return c.g;
  const n = new THREE.BufferGeometry(), cnt = g.attributes.position.count;
  if (!g.attributes.normal) g.computeVertexNormals();
  for (const k of ['position', 'normal', 'uv']) if (g.attributes[k]) n.setAttribute(k, g.attributes[k]);
  if (!n.attributes.uv) n.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(cnt * 2), 2));
  n.setIndex(g.index || new THREE.BufferAttribute(Uint32Array.from({ length: cnt }, (_, i) => i), 1)); if (!g.index && cnt > 60) weld(n);
  leanCache.set(g, { g: n, v }); return n;
}
// loose triangles share their corners: a rounded box has 5 times fewer points this way and looks exactly the same
function weld(n) {
  const { position: p, normal: a, uv } = n.attributes, cnt = p.count, seen = new Map(), ix = new Uint32Array(cnt), pick = [], r = (v) => Math.round(v * 8192);
  for (let i = 0; i < cnt; i++) { const k = `${r(p.getX(i))},${r(p.getY(i))},${r(p.getZ(i))},${Math.round(a.getX(i) * 127)},${Math.round(a.getY(i) * 127)},${Math.round(a.getZ(i) * 127)},${r(uv.getX(i))},${r(uv.getY(i))}`; let q = seen.get(k); if (q === undefined) { q = pick.length; seen.set(k, q); pick.push(i); } ix[i] = q; }
  if (pick.length > cnt * 0.9) return;
  for (const [k, s] of [['position', 3], ['normal', 3], ['uv', 2]]) { const t = n.attributes[k], arr = new Float32Array(pick.length * s); pick.forEach((id, i) => { arr[i * s] = t.getX(id); arr[i * s + 1] = t.getY(id); if (s > 2) arr[i * s + 2] = t.getZ(id); }); n.setAttribute(k, new THREE.BufferAttribute(arr, s)); }
  n.setIndex(new THREE.BufferAttribute(ix, 1));
}
// the smallest form for the graphics card: directions and colours do not need 32 bits, and pictures only where there is a picture
export function pack(g, keepUV = true) {
  const n = g.attributes.normal, c = g.attributes.color, small = (t, A, m) => { const N = t.count, o = new A(N * 4), s = t.itemSize, a = t.array; for (let i = 0; i < N; i++) { for (let k = 0; k < 3; k++) o[i * 4 + k] = Math.round(Math.max(A === Int8Array ? -1 : 0, Math.min(1, a[i * s + k])) * m); o[i * 4 + 3] = A === Int8Array ? 0 : m; } return new THREE.BufferAttribute(o, 4, true); };
  if (n?.array instanceof Float32Array) g.setAttribute('normal', small(n, Int8Array, 127)); if (c?.array instanceof Float32Array) g.setAttribute('color', small(c, Uint16Array, 65535)); if (!keepUV) g.deleteAttribute('uv'); return g;
}
const wantsUV = (m) => !!(m.map || m.emissiveMap || m.alphaMap || m.bumpMap || m.normalMap || m.isShaderMaterial || m.userData?.uv || m.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile);
// joins indexed geometries that have the same attributes
export function joinGeos(list) {
  if (!list.length) return null;
  const out = new THREE.BufferGeometry(); let verts = 0, idx = 0; for (const g of list) { verts += g.attributes.position.count; idx += g.index.count; }
  for (const k of Object.keys(list[0].attributes)) {
    const a0 = list[0].attributes[k], arr = new a0.array.constructor(verts * a0.itemSize); let o = 0;
    for (const g of list) { arr.set(g.attributes[k].array, o); o += g.attributes[k].array.length; }
    out.setAttribute(k, new THREE.BufferAttribute(arr, a0.itemSize, a0.normalized));
  }
  const ind = new (verts > 65535 ? Uint32Array : Uint16Array)(idx); let o = 0, base = 0;
  for (const g of list) { const a = g.index.array, n = a.length; for (let i = 0; i < n; i++) ind[o + i] = a[i] + base; o += n; base += g.attributes.position.count; }
  out.setIndex(new THREE.BufferAttribute(ind, 1)); return out;
}
// scenery never changes: once the graphics card has it, the second copy in the computer's memory is let go
export function gpuOnly(g) { for (const a of [...Object.values(g.attributes), g.index]) a?.onUpload(function () { this.array = null; }); return g; }
export function createBatch(chunk = 140) {
  const groups = new Map();
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3();
  const api = {
    // add(geometry, material, x, y, z, rotY=0, sx=1, sy=1, sz=1, rotX=0, rotZ=0)
    add(geo, mat, x = 0, y = 0, z = 0, ry = 0, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0, opts = {}) {
      m4.compose(p.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), s.set(sx, sy, sz));
      api.addMatrix(geo, mat, m4, opts);
    },
    addMatrix(geo, mat, matrix, { shadow = true, receive = true } = {}) {
      const g = flatGeo(geo).clone();
      g.applyMatrix4(matrix);
      const cx = Math.floor(matrix.elements[12] / chunk), cz = Math.floor(matrix.elements[14] / chunk);
      const key = `${mat.uuid}|${cx},${cz}|${shadow}|${receive}`;
      if (!groups.has(key)) groups.set(key, { mat, list: [], shadow, receive });
      groups.get(key).list.push(g);
    },
    // add an Object3D tree (its meshes, with world transforms)
    addObject(obj, opts) {
      obj.updateMatrixWorld(true);
      obj.traverse((o) => { if (o.isMesh && !Array.isArray(o.material)) api.addMatrix(o.geometry, o.material, o.matrixWorld, { shadow: o.castShadow, receive: o.receiveShadow, ...opts }); });
    },
    build(parent) {
      for (const { mat, list, shadow, receive } of groups.values()) {
        const merged = joinGeos(list);
        list.forEach((g) => g.dispose());
        if (!merged) continue;
        merged.computeBoundingSphere(); merged.computeBoundingBox(); gpuOnly(pack(merged, wantsUV(mat)));
        const m = new THREE.Mesh(merged, mat);
        m.castShadow = shadow; m.receiveShadow = receive; m.matrixAutoUpdate = false; m.updateMatrix();
        parent.add(m);
      }
      groups.clear();
    },
  };
  return api;
}
