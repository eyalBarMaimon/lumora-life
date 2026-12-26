// Little jobs abroad: honest manual work, paid in cash on the spot. No contract and no shifts, three rounds a day at each place.
import * as THREE from 'three';
import * as F from '../world/furniture.js';
import { toon, basic } from '../world/mats.js';
import { PROPS } from '../world/props.js';
import { tx, RX } from '../world/kit.js';
import { play } from '../world/wonders.js';
import { st, markDirty, earn, addXP, changeNeeds } from '../core/state.js';
import { L } from '../core/i18n.js';
import { h, icon, ui, toast, openPanel, closePanel } from '../ui/dom.js';

const PI = Math.PI, P = F.P, T = (en, he) => L({ en, he }), ROUNDS = 3;
const J = (id, kind, boss, name, text, pay, o = {}) => ({ id, kind, boss, name, text, pay, ...o });
export const ODD = {
  paradise: [
    J('mango', 'carry', tx('Skipper Joe', 'סקיפר ג׳ו'), tx('Unload the mango boat', 'פריקת סירת המנגו'), tx('Six crates have to go from the boat to the cart.', 'צריך להעביר שישה ארגזים מהסירה לעגלה.'), 32, { c: 0xffa63d, from: 'boat' }),
    J('coco', 'dish', tx('Mama Lulu', 'מאמא לולו'), tx('Wash the beach bar dishes', 'שטיפת הכלים של בר החוף'), tx('The sink is full. Rub every plate until it shines.', 'הכיור מלא. משפשפים כל צלחת עד שהיא מבריקה.'), 28, { c: 0x1fa8c9 }),
    J('fish', 'fish', tx('Old Kai', 'קאי הזקן'), tx('Fish for the market', 'דיג בשביל השוק'), tx('Four good fish and we are done. Pull at the right moment!', 'ארבעה דגים טובים וסיימנו. מושכים ברגע הנכון!'), 34, { c: 0x2f8fd8 })],
  metropolis: [
    J('truck', 'carry', tx('Foreman Bruno', 'ברונו מנהל העבודה'), tx('Load the truck', 'העמסת המשאית'), tx('Six boxes to the truck, and quickly.', 'שישה ארגזים למשאית, וזריז.'), 34, { c: 0x6b7bd6, from: 'pallet' }),
    J('street', 'sweep', tx('Rosa the cleaner', 'רוזה מהניקיון'), tx('Clean the street', 'ניקוי הרחוב'), tx('Ten pieces of litter are lying around here.', 'עשר ערמות של לכלוך מפוזרות פה מסביב.'), 28, { c: 0x4f8f7a, litter: [0xffffff, 0xff8a5c, 0x8fd0ff, 0xffd34e] }),
    J('diner', 'dish', tx('Cook Eddie', 'אדי הטבח'), tx('Wash dishes behind the diner', 'שטיפת כלים מאחורי הדיינר'), tx('Lunch was crazy. Help me with the plates!', 'הייתה צהריים מטורפת. תעזרו לי עם הצלחות!'), 30, { c: 0xe5484d })],
  orienta: [
    J('rice', 'carry', tx('Farmer Wu', 'החקלאי וו'), tx('Carry the rice sacks', 'סחיבת שקי האורז'), tx('Six sacks from the field to the cart.', 'שישה שקים מהשדה לעגלה.'), 33, { c: 0xe8d6ae, from: 'sacks' }),
    J('grind', 'beat', tx('Spice master Omar', 'עומר מהתבלינים'), tx('Grind the spices', 'טחינת התבלינים'), tx('Hit the mortar every time the ring closes. Twelve times!', 'מכים במכתש בכל פעם שהטבעת נסגרת. שתים עשרה פעמים!'), 30, { c: 0xe5662a }),
    J('pots', 'dish', tx('Auntie Ling', 'דודה לינג'), tx('Wash the noodle pots', 'שטיפת סירי האטריות'), tx('Greasy pots, warm water, cash in hand.', 'סירים שמנוניים, מים חמים וכסף מזומן.'), 29, { c: 0xb4233c })],
  volcania: [
    J('stones', 'carry', tx('Miner Tor', 'תור הכורה'), tx('Carry the lava stones', 'סחיבת אבני הלבה'), tx('Six warm stones to the wagon. Watch your back!', 'שש אבנים חמות לקרונית. לשמור על הגב!'), 38, { c: 0x5b3038, from: 'stones' }),
    J('ash', 'sweep', tx('Keeper Asha', 'אשה השומרת'), tx('Sweep the ash', 'טאטוא האפר'), tx('It rained ash again. Ten heaps, please.', 'שוב ירד גשם של אפר. עשר ערמות, בבקשה.'), 29, { c: 0x8a5560, litter: [0x5b5560, 0x7a7280, 0x4a4450] }),
    J('forge', 'beat', tx('Smith Ragnar', 'רגנר הנפח'), tx('Hammer at the forge', 'הלמות פטיש אצל הנפח'), tx('The iron is hot. Hit it when the ring closes!', 'הברזל חם. מכים כשהטבעת נסגרת!'), 35, { c: 0xff6a1f })],
  sakura: [
    J('mochi', 'beat', tx('Granny Sato', 'סבתא סאטו'), tx('Pound the mochi', 'כתישת המוצ׳י'), tx('I turn the dough, you hit it. Right on time!', 'אני הופכת את הבצק ואתם מכים. בדיוק בזמן!'), 34, { c: 0xff8fc4 }),
    J('petals', 'sweep', tx('Monk Ren', 'הנזיר רן'), tx('Sweep the petals', 'טאטוא עלי הכותרת'), tx('Beautiful, but they are everywhere. Ten heaps.', 'יפה מאוד, אבל זה בכל מקום. עשר ערמות.'), 30, { c: 0xe5484d, litter: [0xffb3d4, 0xff94c2, 0xffd6e8] }),
    J('ramen', 'dish', tx('Chef Goro', 'שף גורו'), tx('Wash the ramen bowls', 'שטיפת קערות הראמן'), tx('Fifty guests, one sink. Help!', 'חמישים סועדים וכיור אחד. הצילו!'), 31, { c: 0x2f6fd8 }),
    J('koi', 'fish', tx('Fisher Aki', 'אקי הדייג'), tx('Fish at dawn', 'דיג לפנות בוקר'), tx('Four fish for the morning market.', 'ארבעה דגים לשוק של הבוקר.'), 36, { c: 0x2f8fd8 })],
};
const book = () => { const s = st(), d = Math.floor(s.time.minutes / 1440); if (!s.odd || s.odd.day !== d) s.odd = { day: d, n: {} }; return s.odd.n; };
export const roundsLeft = (id) => ROUNDS - (book()[id] || 0);

// the pay comes at the end of a round: good work brings a tip
function finish(job, q) {
  const n = book(); n[job.id] = (n[job.id] || 0) + 1; const tip = q > 0.8 ? Math.round(job.pay * 0.25) : 0, sum = Math.round(job.pay * Math.max(0.5, Math.min(1, 0.4 + q * 0.75))) + tip;
  earn(sum, L(job.name)); addXP(14); changeNeeds({ energy: -9, hunger: -5 }); st().oddTotal = (st().oddTotal || 0) + sum; markDirty(); [660, 880, 1100].forEach((f, i) => play(f, 0.16, 'triangle', 0.14, i * 0.09));
  const left = roundsLeft(job.id);
  openPanel({ title: L(job.name), icon: 'coin', body: h('div', { class: 'dialog', 'data-paid': sum }, h('p', {}, `${L(job.boss)}: "${q > 0.8 ? T('Wonderful work! Here is a tip too.', 'עבודה נהדרת! קחו גם טיפ.') : T('Done. Thank you for the help!', 'סיימנו. תודה על העזרה!')}"`), h('h3', {}, `+${sum} ₪`), tip ? h('p', { class: 'hint' }, T(`Including a tip of ${tip} ₪`, `כולל טיפ של ${tip} ₪`)) : null, h('p', { class: 'hint' }, left ? T(`${left} more round(s) today`, `נשארו היום עוד ${left} סבבים`) : T('That is all the work for today. Come back tomorrow!', 'זאת כל העבודה להיום. לחזור מחר!')), h('button', { class: 'btn primary', onclick: closePanel }, T('Thanks!', 'תודה!'))) });
}

// ---------- the work that is done in a window ----------
const screen = (job, draw, extra) => {
  const cv = h('canvas', { class: 'odd-c', width: 720, height: 420, 'data-odd': job.kind }), info = h('b', {}, ''), body = h('div', {}, cv, h('div', { class: 'odd-row' }, info, extra || null)), g = cv.getContext('2d'); let on = true, last = performance.now();
  const loop = (n) => { if (!on) return; const dt = Math.min(0.05, (n - last) / 1000); last = n; draw(g, dt, n / 1000, info); requestAnimationFrame(loop); };
  openPanel({ title: L(job.name), icon: 'hand', wide: true, body, onClose: () => { on = false; } }); requestAnimationFrame(loop); const at = (e) => { const r = cv.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 720, ((e.clientY - r.top) / r.height) * 420]; }; return { cv, at, stop: () => { on = false; } };
};
const hex = (c) => '#' + c.toString(16).padStart(6, '0'), disc = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
const WORK = {
  // rub the dirt off five plates
  dish(job) {
    const N = 5; let k = 0, spots = [], bub = [], shine = 0, done = false, mx = 360, my = 240; const next = () => { spots = Array.from({ length: 11 }, (_, i) => { const a = i * 2.4, r = 24 + ((i * 37) % 86); return { x: 360 + Math.cos(a) * r, y: 214 + Math.sin(a) * r, r: 17 + ((i * 13) % 15), l: 1, c: ['#8a4b2a', '#c0392b', '#6b8e3a', '#e0a030'][(i + k) % 4] }; }); }; next(); const t0 = performance.now();
    const S = screen(job, (g, dt, t, info) => {
      g.fillStyle = '#bfe9ff'; g.fillRect(0, 0, 720, 420); g.fillStyle = '#d9dee8'; g.beginPath(); g.roundRect(40, 26, 640, 372, 40); g.fill(); g.fillStyle = '#6cc7ee'; g.beginPath(); g.roundRect(62, 46, 596, 332, 30); g.fill(); g.strokeStyle = '#ffffff66'; g.lineWidth = 4; for (let i = 0; i < 6; i++) { g.beginPath(); for (let x = 70; x < 650; x += 16) g.lineTo(x, 80 + i * 52 + Math.sin(x / 40 + t * 2 + i) * 5); g.stroke(); }
      const px = 360 + (shine > 0 ? (1 - shine) * 620 : 0); disc(g, px, 226, 152, '#2b235022'); disc(g, px, 214, 150, '#ffffff'); disc(g, px, 214, 136, hex(job.c)); disc(g, px, 214, 124, '#fffdf8');
      if (shine <= 0) for (const s of spots) if (s.l > 0) { g.globalAlpha = Math.min(1, s.l); disc(g, s.x, s.y, s.r, s.c); disc(g, s.x + s.r * 0.6, s.y + 5, s.r * 0.5, s.c); g.globalAlpha = 1; }
      else {} if (shine > 0) { g.strokeStyle = '#fff'; g.lineWidth = 8; g.beginPath(); g.arc(px, 214, 96, 3.6, 4.6); g.stroke(); }
      for (const b of bub) { b.y -= dt * 40; b.l -= dt; g.globalAlpha = Math.max(0, b.l); disc(g, b.x, b.y, b.r, '#ffffffcc'); g.strokeStyle = '#7fd0f0'; g.lineWidth = 2; g.stroke(); g.globalAlpha = 1; } bub = bub.filter((b) => b.l > 0);
      g.save(); g.translate(mx, my); g.rotate(-0.2); g.fillStyle = '#ffd34e'; g.beginPath(); g.roundRect(-38, -24, 76, 48, 12); g.fill(); g.fillStyle = '#4caf6d'; g.fillRect(-38, 8, 76, 14); g.restore();
      if (shine > 0) { shine -= dt * 1.6; if (shine <= 0) { k++; if (k >= N) { if (!done) { done = true; S.stop(); finish(job, Math.max(0.3, 1.25 - (performance.now() - t0) / 90000)); } return; } next(); } } info.textContent = T(`Plate ${Math.min(N, k + 1)} of ${N}`, `צלחת ${Math.min(N, k + 1)} מתוך ${N}`);
    }, h('span', { class: 'hint' }, T('Move the sponge over the dirt', 'מעבירים את הספוג על הלכלוך')));
    S.cv.addEventListener('pointermove', (e) => { const [x, y] = S.at(e), d = Math.hypot(x - mx, y - my); mx = x; my = y; if (shine > 0 || d < 1) return; let hit = false; for (const s of spots) if (s.l > 0 && Math.hypot(s.x - x, s.y - y) < s.r + 34) { s.l -= Math.min(0.16, d / 220); hit = true; } if (hit && bub.length < 40) bub.push({ x: x + (Math.random() - 0.5) * 70, y: y - 10, r: 5 + Math.random() * 12, l: 1 }); if (spots.every((s) => s.l <= 0)) { shine = 1; play(1240, 0.2, 'sine', 0.14); } });
  },
  // the ring closes on the target: hit in time
  beat(job) {
    const N = 12; let k = 0, r = 1, sum = 0, hit = 0, msg = '', done = false, sq = 0; const speed = () => 0.62 + k * 0.035;
    const press = () => { if (done || hit > 0.25) return; const d = Math.abs(r - 0.32), q = d < 0.06 ? 1 : d < 0.14 ? 0.6 : 0.15; sum += q; hit = 0.45; sq = 1; msg = q === 1 ? T('Perfect!', 'מושלם!') : q > 0.5 ? T('Good', 'טוב') : T('Missed the beat', 'פספסת את הקצב'); play(q === 1 ? 220 : 150, 0.14, 'square', 0.16); if (q === 1) play(880, 0.1, 'sine', 0.1, 0.03); k++; r = 1.05; if (k >= N) { done = true; setTimeout(() => { S.stop(); removeEventListener('keydown', key, true); finish(job, sum / N); }, 550); } };
    const key = (e) => { if (!S.cv.isConnected) return removeEventListener('keydown', key, true); if (e.code === 'Space' || e.code === 'KeyE') { e.preventDefault(); e.stopPropagation(); if (!e.repeat) press(); } };
    const S = screen(job, (g, dt, t, info) => {
      const c = hex(job.c), gr = g.createRadialGradient(360, 220, 30, 360, 220, 420); gr.addColorStop(0, '#fff8ec'); gr.addColorStop(1, c + '88'); g.fillStyle = gr; g.fillRect(0, 0, 720, 420); if (!done && hit <= 0) { r -= dt * speed(); if (r < 0.1) { r = 1.05; msg = T('Too late', 'מאוחר מדי'); k++; if (k >= N) { done = true; setTimeout(() => { S.stop(); finish(job, sum / N); }, 500); } } } hit = Math.max(0, hit - dt); sq = Math.max(0, sq - dt * 4);
      g.fillStyle = '#7a5232'; g.beginPath(); g.ellipse(360, 318, 150, 52, 0, 0, 7); g.fill(); g.fillStyle = '#a8743f'; g.beginPath(); g.ellipse(360, 296, 150, 48, 0, 0, 7); g.fill(); g.fillStyle = job.id === 'forge' ? '#ff8a1f' : job.id === 'grind' ? '#d9622a' : '#ffffff'; g.beginPath(); g.ellipse(360, 286 + sq * 6, 92 + sq * 22, 34 - sq * 12, 0, 0, 7); g.fill();
      const hy = 60 + (hit > 0 ? 170 * Math.min(1, hit * 4) : 18 * Math.sin(t * 3)); g.save(); g.translate(430, hy); g.rotate(-0.25); g.fillStyle = '#c98a5a'; g.fillRect(-9, -30, 18, 150); g.fillStyle = job.id === 'forge' ? '#5b6072' : '#8a5a35'; g.beginPath(); g.roundRect(-70, 40, 100, 58, 14); g.fill(); g.restore();
      g.lineWidth = 12; g.strokeStyle = '#2fbf7a'; g.beginPath(); g.arc(360, 210, 0.32 * 190, 0, 7); g.stroke(); g.lineWidth = 8; g.strokeStyle = Math.abs(r - 0.32) < 0.06 ? '#ff2f7e' : '#5b3df5'; g.beginPath(); g.arc(360, 210, Math.max(4, r * 190), 0, 7); g.stroke(); if (hit > 0) { g.fillStyle = '#3b2d6b'; g.font = '800 38px Rubik, sans-serif'; g.textAlign = 'center'; g.fillText(msg, 360, 396); } info.textContent = `${Math.min(k + (done ? 0 : 1), N)}/${N}`;
    }, h('button', { class: 'btn primary', 'data-hit': 1, onclick: () => press() }, T('Hit!', 'להכות!'))); S.cv.addEventListener('pointerdown', press); addEventListener('keydown', key, true); S.cv.oddRing = () => r;
  },
  // wait for the bite, then keep the marker in the green
  fish(job) {
    const N = 4; let k = 0, sum = 0, mode = 'wait', w = 1.4 + Math.random() * 2, a = 0, pulls = 0, msg = T('Wait for the float to sink…', 'מחכים שהמצוף ישקע…'), done = false, jump = 0; const fishC = ['#ff8a5c', '#6ec6ff', '#ffd34e', '#b69cff'];
    const caught = (q) => { sum += q; k++; jump = 1; mode = 'show'; w = 1.1; play(990, 0.2, 'triangle', 0.14); if (k >= N) { done = true; setTimeout(() => { S.stop(); removeEventListener('keydown', key, true); finish(job, sum / N); }, 1000); } }, lost = () => { mode = 'wait'; w = 1.2 + Math.random() * 2; sum -= 0.12; play(180, 0.2, 'sawtooth', 0.08); };
    const pos = () => 0.5 + Math.sin(a) * 0.5, press = () => { if (done || mode === 'show') return; if (mode === 'wait') { msg = T('Too early! Wait for the float to sink', 'מוקדם מדי! מחכים שהמצוף ישקע'); return lost(); } if (mode === 'bite') { mode = 'reel'; a = 0; pulls = 0; msg = T('Pull while the marker is in the green!', 'מושכים כשהסמן בירוק!'); return play(520, 0.1, 'square', 0.1); } if (Math.abs(pos() - 0.5) < 0.17) { pulls++; play(500 + pulls * 160, 0.1, 'square', 0.1); if (pulls >= 3) { msg = T('Got it!', 'תפסנו!'); caught(1); } } else { pulls = Math.max(0, pulls - 1); play(170, 0.12, 'square', 0.08); } };
    const key = (e) => { if (!S.cv.isConnected) return removeEventListener('keydown', key, true); if (e.code === 'Space' || e.code === 'KeyE') { e.preventDefault(); e.stopPropagation(); if (!e.repeat) press(); } };
    const S = screen(job, (g, dt, t, info) => {
      if (mode !== 'reel') w -= dt; if (mode === 'wait' && w <= 0) { mode = 'bite'; w = 1.3; msg = T('Now! Pull!', 'עכשיו! למשוך!'); play(700, 0.12, 'square', 0.12); } else if (mode === 'bite' && w <= 0) { msg = T('It got away…', 'הוא ברח…'); lost(); } else if (mode === 'show' && w <= 0 && !done) { mode = 'wait'; w = 1.2 + Math.random() * 2; msg = T('Wait for the float to sink…', 'מחכים שהמצוף ישקע…'); } if (mode === 'reel') a += dt * (2.6 + k * 0.4); jump = Math.max(0, jump - dt);
      const s = g.createLinearGradient(0, 0, 0, 420); s.addColorStop(0, '#ffd9b0'); s.addColorStop(0.42, '#bfe9ff'); s.addColorStop(0.43, '#3fb2dc'); s.addColorStop(1, '#13608f'); g.fillStyle = s; g.fillRect(0, 0, 720, 420); disc(g, 590, 80, 38, '#fff2b8'); g.strokeStyle = '#ffffff77'; g.lineWidth = 4; for (let i = 0; i < 5; i++) { g.beginPath(); for (let x = 0; x <= 720; x += 18) g.lineTo(x, 200 + i * 44 + Math.sin(x / 50 + t * 1.6 + i * 2) * 5); g.stroke(); }
      for (let i = 0; i < 5; i++) { const x = ((t * (26 + i * 9) + i * 170) % 820) - 50, y = 270 + i * 27; g.globalAlpha = 0.4; g.fillStyle = '#0b3f63'; g.beginPath(); g.ellipse(x, y, 26, 10, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(x - 22, y); g.lineTo(x - 40, y - 10); g.lineTo(x - 40, y + 10); g.fill(); g.globalAlpha = 1; }
      const fy = 196 + Math.sin(t * 2) * 4 + (mode === 'bite' ? 26 + Math.sin(t * 30) * 5 : mode === 'reel' ? 16 : 0); g.strokeStyle = '#7a5232'; g.lineWidth = 9; g.beginPath(); g.moveTo(60, 420); g.quadraticCurveTo(150, 210, 250, mode === 'reel' ? 90 : 62); g.stroke(); g.strokeStyle = '#ffffffcc'; g.lineWidth = 2; g.beginPath(); g.moveTo(250, mode === 'reel' ? 90 : 62); g.quadraticCurveTo(330, 90, 380, fy - 14); g.stroke(); disc(g, 380, fy, 14, '#ffffff'); g.fillStyle = '#ff4d5e'; g.beginPath(); g.arc(380, fy, 14, PI, 0); g.fill();
      if (jump > 0) { const y = 200 - Math.sin((1 - jump) * PI) * 130, c = fishC[(k - 1) % 4]; g.save(); g.translate(400, y); g.rotate(-0.6 + (1 - jump) * 1.6); g.fillStyle = c; g.beginPath(); g.ellipse(0, 0, 54, 25, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(-46, 0); g.lineTo(-84, -24); g.lineTo(-84, 24); g.fill(); disc(g, 30, -6, 7, '#fff'); disc(g, 32, -6, 4, '#222'); g.restore(); }
      if (mode === 'reel') { g.fillStyle = '#ffffffee'; g.beginPath(); g.roundRect(150, 356, 420, 34, 17); g.fill(); g.fillStyle = '#2fbf7a'; g.fillRect(150 + 420 * 0.33, 356, 420 * 0.34, 34); g.fillStyle = '#ff2f7e'; g.fillRect(150 + 420 * pos() - 5, 348, 10, 50); for (let i = 0; i < 3; i++) disc(g, 320 + i * 40, 334, 10, i < pulls ? '#ffd34e' : '#ffffff88'); }
      g.fillStyle = '#ffffff'; g.font = '700 26px Rubik, sans-serif'; g.textAlign = 'center'; g.strokeStyle = '#13608f'; g.lineWidth = 5; g.strokeText(msg, 360, 40); g.fillText(msg, 360, 40); info.textContent = T(`Fish ${k} of ${N}`, `דגים ${k} מתוך ${N}`); S.cv.dataset.mode = mode; S.cv.dataset.green = mode === 'reel' && Math.abs(pos() - 0.5) < 0.15 ? 1 : 0;
    }, h('button', { class: 'btn primary', 'data-hit': 1, onclick: () => press() }, T('Pull!', 'למשוך!'))); S.cv.addEventListener('pointerdown', press); addEventListener('keydown', key, true);
  },
};

// ---------- places ----------
const LOAD = { boat: () => { const g = PROPS.crate({ c: 0xffc07a }); for (let i = 0; i < 4; i++) P(g, F.SP(0.2, 10), 0xffa63d, (i % 2) * 0.36 - 0.18, 0.98, (i >> 1) * 0.36 - 0.18); return g; }, pallet: () => PROPS.crate({ c: 0xd9a066 }), sacks: () => { const g = new THREE.Group(); P(g, F.SP(0.46, 14), 0xf0e2c0, 0, 0.36, 0).scale.set(1, 0.8, 0.8); P(g, F.CY(0.12, 0.2, 0.2, 10), 0xd9c08a, 0, 0.78, 0); return g; }, stones: () => { const g = new THREE.Group(); P(g, new THREE.IcosahedronGeometry(0.44, 0), 0x4a2c36, 0, 0.4, 0); P(g, new THREE.IcosahedronGeometry(0.3, 0), toon(0xff6a1f, { emissive: 0xff6a1f, emissiveIntensity: 0.7 }), 0.12, 0.52, 0.1); return g; } };
function station(K, job, x, z, ry) {
  const g = new THREE.Group(), c = job.c;
  if (job.kind === 'dish') { P(g, F.RB(3, 0.95, 1.1, 0.08), 0xffffff, 0, 0.48, 0); P(g, F.RB(1.3, 0.1, 0.8, 0.04), 0x6cc7ee, -0.6, 0.94, 0); P(g, F.CY(0.05, 0.05, 0.6, 8), 0xb9c2d6, -0.6, 1.25, -0.42); P(g, F.RB(0.08, 0.08, 0.4, 0.02), 0xb9c2d6, -0.6, 1.54, -0.24); for (let i = 0; i < 9; i++) P(g, F.CY(0.26, 0.2, 0.05, 20), i % 3 ? 0xffffff : c, 0.85 + Math.sin(i * 3) * 0.03, 1 + i * 0.06, 0); for (let i = 0; i < 6; i++) P(g, F.SP(0.12, 10), toon(0xffffff, { transparent: true, opacity: 0.8 }), -1 + i * 0.16, 1.02 + (i % 2) * 0.06, 0.1); }
  if (job.kind === 'beat') { P(g, F.CY(0.75, 0.6, 0.8, 22), job.id === 'forge' ? 0x5b6072 : 0xa8743f, 0, 0.4, 0); P(g, F.CY(0.6, 0.6, 0.08, 22), job.id === 'mochi' ? 0xffffff : toon(c, { emissive: c, emissiveIntensity: job.id === 'forge' ? 0.9 : 0.1 }), 0, 0.82, 0); P(g, F.CY(0.05, 0.05, 1.5, 8), 0xc98a5a, 0.9, 0.7, 0.2, 0, 0, 0.3); P(g, F.RB(0.5, 0.3, 0.3, 0.05), 0x8a5a35, 0.68, 1.4, 0.2, 0, 0, 0.3); if (job.id === 'forge') { P(g, F.RB(1.4, 1.6, 1.2, 0.1), 0x4a2c36, -1.9, 0.8, -0.4); P(g, F.RB(0.8, 0.6, 0.1, 0.05), basic(0xffa21f), -1.9, 0.8, 0.22); P(g, F.CY(0.2, 0.3, 1.4, 12), 0x4a2c36, -1.9, 2.2, -0.4); } }
  if (job.kind === 'fish') { P(g, F.RB(1, 0.5, 0.7, 0.05), 0x6ec6ff, 1.1, 0.25, -0.4); P(g, F.CY(0.26, 0.2, 0.45, 14), 0x8a5a35, -1.0, 0.22, -0.4); P(g, F.CY(0.03, 0.05, 2.8, 8), 0xc98a5a, 0.7, 1.4, 0.4, 0, 0.7); }
  if (job.kind === 'sweep') { P(g, F.CY(0.4, 0.32, 1, 16), c, 0, 0.5, 0); P(g, F.CY(0.44, 0.44, 0.1, 16), 0x3a3240, 0, 1.03, 0); P(g, F.CY(0.03, 0.03, 1.6, 8), 0xc98a5a, 0.6, 0.85, 0, 0, 0, 0.2); P(g, F.RB(0.5, 0.3, 0.14, 0.04), 0xffd34e, 0.76, 0.16, 0, 0, 0, 0.2); }
  if (g.children.length) K.put(g, x, z, ry, { c: job.kind === 'dish' ? [3, 1.1] : 0.8 });
}
export function oddJobs(K, near, { openSpot, openShore }) {
  const jobs = ODD[K.def.id] || [], A = K.api, all = []; let run = null, chip = null;
  const stop = (quiet) => { if (!run) return; run.end?.(); run = null; chip?.remove(); chip = null; if (!quiet) toast(T('You stopped in the middle. No hard feelings!', 'עצרת באמצע. לא נורא!'), 'info'); };
  const show = (text) => { if (!chip) { chip = h('div', { class: 'odd-chip' }, h('span', {}), h('button', { onclick: () => stop() }, T('Stop', 'להפסיק'))); ui().append(chip); } chip.firstChild.textContent = text; };
  const offer = (job, s) => {
    if (run) return run.job === job ? toast(T('Keep going, you are doing great!', 'ממשיכים, הולך מצוין!'), 'good') : toast(T('Finish the other job first', 'קודם מסיימים את העבודה השנייה'), 'info'); const left = roundsLeft(job.id);
    openPanel({ title: L(job.name), icon: 'coin', body: h('div', { class: 'dialog', 'data-offerjob': job.id }, h('p', {}, `${L(job.boss)}: "${left ? L(job.text) : T('No more work today. Come tomorrow!', 'אין יותר עבודה היום. תבואו מחר!')}"`), left ? h('p', { class: 'hint' }, T(`About ${job.pay} ₪ in cash, and a tip for good work. ${left} round(s) left today.`, `בערך ${job.pay} ₪ במזומן, וטיפ על עבודה טובה. נשארו היום ${left} סבבים.`)) : null,
      h('div', { class: 'row' }, left ? h('button', { class: 'btn primary', 'data-startjob': job.id, onclick: () => { if (st().needs.energy < 12) return toast(T('Too tired to work. Rest a little first', 'עייפים מדי לעבודה. קודם נחים קצת'), 'bad'); closePanel(); A.setRiding?.(false); WORK[job.kind] ? WORK[job.kind](job) : FIELD[job.kind](job, s); } }, T('To work!', 'לעבודה!')) : null, h('button', { class: 'btn', onclick: closePanel }, T('Maybe later', 'אולי אחר כך')))) });
  };
  const FIELD = {
    // from the pile to the cart, one at a time
    carry(job, s) { const N = 6, m = K.add(LOAD[job.from]()); m.scale.setScalar(0.72); m.visible = false; let n = 0, have = false; const t0 = K.time(); s.pile.forEach((q) => { q.visible = true; }); s.cart.forEach((q) => { q.visible = false; }); const say = () => show(have ? T(`Take it to the cart · ${n}/${N}`, `לקחת לעגלה · ${n}/${N}`) : T(`Take the next one from the pile · ${n}/${N}`, `לקחת את הבא מהערמה · ${n}/${N}`)); say();
      run = { job, end: () => { m.removeFromParent(); s.pile.forEach((q) => { q.visible = true; }); }, tick: (x, z, p) => { if (have) { m.position.set(p.x - RX, p.y + 1.74, p.z); m.rotation.y = p.rot || 0; } if (!have && Math.hypot(x - s.a[0], z - s.a[1]) < 2.3) { have = m.visible = true; s.pile[N - 1 - n].visible = false; play(300, 0.1, 'triangle', 0.14); say(); } else if (have && Math.hypot(x - s.b[0], z - s.b[1]) < 2.4) { have = m.visible = false; s.cart[n].visible = true; n++; play(420 + n * 50, 0.14, 'triangle', 0.14); if (n >= N) { stop(true); return finish(job, Math.max(0.4, 1.4 - (K.time() - t0) / 90)); } say(); } } }; },
    // ten heaps around the place
    sweep(job, s) { const list = s.heaps; let n = 0; const t0 = K.time(), broom = new THREE.Group(); P(broom, F.CY(0.03, 0.03, 1.5, 8), 0xc98a5a, 0, 0.85, 0); P(broom, F.RB(0.46, 0.26, 0.14, 0.04), 0xffd34e, 0, 0.13, 0); K.add(broom); list.forEach((q) => { q.g.visible = true; q.on = true; q.g.scale.setScalar(1); }); const say = () => show(T(`Walk over the heaps · ${n}/${list.length}`, `עוברים על הערמות · ${n}/${list.length}`)); say();
      run = { job, end: () => { broom.removeFromParent(); list.forEach((q) => { q.g.visible = false; }); }, tick: (x, z, p, dt, t) => { const r = p.rot || 0; broom.position.set(p.x - RX + Math.sin(r) * 0.5 + Math.cos(r) * 0.35, p.y, p.z + Math.cos(r) * 0.5 - Math.sin(r) * 0.35); broom.rotation.set(0.35, r, Math.sin(t * 9) * 0.25); for (const q of list) { if (q.on && Math.hypot(q.x - x, q.z - z) < 1.3) { q.on = false; n++; play(520 + n * 40, 0.1, 'sine', 0.12); say(); if (n >= list.length) { stop(true); return finish(job, Math.max(0.4, 1.35 - (K.time() - t0) / 80)); } } if (!q.on && q.g.visible) { const k = q.g.scale.x - dt * 4; if (k <= 0.05) q.g.visible = false; else q.g.scale.setScalar(k); } } } }; },
  };
  for (const job of jobs) {
    const spot = job.kind === 'fish' ? openShore(K, near) : openSpot(K, job.kind === 'carry' ? 15 : job.kind === 'sweep' ? 13 : 7, job.kind === 'sweep' ? 13 : 7, near, { flat: 0.8, gap: 0.6 }); if (!spot) { console.warn('[oddjobs] no room for', job.id); continue; }
    const [x, z] = spot, y = K.h(x, z), s = { job, x, z }, ry = spot[2] ?? 0; let bx = x, bz = z, br = ry;
    if (job.kind === 'carry') {
      s.a = [x - 5.2, z]; s.b = [x + 5.2, z]; bz = z - 1.8; const at = (g, px, py, pz, k = 0.8) => { g.scale.setScalar(k); g.position.set(px, y + py, pz); K.add(g); return g; };
      if (job.from === 'boat') { const b = PROPS.boat({ c: 0xff5c7a, sail: 0xffffff }); K.put(b, x - 6.6, z, 0, { c: [1.6, 4] }); } else { const g = new THREE.Group(); P(g, F.RB(2, 0.14, 2.6, 0.03), 0xa8743f, 0, 0.1, 0); K.put(g, x - 6.6, z, 0, { c: [1.8, 2.4] }); }
      const low = job.from === 'boat' ? 0.95 : 0.17; s.pile = Array.from({ length: 6 }, (_, i) => at(LOAD[job.from](), x - 6.6 + (i < 4 ? (i % 2) * 0.8 - 0.4 : 0), low + (i < 4 ? 0 : 0.7), z + (i < 4 ? (i >> 1) * 0.9 - 0.45 : (i - 4) * 0.8 - 0.4)));
      const g = new THREE.Group(); P(g, F.RB(2.2, 0.16, 3, 0.04), 0xb07840, 0, 0.72, 0); for (const q of [-1, 1]) { P(g, F.RB(0.12, 0.6, 3, 0.04), job.c, q * 1.06, 1.05, 0); P(g, F.CY(0.55, 0.55, 0.14, 22), 0x5b3a2a, q * 1.2, 0.55, 0.3, 0, 0, PI / 2); P(g, F.CY(0.14, 0.14, 0.2, 12), 0xffd34e, q * 1.24, 0.55, 0.3, 0, 0, PI / 2); } K.put(g, x + 6.7, z, 0, { c: [2.4, 3] });
      s.cart = Array.from({ length: 6 }, (_, i) => { const q = at(LOAD[job.from](), x + 6.7 + (i % 2) * 0.9 - 0.45, 0.8, z - 0.9 + (i >> 1) * 0.9, 0.7); q.visible = false; return q; });
      for (const [q, c] of [[s.a, 0xffb020], [s.b, 0x2fbf7a]]) { const m = K.add(P(new THREE.Group(), new THREE.RingGeometry(1.1, 1.35, 30).rotateX(-PI / 2), basic(c, { transparent: true, opacity: 0.7 }), q[0], K.h(...q) + 0.08, q[1])); m.castShadow = false; }
    } else {
      if (job.kind === 'sweep') { s.heaps = Array.from({ length: 10 }, (_, i) => { const a = i * 2.4, r = 2.4 + (i % 4) * 1.05, g = new THREE.Group(), hx = x + Math.cos(a) * r, hz = z + Math.sin(a) * r; for (let k = 0; k < 7; k++) P(g, F.RB(0.22, 0.05, 0.2, 0.02), job.litter[k % job.litter.length], Math.cos(k * 2.2) * 0.24, 0.05 + k * 0.025, Math.sin(k * 2.2) * 0.24, k, 0.2); g.position.set(hx, K.h(hx, hz) + 0.05, hz); g.visible = false; K.add(g); return { g, x: hx, z: hz, on: false }; }); }
      const f = job.kind === 'fish' ? -0.2 : 0; station(K, job, x + Math.sin(ry) * f, z + Math.cos(ry) * f, ry); const o = job.kind === 'fish' ? 1.7 : job.kind === 'dish' ? 2.3 : 1.7; bx = x + Math.cos(ry) * o; bz = z - Math.sin(ry) * o; br = job.kind === 'fish' ? ry + PI : 0;
    }
    const n = K.npc({ x: bx, z: bz, ry: br, name: job.boss, label: tx(`Little job: ${job.name.en}`, `עבודה קטנה: ${job.name.he}`), act: () => offer(job, s) }); void n; K.badge(job.name, 'coin', '#' + job.c.toString(16).padStart(6, '0'), bx, y + 4.2, bz, 4); all.push(s);
  }
  K.tick((dt, t, p) => { if (!run || !p) return; const x = p.x - RX, z = p.z; if (Math.hypot(x - run.home[0], z - run.home[1]) > 40) return stop(); run.tick(x, z, A.player.pos.rot === undefined ? Object.assign({}, { x: p.x, y: p.y, z: p.z, rot: A.player.rot }) : p, dt, t); });
  for (const k in FIELD) { const f = FIELD[k]; FIELD[k] = (job, s) => { f(job, s); run.home = [s.x, s.z]; }; }
  const old = K.onDispose; K.onDispose = () => { old?.(); stop(true); }; void icon;
  if (all.length) K.spots.push({ name: tx('Little jobs', 'עבודות קטנות'), icon: 'coin', x: all[0].x, z: all[0].z + 3.4, rot: PI });
  return { list: all, get run() { return run; } };
}
