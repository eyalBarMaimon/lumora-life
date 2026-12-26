// Coral Bay Resort: booking a room, the elevator, and everything you can do on the hotel floors.
import * as THREE from 'three';
import { st, pay, priceNow, setShop, addXP, changeNeeds, markDirty, addNews } from '../core/state.js';
import { L } from '../core/i18n.js';
import { clock } from '../core/time.js';
import { bus } from '../core/events.js';
import { h, icon, toast, openPanel, closePanel, panelOpen } from '../ui/dom.js';
import { input } from './player.js';
import { placeById, FOOD_MENUS } from '../world/data.js';
import { foodCatalog } from '../ui/shops.js';
import { openWardrobe } from '../ui/places.js';
import { joinShow } from '../ui/festplay.js';
import { buildFood } from '../world/foods3d.js';
import { SHOWS } from './festdata.js';
import { MOVES } from './classdata.js';
import { TIERS, HFLOORS, DAY_PASS, BREAKFAST, breakfastOpen, showOn, showTonight } from './hoteldata.js';
import { GYM, JAC, SEAT, pedal } from '../world/hotelfloors.js';

const PI = Math.PI, tx = (en, he) => L({ en, he });
const NEW = () => ({ room: null, tier: null, until: 0, pass: -1, day: -1, did: [] });
// the city hotel, and the hotels abroad (inn: true) with a book of their own
export const isHotel = (p) => p?.id === 'hotel' || !!p?.inn;
export const bookOf = (id) => { const s = st(); return id === 'hotel' ? (s.hotel ||= NEW()) : ((s.inns ||= {})[id] ||= NEW()); };
export const guestOf = (id) => { const q = bookOf(id); return !!q.room && st().time.minutes < q.until; };
// the key works until 11:00 in the morning after the night you paid for
const checkout = (from) => { const d = Math.floor(from / 1440), hr = (from % 1440) / 60; return (d + (hr < 5 ? 0 : 1)) * 1440 + 11 * 60; };
export const yogaPose = (t) => MOVES.yoga[Math.floor(t / 4) % MOVES.yoga.length].pose;
export const liftPose = (t) => { const k = (Math.sin(t * 2.2) + 1) / 2; return { s: [-0.12, -0.12, 0.2, 0.2, -1.1 - k * 1.9, -1.1 - k * 1.9, -1.5 + k * 1.4, -1.5 + k * 1.4, 0.1, 0.1] }; };

export function createHotel({ player, cam, getInterior, getPlace, switchView, rideTo, isWorking, ctx }) {
  const base = () => { const p = getPlace(), b = placeById[p?.building] || p; return isHotel(b) ? b : null; }, B = () => base() || placeById.hotel, H = () => bookOf(B().id), isGuest = () => guestOf(B().id);
  const nightsLeft = () => { const q = H(); return isGuest() ? Math.max(1, Math.ceil((q.until - st().time.minutes) / 1440)) : 0; };
  let doing = null, tt = 0;
  const name = (en, he) => ({ en: `${B().name.en} · ${en}`, he: `${B().name.he} · ${he}` });
  function view(f) { const F = HFLOORS[f], b = B(); return f === 0 ? { ...b, building: b.id } : { ...b, type: 'hotelfloor', id: `${b.id}@${f}`, building: b.id, floor: f, view: F.view, tier: F.tier, name: name(F.name.en, F.name.he) }; }
  function roomView(b = B()) { const q = bookOf(b.id), name = (en, he) => ({ en: `${b.name.en} · ${en}`, he: `${b.name.he} · ${he}` }); return { ...b, type: 'hotelfloor', id: `${b.id}#${q.room}`, building: b.id, floor: TIERS[q.tier].floor, view: 'room', tier: q.tier, name: name(`Room ${q.room}`, `חדר ${q.room}`) }; }
  const floorNow = () => { const p = getPlace(); return p?.building === B().id ? p.floor || 0 : 0; };

  // ---------- the elevator
  function openLift() {
    if (isWorking()) return toast(tx('Finish your shift first', 'קודם מסיימים את המשמרת'), 'bad');
    const cur = floorNow(), q = H();
    openPanel({ title: tx('Elevator', 'מעלית'), icon: 'hotel', body: h('div', { class: 'lift-panel' }, [...HFLOORS].reverse().map((F) => {
      const mine = isGuest() && F.tier === q.tier;
      return h('button', { class: `lift-floor ${F.f === cur ? 'here' : ''} ${mine ? 'mine' : ''}`, 'data-floor': F.f, disabled: F.f === cur, onclick: () => go(F.f) }, h('b', {}, F.f === 0 ? tx('L', 'ל') : String(F.f)), h('span', {}, h('strong', {}, L(F.name)), h('br', {}), mine ? tx(`Your room: ${q.room} ★`, `החדר שלך: ${q.room} ★`) : L(F.sub)));
    })) });
  }
  function go(f) {
    if ((f === 2 || f === 3) && !isGuest() && H().pass !== clock().day) {
      return openPanel({ title: tx('Day pass', 'כרטיס יומי'), icon: 'ticket', body: h('div', { class: 'home-offer' }, h('p', {}, tx('The gym, spa and pools are free for hotel guests. Visitors can buy a day pass that covers both floors until midnight.', 'חדר הכושר, הספא והבריכות חינם לאורחי המלון. מבקרים יכולים לקנות כרטיס יומי לשתי הקומות, עד חצות.')),
        h('div', { class: 'row' }, h('button', { class: 'btn primary hotel-pass', onclick: () => { if (!pay(DAY_PASS, tx('Hotel day pass', 'כרטיס יומי למלון'))) return toast(tx('Not enough money', 'אין מספיק כסף'), 'bad'); H().pass = clock().day; markDirty(); rideTo(B(), f, 'elevator'); } }, `💰 ${priceNow(DAY_PASS)}`), h('button', { class: 'btn ghost', onclick: closePanel }, tx('Not now', 'לא עכשיו')))) });
    }
    rideTo(B(), f, 'elevator');
  }

  // ---------- the reception desk: rooms
  function book(tier) {
    const T = TIERS[tier], q = H(), again = isGuest() && q.tier === tier;
    if (!pay(T.price, `${L(T.name)} · ${L(B().name)}`)) return toast(tx('Not enough money', 'אין מספיק כסף'), 'bad');
    if (again) q.until += 1440;
    else { q.tier = tier; q.room = T.rooms[Math.floor(Math.random() * 4)]; q.until = checkout(st().time.minutes); }
    markDirty(); closePanel(); bus.emit('hotelBooked', { tier });
    toast(again ? tx('One more night added. Enjoy!', 'נוסף עוד לילה. תיהנו!') : tx(`Your room is ${q.room}, floor ${T.floor}. The key works until 11:00.`, `החדר שלך: ${q.room}, קומה ${T.floor}. המפתח עובד עד 11:00.`), 'good', 6000);
    if (!again) { addXP(15); addNews({ key: 'hotel' + q.until, icon: '🏨', title: { en: `Checked in: ${T.name.en} ${q.room}`, he: `צ׳ק־אין: ${T.name.he} ${q.room}` }, body: { en: 'Breakfast 07:00–11:00, pools, gym and the evening show are waiting.', he: 'ארוחת בוקר 07:00–11:00, בריכות, חדר כושר ומופע ערב מחכים לך.' } }); }
  }
  function desk() {
    const q = H(), g = isGuest();
    return h('div', { class: 'hotel-desk' },
      g && h('div', { class: 'quest hotel-key' }, h('b', {}, icon('key'), ' ', tx(`Your room: ${q.room}`, `החדר שלך: ${q.room}`)), h('p', {}, tx(`Floor ${TIERS[q.tier].floor} · ${nightsLeft()} night(s) · check-out at 11:00`, `קומה ${TIERS[q.tier].floor} · לילות שנותרו: ${nightsLeft()} · צ׳ק־אאוט ב־11:00`))),
      h('div', { class: 'hotel-rooms' }, Object.entries(TIERS).map(([id, T]) => h('div', { class: `hotel-room t-${id}`, style: { '--c': '#' + T.bed.toString(16).padStart(6, '0') } }, h('i', {}, icon(T.icon)), h('b', {}, B().inn && id === 'sea' ? tx('Room with a view', 'חדר עם נוף') : L(T.name)), h('p', {}, B().inn && id === 'sea' ? tx('Bigger, with wide windows over the whole place.', 'גדול יותר, עם חלונות רחבים אל כל הנוף.') : L(T.text)), h('button', { class: 'btn small primary', 'data-tier': id, onclick: () => book(id) }, `💰 ${priceNow(T.price)} · `, g && q.tier === id ? tx('one more night', 'עוד לילה') : tx('book a night', 'להזמין לילה'))))),
      h('p', { class: 'hint' }, tx('Every room includes breakfast, the pools, the gym and the spa.', 'כל חדר כולל ארוחת בוקר, בריכות, חדר כושר וספא.')));
  }

  // ---------- things to do. The reward comes at the end; getting up early ends it without one
  function start(id, spot, sec, text, done) {
    if (doing) return; player.sitAt(spot); player.seat.hotel = id;
    doing = { id, seat: player.seat, t: 0, sec, done, place: getPlace()?.id }; if (text) toast(text, 'info', 2600);
  }
  function reward(id, needs, xp, text) {
    const q = H(), d = clock().day; if (q.day !== d) { q.day = d; q.did = []; }
    changeNeeds(needs); if (!q.did.includes(id)) { q.did.push(id); addXP(xp); } markDirty(); toast(text, 'good'); bus.emit('hotelFun', { id });
  }
  const stand = (x, z, rot = 0) => { const it = getInterior(); if (it) player.teleport(it.IX + x, it.IZ + z, rot); };
  function act(id, data) {
    const it = getInterior(); if (!it || doing || !input.enabled) return; const X = it.IX, Z = it.IZ, q = H();
    if (id === 'tread') return start(id, { x: X + GYM.tread[1][0], z: Z + GYM.tread[1][1], rot: 0, y: 0.2, anim: 'ground', walk: 1.75 }, 9, tx('Running!', 'רצים!'), () => { stand(-8.2, -5.0); reward(id, { energy: -8, fun: 10 }, 12, tx('Great run!', 'ריצה מעולה!')); });
    if (id === 'bike') return start(id, { x: X + GYM.bike[1][0], z: Z + GYM.bike[1][1] - 0.24, rot: 0, y: 0.42, anim: 'pose', move: pedal }, 9, tx('Pedal!', 'מדוושים!'), () => { stand(-8.6, -1.3); reward(id, { energy: -7, fun: 10 }, 12, tx('Strong legs!', 'איזה רגליים חזקות!')); });
    if (id === 'bar') { const bar = new THREE.Group(), cy = (r, l, c, x) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, 20).rotateZ(PI / 2), new THREE.MeshStandardMaterial({ color: c, roughness: 0.4 })); m.position.x = x; bar.add(m); }; cy(0.022, 1.7, 0xdfe3ec, 0); for (const s of [-1, 1]) { cy(0.2, 0.08, 0xff5c7a, s * 0.68); cy(0.14, 0.08, 0x3fa9f5, s * 0.78); } it.group.add(bar);
      start(id, { x: X + GYM.bar[0], z: Z + GYM.bar[1], rot: 0, y: 0.05, anim: 'pose', move: liftPose }, 9, tx('Lift!', 'מרימים!'), () => { stand(GYM.bar[0], GYM.bar[1] + 0.8); reward(id, { energy: -9, fun: 9 }, 12, tx('So strong!', 'איזה כוח!')); }); doing.frame = (t) => { const k = (Math.sin(t * 2.2) + 1) / 2; bar.position.set(GYM.bar[0], 1.0 + k * 0.62, GYM.bar[1] + 0.36 - k * 0.24); }; doing.end = () => { it.group.remove(bar); bar.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }); }; doing.frame(0); return; }
    if (id === 'yoga') return start(id, { x: X + GYM.yoga[1][0], z: Z + GYM.yoga[1][1], rot: PI, y: 0.04, anim: 'pose', move: yogaPose }, 16, tx('Breathe in… and out…', 'נושמים פנימה… והחוצה…'), () => { stand(-7.2, 5.9); reward(id, { energy: 6, fun: 12 }, 12, tx('Calm and flexible', 'רגועים וגמישים')); });
    if (id === 'massage') { if (!pay(40, tx('Massage', 'עיסוי'))) return toast(tx('Not enough money', 'אין מספיק כסף'), 'bad'); return start(id, { x: X + 6.6, z: Z - 7.12, rot: 0, y: 0.8, lie: true, asleep: true }, 10, tx('Aaah… so relaxing', 'אההה… איזה כיף'), () => { stand(6.6, -5.2); reward(id, { energy: 40, fun: 20 }, 15, tx('You feel brand new!', 'מרגישים כמו חדשים!')); }); }
    if (id === 'sauna') return start(id, { x: X + 11.9, z: Z + 4.4, rot: -PI / 2, y: 0, seatY: 0.5 }, 9, tx('Nice and hot…', 'חם ונעים…'), () => { stand(10.4, 4.4); reward(id, { energy: 15, fun: 8 }, 10, tx('Warm and relaxed', 'חמים ורגועים')); });
    if (id === 'jacuzzi') { const c = data.x != null ? data : JAC, own = data.x != null; return start(id, { x: X + c.x - (own ? 0 : 0.4), z: Z + c.z + (own ? 0 : 0.2), rot: own ? 1.0 : 0.5, y: -0.16, seatY: 0.5 }, 10, tx('Bubbles!', 'בועות!'), () => { stand(own ? c.x + 2.1 : c.x - 2.4, own ? c.z + 1.2 : c.z + 1.6); reward(id, { energy: 25, fun: 20 }, 12, tx('So relaxing!', 'איזה פינוק!')); }); }
    if (id === 'lounger') return start(id, { x: X - 5.2, z: Z + 6.6, rot: PI, y: -0.05, seatY: 0.5 }, 9, null, () => { stand(-5.2, 5.0); reward(id, { energy: 18, fun: 8 }, 8, tx('Rested', 'נחנו היטב')); });
    if (id === 'bar_pool') return shop(tx('Pool bar', 'בר הבריכה'), 'gelato');
    if (id === 'buffet') return buffet();
    if (id === 'show') return showSeat(X, Z);
    if (id === 'door') { if (isGuest() && q.room === data.no) return switchView(roomView()); return toast(tx(`Room ${data.no} is locked. Book a room at the reception in the lobby.`, `חדר ${data.no} נעול. אפשר להזמין חדר בקבלה שבלובי.`), 'bad'); }
    if (id === 'sleep') return openPanel({ title: tx('Bed', 'מיטה'), icon: 'bed', body: h('div', { class: 'home-offer' }, h('p', {}, tx('A soft hotel bed. Sleep until morning, or take a short nap.', 'מיטת מלון רכה. אפשר לישון עד הבוקר, או לנמנם קצת.')), h('div', { class: 'row' }, h('button', { class: 'btn primary hotel-sleep', onclick: () => { closePanel(); ctx().sleep(); } }, tx('Sleep until morning', 'לישון עד הבוקר')), h('button', { class: 'btn', onclick: () => { closePanel(); ctx().rest(60, 25); } }, tx('Nap', 'לנמנם')))) });
    if (id === 'wardrobe') return openWardrobe(ctx(), tx('Wardrobe', 'ארון בגדים'));
    if (id === 'tv') return start(id, { x: X + data.x, z: Z + data.z, rot: data.rot, y: 0, seatY: 0.5 }, 9, tx('Movie time!', 'זמן סרט!'), () => { stand(data.x + 1.2, data.z, data.rot); reward(id, { energy: 6, fun: 18 }, 6, tx('What a film!', 'איזה סרט!')); });
    if (id === 'bath') return start(id, { x: X + data.x, z: Z + data.z + 0.25, rot: PI, y: -0.18, seatY: 0.5 }, 9, tx('Bubbles everywhere!', 'קצף בכל מקום!'), () => { stand(data.x - 1.2, data.z); reward(id, { energy: 15, fun: 12 }, 8, tx('Clean and fresh', 'נקיים ורעננים')); });
    if (id === 'service') return service();
  }
  function shop(title, menu) { setShop(B().id); openPanel({ title, icon: 'food', wide: true, body: foodCatalog({ ...B(), line: `${B().id}_${menu === 'gelato' ? 'pool' : B().inn ? 'buffet' : 'rest'}` }, menu) }); }
  function buffet() {
    if (!breakfastOpen(clock())) return shop(tx('Restaurant', 'מסעדה'), 'cafe');
    const free = isGuest(); if (!free && !pay(BREAKFAST, tx('Breakfast buffet', 'מזנון ארוחת בוקר'))) return toast(tx('Not enough money', 'אין מספיק כסף'), 'bad');
    const it = getInterior(), plate = buildFood('pancakes'); if (plate) { plate.scale.setScalar(0.26); plate.position.set(SEAT.eat[0], 0.8, SEAT.eat[1] - 0.72); it.group.add(plate); }
    start('buffet', { x: it.IX + SEAT.eat[0], z: it.IZ + SEAT.eat[1], rot: SEAT.eat[2], y: 0, seatY: 0.5, anim: 'sit' }, 7, free ? tx('Breakfast is on the hotel. Enjoy!', 'ארוחת הבוקר על חשבון המלון. בתיאבון!') : tx('Enjoy your meal!', 'בתיאבון!'), () => { stand(SEAT.eat[0], SEAT.eat[1] + 0.9); reward('buffet', { hunger: 70, energy: 15, fun: 10 }, 10, tx('Delicious breakfast!', 'איזו ארוחת בוקר טעימה!')); bus.emit('ate', { id: 'pancakes', place: 'hotel' }); });
    if (doing) doing.end = () => { if (plate) it.group.remove(plate); };
  }
  function showSeat(X, Z) {
    const c = clock(), on = showOn(c), S = SHOWS[showTonight(c)];
    start('show', { x: X + SEAT.show[0], z: Z + SEAT.show[1], rot: PI, y: 0, seatY: 0.5 }, on ? 14 : 6, on ? tx(`On stage: ${S.name.en}`, `על הבמה: ${S.name.he}`) : tx(`Tonight at 20:00: ${S.name.en}`, `הערב ב־20:00: ${S.name.he}`), () => {
      if (!on) return; reward('show', { fun: 35, energy: 5 }, 20, tx('What a show!', 'איזה מופע!'));
      openPanel({ title: L(S.name), icon: S.icon, body: h('div', { class: 'home-offer' }, h('p', {}, tx('The artists invite you on stage. Want to join in?', 'האמנים מזמינים אותך לבמה. רוצה להשתתף?')), h('div', { class: 'row' }, h('button', { class: 'btn primary', onclick: () => { closePanel(); joinShow(showTonight(c)); } }, tx('Yes!', 'כן!')), h('button', { class: 'btn ghost', onclick: closePanel }, tx('Just watching', 'רק לצפות')))) });
    });
    cam.yaw = 0; cam.pitch = 0.42;
  }
  function service() {
    const fee = H().tier === 'royal' ? 0 : 3, pick = [['pizza', 'margherita'], ['pizza', 'tomato_pasta'], ['burger', 'burger'], ['cafe', 'pancakes'], ['cafe', 'cheesecake'], ['gelato', 'vanilla']].map(([m, id]) => FOOD_MENUS[m].find((x) => x.id === id)).filter(Boolean);
    openPanel({ title: tx('Room service', 'שירות חדרים'), icon: 'bell', body: h('div', {}, h('p', { class: 'hint' }, fee ? tx(`Delivery to the room: ${fee}`, `משלוח לחדר: ${fee} ₪`) : tx('Free delivery for the royal suite', 'משלוח חינם לסוויטה המלכותית')), h('div', { class: 'hotel-menu' }, pick.map((it) => h('button', { class: 'btn', 'data-food': it.id, onclick: () => order(it, fee) }, `${it.icon} ${L(it.name)} · 💰 ${it.price + fee}`)))) });
  }
  function order(f, fee) {
    if (!pay(f.price + fee, L(f.name))) return toast(tx('Not enough money', 'אין מספיק כסף'), 'bad');
    closePanel(); toast(tx('On its way to your room…', 'בדרך לחדר שלך…'), 'info'); const it = getInterior(), P = it.hotelParts; if (!P) return changeNeeds(f);
    P.busy?.(); let gone = false, t = 0; const m = buildFood(f.id); if (m) { m.scale.setScalar(0.24); m.position.y = 0.86; P.trolley.add(m); }
    P.busy = () => { gone = true; if (m) P.trolley.remove(m); P.trolley.visible = false; P.lid.visible = true; P.lid.position.y = 0.85; P.step = null; changeNeeds(f); P.busy = null; };
    P.step = (dt) => { t += dt; if (gone) return; if (t > 2) { P.trolley.visible = true; P.trolley.position.z = Math.max(3, 8.6 - (t - 2) * 2.4); } if (t > 5) { P.lid.position.y = 0.85 + Math.min(1, t - 5) * 0.6; P.lid.visible = t < 6.2; } if (t > 9) { P.busy(); addXP(3); toast(tx('Yummy!', 'טעים!'), 'good'); bus.emit('ate', { id: f.id, place: 'hotel' }); } };
  }

  // leaving through the door of an upper floor: a room opens to its corridor, a corridor to the elevator
  function exit() { const p = getPlace(); if (p?.type !== 'hotelfloor') return false; if (p.view === 'room') switchView(view(p.floor), 'class:door' + H().room); else openLift(); return true; }
  function stop() { if (!doing) return; const d = doing; doing = null; d.end?.(); }
  function update(dt) {
    const it = getInterior(), p = getPlace(); if (!it || !base()) { if (doing) stop(); return; }
    it.hotelParts?.step?.(dt);
    if (doing) { const d = doing; if (player.seat !== d.seat || p.id !== d.place) stop(); else { d.t += dt; if (d.seat.move) d.seat.pose = d.seat.move(d.t); d.frame?.(d.t); if (d.t >= d.sec) { stop(); player.seat = null; d.done?.(); } } }
    if ((tt += dt) < 1) return; tt = 0;
    if (p.view === 'room' && !isGuest() && input.enabled && !panelOpen() && !doing) { toast(tx('It is 11:00: check-out time. Hope to see you again!', 'השעה 11:00: זמן צ׳ק־אאוט. נתראה בפעם הבאה!'), 'info', 5000); switchView(view(0)); }
    else if ((p.view === 'gym' || p.view === 'pool') && !isGuest() && H().pass !== clock().day && input.enabled && !doing) { toast(tx('Your day pass has ended', 'הכרטיס היומי הסתיים'), 'info', 4000); switchView(view(0)); }
  }
  // where you sleep abroad: the hotel of this world where a room waits for you
  const myInn = (places) => (places || []).find((p) => (p.inn && guestOf(p.id)) || (p.type === 'resort' && st().stay?.id === p.id && st().time.minutes < st().stay.until)) || null;
  return { view, act, openLift, desk, exit, update, isGuest, myInn, roomOf: (p) => (p.inn ? roomView(p) : p), get doing() { return doing?.id || null; }, opts: () => ({ hotel: act, myRoom: () => (isGuest() ? H().room : null), yogaPose }) };
}

