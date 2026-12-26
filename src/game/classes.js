// The class engine: registration, reminders, and the lesson itself. At the hour of a class its instructor and a few other
// students are in the room; a private workshop brings the instructor through the front door on the spot.
import * as THREE from 'three';
import { h, openPanel, closePanel, setPanelBody, toast, icon, tabs, panelOpen } from '../ui/dom.js';
import { t, L } from '../core/i18n.js';
import { st, earn, pay, addXP, changeNeeds, markDirty, addNews, addItem } from '../core/state.js';
import { clock, WEEKDAYS } from '../core/time.js';
import { bus } from '../core/events.js';
import { placeById } from '../world/data.js';
import { buildCharacter, randomLook, portrait, normalizeLook } from '../world/character.js';
import { disposeTree } from '../world/mats.js';
import { ROOMS, HUNT } from '../world/classrooms.js';
import { CLASSES, LIBRARY, libraryDay, classById, TEACHERS, MOVES, soloPrice, levelOf, CLASS_LEN, JOIN_EARLY, JOIN_LATE, COURSE } from './classdata.js';
import { paint, cook, music } from '../ui/classplay.js';
import { story, maker, trivia, memory, lab } from '../ui/libplay.js';
import * as F from '../world/furniture.js';
import { tone } from './work.js';
import { input } from './player.js';

const tx = (en, he) => ({ en, he });
const ltr = (x) => `\u2066${x}\u2069`;
const hh = (n) => `${String(n).padStart(2, '0')}:00`;
const wd = (i) => t('wd_' + WEEKDAYS[i]);
const dayStart = (m) => Math.floor(m / 1440) * 1440;
const cs = () => { const s = st(); const c = (s.classes = s.classes || {}); c.signed = c.signed || []; c.done = c.done || {}; c.art = c.art || []; c.diplomas = c.diplomas || {}; c.stamps = c.stamps || []; c.tales = c.tales || []; return c; };
const sits = (d) => d.kind === 'music' || (d.event && d.kind !== 'hunt');
const inPlace = (d) => placeById[ROOMS[d.room].place];
const pics = {};
export const teacherOf = (def) => { const T = TEACHERS[def.teacher]; if (!pics[def.teacher]) { try { pics[def.teacher] = portrait(normalizeLook(T.look), def.color, 160); } catch { pics[def.teacher] = ''; } } return { ...T, id: def.teacher, pic: pics[def.teacher] }; };

// the next n meetings of a class that can still be joined (start time in game minutes)
export function sessions(def, n = 1, from = st().time.minutes) {
  const out = []; if (!def.days.length) return out;
  for (let d = dayStart(from); out.length < n; d += 1440) if (def.days.includes((d / 1440) % 7) && d + def.hour * 60 + JOIN_LATE > from) out.push(d + def.hour * 60);
  return out;
}
const whenText = (start) => { const now = st().time.minutes, day = Math.floor(start / 1440), today = Math.floor(now / 1440), hour = hh((start % 1440) / 60);
  const d = day === today ? tx('today', 'היום') : day === today + 1 ? tx('tomorrow', 'מחר') : { en: `${wd(day % 7)} (day ${day + 1})`, he: `יום ${wd(day % 7).replace(/^יום /, '')} (יום ${day + 1})` };
  return `${L(d)} · ${ltr(hour)}`; };
const signedTo = (id, start) => cs().signed.find((x) => x.id === id && x.start === start);

export function letter(def, title, text, place = 'community') {
  const s = st(), c = clock(); s.inbox = s.inbox || [];
  s.inbox.unshift({ id: 'c' + Date.now().toString(36) + Math.floor(Math.random() * 99), day: c.day, time: c.hour, read: false, from: placeById[place].name, place, kind: 'class', title, text });
  s.inbox.length = Math.min(s.inbox.length, 60); markDirty(); bus.emit('inbox');
}
export function enroll(id, course) {
  const def = classById[id], c = cs(), list = sessions(def, course ? 12 : 6).filter((x) => !signedTo(id, x)).slice(0, course ? COURSE : 1);
  const cost = course ? Math.round(def.price * COURSE * 0.8) : def.price;
  if (cost && !pay(cost, L(def.name))) { toast(t('no_money'), 'bad'); return false; }
  for (const start of list) c.signed.push({ id, start, paid: Math.floor(cost / list.length) });
  c.signed.sort((a, b) => a.start - b.start); markDirty();
  const T = TEACHERS[def.teacher];
  letter(def, tx('You are registered!', 'נרשמת לחוג!'), tx(`You are signed up for ${def.name.en} with ${T.name.en}. Meetings: ${list.map((x) => `${wd(Math.floor(x / 1440) % 7)} ${hh(def.hour)} (day ${Math.floor(x / 1440) + 1})`).join(', ')}. You can join until an hour and a half after the start.`,
    `נרשמת לחוג ${def.name.he} עם ${T.name.he}. המפגשים: ${list.map((x) => `${wd(Math.floor(x / 1440) % 7)} ${ltr(hh(def.hour))} (יום ${Math.floor(x / 1440) + 1})`).join(', ')}. אפשר להצטרף עד שעה וחצי אחרי תחילת השיעור.`), ROOMS[def.room].place);
  toast(L(tx(`Registered for ${def.name.en}: ${whenText(list[0])}`, `נרשמת ל${def.name.he}: ${whenText(list[0])}`)), 'good', 5000);
  bus.emit('enroll', { id }); return true;
}
export function cancelSession(e) {
  const c = cs(), k = c.signed.indexOf(e); if (k < 0) return;
  c.signed.splice(k, 1);
  if (!e.paid) toast(L(tx('Cancelled', 'ההרשמה בוטלה')), 'info');
  else if (e.start - st().time.minutes >= 60) { earn(e.paid, L(tx('Class refund', 'החזר על חוג'))); toast(L(tx(`Cancelled. ${e.paid} ₪ were returned`, `המפגש בוטל. ${e.paid} ₪ הוחזרו`)), 'info'); }
  else toast(L(tx('Cancelled. Less than an hour before the class there is no refund', 'המפגש בוטל. פחות משעה לפני השיעור אין החזר')), 'info');
  markDirty();
}
// called every game minute: reminders before a class, a message when it was missed
export function classMinute(c = clock()) {
  const s = st(); if (!s.classes?.signed?.length) return;
  for (const e of [...s.classes.signed]) {
    const def = classById[e.id]; if (!def) { s.classes.signed.splice(s.classes.signed.indexOf(e), 1); continue; }
    if (!e.told && c.total >= e.start - 90 && c.total < e.start + JOIN_LATE) { e.told = true; markDirty(); toast(L(tx(`${def.name.en}: ${whenText(e.start)}, ${inPlace(def).name.en}`, `${def.name.he}: ${whenText(e.start)}, ${inPlace(def).name.he}`)), 'info', 8000); }
    if (c.total >= e.start + CLASS_LEN && !e.live) {
      s.classes.signed.splice(s.classes.signed.indexOf(e), 1); markDirty();
      letter(def, tx('We missed you in class', 'פספסת את השיעור'), tx(`${TEACHERS[def.teacher].name.en} waited for you at ${def.name.en}. Hope to see you next time!`, `${TEACHERS[def.teacher].name.he} חיכה/תה לך ב${def.event ? 'פעילות' : 'חוג'} ${def.name.he}. נתראה בפעם הבאה!`), ROOMS[def.room].place);
      toast(L(tx(`You missed: ${def.name.en}`, `פספסת את ${def.name.he}`)), 'bad', 5000);
    }
  }
}

// ================================================================ in the building
export function createClasses({ scene, player, cam, getInterior, getPlace, isWorking }) {
  let lives = [], cur = null, seen = null, over = null;
  const bar = h('div', { class: 'class-bar hidden' }); document.body.append(bar);

  // ---------- people
  function person(L0, look, x, z, rot = 0) { const c = buildCharacter(look); c.root.position.set(L0.it.IX + x, 0, L0.it.IZ + z); c.root.rotation.y = rot; scene.add(c.root); const p = { c, path: [], pose: null, delay: 0, rot }; L0.people.push(p); return p; }
  function walk(L0, p, pts, then) { p.path = pts.map(([x, z]) => new THREE.Vector3(L0.it.IX + x, 0, L0.it.IZ + z)); p.then = then; p.seat = false; p.pose = null; }
  function remove(L0, p) { scene.remove(p.c.root); disposeTree(p.c.root); L0.people = L0.people.filter((q) => q !== p); }
  function dropZone(L0) { if (!L0.zone) return; const z = L0.it.zones, i = z.indexOf(L0.zone); if (i >= 0) z.splice(i, 1); L0.zone = null; }
  function setZone(L0) {
    dropZone(L0); if (L0.stage !== 'ready') return;
    const R = ROOMS[L0.def.room], n = L0.def.name;
    const label = L0.solo ? tx(`Start the workshop: ${n.en}`, `להתחיל את הסדנה: ${n.he}`) : L0.def.event ? tx(`Join: ${n.en} (free)`, `להצטרף ל${n.he} (חינם)`) : L0.entry ? tx(`Join the class: ${n.en}`, `להצטרף לחוג: ${n.he}`) : tx(`Join ${n.en} (${L0.def.price} ₪)`, `להצטרף ל${n.he} (${L0.def.price} ₪)`);
    L0.zone = { kind: 'class', x: L0.it.IX + R.zone[0], z: L0.it.IZ + R.zone[1], r: 2.6, label: L(label), act: () => join(L0) }; L0.it.zones.push(L0.zone);
  }
  function make(def, o) { const L0 = { def, it: getInterior(), people: [], stage: 'coming', ...o }; lives.push(L0); return L0; }
  function addStudents(L0, n = 9) { ROOMS[L0.def.room].students.slice(0, n).forEach(([x, z, r]) => { const p = person(L0, randomLook(), x, z, r); p.student = true; p.seat = sits(L0.def); p.delay = 0.15 + Math.random() * 0.5; }); }
  // a class from the timetable: the instructor is already in the room
  function openSession(def, start) {
    const L0 = make(def, { start, entry: signedTo(def.id, start), stage: 'ready' }), [x, z, r] = ROOMS[def.room].teacher;
    L0.teacher = person(L0, normalizeLook(TEACHERS[def.teacher].look), x, z, r); addStudents(L0); setZone(L0);
  }
  // a private workshop: paid at the desk, the instructor walks in from the street
  function hire(id) {
    const def = classById[id], place = ROOMS[def.room].place, T = TEACHERS[def.teacher];
    if (getPlace()?.id !== place || !getInterior()) return toast(L(tx(`Come to ${placeById[place].name.en} first`, `קודם צריך להגיע ל${placeById[place].name.he}`)), 'bad');
    if (isWorking()) return toast(L(tx('Finish your shift first', 'קודם מסיימים את המשמרת')), 'bad');
    if (cur || lives.some((l) => ROOMS[l.def.room] === ROOMS[def.room])) return toast(L(tx('This room is busy right now. Try again after the class', 'החדר תפוס כרגע. נסו שוב אחרי השיעור')), 'bad');
    const price = soloPrice(def); if (!pay(price, L(def.name))) return toast(t('no_money'), 'bad');
    const paid = st().bank.vip ? Math.round(price * 0.9) : price;
    closePanel();
    const L0 = make(def, { solo: true, paid }), R = ROOMS[def.room]; L0.teacher = person(L0, normalizeLook(T.look), 0, 9.6, Math.PI);
    L0.teacher.c.wave = 1.6;
    toast(L(tx(`${T.name.en} just came in! Follow to the ${R.name.en.toLowerCase()}`, `${T.name.he} נכנס/ה עכשיו בדלת! עקבו אל ${R.name.he}`)), 'good', 6000);
    walk(L0, L0.teacher, [...R.path, R.teacher], () => { L0.teacher.rot = R.teacher[2]; L0.stage = 'ready'; setZone(L0); });
  }
  function leaveRoom(L0) {
    dropZone(L0); L0.stage = 'leaving'; const R = ROOMS[L0.def.room];
    for (const p of [...L0.people]) { p.spin = 0; walk(L0, p, [...(p.student ? [] : [...R.path].reverse().slice(0, -1)), R.path[1], [0, 7.4], [0, 10.4]].slice(p.student ? 0 : 0), () => remove(L0, p)); if (p.student) p.path.splice(0, 0, new THREE.Vector3(L0.it.IX + R.door[0], 0, L0.it.IZ + R.door[1])); p.wait = p.student ? Math.random() * 2 : 1.6; if (!p.student) p.c.wave = 1.5; }
  }
  function drop(L0) { dropZone(L0); for (const p of [...L0.people]) remove(L0, p); lives = lives.filter((l) => l !== L0); if (cur === L0) endPlay(); }

  // ---------- the lesson
  function join(L0) {
    if (cur || panelOpen() || L0.stage !== 'ready') return;
    if (!L0.solo && !L0.entry) {
      if (L0.def.price && !pay(L0.def.price, L(L0.def.name))) return toast(t('no_money'), 'bad');
      L0.entry = { id: L0.def.id, start: L0.start, paid: L0.def.price, told: true }; cs().signed.push(L0.entry); markDirty();
    }
    if (L0.entry) L0.entry.live = true;
    if (L0.solo) addStudents(L0, 2);
    dropZone(L0); L0.stage = 'running'; cur = L0; seen = clock();
    const R = ROOMS[L0.def.room], [x, z, r] = R.player;
    player.teleport(L0.it.IX + x, L0.it.IZ + z, r); cam.yaw = L0.def.kind === 'moves' ? 0.5 : 0; cam.pitch = 0.5; cam.targetDist = 5.4; cam.snap(player.pos);
    if (sits(L0.def)) player.sitAt({ x: L0.it.IX + x, z: L0.it.IZ + z, rot: r, y: 0, seatY: 0.5 });
    L0.teacher.c.wave = 1.2; document.body.classList.add('in-class');
    const teacher = teacherOf(L0.def), def = L0.def, o = { teacher, def, onDone: (score, extra) => finish(L0, score, extra), onQuit: () => quit(L0) };
    bus.emit('classStart', { id: def.id });
    if (def.kind === 'moves') return moves(L0, o);
    if (def.kind === 'hunt') return hunt(L0, o);
    ({ paint, cook, music, story, maker, trivia, memory, lab })[def.kind](o);
  }
  function endPlay() {
    cur = null; if (over) { over(); over = null; }
    player.pose = null; if (player.seat) player.seat = null; input.enabled = !panelOpen(); bar.classList.add('hidden'); document.body.classList.remove('in-class');
  }
  function used(L0) { const c = cs(), i = c.signed.findIndex((e) => L0.entry && e.id === L0.entry.id && e.start === L0.entry.start); if (i >= 0) c.signed.splice(i, 1); c.last = c.last || {}; if (L0.start != null) c.last[L0.def.id] = L0.start; markDirty(); }
  function quit(L0) { if (cur !== L0) return; endPlay(); used(L0); toast(L(tx('You left the class early', 'יצאת מהשיעור באמצע')), 'info'); leaveRoom(L0); }
  function finish(L0, score, extra = {}) {
    if (cur !== L0) return; endPlay(); used(L0);
    const c = cs(), def = L0.def, T = teacherOf(def), stars = score > 0.85 ? 3 : score > 0.55 ? 2 : 1;
    const was = c.done[def.id] || 0, n = (c.done[def.id] = was + 1), lv = levelOf(n), up = lv !== levelOf(was), xp = 20 + stars * 10;
    if (extra.img) { c.art.unshift({ img: extra.img, title: extra.title, day: clock().day }); c.art.length = Math.min(c.art.length, 8); }
    if (extra.item) addItem(extra.item, extra.count);
    let stampDone = false;
    if (extra.tale) { c.tales.unshift({ ...extra.tale, day: clock().day }); c.tales.length = Math.min(c.tales.length, 6); }
    if (def.event && !c.stamps.includes(def.id)) { c.stamps.push(def.id); if (c.stamps.length === LIBRARY.length) { stampDone = true; c.stamps = []; c.cards = (c.cards || 0) + 1; earn(150, L(tx('Library card prize', 'פרס כרטיסיית הספרייה'))); } }
    changeNeeds(def.need); addXP(xp); st().study.points += stars; let diploma = false;
    if (n >= COURSE && !c.diplomas[def.id] && def.days.length && !def.event) { diploma = true; c.diplomas[def.id] = clock().day; addNews({ key: 'dip' + def.id, icon: '🎓', title: tx(`Certificate in ${def.name.en}`, `תעודה בחוג ${def.name.he}`), body: tx(`${T.name.en} gave you a certificate after ${COURSE} meetings.`, `קיבלת תעודה מ${T.name.he} אחרי ${COURSE} מפגשים.`) }); }
    markDirty(); bus.emit('classDone', { id: def.id, stars });
    if (stars > 1) player.char.wave = 1.4;
    [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.3, 'triangle', 0.13, i * 0.11));
    const say = [tx('Good start! Come again, every lesson makes you better.', 'התחלה טובה! בואו שוב, כל שיעור משפר.'), tx('Very nice work! I can see the progress.', 'עבודה יפה מאוד! רואים את ההתקדמות.'), tx('Wow, that was wonderful!', 'וואו, זה היה נהדר!')][stars - 1];
    openPanel({ title: L(def.event ? tx('Activity finished', 'הפעילות הסתיימה') : tx('Class finished', 'השיעור הסתיים')), icon: def.icon, onClose: () => { if (lives.includes(L0) && L0.stage === 'running') leaveRoom(L0); }, body: h('div', { class: 'cl-end' },
      h('img', { class: 'cl-face', src: T.pic, alt: '' }), h('b', {}, L(T.name)), h('p', {}, L(say)),
      h('div', { class: 'cl-stars' }, [1, 2, 3].map((k) => h('span', { class: k <= stars ? 'on' : '' }, icon('star')))),
      extra.img ? h('img', { class: 'cl-art', src: extra.img, alt: L(extra.title) }) : null,
      extra.img && def.room === 'art' ? h('small', {}, L(tx('Your painting now hangs in your gallery in the art room.', 'הציור נתלה בגלריה שלך בחדר האמנות.'))) : null,
      extra.tale ? h('img', { class: 'cl-art', src: extra.tale.img, alt: '' }) : null, extra.tale ? h('b', {}, L(extra.tale.title)) : null, extra.tale ? h('small', {}, L(tx('Your book waits on the shelf: library desk → Books.', 'הספר שלך מחכה על המדף: דלפק הספרייה ← ספרים.'))) : null,
      extra.place ? h('p', {}, icon('trophy'), ' ', L(tx(`Place ${extra.place}`, `מקום ${extra.place}`))) : null,
      def.event ? stampCard(stampDone) : null, stampDone ? h('p', { class: 'cl-dip' }, icon('gift'), ' ', L(tx('Card complete! You won 150 ₪', 'הכרטיסייה מלאה! זכית ב־150 ₪'))) : null,
      extra.item ? h('p', {}, L(tx(`You take home: ${extra.title.en} ×${extra.count}`, `לוקחים הביתה: ${extra.title.he} ×${extra.count}`))) : null,
      diploma ? h('p', { class: 'cl-dip' }, icon('trophy'), ' ', L(tx('You earned a certificate!', 'קיבלת תעודת סיום!'))) : null,
      h('p', { class: 'good' }, `${ltr(`+${xp} XP`)}${def.event ? '' : ` · ${L(lv[1])}${up ? ' ⬆' : ''} · ${L(n === 1 ? tx('First class', 'שיעור ראשון') : tx(`${n} classes`, `${n} שיעורים`))}`}`),
      h('button', { class: 'btn primary', onclick: () => closePanel() }, L(tx('Thank you!', 'תודה רבה!')))) });
  }

  // seven activities, seven stamps
  function stampCard(full) { const c = cs(); return h('div', { class: 'lb-stamps' }, LIBRARY.map((d) => h('span', { class: full || c.stamps.includes(d.id) ? 'on' : '', style: { '--c': d.color }, title: L(d.name) }, icon(d.icon)))); }

  // the book hunt: riddles lead to glowing books around the real library
  function hunt(L0, o) {
    const T = o.teacher, order = [...HUNT].sort(() => Math.random() - 0.5).slice(0, 5); let i = 0, miss = 0, t = 0; L0.hunting = true; input.enabled = true;
    const books = HUNT.map((q, k) => { const g = new THREE.Group(), col = [0xff5c8a, 0x3f9bff, 0xffb84d, 0x3fc79a, 0x7c5cff, 0xff8a2b, 0x2aa198][k]; F.P(g, F.RB(0.34, 0.44, 0.09, 0.02), col, 0, 0, 0); F.P(g, F.BX(0.31, 0.4, 0.07), 0xfffaf0, 0.025, 0, 0); const halo = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.02, 8, 36), new THREE.MeshBasicMaterial({ color: 0xffe07e })); g.add(halo); g.position.set(q.at[0], q.at[1], q.at[2]); L0.it.group.add(g); return { q, g }; });
    const zones = HUNT.map((q) => ({ kind: 'class', hunt: q.id, x: L0.it.IX + q.stand[0], z: L0.it.IZ + q.stand[1], r: 1.35, label: L(tx(`Open the book: ${q.name.en}`, `לפתוח את הספר: ${q.name.he}`)), act: () => open(q) })); L0.it.zones.push(...zones);
    over = () => { L0.hunting = false; L0.tick = null; for (const z of zones) { const k = L0.it.zones.indexOf(z); if (k >= 0) L0.it.zones.splice(k, 1); } for (const b of books) { L0.it.group.remove(b.g); disposeTree(b.g); } };
    const draw = (say, cls = '') => bar.replaceChildren(h('div', { class: `cb-top ${cls}` }, h('img', { src: T.pic, alt: '' }), h('div', { class: 'cb-say' }, h('b', {}, L(T.name)), h('span', {}, L(say))), h('span', { class: 'cb-n' }, ltr(`${Math.min(i + 1, 5)}/5`)), h('button', { class: 'x', 'aria-label': L(tx('Leave', 'יציאה')), onclick: () => quit(L0) }, icon('close'))));
    function open(q) {
      if (cur !== L0 || i >= order.length) return;
      if (q !== order[i]) { miss++; tone(220, 0.2, 'sawtooth', 0.05); return toast(L(tx('Not this one. Listen to the riddle again', 'לא כאן. קוראים שוב את החידה')), 'info'); }
      tone(880, 0.12, 'triangle', 0.13); tone(1320, 0.2, 'triangle', 0.13, 0.1); const b = books.find((x) => x.q === q); b.found = 1; zones.splice(zones.findIndex((z) => z.hunt === q.id), 1).forEach((z) => L0.it.zones.splice(L0.it.zones.indexOf(z), 1));
      if (++i < order.length) return draw(order[i].riddle); L0.tick = null; finish(L0, Math.max(0.3, 1 - miss * 0.12), { title: L0.def.name });
    }
    L0.huntNow = () => order[i]?.id;
    L0.tick = (dt) => { t += dt; for (const b of books) { b.g.rotation.y = t * 1.4 + b.q.at[0]; b.g.position.y = b.q.at[1] + Math.sin(t * 2 + b.q.at[2]) * 0.06 + (b.found ? (b.found += dt * 2) - 1 : 0); if (b.found) b.g.scale.setScalar(Math.max(0.001, 2 - b.found)); } };
    bar.classList.remove('hidden'); draw(order[0].riddle);
  }

  // dance, yoga and karate: watch the instructor and do the same move
  function moves(L0, o) {
    const def = L0.def, list = MOVES[def.id], T = o.teacher, calm = def.id === 'yoga';
    const learn = list.map((_, i) => i), quiz = []; while (quiz.length < 10) { const r = Math.floor(Math.random() * list.length); if (r !== quiz[quiz.length - 1]) quiz.push(r); }
    const seq = [...learn, ...quiz]; let i = -1, left = 0, hit = 0, done = true, state = '', lastPick = null, combo = 0;
    input.keys.clear();
    const onKey = (e) => { const n = /^(?:Digit|Numpad)([1-6])$/.exec(e.code); if (n && !e.repeat) choose(+n[1] - 1); else if (e.code === 'Escape') quit(L0); };
    addEventListener('keydown', onKey); over = () => removeEventListener('keydown', onKey);
    bar.classList.remove('hidden');
    const beat = () => { if (calm) { tone(396, 1.8, 'sine', 0.07); tone(528, 1.8, 'sine', 0.05, 0.12); } else if (def.id === 'karate') { tone(92, 0.35, 'sine', 0.32); tone(70, 0.3, 'sine', 0.25, 0.22); } else for (let k = 0; k < 6; k++) { tone(k % 2 ? 190 : 78, 0.12, k % 2 ? 'triangle' : 'sine', k % 2 ? 0.1 : 0.3, k * 0.4); tone([262, 330, 392, 330, 440, 392][k], 0.16, 'square', 0.025, k * 0.4 + 0.2); } };
    const fill = h('i');
    const draw = () => {
      const m = i >= 0 ? list[seq[i]] : null, learning = i < learn.length;
      bar.replaceChildren(h('div', { class: 'cb-top' }, h('img', { src: T.pic, alt: '' }), h('div', { class: 'cb-say' }, h('b', {}, L(T.name)),
        h('span', {}, i < 0 ? L(tx('Hi everyone! Watch me, then do the same', 'שלום לכולם! מסתכלים עליי ועושים כמוני')) : state === 'ok' ? L(calm ? tx('Beautiful. Breathe…', 'יפה מאוד. נושמים…') : combo > 2 ? tx(`Great! ${combo} in a row`, `מעולה! ${combo} ברצף`) : tx('Exactly!', 'בדיוק!')) : state === 'no' ? L(tx(`Almost, this is ${m.name.en}`, `כמעט, זה ${m.name.he}`)) : learning ? L(tx(`This is ${m.name.en}. Now you!`, `זה ${m.name.he}. עכשיו אתם!`)) : L(tx('Which move is this? Do it with me!', 'איזה צעד זה? עשו אותו איתי!')))),
        h('span', { class: 'cb-n' }, ltr(`${Math.max(0, i) + 1}/${seq.length}`)), h('button', { class: 'x', 'aria-label': L(tx('Leave the class', 'יציאה מהשיעור')), onclick: () => quit(L0) }, icon('close'))),
        h('div', { class: 'cb-time' }, fill),
        h('div', { class: 'cb-moves' }, list.map((q, k) => h('button', { class: `cb-move ${learning && m && seq[i] === k ? 'hint' : ''} ${state && lastPick === k ? state : ''} ${state === 'no' && m === q ? 'right' : ''}`, onclick: () => choose(k) }, h('small', {}, String(k + 1)), h('b', {}, L(q.name))))));
    };
    const strike = (p, m, dly = 0) => { p.next = { m, at: dly }; };
    function choose(k) {
      if (done || cur !== L0) return; done = true; lastPick = k;
      player.pose = list[k].pose; if (list[k].spin) L0.spin = 1;
      if (k === seq[i]) { hit++; combo++; state = 'ok'; tone(880, 0.12, 'triangle', 0.12); tone(1320, 0.16, 'triangle', 0.12, 0.09); left = Math.min(left, calm ? 1.7 : 1.0); } else { combo = 0; state = 'no'; tone(220, 0.2, 'sawtooth', 0.05); left = Math.min(Math.max(left, 1.1), 1.5); }
      draw();
    }
    function nextMove() {
      if (++i >= seq.length) { L0.tick = null; return finish(L0, hit / seq.length); }
      done = false; state = ''; lastPick = null; left = def.beat + (i < learn.length ? 0.9 : 0); L0.full = left; const m = list[seq[i]];
      strike(L0.teacher, m); for (const p of L0.people) if (p.student) strike(p, Math.random() < 0.88 ? m : list[Math.floor(Math.random() * list.length)], 0.35 + p.delay);
      beat(); draw();
    }
    left = 2.6; L0.full = left; draw();
    L0.tick = (dt) => { if (panelOpen()) return; input.enabled = false; left -= dt; fill.style.width = `${Math.max(0, left / L0.full) * 100}%`; if (left <= 0) { if (!done && i >= 0) { done = true; combo = 0; state = 'no'; left = 0.8; return draw(); } nextMove(); } if (L0.spin > 0) { L0.spin -= dt * 1.4; player.rot = Math.PI + Math.max(0, L0.spin) * Math.PI * 2; } };
  }

  // ---------- every frame
  let scanT = 0;
  function update(dt) {
    const it = getInterior(), place = getPlace();
    for (const L0 of [...lives]) if (L0.it !== it) {
      if (L0.solo && L0.stage !== 'running' && L0.stage !== 'leaving') { earn(L0.paid, L(tx('Workshop refund', 'החזר על סדנה'))); toast(L(tx('You left before the workshop, so the money was returned', 'יצאת לפני הסדנה, אז הכסף הוחזר')), 'info'); }
      if (L0.stage === 'running') { used(L0); if (cur === L0) closePanel(); }
      drop(L0);
    }
    scanT -= dt;
    if (scanT <= 0) {
      scanT = 0.5; const now = st().time.minutes;
      if (it) for (const def of CLASSES) {
        if (!def.days.length || ROOMS[def.room].place !== place?.id) continue; const start = dayStart(now) + def.hour * 60;
        if (!def.days.includes(clock().weekday) || now < start - JOIN_EARLY || now >= start + JOIN_LATE || cs().last?.[def.id] === start) continue;
        const mine = lives.find((l) => l.def === def && l.start === start);
        if (mine) { const e = signedTo(def.id, start); if (mine.stage === 'ready' && !!e !== !!mine.entry) { mine.entry = e; setZone(mine); } continue; }
        if (!lives.some((l) => l.def.room === def.room)) openSession(def, start);
      }
      for (const L0 of lives) if (L0.start != null && L0.stage === 'ready' && now >= L0.start + CLASS_LEN) leaveRoom(L0);
      lives = lives.filter((l) => l.people.length || l.stage !== 'leaving');
    }
    for (const L0 of [...lives]) {
      for (const p of [...L0.people]) {
        const root = p.c.root;
        if (p.wait > 0) { p.wait -= dt; p.c.animate(dt, 0, 'ground'); continue; }
        if (p.path.length) {
          const g = p.path[0], dx = g.x - root.position.x, dz = g.z - root.position.z, d = Math.hypot(dx, dz);
          if (d < 0.08) { p.path.shift(); if (!p.path.length) p.then?.(); } else { const k = Math.min(d, 2.3 * dt); root.position.x += (dx / d) * k; root.position.z += (dz / d) * k; const a = Math.atan2(dx, dz) - root.rotation.y; root.rotation.y += Math.atan2(Math.sin(a), Math.cos(a)) * Math.min(1, dt * 9); }
          p.c.animate(dt, 1); continue;
        }
        if (p.next) { p.next.at -= dt; if (p.next.at <= 0) { p.pose = p.next.m.pose; if (p.next.m.spin) p.spin = 1; p.next = null; } }
        if (p.spin > 0) p.spin -= dt * 1.4;
        root.rotation.y = p.rot + Math.max(0, p.spin || 0) * Math.PI * 2;
        const busy = L0.stage === 'running' && L0.def.kind !== 'moves';
        if (p.pose) p.c.animate(dt, 0, 'pose', { pose: p.pose }); else p.c.animate(dt, 0, p.seat ? 'sit' : 'ground', { seatY: 0.5, hold: busy });
      }
      L0.tick?.(dt);
    }
  }

  // ---------- the reception desk
  function openDesk(tab = 'timetable') {
    const card = (def, foot, extra) => { const T = teacherOf(def), n = cs().done[def.id] || 0; return h('div', { class: 'cl-card', style: { '--c': def.color } }, h('img', { src: T.pic, alt: '' }), h('div', { class: 'cl-info' },
      h('b', {}, icon(def.icon), ' ', L(def.name)), h('small', {}, `${L(T.name)} · ${L(ROOMS[def.room].name)}${n ? ` · ${L(levelOf(n)[1])}` : ''}`), h('p', {}, L(def.desc)), extra, foot)); };
    const render = (tb) => {
      const c = cs(), box = h('div', { class: 'cl-list' }), again = () => setPanelBody(render(tb));
      if (tb === 'timetable') for (const def of CLASSES.filter((d) => d.days.length && !d.event)) {
        const next = sessions(def, 6).find((x) => !signedTo(def.id, x)), mine = c.signed.find((e) => e.id === def.id);
        box.append(card(def, h('div', { class: 'row' },
          h('button', { class: 'btn small primary', onclick: () => { if (enroll(def.id)) again(); } }, L(tx(`One class · ${def.price} ₪`, `שיעור אחד · ${def.price} ₪`))),
          h('button', { class: 'btn small', onclick: () => { if (enroll(def.id, true)) again(); } }, L(tx(`Course of ${COURSE} · ${Math.round(def.price * COURSE * 0.8)} ₪`, `קורס ${COURSE} מפגשים · ${Math.round(def.price * COURSE * 0.8)} ₪`)))),
          h('div', { class: 'cl-when' }, def.days.map((d) => h('span', {}, `${wd(d)} ${ltr(hh(def.hour))}`)), h('em', {}, mine ? L(tx(`Registered: ${whenText(mine.start)}`, `רשום/ה: ${whenText(mine.start)}`)) : L(tx(`Next: ${whenText(next)}`, `הקרוב: ${whenText(next)}`))))));
      }
      if (tb === 'solo') { box.append(h('p', { class: 'hint' }, L(tx('Pay for a private workshop and the instructor comes in right now and teaches you.', 'משלמים על סדנה פרטית, והמדריך/ה מגיע/ה עכשיו ומעביר/ה אותה.'))));
        for (const def of CLASSES.filter((d) => !d.event && ROOMS[d.room].place === getPlace()?.id)) box.append(card(def, h('button', { class: 'btn small primary', onclick: () => hire(def.id) }, L(tx(`Invite now · ${soloPrice(def)} ₪`, `להזמין עכשיו · ${soloPrice(def)} ₪`))))); }
      if (tb === 'mine') {
        box.append(h('h4', {}, L(tx('My next classes', 'השיעורים הקרובים שלי'))));
        if (!c.signed.length) box.append(h('p', { class: 'hint' }, L(tx('You are not registered yet. Pick a class in the timetable!', 'עוד לא נרשמת לחוג. בוחרים אחד במערכת השעות!'))));
        for (const e of c.signed) box.append(h('div', { class: 'cl-row' }, h('b', {}, L(classById[e.id].name)), h('span', {}, whenText(e.start)), h('button', { class: 'btn small ghost', onclick: () => { cancelSession(e); again(); } }, L(tx('Cancel', 'ביטול')))));
        const dip = Object.entries(c.diplomas); if (dip.length) box.append(h('h4', {}, L(tx('Certificates', 'תעודות'))), ...dip.map(([id, d]) => h('div', { class: 'cl-cert', style: { '--c': classById[id].color } }, icon('trophy'), h('b', {}, L(classById[id].name)), h('small', {}, `${st().profile.charName} · ${t('day')} ${d}`))));
        if (c.art.length) box.append(h('h4', {}, L(tx('My paintings', 'הציורים שלי'))), h('div', { class: 'cl-gallery' }, c.art.map((a) => h('figure', {}, h('img', { src: a.img, alt: L(a.title) }), h('figcaption', {}, L(a.title))))));
      }
      return h('div', {}, tabs([['timetable', L(tx('Timetable', 'מערכת שעות'))], ['solo', L(tx('Private workshop', 'סדנה פרטית'))], ['mine', L(tx('My classes', 'החוגים שלי'))]], tb, (x) => setPanelBody(render(x))), box);
    };
    openPanel({ title: L(placeById.community.name), icon: 'palette', wide: true, body: render(['solo', 'mine'].includes(tab) ? tab : 'timetable') });
  }
  // the library desk: today's activity, the week and the stamp card
  function libraryWeek(again) {
    const c = cs(), wdNow = clock().weekday, today = libraryDay(wdNow), start = dayStart(st().time.minutes) + today.hour * 60, now = st().time.minutes, mine = signedTo(today.id, start), T = teacherOf(today);
    const live = now >= start - JOIN_EARLY && now < start + JOIN_LATE && c.last?.[today.id] !== start, gone = !live && (now >= start + JOIN_LATE || c.last?.[today.id] === start);
    const sign = (def, s) => h('button', { class: 'btn small', onclick: () => { const e = signedTo(def.id, s); if (e) cancelSession(e); else enroll(def.id); again(); } }, L(signedTo(def.id, s) ? tx('Cancel', 'ביטול') : tx('Save me a seat', 'לשמור לי מקום')));
    return h('div', { class: 'lb-week' },
      h('div', { class: 'lb-today', style: { '--c': today.color } }, h('img', { src: T.pic, alt: '' }), h('div', {}, h('small', {}, L(tx('Today at the library', 'היום בספרייה')) + ` · ${ltr(hh(today.hour))}`), h('h3', {}, icon(today.icon), ' ', L(today.name)), h('p', {}, L(today.desc)),
        live ? h('button', { class: 'btn small primary', onclick: () => { closePanel(); const Z = ROOMS.stage.zone, it = getInterior(); if (it && getPlace()?.id === 'library') { player.teleport(it.IX + Z[0], it.IZ + Z[1] + 1.4, Math.PI); cam.yaw = 0; } } }, L(tx('It is on now! Go to the stage', 'זה קורה עכשיו! לבמה'))) : gone ? h('em', {}, L(tx('Finished for today. See you tomorrow!', 'הסתיים להיום. נתראה מחר!'))) : h('div', { class: 'row' }, mine ? h('em', {}, icon('check'), ' ', L(tx('A seat is saved for you', 'נשמר לך מקום'))) : null, sign(today, start)))),
      h('div', { class: 'lb-days' }, Array.from({ length: 6 }, (_, k) => { const d = libraryDay((wdNow + k + 1) % 7), s = dayStart(now) + (k + 1) * 1440 + d.hour * 60, on = signedTo(d.id, s); return h('button', { class: on ? 'on' : '', style: { '--c': d.color }, onclick: () => { if (on) cancelSession(on); else { c.signed.push({ id: d.id, start: s, paid: 0 }); c.signed.sort((a, b) => a.start - b.start); markDirty(); toast(L(tx(`Seat saved: ${whenText(s)}`, `נשמר לך מקום: ${whenText(s)}`)), 'good'); } again(); } }, h('small', {}, wd((wdNow + k + 1) % 7)), icon(d.icon), h('b', {}, L(d.name)), on ? h('span', { class: 'tick' }, icon('check')) : null); })),
      h('div', { class: 'lb-card7' }, h('b', {}, L(tx('Stamp card: 7 activities = 150 ₪', 'כרטיסיית חותמות: 7 פעילויות = 150 ₪'))), stampCard()));
  }
  return { update, openDesk, hire, libraryWeek, get active() { return cur; }, get lives() { return lives; }, quit: () => cur && quit(cur) };
}
