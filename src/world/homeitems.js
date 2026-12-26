// Home design catalog: furniture (every model in many colours), wallpapers, floors and lighting.
// Items are real 3D models from furniture.js; placed items are saved in s.homeDecor.items as { uid, id, x, z, r }.
import * as THREE from 'three';
import * as F from './furniture.js';
import { cabinet, clawBox } from './arcade3d.js';

const tx = (en, he) => ({ en, he });
export const HOME_CATS = [
  ['sofa', tx('Sofas & seats', 'ספות וכורסאות'), 'sofa'],
  ['table', tx('Tables & desks', 'שולחנות'), 'grid'],
  ['bed', tx('Beds', 'מיטות'), 'bed'],
  ['storage', tx('Storage', 'ארונות ומדפים'), 'box'],
  ['kitchen', tx('Kitchen', 'מטבח'), 'food'],
  ['bath', tx('Bathroom', 'חדר רחצה'), 'water'],
  ['light', tx('Lamps', 'מנורות'), 'bulb'],
  ['plant', tx('Plants', 'צמחים'), 'leaf'],
  ['rug', tx('Rugs', 'שטיחים'), 'layers'],
  ['fun', tx('Fun & tech', 'כיף וטכנולוגיה'), 'gamepad'],
  ['decor', tx('Decor', 'קישוטים'), 'sparkle'],
];
export const COLORS = [
  [0xff7aa2, tx('Pink', 'ורוד')], [0xb69cff, tx('Lilac', 'סגול')], [0x6ec6ff, tx('Sky', 'תכלת')], [0x5ad1c6, tx('Mint', 'מנטה')],
  [0x8be08b, tx('Green', 'ירוק')], [0xffd34e, tx('Sunny', 'צהוב')], [0xff9f5a, tx('Orange', 'כתום')], [0xff5c5c, tx('Red', 'אדום')],
  [0xf6e7d3, tx('Cream', 'שמנת')], [0x9c6644, tx('Walnut', 'אגוז')], [0x4a5d7e, tx('Navy', 'כחול כהה')], [0x3a3a46, tx('Graphite', 'אפור כהה')],
];
// base models: id, category, name, price, size [w, d] for placement / collision, build(color), colourable, y (wall/ceiling height)
const BASE = [
  ['sofa_s', 'sofa', tx('Love seat', 'ספה זוגית'), 180, [1.6, 0.95], (c) => F.sofa(1.6, c), 1],
  ['sofa_m', 'sofa', tx('Sofa', 'ספה'), 260, [2.2, 0.95], (c) => F.sofa(2.2, c), 1],
  ['sofa_l', 'sofa', tx('Big family sofa', 'ספה משפחתית'), 380, [2.9, 0.95], (c) => F.sofa(2.9, c), 1],
  ['armchair', 'sofa', tx('Armchair', 'כורסה'), 120, [0.9, 0.85], (c) => F.armchair(c), 1],
  ['beanbag', 'sofa', tx('Bean bag', 'פוף'), 60, [0.85, 0.85], (c) => F.beanbag(c), 1],
  ['bench', 'sofa', tx('Bench', 'ספסל'), 90, [1.8, 0.55], (c) => F.bench(1.8, c), 1],
  ['chair', 'sofa', tx('Chair', 'כיסא'), 45, [0.5, 0.5], (c) => F.chair(c), 1],
  ['office_chair', 'sofa', tx('Gaming chair', 'כיסא גיימינג'), 110, [0.6, 0.6], (c) => F.officeChair(c), 1],
  ['stool', 'sofa', tx('Bar stool', 'שרפרף בר'), 40, [0.45, 0.45], (c) => F.stool(c), 1],
  ['coffee_table', 'table', tx('Coffee table', 'שולחן סלון'), 80, [1.1, 0.6], () => F.coffeeTable(1.1, 0.6), 0],
  ['dining4', 'table', tx('Round dining set', 'פינת אוכל עגולה'), 240, [2.0, 2.0], (c) => F.diningSet(1.1, 1.1, 4, c, 0xf6e7d3, true, true), 1],
  ['dining6', 'table', tx('Family dining table', 'שולחן אוכל משפחתי'), 320, [2.4, 1.9], (c) => F.diningSet(2.0, 0.95, 6, c, 0xf6e7d3, true), 1],
  ['desk_pc', 'table', tx('Desk with computer', 'שולחן עבודה עם מחשב'), 350, [1.4, 0.75], () => F.desk(1.4, 0.7, 0xe2b98a, true, 'pc'), 0],
  ['desk', 'table', tx('Study desk', 'שולחן כתיבה'), 140, [1.3, 0.7], (c) => F.desk(1.3, 0.65, c, false), 1],
  ['meeting', 'table', tx('Long table', 'שולחן ארוך'), 420, [3.6, 2.4], (c) => F.meetingTable(3.2, c), 1],
  ['bed_single', 'bed', tx('Single bed', 'מיטת יחיד'), 160, [1.1, 2.1], (c) => F.bed(1.0, 2.0, c), 1],
  ['bed_double', 'bed', tx('Double bed', 'מיטה זוגית'), 280, [1.75, 2.2], (c) => F.bed(1.6, 2.1, c), 1],
  ['bed_king', 'bed', tx('King size bed', 'מיטת קינג'), 420, [2.05, 2.3], (c) => F.bed(1.95, 2.2, c), 1],
  ['nightstand', 'bed', tx('Nightstand with lamp', 'שידת לילה עם מנורה'), 70, [0.5, 0.45], () => F.nightstand(true), 0],
  ['wardrobe', 'storage', tx('Wardrobe', 'ארון בגדים'), 220, [1.85, 0.65], (c) => F.wardrobe(1.8, c), 1],
  ['dresser', 'storage', tx('Dresser with mirror', 'שידה עם מראה'), 160, [1.25, 0.5], (c) => F.dresser(1.2, c), 1],
  ['bookcase', 'storage', tx('Bookcase', 'כוננית ספרים'), 150, [1.6, 0.4], (c) => F.bookcase(1.6, 2.0, 0.36, c), 1],
  ['bookcase_low', 'storage', tx('Low shelf', 'כוננית נמוכה'), 90, [1.4, 0.4], (c) => F.bookcase(1.4, 1.0, 0.36, c, 2), 1],
  ['cabinet', 'storage', tx('Filing cabinet', 'ארונית מגירות'), 70, [0.5, 0.6], (c) => F.filingCabinet(c), 1],
  ['lockers', 'storage', tx('Locker row', 'לוקרים'), 200, [2.7, 0.55], () => F.lockers(6), 0],
  ['kitchen', 'kitchen', tx('Kitchen counter', 'מטבח עם כיריים'), 480, [3.6, 0.7], (c) => F.kitchenRun(3.6, c), 1],
  ['fridge', 'kitchen', tx('Fridge', 'מקרר'), 260, [0.8, 0.7], (c) => F.fridge(c), 1],
  ['coffee_machine', 'kitchen', tx('Coffee machine', 'מכונת קפה'), 120, [0.5, 0.45], () => F.coffeeMachine(), 0],
  ['water_cooler', 'kitchen', tx('Water cooler', 'מתקן מים'), 80, [0.4, 0.4], () => F.waterCooler(), 0],
  ['bar', 'kitchen', tx('Bar counter', 'דלפק בר'), 260, [2.4, 0.8], (c) => F.counterBar(2.4, c), 1],
  ['bathtub', 'bath', tx('Bathtub', 'אמבטיה'), 300, [0.85, 1.75], (c) => F.bathtub(c === 0xf6e7d3 ? 0xffffff : c), 1],
  ['toilet', 'bath', tx('Toilet', 'אסלה'), 90, [0.5, 0.7], () => F.toilet(), 0],
  ['vanity', 'bath', tx('Sink & mirror', 'כיור עם מראה'), 150, [0.95, 0.55], (c) => F.vanity(0.9, c), 1],
  ['shower', 'bath', tx('Shower', 'מקלחון'), 220, [0.95, 0.95], () => F.showerBox(), 0],
  ['floor_lamp', 'light', tx('Floor lamp', 'מנורה עומדת'), 70, [0.4, 0.4], (c) => F.floorLamp(c), 1],
  ['table_lamp', 'light', tx('Table lamp', 'מנורת שולחן'), 35, [0.3, 0.3], (c) => F.tableLamp(c), 1],
  ['chandelier', 'light', tx('Chandelier', 'נברשת'), 400, [0.3, 0.3], (c) => F.chandelier(c), 1, 4.2],
  ['pendant', 'light', tx('Pendant lamp', 'מנורה תלויה'), 80, [0.3, 0.3], (c) => F.pendant(c), 1, 4.2],
  ['plant_big', 'plant', tx('Leafy plant', 'צמח עלים גדול'), 50, [0.6, 0.6], (c) => F.plant(0, c), 1],
  ['cactus', 'plant', tx('Cactus', 'קקטוס'), 40, [0.5, 0.5], (c) => F.plant(1, c), 1],
  ['tree', 'plant', tx('Indoor tree', 'עץ בעציץ'), 120, [0.7, 0.7], (c) => F.plant(2, c), 1],
  ['flowers', 'plant', tx('Flower pot', 'עציץ פרחים'), 25, [0.3, 0.3], (c) => F.plant(3, c), 1],
  ['tv', 'fun', tx('TV & console', 'טלוויזיה וקונסולה'), 420, [1.9, 0.45], () => F.tvUnit(1.9), 0],
  ['arcade', 'fun', tx('Arcade machine', 'מכונת ארקייד'), 650, [0.85, 0.85], () => cabinet('race'), 0],
  ['claw', 'fun', tx('Claw machine', 'מכונת מנוף'), 700, [1.0, 1.0], () => clawBox(), 0],
  ['aquarium', 'fun', tx('Aquarium', 'אקווריום'), 380, [1.7, 0.55], () => F.aquarium(1.6), 0],
  ['popcorn', 'fun', tx('Popcorn machine', 'מכונת פופקורן'), 300, [0.75, 0.6], () => F.popcornMachine(), 0],
  ['cat_tree', 'fun', tx('Cat tree', 'עץ חתולים'), 150, [0.75, 0.75], () => F.catTree(), 0],
  ['ball_rack', 'fun', tx('Bowling balls', 'כדורי באולינג'), 180, [1.7, 0.45], () => F.ballRack(10), 0],
  ['globe', 'decor', tx('Globe', 'גלובוס'), 45, [0.35, 0.35], () => F.globe(), 0],
  ['balloons', 'decor', tx('Balloon bunch', 'זר בלונים'), 30, [0.4, 0.4], (c) => F.balloonBunch([c, 0xffd34e, 0xffffff]), 1],
  ['mannequin', 'decor', tx('Mannequin', 'בובת תצוגה'), 140, [0.5, 0.5], (c) => F.mannequin(c, 0x3a86ff, 0xffd34e), 1],
  ['clothes_rack', 'decor', tx('Clothes rack', 'מתלה בגדים'), 160, [1.7, 0.6], () => F.clothesRack(1.6), 0],
  ['trophies', 'decor', tx('Trophy case', 'ויטרינת גביעים'), 260, [1.6, 0.5], () => F.trophyCase(1.6), 0],
  ['flag', 'decor', tx('Flag', 'דגל'), 60, [0.4, 0.4], (c) => F.flag(c, 0xffffff), 1],
  ['luggage', 'decor', tx('Luggage cart', 'עגלת מזוודות'), 120, [1.0, 0.6], () => F.luggageCart(), 0],
];
const RUGS = [['stripe', tx('Striped rug', 'שטיח פסים')], ['dots', tx('Dotted rug', 'שטיח נקודות')], ['round', tx('Round star rug', 'שטיח עגול עם כוכב')]];

export const HOME_ITEMS = [];
for (const [id, cat, name, price, size, build, colourable, y] of BASE) {
  if (colourable) COLORS.forEach(([c, cn], i) => HOME_ITEMS.push({ id: `${id}_${i}`, base: id, cat, name: { en: `${name.en} · ${cn.en}`, he: `${name.he} · ${cn.he}` }, price: price + (i % 4) * 5, size, color: c, build: () => build(c), y }));
  else HOME_ITEMS.push({ id, base: id, cat, name, price, size, build: () => build(), y });
}
for (const [k, name] of RUGS) COLORS.forEach(([c, cn], i) => {
  const big = k === 'round' ? [2.6, 2.6] : [3.0, 2.0];
  HOME_ITEMS.push({ id: `rug_${k}_${i}`, base: 'rug_' + k, cat: 'rug', name: { en: `${name.en} · ${cn.en}`, he: `${name.he} · ${cn.he}` }, price: 60 + (i % 3) * 10, size: big, color: c, flat: true, build: () => F.rug(big[0], big[1], c, 0xffffff, k) });
});
for (const it of HOME_ITEMS) it.price = Math.round(it.price * 1.2);   // city-wide price rise
export const homeItemById = Object.fromEntries(HOME_ITEMS.map((x) => [x.id, x]));
export function buildHomeItem(id) {
  const it = homeItemById[id]; if (!it) return null;
  const g = it.build(); g.userData.homeItem = id;
  return g;
}

// wallpapers: colour x pattern
export const WALL_PATTERNS = [['plain', tx('Plain', 'חלק')], ['stripes', tx('Stripes', 'פסים')], ['dots', tx('Polka dots', 'נקודות')], ['hearts', tx('Hearts', 'לבבות')], ['stars', tx('Stars', 'כוכבים')], ['bricks', tx('Bricks', 'לבנים')]];
export const WALL_COLORS = [0xfde2f3, 0xf7e8ff, 0xe3f2ff, 0xe8fff1, 0xfff6d6, 0xffe9d6, 0xffffff, 0xf3e9dc, 0xd9e7ff, 0xffd6e8, 0xd8f5e3, 0x2b2d42];
export const FLOOR_KINDS = [['wood', tx('Wood planks', 'פרקט עץ')], ['tile', tx('Tiles', 'אריחים')], ['carpet', tx('Carpet', 'שטיח מקיר לקיר')], ['check', tx('Checkers', 'משבצות')], ['marble', tx('Marble', 'שיש')]];
export const FLOOR_COLORS = [0xe6c49a, 0xc08552, 0x9c6644, 0xf1e4cc, 0xffffff, 0xe7f6f2, 0xffd6e8, 0xd9e7ff, 0xb69cff, 0x495057, 0xffe08a, 0x8be08b];
export const LIGHTS = [
  ['warm', tx('Warm', 'חמימה'), 0xffe4cc, 1], ['bright', tx('Bright day', 'יום בהיר'), 0xffffff, 1.3], ['cool', tx('Cool', 'קרירה'), 0xcfe6ff, 1.05],
  ['pink', tx('Pink glow', 'זוהר ורוד'), 0xffb3e0, 1.05], ['party', tx('Party purple', 'מסיבה סגולה'), 0xb46bff, 1.1], ['sunset', tx('Sunset', 'שקיעה'), 0xffb070, 1.05],
  ['cozy', tx('Cozy dim', 'אווירה רגועה'), 0xffd29a, 0.6], ['mint', tx('Mint fresh', 'מנטה רעננה'), 0xb8ffe0, 1.05],
];
export const DESIGN_PRICES = { wall: 48, floor: 60, light: 36 };

const css = (c) => '#' + new THREE.Color(c).getHexString();
export function wallTexture(color, pattern) {
  return F.canvasTex(`wall${color}|${pattern}`, 256, 256, (x, w, h) => {
    const base = new THREE.Color(color), dark = base.clone().multiplyScalar(0.9), light = base.clone().lerp(new THREE.Color(0xffffff), 0.5);
    x.fillStyle = css(base); x.fillRect(0, 0, w, h);
    x.fillStyle = css(pattern === 'hearts' || pattern === 'stars' ? light : dark);
    if (pattern === 'stripes') for (let i = 0; i < 8; i += 2) x.fillRect(i * 32, 0, 32, h);
    else if (pattern === 'dots') for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.beginPath(); x.arc(32 + i * 64 + (j % 2) * 32, 32 + j * 64, 10, 0, 7); x.fill(); }
    else if (pattern === 'hearts' || pattern === 'stars') { x.fillStyle = css(base.clone().lerp(new THREE.Color(pattern === 'hearts' ? 0xff7aa2 : 0xffd34e), 0.45)); x.font = '34px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) x.fillText(pattern === 'hearts' ? '♥' : '★', 32 + i * 64 + (j % 2) * 32, 32 + j * 64); }
    else if (pattern === 'bricks') { x.strokeStyle = css(dark); x.lineWidth = 4; for (let j = 0; j < 8; j++) { x.beginPath(); x.moveTo(0, j * 32); x.lineTo(w, j * 32); x.stroke(); for (let i = 0; i < 5; i++) { const xx = i * 64 + (j % 2) * 32; x.beginPath(); x.moveTo(xx, j * 32); x.lineTo(xx, j * 32 + 32); x.stroke(); } } }
  });
}
export function floorTexture(color, kind) {
  return F.canvasTex(`floor${color}|${kind}`, 256, 256, (x, w, h) => {
    const c = new THREE.Color(color), d = c.clone().multiplyScalar(0.88), l = c.clone().lerp(new THREE.Color(0xffffff), 0.35);
    if (kind === 'wood') { for (let r = 0; r < 8; r++) for (let k = 0; k < 2; k++) { x.fillStyle = css(c.clone().multiplyScalar(0.9 + ((r * 7 + k * 3) % 5) * 0.035)); const off = (r % 2) * 64; x.fillRect((k * 128 + off) % 256, r * 32, 128, 32); if (off) x.fillRect((k * 128 + off) % 256 - 256, r * 32, 128, 32); } x.strokeStyle = 'rgba(80,40,20,.2)'; x.lineWidth = 2; for (let r = 0; r <= 8; r++) { x.beginPath(); x.moveTo(0, r * 32); x.lineTo(w, r * 32); x.stroke(); } }
    else if (kind === 'tile') { x.fillStyle = css(c); x.fillRect(0, 0, w, h); x.strokeStyle = css(d); x.lineWidth = 4; for (let i = 0; i <= 4; i++) { x.beginPath(); x.moveTo(i * 64, 0); x.lineTo(i * 64, h); x.stroke(); x.beginPath(); x.moveTo(0, i * 64); x.lineTo(w, i * 64); x.stroke(); } }
    else if (kind === 'carpet') { x.fillStyle = css(c); x.fillRect(0, 0, w, h); for (let i = 0; i < 1500; i++) { x.fillStyle = i % 2 ? css(d) : css(l); x.fillRect((i * 37) % w, (i * 91 + i * i) % h, 2, 2); } }
    else if (kind === 'check') { x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h); x.fillStyle = css(c); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) x.fillRect(i * 64, j * 64, 64, 64); }
    else { x.fillStyle = css(l); x.fillRect(0, 0, w, h); x.strokeStyle = css(d); x.lineWidth = 2; for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(0, 40 * i + 10); x.bezierCurveTo(80, 40 * i - 20, 170, 40 * i + 50, w, 40 * i); x.stroke(); } x.strokeStyle = '#ffffff'; x.lineWidth = 3; x.strokeRect(0, 0, 128, 128); x.strokeRect(128, 128, 128, 128); }
  });
}
