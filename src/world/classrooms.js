// The community center (מתנ"ס): reception lobby, movement studio, teaching kitchen, art room and music room.
// ROOMS holds the spots used by the class engine (src/game/classes.js): where the teacher stands, where the player
// and the other students stand, and the way in from the front door. Coordinates are local to the interior (26 x 20 m).
import * as THREE from 'three';
import * as F from './furniture.js';
import { drawIcon } from '../ui/icons.js';
import { st } from '../core/state.js';

const tx = (en, he) => ({ en, he });
const PI = Math.PI;

export const ROOMS = {
  studio: { place: 'community', name: tx('Movement studio', 'סטודיו לתנועה'), door: [-3.4, -0.6], teacher: [-7.4, -8.0, 0], player: [-7.4, -4.6, PI],
    students: [[-10.2, -5.2, PI], [-4.4, -5.2, PI], [-10.0, -2.9, PI], [-4.8, -2.9, PI]], path: [[0, 7.4], [-3.4, 4], [-3.4, -1.6], [-3.4, -7.2]], zone: [-7.4, -3.6] },
  kitchen: { place: 'community', name: tx('Teaching kitchen', 'מטבח לימודי'), door: [3.4, -0.6], teacher: [6.6, -7.9, 0], player: [6.6, -4.0, PI],
    students: [[4.2, -4.0, PI], [9.0, -4.0, PI], [10.8, -4.0, PI]], path: [[0, 7.4], [3.4, 4], [3.4, -1.6], [2.0, -3.0], [2.0, -7.9]], zone: [6.6, -3.4] },
  art: { place: 'community', name: tx('Art room', 'חדר אמנות'), door: [-5.2, 5.6], teacher: [-9.0, 0.7, 0], player: [-9.0, 5.0, PI],
    students: [[-11.2, 5.0, PI], [-6.9, 5.0, PI], [-11.2, 7.8, PI]], path: [[0, 7.4], [-4.2, 5.6], [-6.2, 6.4], [-6.0, 0.8]], zone: [-9.0, 5.6] },
  music: { place: 'community', name: tx('Music room', 'חדר מוזיקה'), door: [5.2, 5.6], teacher: [9.0, 1.7, 0], player: [9.0, 5.6, PI],
    students: [[7.2, 6.4, PI], [11.0, 6.4, PI], [9.0, 8.2, PI]], path: [[0, 7.4], [4.2, 5.6], [6.4, 5.6], [6.6, 2.0]], zone: [9.0, 5.0] },
  library: { place: 'library', name: tx('Kids corner', 'פינת היצירה'), door: [0, 9], teacher: [10.8, 5.7, 0], player: [9.0, 8.4, PI], sit: false,
    students: [[12.0, 8.9, PI]], path: [[0, 7.4], [2.6, 5.9], [8.6, 5.9]], zone: [9.0, 8.0] },
  stage: { place: 'library', name: tx('Activity stage', 'במת הפעילויות'), door: [1.4, 1.6], teacher: [1.4, -5.7, 0], player: [1.4, -2.5, PI],
    students: [[-0.3, -3.1, PI + 0.45], [3.1, -3.1, PI - 0.45], [-0.1, -1.0, PI + 0.2], [2.9, -1.0, PI - 0.2]], path: [[0, 7.4], [0.4, 4.6], [4.0, 0.6], [4.0, -5.4]], zone: [1.4, -2.2] },
};

// hiding places of the book hunt: [riddle, where the glowing book floats, where you stand]
export const HUNT = [
  { id: 'fiction', name: tx('Fiction', 'סיפורת'), at: [-10, 1.35, -5.35], stand: [-10, -6.1], riddle: tx('I am full of dragons and heroes who never lived. Which shelf hides me?', 'אצלי גרים דרקונים וגיבורים שמעולם לא היו. באיזה מדף אני?') },
  { id: 'science', name: tx('Science', 'מדע'), at: [-4, 1.35, -3.45], stand: [-4, -2.7], riddle: tx('Planets, magnets and experiments. My shelf always asks "why?"', 'כוכבי לכת, מגנטים וניסויים. המדף שלי תמיד שואל "למה?"') },
  { id: 'history', name: tx('History', 'היסטוריה'), at: [-10, 1.35, -0.45], stand: [-10, 0.3], riddle: tx('Kings, ships and old cities. Everything I tell has already happened.', 'מלכים, ספינות וערים עתיקות. כל מה שאני מספר כבר קרה.') },
  { id: 'globe', name: tx('The globe', 'הגלובוס'), at: [-1.4, 1.85, 6.5], stand: [-1.4, 7.4], riddle: tx('I am the whole world, and you can spin me with one finger.', 'אני כל העולם כולו, ואפשר לסובב אותי באצבע אחת.') },
  { id: 'pc', name: tx('Computers', 'מחשבים'), at: [7.6, 1.95, 3.0], stand: [6.5, 4.9], riddle: tx('I have keys but no doors, and a mouse that never eats cheese.', 'יש לי מקשים, אבל אני לא פסנתר. יש לי עכבר, והוא לא אוכל גבינה.') },
  { id: 'kids', name: tx('Kids corner', 'פינת ילדים'), at: [11.9, 1.5, 7.6], stand: [10.8, 6.6], riddle: tx('Here you read lying on a soft bean bag, surrounded by colours.', 'כאן קוראים בשכיבה על פוף רך, מוקפים בצבעים.') },
  { id: 'armchair', name: tx('Reading nook', 'פינת הקריאה'), at: [5.6, 1.25, 7.4], stand: [5.6, 5.9], riddle: tx('Two armchairs, one lamp and a lot of quiet.', 'שתי כורסאות, מנורה אחת והרבה שקט.') },
];

const easelTex = (i) => F.canvasTex('easel' + (i % 5), 128, 160, (x, W, H) => {
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, W, H);
  if (i % 5 === 0) return;
  const p = [['#bfe9ff', '#ffd34e', '#2fa8d8'], ['#ffe1ec', '#ff7aa2', '#7fbf5a'], ['#efe6ff', '#8f73ff', '#ffb84d'], ['#e5ffe9', '#3fae5a', '#ff6b6b']][i % 5 - 1];
  x.fillStyle = p[0]; x.fillRect(8, 8, W - 16, H - 16); x.fillStyle = p[1]; x.beginPath(); x.arc(64, 60, 26, 0, 7); x.fill(); x.fillStyle = p[2]; x.fillRect(8, H - 58, W - 16, 50);
});
function easel(i) {
  const g = new THREE.Group();
  for (const s of [-1, 1]) F.P(g, F.BX(0.04, 1.7, 0.04), 0xc08a5a, s * 0.26, 0.85, 0, 0, 0, -s * 0.12);
  F.P(g, F.BX(0.04, 1.6, 0.04), 0xc08a5a, 0, 0.8, -0.28, 0, 0.32);
  F.P(g, F.BX(0.7, 0.05, 0.1), 0xc08a5a, 0, 0.78, 0.05);
  F.P(g, F.BX(0.74, 0.92, 0.03), 0xf3eadb, 0, 1.27, 0.04);
  F.P(g, new THREE.PlaneGeometry(0.68, 0.86), new THREE.MeshBasicMaterial({ map: easelTex(i) }), 0, 1.27, 0.06).castShadow = false;
  return g;
}
export function piano() {
  const g = new THREE.Group(), W = 1.5;
  F.P(g, F.RB(W, 1.2, 0.5, 0.03), 0x2b2350, 0, 0.6, 0); F.P(g, F.RB(W + 0.06, 0.05, 0.56, 0.02), 0x3b3170, 0, 1.22, 0);
  F.P(g, F.RB(W, 0.1, 0.34, 0.02), 0x2b2350, 0, 0.7, 0.36);
  F.P(g, F.BX(W - 0.12, 0.03, 0.24), 0xffffff, 0, 0.765, 0.38);
  for (let i = 0; i < 20; i++) if (![2, 6, 9, 13, 16].includes(i)) F.P(g, F.BX(0.035, 0.03, 0.14), 0x15151c, -W / 2 + 0.12 + i * 0.066, 0.785, 0.33);
  F.P(g, F.BX(0.5, 0.3, 0.02), 0xfffaf0, 0, 1.0, 0.27, 0, -0.15);
  F.P(g, F.RB(0.7, 0.1, 0.34, 0.04), 0xff5c8a, 0, 0.48, 0.95); for (const s of [-1, 1]) F.P(g, F.BX(0.05, 0.44, 0.28), 0x2b2350, s * 0.28, 0.22, 0.95);
  return g;
}
export function drums() {
  const g = new THREE.Group();
  F.P(g, F.CY(0.32, 0.32, 0.4, 24), 0xff5c8a, 0, 0.34, 0, 0, PI / 2); F.P(g, F.CY(0.29, 0.29, 0.42, 24), 0xffffff, 0, 0.34, 0, 0, PI / 2);
  for (const [x, z, y, r] of [[-0.5, -0.25, 0.66, 0.18], [0.5, -0.25, 0.6, 0.22], [-0.18, -0.05, 0.86, 0.14], [0.18, -0.05, 0.86, 0.14]]) { F.P(g, F.CY(r, r, 0.18, 20), 0xff5c8a, x, y, z); F.P(g, F.CY(r - 0.01, r - 0.01, 0.19, 20), 0xffffff, x, y, z); F.P(g, F.CY(0.015, 0.015, y, 6), 0xc5cad4, x, y / 2, z); }
  for (const s of [-1, 1]) { F.P(g, F.CY(0.012, 0.012, 1.15, 6), 0xc5cad4, s * 0.72, 0.57, 0.1); F.P(g, F.CY(0.24, 0.24, 0.015, 24), 0xffd34e, s * 0.72, 1.15, 0.1, 0, 0.12); }
  return g;
}
export function guitar(color) {
  const g = new THREE.Group();
  F.P(g, F.CY(0.2, 0.2, 0.09, 24), color, 0, 0.24, 0, 0, PI / 2); F.P(g, F.CY(0.15, 0.15, 0.09, 24), color, 0, 0.5, 0, 0, PI / 2);
  F.P(g, F.CY(0.055, 0.055, 0.095, 16), 0x3a2416, 0, 0.42, 0, 0, PI / 2); F.P(g, F.BX(0.05, 0.62, 0.03), 0x6b4a2f, 0, 0.9, 0.04); F.P(g, F.BX(0.09, 0.15, 0.03), 0x3a2416, 0, 1.26, 0.04);
  return g;
}
const mirrorTex = () => F.canvasTex('studio-mirror', 512, 160, (x, W, H) => {
  const gr = x.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#d9ecfb'); gr.addColorStop(0.5, '#f5fbff'); gr.addColorStop(1, '#c4def2'); x.fillStyle = gr; x.fillRect(0, 0, W, H);
  x.fillStyle = '#ffffffaa'; for (let i = 0; i < 7; i++) { x.save(); x.translate(i * 84 + 20, 0); x.transform(1, 0, -0.5, 1, 0, 0); x.fillRect(0, 0, i % 2 ? 10 : 24, H); x.restore(); }
  x.strokeStyle = '#a9c6de'; x.lineWidth = 3; for (let i = 1; i < 6; i++) { x.beginPath(); x.moveTo((i * W) / 6, 0); x.lineTo((i * W) / 6, H); x.stroke(); }
});
const posterTex = (ic, a, b) => F.canvasTex('cposter' + ic, 128, 160, (x, W, H) => { const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, a); g.addColorStop(1, b); x.fillStyle = g; x.fillRect(0, 0, W, H); drawIcon(x, ic, W / 2, H / 2, 84, '#ffffff', 2.2); });

// the library stage: a curtain with book-shaped flags, a story chair, soft stools and a poster of today's activity
export function furnishStage({ put, sign, deco }, today) {
  put(F.rug(6.4, 6.4, 0xffd9ec, 0xffffff, 'round'), 1.4, -3.4);
  const g = new THREE.Group(), c1 = 0x7c5cff, c2 = 0x9a80ff;
  for (let i = 0; i < 14; i++) F.P(g, F.CY(0.17, 0.2, 2.5, 10), i % 2 ? c1 : c2, -2.1 + i * 0.323, 1.35, 0);
  for (const s of [-1, 1]) { F.P(g, F.CY(0.06, 0.07, 2.95, 12), 0xffd34e, s * 2.4, 1.47, 0.05); F.P(g, new THREE.SphereGeometry(0.13, 16, 12), 0xffd34e, s * 2.4, 3.0, 0.05); }
  F.P(g, F.CY(0.045, 0.045, 4.8, 10), 0xffd34e, 0, 2.72, 0.05, 0, 0, PI / 2);
  for (let i = 0; i < 11; i++) { const x = -2.1 + i * 0.42, y = 2.55 - Math.cos((x / 2.4) * PI / 2) * 0.3, b = new THREE.Group(); for (const s of [-1, 1]) F.P(b, F.BX(0.13, 0.2, 0.025), [0xff5c8a, 0xffb84d, 0x3fc79a, 0x3f9bff][i % 4], s * 0.062, 0, 0.01, 0, 0, s * 0.12); F.P(b, F.BX(0.2, 0.15, 0.012), 0xffffff, 0, 0.012, 0.032); b.position.set(x, y, 0.28); g.add(b); }
  put(g, 1.4, -7.3, 0, [5.0, 0.5]);
  put(F.armchair(0xff9f5a), 2.9, -6.2, -0.5, 0.5); put(F.floorLamp(), 3.8, -6.8, 0, 0.2);
  [ROOMS.stage.player, ...ROOMS.stage.students].forEach(([x, z], i) => { F.P(deco, F.CY(0.3, 0.33, 0.42, 24), [0xff8fb8, 0x6ec6ff, 0xffd34e, 0x8be08b, 0xc5a8ff][i], x, 0.22, z); F.P(deco, new THREE.SphereGeometry(0.3, 24, 10, 0, PI * 2, 0, PI / 2), [0xffa9c9, 0x92d5ff, 0xffe07e, 0xa9ecaa, 0xd6c2ff][i], x, 0.42, z).scale.y = 0.26; });
  sign(tx(`Today 16:00 · ${today.name.en}`, `היום ב־16:00 · ${today.name.he}`), 1.4, 1.95, -6.92, 0, 3.0, today.color, '#ffffff', today.icon);
}

export function furnishCommunity(H, K) {
  const { put, onWall, wall, floorPatch, sign, npc, plantAt, win, food, lamp, deco } = H;
  const poster = (side, a, ic, c1, c2, y = 1.75) => { const g = new THREE.Group(); F.P(g, F.RB(0.86, 1.06, 0.04, 0.015), 0xffffff, 0, 0, 0); F.P(g, new THREE.PlaneGeometry(0.78, 0.98), new THREE.MeshBasicMaterial({ map: posterTex(ic, c1, c2) }), 0, 0, 0.025).castShadow = false; return onWall(g, side, a, y, 0.18); };
  // ---------- walls
  wall(-12.85, -0.6, 0, -0.6, { doors: [[-3.4, 1.5]], leaf: false, label: tx('Movement', 'תנועה'), color: 0xffd9e8 });
  wall(0, -0.6, 12.85, -0.6, { doors: [[3.4, 1.5]], leaf: false, label: tx('Cooking', 'בישול'), color: 0xffe9c4 });
  wall(0, -9.85, 0, -0.6, { color: 0xffe9c4 });
  wall(-5.2, -0.6, -5.2, 9.85, { doors: [[5.6, 1.5]], leaf: false, label: tx('Art', 'אמנות'), color: 0xd9f0ff });
  wall(5.2, -0.6, 5.2, 9.85, { doors: [[5.6, 1.5]], leaf: false, swing: -1, label: tx('Music', 'מוזיקה'), color: 0xe6dcff });
  // ---------- lobby
  floorPatch(-5.2, -0.6, 5.2, 9.85, 'tile', 0xfff0d9);
  put(F.rug(4.6, 3.4, 0x8f73ff, 0xffffff, 'round'), 0, 5.4);
  K.counter(0, 1.9, 2.6, 0xff7aa2, 'main'); npc(0, 0.8, 0, { ...H.randomLook(), glasses: 'glasses_round' });
  sign(tx('Community Center', 'המתנ״ס'), 0, 2.55, -0.45, 0, 2.4, '#7c5cff', '#ffffff', 'star');
  onWallAt(F.noticeBoard(1.6, 1.1), -5.05, 1.7, 2.2, PI / 2); onWallAt(F.noticeBoard(1.6, 1.1), 5.05, 1.7, 2.2, -PI / 2);
  K.zones.push({ kind: 'panel', tab: 'timetable', x: K.IX - 4.2, z: K.IZ + 2.2, r: 1.5, label: 'timetable' }, { kind: 'panel', tab: 'timetable', x: K.IX + 4.2, z: K.IZ + 2.2, r: 1.5, label: 'timetable' });
  put(F.bench(1.8, 0x6ec6ff), -4.6, 8.2, PI / 2, [1.8, 0.5]); put(F.bench(1.8, 0xffd34e), 4.6, 8.2, -PI / 2, [1.8, 0.5]);
  put(F.waterCooler(), -4.7, 0.2, PI / 2, 0.3); plantAt(4.6, 0.1, 0, 0xffd34e);
  put(F.bunting(9, [0xff7aa2, 0xffd34e, 0x6ec6ff, 0x8be08b]), 0, 4.6, 0, null, 3.3);
  function onWallAt(o, x, y, z, ry) { return put(o, x, z, ry, null, y); }
  // ---------- movement studio: sprung floor, mirror wall, barre, mats
  floorPatch(-12.85, -9.85, 0, -0.6, 'wood', 0xe9b872);
  const mir = F.P(deco, new THREE.PlaneGeometry(11.6, 2.3), new THREE.MeshBasicMaterial({ map: mirrorTex() }), -6.45, 1.45, -9.6); mir.castShadow = false;
  F.P(deco, F.BX(11.8, 0.08, 0.08), 0xffffff, -6.45, 2.64, -9.6); F.P(deco, F.BX(11.8, 0.1, 0.08), 0xffffff, -6.45, 0.26, -9.6);
  F.P(deco, F.CY(0.03, 0.03, 8, 10), 0xc08a5a, -12.5, 1.0, -5.4, 0, PI / 2); for (const z of [-9, -5.4, -1.8]) F.P(deco, F.BX(0.3, 0.05, 0.05), 0xc5cad4, -12.65, 0.97, z);
  for (const [i, [x, z]] of [ROOMS.studio.player, ...ROOMS.studio.students].entries()) { const m = F.P(deco, F.RB(0.95, 0.03, 1.8, 0.01), [0xff7aa2, 0x6ec6ff, 0xffd34e, 0x8be08b, 0xb69cff][i], x, 0.02, z); m.castShadow = false; }
  F.P(deco, F.RB(2.4, 0.05, 1.8, 0.02), 0x7c5cff, -7.4, 0.02, -8.0);
  for (let i = 0; i < 4; i++) F.P(deco, F.SP(0.3, 18), [0xff5c8a, 0x5ad1e6, 0xffc93c, 0x8be08b][i], -0.6 - (i % 2) * 0.1, 0.3, -8.9 + i * 0.68); K.box(-1.0, 0, -9.3, -6.4);
  const sp = new THREE.Group(); F.P(sp, F.RB(0.44, 1.1, 0.4, 0.04), 0x2b2350, 0, 0.55, 0); for (const [y, r] of [[0.35, 0.15], [0.78, 0.1]]) F.P(sp, F.CY(r, r, 0.03, 20), 0xff5c8a, 0, y, 0.2, 0, PI / 2); put(sp, -12.2, -9.2, 0.5, 0.35);
  // ---------- teaching kitchen: stoves on the back wall, islands to cook on
  floorPatch(0, -9.85, 12.85, -0.6, 'check', 0xffd9a0);
  put(F.kitchenRun(4.8, 0xffb454), 4.4, -9.5, 0, [4.8, 0.7]); put(F.kitchenRun(4.2, 0x7fd1b9), 9.4, -9.5, 0, [4.2, 0.7]); put(F.fridge(), 12.1, -9.4, 0, [0.9, 0.8]);
  put(F.counterBar(2.4, 0xff9f5a), 6.6, -6.6, 0, [2.4, 0.7]);
  for (const x of [4.2, 6.6, 9.0, 11.2]) { put(F.counterBar(1.6, [0xff9f5a, 0x7fd1b9][Math.round(x) % 2]), x, -5.0, 0, [1.6, 0.7]); const b = F.P(deco, F.CY(0.17, 0.1, 0.13, 20), 0xffffff, x + 0.3, 1.16, -5.0); b.castShadow = false; F.P(deco, F.BX(0.36, 0.03, 0.26), 0xd9a066, x - 0.35, 1.12, -5.0); }
  food('cookie', 6.1, 1.12, -6.6, 0.2); food('margherita', 7.1, 1.12, -6.6, 0.2);
  // ---------- art room: easels, supply shelves, your gallery
  floorPatch(-12.85, -0.6, -5.2, 9.85, 'wood', 0xd8c2a0);
  [[-9.0, 4.0], [-11.2, 4.0], [-6.9, 4.0], [-11.2, 6.8]].forEach(([x, z], i) => { put(easel([0, 2, 3, 4][i]), x, z, 0, 0.35); });
  put(easel(1), -10.4, 0.6, 0, 0.35);
  put(F.productShelf(2.6, 1.9, 5, [0xff4d6d, 0xffd34e, 0x6ec6ff, 0x8be08b, 0xb69cff]), -6.9, -0.2, 0, [2.6, 0.5]);
  put(F.diningSet(1.8, 0.9, 2, 0xff7aa2, 0xffffff, false), -7.6, 8.7, 0, [1.9, 1.0]);
  for (let i = 0; i < 6; i++) F.P(deco, F.CY(0.05, 0.05, 0.1, 12), [0xff4d6d, 0xffd34e, 0x6ec6ff, 0x8be08b, 0xb69cff, 0xffffff][i], -8.2 + i * 0.22, 0.83, 8.7);
  const art = (st().classes?.art || []).slice(0, 4);
  for (let i = 0; i < 4; i++) {
    const g = new THREE.Group(), z = 1.6 + i * 2.0; F.P(g, F.RB(1.5, 1.15, 0.05, 0.02), [0xffd34e, 0xffffff, 0xff9ec7, 0x9ad0ff][i], 0, 0, 0);
    if (art[i]) {
      const t = new THREE.Texture(); t.colorSpace = THREE.SRGBColorSpace; const im = new Image(); im.onload = () => { t.image = im; t.needsUpdate = true; }; im.src = art[i].img;
      const q = F.P(g, new THREE.PlaneGeometry(1.36, 1.02), new THREE.MeshBasicMaterial({ map: t }), 0, 0, 0.03); q.castShadow = false; q.userData.keep = true;
    } else F.P(g, F.BX(1.36, 1.02, 0.01), 0xf4f1ff, 0, 0, 0.025);
    onWall(g, 'L', z, 1.75, 0.18);
  }
  put(F.sign3d(H.L(tx('Your gallery', 'הגלריה שלך')), 1.6, 0.36, '#ff5c8a', '#ffffff', 'palette'), -12.66, 4.6, PI / 2, null, 2.62);
  // ---------- music room: piano, drums, guitars, a little stage
  floorPatch(5.2, -0.6, 12.85, 9.85, 'carpet', 0xb9a6ff);
  put(piano(), 9.0, 0.3, 0, [1.5, 0.9]); put(drums(), 11.8, 1.2, -0.4, 0.8);
  [0xe8a25a, 0xff5c8a, 0x5ad1e6].forEach((c, i) => { const g = guitar(c); put(g, 6.0 + i * 0.6, -0.3, 0, null, 0.02); g.rotation.x = -0.14; }); K.box(5.6, 7.6, -0.6, -0.1);
  for (const [x, z] of ROOMS.music.students) put(F.stool(0x7c5cff, 0.5), x, z - 0.05, 0, null);
  put(F.stool(0xff5c8a, 0.5), ...ROOMS.music.player.slice(0, 2), 0, null);
  poster('R', 4, 'music', '#7c5cff', '#ff5c8a'); poster('R', 6.4, 'mic', '#22a8ff', '#7c5cff'); poster('R', 8.4, 'star', '#ff8a2b', '#ff5c8a');
  poster('R', -5, 'food', '#ff8a2b', '#ffc93c'); poster('R', -3, 'leaf', '#2fbf5b', '#a6e05a');
  win('L', -3.4, 1.9, 1.8, 1.2, 0xffd9e8);
  for (const x of [-9.0, 9.0]) lamp(x, 2.9, 4, 0xfff2dc, 12, 9); lamp(-7, 3, -5, 0xfff2dc, 14, 11); lamp(7, 3, -5, 0xfff2dc, 14, 11);
  npc(-2.0, 7.0, 0.6);
}
