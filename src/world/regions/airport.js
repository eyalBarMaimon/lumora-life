// The airport terminal, in Lumora and in every world abroad (K.params.at): tickets -> passports -> security -> a huge duty free -> gates
// with a boarding queue, and the airfield outside.
import * as THREE from 'three';
import * as F from '../furniture.js';
import { toon, basic, textTexture } from '../mats.js';
import { buildPlane, PLANE_Y } from '../plane.js';
import { flightScreen, deskNpc, boardFlight, UNIFORM } from '../airfield.js';
import { destinations, destOf, ticket, openPass, openCheckin, board } from '../../game/tickets.js';
import { st, markDirty } from '../../core/state.js';
import { h, icon, ui } from '../../ui/dom.js';
import { buildFood } from '../foods3d.js';
import { tx, shade, mix, RX } from '../kit.js';
import { PROPS } from '../props.js';
import { L } from '../../core/i18n.js';
import { passportBook } from '../../ui/passport.js';
import { stoneFloor, stoneMat, travelPoster } from '../terminalart.js';
import { dutyWing, WING } from './dutyplus.js';
import { queueMaze } from '../queue3d.js';
const PI = Math.PI, P = F.P;

export function build(K) {
  const at = K.params.at || 'airport', here = destOf(at), home = at === 'airport';
  const X = 78, Z1 = -20, Z2 = 50, H = 11, WX = -14, GX = [-61, -30.5, 0, 30.5, 61], ds = destinations(at), A = K.api, T = A.T, OFF = 99999;
  const apron = (x, z) => z < 54 && z > -78 && x > -108 && x < 128, runway = (x, z) => Math.abs(z + 104) < 9;
  const grass = home ? 0x86d07a : { paradise: 0x8fdc8a, metropolis: 0xa9a5bd, volcania: 0x9a6a70, orienta: 0xa8d58a, sakura: 0xaae694 }[at] || 0x86d07a;
  K.ground({ res: 4, h: () => 0, color: (x, z) => (runway(x, z) ? 0x5d6272 : apron(x, z) ? 0xb9bdca : grass), skirt: grass });
  const line = basic(0xffffff), yel = basic(0xffd34e), flat = (w, d, m, x, z, ry = 0) => K.B.add(new THREE.PlaneGeometry(w, d).rotateX(-PI / 2), m, x, 0.06, z, ry, 1, 1, 1, 0, 0, { shadow: false });
  for (let x = -120; x <= 120; x += 12) flat(6, 0.6, line, x, -104); for (const s of [-1, 1]) flat(250, 0.4, line, 0, -104 + s * 8.2); flat(210, 0.35, yel, 0, -74); GX.forEach((x) => flat(0.35, 50, yel, x, -49));

  // ---------- the hall: tickets (front left), security (behind it), duty free (right), the gates (along the far wall) ----------
  const wall = new THREE.Group(), glass = toon(0xbfe6ff, { transparent: true, opacity: 0.22, depthWrite: false }), steel = 0xf6f3ff, MZ = (Z1 + Z2) / 2, D = Z2 - Z1;
  P(wall, stoneFloor(X * 2, D), stoneMat(0xf3eefb), 0, 0.08, MZ).castShadow = false;
  const strip = (x1, x2, z1, z2, c, y = 0.1) => { const m = P(wall, stoneFloor(x2 - x1, z2 - z1), stoneMat(c), (x1 + x2) / 2, y, (z1 + z2) / 2); m.castShadow = false; };
  strip(-X, WX, 16, Z2, 0xe9e2ff); strip(-X, WX, 0, 16, 0xdff1fb); strip(WX, X, 5.2, 10.8, 0xffffff); strip(WX, X, 5.2, 5.5, 0xffd34e, 0.11); strip(WX, X, 10.5, 10.8, 0xffd34e, 0.11); strip(-X, X, -5.6, -5.2, 0xc9b8ff); strip(WX, X, 11, Z2, 0xfff2f8);
  for (let x = WX + 6; x < X; x += 8) for (let z = 15; z < Z2 - 4; z += 8) if ((Math.round((x + z) / 8)) % 2) strip(x - 4, x + 4, z - 4, z + 4, 0xffe6f2, 0.105);
  for (let x = -72; x <= 72; x += 12) { for (const z of [Z1, Z2]) P(wall, F.RB(0.7, H, 0.7, 0.1), steel, x, H / 2, z); P(wall, F.BX(0.35, 0.7, D), 0xffffff, x, H - 0.35, MZ).castShadow = false; }
  for (const z of [Z1, Z2]) { for (let i = 0; i < 13; i++) { const x = -72 + i * 12 - 6; if (z === Z2 && Math.abs(x + 46) < 7) continue; P(wall, F.BX(11.4, H - 1.4, 0.08), glass, x, H / 2 + 0.6, z).castShadow = false; P(wall, F.BX(11.4, 0.16, 0.2), steel, x, 4.2, z); } P(wall, F.BX(X * 2, 0.9, 0.8), 0x7c5cff, 0, H - 0.4, z); } P(wall, F.BX(X * 2, 0.7, 0.5), 0x7c5cff, 0, 0.35, Z1);
  for (const s of [-1, 1]) { if (s < 0) P(wall, F.BX(0.4, H, D), 0xeae2ff, -X, H / 2, MZ).castShadow = false; else for (const [a, b] of [[Z1, WING.open[0]], [WING.open[1], Z2]]) P(wall, F.BX(0.4, H, b - a), 0xeae2ff, X, H / 2, (a + b) / 2).castShadow = false; for (let i = 0; i < (s > 0 ? 2 : 4); i++) { const pz = -10 + i * 17, all = destinations('airport'), d = all[(i + (s > 0 ? 2 : 0)) % all.length]; P(wall, F.RB(0.3, 5.5, 10.5, 0.1), 0xffffff, s * (X - 0.3), 6, pz); P(wall, F.BX(0.1, 0.12, 9), basic(0xffe9b0), s * (X - 0.9), 9.1, pz); const m = new THREE.Mesh(new THREE.PlaneGeometry(10, 5), travelPoster(d)); m.position.set(s * (X - 0.47), 6, pz); m.rotation.y = -s * PI / 2; wall.add(m); } for (const [a, b] of s < 0 ? [[Z1, Z2]] : [[Z1, WING.open[0]], [WING.open[1], Z2]]) { P(wall, F.BX(0.3, 1.1, b - a), 0x7c5cff, s * (X - 0.3), 0.55, (a + b) / 2); P(wall, F.BX(0.36, 0.12, b - a), 0xffc93c, s * (X - 0.32), 1.14, (a + b) / 2); } }
  P(wall, F.BX(X * 2 + 4, 0.4, D + 6), 0xffffff, 0, H + 0.2, MZ).castShadow = false; for (let x = -66; x <= 66; x += 12) for (const z of [-12, 8, 26, 42]) P(wall, F.BX(7, 0.06, 1.2), basic(0xfff6dc), x, H - 0.05, z).castShadow = false;
  // inner walls: a solid foot, glass above. gaps = [from, to]
  const inner = (x1, x2, z1, z2, c) => { const w = Math.max(0.24, x2 - x1), d = Math.max(0.24, z2 - z1), cx = (x1 + x2) / 2, cz = (z1 + z2) / 2; P(wall, F.BX(w, 1.1, d), c, cx, 0.55, cz); P(wall, F.BX(w === 0.24 ? 0.08 : w, 3.4, d === 0.24 ? 0.08 : d), glass, cx, 2.8, cz).castShadow = false; P(wall, F.BX(w + 0.1, 0.24, d + 0.1), 0xffffff, cx, 4.6, cz); K.box(cx - w / 2 - 0.15, cx + w / 2 + 0.15, cz - d / 2 - 0.15, cz + d / 2 + 0.15, 4.4); };
  const PXS = [-70, -61.5, -53], SZ = [4.6, 11.4]; { let x = -X; for (const p of PXS) { inner(x, p - 1.3, 16, 16, 0x7c5cff); x = p + 1.3; } inner(x, WX, 16, 16, 0x7c5cff); let z = 0; for (const p of SZ) { inner(WX, WX, z, p - 1.2, 0x2b7fff); z = p + 1.2; } inner(WX, WX, z, Z2, 0x2b7fff); inner(-X, WX, 0, 0, 0x2b7fff); }
  K.box(-X, X, Z1 - 0.4, Z1 + 0.4, H); K.box(-X, -50, Z2 - 0.4, Z2 + 0.4, H); K.box(-42, X, Z2 - 0.4, Z2 + 0.4, H); K.box(-50, -42, Z2 + 1.4, Z2 + 2, H); K.box(-X - 1, -X + 0.4, Z1, Z2, H); K.box(X - 0.4, X + 1, Z1, WING.open[0], H); K.box(X - 0.4, X + 1, WING.open[1], Z2, H); dutyWing(K, { H, wall }); K.put(wall, 0, 0, 0, { y: 0 });
  K.blockers.push((x, y, z) => Math.abs(x) < X + 2 && z > Z1 - 3 && z < Z2 + 3 && (y > H - 0.8 || z > Z2 - 0.5 || z < Z1 + 0.5));

  // ---------- the way: where you are in the process ----------
  const f = () => { const q = ticket(); return q && q.from === at ? q : null; }, step = () => (f() ? 1 + (f().step || 0) : 0);   // 0 ticket, 1 passport, 2 security, 3 gate
  const setStep = (n) => { const q = f(); if (q) { q.step = n; markDirty(); } };
  K.onEnter = (o) => { if (o.gate === 'city' || (!o.gate && !o.at)) { if ((f()?.step || 0) > 0) setStep(0); } };
  const goOut = () => (home ? A.travel('city', { place: 'airport' }) : A.travel(at, { gate: 'air' }));
  const outLabel = home ? tx('Go out to the city', 'לצאת לעיר') : tx(`Go out to ${here.name.en}`, `לצאת אל ${here.name.he}`), ring = (x, z, c = 0x7c5cff) => K.add(P(new THREE.Group(), new THREE.RingGeometry(1.6, 1.95, 36).rotateX(-PI / 2), basic(c, { transparent: true, opacity: 0.6 }), x, 0.13, z));
  K.sign(home ? tx('Exit to Lumora city', 'יציאה לעיר לומורה') : outLabel, -46, 5.6, Z2 - 0.6, PI, 8, { icon: 'city', bg: '#7c5cff', fg: '#ffffff' }); ring(-46, Z2 - 2); K.zone(-46, Z2 - 1.6, 2.6, outLabel, goOut);
  K.sign(tx('Exit', 'יציאה'), -X + 0.6, 4.6, -12, PI / 2, 5, { icon: 'city', bg: '#7c5cff', fg: '#ffffff', both: false }); ring(-75.4, -12); K.zone(-75.4, -12, 2.4, outLabel, goOut);
  K.sign(tx('To the ticket hall', 'לאולם הכרטיסים'), -X + 0.6, 4.6, -4.4, PI / 2, 5, { icon: 'ticket', bg: '#ffd34e', both: false }); ring(-75.4, -4.4, 0xffb020); K.zone(-75.4, -4.4, 2.2, tx('Back to the ticket hall', 'חזרה לאולם הכרטיסים'), () => { setStep(0); A.fade(() => { A.player.teleport(RX - 41, 45.4, PI); A.cam.yaw = 0; A.cam.snap(A.player.pos); }, 300); });
  K.gates = { city: [-41, Z2 - 4.6, PI, undefined, 0], air: [-15.25, -9, 0, undefined, PI] }; K.spawn = K.gates.city;
  const big = (n, t, x, y, z, ry, w, ic, c) => K.sign(tx(`${n}  ${t.en}`, `${n}  ${t.he}`), x, y, z, ry, w, { icon: ic, bg: c, fg: '#ffffff' });

  // ---------- 1. tickets ----------
  big(1, tx('Tickets', 'כרטיסים'), -27, 6.4, 34, -PI / 2, 9, 'ticket', '#7c5cff');
  for (const [i, z] of [[0, 29.4], [1, 34.7], [2, 40]]) { deskNpc(K, -18, z, -PI / 2, at); K.sign(tx(`Desk ${i + 1}`, `דלפק ${i + 1}`), -16.4, 3.4, z, -PI / 2, 3.6, { icon: 'ticket', bg: '#ffffff', both: false }); }
  for (const x of [-24, -21.4]) { const g = new THREE.Group(); P(g, F.RB(0.9, 1.5, 0.4, 0.1), 0x7c5cff, 0, 0.75, 0); P(g, F.RB(0.75, 0.9, 0.1, 0.05), 0x2b2350, 0, 1.65, 0.05, 0, -0.25); P(g, F.BX(0.62, 0.7, 0.02), basic(0x8fe3ff), 0, 1.67, 0.115, 0, -0.25); K.put(g, x, 26.7, 0, { c: 0.6 }); K.zone(x, 28.1, 1.2, tx('Ticket machine', 'מכונת כרטיסים'), () => openCheckin(at)); }
  flightScreen(K, -34.5, 7, 20, 0, at, 9.5); flightScreen(K, 40, 7.4, -4.4, 0, at, 8); flightScreen(K, -40, 7.2, -4.4, 0, at, 7);
  for (const x of [-66, -58]) { K.put(F.waitingRow(6, 0x6ec6ff), x, 48.4, PI, { c: [3.6, 0.6] }); for (let k = 0; k < 6; k++) K.seat(x - 1.5 + k * 0.6, 48.4, PI, { seatY: 0.49, r: 0.95 }); }
  for (const [x, z] of [[-74, 47], [-18, 47], [-44.6, 18.4], [-18, 18.4], [-28, 18.4], [-41, 18.4], [-26, 24], [-42.6, 24]]) K.put(PROPS.bush({ c: 0x57b95c, f: 0xff8fb4 }), x, z, 0, { c: 0.8, s: 1.2 });
  K.npc({ x: -36, z: 45.6, ry: -1.4, name: tx('Information', 'מודיעין'), look: UNIFORM(K), act: () => (f() ? openPass(at) : A.say(tx('Information', 'מודיעין'), tx(`Next flight: ${best().d.name.en} at ${best().time}, gate ${best().gate}. Follow the lane and the signs: ticket, passport control, security, and the duty free on the way to the gates.`, `הטיסה הבאה: ${best().d.name.he} בשעה ${best().time}, שער ${best().gate}. הולכים בתוך המסלול לפי השלטים: כרטיס, ביקורת דרכונים, בידוק, ובדרך לשערים עוברים בדיוטי פרי.`))) });
  const best = () => board(at).sort((a, b) => a.left - b.left)[0];

  // glass flaps that open when a step is done
  const flaps = []; const flap = (x, z, ry, need) => { const g = K.add(new THREE.Group()), m = toon(0xff8fb0, { transparent: true, opacity: 0.6 }), L0 = [-1, 1].map((s) => P(g, F.BX(1.1, 1.0, 0.08), m, s * 0.56, 0.8, 0)); g.position.set(x, 0, z); g.rotation.y = ry; const c = ry ? K.box(x - 0.15, x + 0.15, z - 1.2, z + 1.2) : K.box(x - 1.3, x + 1.3, z - 0.15, z + 0.15); flaps.push({ m, L0, c, need, z1: c.minZ, z2: c.maxZ, k: 0 }); };
  K.tick((dt) => { for (const q of flaps) { const on = step() >= q.need; q.k += ((on ? 1 : 0) - q.k) * Math.min(1, dt * 5); q.c.minZ = on ? OFF : q.z1; q.c.maxZ = on ? OFF : q.z2; q.m.color.setHex(on ? 0x6dffb0 : 0xff8fb0); q.L0.forEach((l, i) => { l.position.x = (i ? 1 : -1) * (0.56 + q.k * 0.95); }); } });

  // ---------- 2. passport control ----------
  big(2, tx('Passport control', 'ביקורת דרכונים'), -61.5, 6.4, 16.2, 0, 12, 'user', '#ff5c9d');
  // the people of the airport answer in words, and take you to the station that comes before theirs
  const STOPS = [[-23, 34.7, PI / 2], [-61.5, 19.6, PI], [-26.4, 8, PI / 2]], bring = (i) => { const [x, z, r] = STOPS[i]; A.closePanel(); A.fade(() => { A.player.teleport(RX + x, z, r); A.cam.yaw = r + PI; A.cam.snap(A.player.pos); }, 300); };
  const missing = (who, s) => A.say(who, [tx('Hello! You need a flight ticket first. The clerks at the ticket desks will gladly help you.', 'שלום! קודם צריך כרטיס טיסה. הפקידות בדלפקי הכרטיסים ישמחו לעזור.'), tx('Hello! Before you come to me, your passport has to be stamped at passport control.', 'שלום! לפני שמגיעים אליי צריך לקבל חותמת בביקורת הדרכונים.'), tx('Hello! You still have to go through the security check.', 'שלום! עוד צריך לעבור את הבידוק הביטחוני.')][s],
    h('button', { class: 'btn primary', 'data-bring': s, onclick: () => bring(s) }, icon(['ticket', 'user', 'shield'][s]), [T('Take me to the ticket desks', 'קחו אותי לדלפקי הכרטיסים'), T('Take me to passport control', 'קחו אותי לביקורת הדרכונים'), T('Take me to security', 'קחו אותי לבידוק')][s]));
  const need = (n, who) => { const s = step(); if (s === n) return true; if (s < n) missing(who, s); else A.toast(T('Already done, keep walking', 'כבר עברתם, ממשיכים הלאה'), 'good'); return false; };
  const OFFICER = tx('Passport officer', 'ביקורת הדרכונים'), GUARD = tx('Security guard', 'צוות הבידוק'), hello = (n) => { n.talk = 6; n.c.wave = 1; };
  const passport = () => {
    if (!need(1, OFFICER)) return; const book = passportBook().el, stamp = h('div', { class: 'ap-stamp' }, icon('plane'), h('b', {}, 'LUMORA'), h('small', {}, T('Approved', 'מאושר')));
    const btn = h('button', { class: 'btn primary', 'data-passport': 1, onclick: () => { btn.disabled = true; book.querySelector('.pp-visas').append(stamp); requestAnimationFrame(() => requestAnimationFrame(() => stamp.classList.add('on'))); A.G.ping?.(); setTimeout(() => { setStep(1); A.closePanel(); A.toast(T('Passport stamped! Go on to security', 'הדרכון נחתם! ממשיכים לבידוק'), 'good'); }, 1100); } }, icon('check'), T('Show passport', 'להציג דרכון'));
    A.openPanel({ title: T('Passport control', 'ביקורת דרכונים'), icon: 'user', wide: true, cls: 'fly-panel', body: h('div', { class: 'dialog' }, book, h('p', {}, T('Hello! May I see your passport, please?', 'שלום! אפשר לראות את הדרכון, בבקשה?')), btn) });
  };
  for (const x of PXS) {
    const g = new THREE.Group(); P(g, F.RB(2.2, 1.1, 1.8, 0.1), 0xffffff, 0, 0.55, 0); P(g, F.RB(2.3, 0.08, 1.9, 0.03), 0xff5c9d, 0, 1.12, 0); for (const s of [-1, 1]) P(g, F.CY(0.05, 0.05, 1.6, 8), 0xffffff, s * 1.05, 1.9, 0.85); P(g, F.BX(2.1, 1.3, 0.04), glass, 0, 1.85, 0.85); P(g, F.RB(2.5, 0.2, 2.1, 0.08), 0xff5c9d, 0, 2.8, 0); P(g, F.RB(0.5, 0.36, 0.05, 0.02), 0x2b2b3a, -0.5, 1.35, 0.2);
    K.put(g, x + 2.7, 16.6, 0, { c: [2.3, 2.6] }); const who = K.npc({ x: x + 2.7, z: 16.2, ry: -0.7, name: tx('Passport officer', 'פקידת הדרכונים'), look: { ...UNIFORM(K), top: 'top_shirt_white' }, r: 0.1 });
    flap(x, 16, 0, 2); for (const [zx, zz, r] of [[x, 18.2, 1.8], [x + 2.7, 19, 1.9]]) K.zone(zx, zz, r, tx('Talk to the officer: Passport control', 'לדבר עם ביקורת הדרכונים'), () => { hello(who); passport(); }); K.sign(tx('Passports', 'דרכונים'), x, 3.9, 16.4, 0, 2.4, { icon: 'user', bg: '#ffffff' });
  }

  // ---------- 3. security ----------
  big(3, tx('Security check', 'בידוק ביטחוני'), -24, 6.6, 8, -PI / 2, 10, 'shield', '#2b7fff'); let scan = 0;
  const lanes = SZ.map((z, i) => {
    const g = new THREE.Group(), gm = toon(0x8fe3ff, { emissive: 0x2a9fd8, emissiveIntensity: 0.5 }); for (const s of [-1, 1]) P(g, F.RB(0.7, 2.7, 0.26, 0.08), 0xdfe9fb, 0, 1.35, s * 1.0); P(g, F.RB(0.7, 0.36, 2.3, 0.08), 0xdfe9fb, 0, 2.75, 0); for (const s of [-1, 1]) P(g, F.BX(0.12, 2.2, 0.02), gm, -0.2, 1.35, s * 0.86).userData.keep = true; K.put(g, -19, z, 0, { y: 0.05 }); K.box(-19.4, -18.6, z - 1.2, z - 0.85); K.box(-19.4, -18.6, z + 0.85, z + 1.2);
    const bz = z + (i ? 2.4 : -2.4), b = new THREE.Group(); P(b, F.RB(9, 0.75, 1.1, 0.06), 0x9aa6bd, 0, 0.38, 0); P(b, F.BX(9, 0.05, 0.9), 0x2f3442, 0, 0.78, 0); P(b, F.RB(2.2, 1.3, 1.3, 0.12), 0x2b7fff, 0, 1.35, 0); P(b, F.BX(2.24, 0.62, 0.8), 0x20263a, 0, 1.12, 0); P(b, F.RB(0.7, 0.5, 0.05, 0.03), basic(0x7dffb8), 0.2, 2.35, 0.3); K.put(b, -20, bz, 0, { c: [9, 1.1] });
    K.npc({ x: -21.6, z: z + (i ? -1.6 : 1.6), ry: -PI / 2, name: tx('Security guard', 'מאבטח'), look: { ...UNIFORM(K), hair: 'short', top: 'top_polo_navy', bottom: 'bot_chinos', hat: 'hat_cap_blue' }, lines: [tx('Hats, keys and phones go in the tray, please.', 'כובעים, מפתחות וטלפונים במגש, בבקשה.')], r: 1.9, label: tx('Talk to the guard: Go through security', 'לדבר עם המאבטח ולעבור בידוק'), act: () => go() });
    // trays with little things on the belt
    const trays = Array.from({ length: 4 }, (_, k) => { const t = K.add(new THREE.Group()); P(t, F.RB(0.72, 0.1, 0.56, 0.04), [0xb8c2d8, 0xffc9e8, 0xbfe6ff, 0xffe39a][k], 0, 0.05, 0); [() => P(t, F.RB(0.16, 0.03, 0.3, 0.02), 0x2b2350, 0, 0.13, 0), () => P(t, F.SP(0.14, 12), 0xff5c8a, 0, 0.18, 0), () => P(t, F.CY(0.16, 0.18, 0.14, 14), 0x3a86ff, 0, 0.16, 0), () => P(t, F.RB(0.3, 0.12, 0.22, 0.04), 0x8b5a3a, 0, 0.15, 0)][k](); return t; }); K.tick((dt, t) => trays.forEach((q, k) => { q.position.set(-24.2 + (((k / 4) + t * 0.07) % 1) * 8.4, 0.82, bz); }));
    flap(WX, z, PI / 2, 3); K.sign(tx('Security', 'בידוק'), -19, 3.4, z, -PI / 2, 2.2, { icon: 'shield', bg: '#ffffff' });
    const go = () => { if (scan || !need(2, GUARD)) return; A.toast(T('Phone and keys in the tray… now walk through the arch', 'טלפון ומפתחות במגש… ועכשיו עוברים בקשת'), 'info', 2600); scan = 3.2; const p = new THREE.CatmullRomCurve3([new THREE.Vector3(A.player.pos.x - RX, 0.08, A.player.pos.z), new THREE.Vector3(-22.6, 0.08, z), new THREE.Vector3(-19, 0.08, z), new THREE.Vector3(-16.4, 0.08, z)]); A.ride({ curve: p, dur: 3.2, anim: 'stand', seatY: 0, end: [-16.4, z], endRot: PI / 2, done: () => { scan = 0; setStep(2); A.G.ping?.(); A.toast(T('All clear! Welcome to the duty free', 'הכול תקין! ברוכים הבאים לדיוטי פרי'), 'good', 4000); } }); };
    K.zone(-23.2, z, 1.9, tx('Go through security', 'לעבור בידוק'), go); K.zone(-16, z, 1.5, tx('Go through security', 'לעבור בידוק'), go);
    K.tick((dt, t, p) => { if (!scan && step() === 2 && !A.player.seat && Math.abs(p.z - z) < 0.9 && p.x - RX > -20.2 && p.x - RX < -18) go(); });   // walking through the arch is the check
    return { gm, go };
  });
  K.zone(-22.6, 8, 3.6, tx('Go through security', 'לעבור בידוק'), () => lanes[A.player.pos.z > 8 ? 1 : 0].go());
  K.tick((dt, t) => { for (const l of lanes) l.gm.color.setHex(scan ? (Math.sin(t * 18) > 0 ? 0x7dffb8 : 0xffffff) : 0x8fe3ff); });
  for (const x of [-72, -67]) K.bench(x, 2.4, 0, 0x6ec6ff); K.crowd(4, { x: -60, z: 8, r: 14, ok: (x, z) => x < -50 && x > -74 && z > 4 && z < 12 }); K.crowd(5, { x: -46, z: 45, r: 28, ok: (x, z) => x < -20 && x > -72 && z > 43.6 && z < 47 });

  // ---------- one winding lane with little signs, through all the stations in their order ----------
  const maze = queueMaze(K), V1 = 0x7c5cff, V2 = 0xff5c9d, V3 = 0x2b7fff, V4 = 0xff8a1f, TK = tx('Tickets', 'כרטיסים'), PS = tx('Passport control', 'ביקורת דרכונים'), SC = tx('Security', 'בידוק'), GT = tx('Gates', 'שערים');
  // tickets: three turns, then the desks
  maze.rope([[-39, 42], [-26, 42], [-26, 34]], V1); maze.rope([[-77.4, 42], [-43, 42]], V2); maze.rope([[-43, 42], [-43, 30], [-26, 30]], V1); maze.rope([[-43, 38], [-30, 38]], V1); maze.rope([[-39, 34], [-26, 34]], V1); maze.rope([[-26, 42], [-14.4, 42]], V1);
  // the way back up between the two halls and three turns to the officers
  maze.rope([[-43, 26], [-14.4, 26]], V2); maze.rope([[-43, 26], [-43, 22], [-47, 22]], V2); maze.rope([[-47, 38], [-47, 16.4]], V2); maze.rope([[-47, 38], [-60, 38]], V2); maze.rope([[-64, 34], [-51, 34]], V2); maze.rope([[-47, 30], [-60, 30]], V2); maze.rope([[-64, 42], [-64, 30], [-77.4, 30]], V2); maze.rope([[-43, 30], [-43, 42]], V2);
  // security: up and down three times
  maze.rope([[-46, 15.6], [-46, 4]], V3); maze.rope([[-41, 0.4], [-41, 11.6]], V3); maze.rope([[-36, 15.6], [-36, 4]], V3); maze.rope([[-31, 0.4], [-31, 3.2]], V3);
  // duty free to the gates
  maze.rope([[-7.6, 4.8], [-7.6, -5]], V4); maze.rope([[-3.6, 4.8], [-3.6, -5]], V4);
  // every sign stands beside the lane, looks at the people who come and says which station is next
  for (const [n, t, x, z, ry, c, ic, w] of [[1, TK, -37.8, 42.6, 0, V1, 'ticket'], [1, TK, -26.7, 40, -PI / 2, V1, 'ticket'], [1, TK, -42.3, 36, PI / 2, V1, 'ticket'],
    [2, PS, -25.2, 30, PI / 2, V2, 'user'], [2, PS, -46.3, 28, PI / 2, V2, 'user'], [2, PS, -45, 41.3, PI, V2, 'user'], [2, PS, -63.3, 40, PI / 2, V2, 'user'], [2, PS, -47.7, 36, -PI / 2, V2, 'user'], [2, PS, -63.3, 32, PI / 2, V2, 'user'],
    [3, SC, -61.5, 1.2, 0, V3, 'shield'], [3, SC, -41.7, 2, -PI / 2, V3, 'shield'], [3, SC, -43.5, 15, PI, V3, 'shield'], [3, SC, -36.7, 13.8, -PI / 2, V3, 'shield'], [3, SC, -38.5, 0.9, 0, V3, 'shield'], [3, SC, -31.7, 1.8, -PI / 2, V3, 'shield'],
    [4, GT, -2.6, 4.4, -PI / 2, V4, 'plane'], [4, GT, -9.6, -5.4, 0, V4, 'plane']]) maze.sign(n, t, x, z, ry, c, ic, w);
  maze.done();
  // a little plane on show behind the lane
  { const g = new THREE.Group(); P(g, F.CY(4.2, 4.5, 0.4, 44), 0xffffff, 0, 0.2, 0); P(g, F.CY(4.25, 4.25, 0.08, 44), 0x7c5cff, 0, 0.42, 0); P(g, F.CY(0.18, 0.3, 2.2, 14), 0xd9deea, 0, 1.4, 0); const j = buildPlane({ a: 0xff5c9d, b: 0xffc93c, gear: false }); j.scale.setScalar(0.24); j.position.set(0, 2.7, 0); j.rotation.set(-0.16, 0.9, 0.12, 'YXZ'); g.add(j); K.put(g, -70.6, 36, 0, { c: 4.4 }); for (const [x, z] of [[-75.6, 40.2], [-66, 40.2], [-75.6, 31.8], [-66, 31.8]]) K.put(F.plant ? F.plant() : new THREE.Group(), x, z, 0, { c: 0.4 }); }
  // other passengers walk through the same lane
  const LANE = [[-41, 43.6], [-41, 40], [-28, 40], [-28, 36], [-41, 36], [-41, 32], [-23, 32], [-23, 33.4], [-23, 29.4], [-27, 28], [-45, 28], [-45, 40], [-62, 40], [-62, 36], [-49, 36], [-49, 32], [-62, 32], [-62, 26], [-61.5, 22], [-61.5, 19]];
  for (let i = 0; i < 6; i++) { const k = i * 3, w = K.npc({ x: LANE[k][0], z: LANE[k][1], name: tx('Passenger', 'נוסע/ת'), r: 0.1, walks: true }), round = (from) => K.walk(w, LANE.slice(from), { speed: 1.9 + i * 0.12, done: () => { w.x = LANE[0][0]; w.z = LANE[0][1]; round(1); } }); round(k + 1); }

  // ---------- the duty free ----------
  DUTYFREE(K, { WX, X, glass, Z2, here, home });

  // ---------- the gates ----------
  GX.forEach((x, i) => {
    const d = ds[i], c = parseInt(d.colors[0].slice(1), 16), c2 = parseInt(d.colors[1].slice(1), 16), g = new THREE.Group();
    P(g, F.RB(9, 4.8, 0.5, 0.2), c, 0, 2.4, 0.25); P(g, F.RB(3.4, 3.2, 0.3, 0.15), 0xffffff, 0, 1.6, 0.45); P(g, F.BX(2.8, 2.9, 0.1), toon(0x9fdcff, { emissive: 0x3a86c8, emissiveIntensity: 0.3 }), 0, 1.45, 0.62); P(g, F.RB(1.7, 1.05, 0.8, 0.08), 0xffffff, 3.6, 0.52, 1.6); P(g, F.RB(1.8, 0.08, 0.9, 0.03), c2, 3.6, 1.08, 1.6); P(g, F.RB(9.6, 0.4, 1.4, 0.15), c2, 0, 5.0, 0.6);
    K.put(g, x, Z1 + 0.4, 0, { y: 0 }); K.box(x + 2.6, x + 4.6, Z1 + 1.4, Z1 + 2.6); K.sign(tx(`Gate ${i + 1} · ${d.name.en}`, `שער ${i + 1} · ${d.name.he}`), x, 4.0, Z1 + 1.1, 0, 7.6, { icon: d.icon, both: false });
    const agent = K.npc({ x: x + 3.6, z: Z1 + 1.0, ry: 0, name: tx('Lumora Air', 'לומורה אייר'), look: UNIFORM(K), r: 0.1 }), GATE = tx(`Gate ${i + 1}: ${d.name.en}`, `שער ${i + 1}: ${d.name.he}`);
    K.zone(x + 0.5, Z1 + 2.8, 3, tx('Talk to the gate agent', 'לדבר עם צוות השער'), () => {
      hello(agent); const t = f(), s = step(); if (s < 3) return missing(GATE, s);
      if (t.gate !== i + 1) return A.say(GATE, tx(`Hello! This is the flight to ${d.name.en}. Your flight leaves from gate ${t.gate}.`, `שלום! זאת הטיסה אל ${d.name.he}. הטיסה שלך יוצאת משער ${t.gate}.`), h('button', { class: 'btn primary', onclick: () => { A.closePanel(); A.fade(() => { A.player.teleport(RX + GX[t.gate - 1], -5, PI); A.cam.yaw = 0; A.cam.snap(A.player.pos); }, 300); } }, icon('plane'), T(`Take me to gate ${t.gate}`, `קחו אותי לשער ${t.gate}`)));
      A.say(GATE, tx(`Hello! Your ticket to ${d.name.en} is fine, seat ${t.seat}. Shall we board?`, `שלום! הכרטיס אל ${d.name.he} תקין, מושב ${t.seat}. עולים למטוס?`), h('button', { class: 'btn primary', 'data-board': 1, onclick: () => { A.closePanel(); start(); } }, icon('plane'), T('Join the queue', 'להיכנס לתור')));
    }); K.badge(tx(`Gate ${i + 1}`, `שער ${i + 1}`), 'plane', d.colors[0], x, 6.3, Z1 + 2, 5);
    // the boarding queue: a roped lane with people who wait for the same flight
    { const q = queueMaze(K); for (const s of [-1, 1]) q.rope([[x + s * 6, -7], [x + s * 6, -13.4], [x + s * 1.25, -13.4], [x + s * 1.25, Z1 + 1.8]], c); q.rope([[x - 6, -7], [x + 2.5, -7]], c); q.rope([[x + 6, -10.2], [x - 2.5, -10.2]], c); q.sign(4, tx(`Gate ${i + 1}`, `שער ${i + 1}`), x + 1.9, -6.4, 0, c, 'plane'); q.done(); } const line = [0, 1, 2, 3].map((k) => K.npc({ x, z: Z1 + 3.2 + k * 1.45, ry: PI, anim: 'stand', name: tx('Passenger', 'נוסע/ת'), r: 0.1, walks: true })); let q = null;
    const start = () => {
      const t = f(); if (step() < 3) return missing(GATE, step()); if (t.gate !== i + 1) { A.toast(T(`Your flight leaves from gate ${t.gate}`, `הטיסה שלך יוצאת משער ${t.gate}`), 'bad'); return openPass(at); } if (q) return;
      if (t.cls === 'biz') A.toast(T('Business class goes first!', 'מחלקת עסקים עולה ראשונה!'), 'good'); else A.toast(T('You are in the queue. Boarding has started!', 'אתם בתור. העלייה למטוס התחילה!'), 'good');
      const from = t.cls === 'biz' ? 1 : 4; q = { left: line.slice(0, from), wait: 1.4, z: Z1 + 3.2 + from * 1.45 }; for (const n of line.slice(from)) K.walk(n, [[x - 2.4, n.z]], {}); A.setRiding?.(false); A.player.sitAt({ x: RX + x, z: q.z, y: 0.08, rot: PI, seatY: 0, lock: true, anim: 'stand' }); A.cam.yaw = 0.5;
    };
    K.tick((dt) => {
      if (!q) return; const pl = A.player; if (pl.seat) { const z = pl.pos.z + Math.max(-dt * 1.6, Math.min(0, q.z - pl.pos.z)); pl.pos.z = pl.seat.z = z; }
      if ((q.wait -= dt) > 0) return; q.wait = 1.9; const n = q.left.shift();
      if (n) { K.walk(n, [[x, Z1 + 1.4]], { speed: 2.6, done: (m) => { m.c.root.scale.setScalar(0.001); } }); q.left.forEach((m) => K.walk(m, [[x, m.z - 1.45]], { speed: 1.6 })); q.z -= 1.45; if (!q.left.length) q.wait = 1.6; } else if (!q.end) { q.end = 1; q.z = Z1 + 1.6; q.wait = 1.0; } else if (q.end === 1) { q.end = 2; boardFlight(K, at, i + 1).then?.((ok) => { if (!ok && pl.seat) pl.seat = null; }); }
    });
    K.zone(x, Z1 + 7.8, 1.9, tx(`Join the queue: ${d.name.en}`, `להיכנס לתור: ${d.name.he}`), start);
    // jet bridge and the plane itself
    const jb = new THREE.Group(); P(jb, F.RB(3, 3, 14, 0.2), 0xe9eefb, 0, 4.4, -7); P(jb, F.BX(3.1, 0.5, 14), c, 0, 4.9, -7); P(jb, F.CY(0.4, 0.5, 3, 12), 0x8b93a5, 0, 1.4, -11); P(jb, F.RB(3.8, 3.4, 3, 0.3), 0xe9eefb, 0, 4.4, -14.5); K.put(jb, x - 3.6, Z1, 0, { y: 0 });
    K.put(buildPlane({ a: c, b: c2 }), x, Z1 - 29 - (i % 2) * 5, 0, { y: PLANE_Y });
    const cart = new THREE.Group(); P(cart, F.RB(1.6, 1, 2.6, 0.15), 0xffd34e, 0, 0.8, 0); P(cart, F.RB(1.4, 0.9, 1, 0.1), 0x9fdcff, 0, 1.7, 0.4); for (let k = 1; k < 3; k++) { P(cart, F.RB(1.5, 0.3, 2.2, 0.05), 0x5b6072, 0, 0.6, -2.6 * k); P(cart, F.RB(0.8, 0.6, 0.6, 0.05), [0xff7aa2, 0x6ec6ff][k - 1], 0, 1.05, -2.6 * k); } for (const s of [-1, 1]) for (const zz of [0.8, -0.8, -2.6, -5.2]) P(cart, F.CY(0.3, 0.3, 0.2, 12), 0x2b2b33, s * 0.8, 0.3, zz, 0, 0, PI / 2); K.add(cart); const ph = i * 2; K.tick((dt, t) => { const a = t * 0.16 + ph; cart.position.set(x + 13 + Math.cos(a) * 4, 0.05, Z1 - 24 + Math.sin(a) * 15); cart.rotation.y = Math.atan2(-Math.sin(a) * 4, Math.cos(a) * 15); });
    for (const s of [-1, 1]) for (const zz of [-12.6, -9.4]) { const cx = x + s * 9.5; K.put(F.waitingRow(6, zz < -11 ? c : c2), cx, zz, PI, { c: [3.6, 0.6] }); for (let k = 0; k < 6; k++) K.seat(cx - 1.5 + k * 0.6, zz, PI, { seatY: 0.49, r: 0.95 }); }
    if (i) K.put(PROPS.bush({ c: 0x57b95c, f: 0xffd34e }), x - 15.25, -14, 0, { c: 0.8, s: 1.3 });
  });
  K.npc({ x: 15.25, z: -7.4, ry: 0, name: tx('Captain Noa', 'קפטן נועה'), lines: [tx('Volcania glows at night. Do not miss it!', 'וולקניה זוהרת בלילה. אסור לפספס!'), tx('On Garden Island, try the water slides first.', 'באי גן העדן כדאי להתחיל במגלשות המים.')], look: { ...UNIFORM(K), bottom: 'bot_chinos', hat: 'hat_cap_red' } });
  K.crowd(10, { x: 0, z: -4, r: 74, ok: (x, z) => Math.abs(x) < 72 && z > -7 && z < -1 });

  // ---------- the steps at the bottom of the screen ----------
  const bar = h('div', { class: 'ap-steps' }); ui().append(bar); K.onDispose = () => bar.remove(); let acc = 9, was = '';
  K.tick((dt, t, p) => {
    if ((acc += dt) > 0.3) { acc = 0; const s = step(), q = f(), show = !!q || (p.x - RX < WX && p.z > 0), key = `${show}${s}${q?.gate}${L(tx('e', 'h'))}`;
      if (key !== was) { was = key; bar.innerHTML = ''; bar.classList.toggle('on', show); [['ticket', tx('Ticket', 'כרטיס')], ['user', tx('Passport', 'דרכון')], ['shield', tx('Security', 'בידוק')], ['plane', q ? tx(`Gate ${q.gate}`, `שער ${q.gate}`) : tx('Gate', 'שער')]].forEach(([ic, n], i) => bar.append(h('div', { class: i < s ? 'done' : i === s ? 'now' : '' }, h('i', {}, icon(i < s ? 'check' : ic)), h('span', {}, L(n))))); } }
  });
  K.spots = [{ name: tx('Tickets', 'כרטיסים'), icon: 'ticket', x: -41, z: 45, rot: PI }]; void board; void shade; void textTexture;

  // ---------- outside: control tower, hangars, trees, planes taking off and landing ----------
  { const g = new THREE.Group(); P(g, F.CY(2.4, 3.4, 26, 20), 0xffffff, 0, 13, 0); P(g, F.CY(5.4, 3.4, 3, 24), 0x7c5cff, 0, 27, 0); P(g, F.CY(5.8, 5.0, 3.4, 24), toon(0x7fc8ff, { emissive: 0x2a76c8, emissiveIntensity: 0.4 }), 0, 30, 0); P(g, F.CY(4.4, 6.2, 1, 24), 0xffffff, 0, 32.2, 0); P(g, F.CY(0.1, 0.2, 7, 8), 0xff4d6d, 0, 36, 0); K.put(g, 96, -36, 0, { c: 3.6, y: 0 }); }
  for (let i = 0; i < 2; i++) { const g = new THREE.Group(); P(g, new THREE.CylinderGeometry(11, 11, 24, 28, 1, false, 0, PI).rotateZ(PI / 2).rotateY(PI / 2), [0x6ec6ff, 0xff9ec7][i], 0, 0, 0); g.children[0].rotation.x = 0; P(g, F.BX(14, 8, 0.4), 0xe9eefb, 0, 4, 12.1); K.put(g, -98, -46 + i * 2 - i * 32, PI / 2, { y: 0 }); }
  K.many('tree', K.scatter(46, { ok: (x, z) => !apron(x, z) && Math.abs(z + 104) > 14, s: [1, 1.7] })); K.many('bush', K.scatter(40, { ok: (x, z) => !apron(x, z) && Math.abs(z + 104) > 14 }));
  const jet = K.add(buildPlane({ a: 0xff5c8a, b: 0xffd34e })); K.tick((dt, t) => { const c = 46, k = (t % c) / c, up = Math.floor(t / c) % 2 === 0; jet.visible = k < 0.62; if (!jet.visible) return; const q = k / 0.62; if (up) { const x = -118 + q * q * 330, y = Math.max(0, x - 10) ** 1.35 * 0.09; jet.position.set(x, PLANE_Y + y, -104); jet.rotation.set(0, PI / 2, 0); jet.rotation.order = 'YXZ'; jet.rotation.x = -Math.min(0.3, y * 0.02); } else { const x = 210 - (1 - (1 - q) ** 2) * 320, y = Math.max(0, x - 20) ** 1.25 * 0.09; jet.position.set(x, PLANE_Y + y, -104); jet.rotation.order = 'YXZ'; jet.rotation.set(0.05 * Math.min(1, y), -PI / 2, 0); } });
}

// ---------- a duty free as big as a mall: perfume, chocolate, toys, gifts, gadgets, sunglasses, jewellery, fashion, food ----------
function DUTYFREE(K, { WX, X, glass, Z2, here }) {
  const at = K.params.at || 'airport', A = K.api, shop = (place, n, ic) => () => A.G.openPlace({ ...place, at, name: n, icon: ic, hours: null }), F2 = (id, s, x, y, z, g) => { const m = buildFood(id); if (m) { m.scale.setScalar(s); m.position.set(x, y, z); g.add(m); } };
  // the entrance arch over the main aisle
  { const g = new THREE.Group(); for (const s of [-1, 1]) { P(g, F.RB(1.2, 7, 1.2, 0.3), 0xff5c9d, 0, 3.5, s * 7.6); P(g, F.SP(0.8, 20), 0xffd34e, 0, 7.4, s * 7.6); } P(g, F.RB(1.0, 1.9, 16.4, 0.4), 0xff5c9d, 0, 7.3, 0); K.put(g, WX + 5, 8, 0, {}); K.circ(WX + 5, 0.4, 0.8); K.circ(WX + 5, 15.6, 0.8); K.sign(tx('DUTY FREE', 'דיוטי פרי'), WX + 4.4, 7.3, 8, -PI / 2, 11, { bg: '#ff5c9d', fg: '#ffffff', both: false, ratio: 6 }); K.sign(tx('DUTY FREE', 'דיוטי פרי'), WX + 5.6, 7.3, 8, PI / 2, 11, { bg: '#ff5c9d', fg: '#ffffff', both: false, ratio: 6 }); }
  const dept = (n, ic, c, x, z, w = 9) => { const s = K.sign(n, x, 5.5, z - 1, 0, w, { icon: ic, bg: '#' + c.toString(16).padStart(6, '0'), fg: '#ffffff' }); void s; K.B.add(new THREE.PlaneGeometry(17, 13).rotateX(-PI / 2), toon(mix(c, 0xffffff, 0.78)), x, 0.12, z + 0.5, 0, 1, 1, 1, 0, 0, { shadow: false }); };
  const stand = (x, z, ry, len, pal, h = 1.7) => { const g = F.gondola(len, pal, h); K.put(g, x, z, ry, { c: [len + 0.1, 1.1], h: 1.6 }); };
  const table = (x, z, r, c, top) => { const g = new THREE.Group(); P(g, F.CY(r, r * 0.9, 0.85, 28), 0xffffff, 0, 0.42, 0); P(g, F.CY(r + 0.06, r + 0.06, 0.08, 28), c, 0, 0.88, 0); top(g); K.put(g, x, z, 0, { c: r + 0.1 }); };
  const seller = (x, z, ry, n, place, ic, c) => { const g = F.checkout(2.2); K.put(g, x, z, ry, { c: [2.3, 0.9] }); const s = Math.sin(ry), q = Math.cos(ry); K.npc({ x: x - s, z: z - q, ry, name: n, look: { ...UNIFORM(K), top: 'top_polo_mint' }, r: 0.1 }); K.zone(x + s * 1.5, z + q * 1.5, 2.1, tx(`Shop: ${n.en}`, `לקנות: ${n.he}`), shop(place, n, ic)); void c; };
  const bottle = (c, h = 1) => { const g = new THREE.Group(); P(g, F.RB(0.5 * h, 0.62 * h, 0.26 * h, 0.08 * h), toon(c, { transparent: true, opacity: 0.8 }), 0, 0.31 * h, 0); P(g, F.CY(0.08 * h, 0.08 * h, 0.12 * h, 14), 0xffd34e, 0, 0.68 * h, 0); P(g, F.SP(0.13 * h, 16), 0xffffff, 0, 0.82 * h, 0); return g; };
  // perfume and beauty
  { const n = tx('Perfume Garden', 'גן הבשמים'), P0 = { id: 'df_beauty', type: 'duty', dept: 'beauty' }, x = 4, z = 25, pal = [0xff8fc4, 0xc9a6ff, 0xffd6a8, 0x9fe3ff, 0xffffff]; dept(n, 'sparkle', 0xe056b8, x, z); const g = new THREE.Group(); P(g, F.CY(1.5, 1.7, 0.9, 32), 0xffffff, 0, 0.45, 0); P(g, F.CY(1.56, 1.56, 0.08, 32), 0xe056b8, 0, 0.92, 0); const b = bottle(0xff8fd8, 2.3); b.position.y = 0.95; g.add(b); K.put(g, x, z, 0.4, { c: 1.7 });
    for (const [dx, dz] of [[-5, -3], [5, -3], [-5, 4], [5, 4]]) table(x + dx, z + dz, 1.05, 0xffc9e8, (t) => { for (let i = 0; i < 7; i++) { const a = i * 0.9, q = bottle(pal[i % 5], 0.62); q.position.set(Math.cos(a) * 0.72, 0.92, Math.sin(a) * 0.72); q.rotation.y = -a; t.add(q); } const q = bottle(pal[(dx + dz + 9) % 5], 0.95); q.position.y = 0.92; t.add(q); }); seller(x, z + 5, 0, n, P0, 'sparkle'); }
  // chocolate and sweets
  { const n = tx('Chocolate Planet', 'כוכב השוקולד'), P0 = { id: 'df_sweets', type: 'duty', dept: 'sweets' }, x = 24, z = 25, br = [0x6b3f24, 0x8a4b2a, 0xffd34e, 0xff7aa2, 0xfff1d6]; dept(n, 'gift', 0x8a4b2a, x, z); const g = new THREE.Group(); P(g, F.CY(1.6, 1.8, 0.7, 32), 0xfff1d6, 0, 0.35, 0); for (let r = 0; r < 5; r++) for (let i = 0; i < 10 - r * 2; i++) { const a = (i / (10 - r * 2)) * PI * 2; P(g, F.RB(0.4, 0.3, 0.28, 0.05), br[(i + r) % 4], Math.cos(a) * (1.25 - r * 0.24), 0.86 + r * 0.31, Math.sin(a) * (1.25 - r * 0.24), -a); } P(g, F.SP(0.34, 20), 0xffd34e, 0, 2.7, 0); K.put(g, x, z, 0, { c: 1.8 });
    for (const [dx, c] of [[-6, 0xff5c8a], [6, 0x6ec6ff]]) { const l = new THREE.Group(); P(l, F.CY(0.09, 0.09, 3, 10), 0xffffff, 0, 1.5, 0); P(l, F.CY(0.95, 0.95, 0.26, 36), c, 0, 3.6, 0, 0, PI / 2); for (const r of [0.72, 0.45, 0.2]) P(l, new THREE.TorusGeometry(r, 0.07, 8, 30), 0xffffff, 0, 3.6, 0.12); K.put(l, x + dx, z, 0, { c: 0.4 }); }
    table(x - 4, z + 4, 1.05, 0xffc9e8, (t) => { ['cookies', 'croissant', 'waffle', 'muffin', 'cookie'].forEach((q, i) => F2(q, 0.42, Math.cos(i * 1.26) * 0.6, 0.92, Math.sin(i * 1.26) * 0.6, t)); }); table(x + 4, z + 4, 1.05, 0xffe39a, (t) => { ['donut_box', 'waffle', 'cookies', 'muffin'].forEach((q, i) => F2(q, 0.42, Math.cos(i * 1.57) * 0.6, 0.92, Math.sin(i * 1.57) * 0.6, t)); });
    stand(x - 4, z - 4, 0, 4, br); stand(x + 4, z - 4, 0, 4, br); seller(x, z + 5, 0, n, P0, 'gift'); }
  // sunglasses and jewellery
  { const n = tx('Sun and Sparkle', 'שמש ונצנוץ'), x = 44, z = 25; dept(n, 'glasses', 0x3a5bff, x, z); for (const [dx, dz] of [[-5, -3], [0, -3], [5, -3], [-5, 1.4], [5, 1.4]]) K.put(F.glassCase(2.6, [0xffd34e, 0xff7aa2, 0x9be7ff]), x + dx, z + dz, 0, { c: [2.7, 0.7] });
    const g = new THREE.Group(); P(g, F.CY(1.1, 1.3, 0.8, 28), 0xffffff, 0, 0.4, 0); for (const s of [-1, 1]) { P(g, new THREE.TorusGeometry(0.62, 0.11, 10, 36), 0xffb52e, s * 0.75, 1.75, 0); P(g, F.CY(0.6, 0.6, 0.06, 32), toon(0x2b2350, { transparent: true, opacity: 0.75 }), s * 0.75, 1.75, 0, 0, PI / 2); } P(g, F.CY(0.07, 0.07, 0.3, 8), 0xffb52e, 0, 1.85, 0, 0, 0, PI / 2); K.put(g, x, z + 1.2, 0, { c: 1.3 });
    seller(x - 3, z + 5, 0, tx('Sunglasses and hats', 'משקפי שמש וכובעים'), { id: 'df_sun', type: 'clothing', slots: ['glasses', 'hat'], catalog: 'mall' }, 'glasses'); seller(x + 3, z + 5, 0, tx('Jewellery', 'תכשיטים'), { id: 'df_jewel', type: 'clothing', slots: ['necklace', 'earrings', 'hands'], catalog: 'boutique' }, 'gem'); }
  // café and gelato
  { const x = 65, z = 24; dept(tx('Food corner', 'פינת האוכל'), 'coffee', 0xff8a3d, x, z); for (const [i, n, place, ic, c, goods] of [[0, tx('Cloud Café', 'קפה עננים'), { id: 'air_cafe', type: 'food', menu: 'air' }, '☕', 0xffb4a2, ['croissant', 'latte', 'muffin', 'sandwich_cafe', 'cookie']], [1, tx('Gelato Wings', 'גלידה בכנפיים'), { id: 'air_gelato', type: 'food', menu: 'gelato' }, '🍦', 0x9be7ff, ['vanilla', 'choco', 'strawberry_cone', 'sundae']]]) {
      const cx = x - 4.4 + i * 8.8, g = new THREE.Group(); P(g, F.RB(6.4, 1.05, 1, 0.1), c, 0, 0.55, 0); P(g, F.RB(6.6, 0.09, 1.2, 0.03), 0xffffff, 0, 1.12, 0); for (const s of [-1, 1]) P(g, F.CY(0.08, 0.08, 3.4, 10), 0xffffff, s * 3, 1.7, 0.3); for (let k = 0; k < 7; k++) P(g, F.BX(0.92, 0.1, 1.9), k % 2 ? 0xffffff : c, -2.76 + k * 0.92, 3.45, 0.5, 0, 0.18); goods.forEach((q, k) => F2(q, 0.5, -2.4 + (k * 4.8) / (goods.length - 1), 1.17, 0.1, g)); K.put(g, cx, z - 3.4, 0, { c: [6.6, 1.2] }); K.npc({ x: cx, z: z - 4.6, ry: 0, name: n, r: 0.1 }); K.zone(cx, z - 1.7, 2.2, tx(`Buy at ${n.en}`, `לקנות ב${n.he}`), shop(place, n, ic)); K.sign(n, cx, 4.3, z - 2.4, 0, 4.6, { icon: ic, both: false }); }
    for (const [dx, dz] of [[-6, 2], [-2, 4.4], [2, 2], [6, 4.4]]) { K.put(PROPS.tableset({ color: dx < 0 ? 0xffb4a2 : 0x9be7ff }), x + dx, z + dz, 0, { c: 0.6 }); for (const s of [-1, 1]) K.seat(x + dx + s * 0.95, z + dz, s > 0 ? -PI / 2 : PI / 2, { seatY: 0.5, r: 1.1 }); } }
  // the shops along the back wall
  const teddy = (c, s) => { const g = new THREE.Group(), m = toon(c); P(g, F.SP(0.36, 16), m, 0, 0.36, 0); P(g, F.SP(0.28, 16), m, 0, 0.86, 0.02); for (const q of [-1, 1]) { P(g, F.SP(0.1, 10), m, q * 0.2, 1.08, 0); P(g, F.SP(0.12, 10), m, q * 0.32, 0.5, 0.1); P(g, F.SP(0.14, 10), m, q * 0.18, 0.12, 0.24); P(g, F.SP(0.03, 8), 0x2b2033, q * 0.1, 0.92, 0.27); } P(g, F.SP(0.11, 12), 0xfff1d6, 0, 0.82, 0.24); g.scale.setScalar(s); return g; };
  const jet = (c) => { const g = new THREE.Group(); P(g, F.CY(0.16, 0.12, 1.1, 14), 0xffffff, 0, 0, 0, 0, PI / 2); P(g, F.SP(0.16, 14), c, 0, 0, 0.55); P(g, F.RB(1.4, 0.04, 0.3, 0.02), c, 0, 0, 0.05); P(g, F.BX(0.04, 0.34, 0.24), c, 0, 0.2, -0.46); return g; };
  const shops = [
    { x: 0, n: tx('Fly in Style', 'אופנה בעננים'), icon: '👗', c: 0xb69cff, place: { id: 'air_style', type: 'clothing', catalog: 'boutique' }, show: (g) => [0xff7aa2, 0xffd34e, 0x6ec6ff].forEach((q, k) => { const m = F.mannequin(q, 0xffffff, 0xffd34e); m.position.set(-4 + k * 4, 0, -0.4); g.add(m); }) },
    { x: 16, n: tx('Toy Cloud', 'ענן הצעצועים'), icon: '🧸', c: 0xff8a3d, place: { id: 'df_toys', type: 'duty', dept: 'toys' }, show: (g) => { [0xb07a4a, 0xffa9c9, 0x9fd0ff, 0xfff1d6].forEach((c, k) => { const t = teddy(c, 1.15); t.position.set(-4.5 + k * 3, 1.14, 1.0); g.add(t); }); } },
    { x: 32, n: tx(`Gifts of ${here.name.en}`, `מזכרות · ${here.name.he}`), icon: '🎁', c: 0x0fb5ba, place: { id: 'df_gifts', type: 'duty', dept: 'gifts' }, show: (g) => { for (let k = 0; k < 4; k++) { const q = k % 2 ? F.globe() : PROPS.gift({ c: [0xff5c8a, 0x7c5cff][k >> 1] }); q.position.set(-4.5 + k * 3, 1.14, 1.0); q.scale.setScalar(0.8); g.add(q); } } },
    { x: 48, n: tx('Gadget Bay', 'מפרץ הגאדג׳טים'), icon: '🎮', c: 0x3a5bff, place: { id: 'df_tech', type: 'duty', dept: 'tech' }, show: (g) => { for (let k = 0; k < 5; k++) { P(g, F.RB(1.2, 0.8, 0.08, 0.04), 0x20263a, -4.6 + k * 2.3, 1.62, 1.0, 0, -0.2); P(g, F.BX(1.08, 0.68, 0.01), basic([0x8fe3ff, 0xff9ee0, 0xffe39a, 0xa7f3d0, 0xc9b8ff][k]), -4.6 + k * 2.3, 1.63, 1.05, 0, -0.2); } } },
    { x: 64, n: tx('Trip Market', 'מרקט לדרך'), icon: '🧺', c: 0xffd34e, place: { id: 'air_market', type: 'grocery' }, show: (g) => ['apple', 'chips', 'juice', 'cookies', 'grapes'].forEach((q, k) => F2(q, 0.6, -4.4 + k * 2.2, 1.14, 1.1, g)) },
  ];
  shops.forEach((s) => {
    const g = new THREE.Group(), w = 14; P(g, F.RB(w, 5.2, 0.4, 0.1), mix(s.c, 0xffffff, 0.55), 0, 2.6, -2.2); for (const q of [-1, 1]) P(g, F.RB(0.5, 5.2, 4.6, 0.1), s.c, q * w / 2, 2.6, 0); P(g, F.RB(w + 0.8, 1.2, 5.2, 0.2), s.c, 0, 5.2, 0.1); P(g, F.BX(w + 0.4, 0.2, 0.1), basic(0xfff1a8), 0, 4.55, 2.65);
    P(g, F.RB(w - 2.6, 1.05, 0.9, 0.08), 0xffffff, 0, 0.55, 1.1); P(g, F.RB(w - 2.4, 0.08, 1.05, 0.03), mix(s.c, 0xffffff, 0.3), 0, 1.1, 1.1); const sh = F.productShelf(5.4, 2.6, 5, [s.c, 0xffd34e, 0xff7aa2, 0x6ec6ff, 0xffffff]); for (const q of [-1, 1]) { const m = q < 0 ? sh : sh.clone(); m.position.set(q * 3.2, 1.5, -1.8); g.add(m); } s.show(g);
    K.put(g, s.x, Z2 - 3.2, PI, { y: 0.05, c: [w + 0.4, 4.6], h: 4 }); K.sign(s.n, s.x, 5.3, Z2 - 6.0, PI, 8.6, { icon: s.icon, both: false }); K.npc({ x: s.x, z: Z2 - 3.4, ry: PI, name: s.n, look: { ...UNIFORM(K), top: 'top_polo_mint' }, r: 0.1 }); K.zone(s.x, Z2 - 6.8, 3.2, tx(`Shop at ${s.n.en}`, `לקנות ב${s.n.he}`), shop(s.place, s.n, s.icon));
  });
  // toy planes that fly in circles under the ceiling, palms, and shoppers
  for (let i = 0; i < 4; i++) { const m = K.add(jet([0xff5c8a, 0x6ec6ff, 0xffd34e, 0x8be08b][i])); m.scale.setScalar(2.1); K.tick((dt, t) => { const a = t * 0.3 + i * 1.57; m.position.set(32 + Math.cos(a) * 30, 8.4 + Math.sin(a * 2 + i) * 0.5, 26 + Math.sin(a) * 12); m.rotation.set(0, -a, -0.22, 'YXZ'); }); }
  for (const [x, z] of [[14, 14.5], [34, 14.5], [54, 14.5], [14, 36], [34, 36], [54, 36], [-9, 36], [74, 36]]) K.put(F.plant(2, 0xffffff), x, z, 0, { c: 0.6, s: 1.7 });
  K.crowd(18, { x: 32, z: 25, r: 46, ok: (x, z) => x > WX + 2 && x < X - 3 && z > 12 && z < Z2 - 7 }); K.crowd(6, { x: 30, z: 8, r: 40, ok: (x, z) => x > WX + 7 && z > 5 && z < 11 }); void glass;
}
