// Galaxy Cinema: tickets with a chosen seat, snacks, the hall that goes dark and a real film on the big screen.
import * as THREE from 'three';
import { L, t } from '../core/i18n.js';
import { st, markDirty, pay, priceNow, earn, addXP, changeNeeds } from '../core/state.js';
import { bus } from '../core/events.js';
import { clock } from '../core/time.js';
import { h, toast, openPanel, closePanel, panelOpen, icon } from '../ui/dom.js';
import { duckMusic } from '../core/music.js';
import { buildCharacter, randomLook } from '../world/character.js';
import { buildFood } from '../world/foods3d.js';
import { Q } from '../world/mats.js';
import { nowShowing, filmById, filmLength } from '../film/films.js';
import { filmDay } from './citydays.js';
import { POSTERS } from '../film/posters.js';
import { createFilm } from '../film/stage.js';
import { createScore } from '../film/score.js';
import { SEATS, seatAt, SCREEN } from '../film/hall.js';

const tx = (en, he) => L({ en, he });
export const PRICE = 12;
const SNACKS = [{ id: 'popcorn', ic: 'popcorn', price: 6, n: 6, hunger: 3, name: { en: 'Popcorn', he: 'פופקורן' } }, { id: 'soda', ic: 'soda', price: 4, n: 5, hunger: 2, name: { en: 'Soda', he: 'שתייה' } }, { id: 'hotdog', ic: 'hotdog', price: 7, n: 4, hunger: 6, name: { en: 'Hot dog', he: 'נקניקייה' } }, { id: 'cotton', ic: 'lollipop', price: 3, n: 5, hunger: 1, name: { en: 'Cotton candy', he: 'שערות סבתא' } }];
export const cin = () => { const s = st(); s.cinema ||= { ticket: null, seen: {}, snacks: {} }; return s.cinema; };
// people already sitting in the hall; changes every few game hours
const taken = () => { const slot = Math.floor(st().time.minutes / 180), out = []; for (let i = 0; i < 40; i++) if ((((i + 3) * 7919 + slot * 104729) % 97) < 22) out.push(i); return out; };
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
const seatName = (i) => tx(`row ${Math.floor(i / SEATS) + 1}, seat ${i % SEATS + 1}`, `שורה ${Math.floor(i / SEATS) + 1}, מושב ${i % SEATS + 1}`);

export function openTickets(first = 'films') {
  const c = cin(); let pick = c.ticket?.film || nowShowing().find((f) => !c.seen[f.id])?.id || nowShowing()[0].id, seat = null, tab = first; const body = h('div', { class: 'cine' }), busy = taken();
  const stars = (id) => { const n = c.seen[id]?.stars || 0; return n ? h('span', { class: 'cine-stars', 'aria-label': tx(`Your rating: ${n} of 5`, `הדירוג שלך: ${n} מתוך 5`) }, ...Array.from({ length: n }, () => icon('star'))) : null; };
  const films = () => {
    const f = filmById(pick), out = [soon(), h('div', { class: 'cine-films' }, nowShowing().map((q) => h('button', { class: `cine-film ${q.id === pick ? 'on' : ''}`, 'data-film': q.id, 'aria-pressed': q.id === pick ? 'true' : 'false', onclick: () => { pick = q.id; render(); } }, h('img', { src: POSTERS[q.id].wide, alt: '', width: 720, height: 360 }), h('b', {}, L(q.name)), h('small', {}, icon('clock'), ' ', mmss(filmLength(q)), c.seen[q.id] ? h('i', { class: 'cine-seen' }, icon('check'), ' ', tx('Watched', 'צפיתם')) : null), stars(q.id)))), h('p', { class: 'cine-about' }, L(f.about))];
    if (c.ticket) out.push(stub(), h('p', { class: 'hint' }, tx('Go through one of the doors into the hall and sit in your seat. The film starts when you sit down.', 'נכנסים לאולם דרך אחת הדלתות ומתיישבים במושב שלכם. הסרט מתחיל כשמתיישבים.')));
    else out.push(h('h4', {}, tx('Choose a seat', 'בוחרים מושב')), h('div', { class: 'cine-map' }, h('div', { class: 'cine-screen' }, tx('SCREEN', 'המסך')), [0, 1, 2, 3].map((r) => h('div', { class: 'cine-row' }, Array.from({ length: SEATS }, (_, k) => { const i = r * SEATS + k, no = busy.includes(i); return h('button', { class: `cine-seat ${i === seat ? 'on' : ''}`, disabled: no, 'data-seat': i, 'aria-label': seatName(i) + (no ? tx(' (taken)', ' (תפוס)') : ''), onclick: () => { seat = i; render(); } }, k + 1); })))),
      h('button', { class: 'btn primary cine-buy', disabled: seat === null, onclick: buy }, icon('ticket'), ' ', seat === null ? tx('Choose a seat on the map', 'בוחרים מושב במפה') : tx(`Buy a ticket · ${seatName(seat)} · ${priceNow(PRICE)} ₪`, `לקנות כרטיס · ${seatName(seat)} · ${priceNow(PRICE)} ₪`)));
    return out;
  };
  // the film that is being shot right now
  const soon = () => { const d = clock().day, q = Array.from({ length: 11 }, (_, i) => filmDay(d + i)).find((e) => e?.kind === 'premiere'), f = q && filmById(q.id); if (!f || nowShowing().includes(f)) return null; return h('div', { class: 'cine-soon' }, h('img', { src: POSTERS[f.id].wide, alt: '', width: 720, height: 360 }), h('div', {}, h('small', {}, tx('Coming soon', 'בקרוב')), h('b', {}, L(f.name)), h('span', {}, tx(`Gala premiere on day ${q.day} at 19:00`, `הקרנת בכורה חגיגית ביום ${q.day} ב־19:00`)))); };
  const stub = () => { const f = filmById(c.ticket.film); return h('div', { class: 'cine-stub', style: { '--c1': f.colors[0], '--c2': f.colors[1] } }, h('img', { src: POSTERS[f.id].tall, alt: '', width: 440, height: 640 }), h('div', {}, h('small', {}, tx('Galaxy Cinema · admit one', 'קולנוע גלקסי · כרטיס יחיד')), h('b', {}, L(f.name)), h('span', {}, seatName(c.ticket.seat))), h('i', {}, icon('ticket'))); };
  const buy = () => { if (!pay(PRICE, tx('Cinema ticket', 'כרטיס לקולנוע'))) return toast(t('no_money'), 'bad'); c.ticket = { film: pick, seat }; markDirty(); bus.emit('cinemaTicket', { film: pick }); toast(tx('Enjoy the film!', 'צפייה מהנה!'), 'good'); render(); };
  const snacks = () => [h('p', {}, tx('Take something tasty into the film. You eat it in your seat.', 'קחו משהו טעים לסרט. אוכלים אותו במושב.')), h('div', { class: 'items' }, SNACKS.map((q) => h('div', { class: 'item' }, h('div', { class: 'item-icon' }, icon(q.ic)), h('div', { class: 'item-name' }, L(q.name)), h('div', { class: 'item-sub' }, c.snacks[q.id] ? tx(`In your hands: ${c.snacks[q.id]} bites`, `אצלכם: ${c.snacks[q.id]} ביסים`) : tx(`${q.n} bites`, `${q.n} ביסים`)), h('button', { class: 'btn small primary', 'data-snack': q.id, onclick: () => { if (!pay(q.price, L(q.name))) return toast(t('no_money'), 'bad'); c.snacks[q.id] = (c.snacks[q.id] || 0) + q.n; markDirty(); render(); } }, `${priceNow(q.price)} ₪`))))];
  const render = () => { const top = body.closest('.panel-body')?.scrollTop || 0; body.innerHTML = ''; body.append(h('div', { class: 'tabs', role: 'tablist' }, [['films', 'film', tx('Films and tickets', 'סרטים וכרטיסים')], ['snacks', 'popcorn', tx('Snacks', 'חטיפים')]].map(([k, ic, n]) => h('button', { class: `tab ${tab === k ? 'on active' : ''}`, role: 'tab', 'aria-selected': tab === k ? 'true' : 'false', onclick: () => { tab = k; render(); } }, icon(ic), ' ', n))), ...(tab === 'films' ? films() : snacks())); const sc = body.closest('.panel-body'); if (sc) sc.scrollTop = top; };
  render(); return body;
}

export function createCinema({ scene, renderer, player, cam, input, getInterior }) {
  let it = null, hall = null, show = null, people = [], still = 0, stillT = 0; const V = new THREE.Vector3(), W = new THREE.Vector3(), texs = [];
  const self = { get active() { return !!show; }, get show() { return show; }, openTickets };
  const loader = new THREE.TextureLoader(), pics = () => { if (texs.length !== nowShowing().length) { texs.forEach((q) => q.dispose()); texs.length = 0; for (const f of nowShowing()) { const q = loader.load(POSTERS[f.id].wide); q.colorSpace = THREE.SRGBColorSpace; q.repeat.set(1, 0.8); q.offset.set(0, 0.1); texs.push(q); } } return texs; };
  function arrive(now) {
    it = now; hall = now?.cinema || null; people = []; if (!hall) return;
    const mine = cin().ticket?.seat; for (const i of (cin().ticket?.gala ? Array.from({ length: 18 }, (_, k) => (k * 7) % 40) : taken()).slice(0, Q.level === 'low' ? 5 : cin().ticket?.gala ? 16 : 9)) { if (i === mine) continue; const q = seatAt(i), ch = buildCharacter(randomLook()); ch.root.position.set(it.IX + q.x, q.y, it.IZ + q.z); ch.root.rotation.y = Math.PI; ch.busy = true; ch.animate(0.4, 0, 'sit', { seatY: 0.52 }); it.addPerson(ch); people.push(ch); }
    hall.screen.material.map = pics()[0]; hall.screen.material.needsUpdate = true;
    for (const s of [-1, 1]) it.zones.push({ kind: 'class', cine: true, x: it.IX + s * 9.2, z: it.IZ - 1.6, r: 2.7, get label() { return cin().ticket ? tx('Sit in your seat and start the film', 'להתיישב במושב ולהתחיל את הסרט') : tx('You need a ticket from the desk', 'צריך כרטיס מהקופה'); }, act: () => (cin().ticket ? start() : openPanel({ title: tx('Galaxy Cinema', 'קולנוע גלקסי'), icon: 'film', body: openTickets(), wide: true })) });
  }
  function start() {
    const c = cin(), def = filmById(c.ticket.film); if (!def) { c.ticket = null; return; } const seat = seatAt(c.ticket.seat), x = it.IX + seat.x, z = it.IZ + seat.z; const set = st().settings;
    show = { def, seat, x, z, t: 0, dim: 0, view: innerWidth < innerHeight ? 'big' : 'seat', mix: innerWidth < innerHeight ? 1 : 0, old: { fov: cam.camera.fov, yaw: cam.yaw, x: player.pos.x, z: player.pos.z }, lights: [], eat: 0 };
    it.group.traverse((o) => { if (o.isLight && o !== hall.beam) show.lights.push([o, o.intensity]); }); show.beam0 = hall.beam.intensity; show.beamC = hall.beam.color.getHex();
    const zero = set.sound === false, vol = zero ? 0 : 0.3 + 0.55 * (set.musicVol ?? 0.5); show.score = createScore(vol); duckMusic(true); show.film = createFilm(def, { quality: Q.level, score: show.score, onSay: say });
    input.enabled = false; player.setVehicle(null); player.teleport(x, z, Math.PI); player.sitAt({ x, z, rot: Math.PI, y: seat.y, seatY: 0.52, lock: true }); ui(); document.body.classList.add('in-cinema'); bus.emit('cinemaStart', { film: def.id });
  }
  // ---- what the viewer sees over the picture: subtitles, progress, snacks and two buttons
  let el = null;
  function ui() {
    el = { root: h('div', { class: 'cinema-ui', role: 'region', 'aria-label': tx('Film', 'סרט') }) }; el.sub = h('p', { class: 'cinema-sub', 'aria-live': 'polite' }); el.fill = h('i'); el.bar = h('div', { class: 'cinema-bar' }, el.fill); el.snacks = h('div', { class: 'cinema-snacks' });
    el.view = h('button', { class: 'btn small', onclick: () => { show.view = show.view === 'big' ? 'seat' : 'big'; label(); } }); el.quit = h('button', { class: 'btn small', onclick: () => finish(false) }, icon('logout'), ' ', tx('Leave', 'לצאת'));
    const label = () => { el.view.replaceChildren(icon('eye'), ' ', show.view === 'big' ? tx('View from my seat', 'מבט מהמושב') : tx('Full screen', 'מסך מלא')); }; label(); el.root.append(el.sub, h('div', { class: 'cinema-tools' }, el.view, el.snacks, el.quit), el.bar); document.getElementById('ui').append(el.root); drawSnacks();
  }
  function drawSnacks() { const c = cin(); el.snacks.replaceChildren(...SNACKS.filter((q) => c.snacks[q.id] > 0).map((q) => h('button', { class: 'btn small cinema-eat', 'data-eat': q.id, 'aria-label': tx(`Eat: ${q.name.en}`, `לאכול: ${q.name.he}`), onclick: () => { if (--c.snacks[q.id] <= 0) delete c.snacks[q.id]; changeNeeds({ hunger: q.hunger, fun: 1 }); markDirty(); show.score.sfx('pop'); drawSnacks(); } }, icon(q.ic), ' ', String(c.snacks[q.id])))); const id = SNACKS.find((q) => c.snacks[q.id])?.id; if (show.food && show.foodId !== id) { it.group.remove(show.food); show.food = null; } if (id && !show.food) { const f = buildFood(id); if (f) { f.scale.setScalar(0.17); f.position.set(show.seat.x + 0.37, show.seat.y + 0.68, show.seat.z - 0.12); it.group.add(f); show.food = f; show.foodId = id; } } }
  const say = (line, who) => { if (!el) return; el.sub.replaceChildren(); if (line) el.sub.append(who ? h('b', {}, `${L(who)}: `) : '', line.txt); };
  function finish(done) {
    if (!show) return; const S = show, c = cin(); show = null; S.score.stop(); duckMusic(false); el.root.remove(); el = null; document.body.classList.remove('in-cinema'); input.enabled = true;
    cam.camera.fov = S.old.fov; cam.camera.updateProjectionMatrix(); const same = it && getInterior() === it; if (same) { S.lights.forEach(([o, v]) => { o.intensity = v; }); hall.beam.intensity = S.beam0; hall.beam.color.setHex(S.beamC); hall.screen.material.map = pics()[0]; if (S.food) it.group.remove(S.food); player.seat = null; player.teleport(S.old.x, S.old.z, 0); cam.yaw = Math.PI; cam.snap?.(player.pos); } S.film.dispose();
    if (done) { const f = S.def, was = c.seen[f.id], gala = !!c.ticket?.gala; c.ticket = null; c.seen[f.id] = { n: (was?.n || 0) + 1, stars: was?.stars || 0 }; markDirty(); changeNeeds({ fun: 40 }); addXP(was ? 10 : 25); bus.emit('movie', { film: f.id }); const all = !c.allGift && nowShowing().every((q) => c.seen[q.id]); if (all) { c.allGift = true; earn(60, tx('Film fan prize', 'פרס חובבי הקולנוע')); } rate(f, all, gala); }
    else toast(tx('Your ticket is still valid. Sit down again whenever you like.', 'הכרטיס שלכם עדיין בתוקף. אפשר לחזור ולהתיישב מתי שרוצים.'));
  }
  function rate(f, all, gala) {
    const c = cin(), row = h('div', { class: 'cine-rate' }), draw = () => row.replaceChildren(...[1, 2, 3, 4, 5].map((n) => h('button', { class: n <= c.seen[f.id].stars ? 'on' : '', 'aria-label': tx(`${n} stars`, `${n} כוכבים`), onclick: () => { c.seen[f.id].stars = n; markDirty(); draw(); } }, icon('star')))); draw();
    openPanel({ title: L(f.name), icon: 'film', onClose: () => gala && setTimeout(() => bus.emit('galaEnd', { film: f.id }), 60), body: h('div', { class: 'cine' }, h('img', { class: 'cine-still', src: POSTERS[f.id].wide, alt: '', width: 720, height: 360 }), h('h4', {}, tx('How was the film?', 'איך היה הסרט?')), row, all ? h('p', { class: 'cine-gift' }, icon('gift'), ' ', tx('You have watched every film! The cinema gives you 60 ₪.', 'צפיתם בכל הסרטים! הקולנוע נותן לכם 60 ₪ במתנה.')) : null, h('button', { class: 'btn primary', onclick: closePanel }, tx('Done', 'סיום'))) });
  }
  self.leave = () => finish(false);
  addEventListener('keydown', (e) => { if (show && e.code === 'Escape' && !panelOpen()) { e.stopPropagation(); finish(false); } }, true);
  self.update = (dt) => {
    const now = getInterior(); if (now !== it) { if (show) finish(false); arrive(now); } if (!hall) return;
    for (const c of people) c.animate(dt, 0, 'sit', { seatY: 0.52 });
    if (!show) { stillT += dt; if (stillT > 5) { stillT = 0; still = (still + 1) % nowShowing().length; hall.screen.material.map = pics()[still]; } return; }
    const S = show; S.t += dt; S.dim = Math.min(1, S.dim + dt / 1.8); const e = S.dim * S.dim * (3 - 2 * S.dim); S.lights.forEach(([o, v]) => { o.intensity = v * (1 - 0.95 * e); }); for (const o of scene.children) if (o.isLight) o.intensity *= 1 - 0.8 * e;
    if (!S.film.ready) S.film.build(); else if (S.dim >= 1) {
      if (!S.on) { S.on = true; hall.screen.material.map = S.film.texture; hall.screen.material.needsUpdate = true; } S.film.update(dt); S.score.tick(); if (Q.level !== 'low' || (S.skip = !S.skip)) S.film.render(renderer);
      if (S.film.t > S.film.dur - 6 && !S.clap) { S.clap = true; S.score.sfx('clap'); for (const p of people) p.wave = 2.5; } if (el) el.fill.style.width = `${S.film.t / S.film.dur * 100}%`; if (S.film.ended) return finish(true);
      const sk = S.film.set?.hemi?.[0] ?? 0xffffff; hall.beam.color.setHex(sk); hall.beam.intensity = 9 + Math.sin(S.t * 2.1) * 1.2;
    }
    // camera: behind your own head, or straight in front of the screen
    S.mix += Math.sign((S.view === 'big' ? 1 : 0) - S.mix) * Math.min(Math.abs((S.view === 'big' ? 1 : 0) - S.mix), dt / 1.1); const k = S.mix * S.mix * (3 - 2 * S.mix), C = cam.camera, a = C.aspect, d = 7; const tanW = SCREEN.w * 0.51 / d, tanH = SCREEN.h * 0.51 / d, fBig = 2 * Math.atan(Math.max(tanH, tanW / a)) * 180 / Math.PI;
    V.set(it.IX + S.seat.x * 0.82 + 0.35, S.seat.y + 1.72, Math.min(it.IZ + 1.45, S.z + 1.5)); W.set(it.IX, SCREEN.y, it.IZ + SCREEN.z + d); const dz = V.z - (it.IZ + SCREEN.z), fSeat = Math.min(80, 2 * Math.atan(SCREEN.w * 0.66 / dz / a) * 180 / Math.PI); V.lerp(W, k); C.position.copy(V); W.set(it.IX + S.seat.x * 0.16 * (1 - k), SCREEN.y - 0.25 * (1 - k), it.IZ + SCREEN.z); C.up.set(0, 1, 0); C.lookAt(W); C.fov = fSeat + (fBig - fSeat) * k; C.updateProjectionMatrix();
  };
  return self;
}
