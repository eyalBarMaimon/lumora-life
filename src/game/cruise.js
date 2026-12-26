// Cruises on the Lumora Star: the ports, buying a ticket and a cabin, how far the ship has sailed, the captain's wheel
// and the little harbour that every port island gets.
import * as THREE from 'three';
import * as F from '../world/furniture.js';
import { st, markDirty, pay, addXP, changeNeeds, earn } from '../core/state.js';
import { L } from '../core/i18n.js';
import { h, toast, openPanel, closePanel, icon } from '../ui/dom.js';
import { PROPS } from '../world/props.js';
import { shipModel } from '../world/shipmodel.js';
import { pier } from '../world/rides.js';
const T = (en, he) => L({ en, he }), tx = (en, he) => ({ en, he });
export const PORTS = {
  city: { id: 'city', name: tx('Lumora city', 'העיר לומורה'), icon: 'home', price: 0, colors: ['#7c5cff', '#ff8fd8'], about: tx('Back home to the harbour of Lumora.', 'חזרה הביתה, אל הנמל של לומורה.') },
  paradise: { id: 'paradise', name: tx('Garden Island', 'אי גן העדן'), icon: 'island', price: 50, colors: ['#0fb5ba', '#ffd166'], about: tx('Turquoise beaches, a water park and hotels.', 'חופים בטורקיז, פארק מים ומלונות.') },
  crystal: { id: 'crystal', name: tx('Crystal Coast', 'חוף הקריסטל'), icon: 'gem', price: 45, colors: ['#12b5c9', '#ff9ee0'], about: tx('Glowing crystals, pearls and dolphins. Only ships reach it!', 'קריסטלים זוהרים, פנינים ודולפינים. מגיעים רק באונייה!') },
  pirate: { id: 'pirate', name: tx('Pirate Island', 'אי הפיראטים'), icon: 'flag', price: 40, colors: ['#e5432f', '#ffb020'], about: tx('A wooden fort, cannons, a treasure map and a zip line. Only ships reach it!', 'מבצר עץ, תותחים, מפת אוצר ואומגה. מגיעים רק באונייה!') },
  whale: { id: 'whale', name: tx('Whale Island', 'אי הלווייתן'), icon: 'fish', price: 40, colors: ['#2f7fd8', '#8be0ff'], about: tx('A lighthouse, a friendly whale, a coral lagoon and beach huts. Only ships reach it!', 'מגדלור, לווייתן ידידותי, לגונת אלמוגים וצריפי חוף. מגיעים רק באונייה!') },
};
export const CABINS = [{ price: 20, icon: 'bed', name: tx('Porthole cabin', 'תא עם צוהר'), perk: tx('A cosy bed and a round window to the sea', 'מיטה נעימה וחלון עגול לים') }, { price: 55, icon: 'sun', name: tx('Balcony cabin', 'תא עם מרפסת'), perk: tx('A big bed and your own balcony over the waves', 'מיטה גדולה ומרפסת פרטית מעל הגלים') }, { price: 120, icon: 'crown', name: tx('Star Suite', 'סוויטת הכוכב'), perk: tx('Lounge, hot tub, piano and a giant balcony', 'סלון, ג׳קוזי, פסנתר ומרפסת ענקית') }];
export const SAIL = 240;                                  // minutes at sea (four real minutes; sleeping makes them pass at once)
export const cruise = () => st().cruise || null;
export const progress = () => { const c = cruise(); return !c || c.start == null ? 1 : Math.min(1, (st().time.minutes - c.start) / SAIL); };
export const here = () => { const c = cruise(); return !c ? 'city' : progress() >= 1 ? c.to : null; };   // the port the ship stands at, or null at sea
const start = (to, cabin, from) => { st().cruise = { to, from, cabin, start: st().time.minutes }; markDirty(); };

// travel = regions.travel; from = the port where you stand
export function openCruise(from, travel, { aboard = false } = {}) {
  const c = cruise(), list = Object.values(PORTS).filter((p) => p.id !== from); let pick = list[from === 'city' ? 2 : 0].id, cab = c?.cabin ?? 1; const body = h('div', { class: 'fly' });
  const render = () => { body.innerHTML = ''; const d = PORTS[pick], price = d.price + (aboard || c ? 0 : CABINS[cab].price);
    body.append(h('div', { class: 'fly-dests' }, list.map((p) => h('button', { class: `fly-dest ${p.id === pick ? 'on' : ''}`, 'data-port': p.id, style: { '--c1': p.colors[0], '--c2': p.colors[1] }, onclick: () => { pick = p.id; render(); } }, h('span', { class: 'fd-ic' }, icon(p.icon)), h('b', {}, L(p.name)), h('em', {}, p.price ? `${p.price} ₪` : T('Free', 'חינם'))))), h('p', { class: 'fly-about' }, L(d.about)));
    if (!aboard && !c) body.append(h('div', { class: 'fly-cls cr-cls' }, CABINS.map((q, i) => h('button', { class: `fly-c ${i === cab ? 'on' : ''}`, 'data-cabin': i, onclick: () => { cab = i; render(); } }, h('b', {}, L(q.name)), h('small', {}, L(q.perk)), h('em', {}, `${q.price} ₪`)))));
    body.append(h('button', { class: 'btn primary fly-buy', onclick: () => { if (price && !pay(price, T('Cruise ticket', 'כרטיס לקרוז'))) return toast(T('Not enough money for this cruise', 'אין מספיק כסף לקרוז הזה'), 'bad'); start(pick, cab, from); closePanel(); toast(T(`All aboard! Next stop: ${d.name.en}`, `כולם לעלות! התחנה הבאה: ${d.name.he}`), 'good', 4000); travel('ship', { gate: 'board' }); } }, `${aboard || c ? T('Set sail', 'מפליגים') : T('Buy ticket and go aboard', 'קונים כרטיס ועולים לאונייה')}${price ? ` · ${price} ₪` : ''}`)); };
  render(); const p = progress(), back = c && !aboard && (here() === from || p < 1);
  if (back) body.prepend(h('button', { class: 'btn', onclick: () => { closePanel(); travel('ship', { gate: 'board' }); } }, icon('bed'), T('Go back on board, my cabin is waiting', 'חזרה לאונייה, התא שלי מחכה')));
  openPanel({ title: aboard ? T('Where to next?', 'לאן מפליגים עכשיו?') : T('Lumora Star cruises', 'הפלגות לומורה סטאר'), icon: 'pier', wide: true, cls: 'fly-panel', body });
}
// the voyage map: where the ship is right now
export function openRoute() {
  const c = cruise() || { from: 'city', to: 'city' }, p = progress(), left = Math.max(0, Math.ceil(SAIL * (1 - p))), a = PORTS[c.from] || PORTS.city, b = PORTS[c.to];
  openPanel({ title: T('Our voyage', 'המסלול שלנו'), icon: 'map', cls: 'fly-panel', body: h('div', {}, h('div', { class: 'cr-map', style: { '--p': p } }, h('span', { class: 'cr-a' }, icon(a.icon), h('b', {}, L(a.name))), h('span', { class: 'cr-line' }, h('i', {}), h('em', {}, icon('pier'))), h('span', { class: 'cr-b' }, icon(b.icon), h('b', {}, L(b.name)))),
    h('p', { class: 'fly-about' }, p >= 1 ? T(`We are at ${b.name.en}! The little boat to the shore waits on the right side of the main deck.`, `הגענו אל ${b.name.he}! הסירה לחוף מחכה בצד ימין של הסיפון הראשי.`) : T(`We arrive at ${b.name.en} in ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')} hours. Sleep in your cabin and you will wake up there.`, `מגיעים אל ${b.name.he} בעוד ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')} שעות. אפשר לישון בתא ולהתעורר כבר שם.`)), h('button', { class: 'btn primary', onclick: closePanel }, T('Great!', 'מעולה!'))) });
}
// steer the ship between the buoys (keys, mouse or finger)
export function steer(done) {
  const W = 560, H = 400, cv = h('canvas', { width: W, height: H, class: 'cr-steer' }), g = cv.getContext('2d'); let x = W / 2, vx = 0, want = 0, tm = 0, got = 0, on = true, last = performance.now(); const N = 9, gates = Array.from({ length: N }, (_, i) => ({ y: -140 - i * 190, x: 130 + ((i * 197 + 60) % 300), w: 118, hit: 0 })), keys = new Set();
  const kd = (e) => { if (/Arrow(Left|Right)|Key[AD]/.test(e.code)) { keys.add(e.code); e.preventDefault(); e.stopPropagation(); } }, ku = (e) => keys.delete(e.code), mv = (e) => { const r = cv.getBoundingClientRect(); want = ((e.clientX - r.left) / r.width) * W; }; addEventListener('keydown', kd, true); addEventListener('keyup', ku, true); cv.addEventListener('pointermove', mv); cv.addEventListener('pointerdown', mv);
  const end = () => { on = false; removeEventListener('keydown', kd, true); removeEventListener('keyup', ku, true); };
  const frame = (now) => { if (!on) return; if (!cv.isConnected && tm > 0.5) return end(); const dt = Math.min(0.05, (now - last) / 1000); last = now; tm += dt; const k = (keys.has('ArrowRight') || keys.has('KeyD') ? 1 : 0) - (keys.has('ArrowLeft') || keys.has('KeyA') ? 1 : 0); if (k) want = 0; vx += ((k ? k * 230 : want ? Math.max(-230, Math.min(230, (want - x) * 4)) : 0) - vx) * Math.min(1, dt * 3.4); x = Math.max(30, Math.min(W - 30, x + vx * dt));
    const s = g.createLinearGradient(0, 0, 0, H); s.addColorStop(0, '#2fb8e8'); s.addColorStop(1, '#1579c9'); g.fillStyle = s; g.fillRect(0, 0, W, H); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 4; g.lineCap = 'round'; for (let i = 0; i < 26; i++) { const wx = (i * 83) % W, wy = ((i * 61 + tm * 130) % (H + 40)) - 20; g.beginPath(); g.moveTo(wx, wy); g.quadraticCurveTo(wx + 9, wy - 6, wx + 18, wy); g.quadraticCurveTo(wx + 27, wy + 6, wx + 36, wy); g.stroke(); }
    for (const q of gates) { q.y += 130 * dt; if (!q.hit && q.y > H - 84) { q.hit = Math.abs(x - q.x) < q.w / 2 ? 1 : -1; if (q.hit > 0) got++; } if (q.y < -30 || q.y > H + 30) continue; g.setLineDash([8, 10]); g.strokeStyle = q.hit > 0 ? '#8bffb0' : q.hit < 0 ? 'rgba(255,255,255,.2)' : '#fff'; g.beginPath(); g.moveTo(q.x - q.w / 2, q.y); g.lineTo(q.x + q.w / 2, q.y); g.stroke(); g.setLineDash([]); for (const [o, c] of [[-1, '#ff4d6d'], [1, '#ffd34e']]) { const bx = q.x + (o * q.w) / 2, by = q.y + Math.sin(tm * 3 + q.x) * 3; g.fillStyle = 'rgba(0,30,80,.25)'; g.beginPath(); g.ellipse(bx, by + 12, 17, 6, 0, 0, 7); g.fill(); g.fillStyle = c; g.beginPath(); g.arc(bx, by, 14, 0, 7); g.fill(); g.fillStyle = '#fff'; g.fillRect(bx - 14, by - 3, 28, 6); } }
    g.save(); g.translate(x, H - 74); g.rotate(vx / 900); g.fillStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.moveTo(-16, 34); g.lineTo(-38, 90); g.lineTo(38, 90); g.lineTo(16, 34); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, -46); g.bezierCurveTo(24, -20, 22, 20, 17, 42); g.lineTo(-17, 42); g.bezierCurveTo(-22, 20, -24, -20, 0, -46); g.fill(); g.strokeStyle = '#7c5cff'; g.lineWidth = 4; g.stroke(); g.fillStyle = '#ffe2b8'; g.fillRect(-11, -12, 22, 46); g.fillStyle = '#38d6ee'; g.fillRect(-6, 10, 12, 15); g.fillStyle = '#ff70c8'; g.beginPath(); g.arc(0, -4, 7, 0, 7); g.fill(); g.restore();
    g.fillStyle = 'rgba(40,20,90,.75)'; g.beginPath(); g.roundRect(14, 12, 128, 40, 20); g.fill(); g.fillStyle = '#fff'; g.font = 'bold 22px Rubik, Arial'; g.textAlign = 'center'; g.fillText(`${got} / ${N}`, 78, 40);
    if (gates[N - 1].y > H + 20) { end(); closePanel(); done(got, N); return; } requestAnimationFrame(frame); };
  openPanel({ title: T('Steer the ship between the buoys', 'לנווט את האונייה בין המצופים'), icon: 'compass', wide: true, body: h('div', {}, cv, h('p', { class: 'fly-about' }, T('Arrow keys, A / D, or move your finger', 'חיצים, A / D, או הזזת האצבע'))) }); requestAnimationFrame(frame);
}
export const steered = (got, n) => { const c = cruise(); if (c && progress() < 1) c.start -= got * 6; changeNeeds({ fun: 6 + got * 2 }); addXP(4 + got); const d = Math.floor(st().time.minutes / 1440); if (got >= 6 && st().wheelDay !== d) { st().wheelDay = d; earn(25, T('Captain’s helper', 'עוזר/ת הקפטן')); } markDirty(); toast(got === n ? T('Perfect! A born captain!', 'מושלם! קפטן מלידה!') : T(`${got} of ${n} gates. The ship is sailing faster!`, `${got} מתוך ${n} שערים. האונייה שטה מהר יותר!`), 'good', 3600); };

// every port island: a jetty from the beach, a little boat to the ship, and the ship at anchor
export function harbour(K, { x, z, dir, ship, len = 14 }) {
  const [dx, dz] = dir; let a = 0; while (a < 80 && K.h(x + dx * a, z + dz * a) > 0.9) a += 0.5; const sx = x + dx * (a - 2), sz = z + dz * (a - 2), ex = sx + dx * len, ez = sz + dz * len, top = Math.max(1.0, K.h(sx, sz) + 0.12); pier(K, sx, sz, ex, ez, { w: 3.4, top });
  const m = shipModel(); K.put(m, ship[0], ship[1], ship[2], { live: true, y: 0, s: ship[3] || 0.62 }); K.tick((dt, t) => { m.position.y = Math.sin(t * 0.7) * 0.25; m.rotation.z = Math.sin(t * 0.5) * 0.008; });
  const b = PROPS.boat({ c: 0x7c5cff, sail: null }), bx = ex + dz * 3.2, bz = ez + dx * 3.2; K.add(b); b.position.set(bx, 0.1, bz); b.rotation.y = Math.atan2(ship[0] - bx, ship[1] - bz); K.tick((dt, t) => { if (!K.api.riding()) b.position.y = 0.1 + Math.sin(t * 1.4) * 0.08; });
  const go = () => { const me = K.def.id, c = cruise(); if (c && here() === me) { const p = new THREE.CatmullRomCurve3([new THREE.Vector3(bx, 0.15, bz), new THREE.Vector3(bx + (ship[0] - bx) * 0.8, 0.15, bz + (ship[1] - bz) * 0.8)]); return K.api.ride({ curve: p, mesh: b, dur: 4, ease: true, seatY: 0.45, offset: [0, 0.75, -0.3], dist: 10, end: [ex - dx * 2, ez - dz * 2, 99], done: () => K.api.travel('ship', { gate: 'board' }) }); } openCruise(me, K.api.travel); };
  K.zone(ex - dx * 1.6, ez - dz * 1.6, 2.4, tx('Boat to the Lumora Star (cruise ship)', 'סירה אל לומורה סטאר (ספינת הקרוז)'), go).noTest = true; K.badge(tx('Cruise ship', 'ספינת הקרוז'), 'pier', '#7c5cff', ex, 8, ez, 8); K.sign(tx('Lumora Star', 'לומורה סטאר'), sx + dz * 2.4, K.h(sx, sz) + 2.6, sz + dx * 2.4, Math.atan2(-dx, -dz), 3, { icon: '🚢' }); void F;
  K.gates = { ...(K.gates || {}), ship: [sx - dx * 3, sz - dz * 3, Math.atan2(-dx, -dz)] };
}
