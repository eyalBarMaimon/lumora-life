// A flight: arrows lead to your seat, everybody sits down, take-off, clouds (walk around, the food carts come by), landing.
// The plane stands still and the world moves around it.
import * as THREE from 'three';
import * as F from '../furniture.js';
import { toon, basic } from '../mats.js';
import { buildPlane, PLANE } from '../plane.js';
import { UNIFORM } from '../airfield.js';
import { destOf } from '../../game/tickets.js';
import { REGIONS } from './index.js';
import { tx, smooth, RX } from '../kit.js';
import { st, markDirty } from '../../core/state.js';
import { L } from '../../core/i18n.js';
import { h, icon, ui } from '../../ui/dom.js';
import { buildFood } from '../foods3d.js';
import { flightView, TAKEOFF, LANDING } from '../flightview.js';
import { play } from '../wonders.js';
const PI = Math.PI, P = F.P, T = (en, he) => L({ en, he });

export function build(K) {
  const A = K.api, f = { from: 'airport', to: 'paradise', cls: 'eco', seat: '5A', ...K.params }, dest = destOf(f.to), HX = 2.55, Z1 = -15, Z2 = 14.5, FY = 0, H = 2.65;
  K.ground({ h: () => 0, res: 20 }); K.root.getObjectByName('ground').visible = false;
  // ---------- the cabin (inside the hull, which is only seen from outside) ----------
  const c1 = parseInt(dest.colors[0].slice(1), 16), c2 = parseInt(dest.colors[1].slice(1), 16);
  const hull = K.add(buildPlane({ a: 0x7c5cff, b: 0xff8fd8 })); hull.position.y = -PLANE.floor; hull.traverse((o) => { if (o.isMesh) o.castShadow = false; });
  const cab = new THREE.Group(), wallM = toon(0xf6f2ff), W = new THREE.Group();
  const bx = (w, hh, d, c, x, y, z) => { const m = P(cab, F.BX(w, hh, d), c, x, y, z); m.castShadow = false; return m; };
  bx(HX * 2, 0.08, Z2 - Z1, 0x6d5aa8, 0, -0.04, (Z1 + Z2) / 2); bx(1.1, 0.02, Z2 - Z1, 0xb9a5f2, 0, 0.01, (Z1 + Z2) / 2);
  const NW = 20, wz = (i) => 13 - i * 1.35;
  for (const s of [-1, 1]) {
    bx(0.12, 0.95, Z2 - Z1, wallM, s * HX, 0.47, (Z1 + Z2) / 2); bx(0.12, 0.75, Z2 - Z1, wallM, s * HX, 2.05, (Z1 + Z2) / 2);
    for (let i = 0; i <= NW; i++) bx(0.12, 0.8, 0.62, wallM, s * HX, 1.3, wz(i) + 0.68);
    for (let i = 0; i < NW; i++) { const fr = P(cab, new THREE.TorusGeometry(0.44, 0.06, 8, 24), 0xffffff, s * (HX - 0.07), 1.3, wz(i), PI / 2); fr.castShadow = false; }
    bx(0.75, 0.42, Z2 - Z1 - 5, 0xffffff, s * (HX - 0.42), 2.28, 0); for (let i = 0; i < 9; i++) bx(0.02, 0.05, 0.4, 0x9aa3b5, s * (HX - 0.81), 2.2, 9 - i * 2.4); bx(0.06, 0.05, Z2 - Z1, basic(0xffd9f2), s * (HX - 0.85), 2.05, (Z1 + Z2) / 2);
  }
  bx(HX * 2, 0.08, Z2 - Z1, wallM, 0, H, (Z1 + Z2) / 2); bx(0.5, 0.03, Z2 - Z1 - 1, basic(0xfff6e0), 0, H - 0.05, (Z1 + Z2) / 2);
  // front wall with the cockpit door, back wall with the galley
  for (const s of [-1, 1]) bx(1.95, H, 0.12, wallM, s * 1.6, H / 2, Z2); bx(1.3, 0.55, 0.12, wallM, 0, H - 0.27, Z2); bx(1.2, 2.1, 0.1, c1, 0, 1.05, Z2 + 0.02); P(cab, F.CY(0.2, 0.2, 0.05, 18), toon(0x9fdcff), 0, 1.6, Z2 - 0.05, 0, PI / 2);
  bx(HX * 2, H, 0.12, wallM, 0, H / 2, Z1); K.sign(tx('Pilots', 'טייסים'), 0, 2.32, Z2 - 0.08, PI, 1.1, { both: false });
  { const g = F.kitchenRun(2.0, 0xb69cff); g.position.set(-1.3, 0, Z1 + 0.5); cab.add(g); const m = F.coffeeMachine(); m.position.set(-0.7, 1.0, Z1 + 0.5); cab.add(m); bx(1.9, H, 1.8, 0xe4daff, 1.6, H / 2, Z1 + 0.9); bx(0.8, 2.0, 0.06, 0x9fdcff, 1.4, 1.0, Z1 + 1.83); K.sign(tx('WC', 'שירותים'), 1.4, 2.25, Z1 + 1.88, 0, 0.9); }
  // curtain between the classes
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) P(cab, F.CY(0.09, 0.09, 2.2, 8), i % 2 ? c1 : c2, s * (0.85 + i * 0.17), 1.15, 8.2);
  const seatObj = (big, col) => { const g = new THREE.Group(), w = big ? 0.78 : 0.56; P(g, F.RB(w, 0.16, 0.56, 0.06), col, 0, 0.42, 0); P(g, F.RB(w, 0.92, 0.16, 0.07), col, 0, 0.88, -0.3, 0, -0.12); P(g, F.RB(w * 0.62, 0.24, 0.12, 0.05), 0xffffff, 0, 1.24, -0.3, 0, -0.12); for (const s of [-1, 1]) P(g, F.RB(0.07, 0.1, 0.5, 0.03), 0xffffff, s * (w / 2 + 0.02), 0.62, 0); P(g, F.BX(w * 0.8, 0.34, 0.3), 0x4a4e6c, 0, 0.18, 0); P(g, F.RB(w * 0.66, 0.34, 0.03, 0.02), 0x2b2350, 0, 0.98, -0.42, 0, -0.12); P(g, F.BX(w * 0.56, 0.27, 0.01), basic(col === c1 ? 0xffe39a : 0x8fe3ff), 0, 0.98, -0.44, 0, -0.12); return g; };
  const seats = []; for (const z of [12.0, 10.0]) for (const s of [-1, 1]) seats.push([s * 1.72, z, true, s]); for (let r = 0; r < 12; r++) for (const s of [-1, 1]) for (const q of [2.1, 1.35]) seats.push([s * q, 7.0 - r * 1.6, false, s]);
  const taken = new Set(); seats.forEach(([x, z, big], i) => { const g = seatObj(big, big ? c1 : i % 3 ? 0x8f6bff : 0xff8fd8); g.position.set(x, 0, z); cab.add(g); if (!big && Math.abs(x) > 2 ? K.rnd() < 0.3 : K.rnd() < 0.22) taken.add(i); });
  const row = parseInt(f.seat) || 5, side = /[AB]/.test(f.seat) ? -1 : 1, mine = f.cls === 'biz' ? seats.findIndex((q) => q[2] && q[3] === side && q[1] === (row > 1 ? 10 : 12)) : 4 + (row - 4) * 4 + (side > 0 ? 2 : 0); taken.delete(mine); const M = seats[mine] || seats[4];
  K.put(cab, 0, 0, 0, { y: FY, live: true }); void W;
  const wins = []; hull.traverse((o) => { if (o.userData.win) wins.push(o); }); const seatCam = new THREE.Vector3(); let seatK = 0;
  // some passengers are already in their seats, the others come in behind you and look for theirs
  const late = []; let toSit = 0;
  seats.forEach(([x, z, , s], i) => { if (i === mine) return; if (taken.has(i)) { const n = K.npc({ x, z, ry: 0, y: 0, anim: 'sit', seatY: 0.5, name: tx('Passenger', 'נוסע/ת'), r: 0.9, lines: [tx('Look, the houses are so tiny!', 'תראו, הבתים ממש קטנטנים!'), tx('I am going on vacation!', 'אני בדרך לחופשה!'), tx('I love flying.', 'אני אוהב לטוס.')] }); if (late.length < 6 && i % 2) late.push({ n, x, z, s }); } else K.seat(x, z, 0, { y: 0, seatY: 0.52, r: 0.75, zx: x - s * 0.35, zz: z + 0.35 }); });
  late.sort((a, b) => b.z - a.z).forEach((q, i) => {
    const { n, x, z } = q; toSit++; n.anim = null; n.x = 0; n.z = Z1 + 1.9 - i * 0.02; n.c.root.position.set(RX, 0, n.z); n.c.root.visible = false; n.hold = 1.2 + i * 1.5;
    K.tick((dt) => { if (n.hold === null) return; if ((n.hold -= dt) > 0) { n.c.root.scale.setScalar(0.001); return; } n.hold = null; n.c.root.scale.setScalar(1); K.walk(n, [[0, z + 0.32], [x, z + 0.32], [x, z]], { speed: 2.7, done: () => { n.anim = 'sit'; n.ry = n.home = 0; n.c.root.rotation.y = 0; toSit--; } }); });
  });
  // walls you cannot walk through
  K.box(-9, -HX + 0.35, Z1, Z2, H); K.box(HX - 0.35, 9, Z1, Z2, H); K.box(-3, 3, Z2 - 0.3, Z2 + 2, H); K.box(-3, 3, Z1 - 2, Z1 + 0.9, H); K.box(0.6, 3, Z1, Z1 + 1.9, H);
  for (const [x, z, big, s] of seats) K.box(...(s < 0 ? [-3, x + (big ? 0.4 : 0.3)] : [x - (big ? 0.4 : 0.3), 3]), z - 0.42, z - 0.22);
  K.blockers.push((x, y, z) => (Math.abs(x) < 6 && y > -3 && y < 6 && Math.abs(z) < 24) && (Math.abs(x) > HX - 0.25 || y > H - 0.12 || z > Z2 - 0.2 || z < Z1 + 0.2));
  K.gates = { air: [0, Z1 + 3.4, 0, undefined, PI] }; K.spawn = K.gates.air;

  // ---------- the moving world ----------
  const sky = flightView(K, { from: f.from, to: f.to, rnd: () => K.rnd() }), env = sky.env; sky.setLand('from');

  // ---------- the flight itself ----------
  let phase = 'board', t0 = 0, dist = 0, alt = 0, speed = 0, pitch = 0, landed = false, ready = 0, hold = 0;
  const bar = h('div', { class: 'fly-bar' }), CR = 78; ui().append(bar); K.onDispose = () => { bar.remove(); A.cam.override = null; document.documentElement.classList.remove('in-film'); A.player.char.root.visible = true; };   // outside views show no prompts and nobody through the walls
  let shown = ''; const setBar = (k, txt, btn, fn) => { const key = phase + txt + !!btn + Math.round(k * 50); if (key === shown) return; shown = key; bar.innerHTML = ''; bar.append(h('div', { class: 'fb-top' }, h('span', {}, L(destOf(f.from).name)), h('b', {}, txt), h('span', {}, L(dest.name))), h('div', { class: 'fb-line' }, h('i', { style: { width: k * 100 + '%' } }), h('em', { style: { insetInlineStart: k * 100 + '%' } }, icon('plane'))), btn ? h('button', { class: 'btn small primary', onclick: fn }, btn) : null); };
  const mySeat = K.seat(M[0], M[1], 0, { y: 0, seatY: 0.52, r: 1.25, zx: M[0] - M[3] * 0.4, zz: M[1] + 0.3, label: tx(`Sit in your seat · ${f.seat}`, `לשבת במושב שלך · ${f.seat}`) });
  const mark = K.add(new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.32, 14).rotateX(PI), basic(0xffd34e))); K.tick((dt, t) => { mark.visible = phase === 'board'; mark.position.set(M[0], 1.95 + Math.sin(t * 4) * 0.08, M[1]); });
  // glowing arrows on the floor: along the aisle to your row, then to the side of your seat; and a sign above it
  const cv = new THREE.Shape(); cv.moveTo(-0.3, -0.16); cv.lineTo(0, 0.14); cv.lineTo(0.3, -0.16); cv.lineTo(0.3, 0.04); cv.lineTo(0, 0.34); cv.lineTo(-0.3, 0.04); cv.closePath(); const ag = new THREE.ShapeGeometry(cv).rotateX(-PI / 2).rotateY(PI), am = basic(0xffa51f), arrows = Array.from({ length: 26 }, () => K.add(new THREE.Mesh(ag, am)));
  const tag = K.sign(tx(`Your seat ${f.seat}`, `המושב שלך ${f.seat}`), M[0] - M[3] * 0.25, 2.0, M[1], PI, 0.95, { bg: '#ffd34e' });
  K.tick((dt, t, p) => {
    const on = phase === 'board' && !A.player.seat; tag.visible = phase === 'board'; const px = p.x - RX, dz = M[1] + 0.25 - p.z, l1 = Math.abs(dz), sg = Math.sign(dz) || 1, total = l1 + Math.abs(M[0]);
    arrows.forEach((m, i) => { const d = 0.7 + i * 0.95 + ((t * 1.1) % 0.95); m.visible = on && d < total - 0.35; if (d < l1) { m.position.set(px * Math.max(0, 1 - d), 0.05, p.z + sg * d); m.rotation.y = sg > 0 ? 0 : PI; } else { m.position.set(M[3] * (d - l1), 0.05, M[1] + 0.25); m.rotation.y = M[3] * PI / 2; } });
  });
  const lock = (v) => { if (v) A.player.sitAt({ x: RX + M[0], z: M[1], y: 0, rot: 0, seatY: 0.52, lock: true }); else if (A.player.seat) A.player.seat.lock = false; };
  // outside views of take-off and landing: the director cuts between cameras
  let q01 = 0; const shot = (kind) => { A.cam.override = (dt, c) => { sky.direct(kind, q01, alt, c, RX); }; };
  const roar = (up) => { for (let i = 0; i < 9; i++) { play(up ? 58 + i * 9 : 130 - i * 8, 1.5, 'sawtooth', 0.02, i * 1.1); play(up ? 87 + i * 13 : 190 - i * 11, 1.5, 'triangle', 0.025, i * 1.1); } };
  function begin(ph) {
    phase = ph; t0 = K.time();
    if (ph === 'takeoff') { lock(true); A.toast(T('Seat belts on! Ready for take-off', 'חוגרים חגורות! מתכוננים להמראה'), 'good', 4000); shot('takeoff'); roar(true); }
    if (ph === 'cruise') { A.cam.override = null; lock(false); A.toast(T('You may walk around the cabin. Enjoy the clouds!', 'אפשר לקום ולהסתובב במטוס. תיהנו מהעננים!'), 'good', 5000); }
    if (ph === 'landing') { A.closePanel(); lock(true); sky.setLand('to'); A.toast(T(`We are landing: ${dest.name.en}`, `מתחילים לנחות: ${dest.name.he}`), 'good', 4000); shot('landing'); roar(false); }
  }
  K.tick((dt, t) => {
    if (hold && phase === 'cruise') t0 += dt;   // the clock waits while you are choosing from the cart
    const k = t - t0, dur = phase === 'takeoff' ? TAKEOFF : LANDING, out = !!A.cam.override && phase !== 'cruise' && phase !== 'board' && k / dur < 0.94; cab.visible = !out; for (const w of wins) w.visible = out; if (K.hidePeople !== out) { K.hidePeople = out; A.player.char.root.visible = !out; document.documentElement.classList.toggle('in-film', out); }
    if (phase === 'cruise') { const sit = !!A.player.seat; seatK = Math.min(1, seatK + dt); A.cam.override = sit ? (d, c) => { const s = A.player.pos.x - RX < 0 ? -1 : 1, z = A.player.pos.z; c.position.lerpVectors(seatCam.set(RX - s * 0.75, 1.75, z + 1.75), seatCam, seatK); c.lookAt(RX + s * 2.1, 1.15, z + 0.1); } : null; }
    if (phase === 'board') { speed = 0; alt = 0; pitch = 0; const sat = A.player.seat && Math.hypot(A.player.pos.x - RX - M[0], A.player.pos.z - M[1]) < 0.7;
      if (sat && !toSit) { if ((ready += dt) > 1.2) begin('takeoff'); } else ready = 0;
      if (sat) setBar(0, toSit ? T(`Waiting for everybody to sit: ${toSit} left`, `מחכים שכולם יישבו: נשארו ${toSit}`) : T('Everybody is seated!', 'כולם יושבים!'), null); else setBar(0, T(`Follow the arrows to seat ${f.seat}`, `הולכים אחרי החצים למושב ${f.seat}`), T('Sit down', 'לשבת'), () => mySeat.act()); }
    else if (phase === 'takeoff') { const q = q01 = k / TAKEOFF; speed = 6 + smooth(0, 0.6, q) * 95; alt = smooth(0.42, 1.12, q) * 150; pitch = smooth(0.38, 0.55, q) * 0.2 * (1 - smooth(0.9, 1, q) * 0.5); setBar(q * 0.15, T('Take-off', 'המראה')); if (q >= 1) begin('cruise'); }
    else if (phase === 'cruise') { const q = k / CR; speed = 80; alt = 150; pitch *= 0.97; setBar(0.15 + Math.min(1, q) * 0.7, T('In the clouds', 'בין העננים'), T('Land now', 'לנחות עכשיו'), () => begin('landing')); if (q >= 1) begin('landing'); }
    else if (phase === 'landing') { const q = q01 = k / LANDING; alt = sky.LA(q); speed = sky.LS(q); pitch = 0.07 * (1 - smooth(0.6, 0.72, q)); setBar(0.85 + Math.min(1, q) * 0.15, T('Landing', 'נחיתה')); if (q >= 1 && !landed) { landed = true; arrive(); } }
    dist += speed * dt; env.position.y = -5.4 + 1.25 - alt; env.rotation.x = pitch; sky.tick(dt, t, { phase, q: q01, dist, alt, speed, out });
  });
  function arrive() {
    const s = st(), bag = f.bag || s.suitcase; s.flight = null; s.arrive = { at: f.to, from: f.from, bag }; s.abroad = f.to === 'airport' ? null : f.to; s.flights = (s.flights || 0) + 1; s.time.minutes += dest.time || 30; markDirty(); A.addXP(15); A.changeNeeds({ fun: 12 });
    A.travel('arrivals', { params: s.arrive, kind: tx(`We have landed: ${dest.name.en}`, `נחתנו: ${dest.name.he}`) });
  }
  // ---------- crew: two flight attendants who come down the aisle with a food cart and a drinks cart ----------
  const CART = [
    { who: tx('Maya', 'מאיה'), c: 0xff70c8, at: 4, menu: 'air', goods: ['sandwich_cafe', 'croissant', 'cookie', 'muffin'], ask: tx('Hello! Would you like something to eat? Everything is fresh.', 'שלום! תרצו משהו לאכול? הכול טרי.'), icon: '🍽' },
    { who: tx('Dan', 'דן'), c: 0x3fb6ff, at: 36, menu: 'gelato', goods: ['sundae', 'vanilla', 'choco', 'strawberry_cone'], ask: tx('Something sweet and cold for the flight?', 'משהו מתוק וקר לטיסה?'), icon: '🍦' },
  ];
  const gift = { done: false }, close = () => { hold = 0; A.closePanel(); };
  CART.forEach((C, i) => {
    const g = new THREE.Group(); P(g, F.RB(0.52, 0.92, 0.8, 0.05), 0xf4f0ff, 0, 0.56, 0); P(g, F.RB(0.56, 0.06, 0.86, 0.02), C.c, 0, 1.04, 0); for (const y of [0.3, 0.55, 0.8]) for (const s of [-1, 1]) P(g, F.BX(0.4, 0.18, 0.02), C.c, 0, y, s * 0.4); for (const x of [-0.2, 0.2]) for (const z of [-0.32, 0.32]) P(g, F.SP(0.05, 10), 0x2b2b33, x, 0.06, z); P(g, F.CY(0.02, 0.02, 0.5, 8), 0x9aa3b5, 0, 1.2, -0.46, 0, 0, PI / 2);
    C.goods.forEach((q, k) => { const m = buildFood(q); if (!m) return; m.scale.setScalar(0.3); m.position.set(k % 2 ? 0.14 : -0.14, 1.08, k < 2 ? 0.2 : -0.16); g.add(m); }); K.add(g);
    const z0 = Z1 + 2.5, n = K.npc({ x: i ? 0.95 : -0.95, z: Z2 - 1.9, ry: PI, y: 0, name: C.who, look: { ...UNIFORM(K), ...(i ? { hair: 'sidepart', bottom: 'bot_chinos' } : { acc: 'acc_kerchief' }) }, r: 1.3, act: () => talk() }); n.anim = 'stand'; let state = 'wait', cz = z0 + 0.8, zone = null;
    const talk = () => {
      if (phase !== 'cruise') return A.say(C.who, tx('Please find your seat. The arrows will take you there.', 'אפשר לגשת למושב. החצים יובילו אתכם.')); hold = 1;
      const free = f.cls === 'biz' && !gift.done, buy = () => { close(); A.G.openPlace({ id: 'air_cart' + i, type: 'food', menu: C.menu, name: tx(`${C.who.en}'s cart`, `העגלה של ${C.who.he}`), icon: C.icon, hours: null }); hold = 1; };
      A.openPanel({ title: L(C.who), icon: 'food', onClose: () => { hold = 0; }, body: h('div', { class: 'dialog', 'data-cart': i }, h('p', {}, L(C.ask)), free ? h('p', { class: 'good' }, T('In business class the first meal is on us!', 'במחלקת עסקים הארוחה הראשונה עלינו!')) : null, h('div', { class: 'row' }, free ? h('button', { class: 'btn primary', onclick: () => { gift.done = true; close(); A.changeNeeds({ hunger: 45, fun: 6, energy: 15 }); A.toast(T('A hot meal and fresh juice. Bon appétit!', 'ארוחה חמה ומיץ טרי. בתיאבון!'), 'good'); } }, icon('food'), T('A free hot meal', 'ארוחה חמה חינם')) : null, h('button', { class: `btn ${free ? '' : 'primary'}`, 'data-yes': 1, onclick: buy }, icon('cart'), T('Yes, show me the cart', 'כן, מה יש בעגלה?')), h('button', { class: 'btn ghost', onclick: () => { close(); go(); } }, T('No, thank you', 'לא, תודה')))) });
    };
    const go = () => { if (state !== 'stop') return; state = 'on'; zone.active = false; K.walk(n, [[0, Z2 - 3.2]], { speed: 1.1, done: () => { state = 'end'; } }); };
    zone = K.zone(0, M[1] + 1.0, 1.7, tx(`Buy from ${C.who.en}'s cart`, `לקנות מהעגלה של ${C.who.he}`), talk); zone.active = false;
    let near = 0; K.tick((dt, t) => {
      g.visible = cab.visible && state !== 'wait' && state !== 'home'; if (n.path || state === 'end') cz = n.z + 0.78; g.position.set(0, 0, cz); if (hold && !document.querySelector('.panel')) hold = 0;
      if (phase === 'landing' && state !== 'home') { state = 'home'; zone.active = false; n.path = null; n.x = i ? 0.95 : -0.95; n.z = Z2 - 1.9; n.home = n.ry = PI; n.c.root.position.set(RX + n.x, 0, n.z); n.anim = 'stand'; return; }
      if (phase === 'cruise' && state === 'wait' && t - t0 > C.at) { state = 'come'; n.anim = null; n.x = 0; n.z = z0; K.walk(n, [[0, z0 + 0.1], [0, M[1] + 0.1 - 0.78]], { speed: 1.5, done: () => { state = 'stop'; near = 0; n.home = M[3] * PI / 2; zone.active = true; n.c.wave = 1; } }); }
      if (state === 'stop') { const seat = A.player.seat && Math.abs(A.player.pos.z - M[1]) < 1.6; near += dt; if (!n.asked && seat && !hold && near > 0.6) { n.asked = 1; talk(); } else if (near > 16 && !hold) go(); }
    });
  });
  K.zone(0, Z2 - 1.2, 1.2, tx('Knock on the cockpit door', 'לדפוק בדלת הטייסים'), () => A.say(tx('Captain', 'הקפטן'), tx(`Hello! We are flying to ${dest.name.en}. Clear skies all the way.`, `שלום! אנחנו טסים אל ${dest.name.he}. שמיים בהירים כל הדרך.`)));
  void REGIONS;
}
