// The gala evening of a film: the personal invitation, the dress code, the wardrobe of the stars, the limousine and the interview.
import * as THREE from 'three';
import { st, markDirty, addNews } from '../core/state.js';
import { clock } from '../core/time.js';
import { bus } from '../core/events.js';
import { L } from '../core/i18n.js';
import { h, icon, openPanel, closePanel, panelOpen, toast } from '../ui/dom.js';
import { photo } from '../ui/thumbs.js';
import { clothById } from '../world/data.js';
import { normalizeLook } from '../world/character.js';
import { toon, basic, createBatch } from '../world/mats.js';
import * as F from '../world/furniture.js';
import { filmById } from '../film/films.js';
import { POSTERS } from '../film/posters.js';
import { movies, filmDay, PREMIERE } from './citydays.js';
const tx = (en, he) => ({ en, he }), T = (en, he) => L({ en, he }), P = F.P, PI = Math.PI;
export const INVITE_AHEAD = 3;
const WD = [tx('Sunday', 'יום ראשון'), tx('Monday', 'יום שני'), tx('Tuesday', 'יום שלישי'), tx('Wednesday', 'יום רביעי'), tx('Thursday', 'יום חמישי'), tx('Friday', 'יום שישי'), tx('Saturday', 'יום שבת')];

// ---------- the dress code: evening clothes, matching shoes, and one detail in the colours of the film ----------
const hsl = {}, C = new THREE.Color(), tone = (c) => { C.setHex(c).getHSL(hsl); return hsl; };
const isGold = (c) => { const q = tone(c); return q.s > 0.35 && q.l > 0.28 && q.h > 0.08 && q.h < 0.17; }, isBlack = (c) => tone(c).l < 0.17, isWhite = (c) => tone(c).l > 0.86, isBlue = (c) => { const q = tone(c); return q.s > 0.2 && q.l > 0.14 && q.h > 0.45 && q.h < 0.7; };
export const CODE = {
  agent: { name: tx('Black Tie', 'ערב בשחור וזהב'), accent: tx('Something black or gold, like a real secret agent', 'פריט שחור או זהוב, כמו של סוכנים חשאיים'), ok: (c) => isBlack(c) || isGold(c), sw: ['#17171d', '#d9a92f', '#ffffff'] },
  ducks: { name: tx('Golden Evening', 'ערב זהוב'), accent: tx('Something yellow or gold, in honour of the ducks', 'פריט צהוב או זהוב, לכבוד הברווזים'), ok: isGold, sw: ['#ffd42e', '#d9a92f', '#2b2350'] },
  summer: { name: tx('Sea Elegance', 'אלגנטי בצבעי הים'), accent: tx('Something white or blue, like the sea and the sand', 'פריט לבן או כחול, כמו הים והגלים'), ok: (c) => isWhite(c) || isBlue(c), sw: ['#ffffff', '#5bb8e8', '#1d3557'] },
};
const GOWN = ['gown', 'minidress', 'maxi', 'tutudress'], CASUAL_B = ['shorts', 'joggers', 'cargo', 'leggings', 'overalls', 'mini'], CASUAL_S = ['sneaker', 'hightop', 'flip', 'slipper', 'sandal'], CASUAL_X = ['cap', 'beanie', 'bucket', 'headphones', 'party', 'cowboy', 'catears', 'bunnyears', 'bandana', 'backpack', 'fannypack', 'bearpack'];
export function dressCheck(look, id) {
  const w = (k) => clothById[look?.[k]] || null, top = w('top'), coat = w('coat'), bot = w('bottom'), shoes = w('shoes'), code = CODE[id] || CODE.agent, worn = Object.values(look || {}).map((q) => (typeof q === 'string' ? clothById[q] : null)).filter(Boolean);
  const gown = GOWN.includes(top?.style), suit = (coat?.style === 'blazer' || look?.coat === 'coat_cape_velvet') && !!bot && !CASUAL_B.includes(bot.style) && bot.pattern !== 'denim' && !/jeans/.test(bot.id);
  const items = [
    { ok: gown || suit, text: tx('An evening gown, or a dinner jacket with smart trousers or a skirt', 'שמלת ערב, או ז׳קט ערב עם מכנסיים או חצאית מחויטים') },
    { ok: !!shoes && !CASUAL_S.includes(shoes.style) && !worn.some((c) => CASUAL_X.includes(c.style)), text: tx('Smart shoes, without a cap or a backpack', 'נעליים חגיגיות, בלי כובע מצחייה ובלי תיק גב') },
    { ok: worn.some((c) => code.ok(c.color)), text: code.accent },
  ]; return { items, n: items.filter((q) => q.ok).length, ok: items[0].ok && items[1].ok };
}
// what the stylists lend for one evening, free of charge
const X = { hat: null, glasses: null, bag: null, coat: null, bottom: null, socks: null, hands: null, necklace: null, earrings: null, acc: null };
export const LOANS = {
  agent: [{ ...X, top: 'top_shirt_white', bottom: 'bot_pants_black', coat: 'coat_tux_black', shoes: 'shoes_loafer_black', acc: 'acc_bow_black' }, { ...X, top: 'top_dress_gold', shoes: 'shoes_heels_gold', necklace: 'neck_gold', earrings: 'ear_drops' }, { ...X, top: 'top_gown_black', shoes: 'shoes_heels_gold', necklace: 'neck_pearl', earrings: 'ear_hoops' }, { ...X, top: 'top_turtle_black', bottom: 'bot_pants_black', coat: 'coat_tux_gold', shoes: 'shoes_loafer_black' }],
  ducks: [{ ...X, top: 'top_dress_gold', shoes: 'shoes_heels_gold', earrings: 'ear_hoops', necklace: 'neck_pearl' }, { ...X, top: 'top_shirt_white', bottom: 'bot_pants_black', coat: 'coat_tux_gold', shoes: 'shoes_loafer_black', acc: 'acc_bow_black' }, { ...X, top: 'top_gown_black', shoes: 'shoes_heels_gold', necklace: 'neck_gold' }, { ...X, top: 'top_shirt_white', bottom: 'bot_pants_black', coat: 'coat_tux_black', shoes: 'shoes_loafer_black', acc: 'acc_bow_gold' }],
  summer: [{ ...X, top: 'top_gown_night', shoes: 'shoes_heels_silver', necklace: 'neck_pearl', earrings: 'ear_drops' }, { ...X, top: 'top_shirt_white', bottom: 'bot_pants_black', coat: 'top_jacket_white', shoes: 'shoes_loafer_black', acc: 'acc_bow_black' }, { ...X, top: 'top_gown_white', shoes: 'shoes_heels_silver', necklace: 'neck_pearl', earrings: 'ear_hoops_silver' }, { ...X, top: 'top_shirt_white', bottom: 'bot_pants_black', coat: 'coat_blazer_navy', shoes: 'shoes_loafer_black', acc: 'acc_tie_navy' }],
};
const list = (c) => h('ul', { class: 'pr-check' }, c.items.map((q) => h('li', { class: q.ok ? 'ok' : '' }, icon(q.ok ? 'check' : 'hanger'), h('span', {}, L(q.text)))));

// ---------- a long black limousine ----------
let limo = null;
export function limousine() {
  if (!limo) {
    const g = new THREE.Group(), B = toon(0x32323f, { roughness: 0.22, metalness: 0.25 }), Z = toon(0xd8dde8, { roughness: 0.2, metalness: 0.8 }), gl = toon(0x7d93c4, { roughness: 0.08, metalness: 0.2 });
    P(g, F.RB(1.96, 0.56, 6.9, 0.24), B, 0, 0.62, 0); P(g, F.RB(1.88, 0.3, 1.5, 0.14), B, 0, 0.92, 2.55); P(g, F.RB(1.88, 0.3, 1.1, 0.14), B, 0, 0.92, -2.8); P(g, F.RB(1.72, 0.62, 4.1, 0.26), gl, 0, 1.24, -0.3); P(g, F.RB(1.66, 0.1, 3.6, 0.05), B, 0, 1.55, -0.32);
    for (const s of [-1, 1]) { for (const z of [1.1, -0.2, -1.5]) P(g, F.RB(0.05, 0.56, 0.12, 0.02), B, s * 0.86, 1.24, z); P(g, F.BX(0.03, 0.05, 6.5), Z, s * 0.985, 0.66, 0); for (const z of [0.75, -0.6, -1.9]) P(g, F.RB(0.04, 0.05, 0.22, 0.015), Z, s * 0.985, 0.84, z); P(g, F.RB(0.16, 0.13, 0.22, 0.05), B, s * 1.06, 1.12, 1.6); P(g, F.CY(0.15, 0.15, 0.08, 20), basic(0xfff4c2), s * 0.66, 0.78, 3.43, 0, PI / 2); P(g, F.RB(0.4, 0.13, 0.06, 0.03), basic(0xff3a4a), s * 0.66, 0.8, -3.43); for (const z of [2.3, -2.3]) { P(g, F.CY(0.4, 0.4, 0.28, 26), 0x111116, s * 0.88, 0.4, z, 0, 0, PI / 2); P(g, F.CY(0.25, 0.25, 0.3, 18), Z, s * 0.88, 0.4, z, 0, 0, PI / 2); } P(g, F.CY(0.02, 0.02, 0.4, 6), Z, s * 0.8, 1.2, 3.0); P(g, F.BX(0.02, 0.16, 0.26), 0xffc93c, s * 0.8, 1.32, 2.86); }
    P(g, F.RB(0.9, 0.3, 0.08, 0.03), Z, 0, 0.72, 3.45); for (let i = 0; i < 6; i++) P(g, F.BX(0.03, 0.24, 0.04), 0x16161d, -0.35 + i * 0.14, 0.72, 3.49); for (const s of [-1, 1]) P(g, F.RB(1.8, 0.14, 0.14, 0.05), Z, 0, 0.42, s * 3.44);
    limo = new THREE.Group(); const b = createBatch(1e6); b.addObject(g); b.build(limo); limo.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.geometry.userData.cached = true; } });
  } return limo.clone();
}

// ---------- everything the player sees and does before the red carpet ----------
export function createGala({ player, refresh, wardrobe, shop, limoRide, free }) {
  const mv = () => { const m = movies(clock().day); m.inv ||= {}; return m; }, name = () => st().profile?.charName || '';
  const next = (n = INVITE_AHEAD) => { const d = clock().day; for (let i = 0; i <= n; i++) { const e = filmDay(d + i); if (e?.kind === 'premiere') return e; } return null; };
  const live = (def) => { const c = clock(); return c.day === def.day && c.hour >= PREMIERE.from && c.hour < PREMIERE.to; }, gone = (def) => { const c = clock(); return c.day > def.day || (c.day === def.day && c.hour >= PREMIERE.to); };
  function deliver(def) {
    const m = mv(), c = clock(), f = filmById(def.id), acted = !!m.roles[def.id]; if (m.inv[def.day]) return; const first = !Object.keys(m.inv).length; m.inv[def.day] = { rsvp: null, film: def.id };
    st().inbox = st().inbox || []; st().inbox.unshift({ id: 'g' + def.day + Date.now().toString(36), day: c.day, time: c.hour, read: false, from: tx('Galaxy Cinema', 'קולנוע גלקסי'), kind: 'invite', premiere: { day: def.day, id: def.id }, title: tx(`A personal invitation: the premiere of ${f.name.en}`, `הזמנה אישית: הבכורה של ${f.name.he}`), text: acted ? tx('An envelope with a golden seal is waiting for the star of the film.', 'מעטפה עם חותם זהב מחכה לכוכבי הסרט.') : tx('An envelope with a golden seal is waiting for you.', 'מעטפה עם חותם זהב מחכה לך.') });
    st().inbox.length = Math.min(st().inbox.length, 60); markDirty(); bus.emit('inbox'); if (acted || first) setTimeout(() => { if (!panelOpen() && free()) invite(def); }, 2600);
  }
  // the envelope opens, and the card slides out
  function invite(def, opened = false) {
    const m = mv(), f = filmById(def.id), code = CODE[def.id], v = (m.inv[def.day] ||= { rsvp: null, film: def.id }), acted = !!m.roles[def.id], box = h('div', { class: 'pr-box' });
    const card = () => {
      const on = live(def), over = gone(def), chk = dressCheck(st().look, def.id), days = def.day - clock().day;
      box.replaceChildren(h('article', { class: 'pr-card' }, h('div', { class: 'pr-in' },
        h('small', { class: 'pr-top' }, icon('star'), ' ', T('GALAXY CINEMA · GALA PREMIERE', 'קולנוע גלקסי · הקרנת בכורה חגיגית'), ' ', icon('star')),
        h('p', { class: 'pr-to' }, T('For', 'לכבוד')), h('h3', { class: 'pr-name' }, name()), h('p', {}, acted ? T('It is a great honour to invite you, the star of the film, to the first screening of', 'בגאווה גדולה, הזמנה לכוכבי הסרט אל ההקרנה הראשונה של') : T('We are honoured to invite you to the first screening of', 'לנו הכבוד להזמין אותך אל ההקרנה הראשונה של')),
        h('div', { class: 'pr-film' }, h('img', { src: POSTERS[f.id].tall, alt: '', width: 440, height: 640 }), h('div', {}, h('h2', {}, L(f.name)), acted ? h('b', { class: 'pr-lead' }, T(`In the leading role: ${name()}`, `בתפקיד הראשי: ${name()}`)) : null,
          h('dl', {}, h('dt', {}, icon('calendar'), T('When', 'מתי')), h('dd', {}, T(`${WD[(def.day - 1) % 7].en}, day ${def.day}`, `${WD[(def.day - 1) % 7].he}, יום ${def.day} במשחק`), h('br'), T('Doors open at 19:00', 'קבלת פנים בשעה 19:00')), h('dt', {}, icon('pin'), T('Where', 'איפה')), h('dd', {}, T('The red carpet, Galaxy Cinema', 'השטיח האדום, קולנוע גלקסי')), h('dt', {}, icon('car'), T('Getting there', 'הגעה')), h('dd', {}, T('A limousine will be waiting for you', 'לימוזינה תחכה לך'))))),
        h('div', { class: 'pr-code' }, h('div', { class: 'pr-ch' }, h('b', {}, icon('hanger'), ' ', T(`Dress code: ${code.name.en}`, `קוד לבוש: ${code.name.he}`)), h('span', { class: 'pr-sw' }, code.sw.map((c) => h('i', { style: { background: c } })))), list(chk), h('p', { class: 'pr-note' }, chk.ok ? T(chk.n === 3 ? 'What you are wearing now is perfect for the evening!' : 'What you are wearing now fits. One detail in the colours of the film would make it perfect.', chk.n === 3 ? 'מה שלבשת עכשיו מושלם לערב הזה!' : 'מה שלבשת עכשיו מתאים. עוד פרט אחד בצבעי הסרט, וזה מושלם.') : T('Nothing suitable? The stylists at the carpet lend evening clothes free of charge.', 'אין משהו מתאים? המלבישים ליד השטיח משאילים בגדי ערב בחינם.'))),
        over ? h('p', { class: 'pr-rsvp' }, T('The evening is over. Thank you for being part of it!', 'הערב הסתיים. תודה על החלק שלך בו!')) : v.rsvp === 'yes' ? h('p', { class: 'pr-rsvp' }, icon('check'), ' ', on ? T('You are on the list. The evening has begun!', 'השם שלך ברשימה. הערב התחיל!') : days === 0 ? T('You are on the list. See you tonight!', 'השם שלך ברשימה. נתראה הערב!') : T(`You are on the list. See you in ${days} ${days === 1 ? 'day' : 'days'}!`, days === 1 ? 'השם שלך ברשימה. נתראה מחר!' : `השם שלך ברשימה. נתראה בעוד ${days} ימים!`)) : null)),
        h('div', { class: 'pr-btns' }, on ? h('button', { class: 'btn primary pr-limo', onclick: () => { v.rsvp = 'yes'; closePanel(); limoRide(def); } }, icon('car'), ' ', T('Get into the limousine', 'לעלות ללימוזינה')) : !over && v.rsvp !== 'yes' ? h('button', { class: 'btn primary pr-yes', onclick: () => { v.rsvp = 'yes'; markDirty(); toast(T('Wonderful! Your name is on the guest list', 'נפלא! השם שלך ברשימת המוזמנים'), 'good'); card(); } }, icon('check'), ' ', T('I will be there!', 'אישור הגעה')) : null, over ? null : h('button', { class: 'btn', onclick: () => { closePanel(); wardrobe(); } }, icon('hanger'), ' ', T('My wardrobe', 'ארון הבגדים שלי')), over ? null : h('button', { class: 'btn', onclick: () => { closePanel(); shop(); } }, icon('cart'), ' ', T('To the evening wear shop', 'לחנות בגדי הערב'))));
    };
    if (opened || v.opened) card(); else box.append(h('button', { class: 'pr-env', 'aria-label': T('Open the envelope', 'לפתוח את המעטפה'), onclick: (e) => { const el = e.currentTarget; if (el.classList.contains('open')) return; el.classList.add('open'); v.opened = true; markDirty(); if (st().settings.sound !== false) bus.emit('envelope'); setTimeout(card, 1050); } }, h('span', { class: 'pr-back' }), h('span', { class: 'pr-sheet' }), h('span', { class: 'pr-front' }, h('b', {}, name()), h('small', {}, T('Personal invitation', 'הזמנה אישית'))), h('span', { class: 'pr-flap' }), h('span', { class: 'pr-seal' }, icon('star'))), h('p', { class: 'pr-tap' }, T('Tap the golden seal', 'נוגעים בחותם הזהב')));
    openPanel({ title: T('An invitation to a premiere', 'הזמנה לבכורה'), icon: 'mail', body: box, cls: 'pr-panel' });
  }
  // the wardrobe of the stars next to the carpet
  function dressing(def, done) {
    const chk = dressCheck(st().look, def.id), code = CODE[def.id];
    openPanel({ title: T('The wardrobe of the stars', 'מלתחת הכוכבים'), icon: 'hanger', wide: true, body: h('div', { class: 'pr-dress' }, h('h3', {}, T(`Tonight: ${code.name.en}`, `הערב: ${code.name.he}`)), list(chk), h('p', {}, T('Choose an outfit for this evening. It is free, and you get your own clothes back at the end.', 'בוחרים מערכת לערב הזה. זה בחינם, ובסוף הערב הבגדים שלך חוזרים אליך.')),
      h('div', { class: 'pr-looks' }, LOANS[def.id].map((o, i) => h('button', { class: 'pr-look', 'data-loan': i, onclick: () => { lend(o, def); closePanel(); done?.(); } }, photo({ kind: 'me', look: normalizeLook({ ...st().look, ...o }), frame: 'full' }, 'me'), h('b', {}, L((clothById[o.coat] || clothById[o.top]).name))))), h('div', { class: 'pr-btns' }, h('button', { class: 'btn', onclick: () => { closePanel(); wardrobe(); } }, icon('hanger'), ' ', T('I will wear something of mine', 'ללבוש משהו שלי')))) });
  }
  function lend(o, def) { const m = mv(), s = st(); giveBack(true); m.loan = { day: def.day, was: Object.fromEntries(Object.keys(o).map((k) => [k, s.look[k] ?? null])), now: { ...o } }; Object.assign(s.look, o); refresh(); markDirty(); }
  function giveBack(quiet) { const m = mv(), s = st(), n = m.loan; if (!n) return; for (const k of Object.keys(n.was)) if ((s.look[k] ?? null) === (n.now[k] ?? null)) s.look[k] = n.was[k]; m.loan = null; refresh(); markDirty(); if (!quiet) toast(T('The evening clothes went back to the stylists, and your own clothes are back', 'בגדי הערב חזרו למלבישים, והבגדים שלך חזרו אליך'), 'info', 4500); }
  // a short interview
  const Q = [[tx('What a look! Who dressed you tonight?', 'איזו הופעה! מי הלביש אותך הערב?'), [tx('I did it all by myself', 'הכול לבד'), tx('This one says it all', 'הלוק של הערב: עצמאות מלאה')], [tx('The stylists of Lumora', 'המלבישים של לומורה'), tx('Lumora fashion conquers the carpet', 'האופנה של לומורה כובשת את השטיח')], [tx('My cat chose', 'החתול שלי בחר'), tx('The best dressed cat owner in town', 'סוד הסטייל: חתול עם טעם טוב')]]];
  const Q2 = [tx('What was the hardest moment on the set?', 'מה היה הרגע הכי קשה בצילומים?'), [tx('Not laughing during the serious scene', 'לא לצחוק בסצנה הרצינית'), tx('“I almost burst out laughing on the set!”', '"כמעט התפוצצתי מצחוק על הסט!"')], [tx('Every moment was a dream', 'כל רגע היה חלום'), tx('“A dream came true”', '"חלום שהתגשם"')], [tx('Saying goodbye to the crew', 'להיפרד מהצוות'), tx('“This crew is a family”', '"הצוות הזה הוא משפחה"')]];
  function interview(def, acted, done) {
    const q = acted ? Q2 : Q[0]; let ans = false; openPanel({ title: T('Live from the red carpet', 'בשידור חי מהשטיח האדום'), icon: 'megaphone', onClose: () => { if (!ans) { ans = true; done(null); } }, body: h('div', { class: 'pr-ask' }, h('p', { class: 'pr-q' }, icon('chat'), ' ', L(q[0])), h('div', { class: 'pr-ans' }, q.slice(1).map(([a, line], i) => h('button', { class: 'btn pr-a', 'data-answer': i, onclick: () => { ans = true; closePanel(); done(line); } }, L(a))))) });
  }
  function hour(c) {
    const m = mv(), n = next(); if (n && !(n.day - c.day === INVITE_AHEAD && c.hour < 9) && !gone(n)) deliver(n);
    for (const k of Object.keys(m.inv)) if (+k < c.day - 14) delete m.inv[k];
    if (n && n.day === c.day && c.hour === 17 && m.inv[n.day]?.rsvp !== 'no') { const f = filmById(n.id); addNews({ key: 'gl' + c.day, icon: '🎬', title: tx(`Two hours to the premiere of ${f.name.en}`, `שעתיים לבכורה של ${f.name.he}`), body: tx('The limousine is being polished. Time to get dressed!', 'הלימוזינה כבר מבריקה. זה הזמן להתלבש!') }); toast(T('The premiere is in two hours. Time to get dressed!', 'הבכורה בעוד שעתיים. זה הזמן להתלבש!'), 'good', 5000); }
    if (m.loan && (m.loan.day !== c.day || c.hour >= PREMIERE.to + 1)) giveBack();
  }
  return { hour, invite, dressing, interview, next, live, giveBack, get loan() { return mv().loan || null; }, check: (id) => dressCheck(st().look, id) };
}
