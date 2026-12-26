// Lumora Mall: a real two-storey shopping mall interior. Glass-roofed atrium with a fountain, moving escalators,
// a glass elevator, ~30 separate stores (each opens its own catalog), a food court with fast-food chains,
// kiosks, a kids' play zone, a lounge and shoppers walking around. Same interface as buildInterior().
// Storeys: ground y=0, first floor y=5 (floor function registered with terrain.setInteriorGround, colliders
// and zones carry y0/y1 so each storey has its own walls and counters).
import { hangBags } from './roomtheme.js';
import { floorMat, floorGeo, wallMat, wallGeo, brandWall } from './roomstyle.js';
import * as THREE from 'three';
import { Lamp } from './lightrig.js';
import { toon, basic, mesh, textTexture, createBatch, isLow, disposeTree } from './mats.js';
import { buildCharacter, randomLook } from './character.js';
import { buildVehicleMesh } from './vehicles.js';
import { buildPetMesh } from './creatures.js';
import { VEHICLES, placeById, menuOf } from './data.js';
import { buildFood } from './foods3d.js';
import { iconFor } from '../ui/icons.js';
import { setInteriorGround } from './terrain.js';
import { L } from '../core/i18n.js';

const HW = 32, HD = 22, F1 = 5, SLAB = 0.4, CEIL = 10.5, VX = 14, VZ = 10, SH = 4.4;  // hall half sizes, floor 1, void half sizes, shop height
const ESC = { z0: 6, z1: -VZ, up: [-12.8, -11.2], down: [-10.6, -9.0] };   // escalators: bottom z0 (y 0) -> top z1 (y F1)
const LIFT = { x0: 10.6, x1: 13.8, z0: -1.6, z1: 1.6 };
const LV0 = { y0: -5, y1: 2.5 }, LV1 = { y0: 2.5, y1: 99 };

// --- the stores: engine (which game panel opens), look, and names
const C = (slots, cat, en, he, icon, ic, col, look) => ({ kind: 'clothing', slots, cat, en, he, icon, ic, col, look });
const STORES = {
  style: C(null, 'mall', 'Lumora Style', 'לומורה סטייל', '👗', 'hanger', 0xb46bff, 'clothes'),
  kicks: C(['shoes'], 'street', 'Kicks Lab', 'מעבדת הסניקרס', '👟', 'shoe', 0xff6b6b, 'shoes'),
  tees: C(['top'], 'mall', 'Tee Time', 'טי טיים', '👕', 'shirt', 0x4cc9f0, 'clothes'),
  denim: C(['bottom'], 'street', 'Denim Den', 'מאורת הג׳ינס', '👖', 'pants', 0x3a6ea5, 'clothes'),
  bags: C(['bag'], 'boutique', 'Bag Bazaar', 'בזאר התיקים', '🎒', 'backpack', 0xe07a5f, 'bags'),
  jewel: C(['necklace', 'earrings'], 'boutique', 'Sparkle Jewels', 'תכשיטי ספרקל', '💎', 'gem', 0xf2c14e, 'jewel'),
  shades: C(['glasses'], 'surf', 'Shade Shack', 'צריף המשקפיים', '🕶️', 'glasses', 0x2ec4b6, 'glasses'),
  hats: C(['hat'], 'street', 'Hat Attack', 'התקפת הכובעים', '🧢', 'cap', 0xff9f1c, 'hats'),
  glitter: C(['acc'], 'boutique', 'Glitter Box', 'קופסת הנצנצים', '✨', 'sparkle', 0xff70a6, 'jewel'),
  urban: C(null, 'street', 'Urban Drip', 'אורבן דריפ', '🧢', 'cap', 0x30343f, 'clothes'),
  couture: C(null, 'boutique', 'Lumi Couture', 'לומי קוטור', '💎', 'gem', 0xc9a227, 'clothes'),
  surf: C(null, 'surf', 'Wave Riders', 'גולשי הגלים', '🏄', 'surf', 0x00b4d8, 'clothes'),
  coats: C(['coat'], 'mall', 'Cozy Coats', 'מעילים חמימים', '👗', 'hanger', 0x9c6644, 'clothes'),
  sport: C(['top', 'bottom', 'shoes'], 'surf', 'Sport Zone', 'ספורט זון', '🏐', 'ball', 0x38b000, 'shoes'),
  gifts: C(['acc', 'necklace', 'bag'], 'mall', 'Lumora Gifts', 'מתנות לומורה', '🎁', 'gift', 0xef476f, 'bags'),
  burger: { kind: 'place', id: 'burger', look: 'food', ic: 'burger', col: 0xff6b35 },
  pizza: { kind: 'place', id: 'pizza', look: 'food', ic: 'pizza', col: 0xe63946 },
  cafe: { kind: 'place', id: 'cafe', look: 'food', ic: 'coffee', col: 0xa47148 },
  gelato: { kind: 'place', id: 'gelato', look: 'sweets', ic: 'icecream', col: 0xff8fb4 },
  sweets: { kind: 'place', id: 'fair', type: 'food', menu: 'fair', en: 'Sweet Tooth', he: 'שן מתוקה', icon: '🍭', look: 'sweets', ic: 'lollipop', col: 0xff5fa2 },
  tea: { kind: 'place', id: 'cafe', en: 'Bubble Tea Bar', he: 'בר בועות התה', icon: '🍵', look: 'food', ic: 'tea', col: 0x7bd389 },
  cars: { kind: 'place', id: 'dealer', en: 'Turbo Motors Showroom', he: 'אולם התצוגה של טורבו', look: 'cars', ic: 'car', col: 0x1d3557 },
  grocery: { kind: 'place', id: 'market', en: 'Fresh Basket Express', he: 'הסל הטרי אקספרס', look: 'grocery', ic: 'cart', col: 0x21b573 },
  pets: { kind: 'place', id: 'petshop', tab: 'pets', en: 'Paw Palace Express', he: 'ארמון הכפות אקספרס', look: 'pets', ic: 'paw', col: 0xff8a3d },
  eggs: { kind: 'place', id: 'petshop', tab: 'eggs', en: 'Egg Hatchery', he: 'מדגרת הביצים', icon: '🥚', look: 'eggs', ic: 'egg', col: 0xffc8dd },
  atm: { kind: 'place', id: 'bank', tab: 'atm', en: 'Golden Coin ATM', he: 'כספומט מטבע הזהב', icon: '🏧', look: 'atm', ic: 'atm', col: 0xd4a017 },
  cinema: { kind: 'place', id: 'cinema', look: 'cinema', ic: 'film', col: 0x7b2cbf },
  arcade: { kind: 'place', id: 'bowling', tab: 'arcade', en: 'Neon Arcade', he: 'ארקייד ניאון', icon: '🕹️', look: 'arcade', ic: 'gamepad', col: 0x3a0ca3 },
  books: { kind: 'place', id: 'library', tab: 'books', en: 'Page Turner Books', he: 'חנות הספרים דפדוף', icon: '📚', look: 'books', ic: 'library', col: 0x6a994e },
  studio: { kind: 'place', id: 'school', en: 'Bright Minds Studio', he: 'סטודיו ניצוצות', look: 'books', ic: 'school', col: 0x3d9970 },
};
function storePlace(def, line) {
  if (def.kind === 'clothing') return { line, id: 'mall', type: 'clothing', catalog: def.cat, slots: def.slots, icon: def.icon, name: { en: def.en, he: def.he }, hours: [9, 22], cat: 'shop' };
  const base = placeById[def.id] || {};
  return { ...base, line, ...(def.type ? { type: def.type, menu: def.menu } : {}), ...(def.en ? { name: { en: def.en, he: def.he } } : {}), ...(def.icon ? { icon: def.icon } : {}), job: def.en ? undefined : base.job };
}
// layout: [store, row, slot] per storey. Rows: n (north wall, front z=-14), s (south, front z=16), e (east, front x=26), w (west, front x=-26)
const ROWS = {
  n: { slots: [-24, -16, -8, 0, 8, 16, 24], w: 8, d: 8, at: (c) => [c, -14], rot: 0 },
  s: { slots: [-22, -12, 12, 22], w: 8, d: 6, at: (c) => [c, 16], rot: Math.PI },
  e: { slots: [-10.25, -2.75, 4.75, 12.25], w: 7.5, d: 6, at: (c) => [26, c], rot: -Math.PI / 2 },
  w: { slots: [-10.25, -2.75, 4.75, 12.25], w: 7.5, d: 6, at: (c) => [-26, c], rot: Math.PI / 2 },
};
const LAYOUT = [
  // ground floor
  ...['style', 'kicks', 'tees', 'denim', 'bags', 'jewel', 'shades'].map((k, i) => [k, 'n', i, 0]),
  ...['cars', 'grocery', 'pets', 'eggs'].map((k, i) => [k, 'e', i, 0]),
  ...['burger', 'pizza', 'cafe', 'gelato'].map((k, i) => [k, 'w', i, 0]),      // food court
  ...['atm', 'hats', 'glitter', 'sweets'].map((k, i) => [k, 's', i, 0]),
  // first floor
  ...['urban', 'couture', 'surf', 'cinema', 'arcade', 'books', 'coats'].map((k, i) => [k, 'n', i, 1]),
  ...['sport', 'studio', 'tea', 'gifts'].map((k, i) => [k, 's', i, 1]),
];

export function buildMall(scene, place, IX, IZ) {
  const LN = (key) => (place.id === 'met_mall' ? 'met_mall_' : 'mall_') + key;   // the stock list of a store (world/storelines.js)
  const g = new THREE.Group(); g.position.set(IX, 0, IZ); scene.add(g);
  const zones = [], colliders = [], npcs = [], movers = [], lights = [], disposables = [];
  const B = createBatch(400);
  const mats = new Map();
  const M = (c, o) => { const k = c + (o ? JSON.stringify(o) : ''); if (!mats.has(k)) mats.set(k, toon(c, o)); return mats.get(k); };
  const BX = new THREE.BoxGeometry(1, 1, 1), CY = new THREE.CylinderGeometry(1, 1, 1, 20), SP = new THREE.SphereGeometry(1, 16, 12), CO = new THREE.ConeGeometry(1, 1, 16);
  const RB = (() => { const geo = new THREE.BoxGeometry(1, 1, 1); return geo; })();
  disposables.push(BX, CY, SP, CO, RB);
  // ---- product shapes (shared geometry, batched): garments on hangers, sneakers, bags, hats, glasses, jewellery
  const shapeGeo = (pts, depth = 0.035, bev = 0.012) => { const sh = new THREE.Shape(); pts.forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y))); const geo = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelSize: bev, bevelThickness: bev, bevelSegments: 2 }); geo.translate(0, 0, -depth / 2); disposables.push(geo); return geo; };
  const GAR = {
    tee: shapeGeo([[-0.17, -0.62], [0.17, -0.62], [0.17, -0.2], [0.2, -0.26], [0.31, -0.12], [0.13, 0.0], [0.05, -0.05], [-0.05, -0.05], [-0.13, 0], [-0.31, -0.12], [-0.2, -0.26], [-0.17, -0.2]]),
    dress: shapeGeo([[-0.3, -0.98], [0.3, -0.98], [0.12, -0.36], [0.13, -0.05], [0.07, 0], [0.03, -0.07], [-0.03, -0.07], [-0.07, 0], [-0.13, -0.05], [-0.12, -0.36]]),
    pants: shapeGeo([[-0.2, -0.96], [-0.05, -0.96], [0, -0.34], [0.05, -0.96], [0.2, -0.96], [0.18, 0], [-0.18, 0]]),
    coat: shapeGeo([[-0.21, -0.86], [0.21, -0.86], [0.21, -0.22], [0.24, -0.64], [0.33, -0.62], [0.26, -0.05], [0.13, 0], [0.04, -0.12], [-0.04, -0.12], [-0.13, 0], [-0.26, -0.05], [-0.33, -0.62], [-0.24, -0.64], [-0.21, -0.22]]),
    skirt: shapeGeo([[-0.3, -0.55], [0.3, -0.55], [0.16, 0], [-0.16, 0]]),
  };
  const HANG = new THREE.BoxGeometry(0.4, 0.014, 0.014), HOOK = new THREE.TorusGeometry(0.035, 0.006, 6, 12, Math.PI * 1.3);
  const SNEAKER = shapeGeo([[-0.15, 0], [0.15, 0], [0.165, 0.035], [0.12, 0.065], [0.03, 0.08], [-0.05, 0.125], [-0.14, 0.13], [-0.155, 0.06]], 0.09, 0.015);
  const BOOT = shapeGeo([[-0.13, 0], [0.15, 0], [0.16, 0.04], [0.06, 0.08], [0.0, 0.26], [-0.12, 0.27], [-0.13, 0.1]], 0.09, 0.015);
  const BAGG = shapeGeo([[-0.17, 0], [0.17, 0], [0.14, 0.23], [-0.14, 0.23]], 0.09, 0.02);
  const HANDLE = new THREE.TorusGeometry(0.09, 0.012, 6, 16, Math.PI), RING = new THREE.TorusGeometry(0.035, 0.006, 6, 18), NECK = new THREE.TorusGeometry(0.085, 0.007, 6, 24);
  const DOME = new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), FLAG = new THREE.ConeGeometry(1, 1, 3);
  disposables.push(HANG, HOOK, HANDLE, RING, NECK, DOME, FLAG);
  const PASTEL = [0xff8fb8, 0x8ec5ff, 0xffd27a, 0xb69cff, 0x7fe0c0, 0xff9e7a, 0xf4f1ff, 0x30343f, 0xc8a77a, 0x6b8f71, 0xe63946, 0x3a86ff];
  const SHOWCASE = { burger: ['burger', 'cheeseburger', 'fries', 'soda', 'hotdog', 'nuggets'], pizza: ['margherita', 'pepperoni', 'bbq_pizza', 'mushroom_pizza', 'lemonade', 'tiramisu'],
    cafe: ['latte', 'croissant', 'muffin', 'cheesecake', 'donut', 'espresso'], gelato: ['vanilla', 'strawberry_cone', 'triple_cone', 'sundae', 'sorbet', 'popsicle'],
    sweets: ['cotton', 'popcorn', 'candy_apple', 'pretzel', 'waffle', 'churros'], tea: ['bubbletea', 'lemonade', 'tea', 'bubbletea', 'donut', 'cookie'] };
  const foodAt = (parent, id, x, y, z, sc = 0.18, ry = 0) => { const f = buildFood(id); if (!f) return; f.position.set(x, y, z); f.scale.setScalar(sc); f.rotation.y = ry; parent.add(f); };
  // shared window posters (one texture each, reused by every store)
  const posterMats = [L({ en: 'NEW IN', he: 'חדש!' }), L({ en: 'SALE −30%', he: 'מבצע 30%−' }), L({ en: '2 FOR 1', he: '1+1' })].map((txt, i) => {
    const tex = textTexture(txt, { bg: ['#ff5c8a', '#ffd34e', '#2ec4b6'][i], fg: i === 1 ? '#3b2d6b' : '#ffffff', w: 256, h: 128, font: 'bold 54px Rubik, Arial' }); disposables.push(tex);
    const m = new THREE.MeshBasicMaterial({ map: tex, transparent: true }); disposables.push(m); return m; });
  const posterGeo = new THREE.PlaneGeometry(1.1, 0.55); disposables.push(posterGeo);
  const box = (m, x, y, z, w, h, d, ry = 0) => B.add(BX, m, x, y, z, ry, w, h, d);
  const coll = (x1, x2, z1, z2, lv) => colliders.push({ minX: IX + Math.min(x1, x2), maxX: IX + Math.max(x1, x2), minZ: IZ + Math.min(z1, z2), maxZ: IZ + Math.max(z1, z2), ...(lv || {}) });
  const glassM = new THREE.MeshPhongMaterial({ color: 0xcfeeff, transparent: true, opacity: 0.13, shininess: 120, side: THREE.DoubleSide, depthWrite: false });
  const white = M(0xffffff), chrome = M(0xd9dde6), darkM = M(0x2b2350), gold = M(0xf2c14e);
  const low = isLow();
  const addMesh = (geo, mat, x, y, z) => { const m = mesh(geo, mat, x, y, z, false); g.add(m); return m; };
  const sign = (text, x, y, z, ry, w, h, opt = {}) => {
    const tex = textTexture(text, { bg: '#ffffff', fg: '#3b2d6b', ...opt }); disposables.push(tex);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true })); disposables.push(m.geometry, m.material);
    m.position.set(x, y, z); m.rotation.y = ry; g.add(m); return m;
  };

  // ================= shell =================
  // floor: big glossy tiles with a pattern around the atrium
  const stone = floorMat('marble', 0xf3e7dc, 0xb3937e), hallW = wallMat({ up: 'mould', color: 0xf2dfd6, low: 'panel', lowColor: 0xcf97a0, rail: 0xd9b56a });
  const tileTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
    x.fillStyle = '#e6d9ff'; x.fillRect(0, 0, 256, 256);
    x.fillStyle = '#ffd9ec'; x.fillRect(0, 0, 128, 128); x.fillRect(128, 128, 128, 128);
    x.strokeStyle = 'rgba(214,160,60,.55)'; x.lineWidth = 3; x.strokeRect(0, 0, 256, 256); x.beginPath(); x.moveTo(128, 0); x.lineTo(128, 256); x.moveTo(0, 128); x.lineTo(256, 128); x.stroke();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(HW / 2, HD / 2); return t;
  })(); disposables.push(tileTex);
  const floorM = new THREE.MeshLambertMaterial({ map: tileTex }); disposables.push(floorM);
  const floor = mesh(new THREE.BoxGeometry(HW * 2, 0.2, HD * 2), floorM, 0, -0.1, 0, false); floor.receiveShadow = true; g.add(floor); disposables.push(floor.geometry);
  { const f = mesh(floorGeo(-HW, -HD, HW, HD, stone), stone, 0, 0.004, 0, false); f.receiveShadow = true; g.add(f); disposables.push(f.geometry); }
  // atrium floor medallion (star)
  const med = addMesh(new THREE.RingGeometry(5.9, 6.05, 64), basic(0xc9a04e), 0, 0.012, 0); med.rotation.x = -Math.PI / 2; disposables.push(med.geometry);
  const med2 = addMesh(new THREE.RingGeometry(6.4, 7.0, 64), M(0xb98a94), 0, 0.012, 0); med2.rotation.x = -Math.PI / 2; disposables.push(med2.geometry);
  // outer walls (two storeys), entrance in the south wall
  const wallM = M(0xf0e2d8), wallAcc = M(0xd9b0b4);
  // panelled inner faces of the hall, both storeys
  for (const y of [0, F1]) { for (const q of [-1, 1]) { const m = mesh(wallGeo(0.06, 4.6, HD * 2 - 0.5, 0), hallW, q * (HW - 0.23), y + 2.3, 0, false); g.add(m); disposables.push(m.geometry); } const m = mesh(wallGeo(HW * 2 - 0.5, 4.6, 0.06, 0), hallW, 0, y + 2.3, -HD + 0.23, false); g.add(m); disposables.push(m.geometry); }
  box(wallM, 0, CEIL / 2, -HD, HW * 2, CEIL, 0.4);
  box(wallM, -HW, CEIL / 2, 0, 0.4, CEIL, HD * 2); box(wallM, HW, CEIL / 2, 0, 0.4, CEIL, HD * 2);
  box(wallM, -(HW + 4) / 2, CEIL / 2, HD, HW - 4, CEIL, 0.4); box(wallM, (HW + 4) / 2, CEIL / 2, HD, HW - 4, CEIL, 0.4);
  box(wallM, 0, (CEIL + 3.4) / 2, HD, 8, CEIL - 3.4, 0.4);
  // entrance: glass sliding doors (open) + canopy + mat
  for (const s of [-1, 1]) { const d = addMesh(BX, glassM, s * 3.2, 1.6, HD - 0.3); d.scale.set(1.8, 3.2, 0.06); }
  box(darkM, 0, 3.5, HD - 0.2, 8.4, 0.2, 0.6);
  const mat = addMesh(new THREE.PlaneGeometry(6, 2.4), M(0x5b4a6b), 0, 0.015, HD - 1.6); mat.rotation.x = -Math.PI / 2; disposables.push(mat.geometry);
  const exitRing = addMesh(new THREE.RingGeometry(1.2, 1.4, 32), basic(0x7c5cff, { transparent: true, opacity: 0.55 }), 0, 0.02, HD - 2); exitRing.rotation.x = -Math.PI / 2;
  const day = addMesh(new THREE.PlaneGeometry(6.4, 3.4), basic(0xdff2ff), 0, 1.7, HD + 0.25); day.rotation.y = Math.PI;
  zones.push({ kind: 'exit', x: IX, z: IZ + HD - 1.6, r: 2.2, ...LV0 });
  coll(-HW - 1, -HW + 0.25, -HD, HD); coll(HW - 0.25, HW + 1, -HD, HD); coll(-HW, HW, -HD - 1, -HD + 0.25);
  coll(-HW, -4, HD - 0.25, HD + 1); coll(4, HW, HD - 0.25, HD + 1); coll(-4, 4, HD + 0.6, HD + 2);
  // first-floor slab around the atrium void (top at F1), its underside is the ground-floor ceiling
  const slabM = M(0xf7efe8), edgeM = M(0xd9a0a8);
  box(slabM, 0, F1 - SLAB / 2, -(HD + VZ) / 2, HW * 2, SLAB, HD - VZ);
  box(slabM, 0, F1 - SLAB / 2, (HD + VZ) / 2, HW * 2, SLAB, HD - VZ);
  box(slabM, -(HW + VX) / 2, F1 - SLAB / 2, 0, HW - VX, SLAB, VZ * 2);
  box(slabM, (HW + VX) / 2, F1 - SLAB / 2, 0, HW - VX, SLAB, VZ * 2);
  // glowing slab edge band facing the atrium
  box(edgeM, 0, F1 - 0.25, -VZ, VX * 2, 0.5, 0.06); box(edgeM, 0, F1 - 0.25, VZ, VX * 2, 0.5, 0.06);
  box(edgeM, -VX, F1 - 0.25, 0, 0.06, 0.5, VZ * 2); box(edgeM, VX, F1 - 0.25, 0, 0.06, 0.5, VZ * 2);
  // glass balustrade with chrome handrail, gaps at the escalator tops and the elevator door
  const rail = (x1, z1, x2, z2) => {
    const len = Math.hypot(x2 - x1, z2 - z1), cx = (x1 + x2) / 2, cz = (z1 + z2) / 2, ry = Math.atan2(x2 - x1, z2 - z1) + Math.PI / 2;
    const gp = addMesh(BX, glassM, cx, F1 + 0.55, cz); gp.scale.set(len, 1.1, 0.05); gp.rotation.y = ry;
    B.add(BX, chrome, cx, F1 + 1.12, cz, ry, len, 0.07, 0.1);
    coll(x1 - 0.15, x2 + 0.15, z1 - 0.15, z2 + 0.15, LV1);
  };
  rail(-VX, -VZ, ESC.up[0] - 0.2, -VZ); rail(ESC.down[1] + 0.2, -VZ, VX, -VZ);
  rail(-VX, VZ, VX, VZ); rail(-VX, -VZ, -VX, VZ);
  rail(VX, -VZ, VX, LIFT.z0); rail(VX, LIFT.z1, VX, VZ);
  // columns holding the first floor (ground storey) and on to the roof
  for (const [x, z] of [[-VX, -VZ], [VX, -VZ], [-VX, VZ], [VX, VZ], [-VX, 0], [0, VZ], [0, -VZ]]) {
    B.add(CY, white, x, F1 / 2, z, 0, 0.45, F1, 0.45); B.add(CY, gold, x, 0.15, z, 0, 0.55, 0.3, 0.55); B.add(CY, gold, x, F1 - 0.55, z, 0, 0.55, 0.2, 0.55);
    B.add(CY, white, x, F1 + (CEIL - F1) / 2, z, 0, 0.32, CEIL - F1, 0.32);
    colliders.push({ x: IX + x, z: IZ + z, r: 0.6 });
  }
  // roof with a big skylight over the atrium (glass panes in a lattice)
  box(slabM, 0, CEIL + 0.1, -(HD + VZ) / 2, HW * 2, 0.2, HD - VZ); box(slabM, 0, CEIL + 0.1, (HD + VZ) / 2, HW * 2, 0.2, HD - VZ);
  box(slabM, -(HW + VX) / 2, CEIL + 0.1, 0, HW - VX, 0.2, VZ * 2); box(slabM, (HW + VX) / 2, CEIL + 0.1, 0, HW - VX, 0.2, VZ * 2);
  const sky = addMesh(new THREE.PlaneGeometry(VX * 2, VZ * 2), basic(0xbfe3ff), 0, CEIL + 0.6, 0); sky.rotation.x = Math.PI / 2; disposables.push(sky.geometry);
  for (let x = -VX; x <= VX; x += 4) box(white, x, CEIL + 0.3, 0, 0.18, 0.25, VZ * 2);
  for (let z = -VZ; z <= VZ; z += 4) box(white, 0, CEIL + 0.3, z, VX * 2, 0.25, 0.18);
  // ceiling light strips under the slab (ground floor) and under the roof (first floor)
  const glow = basic(0xfff6dc);
  for (const z of [-12, 13]) box(glow, 0, F1 - SLAB - 0.02, z, 40, 0.04, 0.5);
  for (const x of [-20, 20]) box(glow, x, F1 - SLAB - 0.02, 0, 0.5, 0.04, 18);
  for (const z of [-12, 13]) box(glow, 0, CEIL - 0.05, z, 40, 0.06, 0.5);
  // hanging banners in the atrium
  const bannerCols = ['#ff70a6', '#7c5cff', '#2ec4b6', '#ffb703'];
  [[-8, -VZ + 0.4, 0], [8, -VZ + 0.4, 0], [-8, VZ - 0.4, Math.PI], [8, VZ - 0.4, Math.PI]].forEach(([x, z, ry], i) => {
    sign(i % 2 ? '★ LUMORA ★' : '♥ ' + L({ en: 'SALE −30%', he: 'מבצע 30%−' }), x, F1 + 3.4, z, ry, 4.5, 1.2, { bg: bannerCols[i], fg: '#ffffff' });
  });
  // pendant globe lights hanging from the skylight over the atrium
  const glowCols = [0xfff2c4, 0xffd1ec, 0xcdefff, 0xe3d7ff];
  for (let i = 0; i < 12; i++) {
    const x = -VX + 2.5 + (i % 4) * ((VX * 2 - 5) / 3), z = -VZ + 3 + Math.floor(i / 4) * ((VZ * 2 - 6) / 2), drop = 2.2 + ((i * 7) % 5) * 0.45;
    B.add(CY, darkM, x, CEIL - drop / 2, z, 0, 0.012, drop, 0.012);
    B.add(SP, basic(glowCols[i % 4]), x, CEIL - drop - 0.35, z, 0, 0.42, 0.42, 0.42);
    B.add(CY, gold, x, CEIL - drop + 0.02, z, 0, 0.14, 0.1, 0.14);
  }
  // party bunting strung across the void
  const flagCols = [0xff5c8a, 0xffd34e, 0x4cc9f0, 0x9b5de5, 0x06d6a0, 0xff8a3d];
  for (const [zA, zB, xA, xB] of [[-VZ, VZ, -VX + 3, VX - 3], [-VZ, VZ, VX - 3, -VX + 3], [-VZ + 3, -VZ + 3, -VX, VX], [VZ - 3, VZ - 3, -VX, VX]]) {
    const n = 22, len = Math.hypot(xB - xA, zB - zA), ry = Math.atan2(-(zB - zA), xB - xA);
    for (let i = 0; i <= n; i++) { const t = i / n, sag = Math.sin(t * Math.PI) * 0.9, x = xA + (xB - xA) * t, z = zA + (zB - zA) * t, y = F1 + 4.6 - sag;
      if (i < n) B.add(BX, white, x + (xB - xA) / n / 2, y - (Math.sin((t + 0.5 / n) * Math.PI) * 0.9 - sag) / 2, z + (zB - zA) / n / 2, ry, len / n, 0.02, 0.02);
      B.add(FLAG, M(flagCols[i % flagCols.length]), x, y - 0.22, z, ry, 0.2, 0.42, 0.03, Math.PI); }
  }
  // big colourful shopping bags hanging over the void, on both sides of the fountain
  const bags = new THREE.Group(); hangBags(bags, [-1, 1].flatMap((q) => [[q * VX * 0.62, F1 + 4.1, -VZ * 0.5, 3], [q * VX * 0.62, F1 + 4.4, VZ * 0.5, 2.6], [q * VX * 0.3, F1 + 4.6, 0, 2.2]])); B.addObject(bags);
  // balloon bunches on the gallery rail corners
  for (const [x, z] of [[-VX, -VZ], [VX, -VZ], [-VX, VZ], [VX, VZ]]) for (let i = 0; i < 5; i++) {
    const bx = x + Math.cos(i * 1.3) * 0.35, bz = z + Math.sin(i * 1.3) * 0.35, by = F1 + 2.3 + (i % 3) * 0.35;
    B.add(CY, white, (x + bx) / 2, F1 + 1.6 + (by - F1 - 1.6) / 2, (z + bz) / 2, 0, 0.006, by - F1 - 1.6, 0.006);
    B.add(SP, M(flagCols[Math.abs(i + Math.round(x)) % flagCols.length], { emissive: flagCols[i % flagCols.length], emissiveIntensity: 0.1 }), bx, by, bz, 0, 0.3, 0.36, 0.3);
  }
  sign('🛍 ' + L(place.name), 0, CEIL - 1.3, -HD + 0.25, 0, 12, 2.2, { bg: '#4a2436', fg: '#ffe2a8' });
  sign('🛍 ' + L(place.name), 0, 3.0, HD - 0.25, Math.PI, 7, 1.3, { bg: '#ffffff', fg: '#7c5cff' });

  // first-floor tiles (same pattern) over the gallery slab
  { const t2 = tileTex.clone(); t2.needsUpdate = true; t2.repeat.set(HW / 2, (HD - VZ) / 4); disposables.push(t2);
    
    for (const [x, z, w, d] of [[0, -(HD + VZ) / 2, HW * 2, HD - VZ], [0, (HD + VZ) / 2, HW * 2, HD - VZ], [-(HW + VX) / 2, 0, HW - VX, VZ * 2], [(HW + VX) / 2, 0, HW - VX, VZ * 2]]) {
      const pl = new THREE.Mesh(floorGeo(x - w / 2, z - d / 2, x + w / 2, z + d / 2, stone), stone); pl.position.y = F1 + 0.006; pl.receiveShadow = true; g.add(pl); disposables.push(pl.geometry);
    } }
  // carpet runners along the main walks (ground and first floor)
  for (const [y, z] of [[0.015, -12], [0.015, 13], [F1 + 0.015, -12.2], [F1 + 0.015, 13]]) box(M(0x8a3f56), 0, y, z, 40, 0.02, 1.6), box(M(0xd9b56a), 0, y - 0.002, z, 40.2, 0.02, 1.8);
  for (const [y, x] of [[0.015, 20], [F1 + 0.015, 17]]) box(M(0x8a3f56), x, y, 0, 1.6, 0.02, 24), box(M(0xd9b56a), x, y - 0.002, 0, 1.8, 0.02, 24.2);
  // ================= atrium: fountain, palms, kiosks, benches =================
  B.add(CY, M(0xeadfd4), 0, 0.3, 0, 0, 3.4, 0.6, 3.4); B.add(CY, M(0xffffff), 0, 0.62, 0, 0, 3.55, 0.08, 3.55);
  const water = addMesh(new THREE.CircleGeometry(3.1, 40), new THREE.MeshPhongMaterial({ color: 0x6fd3ff, transparent: true, opacity: 0.85, shininess: 90 }), 0, 0.55, 0); water.rotation.x = -Math.PI / 2; disposables.push(water.geometry, water.material);
  B.add(CY, M(0xe6d6c4), 0, 1.2, 0, 0, 0.5, 1.4, 0.5); B.add(CY, M(0xf4ebe0), 0, 1.95, 0, 0, 1.3, 0.25, 1.3);
  const jets = [];
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; const j = addMesh(SP, new THREE.MeshBasicMaterial({ color: 0xbfeaff, transparent: true, opacity: 0.75 }), Math.cos(a) * 1.9, 1.3, Math.sin(a) * 1.9); j.scale.set(0.12, 0.7, 0.12); jets.push(j); disposables.push(j.material); }
  const spout = addMesh(SP, new THREE.MeshBasicMaterial({ color: 0xdff6ff, transparent: true, opacity: 0.8 }), 0, 2.6, 0); spout.scale.set(0.35, 0.9, 0.35); disposables.push(spout.material);
  colliders.push({ x: IX, z: IZ, r: 3.7 });
  const palm = (x, z, y = 0, s = 1) => {
    B.add(CY, M(0xffffff), x, y + 0.45 * s, z, 0, 0.7 * s, 0.9 * s, 0.7 * s); B.add(CY, gold, x, y + 0.92 * s, z, 0, 0.74 * s, 0.08, 0.74 * s);
    for (let k = 0; k < 6; k++) B.add(CY, M(0x9c6b3e), x + Math.sin(k) * 0.03, y + (1.2 + k * 0.45) * s, z, 0, (0.16 - k * 0.012) * s, 0.46 * s, (0.16 - k * 0.012) * s);
    for (let k = 0; k < 7; k++) { const a = (k / 7) * Math.PI * 2; B.add(SP, M(k % 2 ? 0x3fae5a : 0x58c46c), x + Math.cos(a) * 0.9 * s, y + 3.85 * s, z + Math.sin(a) * 0.9 * s, -a, 1.1 * s, 0.12 * s, 0.32 * s, 0, -0.35); }
    colliders.push({ x: IX + x, z: IZ + z, r: 0.85 * s, ...(y > 2 ? LV1 : LV0) });
  };
  for (const [x, z] of [[-6, -7.5], [6, -7.5], [-6, 7.5], [6, 7.5]]) palm(x, z, 0, 1.15);
  // kiosks (carts with canopies): each one is a small stall that opens a catalog
  const kiosk = (key, x, z, rot) => {
    const def = STORES[key], col = def.col, k = new THREE.Group(); k.position.set(x, 0, z); k.rotation.y = rot;
    const add = (geo, m, px, py, pz, sx, sy, sz, ry = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(px, py, pz); o.scale.set(sx, sy, sz); o.rotation.y = ry; k.add(o); };
    add(BX, M(col), 0, 0.5, 0, 2.2, 1.0, 1.2); add(BX, white, 0, 1.04, 0, 2.4, 0.08, 1.4);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(CY, chrome, sx * 1.1, 1.75, sz * 0.6, 0.04, 1.4, 0.04);
    add(CO, M(col), 0, 2.75, 0, 1.9, 0.6, 1.3, Math.PI / 4);
    for (let i = 0; i < 6; i++) add(i % 2 ? SP : BX, M([0xffd166, 0xff70a6, 0x4cc9f0, 0x9b5de5][i % 4]), -0.9 + i * 0.36, 1.2, 0.2, 0.14, 0.14, 0.14);
    for (const wx of [-1, 1]) add(CY, darkM, wx * 0.9, 0.12, 0.62, 0.12, 0.05, 0.12);
    B.addObject(k);
    sign(storeName(def), x - Math.sin(rot) * 0.72, 2.0, z + Math.cos(rot) * 0.72, rot, 2.0, 0.5, { bg: '#ffffff', fg: '#' + new THREE.Color(col).getHexString(), icon: def.ic });
    colliders.push({ x: IX + x, z: IZ + z, r: 1.35 });
    zones.push({ kind: 'panel', place: storePlace(def, LN(key)), tab: def.tab || 'main', x: IX + x + Math.sin(rot) * 1.9, z: IZ + z + Math.cos(rot) * 1.9, r: 1.6, ...LV0 });
  };
  const kiosks = [];
  kiosks.push(['shades', -6.6, -3.4, Math.PI / 2], ['sweets', 6.6, -3.4, -Math.PI / 2], ['gelato', -6.6, 3.4, Math.PI / 2], ['jewel', 6.6, 3.4, -Math.PI / 2]);
  kiosks.forEach((a) => kiosk(...a));
  // benches around the atrium + under the galleries
  const seats = [];
  const bench = (x, z, rot, y = 0) => {
    const b = new THREE.Group(); b.position.set(x, y, z); b.rotation.y = rot;
    const p = (geo, m, px, py, pz, sx, sy, sz) => { const o = new THREE.Mesh(geo, m); o.position.set(px, py, pz); o.scale.set(sx, sy, sz); b.add(o); };
    p(BX, M(0xb07d56), 0, 0.46, 0, 2.0, 0.08, 0.55); p(BX, M(0xb07d56), 0, 0.85, -0.25, 2.0, 0.5, 0.06);
    for (const s of [-0.85, 0.85]) p(BX, chrome, s, 0.23, 0, 0.08, 0.46, 0.5);
    B.addObject(b); for (const o of [-0.5, 0.5]) seats.push({ x: IX + x + Math.cos(rot) * o, y, z: IZ + z - Math.sin(rot) * o, h: 0.51, rot });
    const c = Math.cos(rot), s = Math.sin(rot); const hw = Math.abs(c) * 1.0 + Math.abs(s) * 0.3, hd = Math.abs(s) * 1.0 + Math.abs(c) * 0.3;
    coll(x - hw, x + hw, z - hd, z + hd, y > 2 ? LV1 : LV0);
  };
  bench(-3.5, -8.6, 0); bench(3.5, -8.6, 0); bench(-3.5, 8.6, Math.PI); bench(3.5, 8.6, Math.PI);

  // ================= escalators =================
  const escM = M(0xb8bec8), stepM = M(0x5a5f6a), beltM = M(0x23202d), sideM = new THREE.MeshPhongMaterial({ color: 0xd8f0ff, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false });
  disposables.push(sideM);
  const run = ESC.z0 - ESC.z1, slope = Math.atan2(F1, run), len = Math.hypot(F1, run);
  const rampY = (z) => F1 * THREE.MathUtils.clamp((ESC.z0 - z) / run, 0, 1);
  const escSteps = [];
  for (const [lane, dir] of [[ESC.up, -1], [ESC.down, 1]]) {
    const cx = (lane[0] + lane[1]) / 2, w = lane[1] - lane[0];
    // truss body under the steps
    const truss = addMesh(BX, escM, cx, F1 / 2 - 0.45, (ESC.z0 + ESC.z1) / 2); truss.scale.set(w + 0.3, 0.7, len); truss.rotation.x = slope;
    for (const sx of [-1, 1]) {
      const side = addMesh(BX, sideM, cx + sx * (w / 2 + 0.05), F1 / 2 + 0.55, (ESC.z0 + ESC.z1) / 2); side.scale.set(0.04, 1.0, len); side.rotation.x = slope;
      const belt = addMesh(BX, beltM, cx + sx * (w / 2 + 0.05), F1 / 2 + 1.08, (ESC.z0 + ESC.z1) / 2); belt.scale.set(0.1, 0.08, len + 0.6); belt.rotation.x = slope;
    }
    // moving steps (animated)
    const N = 34;
    for (let i = 0; i < N; i++) { const st = addMesh(BX, stepM, cx, 0, 0); st.scale.set(w - 0.06, 0.08, 0.42); escSteps.push({ m: st, u: i / N, dir }); }
    // comb plates + direction signs
    box(chrome, cx, 0.03, ESC.z0 + 0.5, w, 0.06, 1.0); box(chrome, cx, F1 + 0.03, ESC.z1 - 0.5, w, 0.06, 1.0);
    sign(dir < 0 ? '⬆ ' + L({ en: 'Up', he: 'למעלה' }) : '⬇ ' + L({ en: 'Down', he: 'למטה' }), cx, 2.4, ESC.z0 + 1.2, Math.PI, 1.4, 0.45, { bg: dir < 0 ? '#21b573' : '#ef476f', fg: '#ffffff' });
  }
  // rails along the escalators (both storeys: they physically stand there)
  coll(ESC.up[0] - 0.35, ESC.up[0] - 0.05, ESC.z1, ESC.z0);
  coll(ESC.up[1] + 0.02, ESC.down[0] - 0.02, ESC.z1, ESC.z0);
  coll(ESC.down[1] + 0.05, ESC.down[1] + 0.35, ESC.z1, ESC.z0);

  // ================= glass elevator =================
  const lift = { y: 0, target: 0, wait: 0, ridden: false, moving: false };
  const liftG = new THREE.Group(); g.add(liftG);
  const lcx = (LIFT.x0 + LIFT.x1) / 2, lcz = (LIFT.z0 + LIFT.z1) / 2, lw = LIFT.x1 - LIFT.x0, ld = LIFT.z1 - LIFT.z0;
  { // cabin
    const fl = new THREE.Mesh(BX, M(0xd9c8ff)); fl.scale.set(lw, 0.15, ld); fl.position.set(lcx, -0.08, lcz); liftG.add(fl);
    const roof = new THREE.Mesh(BX, M(0xffffff)); roof.scale.set(lw, 0.15, ld); roof.position.set(lcx, 2.7, lcz); liftG.add(roof);
    for (const sz of [-1, 1]) { const gl = new THREE.Mesh(BX, glassM); gl.scale.set(lw, 2.6, 0.05); gl.position.set(lcx, 1.35, lcz + sz * ld / 2); liftG.add(gl); }
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const p = new THREE.Mesh(BX, chrome); p.scale.set(0.08, 2.7, 0.08); p.position.set(lcx + sx * lw / 2, 1.35, lcz + sz * ld / 2); liftG.add(p); }
    const lamp = new THREE.Mesh(BX, glow); lamp.scale.set(lw - 0.4, 0.04, ld - 0.4); lamp.position.set(lcx, 2.6, lcz); liftG.add(lamp);
  }
  // shaft frame (chrome posts up to the roof) + floor signs
  for (const [x, z] of [[LIFT.x0, LIFT.z0], [LIFT.x1, LIFT.z0], [LIFT.x0, LIFT.z1], [LIFT.x1, LIFT.z1]]) box(chrome, x, CEIL / 2, z, 0.1, CEIL, 0.1);
  sign('🛗 ' + L({ en: 'Elevator', he: 'מעלית' }), LIFT.x0 - 0.06, 3.0, lcz, -Math.PI / 2, 2.2, 0.55, { bg: '#7c5cff', fg: '#ffffff' });
  // shaft side walls (glass, both storeys); ground-floor back wall to the east, first-floor wall to the west (atrium side)
  coll(LIFT.x0 - 0.1, LIFT.x1 + 0.1, LIFT.z0 - 0.2, LIFT.z0 - 0.05); coll(LIFT.x0 - 0.1, LIFT.x1 + 0.1, LIFT.z1 + 0.05, LIFT.z1 + 0.2);
  coll(LIFT.x1 + 0.05, LIFT.x1 + 0.25, LIFT.z0, LIFT.z1, LV0);
  coll(LIFT.x0 - 0.25, LIFT.x0 - 0.05, LIFT.z0, LIFT.z1, LV1);
  // doors: enabled (solid) while the cabin is on the other storey or moving
  const door0 = { minX: IX + LIFT.x0 - 0.3, maxX: IX + LIFT.x0 - 0.05, minZ: IZ + LIFT.z0, maxZ: IZ + LIFT.z1, y0: -5, y1: 2.5 };
  const door1 = { minX: IX + LIFT.x1 + 0.05, maxX: IX + VX + 0.3, minZ: IZ + LIFT.z0, maxZ: IZ + LIFT.z1, y0: 2.5, y1: 99 };
  colliders.push(door0, door1);
  const setDoor = (d, open, lv) => { if (open) { d.y0 = 999; d.y1 = 999; } else { d.y0 = lv.y0; d.y1 = lv.y1; } };
  const inCab = (lx, lz) => lx > LIFT.x0 + 0.1 && lx < LIFT.x1 - 0.1 && lz > LIFT.z0 + 0.1 && lz < LIFT.z1 - 0.1;

  // ================= stores =================
  function storeName(def) { return def.kind === 'clothing' || def.en ? L({ en: def.en, he: def.he }) : L(placeById[def.id].name); }
  let clerks = 0;
  const maxClerks = low ? 4 : 14;
  for (const [key, row, slot, lv] of LAYOUT) {
    const def = STORES[key], R = ROWS[row], c = R.slots[slot], [fx, fz] = R.at(c), y = lv ? F1 : 0;
    const w = R.w, d = R.d, col = new THREE.Color(def.col), light = '#' + col.clone().lerp(new THREE.Color(0xffffff), 0.82).getHexString();
    const s = new THREE.Group(); s.position.set(fx, y, fz); s.rotation.y = R.rot;   // local: front at z=0, interior z in [-d, 0]
    const P = (geo, m, px, py, pz, sx, sy, sz, ry = 0, rx = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(px, py, pz); o.scale.set(sx, sy, sz); o.rotation.set(rx, ry, 0); s.add(o); return o; };
    const brand = M(def.col), brandL = M(new THREE.Color(light).getHex()), brandD = M(col.clone().multiplyScalar(0.7).getHex());
    // shell: floor, back wall feature, side partitions, ceiling, fascia
    { const fk = def.look === 'food' || def.look === 'sweets' ? [['terracotta', 0xc08a68], ['terrazzo', 0xf0e2da, 0xd98a7a], ['checks', 0xb98a74, 0xf4ece0]] : [['herring', 0xc99a66], ['planks', 0xe0c39c], ['marble', 0xf0e8e2, 0xa8988c], ['concrete', 0xb0aeb4]], fm = floorMat(...fk[slot % fk.length]); disposables.push(P(floorGeo(-w / 2 + 0.05, -d + 0.05, w / 2 - 0.05, -0.05, fm), fm, 0, 0.022, 0, 1, 1, 1).geometry); }
    { const bw = wallGeo(w - 0.3, SH, 0.1); disposables.push(bw); P(bw, brandWall(['slats', 'plaster', 'tiles', 'mould', 'brick'][(slot + lv * 2) % 5], def.col), 0, SH / 2, -d + 0.12, 1, 1, 1); }
    for (const sx of [-1, 1]) P(BX, white, sx * (w / 2 - 0.08), SH / 2, -d / 2, 0.16, SH, d);
    P(BX, M(0xffffff), 0, SH + 0.05, -d / 2, w, 0.1, d);
    P(BX, darkM, 0, SH - 0.45, 0.02, w, 0.9, 0.2);                       // fascia band carrying the sign
    P(BX, M(0xfff1c4), 0, SH - 0.95, 0.1, w - 0.2, 0.05, 0.05);           // lit strip
    // glass shop window either side of the open doorway (3.4 m)
    const gw = (w - 3.4) / 2;
    for (const sx of [-1, 1]) {
      const gx = sx * (3.4 / 2 + gw / 2);
      const pane = new THREE.Mesh(BX, glassM); pane.position.set(gx, 1.75, 0); pane.scale.set(gw, 3.1, 0.06); s.add(pane);
      P(BX, chrome, gx, 0.1, 0, gw, 0.2, 0.12); P(BX, chrome, sx * 1.7, 1.75, 0, 0.08, 3.5, 0.12);
      // window display plinth
      P(BX, brandD, gx, 0.25, -0.7, gw - 0.4, 0.5, 0.8);
    }
    // ceiling lights inside
    for (const lx of [-w / 4, w / 4]) P(BX, glow, lx, SH - 0.02, -d / 2, 1.2, 0.03, 1.2);
    // counter + till at the back corner
    P(BX, brand, w / 2 - 1.5, 0.5, -d + 1.4, 2.2, 1.0, 0.7); P(BX, white, w / 2 - 1.5, 1.03, -d + 1.4, 2.35, 0.06, 0.82); P(BX, darkM, w / 2 - 1.0, 1.2, -d + 1.35, 0.35, 0.25, 0.3);
    // brand neon under the fascia and around the doorway, a welcome mat and two potted plants outside
    const neon = basic(def.col);
    P(BX, neon, 0, SH - 0.93, 0.14, w - 0.4, 0.05, 0.04);
    for (const sx of [-1, 1]) { P(BX, neon, sx * 1.62, 1.75, 0.08, 0.05, 3.5, 0.04); P(CY, M(0xfff7ee), sx * (w / 2 - 0.35), 0.3, 0.45, 0.22, 0.6, 0.22); P(SP, M(0x5fbf6a), sx * (w / 2 - 0.35), 0.85, 0.45, 0.32, 0.4, 0.32); P(SP, M(0x7fd67f), sx * (w / 2 - 0.35), 1.12, 0.45, 0.22, 0.28, 0.22); }
    P(BX, brandD, 0, 0.012, 0.65, 2.6, 0.02, 1.0);
    decorate(def.look, P, s, w, d, { ...def, key });
    B.addObject(s);
    // sign on the fascia (unbatched: textured)
    const ry = R.rot, cs = Math.cos(ry), sn = Math.sin(ry);
    const toW = (lx, lz) => [fx + lx * cs + lz * sn, fz - lx * sn + lz * cs];
    const [sxw, szw] = toW(0, 0.14);
    sign(storeName(def), sxw, y + SH - 0.45, szw, ry, Math.min(w - 0.6, 6), 0.75, { bg: '#2b2350', fg: '#ffffff', icon: def.ic, iconColor: '#' + col.getHexString() });
    // logo on the back wall
    const [bxw, bzw] = toW(0, -d + 0.2);
    sign(storeName(def), bxw, y + 3.2, bzw, ry, 3.6, 0.9, { bg: '#ffffff', fg: '#' + col.getHexString(), icon: def.ic });
    // posters in the shop windows
    if (!['food', 'sweets', 'atm', 'cars'].includes(def.look)) for (const sx of [-1, 1]) { const [px, pz] = toW(sx * (1.7 + (w - 3.4) / 4), -0.06); const pm = new THREE.Mesh(posterGeo, posterMats[(slot + (sx > 0 ? 1 : 0) + lv) % 3]); pm.position.set(px, y + 2.75, pz); pm.rotation.y = ry; g.add(pm); }
    // menu boards over food counters: real items with prices
    if (def.look === 'food' || def.look === 'sweets') {
      const menu = menuOf({ line: LN(key) }, def.menu || placeById[def.id]?.menu) || [];
      menu.slice(0, 3).forEach((it, i) => { const [mx, mz] = toW(-w / 2 + 1.6 + i * 1.5, -d + 0.3); sign(`${L(it.name)}  ${it.price}`, mx, y + 2.9, mz, ry, 1.4, 0.36, { bg: '#2b2350', fg: '#ffffff', icon: iconFor(it.icon) || def.ic, iconColor: '#ffd34e', font: 'bold 44px Rubik, Arial' }); });
    }
    // colliders (in the storey of this store): side partitions, window panes, counter
    const lvR = lv ? LV1 : LV0;
    const lb = (x1, x2, z1, z2) => { const [ax, az] = toW(x1, z1), [bx, bz] = toW(x2, z2); coll(ax, bx, az, bz, lvR); };
    lb(-w / 2, -w / 2 + 0.2, -d, 0.1); lb(w / 2 - 0.2, w / 2, -d, 0.1);
    lb(-w / 2, -1.7, -1.2, 0.1); lb(1.7, w / 2, -1.2, 0.1);
    lb(w / 2 - 2.7, w / 2 - 0.2, -d + 0.9, -d + 1.85);
    lb(-w / 2, w / 2, -d - 0.3, -d + 0.25);
    // the counter zone (in front of the till) opens this store's own catalog
    const [zx, zz] = toW(w / 2 - 1.5, -d + 2.7);
    zones.push({ kind: 'panel', place: storePlace(def, LN(key)), tab: def.tab || 'main', x: IX + zx, z: IZ + zz, r: 2.0, ...lvR });
    const [ex, ez] = toW(0, -1.6);
    zones.push({ kind: 'panel', place: storePlace(def, LN(key)), tab: def.tab || 'main', x: IX + ex, z: IZ + ez, r: 1.4, ...lvR });
    // a clerk behind the counter
    if (clerks < maxClerks && (def.look === 'food' || def.look === 'sweets' || clerks < maxClerks - 4)) {
      clerks++;
      const [kx, kz] = toW(w / 2 - 1.5, -d + 0.8);
      const ch = buildCharacter(randomLook()); ch.root.position.set(IX + kx, y, IZ + kz); ch.root.rotation.y = ry; scene.add(ch.root); npcs.push({ c: ch, clerk: true, y });
    }
  }

  // product dressing per store type (local frame of the store)
  function decorate(look, P, s, w, d, def) {
    const pal = [0xff70a6, 0x4cc9f0, 0xffd166, 0x9b5de5, 0x06d6a0, 0xef476f, 0x118ab2, 0xf78c6b];
    const rack = (x, z, n = 6, ry = 0) => {
      P(CY, chrome, x, 1.55, z, 0.03, 1.8, 0.03).rotation.z = Math.PI / 2;
      for (const sx of [-0.9, 0.9]) P(CY, chrome, x + sx, 0.78, z, 0.03, 1.56, 0.03);
      for (let i = 0; i < n; i++) { const o = P(BX, M(pal[(i + Math.round(x * 3)) % pal.length]), x - 0.75 + i * (1.5 / (n - 1)), 1.05, z, 0.08, 0.9, 0.5); o.rotation.y = ry; }
    };
    const mannequin = (x, z, c) => {
      P(CY, chrome, x, 0.05, z, 0.3, 0.1, 0.3); P(CY, chrome, x, 0.55, z, 0.03, 0.9, 0.03);
      P(CY, M(c), x, 1.25, z, 0.24, 0.6, 0.17); P(CO, M(c), x, 0.85, z, 0.36, 0.5, 0.36); P(SP, M(0xf5f0ff), x, 1.75, z, 0.13, 0.16, 0.13);
    };
    const wallShelf = (z0, n, item) => { for (let r = 0; r < 4; r++) { P(BX, white, 0, 0.6 + r * 0.6, -d + 0.35, w - 1.2, 0.04, 0.4); for (let i = 0; i < n; i++) item(-w / 2 + 1.0 + i * ((w - 2) / (n - 1)), 0.66 + r * 0.6, -d + 0.4, r, i); } };
    const glassCase = (x, z, l = 2) => { P(BX, white, x, 0.45, z, l, 0.9, 0.7); const gc = new THREE.Mesh(BX, glassM); gc.position.set(x, 1.1, z); gc.scale.set(l, 0.4, 0.7); s.add(gc); };
    const store = new THREE.Color(def.col).getHex();
    const cols = (k) => [store, PASTEL[(k * 5) % PASTEL.length], PASTEL[(k * 5 + 3) % PASTEL.length], PASTEL[(k * 5 + 7) % PASTEL.length]];
    const kinds = def.slots?.includes('bottom') && def.slots.length === 1 ? ['pants', 'skirt'] : def.slots?.includes('coat') ? ['coat'] : def.slots?.includes('top') && def.slots.length === 1 ? ['tee'] : ['tee', 'dress', 'pants', 'coat', 'skirt'];
    const garment = (x, y, z, ry, kind, col) => { P(GAR[kind], M(col), x, y, z, 1, 1, 1, ry); P(HANG, chrome, x, y + 0.005, z, 1, 1, 1, ry); P(HOOK, chrome, x, y + 0.055, z, 1, 1, 1, ry); };
    const bar = (x1, x2, y, z, alongZ = false) => { if (alongZ) P(CY, chrome, x1, y + 0.06, (x2 + z) / 2, 0.015, Math.abs(z - x2), 0.015, 0, Math.PI / 2); else { const o = P(CY, chrome, (x1 + x2) / 2, y + 0.06, z, 0.015, x2 - x1, 0.015); o.rotation.z = Math.PI / 2; } };
    const roundRack = (x, z, k) => { P(CY, chrome, x, 0.75, z, 0.025, 1.5, 0.025); P(CY, chrome, x, 0.03, z, 0.3, 0.06, 0.3); const r = P(new THREE.TorusGeometry(0.5, 0.012, 6, 32), chrome, x, 1.5, z, 1, 1, 1, 0, Math.PI / 2); void r;
      for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; garment(x + Math.cos(a) * 0.5, 1.45, z + Math.sin(a) * 0.5, -a, kinds[(i + k) % kinds.length], cols(k + i)[i % 4]); } };
    const faceWall = (k) => { for (const [yy, n] of [[2.75, 6], [1.6, 6]]) { bar(-w / 2 + 0.6, w / 2 - 0.6, yy, -d + 0.4); for (let i = 0; i < n; i++) garment(-w / 2 + 1.0 + i * ((w - 2) / (n - 1)), yy, -d + 0.42, 0, kinds[(i + (yy > 2 ? 1 : 0) + k) % kinds.length], cols(k + i)[(i + (yy > 2 ? 2 : 0)) % 4]); } };
    const sideWalls = (k) => { for (const sx of [-1, 1]) for (let i = 0; i < 4; i++) garment(sx * (w / 2 - 0.3), 2.05, -d + 1.6 + i * 0.55, sx * Math.PI / 2, kinds[(i + k + (sx > 0 ? 2 : 0)) % kinds.length], cols(k + i + 2)[i % 4]); };
    const table = (x, z, k) => { P(BX, brandD(def), x, 0.4, z, 1.5, 0.8, 0.9); for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) P(BX, M(cols(k + i)[i % 4]), x - 0.55 + (i % 3) * 0.55, 0.83 + j * 0.05, z - 0.2 + Math.floor(i / 3) * 0.42, 0.42, 0.045, 0.32); };
    const wallShelf2 = (n, rows, item) => { for (let r = 0; r < rows; r++) { P(BX, white, 0, 0.55 + r * 0.55, -d + 0.32, w - 1.0, 0.035, 0.38); for (let i = 0; i < n; i++) item(-w / 2 + 0.9 + i * ((w - 1.8) / (n - 1)), 0.57 + r * 0.55, -d + 0.34, r, i); } };
    const sneaker = (x, y, z, col, boot = false) => { for (const dz of [-0.055, 0.055]) { P(boot ? BOOT : SNEAKER, M(col), x + (dz > 0 ? 0.03 : 0), y + 0.02, z + dz, 1, 1, 1); P(BX, white, x + (dz > 0 ? 0.03 : 0), y + 0.012, z + dz, 0.32, 0.024, 0.095); } };
    const bag = (x, y, z, col) => { P(BAGG, M(col), x, y, z, 1, 1, 1); P(HANDLE, M(new THREE.Color(col).multiplyScalar(0.6).getHex()), x, y + 0.23, z, 1, 1, 1); P(BX, gold, x, y + 0.17, z + 0.06, 0.04, 0.03, 0.01); };
    const hat = (x, y, z, col, cap) => { P(DOME, M(col), x, y, z, 0.12, 0.1, 0.12); if (cap) P(BX, M(col), x, y + 0.01, z + 0.13, 0.17, 0.012, 0.12); else P(CY, M(col), x, y + 0.005, z, 0.2, 0.012, 0.2); P(CY, M(new THREE.Color(col).multiplyScalar(0.7).getHex()), x, y + 0.03, z, 0.122, 0.025, 0.122); };
    const shades = (x, y, z, col) => { for (const sx of [-0.04, 0.04]) { P(RING, M(col), x + sx, y, z, 1, 1, 1); P(CY, M(0x30343f, { transparent: true, opacity: 0.8 }), x + sx, y, z, 0.032, 0.004, 0.032, 0, Math.PI / 2); } P(BX, M(col), x, y + 0.01, z, 0.02, 0.006, 0.006); };
    const bust = (x, y, z, metal) => { P(CO, M(0xf4f1ff), x, y + 0.18, z, 0.14, 0.36, 0.1); P(CY, M(0xf4f1ff), x, y + 0.42, z, 0.035, 0.14, 0.035); P(NECK, M(metal, { emissive: metal, emissiveIntensity: 0.15 }), x, y + 0.3, z + 0.03, 1, 1, 1, 0, 1.2); P(SP, M(0xff5c8a), x, y + 0.24, z + 0.07, 0.018, 0.018, 0.018); };
    switch (look) {
      case 'clothes': {
        const k = Math.round(store / 97) % 7;
        faceWall(k); sideWalls(k); roundRack(-w / 4 + 0.2, -d / 2 + 0.2, k); table(w / 4 - 0.3, -d / 2 + 0.5, k);
        mannequin(-w / 2 + 1.3, -0.7, def.col); mannequin(w / 2 - 1.3, -0.7, cols(k)[2]);
        garment(-w / 2 + 1.3, 1.62, -0.6, 0, kinds[0], def.col); garment(w / 2 - 1.3, 1.62, -0.6, 0, kinds[1 % kinds.length], cols(k)[2]);
        P(BX, M(0xfff7e6), -w / 2 + 0.25, 1.3, -1.8, 0.04, 2.0, 0.9);   // mirror
        break;
      }
      case 'shoes':
        wallShelf2(6, 5, (x, y, z, r, i) => sneaker(x, y, z, PASTEL[(r * 3 + i) % PASTEL.length], (r + i) % 4 === 0));
        for (const x of [-1.2, 1.2]) { P(CY, M(0xf2e8ff), x, 0.22, -d / 2 + 0.6, 0.45, 0.44, 0.45); sneaker(x - 0.1, 0.45, -d / 2 + 0.6, def.col); }
        table(0, -d / 2 - 0.3, 3); mannequin(-w / 2 + 1.3, -0.7, def.col);
        break;
      case 'bags':
        wallShelf2(6, 4, (x, y, z, r, i) => bag(x, y, z, PASTEL[(r + i * 2) % PASTEL.length]));
        P(BX, white, -1.2, 0.45, -d / 2, 2, 0.9, 0.7); for (let i = 0; i < 4; i++) bag(-1.9 + i * 0.47, 0.9, -d / 2, PASTEL[i + 3]);
        mannequin(w / 2 - 1.3, -0.7, def.col);
        break;
      case 'jewel': case 'glasses':
        glassCase(-w / 4, -d / 2 - 0.4, 2.2); glassCase(w / 4 - 0.4, -d / 2 + 0.8, 2.2);
        for (let i = 0; i < 6; i++) { if (look === 'glasses') shades(-w / 4 - 0.8 + i * 0.32, 0.95, -d / 2 - 0.4, PASTEL[i]); else P(RING, gold, -w / 4 - 0.8 + i * 0.32, 0.95, -d / 2 - 0.4, 1, 1, 1, 0, 0.4); }
        for (let i = 0; i < 4; i++) bust(w / 4 - 1.2 + i * 0.5, 0.9, -d / 2 + 0.8, [0xffd34e, 0xd9d9e3, 0xe8a598, 0xffd34e][i]);
        if (look === 'glasses') for (let r = 0; r < 4; r++) { P(BX, white, 0, 1.1 + r * 0.45, -d + 0.3, w - 1.4, 0.03, 0.12); for (let i = 0; i < 12; i++) shades(-w / 2 + 1 + i * ((w - 2) / 11), 1.16 + r * 0.45, -d + 0.34, PASTEL[(r + i) % PASTEL.length]); }
        else for (let i = 0; i < 6; i++) bust(-w / 2 + 1.1 + i * ((w - 2.2) / 5), 1.6, -d + 0.45, [0xffd34e, 0xd9d9e3, 0xe8a598][i % 3]);
        P(BX, M(0xfff7e6), -w / 2 + 0.25, 1.4, -d / 2, 0.04, 1.6, 0.9);
        break;
      case 'hats':
        wallShelf2(6, 5, (x, y, z, r, i) => hat(x, y, z - 0.05, PASTEL[(r * 2 + i) % PASTEL.length], (r + i) % 2 === 0));
        for (let i = 0; i < 3; i++) { P(CY, chrome, -1.2 + i * 1.2, 0.6, -d / 2, 0.02, 1.2, 0.02); P(SP, M(0xf4f1ff), -1.2 + i * 1.2, 1.3, -d / 2, 0.11, 0.13, 0.11); hat(-1.2 + i * 1.2, 1.38, -d / 2, PASTEL[i * 3], i === 1); }
        mannequin(-w / 2 + 1.3, -0.7, def.col);
        break;
      case 'food': case 'sweets': {
        for (let i = 0; i < 3; i++) P(BX, M(0x2b2350), -w / 2 + 1.6 + i * 1.5, 2.9, -d + 0.22, 1.5, 0.48, 0.04);
        P(BX, chrome, -w / 2 + 1.5, 0.5, -d + 0.6, 1.6, 1.0, 0.7); P(BX, darkM, -w / 2 + 1.5, 1.05, -d + 0.6, 1.4, 0.1, 0.5);
        P(BX, M(def.col), -w / 2 + 2.0, 1.25, -d + 0.6, 0.5, 0.4, 0.4);
        P(BX, chrome, w / 2 - 3.0, 1.1, -d + 0.45, 0.9, 0.6, 0.5); P(BX, basic(0x2b2350), w / 2 - 3.0, 1.15, -d + 0.71, 0.6, 0.3, 0.01);   // drinks machine
        // open front counter with a glass sneeze guard and the real menu items on show
        P(BX, M(def.col), -0.8, 0.5, -1.6, w - 3.2, 1.0, 0.7); P(BX, white, -0.8, 1.03, -1.6, w - 3.0, 0.06, 0.85);
        { const gl = new THREE.Mesh(BX, glassM); gl.position.set(-0.8, 1.45, -1.3); gl.scale.set(w - 3.4, 0.6, 0.03); s.add(gl); }
        const show = SHOWCASE[def.key] || SHOWCASE.cafe, x0 = -0.8 - (w - 3.2) / 2 + 0.35, step = (w - 3.9) / (show.length - 1);
        show.forEach((id, i) => foodAt(s, id, x0 + i * step, 1.06, -1.65, look === 'sweets' ? 0.22 : 0.26, 0.4));
        // back shelf with more products
        P(BX, white, w / 2 - 3.0, 1.9, -d + 0.3, 2.4, 0.04, 0.35);
        show.slice(0, 4).forEach((id, i) => foodAt(s, id, w / 2 - 3.9 + i * 0.6, 1.92, -d + 0.32, 0.2, 0.3));
        break;
      }
      case 'grocery': {
        // fruit & veg crates up front, shelves of real products behind
        const fruitCol = [[0xd62828, 0x8ac926], [0xff8c1a, 0xffb347], [0xf9c80e, 0xffe066], [0xe63946, 0xff4d6d]];
        fruitCol.forEach(([a, b], i) => { const x = -1.8 + i * 1.2; P(BX, M(0xb07d56), x, 0.55, -1.5, 1.0, 0.18, 0.7, 0, -0.25); for (let k = 0; k < 14; k++) P(SP, M(k % 3 ? a : b), x - 0.38 + (k % 7) * 0.125, 0.7 + Math.floor(k / 7) * 0.04, -1.62 + Math.floor(k / 7) * 0.22, 0.07, 0.07, 0.07); P(CY, M(0xb07d56), x - 0.42, 0.25, -1.5, 0.04, 0.5, 0.04); P(CY, M(0xb07d56), x + 0.42, 0.25, -1.5, 0.04, 0.5, 0.04); });
        const goods = ['water', 'chips', 'energybar', 'eggs', 'cookies', 'apple'];
        for (const x of [-w / 4, w / 4]) { P(BX, white, x, 0.9, -d / 2 - 0.4, 1.8, 1.8, 0.55); for (let r = 0; r < 3; r++) { P(BX, M(0xf4f1ff), x, 0.36 + r * 0.55, -d / 2 - 0.1, 1.8, 0.03, 0.1); for (let i = 0; i < 4; i++) foodAt(s, goods[(i + r + (x > 0 ? 2 : 0)) % goods.length], x - 0.66 + i * 0.44, 0.38 + r * 0.55, -d / 2 - 0.08, 0.19, 0); } }
        P(BX, M(0x2ec4b6), 0, 0.42, -d + 0.6, w - 2, 0.84, 0.7); for (let i = 0; i < 5; i++) foodAt(s, ['milk', 'juice', 'water', 'milk', 'juice'][i] === 'water' ? 'water' : 'water', -1.6 + i * 0.8, 0.86, -d + 0.6, 0.16);
        break;
      }
      case 'cars': {
        P(CY, M(0xe8e8f0), 0, 0.08, -d / 2, 2.4, 0.16, 2.4);
        P(CY, M(0xffffff), 0, 0.17, -d / 2, 2.5, 0.03, 2.5);
        break;
      }
      case 'pets': case 'eggs':
        // aquarium wall + pet beds / egg incubators
        { const aq = new THREE.Mesh(BX, new THREE.MeshPhongMaterial({ color: 0x5fd3ff, transparent: true, opacity: 0.55 })); aq.position.set(-w / 4, 1.5, -d + 0.5); aq.scale.set(2.6, 1.2, 0.6); s.add(aq); disposables.push(aq.material); }
        P(BX, darkM, -w / 4, 0.45, -d + 0.5, 2.7, 0.9, 0.65);
        for (let i = 0; i < 4; i++) P(SP, M(pal[i]), -w / 4 - 0.9 + i * 0.6, 1.4 + (i % 2) * 0.3, -d + 0.5, 0.12, 0.08, 0.05);
        if (look === 'eggs') for (let i = 0; i < 5; i++) { P(CY, M(0xffffff), -1.6 + i * 0.8, 0.45, -d / 2, 0.3, 0.9, 0.3); P(SP, M(pal[i]), -1.6 + i * 0.8, 1.15, -d / 2, 0.22, 0.3, 0.22); const dome = new THREE.Mesh(SP, glassM); dome.position.set(-1.6 + i * 0.8, 1.15, -d / 2); dome.scale.set(0.32, 0.4, 0.32); s.add(dome); }
        else for (let i = 0; i < 3; i++) { P(CY, M(pal[i + 2]), -1.4 + i * 1.4, 0.12, -d / 2 + 0.6, 0.5, 0.24, 0.5); P(CY, M(0xfff1e6), -1.4 + i * 1.4, 0.26, -d / 2 + 0.6, 0.38, 0.06, 0.38); }
        break;
      case 'atm':
        for (let i = 0; i < 3; i++) { P(BX, M(0x1d3557), -1.6 + i * 1.6, 0.9, -d + 0.6, 1.0, 1.8, 0.6); P(BX, basic(0x7fd6ff), -1.6 + i * 1.6, 1.3, -d + 0.92, 0.6, 0.4, 0.02); P(BX, gold, -1.6 + i * 1.6, 1.78, -d + 0.9, 1.0, 0.06, 0.04); }
        break;
      case 'cinema':
        for (let i = 0; i < 3; i++) P(BX, M(pal[i * 2]), -w / 2 + 1.5 + i * 2.2, 2.4, -d + 0.2, 1.4, 2.0, 0.05);
        P(BX, M(0xffd166), -w / 2 + 1.6, 0.55, -d / 2, 1.2, 1.1, 0.9);   // popcorn machine
        for (let i = 0; i < 8; i++) P(SP, M(0xfff3b0), -w / 2 + 1.25 + (i % 4) * 0.22, 1.2, -d / 2 - 0.2 + Math.floor(i / 4) * 0.3, 0.1, 0.1, 0.1);
        P(BX, darkM, 0, 2.2, -d + 0.15, 2.2, 1.2, 0.05);                   // door to the halls
        break;
      case 'arcade':
        for (let i = 0; i < 4; i++) { const x = -w / 2 + 1.2 + i * 1.6; P(BX, M(pal[i]), x, 0.95, -d + 0.6, 1.0, 1.9, 0.8); P(BX, basic(pal[(i + 3) % pal.length]), x, 1.45, -d + 1.02, 0.7, 0.5, 0.02); P(BX, darkM, x, 0.95, -d + 1.05, 0.9, 0.1, 0.25); }
        for (let i = 0; i < 2; i++) { P(CY, M(0xff70a6), -1 + i * 2, 0.5, -d / 2 + 0.4, 0.45, 1.0, 0.45); const cl = new THREE.Mesh(BX, glassM); cl.position.set(-1 + i * 2, 1.4, -d / 2 + 0.4); cl.scale.set(0.8, 0.8, 0.8); s.add(cl); }
        break;
      case 'books':
        wallShelf(0, 9, (x, y, z, r, i) => { for (let k = 0; k < 3; k++) P(BX, M(pal[(r + i + k) % pal.length]), x - 0.1 + k * 0.1, y + 0.17, z, 0.08, 0.3 + (k % 2) * 0.05, 0.22); });
        P(BX, M(0xb07d56), -1, 0.42, -d / 2 + 0.4, 1.6, 0.84, 0.9);
        for (let i = 0; i < 6; i++) P(BX, M(pal[i]), -1.6 + i * 0.24, 0.9, -d / 2 + 0.4, 0.2, 0.06, 0.28);
        P(CY, M(0xff9fc0), 1.2, 0.25, -d / 2 + 0.4, 0.5, 0.5, 0.5);
        break;
    }
  }
  // brandD(def) helper for decorate()
  function brandD(def) { return M(new THREE.Color(def.col).multiplyScalar(0.7).getHex()); }

  // car on a turntable in the showroom + pets in the pet shop window (real models, not batched)
  const turn = [];
  for (const [key, row, slot, lv] of LAYOUT) {
    const def = STORES[key], R = ROWS[row], c = R.slots[slot], [fx, fz] = R.at(c), y = lv ? F1 : 0, ry = R.rot, cs = Math.cos(ry), sn = Math.sin(ry);
    const toW = (lx, lz) => [fx + lx * cs + lz * sn, fz - lx * sn + lz * cs];
    if (def.look === 'cars') {
      const vd = VEHICLES.find((v) => v.id === 'mini') || VEHICLES.find((v) => v.kind === 'car');
      if (vd) { const car = buildVehicleMesh(vd, 0xff4d6d); const [x, z] = toW(0, -R.d / 2); car.position.set(x, y + 0.2, z); car.scale.setScalar(0.9); g.add(car); turn.push(car); coll(x - 2, x + 2, z - 2, z + 2, lv ? LV1 : LV0); }
    }
    if (def.look === 'pets' && !low) {
      ['dog', 'cat', 'rabbit'].forEach((t, i) => { try { const p = buildPetMesh(t); const [x, z] = toW(-1.4 + i * 1.4, -R.d / 2 + 0.6); p.position.set(x, y + 0.3, z); p.rotation.y = ry + 0.3; p.scale.setScalar(0.7); g.add(p); } catch { /* model optional */ } });
    }
  }

  // ================= food court seating (ground, west) =================
  for (let r = 0; r < 4; r++) for (let cI = 0; cI < 2; cI++) {
    const x = -22 + cI * 5, z = -6 + r * 5.2;
    B.add(CY, M(0xffffff), x, 0.74, z, 0, 0.75, 0.05, 0.75); B.add(CY, chrome, x, 0.37, z, 0, 0.06, 0.74, 0.06);
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + 0.4; seats.push({ x: IX + x + Math.cos(a) * 1.05, y: 0, z: IZ + z + Math.sin(a) * 1.05, h: 0.51, rot: Math.atan2(-Math.cos(a), -Math.sin(a)) }); B.add(CY, M([0xff70a6, 0x4cc9f0, 0xffd166, 0x9b5de5][(k + r) % 4]), x + Math.cos(a) * 1.05, 0.46, z + Math.sin(a) * 1.05, 0, 0.26, 0.08, 0.26); B.add(CY, chrome, x + Math.cos(a) * 1.05, 0.23, z + Math.sin(a) * 1.05, 0, 0.04, 0.46, 0.04); }
    B.add(CY, M(0xffb703), x, 2.3, z, 0, 0.05, 3.2, 0.05); B.add(CO, M([0xff70a6, 0x4cc9f0][(r + cI) % 2]), x, 3.9, z, 0, 1.6, 0.6, 1.6);
    colliders.push({ x: IX + x, z: IZ + z, r: 1.1, ...LV0 });
  }
  sign('🍔 ' + L({ en: 'Food Court', he: 'מתחם האוכל' }), -20, 4.0, -VZ + 0.3, 0, 4.2, 0.8, { bg: '#ff6b35', fg: '#ffffff' });

  // ================= first floor: kids' play zone (west) and lounge (east) =================
  { // soft-play: padded floor, slide, ball pit, climbing blocks
    box(M(0x9be7ff), -20, F1 + 0.03, 0, 10, 0.06, 16);
    const pit = [-21, 4];
    B.add(CY, M(0xff70a6), pit[0], F1 + 0.35, pit[1], 0, 2.2, 0.7, 2.2);
    for (let i = 0; i < 60; i++) { const a = i * 2.4, r = Math.sqrt((i % 20) / 20) * 1.9; B.add(SP, M([0xff595e, 0xffca3a, 0x8ac926, 0x1982c4, 0x6a4c93][i % 5]), pit[0] + Math.cos(a) * r, F1 + 0.72 + (i % 3) * 0.08, pit[1] + Math.sin(a) * r, 0, 0.14, 0.14, 0.14); }
    colliders.push({ x: IX + pit[0], z: IZ + pit[1], r: 2.3, ...LV1 });
    // slide tower
    box(M(0xffd166), -22, F1 + 1.0, -5, 2, 2, 2); box(M(0x06d6a0), -22, F1 + 2.05, -5, 2.2, 0.1, 2.2);
    const sl = addMesh(BX, M(0xff70a6), -19.6, F1 + 1.05, -5); sl.scale.set(3.4, 0.12, 1.0); sl.rotation.z = -0.55;
    for (let i = 0; i < 4; i++) box(M([0xff595e, 0x1982c4, 0x8ac926, 0xffca3a][i]), -24.5 + (i % 2) * 1.1, F1 + 0.3 + Math.floor(i / 2) * 0.6, -1 + (i % 2) * 0.4, 1, 0.6, 1);
    coll(-23.2, -17.8, -6.1, -3.9, LV1); coll(-25.2, -23, -1.6, 0.9, LV1);
    sign('🧸 ' + L({ en: 'Kids Zone', he: 'מתחם הילדים' }), -20, F1 + 3.2, -VZ + 0.3, Math.PI, 3.4, 0.7, { bg: '#4cc9f0', fg: '#ffffff' });
  }
  { // lounge: sofas, coffee tables, big plants, a giant screen
    for (const [x, z, r] of [[20, -5, Math.PI / 2], [20, 5, Math.PI / 2], [24, -5, -Math.PI / 2], [24, 5, -Math.PI / 2]]) {
      const so = new THREE.Group(); so.position.set(x, F1, z); so.rotation.y = r;
      const p = (sx, sy, sz, px, py, pz, m) => { const o = new THREE.Mesh(BX, m); o.scale.set(sx, sy, sz); o.position.set(px, py, pz); so.add(o); };
      p(2.6, 0.45, 0.95, 0, 0.25, 0, M(0x9b5de5)); p(2.6, 0.6, 0.25, 0, 0.7, -0.38, M(0x9b5de5)); p(0.25, 0.65, 0.95, -1.3, 0.4, 0, M(0x7b3fd0)); p(0.25, 0.65, 0.95, 1.3, 0.4, 0, M(0x7b3fd0));
      for (const o of [-0.8, 0, 0.8]) seats.push({ x: IX + x + Math.cos(r) * o + Math.sin(r) * 0.1, y: F1, z: IZ + z - Math.sin(r) * o + Math.cos(r) * 0.1, h: 0.49, rot: r });
      B.addObject(so); coll(x - 0.6, x + 0.6, z - 1.4, z + 1.4, LV1);
    }
    for (const z of [-5, 5]) { B.add(CY, M(0xffffff), 22, F1 + 0.4, z, 0, 0.6, 0.06, 0.6); B.add(CY, chrome, 22, F1 + 0.2, z, 0, 0.08, 0.4, 0.08); colliders.push({ x: IX + 22, z: IZ + z, r: 0.7, ...LV1 }); }
    palm(29.5, -8, F1, 1); palm(29.5, 8, F1, 1);
    const screen = addMesh(new THREE.PlaneGeometry(5, 2.8), basic(0x7c5cff), HW - 0.25, F1 + 2.6, 0); screen.rotation.y = -Math.PI / 2; disposables.push(screen.geometry);
    sign('★ ' + L({ en: 'Welcome to Lumora Mall', he: 'ברוכים הבאים לקניון לומורה' }) + ' ★', HW - 0.3, F1 + 2.6, 0, -Math.PI / 2, 4.6, 1.0, { bg: '#7c5cff', fg: '#ffffff' });
  }
  // floor labels by the escalators/elevator
  sign('0 · ' + L({ en: 'Ground floor', he: 'קומת קרקע' }), -10.9, 3.4, ESC.z0 + 0.2, Math.PI, 2.6, 0.5, { bg: '#ffffff', fg: '#7c5cff' });
  sign('1 · ' + L({ en: 'First floor', he: 'קומה 1' }), -10.9, F1 + 2.4, ESC.z1 - 1.5, 0, 2.6, 0.5, { bg: '#ffffff', fg: '#7c5cff' });
  // directory boards
  for (const [x, z, ry, y] of [[-5, 14.5, Math.PI, 0], [5, -13, 0, F1]]) {
    box(darkM, x, y + 1.1, z, 1.6, 2.2, 0.2);
    sign(L({ en: 'Directory', he: 'מדריך הקניון' }), x, y + 2.0, z + (ry ? -0.12 : 0.12), ry, 1.4, 0.35, { bg: '#7c5cff', fg: '#ffffff' });
    coll(x - 0.9, x + 0.9, z - 0.2, z + 0.2, y ? LV1 : LV0);
  }
  // planters along the galleries
  for (const x of [-20, -8, 8]) { B.add(CY, white, x, F1 + 0.35, -11.2, 0, 0.5, 0.7, 0.5); B.add(SP, M(0x58c46c), x, F1 + 0.95, -11.2, 0, 0.65, 0.55, 0.65); colliders.push({ x: IX + x, z: IZ - 11.2, r: 0.55, ...LV1 }); }

  B.build(g);

  // ================= lights =================
  for (const [x, y, z, c, i] of [[0, 8.5, 0, 0xfff1dc, 60], [-20, 3.8, 0, 0xffd9b8, 26], [20, 3.8, 0, 0xffd9f0, 26], [0, 3.8, -17, 0xffe4f2, 24], [0, 9, -16, 0xfff1dc, 30], [0, 9, 16, 0xe8dcff, 30]]) {
    if (low && i < 50) continue;
    const l = new Lamp(c, i, 40, 1.3); l.position.set(x, y, z); g.add(l); lights.push(l);
  }

  // ================= shoppers =================
  const loops = [
    { y: 0, pts: [[-8, -12], [20, -12], [20, 13], [-8, 13]] },
    { y: F1, pts: [[-16.5, -12.3], [17, -12.3], [17, 12.8], [-16.5, 12.8]] },
  ];
  const nShop = low ? 3 : 8;
  for (let i = 0; i < nShop; i++) {
    const lp = loops[i % 2], ch = buildCharacter(randomLook());
    const seg = i % 4, a = lp.pts[seg];
    ch.root.position.set(IX + a[0], lp.y, IZ + a[1]); scene.add(ch.root);
    npcs.push({ c: ch, lp, seg, dir: i % 3 ? 1 : -1, pause: Math.random() * 3, t: Math.random(), speed: 1.1 + Math.random() * 0.4 });
  }

  // ================= floor function, update, camera =================
  const groundFn = (x, z, y) => {
    const lx = x - IX, lz = z - IZ;
    if (inCab(lx, lz) && Math.abs(y - lift.y) < 2.6) return lift.y;
    if (lz >= ESC.z1 - 0.01 && lz <= ESC.z0 && ((lx >= ESC.up[0] && lx <= ESC.up[1]) || (lx >= ESC.down[0] && lx <= ESC.down[1]))) return rampY(lz);
    const inVoid = Math.abs(lx) < VX && Math.abs(lz) < VZ;
    if (y > 2.5 && !inVoid) return F1;
    return 0;
  };
  setInteriorGround(groundFn);

  let T = 0, bubbleT = 0;
  function update(dt, pp) {
    T += dt;
    const lx = pp.x - IX, lz = pp.z - IZ;
    // fountain + spinning showroom car
    jets.forEach((j, i) => { j.scale.y = 0.6 + Math.sin(T * 3 + i) * 0.25; });
    spout.scale.y = 0.85 + Math.sin(T * 4) * 0.15;
    turn.forEach((o) => { o.rotation.y += dt * 0.4; });
    // escalator steps travel along the slope
    for (const st of escSteps) {
      st.u = (st.u + (dt * 0.55) / len * (st.dir < 0 ? 1 : 1)) % 1;
      const u = st.dir < 0 ? st.u : 1 - st.u, z = ESC.z0 - u * run;
      st.m.position.set(st.m.position.x, rampY(z) + 0.02, z);
    }
    // ride the escalator: the belt carries the player
    const onUp = lx >= ESC.up[0] && lx <= ESC.up[1], onDown = lx >= ESC.down[0] && lx <= ESC.down[1];
    if ((onUp || onDown) && lz >= ESC.z1 - 0.3 && lz <= ESC.z0 + 0.1 && Math.abs(pp.y - rampY(lz)) < 0.7) pp.z += (onUp ? -1 : 1) * 1.3 * dt;
    // elevator: step in, it closes and travels to the other floor; call it from either landing
    const here = inCab(lx, lz) && Math.abs(pp.y - lift.y) < 1.2;
    if (!lift.moving) {
      if (here && !lift.ridden) { lift.wait += dt; if (lift.wait > 1.0) { lift.target = lift.y < 1 ? F1 : 0; lift.moving = true; lift.ridden = true; lift.wait = 0; } }
      else if (!here) {
        lift.wait = 0; lift.ridden = false;
        const atLevel = pp.y > 2.5 ? F1 : 0;
        const callDist = Math.hypot(lx - (atLevel ? LIFT.x1 + 1.4 : LIFT.x0 - 1.4), lz - lcz);
        if (callDist < 2.2 && Math.abs(lift.y - atLevel) > 0.1) { lift.target = atLevel; lift.moving = true; }
      }
    } else {
      const d = lift.target - lift.y, step = Math.sign(d) * Math.min(Math.abs(d), dt * 1.8);
      lift.y += step; if (here) pp.y = Math.max(pp.y, lift.y);
      if (Math.abs(lift.target - lift.y) < 0.001) { lift.y = lift.target; lift.moving = false; }
    }
    liftG.position.y = lift.y;
    setDoor(door0, !lift.moving && lift.y < 0.1, LV0); setDoor(door1, !lift.moving && lift.y > F1 - 0.1, LV1);
    // NPCs: clerks face the player, shoppers stroll around their storey's loop
    for (const n of npcs) {
      const r = n.c.root;
      if (n.clerk) { n.c.animate(dt, 0); const dx = pp.x - r.position.x, dz = pp.z - r.position.z; if (Math.hypot(dx, dz) < 7 && Math.abs(pp.y - n.y) < 2) r.rotation.y = Math.atan2(dx, dz); continue; }
      if (n.pause > 0) { n.pause -= dt; n.c.animate(dt, 0); continue; }
      const pts = n.lp.pts, nxt = pts[(n.seg + (n.dir > 0 ? 1 : 0) + pts.length) % pts.length], from = pts[(n.seg + (n.dir > 0 ? 0 : 1)) % pts.length];
      void from;
      const tx = IX + nxt[0], tz = IZ + nxt[1], dx = tx - r.position.x, dz = tz - r.position.z, dist = Math.hypot(dx, dz);
      if (dist < 0.2) { n.seg = (n.seg + n.dir + pts.length) % pts.length; if (Math.random() < 0.35) n.pause = 1.5 + Math.random() * 3; continue; }
      const st = Math.min(dist, n.speed * dt); r.position.x += (dx / dist) * st; r.position.z += (dz / dist) * st;
      const want = Math.atan2(dx, dz); let df = want - r.rotation.y; df = Math.atan2(Math.sin(df), Math.cos(df)); r.rotation.y += df * Math.min(1, dt * 6);
      n.c.animate(dt, n.speed);
    }
    void bubbleT;
  }
  function dispose() {
    setInteriorGround(null);
    scene.remove(g);
    npcs.forEach((n) => { scene.remove(n.c.root); disposeTree(n.c.root); });
    disposeTree(g, (q) => disposables.includes(q));
    disposables.forEach((d) => d.dispose?.());
    mats.forEach((m) => m.dispose());
    lights.forEach((l) => l.dispose?.());
  }
  const blocksCamera = (x, y, z) => {
    const lx = x - IX, lz = z - IZ;
    if (lx < -HW + 0.45 || lx > HW - 0.45 || lz < -HD + 0.45 || lz > HD - 0.35 || y > CEIL - 0.3) return true;
    const inVoid = Math.abs(lx) < VX && Math.abs(lz) < VZ;
    return !inVoid && y > F1 - SLAB - 0.25 && y < F1 + 0.3;
  };
  const spawn = { x: IX, z: IZ + HD - 3, rot: Math.PI };
  return { seats, debug: () => ({ lift: { ...lift }, g: (x, z, y) => groundFn(x, z, y) }), group: g, zones, colliders, spawn, update, dispose, blocksCamera, bounds: { minX: IX - HW, maxX: IX + HW, minZ: IZ - HD, maxZ: IZ + HD + 2 } };
}
