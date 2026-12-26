// Real shifts inside the workplace (2 in-game hours, a live timer on screen):
//  waiter  – customers walk in and sit; hand them the menu, take the order, pick the dishes up at the kitchen pass,
//            serve the right table, then collect the bill and the tip.
//  cook    – order tickets arrive in the kitchen; build each dish from its ingredients and ring the bell.
//  seller  – customers ask for something (type + colour); advise them, then do the checkout and the change.
//  cashier – customers bring their shopping; scan every item and give the right change.
// Jobs without a role keep the classic shift game. Pay = base × rank × quality + every tip you earned.
import * as THREE from 'three';
import { h, openPanel, closePanel, setPanelBody, toast, icon } from '../ui/dom.js';
import { photo } from '../ui/thumbs.js';
import { t, L } from '../core/i18n.js';
import { st, earn, addXP, changeNeeds, markDirty, addNews, cityRule } from '../core/state.js';
import { bus } from '../core/events.js';
import { JOBS, JOB_RANKS, FOOD_MENUS, GROCERIES, clothesOf, placeById } from '../world/data.js';
import { buildCharacter, randomLook } from '../world/character.js';
import { disposeTree } from '../world/mats.js';
import { buildFood, hasFood } from '../world/foods3d.js';
import { drawIcon } from '../ui/icons.js';
import { jobShift } from '../ui/minigames.js';
import { clockIn, takeLateFine } from '../ui/jobs.js';

const tx = (en, he) => ({ en, he });
export const SHIFT_MIN = 120;                       // 2 in-game hours
const rankOf = (jobId) => { const n = st().jobs.shifts[jobId] || 0; let r = JOB_RANKS[0]; for (const x of JOB_RANKS) if (n >= x.at) r = x; return r; };

// ---------------------------------------------------------------- sounds
let actx = null;
export function tone(freq, dur = 0.15, type = 'sine', vol = 0.18, delay = 0) {
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const o = actx.createOscillator(), g = actx.createGain(), t0 = actx.currentTime + delay;
    o.type = type; o.frequency.value = freq; g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(g).connect(actx.destination); o.start(t0); o.stop(t0 + dur + 0.02);
  } catch { /* audio blocked */ }
}
const sfx = {
  bell: () => { tone(1568, 1.2, 'sine', 0.22); tone(2093, 1.0, 'sine', 0.12, 0.01); tone(3136, 0.6, 'sine', 0.05, 0.02); },
  beep: () => tone(1200, 0.09, 'square', 0.06),
  good: () => { tone(880, 0.12, 'triangle', 0.15); tone(1320, 0.18, 'triangle', 0.15, 0.1); },
  bad: () => { tone(220, 0.25, 'sawtooth', 0.08); },
  coin: () => { tone(1975, 0.08, 'square', 0.07); tone(2637, 0.2, 'square', 0.07, 0.07); },
  pop: () => tone(660, 0.07, 'triangle', 0.12),
};

// ---------------------------------------------------------------- ingredients (drawn, cartoon style)
export const ING = {
  bun_b: ['Bottom bun', 'לחמנייה תחתונה', 'bunb', 0xe8a25a], bun_t: ['Top bun', 'לחמנייה עליונה', 'bunt', 0xe8a25a], patty: ['Beef patty', 'קציצת בקר', 'disc', 0x7a3f22],
  chicken: ['Chicken patty', 'שניצל עוף', 'disc', 0xe0a050], veggie_p: ['Veggie patty', 'קציצה צמחונית', 'disc', 0x7fae4a], cheese: ['Cheese', 'גבינה', 'cheese', 0xffcf3a],
  lettuce: ['Lettuce', 'חסה', 'wave', 0x6fd05a], tomato: ['Tomato', 'עגבנייה', 'slices', 0xff4d4d], onion: ['Onion rings', 'טבעות בצל', 'rings', 0xf3e2b8],
  bun_long: ['Hot-dog bun', 'לחמניית נקניקייה', 'long', 0xe8a25a], sausage: ['Sausage', 'נקניקייה', 'sausage', 0xc0503a], mustard: ['Mustard', 'חרדל', 'zig', 0xffd21a],
  fries: ['Fries', 'צ\'יפס', 'sticks', 0xffd34e], salt: ['Salt', 'מלח', 'shaker', 0xffffff], nuggets: ['Nuggets', 'נאגטס', 'nuggets', 0xe0a050], ketchup: ['Ketchup', 'קטשופ', 'drop', 0xe32b2b],
  tortilla: ['Tortilla', 'טורטייה', 'half', 0xf3d08a], meat: ['Spicy meat', 'בשר מתובל', 'crumbs', 0x8a4a2a],
  cup: ['Cup', 'כוס', 'cup', 0xffffff], ice: ['Ice', 'קרח', 'cubes', 0xbfeaff], soda: ['Soda', 'סודה', 'drop', 0xb5651d], lemon: ['Lemon', 'לימון', 'wedge', 0xffe14d],
  icecream: ['Ice cream', 'גלידה', 'scoop', 0xffd6e8], milk: ['Milk', 'חלב', 'carton', 0xffffff], coffee: ['Espresso shot', 'שוט אספרסו', 'drop', 0x4a2a12], foam: ['Milk foam', 'קצף חלב', 'cloud', 0xfffaf0],
  tea: ['Tea', 'תה', 'teabag', 0x8fb339], water: ['Hot water', 'מים חמים', 'drop', 0x8fd3ff], choc: ['Chocolate', 'שוקולד', 'bar', 0x5a3218], pearls: ['Tapioca pearls', 'פניני טפיוקה', 'dots', 0x3a2416],
  dough: ['Pizza dough', 'בצק פיצה', 'disc', 0xf5deb3], sauce: ['Tomato sauce', 'רוטב עגבניות', 'splash', 0xd7261e], mozz: ['Mozzarella', 'מוצרלה', 'blobs', 0xfff7e0], basil: ['Basil', 'בזיליקום', 'leaf', 0x2fa84f],
  pepperoni: ['Pepperoni', 'פפרוני', 'dots', 0xc0392b], mushroom: ['Mushrooms', 'פטריות', 'mushroom', 0xd8c3a5], olive: ['Olives', 'זיתים', 'rings', 0x2b2b2b], bbq: ['BBQ sauce', 'רוטב ברביקיו', 'zig', 0x6b2a12],
  pasta: ['Pasta', 'פסטה', 'noodles', 0xffe08a], bread: ['Bread', 'לחם', 'slice', 0xe8b46a], garlic: ['Garlic', 'שום', 'garlic', 0xfffaf0], butter: ['Butter', 'חמאה', 'cheese', 0xfff0a0],
  cream: ['Cream', 'קרם', 'cloud', 0xfff6e8], cocoa: ['Cocoa', 'קקאו', 'crumbs', 0x6b3e1e], plate: ['Plate', 'צלחת', 'plate', 0xffffff],
  croissant: ['Croissant', 'קרואסון', 'croissant', 0xe0a050], muffin: ['Muffin', 'מאפין', 'muffin', 0xb5703a], cookie: ['Cookie', 'עוגייה', 'cookie', 0xd9a066], cake: ['Cheesecake', 'עוגת גבינה', 'cakeslice', 0xfff1c9],
  strawberry: ['Strawberry', 'תות', 'berry', 0xff3b5c], bagel: ['Bagel', 'בייגל', 'donut', 0xd99a5a], creamcheese: ['Cream cheese', 'גבינת שמנת', 'cloud', 0xffffff], pancake: ['Pancake', 'פנקייק', 'disc', 0xf0b866],
  syrup: ['Maple syrup', 'סירופ מייפל', 'bottle', 0xb5651d], donut: ['Donut', 'דונאט', 'donut', 0xff8fc4], flour: ['Flour', 'קמח', 'carton', 0xfff3dc], sugar: ['Sugar', 'סוכר', 'shaker', 0xffe3f0], egg: ['Egg', 'ביצה', 'egg', 0xffe2c2],
  sprinkles: ['Sprinkles', 'סוכריות צבעוניות', 'sprinkles', 0xff5fa2],
};
const RECIPES = {
  burger: ['bun_b', 'patty', 'lettuce', 'tomato', 'bun_t'], cheeseburger: ['bun_b', 'patty', 'cheese', 'lettuce', 'bun_t'], chicken_burger: ['bun_b', 'chicken', 'lettuce', 'tomato', 'bun_t'],
  veggie: ['bun_b', 'veggie_p', 'lettuce', 'tomato', 'onion', 'bun_t'], hotdog: ['bun_long', 'sausage', 'mustard'], fries: ['fries', 'salt', 'ketchup'], onionrings: ['onion', 'salt', 'ketchup'],
  nuggets: ['nuggets', 'ketchup'], taco: ['tortilla', 'meat', 'lettuce', 'cheese'], soda: ['cup', 'ice', 'soda'], burger_shake: ['cup', 'icecream', 'milk'],
  margherita: ['dough', 'sauce', 'mozz', 'basil'], pepperoni: ['dough', 'sauce', 'mozz', 'pepperoni'], mushroom_pizza: ['dough', 'sauce', 'mozz', 'mushroom'], olive_pizza: ['dough', 'sauce', 'mozz', 'olive'],
  bbq_pizza: ['dough', 'bbq', 'mozz', 'onion'], tomato_pasta: ['plate', 'pasta', 'sauce', 'basil'], mac_cheese: ['plate', 'pasta', 'cheese'], garlic_bread: ['bread', 'butter', 'garlic'], tiramisu: ['plate', 'coffee', 'cream', 'cocoa'],
  lemonade: ['cup', 'ice', 'lemon', 'water'],
  espresso: ['cup', 'coffee'], latte: ['cup', 'coffee', 'milk', 'foam'], tea: ['cup', 'tea', 'water'], cocoa: ['cup', 'choc', 'milk'], croissant: ['plate', 'croissant'], muffin: ['plate', 'muffin'],
  cookie: ['plate', 'cookie'], sandwich_cafe: ['bread', 'cheese', 'tomato', 'lettuce', 'bread'], cheesecake: ['plate', 'cake', 'strawberry'], bagel: ['plate', 'bagel', 'creamcheese'],
  pancakes: ['plate', 'pancake', 'pancake', 'syrup'], bubbletea: ['cup', 'tea', 'milk', 'pearls'], donut: ['plate', 'donut', 'sprinkles'],
};
const ingCache = new Map();
function ingImg(id) {
  if (ingCache.has(id)) return ingCache.get(id);
  const [, , shape, col] = ING[id]; const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  const hex = (v, k = 1) => { const cc = new THREE.Color(v).multiplyScalar(k); return '#' + cc.getHexString(); };
  const C = hex(col), D = hex(col, 0.72), Lt = '#' + new THREE.Color(col).lerp(new THREE.Color(0xffffff), 0.45).getHexString();
  x.lineJoin = 'round'; x.lineWidth = 5; x.strokeStyle = '#2b2350';
  const fs = (f = C) => { x.fillStyle = f; x.fill(); x.stroke(); };
  const ell = (cx, cy, rx, ry) => { x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); };
  switch (shape) {
    case 'bunb': x.beginPath(); x.moveTo(16, 62); x.lineTo(112, 62); x.quadraticCurveTo(112, 92, 64, 92); x.quadraticCurveTo(16, 92, 16, 62); fs(); break;
    case 'bunt': x.beginPath(); x.moveTo(14, 84); x.quadraticCurveTo(14, 30, 64, 30); x.quadraticCurveTo(114, 30, 114, 84); x.closePath(); fs(); x.fillStyle = '#fff6dc'; for (const [a, b] of [[44, 50], [64, 44], [84, 52], [56, 64], [76, 66]]) { ell(a, b, 4, 2.5); x.fill(); } break;
    case 'disc': ell(64, 70, 50, 20); fs(); ell(64, 64, 50, 20); fs(Lt === C ? C : C); x.fillStyle = D; for (let i = 0; i < 6; i++) { ell(36 + i * 11, 62 + (i % 2) * 6, 3, 2); x.fill(); } break;
    case 'egg': x.beginPath(); x.moveTo(64, 20); x.bezierCurveTo(94, 22, 106, 64, 100, 80); x.bezierCurveTo(92, 114, 36, 114, 28, 80); x.bezierCurveTo(22, 64, 34, 22, 64, 20); fs(); x.fillStyle = '#ffffff88'; ell(50, 56, 8, 14); x.fill(); break;
    case 'cheese': x.beginPath(); x.moveTo(18, 48); x.lineTo(110, 48); x.lineTo(104, 78); x.lineTo(84, 74); x.lineTo(80, 92); x.lineTo(62, 76); x.lineTo(24, 78); x.closePath(); fs(); x.fillStyle = D; ell(50, 60, 6, 4); x.fill(); ell(82, 58, 5, 3); x.fill(); break;
    case 'wave': x.beginPath(); x.moveTo(12, 70); for (let i = 0; i <= 8; i++) x.quadraticCurveTo(18 + i * 13, i % 2 ? 46 : 86, 24 + i * 13, 64); x.lineTo(118, 80); x.lineTo(12, 80); x.closePath(); fs(); break;
    case 'slices': for (const cx of [40, 88]) { ell(cx, 66, 26, 22); fs(); x.fillStyle = '#ffd0c8'; for (const a of [0, 2.1, 4.2]) { ell(cx + Math.cos(a) * 11, 66 + Math.sin(a) * 9, 6, 5); x.fill(); } } break;
    case 'rings': for (const [cx, cy] of [[42, 60], [80, 56], [62, 84]]) { ell(cx, cy, 22, 18); fs(); x.fillStyle = '#ffffff00'; x.save(); x.globalCompositeOperation = 'destination-out'; ell(cx, cy, 11, 8); x.fill(); x.restore(); ell(cx, cy, 11, 8); x.stroke(); } break;
    case 'long': x.beginPath(); x.roundRect(10, 52, 108, 38, 19); fs(); x.beginPath(); x.moveTo(20, 62); x.lineTo(108, 62); x.stroke(); break;
    case 'sausage': x.beginPath(); x.roundRect(10, 50, 108, 28, 14); fs(); x.strokeStyle = D; x.beginPath(); x.moveTo(30, 58); x.lineTo(98, 58); x.stroke(); break;
    case 'zig': x.lineWidth = 10; x.strokeStyle = C; x.beginPath(); x.moveTo(16, 64); for (let i = 0; i < 8; i++) x.lineTo(28 + i * 12, i % 2 ? 52 : 76); x.stroke(); break;
    case 'sticks': x.fillStyle = '#ff4d4d'; x.beginPath(); x.moveTo(30, 60); x.lineTo(98, 60); x.lineTo(90, 116); x.lineTo(38, 116); x.closePath(); x.fill(); x.stroke(); for (let i = 0; i < 7; i++) { x.beginPath(); x.rect(34 + i * 9, 22 + (i % 3) * 8, 8, 44); fs(); } break;
    case 'shaker': x.beginPath(); x.roundRect(42, 40, 44, 70, 12); fs(); x.fillStyle = '#c0c8d8'; x.beginPath(); x.roundRect(46, 26, 36, 18, 8); x.fill(); x.stroke(); break;
    case 'nuggets': for (const [cx, cy] of [[40, 70], [70, 60], [92, 80], [58, 90]]) { x.beginPath(); x.ellipse(cx, cy, 20, 15, cx * 0.1, 0, 7); fs(); } break;
    case 'drop': x.beginPath(); x.moveTo(64, 18); x.bezierCurveTo(100, 64, 100, 108, 64, 108); x.bezierCurveTo(28, 108, 28, 64, 64, 18); fs(); x.fillStyle = '#ffffff88'; ell(52, 78, 6, 12); x.fill(); break;
    case 'half': x.beginPath(); x.arc(64, 84, 50, Math.PI, 0); x.closePath(); fs(); break;
    case 'crumbs': for (let i = 0; i < 14; i++) { x.beginPath(); x.arc(30 + (i * 37) % 70, 50 + (i * 23) % 44, 9, 0, 7); fs(i % 2 ? C : D); } break;
    case 'cup': x.beginPath(); x.moveTo(30, 34); x.lineTo(98, 34); x.lineTo(90, 108); x.lineTo(38, 108); x.closePath(); fs(); x.beginPath(); x.arc(100, 70, 14, -1.2, 1.2); x.stroke(); x.fillStyle = '#ff7aa2'; x.fillRect(36, 60, 56, 10); break;
    case 'cubes': for (const [cx, cy] of [[40, 70], [78, 60], [62, 90]]) { x.beginPath(); x.roundRect(cx - 18, cy - 18, 36, 36, 8); fs(); x.fillStyle = '#ffffffcc'; x.fillRect(cx - 10, cy - 12, 8, 8); } break;
    case 'wedge': x.beginPath(); x.arc(64, 80, 46, Math.PI, 0); x.closePath(); fs(); x.fillStyle = '#fff6b0'; x.beginPath(); x.arc(64, 80, 36, Math.PI, 0); x.closePath(); x.fill(); x.strokeStyle = C; for (let a = 0; a < 5; a++) { x.beginPath(); x.moveTo(64, 80); x.lineTo(64 + Math.cos(Math.PI + a * 0.785) * 36, 80 + Math.sin(Math.PI + a * 0.785) * 36); x.stroke(); } break;
    case 'scoop': x.fillStyle = '#e0a050'; x.beginPath(); x.moveTo(36, 66); x.lineTo(92, 66); x.lineTo(64, 120); x.closePath(); x.fill(); x.stroke(); ell(64, 56, 32, 28); fs(); break;
    case 'carton': x.beginPath(); x.moveTo(38, 40); x.lineTo(64, 18); x.lineTo(90, 40); x.lineTo(90, 112); x.lineTo(38, 112); x.closePath(); fs(); x.fillStyle = '#3b82f6'; x.fillRect(42, 64, 44, 26); break;
    case 'cloud': for (const [cx, cy, r] of [[44, 72, 22], [64, 58, 26], [86, 72, 22], [64, 82, 22]]) { x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fillStyle = C; x.fill(); } x.beginPath(); x.arc(64, 58, 26, Math.PI, 0); x.stroke(); break;
    case 'teabag': x.beginPath(); x.roundRect(40, 48, 48, 56, 10); fs(); x.beginPath(); x.moveTo(64, 48); x.lineTo(64, 18); x.stroke(); x.fillStyle = '#ff7aa2'; x.fillRect(56, 10, 16, 14); break;
    case 'bar': x.beginPath(); x.roundRect(26, 36, 76, 60, 8); fs(); x.strokeStyle = D; for (let i = 1; i < 3; i++) { x.beginPath(); x.moveTo(26 + i * 25, 36); x.lineTo(26 + i * 25, 96); x.stroke(); } x.beginPath(); x.moveTo(26, 66); x.lineTo(102, 66); x.stroke(); break;
    case 'dots': for (let i = 0; i < 9; i++) { x.beginPath(); x.arc(34 + (i % 3) * 30, 38 + Math.floor(i / 3) * 28, 12, 0, 7); fs(); } break;
    case 'splash': x.beginPath(); for (let i = 0; i <= 16; i++) { const a = (i / 16) * Math.PI * 2, r = i % 2 ? 46 : 34; x.lineTo(64 + Math.cos(a) * r, 66 + Math.sin(a) * r * 0.8); } x.closePath(); fs(); break;
    case 'blobs': for (const [cx, cy] of [[40, 56], [76, 50], [56, 82], [92, 80]]) { x.beginPath(); x.arc(cx, cy, 17, 0, 7); fs(); } break;
    case 'leaf': for (const [cx, cy, a] of [[48, 66, -0.6], [80, 62, 0.6]]) { x.beginPath(); x.ellipse(cx, cy, 30, 15, a, 0, 7); fs(); } break;
    case 'mushroom': x.beginPath(); x.arc(64, 64, 40, Math.PI, 0); x.closePath(); fs(); x.beginPath(); x.roundRect(52, 64, 24, 40, 8); fs('#fff6e8'); break;
    case 'noodles': x.strokeStyle = C; x.lineWidth = 9; for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(20, 40 + i * 12); x.bezierCurveTo(50, 20 + i * 14, 80, 70 + i * 8, 110, 44 + i * 12); x.stroke(); } break;
    case 'slice': x.beginPath(); x.moveTo(26, 108); x.lineTo(26, 54); x.quadraticCurveTo(26, 24, 64, 24); x.quadraticCurveTo(102, 24, 102, 54); x.lineTo(102, 108); x.closePath(); fs(); x.fillStyle = '#fff1d0'; x.beginPath(); x.roundRect(36, 44, 56, 56, 10); x.fill(); break;
    case 'garlic': x.beginPath(); x.moveTo(64, 20); x.bezierCurveTo(110, 50, 104, 108, 64, 108); x.bezierCurveTo(24, 108, 18, 50, 64, 20); fs(); x.beginPath(); x.moveTo(64, 30); x.lineTo(64, 104); x.stroke(); break;
    case 'plate': ell(64, 70, 56, 26); fs(); ell(64, 68, 36, 15); x.strokeStyle = '#c9d3e6'; x.stroke(); break;
    case 'croissant': x.beginPath(); x.moveTo(14, 84); x.quadraticCurveTo(64, 10, 114, 84); x.quadraticCurveTo(64, 60, 14, 84); fs(); x.strokeStyle = D; for (const k of [40, 64, 88]) { x.beginPath(); x.moveTo(k, 46); x.lineTo(k + 4, 76); x.stroke(); } break;
    case 'muffin': x.fillStyle = '#ff9ec7'; x.beginPath(); x.moveTo(34, 64); x.lineTo(94, 64); x.lineTo(86, 112); x.lineTo(42, 112); x.closePath(); x.fill(); x.stroke(); x.beginPath(); x.arc(64, 64, 36, Math.PI, 0); x.closePath(); fs(); break;
    case 'cookie': ell(64, 66, 44, 40); fs(); x.fillStyle = '#4a2a12'; for (const [a, b] of [[46, 52], [76, 50], [60, 74], [86, 78], [42, 82]]) { ell(a, b, 6, 5); x.fill(); } break;
    case 'cakeslice': x.beginPath(); x.moveTo(20, 96); x.lineTo(108, 96); x.lineTo(108, 60); x.lineTo(20, 40); x.closePath(); fs(); x.fillStyle = '#e0a050'; x.fillRect(20, 88, 88, 8); break;
    case 'berry': x.beginPath(); x.moveTo(64, 112); x.bezierCurveTo(20, 80, 28, 34, 64, 40); x.bezierCurveTo(100, 34, 108, 80, 64, 112); fs(); x.fillStyle = '#3fae5a'; x.beginPath(); x.ellipse(64, 36, 22, 8, 0, 0, 7); x.fill(); x.stroke(); x.fillStyle = '#fff6b0'; for (const [a, b] of [[50, 60], [74, 62], [62, 80], [56, 96]]) { ell(a, b, 2.5, 3.5); x.fill(); } break;
    case 'donut': ell(64, 66, 48, 36); fs(); ell(64, 62, 44, 30); fs(Lt); x.save(); x.globalCompositeOperation = 'destination-out'; ell(64, 64, 14, 10); x.fill(); x.restore(); ell(64, 64, 14, 10); x.stroke(); break;
    case 'bottle': x.beginPath(); x.roundRect(40, 46, 48, 66, 12); fs(); x.beginPath(); x.roundRect(54, 18, 20, 30, 6); fs(); x.fillStyle = '#fff'; x.fillRect(46, 66, 36, 18); break;
    case 'sprinkles': { const cs = ['#ff5fa2', '#ffd34e', '#6ec6ff', '#8be08b', '#b46bff']; x.lineWidth = 7; for (let i = 0; i < 18; i++) { x.strokeStyle = cs[i % 5]; const a = (i * 2.4) % 6.28; const cx = 28 + (i * 29) % 74, cy = 30 + (i * 17) % 70; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(a) * 12, cy + Math.sin(a) * 12); x.stroke(); } break; }
    default: ell(64, 64, 40, 40); fs();
  }
  const url = c.toDataURL(); ingCache.set(id, url); return url;
}
export const ingEl = (id, cls = '') => h('img', { class: `ing-img ${cls}`, src: ingImg(id), alt: '', draggable: 'false' });

// ---------------------------------------------------------------- colours of clothes (for the seller's advice)
const FAMS = [['pink', tx('pink', 'ורוד')], ['red', tx('red', 'אדום')], ['orange', tx('orange', 'כתום')], ['yellow', tx('yellow', 'צהוב')], ['green', tx('green', 'ירוק')], ['blue', tx('blue', 'כחול')], ['purple', tx('purple', 'סגול')], ['white', tx('white', 'לבן')], ['black', tx('black', 'שחור')], ['brown', tx('brown', 'חום')], ['grey', tx('grey', 'אפור')]];
export function colorFamily(hex) {
  const c = new THREE.Color(hex), hsl = {}; c.getHSL(hsl); const { h: hh, s, l } = hsl;
  if (l > 0.88) return 'white'; if (l < 0.16) return 'black'; if (s < 0.14) return 'grey';
  const d = hh * 360;
  if ((d < 20 || d >= 330) && l > 0.68) return 'pink'; if (d >= 290 && d < 345) return l > 0.6 ? 'pink' : 'purple';
  if (d < 15 || d >= 345) return 'red'; if (d < 45) return l < 0.45 ? 'brown' : 'orange'; if (d < 70) return 'yellow'; if (d < 170) return 'green'; if (d < 250) return 'blue'; return 'purple';
}
const famName = (f) => L(FAMS.find((x) => x[0] === f)[1]);
const OCCASIONS = [tx('a party', 'מסיבה'), tx('school', 'בית הספר'), tx('a date', 'דייט'), tx('the beach', 'החוף'), tx('a birthday', 'יום הולדת'), tx('the weekend', 'סוף השבוע')];

// ---------------------------------------------------------------- speech bubbles above customers
const bubTex = new Map();
function bubbleTex(ic, col) {
  const k = ic + col; if (bubTex.has(k)) return bubTex.get(k);
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.strokeStyle = col; x.lineWidth = 8; x.beginPath(); x.arc(64, 56, 46, 0, 7); x.fill(); x.stroke();
  x.beginPath(); x.moveTo(50, 98); x.lineTo(64, 122); x.lineTo(76, 98); x.fill(); x.stroke(); x.fillStyle = '#fff'; x.fillRect(50, 92, 28, 8);
  drawIcon(x, ic, 64, 56, 54, col, 3);
  const tt = new THREE.CanvasTexture(c); tt.colorSpace = THREE.SRGBColorSpace; bubTex.set(k, tt); return tt;
}
function bubble() { const s = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false })); s.scale.set(0.75, 0.75, 1); s.renderOrder = 5; s.visible = false; return s; }
function setBubble(sp, ic, col = '#7c5cff') { if (!ic) { sp.visible = false; return; } sp.material.map = bubbleTex(ic, col); sp.material.needsUpdate = true; sp.visible = true; }

// ================================================================ the shift
export function createWork({ scene, player, getInterior, ctx }) {
  let W = null;      // the running shift
  const bar = h('div', { class: 'shift-bar hidden' });
  document.body.append(bar);

  // ---------- a short "what to do" card at the start of every shift
  const HOWTO = {
    waiter: [['user', tx('Customers come in and sit down', 'לקוחות נכנסים ומתיישבים בשולחנות')], ['book', tx('Walk to the table and give a menu (E)', 'ניגשים לשולחן ונותנים תפריט (E)')], ['check', tx('When they are ready, take the order', 'כשהם מוכנים – לוקחים הזמנה')], ['bell', tx('At the ding, pick up the tray from the kitchen window', 'ב"דינג" לוקחים את המגש מחלון המטבח')], ['food', tx('Serve it to the RIGHT table', 'מגישים לשולחן הנכון')], ['coin', tx('Bring the bill and collect the tip', 'מביאים חשבון ומקבלים טיפ')]],
    cook: [['bell', tx('Order tickets arrive in the kitchen', 'הזמנות מגיעות למטבח')], ['food', tx('Open the cooking station (E)', 'פותחים את עמדת הבישול (E)')], ['book', tx('Follow the recipe: tap the ingredients in order', 'לפי המתכון – לוחצים על המצרכים לפי הסדר')], ['bell', tx('Ring the bell when the dish is ready', 'מצלצלים בפעמון כשהמנה מוכנה')]],
    seller: [['user', tx('A customer asks for help', 'לקוח/ה מבקש/ת עזרה')], ['hanger', tx('Read the request and pick the matching item', 'קוראים את הבקשה ובוחרים את הפריט המתאים')], ['cart', tx('At the register: type the total', 'בקופה: מקלידים את הסכום')], ['coin', tx('Give the right change', 'נותנים עודף נכון')]],
    cashier: [['cart', tx('Customers queue at your register', 'לקוחות עומדים בתור לקופה')], ['check', tx('Scan every item', 'סורקים כל מוצר')], ['coin', tx('Type the change and finish the sale', 'מקלידים את העודף ומסיימים מכירה')]],
  };
  function howTo(role) {
    const steps = HOWTO[role]; if (!steps) return;
    openPanel({ title: L(tx('How this shift works', 'מה עושים במשמרת')), icon: 'briefcase', body: h('div', { class: 'howto' },
      h('ol', { class: 'howto-steps' }, steps.map(([ic, txt], i) => h('li', {}, h('span', { class: 'howto-n' }, String(i + 1)), icon(ic), h('span', {}, L(txt))))),
      h('p', { class: 'howto-tip' }, L(tx('2 hours on the clock. Fast, correct service = more tips; mistakes cost you.', 'שעתיים על השעון. שירות מהיר ונכון = יותר טיפים, טעויות עולות כסף.'))),
      h('button', { class: 'btn primary', onclick: () => closePanel() }, L(tx("Let's go!", 'יאללה, מתחילים!')))) });
  }
  function start(jobId) {
    const s = st(), job = JOBS[jobId], r = rankOf(jobId);
    if (!job.role) {   // classic shift game
      clockIn(jobId);
      jobShift(job, r.mult, ({ pay, tips }) => finish(jobId, pay, tips, null));
      return;
    }
    const it = getInterior(); if (!it?.work) { toast(L(tx('Go inside your workplace to start', 'צריך להיכנס למקום העבודה כדי להתחיל')), 'bad'); return; }
    clockIn(jobId);
    W = { jobId, job, role: job.role, place: placeById[job.place], it, endAt: s.time.minutes + SHIFT_MIN, startAt: s.time.minutes, served: 0, mistakes: 0, tips: 0, quality: [], people: [], zones: [], carry: null, pass: [], tickets: [], spawnT: 2, objs: [], msg: '' };
    toast(L(tx(`Your shift started! ${SHIFT_MIN / 60} hours on the clock — good luck!`, `המשמרת התחילה! ${SHIFT_MIN / 60} שעות על השעון – בהצלחה!`)), 'good', 4000);
    if (W.role === 'cook') { const sv = W.it.work.stove; zone(sv.x, sv.z, 1.9, L(tx('Cooking station', 'עמדת בישול')), () => openCook()); W.spawnT = 1; }
    bar.classList.remove('hidden'); drawBar();
    bus.emit('shiftStart', { job: jobId });
    howTo(W.role);
  }
  // ---------- people
  function person(x, z) {
    const c = buildCharacter(randomLook()); const IX = W.it.IX, IZ = W.it.IZ;
    c.root.position.set(IX + x, 0, IZ + z); scene.add(c.root);
    const b = bubble(); scene.add(b);
    const p = { c, b, path: [], speed: 2.0, mode: 'walk', patience: 60, wait: 0, stage: 'in' };
    W.people.push(p); return p;
  }
  function walkTo(p, pts, then) { p.path = pts.map(([x, z]) => new THREE.Vector3(W.it.IX + x, 0, W.it.IZ + z)); p.then = then; p.mode = 'walk'; }
  function removePerson(p) { scene.remove(p.c.root); scene.remove(p.b); disposeTree(p.c.root); p.gone = true; W.people = W.people.filter((q) => q !== p); dropZone(p.zone); }
  function leave(p, angry) {
    setBubble(p.b, 'heart', '#ff5fa2');
    if (angry) { setBubble(p.b, 'clock', '#e63946'); W.mistakes++; sfx.bad(); toast(L(tx('A customer waited too long and left 😟', 'לקוח חיכה יותר מדי ועזב 😟')), 'bad'); }
    dropZone(p.zone); p.zone = null; p.stage = 'leaving'; p.seated = false;
    const d = W.it.work.door; const cur = p.c.root.position; const lx = cur.x - W.it.IX;
    walkTo(p, [[lx, Math.min(6.2, cur.z - W.it.IZ + 1.2)], [0, 6.2], [d.x, d.z + 1.5]], () => removePerson(p));
    if (p.table) p.table.busy = false;
  }
  // ---------- interaction zones
  function zone(x, z, r, label, act, extra = {}) { const zn = { kind: 'work', x: W.it.IX + x, z: W.it.IZ + z, r, label, act, ...extra }; W.it.zones.push(zn); W.zones.push(zn); return zn; }
  function dropZone(zn) { if (!zn || !W) return; const i = W.it.zones.indexOf(zn); if (i >= 0) W.it.zones.splice(i, 1); W.zones = W.zones.filter((q) => q !== zn); }
  function interact(zn) { if (W && zn?.act) zn.act(); }
  // ---------- 3D props (food on the pass / tray / table)
  function foodGroup(ids, sc = 0.2) { const g = new THREE.Group(); ids.forEach((id, i) => { if (!hasFood(id)) return; const f = buildFood(id); f.scale.setScalar(sc); f.position.set((i - (ids.length - 1) / 2) * 0.32, 0, 0); g.add(f); }); return g; }
  function prop(o) { scene.add(o); W.objs.push(o); return o; }
  function unprop(o) { scene.remove(o); W.objs = W.objs.filter((q) => q !== o); }

  // ================= WAITER =================
  const menuOf = () => (W.it.work.menu || []).filter((id) => hasFood(id));
  function waiterSpawn() {
    const free = W.it.work.tables.filter((tb) => !tb.busy); if (!free.length || W.people.length >= 5) return;
    const tb = free[Math.floor(Math.random() * free.length)]; tb.busy = true;
    const idx = W.it.work.tables.indexOf(tb), ry = idx * 0.4, a = Math.PI / 4;
    const sx = Math.sin(a) * 0.78, sz = Math.cos(a) * 0.78;
    const seat = { x: tb.x + sx * Math.cos(ry) + sz * Math.sin(ry), z: tb.z - sx * Math.sin(ry) + sz * Math.cos(ry), rot: a + Math.PI + ry };
    const d = W.it.work.door, p = person(d.x, d.z + 1.2); p.table = tb; p.tableNo = idx + 1; p.seat = seat;
    walkTo(p, [[0, 6.2], [0, tb.z + 1.4], [seat.x, tb.z + 1.4], [seat.x, seat.z]], () => { p.seated = true; p.c.root.rotation.y = seat.rot; p.stage = 'menu'; p.wait = 0; p.patience = 55; tableZone(p); });
  }
  function tableZone(p) {
    dropZone(p.zone);
    const lab = { menu: tx(`Table ${p.tableNo}: give the menu`, `שולחן ${p.tableNo}: לתת תפריט`), order: tx(`Table ${p.tableNo}: take the order`, `שולחן ${p.tableNo}: לקחת הזמנה`), food: tx(`Table ${p.tableNo}: serve`, `שולחן ${p.tableNo}: להגיש`), pay: tx(`Table ${p.tableNo}: collect the bill`, `שולחן ${p.tableNo}: לגבות חשבון`) }[p.stage];
    if (!lab) { p.zone = null; return; }
    p.zone = zone(p.table.x, p.table.z, 2.1, L(lab), () => tableAct(p));
  }
  function tableAct(p) {
    if (p.stage === 'menu') { sfx.pop(); p.stage = 'reading'; p.wait = 0; p.readT = 4 + Math.random() * 3; dropZone(p.zone); p.zone = null; toast(L(tx(`Menu given to table ${p.tableNo}`, `נתת תפריט לשולחן ${p.tableNo}`)), 'info'); return; }
    if (p.stage === 'order') {
      const m = menuOf(); const n = 1 + (Math.random() < 0.45 ? 1 : 0);
      p.order = Array.from({ length: n }, () => m[Math.floor(Math.random() * m.length)]);
      p.stage = 'waitfood'; p.wait = 0; p.patience = 75; dropZone(p.zone); p.zone = null; sfx.good();
      const names = p.order.map((id) => L(dishName(id))).join(' + ');
      toast(L(tx(`Table ${p.tableNo} ordered: ${names}. The kitchen is cooking!`, `שולחן ${p.tableNo} הזמין: ${names}. המטבח מכין!`)), 'good', 4500);
      W.tickets.push({ p, cook: 7 + p.order.length * 3 }); W.msg = L(tx(`Order for table ${p.tableNo} is cooking`, `ההזמנה לשולחן ${p.tableNo} בהכנה`)); drawBar();
      return;
    }
    if (p.stage === 'food') {
      if (!W.carry) return toast(L(tx('Pick up the dishes at the kitchen pass first', 'קודם לוקחים את המנות מחלון המטבח')), 'bad');
      if (W.carry.p !== p) { W.mistakes++; sfx.bad(); return toast(L(tx(`Oops! This is the order for table ${W.carry.p.tableNo}`, `אופס! זו ההזמנה של שולחן ${W.carry.p.tableNo}`)), 'bad'); }
      unprop(W.carry.g); const g = foodGroup(p.order, 0.22); g.position.set(W.it.IX + p.table.x, 0.8, W.it.IZ + p.table.z); prop(g); p.dishes = g;
      W.carry = null; sfx.good(); p.stage = 'eating'; p.eatT = 9 + Math.random() * 4; dropZone(p.zone); p.zone = null;
      W.quality.push(Math.max(0.3, 1 - p.served0 / 120)); W.served++; drawBar();
      return toast(L(tx('Enjoy your meal! 😋', 'בתיאבון! 😋')), 'good');
    }
    if (p.stage === 'pay') {
      const bill = p.order.reduce((n, id) => n + priceOf(id), 0), tip = Math.max(1, Math.round(bill * (0.08 + 0.17 * Math.max(0, 1 - p.totalWait / 160))));
      W.tips += tip; sfx.coin(); unprop(p.dishes);
      toast(L(tx(`Table ${p.tableNo} paid ${bill} and left you a ${tip} tip 💰`, `שולחן ${p.tableNo} שילם ${bill} והשאיר לך טיפ של ${tip} 💰`)), 'good', 3500);
      drawBar(); leave(p, false);
    }
  }
  const dishName = (id) => { for (const k in FOOD_MENUS) { const f = FOOD_MENUS[k].find((x) => x.id === id); if (f) return f.name; } return tx(id, id); };
  const priceOf = (id) => { for (const k in FOOD_MENUS) { const f = FOOD_MENUS[k].find((x) => x.id === id); if (f) return f.price; } return 5; };
  function passZone() {
    dropZone(W.passZone); W.passZone = null;
    if (!W.pass.length) return;
    const o = W.pass[0];
    W.passZone = zone(W.it.work.pass.x, W.it.work.pass.z, 1.7, L(tx(`Pick up the order for table ${o.p.tableNo}`, `לקחת את ההזמנה לשולחן ${o.p.tableNo}`)), () => {
      if (W.carry) return toast(L(tx('Your hands are full — serve the dishes you are carrying first', 'הידיים מלאות – קודם מגישים את מה שאת/ה מחזיק/ה')), 'bad');
      const o2 = W.pass.shift(); unprop(o2.g); const tray = new THREE.Group();
      const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.3, 0.03, 24), new THREE.MeshToonMaterial({ color: 0xc0c8d8 })); tray.add(plate);
      const fg = foodGroup(o2.p.order, 0.16); fg.position.y = 0.02; tray.add(fg); prop(tray);
      W.carry = { p: o2.p, g: tray }; sfx.pop(); o2.p.stage = 'food'; tableZone(o2.p); passZone();
      W.msg = L(tx(`Carrying the order for table ${o2.p.tableNo}`, `מחזיק/ה את ההזמנה לשולחן ${o2.p.tableNo}`)); drawBar();
    });
  }

  // ================= COOK =================
  function cookTicket() {
    if (W.tickets.length >= 4) return;
    const m = (W.it.work.menu || []).filter((id) => RECIPES[id]); if (!m.length) return;
    const id = m[Math.floor(Math.random() * m.length)];
    W.tickets.push({ id, no: (W.ticketNo = (W.ticketNo || 0) + 1), t0: st().time.minutes, table: 1 + Math.floor(Math.random() * 8) });
    sfx.beep(); W.msg = L(tx(`New order ticket #${W.ticketNo}: ${L(dishName(id))}`, `הזמנה חדשה #${W.ticketNo}: ${L(dishName(id))}`)); drawBar();
    if (document.querySelector('.cook-panel')) openCook(true);
  }
  let plate = [], sel = 0;
  function openCook(refresh) {
    if (!W) return;
    const tk = W.tickets[sel] || W.tickets[0]; if (!W.tickets[sel]) sel = 0;
    const all = Object.keys(ING), pool = new Set();
    for (const k of W.tickets) for (const i of RECIPES[k.id]) pool.add(i);
    for (let i = (tk?.no || 1) * 31, n = 0; pool.size < 12 && n < all.length; i += 5, n++) pool.add(all[i % all.length]);   // always ends, even when a pick is already there
    for (const x of all) if (pool.size < 12) pool.add(x);
    const palette = [...pool].sort();
    const body = h('div', { class: 'cook' },
      h('div', { class: 'cook-tickets' }, h('b', {}, L(tx('Order tickets', 'הזמנות'))), W.tickets.length ? W.tickets.map((k, i) => h('button', { class: `ticket ${i === sel ? 'on' : ''}`, onclick: () => { sel = i; plate = []; openCook(true); } },
        h('small', {}, `#${k.no} · ${L(tx('table', 'שולחן'))} ${k.table}`), photoOf(k.id), h('b', {}, L(dishName(k.id))))) : h('p', { class: 'hint' }, L(tx('No orders right now — the next ticket is coming…', 'אין הזמנות כרגע – הבאה בדרך…')))),
      h('div', { class: 'cook-main' },
        tk ? h('div', { class: 'cook-recipe' }, h('small', {}, L(tx('Recipe', 'מתכון'))), RECIPES[tk.id].map((i) => h('span', { class: 'rc-step' }, ingEl(i, 'sm'), L({ en: ING[i][0], he: ING[i][1] })))) : null,
        h('div', { class: 'cook-plate' }, h('div', { class: 'plate-base' }), plate.map((i, k) => h('div', { class: 'plate-layer', style: { bottom: `${-30 + k * 15}px`, zIndex: k + 1 } }, ingEl(i))), plate.length ? null : h('span', { class: 'plate-hint' }, L(tx('Tap ingredients to build the dish', 'לוחצים על המצרכים כדי להרכיב את המנה')))),
        h('div', { class: 'cook-btns' },
          h('button', { class: 'btn ghost', onclick: () => { plate = []; openCook(true); } }, icon('refresh'), ' ', L(tx('Clear plate', 'ניקוי הצלחת'))),
          h('button', { class: 'bell-btn', disabled: !tk || !plate.length, onclick: (e) => ring(tk, e.currentTarget) }, h('span', { class: 'bell' }, icon('bell')), L(tx('Ring the bell!', 'לצלצל בפעמון!'))))),
      h('div', { class: 'cook-ings' }, palette.map((i) => h('button', { class: 'ing', onclick: () => { if (plate.length >= 8) return; plate.push(i); sfx.pop(); openCook(true); } }, ingEl(i), h('small', {}, L({ en: ING[i][0], he: ING[i][1] }))))));
    if (refresh && document.querySelector('.cook-panel')) setPanelBody(body);
    else openPanel({ title: L(tx('Kitchen', 'מטבח')), icon: 'food', wide: true, body, cls: 'cook-panel' });
  }
  const photoOf = (id) => h('div', { class: 'tk-ph' }, photo({ kind: 'food', id, icon: 'food' }));
  function ring(tk, btn) {
    sfx.bell(); btn.classList.add('ringing'); setTimeout(() => btn.classList.remove('ringing'), 700);
    const want = [...RECIPES[tk.id]].sort().join(), got = [...plate].sort().join();
    const orderOk = RECIPES[tk.id].every((x, i) => plate[i] === x);
    if (want !== got) { W.mistakes++; sfx.bad(); toast(L(tx('That is not what the ticket asks for — check the recipe!', 'זה לא מה שכתוב בהזמנה – בדקו את המתכון!')), 'bad'); plate = []; setTimeout(() => openCook(true), 300); return; }
    const mins = st().time.minutes - tk.t0, q = Math.max(0.35, (orderOk ? 1 : 0.85) - mins / 90);
    const tip = Math.round(2 + 6 * q); W.tips += tip; W.quality.push(q); W.served++;
    W.tickets.splice(W.tickets.indexOf(tk), 1); plate = []; sel = 0;
    toast(L(tx(`Order up! ${L(dishName(tk.id))} is ready ${orderOk ? '— perfect layers!' : ''} +${tip} tip`, `ההזמנה מוכנה! ${L(dishName(tk.id))} ${orderOk ? '– שכבות מושלמות!' : ''} +${tip} טיפ`)), 'good');
    // the finished dish appears on the pass, then a waiter takes it
    if (hasFood(tk.id)) { const g = foodGroup([tk.id], 0.24); const pf = W.it.work.passFood; g.position.set(W.it.IX + pf.x + (Math.random() - 0.5) * 2, pf.y, W.it.IZ + pf.z); prop(g); setTimeout(() => W && unprop(g), 6000); }
    drawBar(); setTimeout(() => openCook(true), 350);
  }

  // ================= SELLER + CASHIER =================
  function shopSpawn() {
    if (W.people.length >= 3) return;
    const wk = W.it.work, d = wk.door, p = person(d.x, d.z + 1.2), spot = wk.browse[Math.floor(Math.random() * wk.browse.length)];
    if (W.role === 'seller') {
      const items = clothesOf(W.place); const want = items[Math.floor(Math.random() * items.length)];
      p.want = want; p.fam = colorFamily(want.color); p.occ = OCCASIONS[Math.floor(Math.random() * OCCASIONS.length)];
      walkTo(p, [[spot.x * 0.4, 6.0], [spot.x, spot.z]], () => { p.stage = 'ask'; p.wait = 0; p.patience = 60; p.zone = zone(spot.x, spot.z, 1.8, L(tx('Help the customer', 'לעזור ללקוח/ה')), () => advise(p)); });
    } else {
      const n = 2 + Math.floor(Math.random() * 4); p.basket = Array.from({ length: n }, () => GROCERIES[Math.floor(Math.random() * GROCERIES.length)]);
      walkTo(p, [[spot.x * 0.4, 6.0], [spot.x, spot.z]], () => { p.mode = 'idle'; p.shopT = 4 + Math.random() * 4; p.stage = 'shopping'; });
    }
  }
  function toRegister(p) {
    const r = W.it.work.register, busy = W.people.some((q) => q !== p && q.stage === 'checkout');
    p.stage = busy ? 'queue' : 'checkout'; dropZone(p.zone); p.zone = null;
    const qz = busy ? r.z + 1.4 : r.z;
    walkTo(p, [[r.x - 2.5, qz + 0.4], [r.x, qz]], () => { p.c.root.rotation.y = Math.PI; p.wait = 0; p.patience = 70; if (p.stage === 'checkout') tillZone(p); });
  }
  function tillZone(p) {
    dropZone(W.tillZone); const tl = W.it.work.till;
    W.tillZone = zone(tl.x, tl.z, 1.6, L(tx('Open the register', 'לפתוח את הקופה')), () => checkout(p));
  }
  function advise(p) {
    const items = clothesOf(W.place);
    const others = items.filter((c) => c !== p.want).sort(() => Math.random() - 0.5);
    const cand = [p.want, ...others.filter((c) => c.slot === p.want.slot && colorFamily(c.color) !== p.fam).slice(0, 3), ...others.filter((c) => c.slot !== p.want.slot).slice(0, 2)].slice(0, 6).sort(() => Math.random() - 0.5);
    const slotName = t('slot_' + p.want.slot);
    const body = h('div', { class: 'advise' },
      h('div', { class: 'adv-bubble' }, icon('hanger'), h('span', {}, L(tx(`Hi! I'm looking for a ${p.want.slot === 'shoes' ? 'pair of shoes' : slotName.toLowerCase()} in ${famName(p.fam)} for ${OCCASIONS.indexOf(p.occ) >= 0 ? p.occ.en : ''}. What would you suggest?`, `היי! אני מחפש/ת ${slotName} בצבע ${famName(p.fam)} ל${p.occ.he}. מה את/ה ממליץ/ה?`)))),
      h('div', { class: 'adv-grid' }, cand.map((c) => h('button', { class: 'adv-card', onclick: () => pick(c) }, photo({ kind: 'cloth', id: c.id }), h('b', {}, L(c.name)), h('small', {}, `${c.price}`)))));
    function pick(c) {
      if (c.slot === p.want.slot && colorFamily(c.color) === p.fam) {
        sfx.good(); closePanel(); p.buy = [c]; p.advised = true;
        if (Math.random() < 0.5) { const extra = items.filter((x) => x.slot !== c.slot)[Math.floor(Math.random() * 5)]; if (extra) p.buy.push(extra); }
        toast(L(tx(p.buy.length > 1 ? `Perfect, I'll take it! And also ${p.buy[1].name.en}. See you at the register!` : 'Perfect, I\'ll take it! See you at the register.', p.buy.length > 1 ? `מושלם, אני לוקח/ת! וגם ${p.buy[1].name.he}. נתראה בקופה!` : 'מושלם, אני לוקח/ת! נתראה בקופה.')), 'good', 4000);
        W.quality.push(Math.max(0.4, 1 - p.wait / 90)); toRegister(p);
      } else { W.mistakes++; sfx.bad(); toast(L(tx(c.slot !== p.want.slot ? `Hmm, I was looking for a ${slotName.toLowerCase()}…` : `Nice, but I wanted ${famName(p.fam)}…`, c.slot !== p.want.slot ? `הממ, חיפשתי ${slotName}…` : `יפה, אבל רציתי בצבע ${famName(p.fam)}…`)), 'bad'); }
    }
    openPanel({ title: L(tx('Customer', 'לקוח/ה')), icon: 'hanger', wide: true, body });
  }
  function checkout(p) {
    const items = p.buy || p.basket, scanned = W.role === 'seller' ? items.slice() : [];
    const total = () => items.reduce((n, x) => n + x.price, 0);
    let step = W.role === 'seller' ? 'total' : 'scan', entry = '', paid = 0;
    const draw = () => {
      const list = h('div', { class: 'co-list' }, items.map((x, i) => {
        const done = scanned.includes(x) && (W.role === 'seller' || scanned.indexOf(x) === i || scanned.filter((y) => y === x).length > items.slice(0, i).filter((y) => y === x).length);
        return h('button', { class: `co-item ${done ? 'done' : ''}`, disabled: !(step === 'total' || (step === 'scan' && !done)), onclick: () => { if (step === 'total') { entry += (entry && !/[+−]$/.test(entry) ? '+' : '') + x.price; sfx.pop(); return draw(); } scanned.push(x); sfx.beep(); if (scanned.length === items.length) step = W.role === 'seller' ? 'total' : 'pay'; draw(); } },
          x.slot ? photo({ kind: 'cloth', id: x.id }) : photo({ kind: 'food', id: x.id, icon: x.icon || 'cart' }), h('b', {}, L(x.name)), h('span', {}, step === 'scan' && !done ? L(tx('scan', 'סריקה')) : `${x.price}`));
      }));
      const screen = h('div', { class: 'co-screen' });
      if (step === 'scan') screen.append(h('small', {}, L(tx('Tap every item to scan it', 'לוחצים על כל מוצר כדי לסרוק אותו'))), h('b', {}, `${scanned.reduce((n, x) => n + x.price, 0)}`));
      if (step === 'total') screen.append(h('small', {}, L(tx('Add up the total and type it', 'מחשבים את הסכום הכולל ומקלידים'))), h('b', {}, entry || '–'));
      if (step === 'pay') { if (!paid) paid = [5, 10, 20, 50, 100, 200].find((b) => b >= total() + (Math.random() < 0.3 ? 0 : 1)) || Math.ceil((total() + 1) / 50) * 50; screen.append(h('small', {}, L(tx(`Total ${total()} · The customer pays ${paid}. Type the change:`, `סה״כ ${total()} · הלקוח/ה משלם/ת ${paid}. כמה עודף?`))), h('b', {}, entry || '–'), h('button', { class: 'co-bill', onclick: () => { if (!entry) { entry = String(paid); sfx.pop(); draw(); } } }, icon('coin'), ` ${paid}`)); }
      const keys = h('div', { class: 'keypad calc' }, ['7', '8', '9', '+', '4', '5', '6', '−', '1', '2', '3', '=', 'C', '0', '⌫', 'OK'].map((k) => h('button', { class: `key ${k === 'OK' ? 'ok' : /[+−=C]/.test(k) ? 'op' : ''}`, disabled: step === 'scan', onclick: () => press(k) }, k)));
      const calcHint = step !== 'scan' ? h('div', { class: 'calc-hint' }, icon('sparkle'), ' ', L(step === 'total' ? tx('Calculator: tap the items (or type 68+76) and press =', 'מחשבון: לוחצים על המוצרים (או מקלידים 68+76) ואז =') : tx('Calculator: tap the bill, type − the total, press =', 'מחשבון: לוחצים על השטר, מקלידים − הסכום, ואז ='))) : null;
      setPanelBody(h('div', { class: 'checkout' }, h('div', { class: 'co-side' }, list), h('div', { class: 'co-reg' }, ...[screen, calcHint, keys].filter(Boolean))));
    };
    const calc = (e) => { const m = String(e).match(/[+−]?\d+/g); return m ? m.reduce((n, t) => n + (t[0] === '−' ? -parseInt(t.slice(1), 10) : parseInt(t.replace('+', ''), 10)), 0) : -1; };
    function press(k) {
      if (k === '⌫') { entry = entry.slice(0, -1); return draw(); }
      if (k === 'C') { entry = ''; return draw(); }
      if (k === '=') { if (entry) entry = String(calc(entry)); sfx.pop(); return draw(); }
      if (k === '+' || k === '−') { if (entry && !/[+−]$/.test(entry)) entry += k; return draw(); }
      if (k !== 'OK') { if (entry.length < 16) entry += k; sfx.pop(); return draw(); }
      const v = entry ? calc(entry) : -1;
      if (step === 'total') { if (v === total()) { sfx.good(); step = 'pay'; entry = ''; } else { W.mistakes++; sfx.bad(); toast(L(tx('Not quite — add the prices again', 'לא בדיוק – חשבו שוב את המחירים')), 'bad'); entry = ''; } return draw(); }
      if (step === 'pay') {
        if (v === paid - total()) {
          sfx.coin(); const tip = Math.max(1, Math.round(total() * (0.05 + 0.1 * Math.max(0, 1 - p.wait / 120)))); W.tips += tip; W.served++; W.quality.push(Math.max(0.4, 1 - p.wait / 120));
          closePanel(); dropZone(W.tillZone); W.tillZone = null; toast(L(tx(`Thank you! The customer left a ${tip} tip 💰`, `תודה! הלקוח/ה השאיר/ה טיפ של ${tip} 💰`)), 'good');
          drawBar(); leave(p, false);
          const next = W.people.find((q) => q.stage === 'queue'); if (next) { next.stage = 'checkout'; walkTo(next, [[W.it.work.register.x, W.it.work.register.z]], () => { next.c.root.rotation.y = Math.PI; tillZone(next); }); }
        } else { W.mistakes++; sfx.bad(); toast(L(tx(`The change should be ${paid} − ${total()}`, `העודף צריך להיות ${paid} פחות ${total()}`)), 'bad'); entry = ''; draw(); }
      }
    }
    openPanel({ title: L(tx('Register', 'קופה')), icon: 'cart', wide: true, body: h('div', {}), cls: 'co-panel' }); draw();
  }

  // ---------- HUD bar
  function drawBar() {
    if (!W) return;
    const left = Math.max(0, W.endAt - st().time.minutes), hh = Math.floor(left / 60), mm = Math.floor(left % 60);
    const pct = 100 * (1 - left / SHIFT_MIN);
    const roleIc = { waiter: 'food', cook: 'bell', seller: 'hanger', cashier: 'cart' }[W.role];
    bar.replaceChildren(...[
      h('div', { class: 'sb-ic' }, icon(roleIc)),
      h('div', { class: 'sb-main' }, h('div', { class: 'sb-top' }, h('b', {}, L(W.job.name)), h('span', { class: 'sb-time' }, icon('clock'), ` ${hh}:${String(mm).padStart(2, '0')}`)),
        h('div', { class: 'sb-prog' }, h('i', { style: { width: `${pct}%` } })),
        h('div', { class: 'sb-stats' }, ...[h('span', {}, icon('check'), ` ${W.served}`), h('span', {}, icon('coin'), ` ${W.tips}`), W.msg ? h('span', { class: 'sb-msg' }, W.msg) : null].filter(Boolean))),
      W.role === 'cook' ? h('button', { class: 'btn small primary', onclick: () => openCook() }, icon('food'), ' ', L(tx('Kitchen', 'מטבח'))) : null,
      h('button', { class: 'btn small ghost', onclick: () => end(true) }, L(tx('End shift', 'סיום משמרת')))].filter(Boolean));
  }
  // ---------- per frame
  let barT = 0;
  function update(dt) {
    if (!W) return;
    const it = getInterior(); if (it !== W.it) { end(true); return; }
    const s = st();
    for (const p of [...W.people]) {
      const root = p.c.root;
      if (p.path.length) {
        const tgt = p.path[0], dx = tgt.x - root.position.x, dz = tgt.z - root.position.z, d = Math.hypot(dx, dz);
        if (d < 0.08) { p.path.shift(); if (!p.path.length) { p.mode = p.seated ? 'sit' : 'idle'; p.then?.(); } }
        else { const st2 = Math.min(d, p.speed * dt); root.position.x += (dx / d) * st2; root.position.z += (dz / d) * st2; root.rotation.y = Math.atan2(dx, dz); }
        p.c.animate(dt, 1);
      } else p.c.animate(dt, 0, p.seated ? 'sit' : 'ground', { seatY: 0.47 });
      p.b.position.set(root.position.x, p.seated ? 1.75 : 2.25, root.position.z);
      p.wait += dt; p.totalWait = (p.totalWait || 0) + dt; p.served0 = (p.served0 || 0) + (p.stage === 'waitfood' || p.stage === 'food' ? dt : 0);
      const urgent = p.patience - p.wait < 15, col = urgent ? '#e63946' : '#7c5cff';
      if (p.stage === 'menu') setBubble(p.b, 'book', col);
      else if (p.stage === 'reading') { setBubble(p.b, null); p.readT -= dt; if (p.readT <= 0) { p.stage = 'order'; p.wait = 0; p.patience = 55; tableZone(p); } }
      else if (p.stage === 'order') setBubble(p.b, 'food', col);
      else if (p.stage === 'waitfood' || p.stage === 'food') setBubble(p.b, 'clock', col);
      else if (p.stage === 'eating') { setBubble(p.b, 'heart', '#ff5fa2'); p.eatT -= dt; if (p.eatT <= 0) { p.stage = 'pay'; p.wait = 0; p.patience = 50; tableZone(p); } }
      else if (p.stage === 'pay') setBubble(p.b, 'coin', col);
      else if (p.stage === 'ask') setBubble(p.b, 'hanger', col);
      else if (p.stage === 'shopping') { setBubble(p.b, 'cart', '#21b573'); p.shopT -= dt; if (p.shopT <= 0) toRegister(p); }
      else if (p.stage === 'checkout' || p.stage === 'queue') setBubble(p.b, 'coin', col);
      else if (p.stage === 'leaving') setBubble(p.b, null);
      if (['menu', 'order', 'waitfood', 'food', 'pay', 'ask', 'checkout'].includes(p.stage) && p.wait > p.patience) leave(p, true);
    }
    // the kitchen (NPC) cooks the waiter's tickets
    if (W.role === 'waiter') for (const tk of [...W.tickets]) { tk.cook -= dt; if (tk.cook <= 0) { W.tickets.splice(W.tickets.indexOf(tk), 1); if (tk.p.gone) continue; const g = foodGroup(tk.p.order, 0.22); const pf = W.it.work.passFood; g.position.set(W.it.IX + pf.x + W.pass.length * 0.9 - 0.9, pf.y, W.it.IZ + pf.z); prop(g); W.pass.push({ p: tk.p, g }); sfx.bell(); W.msg = L(tx(`Ding! Table ${tk.p.tableNo}'s order is ready at the pass`, `דינג! ההזמנה של שולחן ${tk.p.tableNo} מוכנה בחלון המטבח`)); drawBar(); passZone(); } }
    // carried tray floats in front of the player
    if (W.carry) { const r = player.rot; W.carry.g.position.set(player.pos.x + Math.sin(r) * 0.45, (player.pos.y || 0) + 1.05, player.pos.z + Math.cos(r) * 0.45); W.carry.g.rotation.y = r; }
    // new customers / tickets
    W.spawnT -= dt;
    if (W.spawnT <= 0) {
      if (W.role === 'waiter') { waiterSpawn(); W.spawnT = 10 + Math.random() * 8; }
      else if (W.role === 'cook') { cookTicket(); W.spawnT = 14 + Math.random() * 8; }
      else { shopSpawn(); W.spawnT = 14 + Math.random() * 10; }
    }
    barT += dt; if (barT > 0.5) { barT = 0; drawBar(); }
    if (s.time.minutes >= W.endAt) end(false);
  }
  // ---------- end of shift
  function end(early) {
    if (!W) return;
    const w = W; W = null;
    for (const p of [...w.people]) { scene.remove(p.c.root); scene.remove(p.b); disposeTree(p.c.root); }
    for (const o of w.objs) scene.remove(o);
    for (const zn of w.zones) { const i = w.it.zones.indexOf(zn); if (i >= 0) w.it.zones.splice(i, 1); }
    for (const tb of w.it.work?.tables || []) tb.busy = false;
    bar.classList.add('hidden'); closePanel();
    const worked = Math.min(1, (st().time.minutes - w.startAt) / SHIFT_MIN);
    const q = w.quality.length ? w.quality.reduce((a, b) => a + b, 0) / w.quality.length : 0.5;
    const r = rankOf(w.jobId), mistakesPenalty = Math.max(0.5, 1 - w.mistakes * 0.06);
    const salary = Math.round((cityRule('pay') ? 1.25 : 1) * w.job.pay * r.mult * 2 * worked * (0.55 + 0.45 * q) * mistakesPenalty);
    finish(w.jobId, salary, w.tips, { served: w.served, mistakes: w.mistakes, q, early: early && worked < 0.98, worked });
  }
  function finish(jobId, salary, tips, sum) {
    const s = st(), job = JOBS[jobId], before = rankOf(jobId);
    const full = !sum || !sum.early;
    if (full) { s.jobs.shifts[jobId] = (s.jobs.shifts[jobId] || 0) + 1; s.stats.shifts++; }
    const fine = takeLateFine(jobId, salary); salary -= fine;
    if (fine && !sum) toast(L(tx(`${fine} ₪ were taken off your salary for being late`, `${fine} ₪ ירדו מהשכר בגלל האיחור`)), 'bad', 5000);
    earn(salary, 'salary', true); if (tips) earn(tips, 'tips');
    changeNeeds({ energy: -20, hunger: -12 }); addXP(full ? 30 : 10); markDirty();
    bus.emit('shift', { job: jobId });
    const after = rankOf(jobId);
    if (after !== before) { toast(`🎉 ${t('promoted', { r: L(after.name) })}`, 'good', 4000); addNews({ key: 'promo' + jobId + after.at, icon: '🎉', title: { en: `${s.profile.charName} was promoted to ${after.name.en}!`, he: `${s.profile.charName} קודם/ה לתפקיד ${after.name.he}!` } }); }
    if (!sum) return;
    const stars = Math.max(1, Math.min(5, Math.round(sum.q * 5 - sum.mistakes * 0.3)));
    openPanel({ title: L(tx('Shift summary', 'סיכום משמרת')), icon: 'star', body: h('div', { class: 'shift-sum' },
      h('div', { class: 'ss-stars' }, '★'.repeat(stars) + '☆'.repeat(5 - stars)),
      h('h3', {}, sum.early ? L(tx('You ended the shift early', 'סיימת את המשמרת מוקדם')) : L(tx('Great shift! 🎉', 'משמרת מעולה! 🎉'))),
      h('div', { class: 'ml-table' },
        h('div', { class: 'ml-row' }, h('span', {}, L(tx('Customers served', 'לקוחות ששירתת'))), h('b', {}, String(sum.served))),
        h('div', { class: 'ml-row' }, h('span', {}, L(tx('Mistakes', 'טעויות'))), h('b', {}, String(sum.mistakes))),
        h('div', { class: 'ml-row' }, h('span', {}, L(tx('Service quality', 'איכות שירות'))), h('b', {}, `${Math.round(sum.q * 100)}%`)),
        h('div', { class: 'ml-row' }, h('span', {}, L(tx('Salary', 'משכורת'))), h('b', {}, String(salary + fine))),
        fine ? h('div', { class: 'ml-row' }, h('span', {}, L(tx('Late to the shift', 'איחור למשמרת'))), h('b', { class: 'ss-fine' }, `\u2066-${fine}\u2069`)) : null,
        h('div', { class: 'ml-row' }, h('span', {}, L(tx('Tips', 'טיפים'))), h('b', {}, String(tips))),
        h('div', { class: 'ml-row' }, h('span', {}, L(tx('Total', 'סה״כ'))), h('b', {}, String(salary + tips)))),
      sum.early ? h('p', { class: 'hint' }, L(tx('A full 2-hour shift counts towards your next promotion.', 'רק משמרת מלאה של שעתיים נספרת לקידום הבא.'))) : null,
      h('button', { class: 'btn primary', onclick: () => closePanel() }, L(tx('Great!', 'מעולה!')))) });
  }
  return { start, update, interact, end, get debug() { return W; }, get active() { return !!W; }, get role() { return W?.role; }, get placeId() { return W?.place.id; }, openCook: () => openCook() };
}
