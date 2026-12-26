// 3D models of every food, drink, grocery and pet-shop product. Used by the photo studio (ui/thumbs.js) for real
// product photos in the catalogs, and by interiors as counter / shelf displays. buildFood(id) -> THREE.Group | null.
import * as THREE from 'three';
import { dishOf } from './storelines.js';

const V2 = (a) => a.map(([x, y]) => new THREE.Vector2(x, y));
const mats = new Map();
function M(color, o = {}) {
  const k = color + '|' + (o.r ?? '') + (o.m ?? '') + (o.o ?? '') + (o.map?.uuid ?? '') + (o.flat ? 'f' : '');
  if (!mats.has(k)) mats.set(k, new THREE.MeshStandardMaterial({ color, roughness: o.r ?? 0.62, metalness: o.m ?? 0, transparent: o.o != null, opacity: o.o ?? 1,
    map: o.map || null, flatShading: !!o.flat, depthWrite: o.o == null || o.o > 0.6, side: o.ds ? THREE.DoubleSide : THREE.FrontSide }));
  return mats.get(k);
}
const texs = new Map();
function tex(key, w, hgt, draw) {
  if (texs.has(key)) return texs.get(key);
  const c = document.createElement('canvas'); c.width = w; c.height = hgt; draw(c.getContext('2d'), w, hgt);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  t.userData.shared = true; texs.set(key, t); return t;
}
const stripes = (a, b, n = 8) => tex(`st${a}${b}${n}`, 256, 64, (g, w, h) => { for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? b : a; g.fillRect((i * w) / n, 0, w / n + 1, h); } });
const waffleTex = () => tex('waffle', 128, 128, (g) => { g.fillStyle = '#e2a65a'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#b97a32'; g.lineWidth = 7; for (let i = 0; i <= 128; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 128); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(128, i); g.stroke(); } });
const coneTex = () => tex('cone', 128, 128, (g) => { g.fillStyle = '#e8b56a'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#c0843c'; g.lineWidth = 5; for (let i = -128; i < 256; i += 26) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 128, 128); g.stroke(); g.beginPath(); g.moveTo(i + 128, 0); g.lineTo(i, 128); g.stroke(); } });
function label(key, bg, draw) { return tex('lb' + key, 256, 256, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); draw(g, w, h); }); }

// seeded random so every photo is the same each time
let seed = 1;
const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const rr = (a, b) => a + rnd() * (b - a);

// ---------- primitives ----------
function put(g, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
  const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.set(sx, sy, sz); o.castShadow = true; g.add(o); return o;
}
const cyl = (rt, rb, h, seg = 40, open = false) => new THREE.CylinderGeometry(rt, rb, h, seg, 1, open);
const sph = (r, ws = 32, hs = 20) => new THREE.SphereGeometry(r, ws, hs);
const dome = (r) => new THREE.SphereGeometry(r, 36, 18, 0, Math.PI * 2, 0, Math.PI / 2);
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const tor = (R, r, arc = Math.PI * 2, rs = 16, ts = 48) => new THREE.TorusGeometry(R, r, rs, ts, arc);
const cap = (r, len, rs = 16) => new THREE.CapsuleGeometry(r, len, 8, rs);
const lathe = (pts, seg = 48) => new THREE.LatheGeometry(V2(pts), seg);
function slab(shape, h, bevel = 0.02) {
  const geo = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 24 });
  geo.rotateX(-Math.PI / 2); return geo;     // lies flat, height along +y
}
function wedgeShape(r, th) { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(r, 0); s.absarc(0, 0, r, 0, th, false); s.lineTo(0, 0); return s; }
function triShape(a) { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(a, 0); s.lineTo(0, a); s.lineTo(0, 0); return s; }
function tube(points, r, closed = false, seg = 64) { return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z)), closed), seg, r, 10, closed); }
// bumpy geometry (bread crumbs, fried coating, fluffy candy)
function lumpy(geo, amt = 0.06) { const p = geo.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = 1 + (Math.sin(v.x * 17.1 + v.y * 9.3) * Math.cos(v.z * 13.7 + v.y * 5.1)) * amt; p.setXYZ(i, v.x * n, v.y * n, v.z * n); } geo.computeVertexNormals(); return geo; }

// ---------- colours ----------
const C = { bun: 0xe0a050, bunLo: 0xd99a4f, crust: 0xd7974a, bread: 0xfff1d6, patty: 0x5a3220, cheese: 0xffc93c, lettuce: 0x6cc644, tomato: 0xe63946,
  choc: 0x4a2a17, cream: 0xfff8ee, gold: 0xe8a33d, cherry: 0xd90429, mint: 0x9be7c4, pink: 0xff9ec7, straw: 0xff5c8a, white: 0xffffff, glass: 0xdff4ff };

// ---------- shared parts ----------
function plate(g, r = 1.25, col = C.white, y = 0) { put(g, lathe([[0, 0], [r * 0.7, 0], [r * 0.78, 0.05], [r, 0.12], [r * 0.98, 0.14], [r * 0.74, 0.08], [0, 0.08]]), M(col, { r: 0.25 }), 0, y, 0); return 0.08 + y; }
function bowl(g, r = 1, col = C.white, inner = null) {
  put(g, lathe([[0, 0], [r * 0.5, 0], [r * 0.56, 0.04], [r * 0.95, 0.5], [r, 0.62], [r * 0.95, 0.64], [r * 0.88, 0.52], [r * 0.48, 0.12], [0, 0.12]]), M(col, { r: 0.3 }));
  if (inner) put(g, cyl(r * 0.9, r * 0.6, 0.02), M(inner, { r: 0.4 }), 0, 0.5, 0);
  return 0.5;
}
function cupProfile(rb, rt, h, wall = 0.035) { return [[0, 0], [rb, 0], [rb + 0.02, 0.02], [rt, h], [rt - wall, h], [rb - wall + 0.02, 0.06], [0, 0.06]]; }
function straw(g, x, y, z, len = 1.1, tilt = 0.25, a = C.straw, b = '#ffffff', r = 0.045) { put(g, cyl(r, r, len, 16), M(0xffffff, { map: stripes('#' + a.toString(16).padStart(6, '0'), b, 6), r: 0.4 }), x, y + len / 2, z, 0, 0, tilt); }
function sprinkles(g, y, r, n = 22, cols = [0xff5c8a, 0x4cc9f0, 0xffd34e, 0x9b5de5, 0x8fe3c4]) {
  const geo = cap(0.018, 0.06, 6);
  for (let i = 0; i < n; i++) { const a = rnd() * 6.28, d = Math.sqrt(rnd()) * r; put(g, geo, M(cols[i % cols.length], { r: 0.4 }), Math.cos(a) * d, y, Math.sin(a) * d, Math.PI / 2, rnd() * 3, 0); }
}
function cherryTop(g, x, y, z) { put(g, sph(0.12), M(C.cherry, { r: 0.15 }), x, y + 0.1, z); put(g, cyl(0.012, 0.012, 0.22, 6), M(0x4a7a2a), x + 0.03, y + 0.28, z, 0, 0, -0.3); }
function whipped(g, y, r = 0.4, layers = 3, col = C.cream) { for (let i = 0; i < layers; i++) put(g, tor(r * (1 - i * 0.28), r * 0.22 * (1 - i * 0.15)), M(col, { r: 0.5 }), 0, y + i * r * 0.3, 0, Math.PI / 2, 0, 0, 1, 1, 1); put(g, new THREE.ConeGeometry(r * 0.28, r * 0.5, 16), M(col, { r: 0.5 }), 0, y + layers * r * 0.3 + r * 0.05, 0); return y + layers * r * 0.3 + r * 0.3; }
function leaf(g, x, y, z, s = 0.25, col = 0x4caf50, ry = 0, rz = 0) { put(g, sph(s, 16, 10), M(col, { r: 0.5 }), x, y, z, 0, ry, rz, 1, 0.18, 0.5); }
function scoop(g, x, y, z, col, r = 0.42) {
  put(g, lumpy(sph(r, 32, 22), 0.05), M(col, { r: 0.55 }), x, y, z);
  put(g, tor(r * 0.9, r * 0.16, Math.PI * 2, 10, 32), M(col, { r: 0.55 }), x, y - r * 0.45, z, Math.PI / 2);   // melted rim
}
function bone(g, x, y, z, s = 1, col = 0xe8c07a, ry = 0) {
  const k = new THREE.Group(); k.position.set(x, y, z); k.rotation.y = ry; k.scale.setScalar(s); g.add(k);
  put(k, cap(0.09, 0.5), M(col), 0, 0, 0, 0, 0, Math.PI / 2);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) put(k, sph(0.11), M(col), sx * 0.34, 0, sz * 0.08);
}

// ---------- drinks ----------
function hotCup(g, { cup = C.white, liquid = 0x3b1f0e, rb = 0.3, rt = 0.42, h = 0.55, saucer = true, crema = null } = {}) {
  let y = 0;
  if (saucer) { put(g, lathe([[0, 0], [0.5, 0], [0.75, 0.06], [0.72, 0.08], [0.4, 0.05], [0, 0.05]]), M(cup, { r: 0.25 })); y = 0.05; }
  put(g, lathe(cupProfile(rb, rt, h)), M(cup, { r: 0.22 }), 0, y, 0);
  put(g, cyl(rt - 0.04, rt - 0.04, 0.02), M(liquid, { r: 0.15 }), 0, y + h - 0.06, 0);
  if (crema) put(g, tor(rt - 0.12, 0.05, Math.PI * 2, 8, 32), M(crema, { r: 0.5 }), 0, y + h - 0.045, 0, Math.PI / 2, 0, 0, 1, 1, 0.3);
  put(g, tor(0.15, 0.035, Math.PI * 1.3), M(cup, { r: 0.22 }), rt + 0.06, y + h * 0.55, 0, 0, 0, -Math.PI * 0.65);
  return y + h;
}
function coldCup(g, { col = C.white, stripe = null, liquid = null, rb = 0.32, rt = 0.45, h = 1.1, clear = false, lid = 'flat' } = {}) {
  const map = stripe ? stripes(stripe[0], stripe[1], 6) : null;
  if (clear) {
    put(g, lathe(cupProfile(rb, rt, h, 0.02)), M(C.glass, { o: 0.32, r: 0.05 }));
    if (liquid) put(g, cyl(rt - 0.05, rb - 0.02, h * 0.82, 32), M(liquid, { r: 0.3 }), 0, h * 0.43, 0);
  } else put(g, cyl(rt, rb, h, 40), M(map ? 0xffffff : col, { map, r: 0.35 }), 0, h / 2, 0);
  if (lid === 'flat') { put(g, cyl(rt + 0.03, rt + 0.03, 0.06), M(0xffffff, { r: 0.3 }), 0, h + 0.02, 0); return h + 0.05; }
  if (lid === 'dome') put(g, dome(rt + 0.02), M(C.glass, { o: 0.35, r: 0.05 }), 0, h, 0, 0, 0, 0, 1, 0.6, 1);
  return h;
}
const DRINKS = {
  espresso: (g) => { g.scale.setScalar(1.3); hotCup(g, { rb: 0.22, rt: 0.3, h: 0.38, liquid: 0x2b1408, crema: 0xc48a4a }); },
  latte: (g) => {
    put(g, lathe(cupProfile(0.3, 0.36, 1.05, 0.02)), M(C.glass, { o: 0.3, r: 0.05 }));
    put(g, cyl(0.33, 0.3, 0.45, 32), M(0xf3e6d3), 0, 0.27, 0); put(g, cyl(0.34, 0.33, 0.3, 32), M(0xb07a4c), 0, 0.64, 0); put(g, cyl(0.345, 0.34, 0.18, 32), M(0xfaf3e8, { r: 0.8 }), 0, 0.88, 0);
    put(g, sph(0.09), M(0x9a6236), -0.05, 0.97, 0, 0, 0, 0, 1, 0.15, 1); put(g, sph(0.09), M(0x9a6236), 0.05, 0.97, 0, 0, 0, 0, 1, 0.15, 1);
  },
  tea: (g) => { g.scale.setScalar(1.15); const y = hotCup(g, { liquid: 0x8fb339 }); put(g, cyl(0.004, 0.004, 0.5, 4), M(0xffffff), 0.32, y, 0.1, 0, 0, 0.5); put(g, box(0.12, 0.15, 0.01), M(0x2ec4b6), 0.5, y - 0.25, 0.1); },
  cocoa: (g) => {
    const y = hotCup(g, { cup: 0xe63946, liquid: 0x5a3018, rb: 0.36, rt: 0.4, h: 0.62 });
    whipped(g, y - 0.04, 0.3); for (let i = 0; i < 5; i++) put(g, box(0.09, 0.09, 0.09), M([0xffffff, 0xffc2d6][i % 2], { r: 0.8 }), rr(-0.25, 0.25), y + 0.02, rr(-0.25, 0.25), rnd(), rnd(), rnd());
    put(g, sph(0.03), M(C.choc), 0, y + 0.25, 0);
  },
  soda: (g) => { const y = coldCup(g, { stripe: ['#e63946', '#ffffff'] }); straw(g, 0.06, y, 0, 0.7, 0.12, 0xffd34e); },
  shake: (g) => { coldCup(g, { clear: true, liquid: C.pink, lid: 'dome' }); whipped(g, 1.05, 0.36); cherryTop(g, 0, 1.45, 0); straw(g, 0.15, 1.1, 0, 0.8, 0.2); },
  burger_shake: (g) => { coldCup(g, { clear: true, liquid: 0xfff3d6, lid: 'dome' }); whipped(g, 1.05, 0.36); cherryTop(g, 0, 1.45, 0); straw(g, 0.15, 1.1, 0, 0.8, 0.2, 0x4cc9f0); },
  bubbletea: (g) => {
    coldCup(g, { clear: true, liquid: 0xc99a6b, lid: 'dome' });
    for (let i = 0; i < 26; i++) { const a = rnd() * 6.28, d = rr(0, 0.26); put(g, sph(0.05, 10, 8), M(0x1b1210, { r: 0.15 }), Math.cos(a) * d, rr(0.08, 0.25), Math.sin(a) * d); }
    straw(g, 0.05, 1.0, 0, 0.9, 0.12, 0x9b5de5, '#ffffff', 0.07);
  },
  lemonade: (g) => {
    put(g, lathe(cupProfile(0.3, 0.38, 0.95, 0.02)), M(C.glass, { o: 0.3, r: 0.05 })); put(g, cyl(0.35, 0.29, 0.75, 32), M(0xffe45c, { o: 0.85, r: 0.2 }), 0, 0.43, 0);
    for (let i = 0; i < 4; i++) put(g, box(0.16, 0.16, 0.16), M(0xffffff, { o: 0.55, r: 0.05 }), rr(-0.14, 0.14), 0.72 + i * 0.04, rr(-0.14, 0.14), rnd(), rnd(), 0);
    put(g, cyl(0.22, 0.22, 0.05, 32), M(0xfff07a, { r: 0.4 }), 0.34, 0.92, 0, Math.PI / 2, 0, 0.3); put(g, tor(0.22, 0.03), M(0xffd60a), 0.34, 0.92, 0, 0, 0, 0.3);
    straw(g, -0.08, 0.9, 0, 0.6, -0.15, 0xffd34e);
  },
  juice: (g) => {
    const lab = label('juice', '#ff8c1a', (c, w, h) => { c.fillStyle = '#ffb347'; c.beginPath(); c.arc(w / 2, h * 0.55, 70, 0, 7); c.fill(); c.fillStyle = '#ff6a00'; c.beginPath(); c.arc(w / 2, h * 0.55, 52, 0, 7); c.fill(); c.fillStyle = '#4caf50'; c.beginPath(); c.ellipse(w / 2 + 30, h * 0.3, 26, 12, -0.5, 0, 7); c.fill(); c.fillStyle = '#fff'; c.fillRect(0, h * 0.88, w, 18); });
    put(g, box(0.62, 1.0, 0.4), [M(0xff8c1a), M(0xff8c1a), M(0xffb347), M(0xff8c1a), M(0xffffff, { map: lab }), M(0xffffff, { map: lab })], 0, 0.5, 0);
    put(g, cyl(0.03, 0.03, 0.4, 10), M(0xffffff), 0.15, 1.15, 0.05, 0, 0, 0.15); put(g, cyl(0.03, 0.03, 0.15, 10), M(0xffffff), 0.1, 1.38, 0.05, 0, 0, -0.9);
  },
  milk: (g) => {
    const lab = label('milk', '#ffffff', (c, w, h) => { c.fillStyle = '#3a86ff'; c.fillRect(0, h * 0.55, w, h * 0.45); c.fillStyle = '#ffffff'; c.beginPath(); for (let x = 0; x <= w; x += 32) c.arc(x, h * 0.55, 18, 0, Math.PI); c.fill(); c.fillStyle = '#26262e'; c.beginPath(); c.ellipse(70, 60, 26, 18, 0.4, 0, 7); c.ellipse(170, 90, 20, 14, -0.3, 0, 7); c.fill(); });
    const lm = M(0xffffff, { map: lab, r: 0.4 });
    put(g, box(0.6, 1.0, 0.6), [lm, lm, M(0xffffff), M(0xffffff), lm, lm], 0, 0.5, 0);
    const roof = new THREE.Shape(); roof.moveTo(-0.3, 0); roof.lineTo(0.3, 0); roof.lineTo(0, 0.3); roof.lineTo(-0.3, 0);
    const rg = new THREE.ExtrudeGeometry(roof, { depth: 0.6, bevelEnabled: false }); rg.translate(0, 0, -0.3); put(g, rg, M(0xf4f8ff, { r: 0.4 }), 0, 1.0, 0, 0, Math.PI / 2, 0);
    put(g, box(0.62, 0.08, 0.06), M(0xf4f8ff), 0, 1.33, 0); put(g, cyl(0.07, 0.07, 0.06, 20), M(0x3a86ff), 0.15, 1.17, 0.12, 0.8, 0, 0);
  },
  water: (g) => {
    put(g, lathe([[0, 0], [0.3, 0], [0.32, 0.05], [0.32, 0.95], [0.28, 1.15], [0.12, 1.3], [0.11, 1.38], [0, 1.38]]), M(0xbfe6ff, { o: 0.5, r: 0.05 }));
    put(g, cyl(0.31, 0.29, 0.85, 32), M(0x9ad7ff, { o: 0.45, r: 0.1 }), 0, 0.48, 0);
    put(g, cyl(0.325, 0.325, 0.34, 32, true), M(0xffffff, { map: stripes('#3a86ff', '#7cc4ff', 2), r: 0.4, ds: true }), 0, 0.6, 0);
    put(g, cyl(0.13, 0.13, 0.12, 20), M(0x1e6bff, { r: 0.4 }), 0, 1.43, 0);
  },
};

// ---------- savoury ----------
function burgerStack(g, layers) {
  let y = 0;
  const L = { bun0: () => { put(g, cyl(1, 0.95, 0.28, 48), M(C.bunLo), 0, y + 0.14, 0); y += 0.28; },
    patty: () => { put(g, lumpy(cyl(1.06, 1.06, 0.26, 48), 0.03), M(C.patty, { r: 0.8 }), 0, y + 0.13, 0); y += 0.26; },
    chicken: () => { put(g, lumpy(sph(1.05, 40, 20), 0.07), M(0xd9a441, { r: 0.8 }), 0, y + 0.16, 0, 0, 0, 0, 1, 0.17, 1); y += 0.32; },
    cheese: () => { put(g, box(1.9, 0.05, 1.9), M(C.cheese, { r: 0.4 }), 0, y + 0.02, 0, 0, Math.PI / 4, 0); for (const a of [0, 1.57, 3.14, 4.71]) put(g, box(0.25, 0.22, 0.05), M(C.cheese, { r: 0.4 }), Math.cos(a + 0.78) * 1.3, y - 0.08, Math.sin(a + 0.78) * 1.3, 0, -a - 0.78 + Math.PI / 2, 0); y += 0.05; },
    lettuce: () => { const geo = cyl(1.18, 1.18, 0.07, 28); const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, p.getY(i) + Math.sin(Math.atan2(z, x) * 9) * 0.05 * Math.hypot(x, z)); } geo.computeVertexNormals(); put(g, geo, M(C.lettuce, { r: 0.5 }), 0, y + 0.04, 0); y += 0.08; },
    tomato: () => { put(g, cyl(0.95, 0.95, 0.1, 40), M(C.tomato, { r: 0.35 }), 0, y + 0.05, 0); y += 0.1; },
    onion: () => { put(g, tor(0.7, 0.05), M(0xf3e1ff, { r: 0.3 }), 0.1, y + 0.03, 0, Math.PI / 2); y += 0.03; },
    bun1: () => { put(g, dome(1.05), M(C.bun, { r: 0.45 }), 0, y, 0, 0, 0, 0, 1, 0.62, 1); for (let i = 0; i < 26; i++) { const a = rnd() * 6.28, d = Math.sqrt(rnd()) * 0.8, hgt = Math.sqrt(1 - (d / 1.05) ** 2) * 0.65; put(g, sph(0.04, 8, 6), M(0xfff3d1), Math.cos(a) * d, y + hgt - 0.01, Math.sin(a) * d, 0, a, 0, 1, 0.5, 1.6); } },
  };
  for (const l of layers) L[l]();
}
function pizzaSlice(g0, tops) {
  const th = 0.72, R = 2.2, g = new THREE.Group(); g.rotation.y = Math.PI / 2 + th / 2 + 0.55; g0.add(g);   // tip faces the camera
  g0.userData.frame = { pitch: 0.8, pad: 0.82, yaw: 0.55 };
  put(g, slab(wedgeShape(R, th), 0.08, 0.03), M(0xe8b06a, { r: 0.7 }));
  put(g, slab(wedgeShape(R - 0.1, th), 0.04, 0.02), M(0xffd25e, { r: 0.45 }), 0, 0.1, 0);
  put(g, tor(R - 0.02, 0.16, th, 12, 32), M(C.crust, { r: 0.7 }), 0, 0.14, 0, -Math.PI / 2);
  for (const [kind, n] of tops) for (let i = 0; i < n; i++) {
    const a = rr(0.12, th - 0.12), d = rr(0.55, R - 0.4), x = Math.cos(a) * d, z = -Math.sin(a) * d;
    if (kind === 'pep') put(g, cyl(0.2, 0.2, 0.04, 24), M(0xc1121f, { r: 0.4 }), x, 0.17, z);
    if (kind === 'mush') put(g, sph(0.16, 16, 8, 0, Math.PI), M(0xe9dcc9), x, 0.16, z, -Math.PI / 2, rnd() * 3, 0, 1, 1, 0.3);
    if (kind === 'olive') put(g, tor(0.08, 0.04, Math.PI * 2, 8, 16), M(0x1b1b1b, { r: 0.2 }), x, 0.17, z, Math.PI / 2);
    if (kind === 'basil') leaf(g, x, 0.17, z, 0.18, 0x2d8a34, rnd() * 3);
    if (kind === 'mozz') put(g, lumpy(sph(0.17, 16, 10), 0.08), M(0xfffbf0), x, 0.15, z, 0, 0, 0, 1, 0.3, 1);
    if (kind === 'chick') put(g, lumpy(sph(0.13, 12, 8), 0.12), M(0x9c5a2a, { r: 0.5 }), x, 0.17, z, 0, 0, 0, 1, 0.6, 1);
    if (kind === 'bbq') put(g, tor(0.2, 0.025, 3, 6, 16), M(0x5a1e0e, { r: 0.3 }), x, 0.15, z, Math.PI / 2, 0, rnd() * 6);
  }
  put(g, cap(0.05, 0.12, 8), M(0xffd25e, { r: 0.45 }), 0.25, 0.04, -0.09);    // cheese drip near the tip
}
function sandwichHalf(g, x, z, ry, tilt = 0) {
  const k = new THREE.Group(); k.position.set(x, 0, z); k.rotation.set(0, ry, tilt); g.add(k);
  const s = 1.3, sh = triShape(s); let y = 0;
  const layer = (col, hgt, inset = 0, r = 0.6) => { const geo = slab(triShape(s - inset), hgt, 0.015); put(k, geo, M(col, { r }), inset * 0.3, y, -inset * 0.3); y += hgt + 0.03; };
  layer(0xfff1d6, 0.2); layer(C.lettuce, 0.03, -0.08, 0.5); layer(0xff9aa2, 0.06); layer(C.cheese, 0.04, -0.04, 0.4); layer(C.tomato, 0.05, 0.08, 0.35); layer(0xfff1d6, 0.2);
  void sh;
}
const SAVOURY = {
  burger: (g) => burgerStack(g, ['bun0', 'patty', 'cheese', 'tomato', 'lettuce', 'bun1']),
  cheeseburger: (g) => burgerStack(g, ['bun0', 'patty', 'cheese', 'patty', 'cheese', 'onion', 'lettuce', 'bun1']),
  chicken_burger: (g) => burgerStack(g, ['bun0', 'lettuce', 'chicken', 'tomato', 'bun1']),
  fries: (g) => {
    const geo = cyl(0.62, 0.44, 1.05, 4, true); put(g, geo, M(0xe63946, { r: 0.45, ds: true }), 0, 0.52, 0, 0, Math.PI / 4, 0, 1, 1, 0.65);
    put(g, tor(0.18, 0.05, Math.PI, 8, 16), M(0xffd34e), 0, 0.6, 0.31, 0, 0, 0); put(g, tor(0.18, 0.05, Math.PI, 8, 16), M(0xffd34e), 0.2, 0.6, 0.31, 0, 0, 0);
    for (let i = 0; i < 22; i++) put(g, box(0.09, rr(0.75, 1.05), 0.09), M(0xffcf4a, { r: 0.55 }), rr(-0.36, 0.36), rr(0.85, 1.05), rr(-0.2, 0.2), rr(-0.25, 0.25), rnd(), rr(-0.25, 0.25));
  },
  hotdog: (g) => {
    for (const z of [-0.22, 0.22]) put(g, cap(0.24, 1.5), M(C.bun, { r: 0.5 }), 0, 0.24, z, 0, 0, Math.PI / 2, 1, 1, 1);
    put(g, cap(0.17, 1.85), M(0xb5452a, { r: 0.3 }), 0, 0.4, 0, 0, 0, Math.PI / 2);
    const pts = []; for (let i = 0; i <= 12; i++) pts.push([-0.85 + i * 0.142, 0.57, (i % 2 ? 0.09 : -0.09)]);
    put(g, tube(pts, 0.035), M(0xffd60a, { r: 0.3 }));
  },
  onionrings: (g) => {
    put(g, box(1.6, 0.25, 1.1), M(0xffffff, { map: stripes('#ff6b35', '#ffffff', 10), r: 0.5 }), 0, 0.12, 0);
    for (let i = 0; i < 6; i++) put(g, lumpy(tor(0.3, 0.1, Math.PI * 2, 12, 32), 0.08), M(0xd9a441, { r: 0.75 }), rr(-0.45, 0.45), 0.35 + (i % 3) * 0.12, rr(-0.25, 0.25), Math.PI / 2 + rr(-0.5, 0.5), 0, rr(-0.3, 0.3));
  },
  veggie: (g) => {
    const y = bowl(g, 1.1, 0x8fe3c4, 0x6cc644);
    for (let i = 0; i < 30; i++) { const a = rnd() * 6.28, d = Math.sqrt(rnd()) * 0.75; leaf(g, Math.cos(a) * d, y + rr(0.02, 0.15), Math.sin(a) * d, rr(0.18, 0.28), [0x6cc644, 0x4caf50, 0x9be15d, 0x7b2d8b][i % 4], rnd() * 3, rr(-0.5, 0.5)); }
    for (let i = 0; i < 5; i++) { const a = i * 1.25; put(g, sph(0.13), M(C.tomato, { r: 0.2 }), Math.cos(a) * 0.5, y + 0.2, Math.sin(a) * 0.5); }
    for (let i = 0; i < 3; i++) put(g, sph(0.22, 20, 10, 0, Math.PI), M(0x9ccc65), Math.cos(i * 2 + 1) * 0.3, y + 0.18, Math.sin(i * 2 + 1) * 0.3, -Math.PI / 2, i, 0, 1, 1, 0.4);
    for (let i = 0; i < 12; i++) put(g, box(0.07, 0.07, 0.07), M(0xffd60a, { r: 0.4 }), rr(-0.2, 0.2) - 0.3, y + 0.22, rr(-0.2, 0.2) + 0.2);
  },
  taco: (g) => {
    const geo = new THREE.PlaneGeometry(1.9, 1.9, 36, 36), p = geo.attributes.position, Rf = 0.42;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), v = p.getY(i), w = Math.sqrt(Math.max(0.02, 1 - (v / 0.95) ** 2)), ph = v / Rf; p.setXYZ(i, x * w, Rf * (1 - Math.cos(ph)), Rf * Math.sin(ph)); }
    geo.computeVertexNormals(); put(g, geo, M(0xf2c14e, { r: 0.6, ds: true }), 0, 0, 0);
    g.userData.frame = { yaw: 0.35, pitch: 0.3 };
    put(g, new THREE.CylinderGeometry(0.7, 0.7, 1.6, 32, 1, true, Math.PI, Math.PI), M(0xf2c14e, { r: 0.6, ds: true }), 0, 0.72, 0, 0, 0, Math.PI / 2);
    for (let i = 0; i < 18; i++) put(g, lumpy(sph(0.12, 10, 8), 0.12), M(0x7a3e1d, { r: 0.8 }), rr(-0.6, 0.6), rr(0.25, 0.55), rr(-0.18, 0.18));
    for (let i = 0; i < 16; i++) leaf(g, rr(-0.65, 0.65), rr(0.55, 0.75), rr(-0.18, 0.18), 0.14, 0x6cc644, rnd() * 3, rr(-1, 1));
    for (let i = 0; i < 10; i++) put(g, box(0.09, 0.09, 0.09), M(C.tomato, { r: 0.3 }), rr(-0.6, 0.6), 0.74, rr(-0.14, 0.14));
    for (let i = 0; i < 20; i++) put(g, box(0.25, 0.02, 0.03), M(C.cheese, { r: 0.4 }), rr(-0.6, 0.6), 0.79, rr(-0.14, 0.14), 0, rnd() * 3, 0);
  },
  nuggets: (g) => {
    put(g, box(1.2, 0.55, 0.8), M(0xffffff, { map: stripes('#ffd34e', '#ff6b35', 8), r: 0.5 }), 0, 0.27, -0.1);
    for (let i = 0; i < 7; i++) put(g, lumpy(sph(0.26, 18, 12), 0.1), M(0xd9a441, { r: 0.8 }), rr(-0.45, 0.45), 0.62 + (i % 2) * 0.1, rr(-0.35, 0.15), rnd(), rnd(), 0, 1, 0.55, 0.8);
    put(g, cyl(0.25, 0.2, 0.22, 24), M(0xffffff, { r: 0.3 }), 0.75, 0.11, 0.45); put(g, cyl(0.22, 0.22, 0.02, 24), M(0xc1121f, { r: 0.2 }), 0.75, 0.21, 0.45);
  },
  margherita: (g) => pizzaSlice(g, [['mozz', 6], ['basil', 4]]),
  pepperoni: (g) => pizzaSlice(g, [['pep', 8]]),
  fairpizza: (g) => pizzaSlice(g, [['pep', 6], ['olive', 3]]),
  mushroom_pizza: (g) => pizzaSlice(g, [['mush', 8], ['basil', 2]]),
  olive_pizza: (g) => pizzaSlice(g, [['olive', 12]]),
  bbq_pizza: (g) => pizzaSlice(g, [['chick', 9], ['bbq', 4], ['basil', 2]]),
  tomato_pasta: (g) => {
    const y = plate(g, 1.3);
    for (let i = 0; i < 26; i++) put(g, tor(rr(0.3, 0.75), 0.035, Math.PI * 2, 6, 40), M(0xf5d68a, { r: 0.45 }), rr(-0.1, 0.1), y + 0.12 + i * 0.012, rr(-0.1, 0.1), Math.PI / 2 + rr(-0.35, 0.35), rr(-0.3, 0.3), 0);
    put(g, lumpy(sph(0.42, 24, 14), 0.1), M(0xc81d25, { r: 0.35 }), 0, y + 0.42, 0, 0, 0, 0, 1, 0.4, 1);
    leaf(g, 0.1, y + 0.6, 0.05, 0.16, 0x2d8a34, 0.4, 0.3); leaf(g, -0.06, y + 0.6, -0.05, 0.14, 0x2d8a34, 2, -0.3);
  },
  mac_cheese: (g) => {
    const y = bowl(g, 1.05, 0x3a86ff, 0xffc93c);
    for (let i = 0; i < 46; i++) { const a = rnd() * 6.28, d = Math.sqrt(rnd()) * 0.72; put(g, tor(0.1, 0.045, Math.PI, 8, 12), M(0xffc23c, { r: 0.4 }), Math.cos(a) * d, y + rr(0.02, 0.16), Math.sin(a) * d, rnd() * 3, rnd() * 3, rnd() * 3); }
  },
  garlic_bread: (g) => {
    for (let i = 0; i < 3; i++) { const k = put(g, cyl(0.42, 0.42, 0.22, 28, false), M(0xfff1d6, { r: 0.8 }), -0.6 + i * 0.6, 0.3, i * 0.1, 0, 0.2, 0.5); k.material = [M(C.crust), M(0xf7d27a, { r: 0.6 }), M(0xf7d27a)];
      for (let j = 0; j < 8; j++) put(g, sph(0.03, 6, 4), M(0x2d8a34), -0.6 + i * 0.6 + rr(-0.2, 0.2) - 0.06, 0.42 + rr(-0.1, 0.1), i * 0.1 + rr(-0.2, 0.2)); }
  },
};

// ---------- bakery & sweets ----------
function cupcake(g, frost = C.pink, liner = 0x8ecae6) {
  put(g, new THREE.CylinderGeometry(0.55, 0.42, 0.62, 24, 1), M(liner, { r: 0.5, flat: true }), 0, 0.31, 0);
  put(g, lumpy(dome(0.6), 0.05), M(0xa0632f, { r: 0.8 }), 0, 0.6, 0, 0, 0, 0, 1, 0.6, 1);
  const y = whipped(g, 0.72, 0.42, 3, frost); sprinkles(g, 0.95, 0.3, 14); cherryTop(g, 0, y - 0.04, 0);
}
function cake(g, { base = 0xc99a6b, filling = C.cream, top = 0xe63946, th = 0.9 } = {}) {
  const R = 1.4; let y = 0;
  for (const [col, hgt] of [[base, 0.14], [filling, 0.5], [top, 0.1]]) { put(g, slab(wedgeShape(R, th), hgt, 0.01), M(col, { r: 0.65 }), 0, y, 0, 0, Math.PI / 2 + 0.3, 0); y += hgt + 0.02; }
  return y;
}
function donut(g, x = 0, y = 0, z = 0, icing = C.pink, s = 1) {
  const k = new THREE.Group(); k.position.set(x, y, z); k.scale.setScalar(s); g.add(k);
  put(k, tor(0.45, 0.25, Math.PI * 2, 20, 40), M(0xd9a066, { r: 0.7 }), 0, 0.25, 0, Math.PI / 2);
  put(k, tor(0.45, 0.24, Math.PI * 2, 20, 40), M(icing, { r: 0.35 }), 0, 0.31, 0, Math.PI / 2, 0, 0, 1, 1, 0.75);
  const sp = cap(0.018, 0.07, 6), cols = [0xffffff, 0x4cc9f0, 0xffd34e, 0x9b5de5];
  for (let i = 0; i < 26; i++) { const a = rnd() * 6.28, d = rr(0.3, 0.62); put(k, sp, M(cols[i % 4]), Math.cos(a) * d, 0.49, Math.sin(a) * d, Math.PI / 2, rnd() * 3, 0); }
}
function cookieDisc(g, x, y, z, rx = 0, rz = 0) {
  const k = new THREE.Group(); k.position.set(x, y, z); k.rotation.set(rx, 0, rz); g.add(k);
  put(k, lumpy(cyl(0.55, 0.58, 0.14, 32), 0.05), M(0xd9a066, { r: 0.85 }), 0, 0.07, 0);
  for (let i = 0; i < 9; i++) { const a = rnd() * 6.28, d = Math.sqrt(rnd()) * 0.42; put(k, sph(0.06, 8, 6), M(C.choc, { r: 0.5 }), Math.cos(a) * d, 0.14, Math.sin(a) * d, 0, 0, 0, 1, 0.6, 1); }
}
function cone(g, scoops) {
  put(g, new THREE.ConeGeometry(0.45, 1.4, 32), M(0xffffff, { map: coneTex(), r: 0.8 }), 0, 0.7, 0, Math.PI, 0, 0);
  put(g, tor(0.45, 0.06), M(0xd99a4f, { r: 0.8 }), 0, 1.4, 0, Math.PI / 2);
  scoops.forEach((c, i) => scoop(g, 0, 1.68 + i * 0.6, 0, c, 0.46 - i * 0.03));
  return 1.68 + (scoops.length - 1) * 0.6 + 0.4;
}
function cupDessert(g, { glass = false } = {}) {
  if (glass) { put(g, lathe([[0, 0], [0.4, 0], [0.4, 0.04], [0.06, 0.1], [0.06, 0.4], [0.3, 0.5], [0.6, 1.0], [0.62, 1.05], [0.58, 1.05], [0, 0.55]]), M(C.glass, { o: 0.4, r: 0.05 })); return 1.0; }
  put(g, cyl(0.62, 0.45, 0.7, 40), M(0xffffff, { map: stripes('#ff9ec7', '#ffffff', 12), r: 0.45 }), 0, 0.35, 0); return 0.7;
}
const SWEETS = {
  croissant: (g) => { for (let i = -3; i <= 3; i++) { const a = i * 0.32, s = 1 - Math.abs(i) * 0.17; put(g, sph(0.42 * s, 24, 16), M(i % 2 ? 0xe7a54a : 0xd48c35, { r: 0.55 }), Math.sin(a) * 1.0, 0.3 * s, Math.cos(a) * 1.0 - 1.0, 0, a, 0, 0.75, 0.85, 1); } },
  muffin: (g) => cupcake(g, C.pink, 0x8ecae6),
  cookie: (g) => { cookieDisc(g, 0, 0, 0); cookieDisc(g, 0.4, 0.1, 0.4, 0.4, 0.2); },
  cookies: (g) => { for (let i = 0; i < 3; i++) cookieDisc(g, rr(-0.04, 0.04), i * 0.15, rr(-0.04, 0.04)); cookieDisc(g, 0.7, 0.3, 0.2, 0, 1.1); },
  sandwich_cafe: (g) => { sandwichHalf(g, -0.3, 0.3, 0); sandwichHalf(g, 0.55, -0.2, Math.PI * 0.85, 0.15); },
  sandwich: (g) => { sandwichHalf(g, -0.3, 0.3, 0.3); sandwichHalf(g, 0.55, -0.2, Math.PI * 0.9, 0.1); },
  cheesecake: (g) => { plate(g, 1.5); const y = cake(g, { base: 0xc99a6b, filling: 0xfff3d6, top: 0xe63946 }) + 0.08; put(g, sph(0.2, 20, 14), M(0xe63946, { r: 0.3 }), 0.45, y + 0.12, -0.2, 0, 0, 0, 1, 1.25, 1); leaf(g, 0.45, y + 0.38, -0.2, 0.1, 0x4caf50); },
  tiramisu: (g) => { plate(g, 1.5); const y = cake(g, { base: 0x8b5a2b, filling: 0xf6e7c8, top: 0x5c3317 }) + 0.08; whipped(g, y, 0.2, 2); },
  bagel: (g) => {
    put(g, tor(0.55, 0.3, Math.PI * 2, 20, 40), M(0xd48c35, { r: 0.55 }), 0, 0.3, 0, Math.PI / 2, 0, 0, 1, 1, 0.8);
    put(g, tor(0.58, 0.28, Math.PI * 2, 20, 40), M(0xfffbf0, { r: 0.7 }), 0, 0.44, 0, Math.PI / 2, 0, 0, 1, 1, 0.25);
    for (let i = 0; i < 30; i++) { const a = rnd() * 6.28, d = rr(0.35, 0.75); put(g, sph(0.03, 6, 4), M(i % 3 ? 0xfff3d1 : 0x222222), Math.cos(a) * d, 0.53, Math.sin(a) * d, 0, a, 0, 1, 0.5, 1.6); }
  },
  pancakes: (g) => {
    const y0 = plate(g, 1.3, 0xffffff);
    for (let i = 0; i < 4; i++) put(g, cyl(0.85, 0.88, 0.16, 40), M(0xe3a25a, { r: 0.7 }), rr(-0.03, 0.03), y0 + 0.08 + i * 0.17, rr(-0.03, 0.03));
    const y = y0 + 0.7; put(g, cyl(0.82, 0.82, 0.03, 40), M(0x9c4f12, { r: 0.1 }), 0, y, 0);
    for (let i = 0; i < 6; i++) { const a = i * 1.05; put(g, cap(0.05, rr(0.1, 0.3), 8), M(0x9c4f12, { r: 0.1 }), Math.cos(a) * 0.85, y - 0.15, Math.sin(a) * 0.85); }
    put(g, box(0.28, 0.16, 0.28), M(0xfff1a8, { r: 0.4 }), 0, y + 0.1, 0, 0, 0.5, 0);
    for (let i = 0; i < 7; i++) put(g, sph(0.08), M(0x3a3a8a, { r: 0.3 }), rr(-0.5, 0.5), y + 0.06, rr(-0.5, 0.5));
  },
  donut: (g) => donut(g, 0, 0, 0, C.pink, 1.3),
  cotton: (g) => { put(g, new THREE.ConeGeometry(0.12, 1.2, 16), M(0xffffff, { map: stripes('#ff9ec7', '#ffffff', 6) }), 0, 0.6, 0, Math.PI, 0, 0); for (let i = 0; i < 26; i++) put(g, lumpy(sph(rr(0.28, 0.42), 16, 12), 0.1), M([0xffb3d9, 0xffc8e6, 0xffa6d0][i % 3], { r: 0.95 }), rr(-0.4, 0.4), rr(1.3, 2.1), rr(-0.4, 0.4)); },
  popcorn: (g) => {
    put(g, cyl(0.62, 0.45, 1.2, 40, true), M(0xffffff, { map: stripes('#e63946', '#ffffff', 12), r: 0.5, ds: true }), 0, 0.6, 0);
    for (let i = 0; i < 70; i++) { const a = rnd() * 6.28, d = Math.sqrt(rnd()) * 0.55; put(g, new THREE.IcosahedronGeometry(rr(0.09, 0.14), 1), M(i % 5 ? 0xfff6dd : 0xffd86b, { r: 0.9, flat: true }), Math.cos(a) * d, 1.15 + rr(0, 0.35) * (1 - d), Math.sin(a) * d, rnd() * 3, rnd() * 3, 0); }
  },
  waffle: (g) => {
    const y0 = plate(g, 1.25);
    put(g, box(1.4, 0.2, 1.4), M(0xffffff, { map: waffleTex(), r: 0.6 }), 0, y0 + 0.1, 0, 0, 0.3, 0);
    whipped(g, y0 + 0.2, 0.25, 2); for (let i = 0; i < 3; i++) put(g, sph(0.15), M(0xe63946, { r: 0.3 }), Math.cos(i * 2) * 0.45, y0 + 0.3, Math.sin(i * 2) * 0.45, 0, 0, 0, 1, 1.2, 1);
  },
  pretzel: (g) => {
    const pts = [[0, 0, -0.9], [-0.7, 0, -0.6], [-0.85, 0, 0.1], [-0.4, 0, 0.6], [0.15, 0.05, 0.05], [0.5, 0.1, -0.55], [0.15, 0.15, -0.55], [-0.5, 0.05, 0.05], [-0.15, 0, 0.6], [0.4, 0, 0.6], [0.85, 0, 0.1], [0.7, 0, -0.6], [0, 0, -0.9]];
    put(g, tube(pts, 0.17, true, 120), M(0x8b4513, { r: 0.25 }), 0, 0.2, 0);
    for (let i = 0; i < 30; i++) { const p = pts[i % 12]; put(g, box(0.05, 0.05, 0.05), M(0xffffff, { r: 0.2 }), p[0] + rr(-0.1, 0.1), 0.37, p[2] + rr(-0.1, 0.1), rnd(), rnd(), 0); }
  },
  candy_apple: (g) => { put(g, sph(0.6, 36, 24), M(0xd00000, { r: 0.08 }), 0, 0.58, 0, 0, 0, 0, 1, 0.92, 1); put(g, cyl(0.62, 0.7, 0.1, 32), M(0xb00000, { r: 0.08 }), 0, 0.05, 0); put(g, cyl(0.04, 0.04, 1.2, 10), M(0xd9b38c), 0, 1.4, 0); },
  churros: (g) => {
    put(g, cyl(0.38, 0.3, 0.6, 32), M(0xffffff, { map: stripes('#ff5c8a', '#ffffff', 10), r: 0.5 }), 0, 0.3, 0);
    for (let i = 0; i < 4; i++) put(g, new THREE.CylinderGeometry(0.09, 0.09, 1.3, 8), M(0xc98a3a, { r: 0.8, flat: true }), rr(-0.15, 0.15), 0.85, rr(-0.15, 0.15), rr(-0.25, 0.25), 0, rr(-0.25, 0.25));
    put(g, cyl(0.2, 0.17, 0.2, 24), M(0xffffff), 0.6, 0.1, 0.3); put(g, cyl(0.18, 0.18, 0.02, 24), M(C.choc, { r: 0.15 }), 0.6, 0.2, 0.3);
  },
  // ice cream
  vanilla: (g) => cone(g, [0xfff3d6]),
  strawberry_cone: (g) => { const y = cone(g, [0xffa3c4]); put(g, sph(0.15), M(0xe63946, { r: 0.3 }), 0.1, y - 0.1, 0.1, 0, 0, 0, 1, 1.2, 1); },
  fairice: (g) => { cone(g, [0xfff3d6]); sprinkles(g, 2.05, 0.25, 16); },
  triple_cone: (g) => { const y = cone(g, [0xffa3c4, 0x6b3e26, 0x9be7c4]); cherryTop(g, 0, y - 0.05, 0); },
  choco: (g) => { const y = cupDessert(g); scoop(g, -0.18, y + 0.2, 0, 0x6b3e26, 0.36); scoop(g, 0.2, y + 0.22, 0.05, 0x4a2a17, 0.34); put(g, new THREE.ConeGeometry(0.05, 0.6, 8), M(0x7b4a2a), 0.3, y + 0.6, -0.1, 0.4, 0, -0.5); },
  sorbet: (g) => { const y = cupDessert(g); scoop(g, -0.15, y + 0.2, 0, 0xffa94d, 0.36); scoop(g, 0.2, y + 0.24, 0, 0xffc078, 0.32); leaf(g, 0.05, y + 0.55, 0, 0.13, 0x4caf50, 0.4, 0.4); },
  sundae: (g) => { const y = cupDessert(g, { glass: true }); scoop(g, -0.22, y + 0.15, 0, 0xffa3c4, 0.34); scoop(g, 0.22, y + 0.15, 0, 0x9be7c4, 0.34); scoop(g, 0, y + 0.45, 0, 0x6b3e26, 0.34); const t = whipped(g, y + 0.72, 0.25, 2); cherryTop(g, 0, t - 0.06, 0); put(g, box(0.1, 0.6, 0.18), M(0xe8b06a, { map: waffleTex() }), 0.3, y + 0.75, 0, 0, 0, -0.4); },
  banana_split: (g) => {
    put(g, lathe([[0, 0], [0.5, 0], [0.9, 0.3], [0.88, 0.32], [0, 0.18]]), M(C.glass, { o: 0.45, r: 0.05 }), 0, 0, 0, 0, 0, 0, 1.8, 1, 0.8);
    for (const z of [-0.35, 0.35]) put(g, tube([[-1.3, 0.35, z], [0, 0.25, z * 1.2], [1.3, 0.35, z]], 0.13), M(0xffe066, { r: 0.5 }));
    [[-0.55, 0xfff3d6], [0, 0xffa3c4], [0.55, 0x6b3e26]].forEach(([x, c]) => { scoop(g, x, 0.6, 0, c, 0.3); cherryTop(g, x, 0.9, 0); });
  },
  popsicle: (g) => { put(g, box(0.12, 0.9, 0.04), M(0xd9b38c), 0, 0.45, 0); [0xff5c8a, 0xffd34e, 0x4cc9f0].forEach((c, i) => put(g, new THREE.CapsuleGeometry(0.32, 0.2, 8, 20), M(c, { r: 0.3 }), 0, 1.05 + i * 0.42, 0, 0, 0, 0, 1, 0.62, 0.45)); },
};

// ---------- groceries ----------
function fruit(g, x, y, z, r, col, { s = [1, 0.92, 1], stem = true, leafCol = 0x4caf50 } = {}) {
  put(g, sph(r, 32, 22), M(col, { r: 0.35 }), x, y + r * s[1], z, 0, 0, 0, ...s);
  if (stem) { put(g, cyl(0.02, 0.025, r * 0.4, 6), M(0x6b4423), x, y + r * s[1] * 2, z, 0, 0, 0.2); leaf(g, x + r * 0.25, y + r * s[1] * 2 + 0.02, z, r * 0.4, leafCol, 0.5, 0.4); }
}
function basket(g, r = 0.9, col = 0x4caf50) { put(g, cyl(r, r * 0.8, 0.45, 32, true), M(col, { r: 0.6, ds: true, flat: true }), 0, 0.22, 0); put(g, cyl(r * 0.8, r * 0.8, 0.03, 32), M(col), 0, 0.02, 0); }
const GROCERY = {
  apple: (g) => { fruit(g, -0.3, 0, 0, 0.5, 0xd62828); fruit(g, 0.45, 0, 0.3, 0.45, 0x8ac926, { leafCol: 0x2d8a34 }); },
  candy_apple_alt: null,
  chips: (g) => {
    const lab = label('chips', '#ff8a3d', (c, w, h) => { c.fillStyle = '#ffd34e'; c.beginPath(); c.arc(w / 2, h * 0.5, 80, 0, 7); c.fill(); c.fillStyle = '#f2b134'; for (let i = 0; i < 5; i++) { c.beginPath(); c.ellipse(w / 2 + (i - 2) * 28, h * 0.5 + (i % 2) * 18, 26, 18, i, 0, 7); c.fill(); } c.fillStyle = '#e63946'; c.fillRect(0, 0, w, 40); c.fillRect(0, h - 40, w, 40); });
    put(g, lumpy(sph(0.7, 32, 24), 0.02), M(0xffffff, { map: lab, r: 0.25 }), 0, 0.75, 0, 0, 0, 0, 0.9, 1.1, 0.32);
    for (const y of [0.0, 1.5]) put(g, box(1.1, 0.12, 0.08), M(0xe63946, { r: 0.3 }), 0, y + 0.05, 0);
  },
  energybar: (g) => { put(g, box(1.5, 0.28, 0.55), M(0xffffff, { map: stripes('#7c5cff', '#9b7bff', 2), r: 0.25 }), 0, 0.14, 0); for (const x of [-0.8, 0.8]) put(g, box(0.12, 0.2, 0.6), M(0x5a3fd6, { r: 0.3, flat: true }), x, 0.14, 0); put(g, box(0.6, 0.01, 0.35), M(0xffd34e), 0, 0.285, 0); },
  banana_bread: (g) => { put(g, cap(0.22, 2.0, 20), M(0xd48c35, { r: 0.6 }), 0, 0.22, 0, 0, 0, Math.PI / 2); for (let i = -2; i <= 2; i++) put(g, cap(0.04, 0.22, 6), M(0xf2c878), i * 0.38, 0.42, 0, 0.6, 0, Math.PI / 2 + 0.5); },
  bread: (g) => {
    const sh = new THREE.Shape(); sh.moveTo(-0.5, 0); sh.lineTo(0.5, 0); sh.lineTo(0.5, 0.6); sh.absarc(0, 0.6, 0.5, 0, Math.PI, false); sh.lineTo(-0.5, 0);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 1.3, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04 }); put(g, geo, M(0xc98a3a, { r: 0.6 }), 0, 0, -0.6);
    for (let i = 0; i < 2; i++) put(g, new THREE.ExtrudeGeometry(sh, { depth: 0.1, bevelEnabled: false }), [M(0xfff1d6, { r: 0.9 }), M(0xc98a3a)], 0.35 + i * 0.2, 0.0, 0.9 + i * 0.12, -0.2 - i * 0.2, 0, 0);
  },
  water: DRINKS.water, juice: DRINKS.juice, milk: DRINKS.milk,
  cheese: (g) => { const k = new THREE.Group(); k.rotation.y = 1.6; g.add(k); put(k, slab(wedgeShape(1.3, 0.8), 0.6, 0.02), M(0xffc93c, { r: 0.45 })); for (let i = 0; i < 11; i++) { const a = rr(0.08, 0.72), d = rr(0.35, 1.25), side = i % 3; const x = side === 0 ? Math.cos(a) * 1.31 : Math.cos(a) * d, z = side === 0 ? -Math.sin(a) * 1.31 : -Math.sin(a) * d; put(k, sph(rr(0.06, 0.11), 12, 8), M(0xd9971a, { r: 0.7 }), x, side === 0 ? rr(0.12, 0.5) : 0.62, z, 0, 0, 0, 1, side === 0 ? 1 : 0.25, 1); } },
  strawberry: (g) => { basket(g, 0.85, 0x4caf50); for (let i = 0; i < 9; i++) { const a = i * 0.7, d = i ? 0.45 : 0; const x = Math.cos(a) * d, z = Math.sin(a) * d, y = 0.45 + (i ? 0 : 0.2); put(g, sph(0.24, 20, 14), M(0xe63946, { r: 0.3 }), x, y, z, Math.PI, 0, 0, 1, 1.25, 1); for (let j = 0; j < 4; j++) leaf(g, x + Math.cos(j * 1.57) * 0.08, y + 0.28, z + Math.sin(j * 1.57) * 0.08, 0.1, 0x2d8a34, j * 1.57, 0.4); } },
  mango: (g) => { put(g, sph(0.6, 32, 22), M(0xffa62b, { r: 0.35 }), 0, 0.5, 0, 0, 0, 0.3, 1.1, 0.85, 0.85); put(g, sph(0.55, 32, 22, 0, Math.PI), M(0xe63946, { r: 0.35 }), 0.02, 0.52, 0, 0, 0, 0.3, 1.1, 0.85, 0.86); leaf(g, 0.55, 0.9, 0, 0.25, 0x2d8a34, 0, 0.5); },
  tomato: (g) => { for (const [x, z, r] of [[-0.35, 0, 0.42], [0.4, 0.15, 0.38], [0.05, 0.5, 0.34]]) { fruit(g, x, 0, z, r, 0xe63946, { s: [1, 0.85, 1], stem: false }); for (let j = 0; j < 5; j++) leaf(g, x + Math.cos(j * 1.26) * 0.1, r * 1.7, z + Math.sin(j * 1.26) * 0.1, 0.1, 0x2d8a34, -j * 1.26, 0); } },
  petfood: (g) => { const y = bowl(g, 1, 0xe63946); for (let i = 0; i < 44; i++) { const a = rnd() * 6.28, d = Math.sqrt(rnd()) * 0.75; put(g, new THREE.IcosahedronGeometry(0.08, 0), M([0x8b5a2b, 0xa0522d, 0x6b3e26][i % 3], { r: 0.8, flat: true }), Math.cos(a) * d, y + rr(0, 0.14), Math.sin(a) * d, rnd(), rnd(), 0); } bone(g, 0.2, y + 0.22, 0, 1, 0xf3d9a4, 0.5); },
  eggs: (g) => { put(g, box(1.6, 0.25, 1.0), M(0xc9b28a, { r: 0.9 }), 0, 0.12, 0); for (let i = 0; i < 6; i++) put(g, sph(0.2, 20, 16), M(i % 2 ? 0xfff6e6 : 0xf3d2a8, { r: 0.5 }), -0.5 + (i % 3) * 0.5, 0.4, i < 3 ? -0.22 : 0.22, 0, 0, 0, 1, 1.28, 1); },
  carrot: (g) => { for (let i = 0; i < 3; i++) { const z = (i - 1) * 0.35; put(g, new THREE.ConeGeometry(0.16, 1.3, 16), M(0xff7f11, { r: 0.6 }), 0, 0.17, z, 0, 0, Math.PI / 2 + 0.05 * i); for (let j = 0; j < 3; j++) put(g, new THREE.ConeGeometry(0.04, 0.6, 6), M(0x4caf50), -0.85, 0.25, z, 0, 0, Math.PI / 2 + (j - 1) * 0.4); } },
  watermelon: (g) => {
    const sh = new THREE.Shape(); sh.absarc(0, 0, 1, 0, Math.PI, false); sh.lineTo(1, 0);
    put(g, new THREE.ExtrudeGeometry(sh, { depth: 0.3, bevelEnabled: false, curveSegments: 32 }), [M(0xff4d6d, { r: 0.6 }), M(0x2d8a34)], 0, 0.05, -0.15);
    put(g, new THREE.CylinderGeometry(1.0, 1.0, 0.3, 40, 1, true, -Math.PI / 2, Math.PI), M(0x2d8a34, { ds: true }), 0, 0.05, 0, Math.PI / 2, 0, 0);
    put(g, tor(0.93, 0.04, Math.PI, 8, 40), M(0xf3ffe0), 0, 0.05, 0.155);
    for (let i = 0; i < 10; i++) { const a = rr(0.3, 2.8), d = rr(0.35, 0.75); put(g, sph(0.035, 8, 6), M(0x1b1b1b), Math.cos(a) * d, 0.05 + Math.sin(a) * d, 0.16, 0, 0, a, 1.6, 1, 0.5); }
  },
  cereal: (g) => {
    const lab = label('cereal', '#ffd34e', (c, w, h) => { c.fillStyle = '#ff5c8a'; c.fillRect(0, 0, w, 60); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(w / 2, h * 0.62, 70, 0, 7); c.fill(); const cols = ['#ff5c8a', '#4cc9f0', '#9b5de5', '#ff8a3d']; for (let i = 0; i < 8; i++) { c.strokeStyle = cols[i % 4]; c.lineWidth = 10; c.beginPath(); c.arc(w / 2 + Math.cos(i) * 40, h * 0.62 + Math.sin(i * 2) * 35, 13, 0, 7); c.stroke(); } });
    put(g, box(1.0, 1.4, 0.35), [M(0xffd34e), M(0xffd34e), M(0xff5c8a), M(0xffd34e), M(0xffffff, { map: lab, r: 0.4 }), M(0xffffff, { map: lab })], -0.75, 0.7, -0.55, 0, 0.35, 0);
    const y = bowl(g, 0.7, 0x4cc9f0, 0xfdfdf8); const cols = [0xff5c8a, 0x4cc9f0, 0x9b5de5, 0xff8a3d, 0xffd34e];
    for (let i = 0; i < 22; i++) { const a = rnd() * 6.28, d = Math.sqrt(rnd()) * 0.48; put(g, tor(0.06, 0.03, Math.PI * 2, 6, 14), M(cols[i % 5], { r: 0.6 }), Math.cos(a) * d, y * 0.7 + 0.04, Math.sin(a) * d, Math.PI / 2 + rr(-0.5, 0.5), 0, 0, 1, 1, 1); }
  },
  avocado: (g) => { for (const [x, ry] of [[-0.5, 0.5], [0.5, -0.4]]) { const k = new THREE.Group(); k.position.set(x, 0, 0); k.rotation.set(0, ry, x > 0 ? 0.25 : 0); g.add(k); put(k, new THREE.SphereGeometry(0.5, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), M(0x2f4f1f, { r: 0.8 }), 0, 0.42, 0, Math.PI, 0, 0, 0.8, 0.8, 1.15); put(k, cyl(0.38, 0.4, 0.03, 32), M(0xc5e17a, { r: 0.5 }), 0, 0.42, 0, 0, 0, 0, 1, 1, 1.4); put(k, cyl(0.3, 0.3, 0.035, 32), M(0xe9f5a0, { r: 0.5 }), 0, 0.43, 0, 0, 0, 0, 1, 1, 1.4); } put(g, sph(0.19), M(0x7a4a2a, { r: 0.35 }), -0.5, 0.45, 0.05, 0, 0, 0, 1, 0.75, 1.1); },
  grapes: (g) => { let i = 0; for (let row = 0; row < 5; row++) for (let k = 0; k <= 4 - row; k++) { const a = k * 1.3 + row, d = (4 - row) * 0.09; put(g, sph(0.16, 18, 12), M(i++ % 3 ? 0x7b2cbf : 0x9d4edd, { r: 0.25 }), Math.cos(a) * d, 0.18 + row * 0.25, Math.sin(a) * d); } put(g, cyl(0.025, 0.025, 0.4, 6), M(0x6b4423), 0, 1.45, 0, 0, 0, 0.3); leaf(g, 0.2, 1.45, 0, 0.3, 0x4caf50, 0, 0.4); },
  banana: (g) => { for (let i = 0; i < 3; i++) { const z = (i - 1) * 0.28; put(g, tube([[-0.9, 0.55, z], [-0.4, 0.2, z * 1.1], [0.4, 0.2, z * 1.1], [0.9, 0.55, z]], 0.16, false, 40), M(0xf9c80e, { r: 0.5 }), 0, 0.05 * i, 0); for (const sx of [-1, 1]) put(g, sph(0.06, 8, 6), M(0x4a3218), sx * 0.98, 0.62 + 0.05 * i, z * 1.0); } put(g, cyl(0.07, 0.07, 0.2, 8), M(0x6b4423), -0.95, 0.65, 0); },
  orange: (g) => { fruit(g, -0.3, 0, 0, 0.5, 0xff8c1a); put(g, cyl(0.42, 0.42, 0.14, 32), [M(0xff8c1a), M(0xffb347, { r: 0.5 }), M(0xffb347)], 0.6, 0.42, 0.3, Math.PI / 2 - 0.5, 0, 0); for (let j = 0; j < 8; j++) put(g, box(0.02, 0.01, 0.38), M(0xfff0d0), 0.6, 0.42, 0.3, Math.PI / 2 - 0.5, 0, j * 0.39).position.add(new THREE.Vector3(0, 0.035, 0.06)); },
  donut_box: (g) => { put(g, box(1.8, 0.3, 1.8), M(0xff9ec7, { r: 0.6 }), 0, 0.15, 0); put(g, box(1.8, 1.0, 0.04), M(0xff9ec7, { r: 0.6 }), 0, 0.75, -0.9, -0.4, 0, 0); [[C.pink, -0.42, -0.42], [0x6b3e26, 0.42, -0.42], [0xfff3d6, -0.42, 0.42], [0x9be7c4, 0.42, 0.42]].forEach(([c, x, z]) => donut(g, x, 0.2, z, c, 0.75)); },
};

// ---------- pet supplies ----------
const PET = {
  petfood: GROCERY.petfood,
  petfood_gourmet: (g) => { const y = plate(g, 1.2, 0xffd6e0); put(g, lumpy(cap(0.32, 0.6), 0.04), M(0x8b4513, { r: 0.45 }), 0, y + 0.3, 0, 0, 0.4, Math.PI / 2 - 0.1); put(g, cyl(0.06, 0.06, 0.5, 10), M(0xfff3e0), 0.65, y + 0.36, 0.25, 0, 0.4, Math.PI / 2 - 0.1); for (const s of [-1, 1]) put(g, sph(0.09), M(0xfff3e0), 0.9, y + 0.38, 0.35 + s * 0.06); leaf(g, -0.6, y + 0.1, 0.4, 0.2, 0x4caf50, 0.5); },
  pettreat: (g) => { bone(g, 0, 0.12, 0, 1.6, 0xe8c07a, 0.3); bone(g, 0.3, 0.32, 0.4, 1.4, 0xd99a4f, -0.6); bone(g, -0.4, 0.12, 0.6, 1.4, 0xffb3c7, 1.2); },
  petcake: (g) => { put(g, cyl(0.8, 0.8, 0.6, 40), M(0xffc2d6, { r: 0.55 }), 0, 0.3, 0); put(g, cyl(0.82, 0.82, 0.1, 40), M(0xffffff, { r: 0.4 }), 0, 0.63, 0); for (let i = 0; i < 10; i++) { const a = i * 0.63; put(g, cap(0.07, rr(0.08, 0.2), 8), M(0xffffff, { r: 0.4 }), Math.cos(a) * 0.8, 0.5, Math.sin(a) * 0.8); } bone(g, 0, 0.72, 0, 1.1, 0xe8c07a); put(g, cyl(0.04, 0.04, 0.4, 10), M(0xffffff, { map: stripes('#4cc9f0', '#ffffff', 4) }), 0.4, 0.9, 0); put(g, sph(0.06), M(0xffc300, { r: 0.2 }), 0.4, 1.14, 0, 0, 0, 0, 1, 1.6, 1); },
  pettoy: (g) => { put(g, sph(0.6, 40, 28), M(0xd4f53c, { r: 0.95 }), 0, 0.6, 0); put(g, tor(0.6, 0.035, Math.PI * 2, 8, 64), M(0xffffff), 0, 0.6, 0, 0.6, 0, 0.3); put(g, tor(0.6, 0.035, Math.PI * 2, 8, 64), M(0xffffff), 0, 0.6, 0, -0.6, 0, -0.3, 0.98, 0.98, 0.98); },
  petfrisbee: (g) => { put(g, lathe([[0, 0.14], [0.9, 0.1], [1.0, 0.02], [1.02, 0], [0.95, 0], [0.88, 0.06], [0, 0.1]]), M(0xff5c8a, { r: 0.3 }), 0, 0.2, 0, 0.25, 0, 0.1); put(g, tor(0.6, 0.02), M(0xffffff), 0, 0.33, 0.13, Math.PI / 2 + 0.25, 0, 0.1); },
  petwand: (g) => { put(g, cyl(0.03, 0.03, 1.8, 8), M(0x9b5de5), 0, 0.9, 0, 0, 0, -0.5); put(g, cyl(0.006, 0.006, 0.7, 4), M(0xffffff), 0.78, 1.25, 0, 0, 0, 0.2); [0xff5c8a, 0x4cc9f0, 0xffd34e].forEach((c, i) => leaf(g, 0.85 + (i - 1) * 0.08, 0.75, 0, 0.3, c, 0, Math.PI / 2 + (i - 1) * 0.4)); put(g, new THREE.OctahedronGeometry(0.15), M(0xffd34e, { r: 0.2, m: 0.3 }), -0.45, 1.75, 0); },
  petbrush: (g) => { put(g, cap(0.12, 1.0), M(0x4cc9f0, { r: 0.35 }), -0.6, 0.15, 0, 0, 0, Math.PI / 2); put(g, box(0.8, 0.16, 0.55), M(0x4cc9f0, { r: 0.35 }), 0.35, 0.15, 0); const bg = cyl(0.015, 0.015, 0.18, 4); for (let x = 0; x < 7; x++) for (let z = 0; z < 5; z++) put(g, bg, M(0xffffff), 0.05 + x * 0.1, 0.3, -0.2 + z * 0.1); },
  eggblanket: (g) => { put(g, lathe([[0, 0], [0.8, 0], [1.0, 0.5], [0.96, 0.52], [0.76, 0.06], [0, 0.06]]), M(0xc68b59, { r: 0.9, flat: true })); put(g, lumpy(sph(0.85, 32, 20), 0.05), M(0xffb3d9, { r: 0.95 }), 0, 0.45, 0, 0, 0, 0, 1, 0.3, 1); put(g, sph(0.35, 24, 18), M(0xfff1c1, { r: 0.4 }), 0, 0.75, 0, 0, 0, 0, 1, 1.3, 1); for (let i = 0; i < 6; i++) put(g, sph(0.05, 8, 6), M(0x9b5de5), Math.cos(i) * 0.2, 0.75 + Math.sin(i * 2) * 0.25, 0.3 + Math.abs(Math.sin(i)) * 0.03); },
  eggvitamins: (g) => { put(g, cyl(0.4, 0.4, 0.9, 32), M(0xffffff, { r: 0.3 }), 0, 0.45, 0); put(g, cyl(0.405, 0.405, 0.4, 32, true), M(0xffffff, { map: stripes('#9b5de5', '#c3b1ff', 2), ds: true }), 0, 0.45, 0); put(g, cyl(0.42, 0.42, 0.22, 32), M(0xff5c8a, { r: 0.3 }), 0, 1.0, 0); for (let i = 0; i < 4; i++) { const k = new THREE.Group(); k.position.set(0.7 + (i % 2) * 0.25, 0.08, -0.3 + i * 0.22); k.rotation.y = i; g.add(k); put(k, sph(0.08, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), M(0xff5c8a), 0.1, 0, 0, 0, 0, -Math.PI / 2); put(k, cyl(0.08, 0.08, 0.2, 12), M(0xffffff), 0, 0, 0, 0, 0, Math.PI / 2); put(k, sph(0.08, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), M(0xffffff), -0.1, 0, 0, 0, 0, Math.PI / 2); } },
  donut: SWEETS.donut,
};

const ALL = { ...GROCERY, ...SAVOURY, ...SWEETS, ...DRINKS, ...PET };
for (const k of Object.keys(ALL)) if (!ALL[k]) delete ALL[k];
// dishes of the other worlds share the models of dishes that look alike
export const FOOD_ALIAS = { taro_ramen: 'tomato_pasta', tamago_sushi: 'onionrings', onigiri: 'sandwich_cafe', takoyaki: 'nuggets', sakura_mochi: 'strawberry_cone', matcha_latte: 'latte', coconut_shake: 'burger_shake', fruit_bowl: 'veggie', fish_taco: 'taco', sun_pizza: 'olive_pizza', island_pop: 'popsicle', lava_burger: 'cheeseburger', magma_pizza: 'pepperoni', ember_wings: 'nuggets', volcano_cake: 'muffin', fire_tea: 'tea', palace_noodles: 'tomato_pasta', jasmine_tea: 'tea', rose_cake: 'cheesecake', honey_cookies: 'cookie', silk_dumplings: 'onionrings', neon_boba: 'bubbletea', metro_dog: 'hotdog', sky_waffle: 'waffle', plane_meal: 'mac_cheese', captain_pasta: 'tomato_pasta', sea_burger: 'chicken_burger', snow_cocoa: 'cocoa', forest_tea: 'tea', berry_pancakes: 'pancakes' };
for (const k in FOOD_ALIAS) ALL[k] = ALL[FOOD_ALIAS[k]];
export const hasFood = (id) => !!ALL[id] || !!dishOf(id);
// a dish made of a model and a flavour: the colourful parts take the colour of the fruit, and a few pieces of it lie beside the plate
const tinted = new Map(), hsl = {}, HUE = new THREE.Color();
function flavoured(d, id) {
  const g = buildFood(d.model); if (!g) return null; g.name = 'food:' + id; HUE.set(d.colour).getHSL(hsl); const { h, s, l } = hsl;
  const paint = (m) => { if (!m?.color) return m; const k = m.uuid + d.colour; if (!tinted.has(k)) { const q = {}; m.color.getHSL(q); const brown = q.h > 0.03 && q.h < 0.125 && q.l < 0.62, grey = q.s < 0.3; if (brown || grey || m.map) tinted.set(k, m); else { const n = m.clone(); n.color.setHSL(h, s * 0.9, l * 0.6 + q.l * 0.4); tinted.set(k, n); } } return tinted.get(k); };
  g.traverse((o) => { if (o.isMesh) o.material = Array.isArray(o.material) ? o.material.map(paint) : paint(o.material); });
  const b = new THREE.Box3().setFromObject(g), r = Math.min(1.5, Math.max(Math.abs(b.max.x), Math.abs(b.max.z), 0.5)), col = M(d.colour, { r: 0.4 }), dark = M(new THREE.Color(d.colour).multiplyScalar(0.72).getHex(), { r: 0.45 }), size = r * 0.17;
  for (let i = 0; i < 4; i++) { const a = 0.35 + i * 0.36, x = Math.cos(a) * r * 1.08, z = Math.sin(a) * r * 1.08; if (d.kind === 'v') put(g, new THREE.CylinderGeometry(size, size, size * 0.5, 18), i % 2 ? col : dark, x, size * 0.3, z, i * 0.4, i, 0.25); else put(g, sph(size, 18, 12), i % 2 ? col : dark, x, size * 0.9, z, 0, 0, 0, 1, 0.9, 1); }
  leaf(g, Math.cos(1.6) * r, 0.04, Math.sin(1.6) * r * 1.1, 0.26, 0x4caf50, 0.6);
  return g;
}
export function buildFood(id) {
  const made = ALL[id] ? null : dishOf(id); if (made) return flavoured(made, id);
  const f = ALL[id];
  if (!f) return null;
  seed = 1 + [...id].reduce((a, c) => a + c.charCodeAt(0) * 31, 7);
  const g = new THREE.Group(); g.name = 'food:' + id;
  f(g);
  return g;
}
export const FOOD_MODEL_IDS = Object.keys(ALL);
