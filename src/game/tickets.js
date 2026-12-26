// Flights: destinations, the live departure board, buying a ticket and the boarding pass.
import { st, markDirty, pay } from '../core/state.js';
import { L } from '../core/i18n.js';
import { clock } from '../core/time.js';
import { h, toast, openPanel, closePanel, icon } from '../ui/dom.js';
import { passportBook } from '../ui/passport.js';
import { REGIONS, WORLDS } from '../world/regions/index.js';

const T = (en, he) => L({ en, he });
export const HOME = { id: 'airport', name: { en: 'Lumora city', he: 'העיר לומורה' }, icon: 'home', price: 0, time: 40, colors: ['#7c5cff', '#ff8fd8'], about: { en: 'Fly back home. The way back is already included in the ticket you came with.', he: 'טסים בחזרה הביתה. הדרך חזרה כבר כלולה בכרטיס שאיתו הגעת.' } };
// the flight home is part of the ticket that brought you here; only the big seat costs extra
export const fareOf = (d, cls = 'eco') => (d.price ? Math.round(d.price * CLASSES.find((c) => c.id === cls).k) : cls === 'biz' ? 120 : 0);
export const fareText = (n) => (n ? `${n} ₪` : T('Included', 'כלול'));
export const destinations = (from) => [...(from === 'airport' ? [] : [HOME]), ...WORLDS.filter((w) => w.id !== from)];
export const destOf = (id) => (id === 'airport' ? HOME : REGIONS[id]);
export const gateOf = (id) => 1 + destinations('airport').findIndex((d) => d.id === id);
// departures leave every 20 game minutes, one gate after another
export function board(from = 'airport') {
  const now = Math.floor(st().time.minutes), list = destinations(from);
  return list.map((d, i) => { const step = list.length * 10, next = Math.ceil((now + 6 - i * 10) / step) * step + i * 10, left = next - now; const m = next % 1440; return { d, gate: i + 1, left, time: `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`, status: left <= 12 ? 'boarding' : left <= 24 ? 'soon' : 'ontime' }; });
}
export const STATUS = { boarding: { en: 'Boarding', he: 'עולים למטוס' }, soon: { en: 'Go to gate', he: 'לגשת לשער' }, ontime: { en: 'On time', he: 'בזמן' } };
export const CLASSES = [{ id: 'eco', k: 1, name: { en: 'Economy', he: 'תיירים' }, perk: { en: 'A window seat and a snack', he: 'מושב ליד החלון וחטיף' } }, { id: 'biz', k: 2, name: { en: 'Business', he: 'עסקים' }, perk: { en: 'A big seat in front, a hot meal and priority boarding', he: 'מושב גדול מקדימה, ארוחה חמה ועלייה ראשונה' } }];
export const BAGS = [0xff5c9d, 0x3a86ff, 0xffb020, 0x2fbf7a, 0x9b6bff, 0x20263a];
export const ticket = () => st().flight || null;

// what the clerk behind the desk says
const says = (text) => h('div', { class: 'fly-says' }, h('i', {}, icon('chat')), h('p', {}, text));
export function openCheckin(from, onDone, dest = null, clerk = false) {
  const have = ticket();
  if (have && have.from === from) return openPass(from, onDone, clerk);
  let pick = destOf(dest) ? dest : destinations(from)[0].id, cls = 'eco';
  const body = h('div', { class: 'fly' });
  const render = () => {
    body.innerHTML = ''; if (clerk) body.append(says(T('Hello and welcome to Lumora Air! Where would you like to fly today?', 'שלום וברוכים הבאים ללומורה אייר! לאן טסים היום?'))); const d = destOf(pick), rows = board(from), price = fareOf(d, cls);
    body.append(h('div', { class: 'fly-dests' }, rows.map((r) => h('button', { class: `fly-dest ${r.d.id === pick ? 'on' : ''}`, 'data-dest': r.d.id, style: { '--c1': r.d.colors[0], '--c2': r.d.colors[1] }, onclick: () => { pick = r.d.id; render(); } }, h('span', { class: 'fd-ic' }, icon(r.d.icon)), h('b', {}, L(r.d.name)), h('small', {}, `${r.time} · ${T('Gate', 'שער')} ${r.gate}`), h('em', {}, fareText(fareOf(r.d)))))),
      h('p', { class: 'fly-about' }, L(d.about), d.price ? h('b', { class: 'fly-round' }, T(' The ticket includes the flight back home.', ' הכרטיס כולל גם את הטיסה חזרה הביתה.')) : null),
      h('div', { class: 'fly-cls' }, CLASSES.map((c) => h('button', { class: `fly-c ${c.id === cls ? 'on' : ''}`, onclick: () => { cls = c.id; render(); } }, h('b', {}, L(c.name)), h('small', {}, L(c.perk)), h('em', {}, fareText(fareOf(d, c.id)))))),
      h('div', { class: 'fly-bags' }, h('b', {}, icon('suitcase'), T('Your suitcase', 'המזוודה שלך')), BAGS.map((c) => h('button', { class: (st().suitcase || BAGS[0]) === c ? 'on' : '', 'data-bag': c, 'aria-label': T('Suitcase colour', 'צבע המזוודה'), style: { '--c': '#' + c.toString(16).padStart(6, '0') }, onclick: () => { st().suitcase = c; markDirty(); render(); } })), h('small', {}, T('We load it on the plane. After landing you collect it from the carousel.', 'אנחנו מעלים אותה למטוס. אחרי הנחיתה אוספים אותה מהמסוע.'))),
      h('button', { class: 'btn primary fly-buy', onclick: () => {
        if (price && !pay(price, T('Flight ticket', 'כרטיס טיסה'))) return toast(T('Not enough money for this flight', 'אין מספיק כסף לטיסה הזאת'), 'bad');
        const r = board(from).find((x) => x.d.id === pick), row = cls === 'biz' ? 1 + Math.floor(Math.random() * 2) : 4 + Math.floor(Math.random() * 5);
        st().flight = { from, to: pick, cls, bag: st().suitcase || BAGS[0], paid: price, step: 0, gate: r.gate, time: r.time, seat: row + 'ABCD'[Math.random() < 0.5 ? 0 : 3] }; markDirty(); onDone?.('bought', st().flight); openPass(from, onDone, clerk);
      } }, price ? `${T('Buy ticket', 'קניית כרטיס')} · ${price} ₪` : T('Take the ticket home', 'לקחת את הכרטיס הביתה')));
  };
  render(); openPanel({ title: T('Flight tickets', 'כרטיסי טיסה'), icon: 'plane', wide: true, cls: 'fly-panel', body });
}
export function openPass(from, onDone, clerk = false) {
  const f = ticket(); if (!f) return openCheckin(from, onDone); const d = destOf(f.to), s = st();
  openPanel({ title: T('Boarding pass', 'כרטיס עלייה למטוס'), icon: 'plane', cls: 'fly-panel', body: h('div', {}, clerk ? says(T('Here is your ticket. Have a wonderful flight!', 'הנה הכרטיס שלך. טיסה נעימה!')) : null, h('div', { class: 'bpass', style: { '--c1': d.colors[0], '--c2': d.colors[1] } },
    h('div', { class: 'bp-top' }, icon('plane'), h('b', {}, 'LUMORA AIR'), h('span', {}, L(CLASSES.find((c) => c.id === f.cls).name))),
    h('div', { class: 'bp-mid' }, h('span', {}, L(destOf(f.from).name)), icon('plane'), h('span', {}, L(d.name))),
    h('div', { class: 'bp-row' }, [[T('Passenger', 'נוסע/ת'), s.profile.charName], [T('Gate', 'שער'), f.gate], [T('Seat', 'מושב'), f.seat], [T('Time', 'שעה'), f.time]].map(([a, b]) => h('div', {}, h('small', {}, a), h('b', {}, String(b))))), h('div', { class: 'bp-bar' })),
  h('p', { class: 'fly-about' }, [T('Next: passport control', 'השלב הבא: ביקורת דרכונים'), T('Next: the security check', 'השלב הבא: הבידוק הביטחוני'), T(`Walk to gate ${f.gate} and join the queue`, `הולכים לשער ${f.gate} ונכנסים לתור`)][Math.min(2, f.step || 0)]),
  h('div', { class: 'row' }, h('button', { class: 'btn primary', onclick: closePanel }, T('Great!', 'מעולה!')), h('button', { class: 'btn', 'data-mypass': 1, onclick: () => openPassport() }, icon('user'), T('My passport', 'הדרכון שלי')), h('button', { class: 'btn', onclick: () => { const r = f.paid ?? fareOf(d, f.cls); s.money += r; s.flight = null; markDirty(); toast(T('Ticket cancelled, money returned', 'הכרטיס בוטל והכסף הוחזר'), 'good'); openCheckin(from, onDone); } }, T('Change ticket', 'החלפת כרטיס')))) });
}
export const openPassport = () => openPanel({ title: T('My passport', 'הדרכון שלי'), icon: 'user', wide: true, cls: 'fly-panel', body: h('div', { class: 'dialog' }, passportBook().el) });
