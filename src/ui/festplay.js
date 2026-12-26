// Everything you do at the plaza festival: food stalls, five prize games that pay in tickets, the ticket shop,
// the city's free gift, the photo corner, and joining the stage shows.
import { h, openPanel, closePanel, setPanelBody, toast, icon } from './dom.js';
import { L } from '../core/i18n.js';
import { st, pay, earn, addXP, changeNeeds, addItem, markDirty } from '../core/state.js';
import { clock } from '../core/time.js';
import { bus } from '../core/events.js';
import { foodCatalog } from './shops.js';
import { good, bad, pop, shuffle } from './classplay.js';
import { SHOWS, LANTERN, tickets, festNow, saturdayTheme } from '../game/festdata.js';

const tx = (en, he) => L({ en, he }), rand = (a, b) => a + Math.random() * (b - a);
const poor = () => toast(tx('Not enough money', 'אין מספיק כסף'), 'bad');
const chip = () => h('span', { class: 'ft-chip' }, icon('ticket'), h('b', {}, String(tickets())), tx('tickets', 'כרטיסים'));
export const TICKET_PRIZES = [
  { id: 'balloon', icon: 'balloon', cost: 2, name: tx.bind(null, 'Balloon', 'בלון') },
  { id: 'toy', icon: '🪀', cost: 5, name: tx.bind(null, 'Yo-yo', 'יו-יו') },
  { id: 'prize_0', icon: '🧸', cost: 8, name: tx.bind(null, 'Teddy bear', 'דובי') },
  { cloth: 'hat_party', icon: 'party', cost: 10, name: tx.bind(null, 'Party hat', 'כובע מסיבה') },
  { cloth: 'hat_top', icon: 'wand', cost: 18, name: tx.bind(null, 'Magician’s top hat', 'צילינדר של קוסם') },
  { cloth: 'hat_crown', icon: '👑', cost: 30, name: tx.bind(null, 'Festival crown', 'כתר הפסטיבל') },
];

// runs a game loop that stops by itself when the panel closes
function arena(title, ic, cls, hint) {
  let raf = 0, live = true, last = performance.now(); const G = { onTick: null, over: false, timers: [] };
  const info = h('div', { class: 'ft-info' }), field = h('div', { class: 'ft-field ' + cls }), foot = h('div', { class: 'ft-foot' });
  openPanel({ title, icon: ic, cls: 'ft-panel', body: h('div', { class: 'ft' }, h('p', { class: 'ft-hint' }, hint), info, field, foot), onClose: () => { live = false; cancelAnimationFrame(raf); G.timers.forEach(clearTimeout); } });
  const loop = (n) => { if (!live) return; const dt = Math.min(0.05, (n - last) / 1000); last = n; if (!G.over) G.onTick?.(dt); raf = requestAnimationFrame(loop); }; raf = requestAnimationFrame(loop);
  return Object.assign(G, { info, field, foot, say: (...x) => info.replaceChildren(...x.map((v) => h('span', {}, v))), later: (f, ms) => G.timers.push(setTimeout(() => live && f(), ms)) });
}
// score 0..1 → tickets, fun and XP
function finish(G, score, text, again) {
  if (G.over) return; G.over = true; const n = Math.max(1, Math.round(score * 6)), f = st().fair; tickets(); f.tickets += n; f.played = (f.played || 0) + 1; changeNeeds({ fun: 12 + Math.round(score * 10) }); addXP(6 + Math.round(score * 8)); markDirty(); (score >= 0.5 ? good : pop)(); bus.emit('fairGame', { score });
  G.later(() => setPanelBody(h('div', { class: 'ft-end' }, h('div', { class: 'ft-stars' }, [0.2, 0.5, 0.85].map((k) => h('i', { class: score >= k ? 'on' : '' }, icon('star')))), h('h3', {}, text), h('p', { class: 'ft-won' }, icon('ticket'), tx(`+${n} tickets`, `+${n} כרטיסים`)), chip(),
    h('div', { class: 'row' }, again ? h('button', { class: 'btn', onclick: again }, tx('Play again', 'לשחק שוב')) : null, h('button', { class: 'btn primary ft-done', onclick: closePanel }, tx('Great!', 'מעולה!'))))), 700);
}

const GAMES = {
  darts(again) {
    let left = 8, hits = 0, time = 20; const G = arena(tx('Balloon darts', 'חצים ובלונים'), 'balloon', 'ft-darts', tx('8 darts. Tap the balloons as they float up!', '8 חצים. לוחצים על הבלונים בזמן שהם עולים!'));
    const bs = Array.from({ length: 7 }, (_, i) => { const e = h('button', { class: 'ft-bal', 'aria-label': tx('Balloon', 'בלון'), style: { background: ['#ff4d6d', '#ffb703', '#06c48f', '#3f9bff', '#a974ff'][i % 5] } }), b = { e, x: 6 + i * 13, y: rand(10, 95), v: rand(16, 34) }; e.onpointerdown = (ev) => { ev.stopPropagation(); if (left <= 0 || G.over) return; left--; hits++; pop(); e.classList.add('pop'); G.later(() => { e.classList.remove('pop'); b.y = -20; }, 180); done(); }; G.field.append(e); return b; });
    G.field.onpointerdown = () => { if (left <= 0 || G.over) return; left--; bad(); done(); };
    const done = () => { if (left <= 0) finish(G, hits / 8, tx(`${hits} of 8 balloons!`, `${hits} מתוך 8 בלונים!`), again); };
    G.onTick = (dt) => { time -= dt; for (const b of bs) { b.y += b.v * dt; if (b.y > 105) { b.y = -20; b.v = rand(16, 34); } b.e.style.left = b.x + '%'; b.e.style.bottom = b.y + '%'; } G.say(tx(`Darts: ${left}`, `חצים: ${left}`), tx(`Hits: ${hits}`, `פגיעות: ${hits}`), `${Math.max(0, Math.ceil(time))}″`); if (time <= 0) { left = 0; done(); } };
  },
  ducks(again) {
    let picks = 3, sum = 0; const G = arena(tx('Lucky ducks', 'ברווזי המזל'), 'duck', 'ft-ducks', tx('Pick 3 ducks. The number under each duck is your score!', 'בוחרים 3 ברווזים. המספר שמתחת לכל ברווז הוא הניקוד!'));
    const ds = shuffle([3, 3, 2, 2, 2, 1, 1, 1]).map((n, i) => { const e = h('button', { class: 'ft-duck', 'aria-label': tx('Duck', 'ברווז') }, h('i', { class: 'body' }), h('i', { class: 'head' }), h('b', {}, String(n))), d = { e, x: (i % 4) * 25, r: Math.floor(i / 4) }; e.onpointerdown = () => { if (picks <= 0 || d.up) return; d.up = true; picks--; sum += n; e.classList.add('up'); n === 3 ? good() : pop(); if (!picks) G.later(() => finish(G, sum / 9, tx(`${sum} points of 9!`, `${sum} נקודות מתוך 9!`), again), 700); }; G.field.append(e); return d; });
    G.onTick = (dt) => { for (const d of ds) { if (!d.up) { d.x += (d.r ? -1 : 1) * 11 * dt; if (d.x > 100) d.x = -14; if (d.x < -14) d.x = 100; } d.e.style.left = d.x + '%'; d.e.style.top = (d.r ? 54 : 14) + Math.sin(performance.now() / 300 + d.x) * 1.5 + '%'; } G.say(tx(`Ducks left: ${picks}`, `נשארו לבחור: ${picks}`), tx(`Points: ${sum}`, `נקודות: ${sum}`)); };
  },
  rings(again) {
    let left = 5, hits = 0, t = 0, fly = null; const G = arena(tx('Ring toss', 'זריקת טבעות'), 'target', 'ft-rings', tx('Throw when the ring is right above a bottle!', 'זורקים כשהטבעת בדיוק מעל בקבוק!'));
    const pegs = [18, 50, 82].map((x) => { const e = h('i', { class: 'ft-peg', style: { left: x + '%' } }); G.field.append(e); return { x, e }; }), ring = h('i', { class: 'ft-ring' }); G.field.append(ring);
    const b = h('button', { class: 'btn primary ft-go', onclick: () => { if (fly || left <= 0) return; left--; fly = { x: 50 + Math.sin(t) * 44, y: 8 }; } }, tx('Throw!', 'לזרוק!')); G.foot.append(b);
    G.onTick = (dt) => { if (fly) { fly.y += 150 * dt; const p = pegs.find((q) => Math.abs(q.x - fly.x) < 6.5); if (fly.y >= (p ? 48 : 78)) { if (p) { hits++; good(); G.field.append(h('i', { class: 'ft-ring on', style: { left: p.x + '%', top: 62 - (p.n = (p.n || 0) + 1) * 5 + '%' } })); } else bad(); fly = null; if (left <= 0) return finish(G, hits / 5, tx(`${hits} of 5 rings!`, `${hits} מתוך 5 טבעות!`), again); } } else t += dt * (1.9 + (5 - left) * 0.18); ring.style.left = (fly ? fly.x : 50 + Math.sin(t) * 44) + '%'; ring.style.top = (fly ? fly.y : 8) + '%'; G.field.dataset.x = fly ? '' : String(50 + Math.sin(t) * 44); G.say(tx(`Rings: ${left}`, `טבעות: ${left}`), tx(`Landed: ${hits}`, `נכנסו: ${hits}`)); };
  },
  hammer(again) {
    let tries = 3, best = 0, t = 0, hit = null; const G = arena(tx('Strength hammer', 'פטיש הכוח'), 'bolt', 'ft-hammer', tx('Swing when the bar is full. You have 3 swings, the best one counts!', 'מכים כשהמד מלא. יש 3 מכות, והטובה ביותר נחשבת!'));
    const bar = h('div', { class: 'ft-pow' }, h('i')), tower = h('div', { class: 'ft-tower' }, h('b', {}, icon('bell')), h('i')); G.field.append(tower, bar);
    G.foot.append(h('button', { class: 'btn primary ft-go', onclick: () => { if (hit || tries <= 0) return; tries--; const k = 0.5 + 0.5 * Math.sin(t); hit = { k, a: 0 }; best = Math.max(best, k); } }, tx('Swing!', 'להכות!')));
    G.onTick = (dt) => { if (hit) { hit.a += dt * 1.3; tower.lastChild.style.bottom = Math.sin(Math.min(1, hit.a) * Math.PI) * hit.k * 84 + '%'; if (!hit.rang && hit.a > 0.5) { hit.rang = true; hit.k > 0.93 ? good() : pop(); tower.classList.toggle('win', hit.k > 0.93); } if (hit.a >= 1) { hit = null; if (tries <= 0) return finish(G, best > 0.93 ? 1 : best * 0.85, best > 0.93 ? tx('Ding! You rang the bell!', 'דינג! הפעמון צלצל!') : tx(`${Math.round(best * 100)}% strength!`, `כוח של ${Math.round(best * 100)}%!`), again); } } else t += dt * 4.4; const k = 0.5 + 0.5 * Math.sin(t); bar.firstChild.style.width = k * 100 + '%'; G.field.dataset.k = String(k); G.say(tx(`Swings: ${tries}`, `מכות: ${tries}`), tx(`Best: ${Math.round(best * 100)}%`, `הכי טוב: ${Math.round(best * 100)}%`)); };
  },
  wheel(again) {
    const P = [1, 3, 0, 2, 6, 1, 4, 0, 2, 5], money = 10; let a = 0; const G = arena(tx('Wheel of fortune', 'גלגל המזל'), 'star', 'ft-wheelbox', tx('Every slice wins: tickets, or 10 ₪ on the gold coins!', 'כל פרוסה זוכה: כרטיסים, או 10 ₪ במטבעות הזהב!'));
    const w = h('div', { class: 'ft-wheel' }, P.map((n, i) => h('span', { style: { transform: `rotate(${i * 36 + 18}deg)` } }, n ? String(n) : h('em', {}, icon('coin'))))); G.field.append(w, h('i', { class: 'ft-pin' }));
    const b = h('button', { class: 'btn primary ft-go', onclick: () => { b.disabled = true; const i = Math.floor(Math.random() * 10); a = 360 * 5 - (i * 36 + 18); w.style.transform = `rotate(${a}deg)`; G.later(() => { if (!P[i]) earn(money, 'fair_prize'); finish(G, P[i] / 6, P[i] ? tx('Winner!', 'זכית!') : tx('You won 10 ₪!', 'זכית ב־10 ₪!'), again); }, 3400); } }, tx('Spin!', 'לסובב!')); G.foot.append(b);
  },
};

function giftShop() {
  const s = st(), items = [['balloon', 'balloon', 2, tx('Balloon', 'בלון')], ['bracelet', 'bracelet', 6, tx('Friendship bracelet', 'צמיד חברות')], ['toy', '🪀', 4, tx('Yo-yo', 'יו-יו')], ['craft', 'palette', 5, tx('Craft kit', 'ערכת יצירה')]];
  const card = (ic, name, btn) => h('div', { class: 'ft-item' }, h('div', { class: 'ft-ic' }, icon(ic)), h('b', {}, name), btn);
  const render = () => h('div', { class: 'ft' }, h('div', { class: 'ft-bar' }, h('h3', {}, tx('Prizes for tickets', 'פרסים בכרטיסים')), chip()),
    h('div', { class: 'ft-items' }, TICKET_PRIZES.map((p) => { const own = p.cloth && s.wardrobe.includes(p.cloth); return card(p.icon, p.name(), h('button', { class: 'btn small primary', disabled: own || tickets() < p.cost ? true : null, onclick: () => { if (tickets() < p.cost) return; s.fair.tickets -= p.cost; if (p.cloth) { s.wardrobe.push(p.cloth); toast(tx('New in your wardrobe!', 'חדש בארון הבגדים!'), 'good'); } else { addItem(p.id); toast(tx('Added to your bag', 'נוסף לתיק'), 'good'); } good(); markDirty(); setPanelBody(render()); } }, own ? tx('Yours', 'שלך') : [icon('ticket'), ` ${p.cost}`])); })),
    h('h3', {}, tx('Gifts to buy', 'מתנות לקנייה')), h('div', { class: 'ft-items' }, items.map(([id, ic, price, name]) => card(ic, name, h('button', { class: 'btn small', onclick: () => { if (!pay(price, name)) return poor(); addItem(id); if (id === 'craft') changeNeeds({ fun: 20 }); toast(tx('Added to your bag', 'נוסף לתיק'), 'good'); } }, `${price} ₪`)))));
  openPanel({ title: tx('Gifts and prizes', 'מתנות ופרסים'), icon: 'gift', wide: true, body: render() });
}

export function openFestStall(s, ctx) {
  if (s.kind === 'food') return openPanel({ title: L(s.name), icon: s.icon, wide: true, body: foodCatalog(null, 'fair', null, s.menu) });
  if (s.kind === 'gifts') return giftShop();
  if (s.kind === 'wish') { const f = st().fair, d = clock().day; ctx.fest.launch(); if (f.wishDay !== d) { f.wishDay = d; changeNeeds({ fun: 15 }); addXP(15); markDirty(); } return toast(tx('Make a wish! Your lantern is on its way up', 'להביע משאלה! הפנס שלך עולה לשמיים'), 'good', 4000); }
  if (s.kind === 'free') {
    const f = st().fair, d = clock().day; if (f.freeDay === d) return toast(tx('You already took today’s gift. See you at the next festival!', 'כבר לקחת מתנה היום. נתראה בפסטיבל הבא!'), 'bad');
    f.freeDay = d; tickets(); f.tickets += 5; addItem('balloon'); addXP(10); changeNeeds({ fun: 10 }); markDirty(); good();
    return openPanel({ title: L(s.name), icon: 'gift', body: h('div', { class: 'ft-end' }, h('div', { class: 'ft-big' }, icon('gift')), h('h3', {}, tx('Happy festival!', 'פסטיבל שמח!')), h('p', { class: 'ft-won' }, icon('ticket'), tx('+5 tickets and a balloon', '+5 כרטיסים ובלון')), h('button', { class: 'btn primary ft-done', onclick: closePanel }, tx('Thank you!', 'תודה!'))) });
  }
  if (s.kind === 'photo') {
    const pl = ctx.player(); ctx.face(Math.atan2(-pl.x, -pl.z));
    const shot = ctx.takePhoto({ filter: 'warm', sticker: 'party', selfie: true }), S = st(); S.stats.photos++; bus.emit('photo'); changeNeeds({ fun: 6 });
    return openPanel({ title: L(s.name), icon: 'camera', body: h('div', { class: 'ft-end' }, h('img', { class: 'shot ft-shot', src: shot, alt: '' }), h('button', { class: 'btn primary ft-done', onclick: () => { S.photos.unshift(shot); S.photos.length = Math.min(S.photos.length, 12); markDirty(); closePanel(); toast(tx('Saved to your gallery', 'נשמר בגלריה'), 'good'); } }, tx('Save to my gallery', 'לשמור בגלריה שלי'))) });
  }
  const play = () => { if (!pay(s.price, L(s.name))) return poor(); GAMES[s.id](play); }; play();
}

// ---------- joining a stage show (free)
function rhythm(id) {
  const lanes = id === 'dance' ? 4 : 2, N = 22; let t = -1.4, hits = 0, k = 0; const G = arena(L(SHOWS[id].name), SHOWS[id].icon, 'ft-beat', id === 'dance' ? tx('Tap each arrow when it reaches the line!', 'לוחצים על כל חץ כשהוא מגיע לקו!') : tx('Hit the drum when the note reaches the line!', 'מכים בתוף כשהתו מגיע לקו!'));
  const notes = Array.from({ length: N }, (_, i) => ({ at: i * 0.62 + 0.6, l: Math.floor(Math.random() * lanes) })), W = 100 / lanes, G4 = id === 'dance' ? ['←', '↑', '↓', '→'] : ['●', '✦'];
  G.field.append(h('i', { class: 'ft-line' })); for (const n of notes) G.field.append((n.e = h('b', { class: 'ft-note l' + n.l, style: { left: n.l * W + W / 2 + '%' } }, G4[n.l])));
  const hit = (l) => { const n = notes.filter((x) => !x.done && x.l === l).sort((a, b) => Math.abs(a.at - t) - Math.abs(b.at - t))[0]; if (n && Math.abs(n.at - t) < 0.24) { n.done = true; hits++; n.e.classList.add('hit'); pop(); } else bad(); };
  G.foot.append(h('div', { class: 'ft-pads', dir: 'ltr' }, G4.map((x, l) => h('button', { class: 'ft-pad l' + l, onpointerdown: () => hit(l) }, x))));
  G.onTick = (dt) => { t += dt; k = 0; for (const n of notes) { const y = 82 - (n.at - t) * 48; n.e.style.top = y + '%'; if (!n.done && n.at - t < -0.26) { n.done = true; n.e.classList.add('miss'); } if (n.done) k++; } const nx = notes.find((n) => !n.done); G.field.dataset.next = nx && Math.abs(nx.at - t) < 0.12 ? String(nx.l) : ''; G.say(`${k}/${N}`, tx(`On the beat: ${hits}`, `בקצב: ${hits}`)); if (t > notes[N - 1].at + 0.7) finish(G, hits / N, tx('The crowd cheers for you!', 'הקהל מריע לך!')); };
}
function cups() {
  let round = 0, wins = 0, open = false; const G = arena(L(SHOWS.magic.name), 'wand', 'ft-cups', tx('Follow the cup with the bunny!', 'עוקבים אחרי הכוס עם הארנב!'));
  const cs = [0, 1, 2].map((i) => { const c = { p: i, e: h('button', { class: 'ft-cup', 'aria-label': tx('Cup', 'כוס') }, h('i', { class: 'bun' }), h('i', { class: 'cup' })) }; c.e.onpointerdown = () => { if (!open) return; open = false; const ok = c === cs[star]; cs.forEach((x) => x.e.classList.add('lift')); ok ? (wins++, good()) : bad(); round++; G.later(() => (round >= 3 ? finish(G, wins / 3, tx(`${wins} of 3. Magic!`, `${wins} מתוך 3. קסם!`)) : next()), 1100); }; G.field.append(c.e); return c; }); let star = 0;
  const place = () => { cs.forEach((c) => { c.e.style.left = 20 + c.p * 30 + '%'; }); };
  const next = () => { star = Math.floor(Math.random() * 3); G.field.dataset.star = star; cs.forEach((c, i) => c.e.classList.toggle('has', i === star)); cs.forEach((c) => c.e.classList.add('lift')); place(); G.say(tx(`Round ${round + 1} of 3`, `סיבוב ${round + 1} מתוך 3`), tx('Watch closely…', 'להסתכל טוב…')); G.later(() => { cs.forEach((c) => c.e.classList.remove('lift')); let n = 4 + round * 2; const ms = 430 - round * 80; const sw = () => { if (!n--) { open = true; G.field.dataset.open = round; return G.say(tx(`Round ${round + 1} of 3`, `סיבוב ${round + 1} מתוך 3`), tx('Where is the bunny?', 'איפה הארנב?')); } const [a, b] = shuffle(cs), p = a.p; a.p = b.p; b.p = p; place(); G.later(sw, ms); }; G.later(sw, 500); }, 1100); };
  next();
}
function juggle() {
  let time = 22, caught = 0, made = 0, nextAt = 0; const balls = new Set(), total = 18, G = arena(L(SHOWS.circus.name), 'tent', 'ft-jug', tx('Tap the balls before they fall!', 'לוחצים על הכדורים לפני שהם נופלים!'));
  G.onTick = (dt) => { time -= dt; if (made < total && (nextAt -= dt) <= 0) { nextAt = 1.0 - made * 0.02; const b = { x: rand(12, 82), y: 100, v: -rand(108, 128), vx: rand(-9, 9), e: h('button', { class: 'ft-ball', 'aria-label': tx('Ball', 'כדור'), style: { background: ['#ff4d6d', '#ffb703', '#06c48f', '#3f9bff', '#a974ff'][made % 5] } }) }; b.e.onpointerdown = () => { if (!balls.delete(b)) return; caught++; pop(); b.e.classList.add('pop'); G.later(() => b.e.remove(), 200); }; made++; balls.add(b); G.field.append(b.e); }
    for (const b of balls) { b.v += 72 * dt; b.y += b.v * dt; b.x += b.vx * dt; if (b.y > 110) { balls.delete(b); b.e.remove(); } b.e.style.left = b.x + '%'; b.e.style.top = b.y + '%'; } G.say(tx(`Caught: ${caught}`, `נתפסו: ${caught}`), `${made}/${total}`); if ((made >= total && !balls.size) || time < -8) finish(G, caught / total, tx(`${caught} balls. What a show!`, `${caught} כדורים. איזה מופע!`)); };
}
export function joinShow(id) { id === 'magic' ? cups() : id === 'circus' ? juggle() : rhythm(id); }

// ---------- what is on this week (city board, map, events app)
export function festWeek() {
  const c = clock(), to = (wd, end) => { const n = (wd - c.weekday + 7) % 7; return n === 0 && c.hour >= end ? 7 : n; }, sat = to(6, 23), th = saturdayTheme(c.day + sat);
  return [
    { wd: 6, d: sat, icon: 'tent', name: tx(`Saturday Festival: ${th.name.en}`, `פסטיבל השבת: ${th.name.he}`), body: tx('10:00–23:00 in Star Plaza: 11 stalls, prize games, a carousel, a circus at 12:00 and 17:00, and fireworks at 21:00.', '10:00–23:00 בכיכר: 11 דוכנים, משחקי פרסים, קרוסלה, קרקס ב־12:00 וב־17:00, וזיקוקים ב־21:00.') },
    { wd: 2, d: to(2, 21), icon: SHOWS.magic.icon, name: L(SHOWS.magic.name), body: tx('19:00–21:00 on the plaza stage. Beat the magician at the cup trick.', '19:00–21:00 על במת הכיכר. מנסים לנצח את הקוסם במשחק הכוסות.') },
    { wd: 3, d: to(3, 21), icon: SHOWS.dance.icon, name: L(SHOWS.dance.name), body: tx('19:00–21:00 on the plaza stage. Dance along with the group.', '19:00–21:00 על במת הכיכר. רוקדים יחד עם הלהקה.') },
    { wd: 4, d: to(4, 23), icon: 'sparkle', name: L(LANTERN.name), body: tx('18:00–23:00 in Star Plaza: stalls, games and wish lanterns in the sky.', '18:00–23:00 בכיכר: דוכנים, משחקים ופנסי משאלות בשמיים.') },
    ...[[0, 21, '19:00–21:00'], [1, 21, '19:00–21:00'], [4, 23, '20:00–23:00'], [5, 22, '19:00–22:00']].map(([wd, end, hrs]) => ({ wd, d: to(wd, end), icon: 'mic', name: L(SHOWS.concert.name), body: tx(`${hrs} on the plaza stage: four bands, dancers, lasers and fire. Dance, clap to the beat and ask for an autograph.`, `${hrs} על במת הכיכר: ארבע להקות, רקדנים, לייזרים ואש. רוקדים, מוחאים כף בקצב ומבקשים חתימה.`) })),
  ].sort((a, b) => a.d - b.d);
}
void festNow;
