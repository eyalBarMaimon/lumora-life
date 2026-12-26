// The two screens of the mayor: booking a meeting, and the conversation at the desk (a chat below, the mayor above it).
import { h, icon, ui, openPanel, closePanel } from './dom.js';
import { L } from '../core/i18n.js';
import { IDEAS, POLICIES } from '../game/mayordata.js';
import { ICONS } from './icons.js';
const T = (en, he) => L({ en, he }), ic = (n) => icon(ICONS[n] ? n : 'star');

export function openBooking(o) {
  const s = o.state(), body = h('div', { class: 'my' }), head = (txt) => h('div', { class: 'my-head' }, o.pic ? h('img', { src: o.pic, alt: '' }) : ic('tophat'), h('p', {}, txt));
  const m = o.meeting;
  if (m) body.append(head(o.canGo ? T('I am ready for you. Come in!', 'אני מוכן. אפשר להיכנס!') : T(`We meet ${L(o.when(m.at))}. I am looking forward to it.`, `נפגשים ${L(o.when(m.at))}. אני מחכה לזה.`)), h('div', { class: 'my-row' }, o.canGo ? h('button', { class: 'btn primary my-start', onclick: () => { closePanel(); o.start(); } }, ic('chat'), ' ', o.inHall ? T('Start the meeting', 'להתחיל את הפגישה') : T('Take me to City Hall', 'לנווט לעירייה')) : null, h('button', { class: 'btn', onclick: () => { closePanel(); o.cancel(); } }, T('Cancel the meeting', 'לבטל את הפגישה'))));
  else body.append(head(T('Bring me an idea for the city. If it is a good one, we will really do it.', 'אפשר להביא לי רעיון לעיר. אם הוא טוב, באמת נעשה אותו.')), h('h4', {}, T('When shall we meet?', 'מתי ניפגש?')), h('div', { class: 'my-slots' }, o.slots.map((q) => h('button', { class: 'my-slot', 'data-at': String(q), onclick: () => { closePanel(); o.book(q); } }, ic('clock'), h('span', {}, L(o.when(q)))))));
  const run = o.policies.filter((p) => o.left(p.id) > 0);
  if (run.length) body.append(h('h4', {}, T('In force now', 'בתוקף עכשיו')), h('div', { class: 'my-list' }, run.map((p) => { const left = o.left(p.id), hrs = Math.ceil(left / 60); return h('div', { class: 'my-item' }, ic(p.icon), h('b', {}, L(p.title)), h('small', {}, p.id === 'fire' ? T('This evening at 20:00', 'בערב ב־20:00') : hrs > 24 ? T(`${Math.ceil(hrs / 24)} days left`, `נשארו ${Math.ceil(hrs / 24)} ימים`) : T(`${hrs} hours left`, `נשארו ${hrs} שעות`))); })));
  if (s.ideas.length) body.append(h('h4', {}, T('Built from ideas', 'נבנה מרעיונות של תושבים')), h('div', { class: 'my-list' }, [...s.ideas].reverse().map((q) => { const w = o.wishById[q.kind], open = o.status(q) === 'open'; return h('button', { class: 'my-item', onclick: () => { closePanel(); o.show(q); } }, ic(open ? w.icon : 'crane'), h('b', {}, L(w.title)), h('small', {}, open ? L(o.spotById[q.spot].name) : T('Being built now', 'בבנייה עכשיו')), h('em', {}, T('Show me', 'קחו אותי'))); })));
  openPanel({ title: T('The Mayor’s office', 'לשכת ראש העיר'), icon: 'tophat', body, cls: 'my-panel' });
}

export function meetingScreen({ pic, talk, spots, spotFree, onSay, onClose, onDeal, onNote, seed }) {
  const log = h('div', { class: 'my-log', role: 'log', 'aria-live': 'polite' }), chips = h('div', { class: 'my-chips' }), inp = h('input', { maxlength: 160, placeholder: T('Write to the mayor in your own words…', 'כתבו לראש העיר במילים שלכם…'), 'aria-label': T('Your words', 'מה לומר') });
  const self = { wish: null, remove() { box.remove(); document.removeEventListener('keydown', esc, true); document.documentElement.classList.remove('my-on'); } }; let busy = false, n = seed, gone = false;
  const bubble = (who, text) => { const b = h('div', { class: `my-b ${who}` }, text); log.append(b); log.scrollTop = log.scrollHeight; return b; };
  const chip = (label, act, i) => h('button', { class: 'my-chip', onclick: () => !busy && act() }, i ? ic(i) : null, label);
  function suggest(r) {
    const c = r.chips, say = (en, he) => chip(T(en, he), () => send(T(en, he))); chips.replaceChildren();
    if (c === 'ideas') { const all = [...IDEAS, ...POLICIES], k = all.length; chips.append(...[0, 5, 11, 15].map((d) => all[(n * 3 + d) % k]).filter((q, i, l) => l.indexOf(q) === i).map((q) => chip(L(q.name), () => choose(q.id), q.icon))); n++; }
    else if (c === 'one') { const q = [...IDEAS, ...POLICIES].find((x) => x.id === r.offer); chips.append(chip(L(q.name), () => choose(q.id), q.icon)); }
    else if (c === 'spots') chips.append(...spots.filter((q) => spotFree(q.id)).map((q) => chip(L(q.name), () => { bubble('me', L(q.name)); run(talk.spot(q.id)); })));
    else if (c === 'why') chips.append(say('It will bring the neighbours together', 'זה יחבר בין השכנים'), say('It will make the city more beautiful', 'זה יעשה את העיר יפה יותר'), say('Everybody has been asking for it', 'כולם מבקשים את זה כבר הרבה זמן'));
    else if (c === 'deal') chips.append(say('Yes, deal!', 'כן, סגור!'), say('No, let me think', 'לא, אני רוצה לחשוב'));
    else if (c === 'more') chips.append(say('I have another idea', 'יש לי עוד רעיון'), say('That is all, goodbye', 'זהו, להתראות'));
    log.scrollTop = log.scrollHeight;
  }
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  async function run(r) {
    if (!r) return; busy = true; self.wish = r.wish || self.wish; chips.replaceChildren(); const dots = h('div', { class: 'my-b him dots' }, h('i'), h('i'), h('i')); log.append(dots); log.scrollTop = log.scrollHeight; await wait(420); if (gone) return; dots.remove();
    const text = L(r.text); onSay(Math.min(6, 1 + text.length * 0.045)); bubble('him', text); if (r.note) onNote(r.note);
    if (r.deal) { const res = await onDeal(r.deal); if (res) { log.append(h('div', { class: 'my-deal' }, ic('check'), h('b', {}, T('Signed by the mayor', 'נחתם על ידי ראש העיר')), h('span', {}, `${L(r.deal.wish.name)}${r.deal.spot ? ' · ' + L(r.deal.spot.name) : ''}`))); log.scrollTop = log.scrollHeight; } }
    busy = false; suggest(r); if (r.end) { chips.replaceChildren(h('button', { class: 'btn primary', onclick: close }, T('Leave the office', 'לצאת מהלשכה'))); }
  }
  const send = (text) => { text = text.trim(); if (!text || busy) return; bubble('me', text); run(talk.say(text)); }, choose = (id) => { const q = [...IDEAS, ...POLICIES].find((x) => x.id === id); bubble('me', T(`I would like ${q.name.en}`, `הייתי רוצה ${q.name.he}`)); run(talk.choose(id)); };
  const close = () => { gone = true; onClose(); };
  const esc = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
  const form = h('form', { class: 'my-form', onsubmit: (e) => { e.preventDefault(); const v = inp.value; if (busy) return; inp.value = ''; send(v); } }, inp, h('button', { class: 'btn primary', 'aria-label': T('Send', 'שליחה') }, icon('send')));
  for (const k of ['keydown', 'keyup']) inp.addEventListener(k, (e) => { if (e.key !== 'Escape') e.stopPropagation(); });
  const box = h('section', { class: 'my-talk', 'aria-label': T('Meeting with the mayor', 'פגישה עם ראש העיר') }, h('header', {}, pic ? h('img', { src: pic, alt: '' }) : null, h('div', {}, h('b', {}, T('The Mayor of Lumora', 'ראש העיר של לומורה')), h('small', {}, T('A private meeting', 'פגישה אישית'))), h('button', { class: 'my-x', 'aria-label': T('End the meeting', 'לסיים את הפגישה'), onclick: close }, icon('close'))), log, chips, form);
  ui().append(box); document.documentElement.classList.add('my-on'); document.addEventListener('keydown', esc, true); run(talk.hello()); return self;
}
