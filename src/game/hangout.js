// Going out together: invite friends home, to a party or to any place in Lumora. A resident needs five seconds to
// arrive, and from then on they are really with you: they walk along, go in and out of buildings and regions with you,
// sit down when you sit, swim when you swim, dance, eat, chat and join the photo.
import * as THREE from 'three';
import { h, toast, icon, openPanel, closePanel, setPanelBody } from '../ui/dom.js';
import { L } from '../core/i18n.js';
import { st, addXP, changeNeeds, earn, pay, canAfford, markDirty } from '../core/state.js';
import { bus } from '../core/events.js';
import { clock, weatherFor } from '../core/time.js';
import { placeById, doorOf } from '../world/data.js';
import { groundAt, waterAt } from '../world/terrain.js';
import { resolveCollisions } from '../world/city.js';
import { buildParty } from '../world/partyset.js';
import { charRange } from '../world/mats.js';

const tx = (en, he) => L({ en, he }), T = (en, he) => ({ en, he });
export const ARRIVE = 5, MAX_GUESTS = 8;
// where friends can be invited to. party: a party can be held there
export const SPOTS = [
  { id: 'here', icon: 'locate', name: T('Come to me', 'לבוא אליי לכאן') },
  { id: 'home', icon: 'home', name: T('My home', 'הבית שלי'), party: true },
  { id: 'beach', icon: 'wave', name: T('The sea', 'הים'), party: true },
  { id: 'pool', icon: 'swim', party: true }, { id: 'park', icon: 'tree', party: true }, { id: 'plaza', icon: 'city' },
  { id: 'cinema', icon: 'film' }, { id: 'cafe', icon: 'cafe' }, { id: 'pizza', icon: 'pizza' }, { id: 'burger', icon: 'burger' }, { id: 'gelato', icon: 'icecream' },
  { id: 'bowling', icon: 'bowling' }, { id: 'mall', icon: 'store' }, { id: 'library', icon: 'library' }, { id: 'g_snow', icon: 'snow' }, { id: 'g_lights', icon: 'sparkle' }, { id: 'g_port', icon: 'send' },
];
export const spotName = (s) => (s.name ? L(s.name) : L(placeById[s.id].name));
export const PACKS = [
  { price: 0, name: T('Simple party', 'מסיבה פשוטה'), text: T('Dance floor, music, snacks and balloons', 'רחבת ריקודים, מוזיקה, חטיפים ובלונים'), icon: 'balloon' },
  { price: 40, name: T('Birthday party', 'מסיבת יום הולדת'), text: T('Also a cake with candles, bunting and a disco ball', 'וגם עוגה עם נרות, דגלונים וכדור דיסקו'), icon: 'gift' },
  { price: 90, name: T('Super party', 'מסיבת ענק'), text: T('Everything, plus a DJ booth and confetti cannons', 'הכול, ועוד עמדת די־ג׳יי ותותחי קונפטי'), icon: 'party' },
];
const HELLO = [T('I\'m here!', 'הגעתי!'), T('Hey! So good to see you!', 'היי! איזה כיף לראות אותך!'), T('What are we doing?', 'מה עושים?'), T('Thanks for inviting me!', 'תודה שהזמנת אותי!')];
const HOMEY = [T('Your home is so pretty!', 'איזה בית יפה יש לך!'), T('It\'s cozy here.', 'כיף ונעים פה.'), T('Love the decoration!', 'אהבתי את העיצוב!'), T('Can we stay a bit longer?', 'אפשר להישאר עוד קצת?')];
const PARTY = [T('Best party ever!', 'המסיבה הכי טובה!'), T('I love this song!', 'אני מת/ה על השיר הזה!'), T('Everybody dance!', 'כולם לרקוד!'), T('The snacks are great!', 'החטיפים מעולים!')];
const OUT = [T('This is fun!', 'איזה כיף!'), T('Where to next?', 'לאן עכשיו?'), T('Wait for me!', 'חכו לי!'), T('What a lovely day!', 'איזה יום יפה!')];
const SWIM = [T('The water is great!', 'המים מעולים!'), T('Race you!', 'מי ראשון?')];
const pick = (a) => a[(Math.random() * a.length) | 0], rr = (a, b) => a + Math.random() * (b - a);
const turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * Math.min(1, k);

// env(): what surrounds the player now: { world, indoor, home, colliders, bounds, seats, busy, t }
export function createHangout({ scene, camera, player, residents, transit, env, api }) {
  const guests = []; let party = null, spot = null, world = 'city', card = null, gatherT = 0, danceT = 0, poseT = 0, cardT = 0, left = 0, sum = null;
  const v = new THREE.Vector3(), hang = () => (st().hang ||= { parties: 0, gifts: {}, bonus: 0 });
  const say = (g, line, sec = 4) => residents.say(g.b, line, sec);
  const names = (list) => list.map((g) => L(g.b.name)).join(', ');

  // ---- inviting ----
  function meetPoint(s) {
    const d = doorOf(placeById[s.id]), o = s.id === 'beach' ? -4 : 3.4; return { x: d.x + Math.sin(d.rot) * o, z: d.z + (s.id === 'beach' ? 6 : Math.cos(d.rot) * o), rot: d.rot };
  }
  function invite(ids, spotId, pack = -1) {
    const s = SPOTS.find((q) => q.id === spotId); if (!s || !ids.length) return false;
    if (party && pack >= 0) return false;
    if (pack >= 0) { const p = PACKS[pack]; if (p.price && !pay(p.price, 'party')) return false; }
    if (spot && spot.id !== spotId) finish(true);
    spot = { ...s, pack, at: s.id === 'here' || s.id === 'home' ? null : meetPoint(s) }; left = 15 * 60; sum ||= { came: 0, hearts: 0, gift: 0 };
    const now = performance.now();
    ids.slice(0, MAX_GUESTS - guests.length).forEach((id, i) => {
      const b = residents.byId[id]; if (!b || guests.some((g) => g.b === b)) return;
      takeOver(b); guests.push({ b, i: guests.length, state: 'coming', due: now + ARRIVE * 1000 + i * 350, delay: 0, vy: 0, sp: 0, seat: null, todo: null, todoT: 0, talkT: rr(8, 22), stuck: 0, y: 0 });
      bus.emit('inviteSent', { bot: id });
    });
    addXP(5); draw(); return true;
  }
  function takeOver(b) {   // the resident leaves whatever they were doing
    if (b.state === 'riding') for (const bv of transit.buses()) { const i = bv.passengers.findIndex((p) => p.char === b.c); if (i >= 0) { const [p] = bv.passengers.splice(i, 1); transit.unseatPassenger(bv, p); } }
    b.guest = true; b.hidden = false; b.towel = null; b.busPlan = null; b.path = []; b.pendingInvite = null; b.forced = false; b.umb.visible = false; b.bubble.sp.visible = false; b.c.root.visible = false; b.state = 'guest'; b.act = 'plaza';
  }
  function release(g, quiet) {
    const b = g.b; b.guest = false; b.state = 'idle'; b.act = null; b.c.root.rotation.set(0, b.rot, 0); b.c.root.rotation.order = 'XYZ';
    if (world !== 'city' || !b.c.root.visible) { b.pos.set(b.homeSpot.x, 0, b.homeSpot.z); b.c.root.visible = false; } else if (!quiet) residents.say(b, pick([T('Bye! That was fun!', 'ביי! היה כיף!'), T('See you!', 'נתראה!')]), 4);
  }
  function finish(quiet) {
    if (!spot) return; const had = guests.filter((g) => g.state !== 'coming').length, was = party || spot.pack >= 0, hearts = sum;
    guests.splice(0).forEach((g) => release(g, quiet)); clearParty(); spot = null; sum = null; draw();
    if (quiet || !had) return;
    if (was && hearts) openPanel({ title: tx('What a party!', 'איזו מסיבה!'), icon: 'party', body: h('div', { class: 'dialog hang-sum' }, h('p', {}, tx(`${had} friends came and had a great time.`, `${had} חברים הגיעו ונהנו מאוד.`)), hearts.gift ? h('p', {}, icon('gift'), ' ', tx(`They brought gifts worth ${hearts.gift} ₪`, `הם הביאו מתנות בשווי ${hearts.gift} ₪`)) : null, h('p', {}, icon('heart'), ' ', tx('Your friendship grew stronger', 'החברות ביניכם התחזקה')), h('button', { class: 'btn primary', onclick: closePanel }, tx('Great!', 'מעולה!'))) });
    else toast(tx('Your friends said goodbye and went on their way', 'החברים נפרדו ממך והמשיכו בדרכם'), 'good');
  }

  // ---- places to stand ----
  const free = (x, z, r, e, y = player.pos.y) => {
    if (e.bounds && (x < e.bounds.minX + r || x > e.bounds.maxX - r || z < e.bounds.minZ + r || z > e.bounds.maxZ - r)) return false;
    for (const c of e.colliders) { if (c.y0 !== undefined && (y + 0.3 < c.y0 || y >= c.y1)) continue; if (c.r !== undefined ? Math.hypot(x - c.x, z - c.z) < c.r + r : Math.hypot(Math.max(c.minX - x, 0, x - c.maxX), Math.max(c.minZ - z, 0, z - c.maxZ)) < r) return false; }
    return true;
  };
  function standNear(cx, cz, e, r0, r1, back) {   // a free point around (cx, cz), preferably behind the player
    for (let k = 0; k < 40; k++) { const a = back + (Math.random() - 0.5) * (1.2 + k * 0.14), r = rr(r0, r1), x = cx + Math.sin(a) * r, z = cz + Math.cos(a) * r; if (Math.abs(groundAt(x, z, player.pos.y) - player.pos.y) < 0.9 && free(x, z, 0.4, e) && !walled(cx, cz, x, z, e)) return { x, z }; }
    return { x: cx + rr(-0.5, 0.5), z: cz + rr(-0.5, 0.5) };
  }
  const walled = (x0, z0, x1, z1, e) => { const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.35); for (let i = 1; i < n; i++) if (!free(x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n, 0.05, e)) return true; return false; };
  function openArea(cx, cz, reach, e) {   // the roomiest circle for the party
    let best = null; for (let x = cx - reach; x <= cx + reach; x += 0.5) for (let z = cz - reach; z <= cz + reach; z += 0.5) {
      const y0 = groundAt(x, z, player.pos.y); if (waterAt(x, z, 0) != null && waterAt(x, z, 0) > y0) continue;
      for (const R of [3.7, 3.2, 2.7, 2.3]) { if (best && (R < best.R || (R === best.R && Math.hypot(x - cx, z - cz) >= best.d))) break; if (!free(x, z, R, e, y0) || (e.indoor && (e.zones || []).some((q) => q.kind === 'exit' && Math.hypot(q.x - x, q.z - z) < R + q.r))) continue; if (!e.indoor && [0, 1, 2, 3, 4, 5].some((k) => { const px = x + Math.cos(k) * R, pz = z + Math.sin(k) * R; return Math.abs(groundAt(px, pz, y0) - y0) > 0.12 || (waterAt(px, pz, 0) ?? -9) > groundAt(px, pz, y0); })) continue; best = { x, z, y: y0, R, d: Math.hypot(x - cx, z - cz) }; break; }
    }
    return best;
  }
  function setUpParty(e) {
    if (spot.next > performance.now()) return; spot.next = performance.now() + 2500;
    const at = e.home ? openArea(player.pos.x, player.pos.z, 13, e) : openArea(spot.at.x, spot.at.z, 13, e); if (!at) { if (!spot.told) { spot.told = true; toast(tx('There is no free floor for the party. Move some furniture', 'אין מספיק רצפה פנויה למסיבה. אפשר להזיז קצת רהיטים'), 'bad'); } return; }
    const set = buildParty({ tier: spot.pack, R: at.R, indoor: e.indoor }); set.group.position.set(at.x, at.y + 0.01, at.z); scene.add(set.group);
    const own = set.colliders.map((c) => (c.r !== undefined ? { ...c, x: c.x + at.x, z: c.z + at.z } : { minX: c.minX + at.x, maxX: c.maxX + at.x, minZ: c.minZ + at.z, maxZ: c.maxZ + at.z })); e.colliders.push(...own);
    party = { ...at, set, own, list: e.colliders, world: e.world, key: e.key, cut: false, blown: false }; hang().parties++; markDirty(); set.burst(); api.music(true); toast(tx('The party begins!', 'המסיבה מתחילה!'), 'good'); bus.emit('party', { place: spot.id }); chime([523, 659, 784, 1047]);
  }
  function clearParty() { if (!party) return; party.set.dispose(); for (const c of party.own) { const i = party.list.indexOf(c); if (i >= 0) party.list.splice(i, 1); } party = null; api.music(false); }

  // ---- sound: a door bell and little chimes ----
  let ac = null; function chime(notes, gap = 0.13) { if (st().settings.sound === false) return; try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); notes.forEach((f, i) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * gap; o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.13, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5); o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + 0.55); }); } catch { /* no sound device */ } }

  // ---- arriving ----
  function put(g, x, z, y = player.pos.y) { g.b.pos.set(x, groundAt(x, z, y + 0.3), z); g.seat = null; g.todo = null; g.stuck = 0; g.sp = 0; g.b.rot = Math.atan2(player.pos.x - x, player.pos.z - z); }
  function join(g, first) {
    g.state = 'with'; g.world = world; if (!first) return; const b = g.b, r = residents.rel(b); r.met = true; r.rel = Math.min(100, r.rel + 6); sum && sum.came++; b.c.wave = 1.4; say(g, pick(HELLO), 4); changeNeeds({ fun: 5 });
    const day = clock().day; if (spot.pack >= 0 && hang().gifts[b.id] !== day) { hang().gifts[b.id] = day; const n = 5 + ((b.idx * 7 + day) % 11); sum.gift += n; setTimeout(() => { earn(n, 'gift'); toast(tx(`${b.name.en} brought you a gift: ${n} ₪`, `${b.name.he}: הבאתי לך מתנה! ${n} ₪`), 'good'); }, 1600 + g.i * 900); }
    markDirty();
  }
  function arrive(g, e) {
    const near = spot.id === 'here' || (spot.id === 'home' && e.home) || (spot.at && e.world === 'city' && Math.hypot(player.pos.x - spot.at.x, player.pos.z - spot.at.z) < 22);
    if (near) {
      if (e.busy) { g.due = performance.now() + 800; return; }   // in the middle of a film or a ride: a moment later
      if (e.indoor) { const d = e.spawn, q = standNear(d.x, d.z, e, 0, 1.2, 0); put(g, q.x, q.z, d.y || 0); } else { const q = standNear(player.pos.x, player.pos.z, e, 6, 9, player.rot + Math.PI); put(g, q.x, q.z); }
      if (spot.id === 'home') chime([784, 622], 0.32); else chime([659, 880]); join(g, true); toast(tx(`${g.b.name.en} is here!`, `${g.b.name.he} כאן!`), 'good');
    } else {
      g.state = 'wait'; g.world = 'city'; if (spot.at) { const a = g.i * 2.2, x = spot.at.x + Math.cos(a) * (0.6 + g.i * 0.3), z = spot.at.z + Math.sin(a) * (0.6 + g.i * 0.3); g.b.pos.set(x, groundAt(x, z), z); g.b.rot = spot.at.rot; }
      chime([659, 880]); bus.emit('friendMsg', { b: g.b, text: spot.id === 'home' ? tx('I am here! Waiting at your home', 'הגעתי! אני כבר בבית שלך') : tx(`I am here! Waiting at ${spotName(spot)}`, `הגעתי! מחכים לך כאן: ${spotName(spot)}`) });
    }
  }

  // ---- what a guest does next ----
  function chooseTodo(g, e) {
    const inParty = party && party.world === e.world && party.key === e.key; g.leaveSeat = false;
    if (danceT > 0) { const a = player.rot + (g.i - (guests.length - 1) / 2) * 0.75, r = 1.9; return { x: player.pos.x + Math.sin(a) * r, z: player.pos.z + Math.cos(a) * r, face: player.pos, do: 'dance', t: danceT }; }
    if (gatherT > 0 || poseT > 0) { const n = guests.length, k = g.i - (n - 1) / 2, a = player.rot, row = n > 4 && g.i % 2 ? -1.5 : -0.75, sx = (k + (Math.abs(k) < 0.4 ? 0.9 : Math.sign(k) * 0.35)) * 0.72; return { x: player.pos.x + Math.cos(a) * sx + Math.sin(a) * row, z: player.pos.z - Math.sin(a) * sx + Math.cos(a) * row, rot: a, do: 'stand', t: 1.2, tight: true }; }
    if (inParty) {
      const k = Math.random(), P = party;
      if (k < 0.62) { const a = rr(0, 6.28), r = rr(0.3, Math.max(0.8, P.R * 0.48)); return { x: P.x + Math.cos(a) * r, z: P.z + Math.sin(a) * r, face: Math.random() < 0.5 ? player.pos : P, do: 'dance', t: rr(7, 16) }; }
      if (k < 0.82) return { x: P.x + rr(-0.85, 0.85), z: P.z - P.set.edge + 0.85, rot: Math.PI, do: 'eat', t: rr(4, 7) };
      const s = seatFor(g, e, P, 8); if (s) return s;
      const a = rr(0, 6.28); return { x: P.x + Math.cos(a) * P.R * 0.6, z: P.z + Math.sin(a) * P.R * 0.6, face: P, do: 'stand', t: rr(4, 8) };
    }
    if (e.home) {   // at home: sofa, a look around, a chat with you
      const k = Math.random(); if (k < 0.5) { const s = seatFor(g, e, player.pos, 14); if (s) return s; }
      const q = standNear(player.pos.x, player.pos.z, e, k < 0.8 ? 1.4 : 2.5, k < 0.8 ? 2.4 : 6, player.rot); return { ...q, face: player.pos, do: 'stand', t: rr(5, 12) };
    }
    return null;   // outside and in other buildings they simply follow you
  }
  const seatTaken = (q, but) => guests.some((o) => o !== but && o.seat && Math.hypot(o.seat.x - q.x, o.seat.z - q.z) < 0.4) || (player.seat && Math.hypot(player.pos.x - q.x, player.pos.z - q.z) < 0.5);
  function seatFor(g, e, near, max) {
    let best = null, bd = max; for (const q of e.seats || []) { if (Math.abs(q.y - near.y) > 1) continue; const d = Math.hypot(q.x - near.x, q.z - near.z); if (d >= bd || seatTaken(q, g) || api.occupied(q)) continue; bd = d; best = q; }
    if (!best) return null; g.booked = best; return { x: best.x, z: best.z, seat: best, do: 'sit', t: rr(14, 30) };
  }
  // outside they walk behind you, in rooms (where the camera is close) at your sides
  function followSpot(g, e) { const a = player.rot + (g.i % 2 ? 1 : -1) * (e.indoor ? 1.15 - Math.floor(g.i / 2) * 0.4 : Math.PI - 0.35 - Math.floor(g.i / 2) * 0.42), r = 1.7 + Math.floor(g.i / 3) * 0.8; return { x: player.pos.x + Math.sin(a) * r, z: player.pos.z + Math.cos(a) * r }; }

  // ---- every frame ----
  function update(dt) {
    if (!spot) return; const e = env(), now = performance.now(); left -= dt; danceT -= dt; gatherT -= dt; poseT -= dt;
    if (e.world !== world || e.key !== update.key) { world = e.world; update.key = e.key; let i = 0; for (const g of guests) if (g.state === 'with') { g.delay = 0.5 + i++ * 0.35; g.out = true; } if (party && (party.world !== e.world || party.key !== e.key)) { const k = party.key; clearParty(); if (spot.id === 'home' && !e.home) { spot.pack = -1; if (k) toast(tx('You left, so the party is over', 'יצאת, אז המסיבה נגמרה'), 'info'); } } }
    if (e.stop) return finish(false);
    if (left <= 0) return finish(false);
    if (spot.pack >= 0 && !party && !e.busy && guests.some((g) => g.state !== 'coming') && ((spot.id === 'home' && e.home) || (spot.at && e.world === 'city' && Math.hypot(player.pos.x - spot.at.x, player.pos.z - spot.at.z) < 20))) setUpParty(e);
    party?.set.update(dt);
    for (const g of guests) step(g, e, dt, now);
    if ((cardT -= dt) <= 0) { cardT = 0.25; draw(); }
  }
  function step(g, e, dt, now) {
    const b = g.b, root = b.c.root; b.t += dt; if (b.bubbleT > 0) { b.bubbleT -= dt; if (b.bubbleT <= 0) b.bubble.sp.visible = false; }
    if (g.state === 'coming') { root.visible = false; if (now >= g.due) arrive(g, e); return; }
    if (g.state === 'wait') {
      if (spot.id === 'home') { root.visible = false; if (e.home && !e.busy) { const q = standNear(e.spawn.x, e.spawn.z, e, 0.8, 3, Math.PI); put(g, q.x, q.z, 0); join(g, true); } return; }
      const d = Math.hypot(player.pos.x - b.pos.x, player.pos.z - b.pos.z); if ((e.world === 'city' && d < 9 && !e.busy && !e.vehicle) || (e.indoor && e.place === spot.id)) { if (e.indoor) { g.delay = 0.6 + g.i * 0.3; g.out = true; } join(g, true); }
      else { root.visible = e.world === 'city' && d < charRange(); if (!root.visible) return; if (d < 30) { b.rot = turn(b.rot, Math.atan2(player.pos.x - b.pos.x, player.pos.z - b.pos.z), dt * 4); if (d < 20 && b.c.wave <= 0 && Math.random() < dt * 0.6) b.c.wave = 1.2; } return pose(g, e, dt, 0, 'ground', 0.5); }
    }
    // with the player
    if (e.busy) { root.visible = false; g.out = true; g.delay = 0.4 + g.i * 0.25; return; }
    if (g.delay > 0) { g.delay -= dt; root.visible = false; return; }
    const far = Math.hypot(player.pos.x - b.pos.x, player.pos.z - b.pos.z), stays = party && party.world === e.world && party.key === e.key;
    if (g.out || (!stays && (far > 26 || Math.abs(player.pos.y - b.pos.y) > 3.2) && !(e.vehicle && player.speedNow > 6))) { g.out = false; const q = standNear(player.pos.x, player.pos.z, e, 1.4, 3, player.rot + (e.indoor ? (g.i % 2 ? 1.1 : -1.1) : Math.PI)); put(g, q.x, q.z); }
    root.visible = far < charRange() || e.indoor;
    // the player sat down: friends look for a seat next to them
    g.todoT -= dt; if (player.seat && !player.seat.lock && !stays && !e.home && !g.seat && g.satFor !== player.seat && far < 9) { g.satFor = player.seat; const s = seatFor(g, e, player.pos, 7); if (s) { g.todo = { ...s, t: 1e9 }; g.todoT = 1e9; } }
    if (!player.seat && g.satFor) { g.satFor = null; if (!e.home && !stays) { g.seat = null; g.todo = null; g.todoT = 0; } }
    if ((danceT > 0) !== !!g.dn || (poseT > 0 || gatherT > 0) !== !!g.gt) { g.dn = danceT > 0; g.gt = poseT > 0 || gatherT > 0; g.todoT = 0; }
    if (g.todoT <= 0) { g.seat = null; g.todo = chooseTodo(g, e); g.todoT = g.todo ? g.todo.t + 4 : 0.4; g.at = false; }
    if (g.seat) {   // sitting (also on a swing that moves)
      const q = g.seat; if (q.follow) { q.follow({ pos: v, set tilt(a) { root.rotation.order = 'YXZ'; root.rotation.x = a; } }); b.pos.copy(v); } else b.pos.set(q.x, q.y, q.z);
      b.rot = q.rot; return chat(g, e, dt), pose(g, e, dt, 0, q.lie ? 'lie' : 'sit', q.h, true);
    }
    const to = g.todo || followSpot(g, e), dx = to.x - b.pos.x, dz = to.z - b.pos.z, d = Math.hypot(dx, dz), stop = g.todo ? (to.seat ? 1.15 : to.tight ? 0.14 : 0.3) : 0.55;
    let sp = 0;
    if (d > stop && !(!g.todo && player.speedNow < 0.5 && far < 2.6)) {
      sp = g.todo ? Math.min(d > 5 ? 6 : 3.1, 1.4 + d * 1.6) : Math.min(16.5, 2 + d * 2.1); if (b.mode === 'swim') sp = Math.min(sp, 4.2);
      g.sp += (sp - g.sp) * Math.min(1, dt * 7); const m = Math.min(d, g.sp * dt); v.set(b.pos.x + (dx / d) * m, b.pos.y, b.pos.z + (dz / d) * m); if (!to.tight) for (const o of guests) if (o !== g && o.b.c.root.visible && !o.seat) { const ox = v.x - o.b.pos.x, oz = v.z - o.b.pos.z, q = Math.hypot(ox, oz); if (q < 0.6 && q > 0.01) { v.x += (ox / q) * (0.6 - q) * 0.4; v.z += (oz / q) * (0.6 - q) * 0.4; } }
      resolveCollisions(v, 0.3, e.colliders, e.bounds); const real = Math.hypot(v.x - b.pos.x, v.z - b.pos.z); b.pos.x = v.x; b.pos.z = v.z; b.rot = turn(b.rot, Math.atan2(dx, dz), dt * 10);
      g.stuck = real < m * 0.35 ? g.stuck + dt : Math.max(0, g.stuck - dt);
      if (g.stuck > 1.1) { g.stuck = 0; if (to.seat && d < 2.4) { sitDown(g, to.seat); return; } if (g.todo) g.todoT = 0; else g.out = far > 5; }
      sp = g.sp;
    } else {
      g.sp = 0; if (to.seat) { if (!seatTaken(to.seat, g)) sitDown(g, to.seat); else g.todoT = 0; return; }
      if (g.todo && !g.at) { g.at = true; g.todoT = g.todo.t; if (g.todo.do === 'eat') b.c.wave = 0.8; }
      const f = to.face; const want = to.rot !== undefined ? to.rot : Math.atan2((f || player.pos).x - b.pos.x, (f || player.pos).z - b.pos.z); b.rot = turn(b.rot, want, dt * 6);
    }
    chat(g, e, dt); pose(g, e, dt, sp, g.at && g.todo?.do === 'dance' && sp === 0 ? 'dance' : 'ground', 0.5);
  }
  function sitDown(g, q) { g.seat = q; g.sp = 0; g.stuck = 0; g.at = true; if (g.todoT < 1e8) g.todoT = g.todo?.t || 15; }
  function chat(g, e, dt) {
    if ((g.talkT -= dt) > 0) return; g.talkT = rr(14, 34) + guests.length * 4; const inParty = party && party.key === e.key;
    say(g, pick(inParty ? PARTY : e.home ? HOMEY : g.b.mode === 'swim' ? SWIM : OUT), 3.6); const r = residents.rel(g.b); r.rel = Math.min(100, r.rel + 1); markDirty();
  }
  function pose(g, e, dt, sp, mode, seatY, seated) {
    const b = g.b, root = b.c.root, gy = seated ? b.pos.y : groundAt(b.pos.x, b.pos.z, b.pos.y + 0.3), w = seated || e.indoor ? null : waterAt(b.pos.x, b.pos.z, e.t), depth = w != null ? w - gy : 0;
    b.mode = depth > 1.25 ? 'swim' : depth > 0.3 ? 'wade' : 'ground'; const y = b.mode === 'swim' ? w - 1.04 : gy; b.pos.y = seated ? b.pos.y : Math.abs(y - b.pos.y) > 1.5 ? y : b.pos.y + (y - b.pos.y) * Math.min(1, dt * 16);
    root.position.copy(b.pos); if (!g.seat?.follow) { root.rotation.order = 'XYZ'; root.rotation.x = 0; } root.rotation.y = b.rot; root.rotation.z = 0;
    const wet = e.world === 'city' && !e.indoor && !seated && b.mode === 'ground' && ['rain', 'storm'].includes(weatherFor(clock().day)); b.umb.visible = wet;
    if (b.mode === 'swim') mode = sp > 0.3 ? 'swim' : 'tread'; else if (b.mode === 'wade' && mode === 'ground') mode = 'wade';
    if (poseT > 0 && !seated && sp < 0.3 && b.c.wave <= 0) b.c.wave = 1;
    b.c.animate(dt, sp / 7, mode, { hold: wet, seatY }); b.c.setShadow(true);
    const cd = Math.hypot(camera.position.x - b.pos.x, camera.position.y - b.pos.y - 1.4, camera.position.z - b.pos.z), ps = Math.hypot(camera.position.x - player.pos.x, camera.position.z - player.pos.z);
    if (cd < 1.25 && ps > cd) root.visible = false;   // never stand in front of the lens
    b.tag.visible = cd > 4.5 && cd < 28 && guests.length < 5 && poseT <= 0;
  }

  // ---- the little card with the friends and what you can do together ----
  function act(id) {
    const e = env(), here = guests.filter((g) => g.state === 'with'); if (id === 'end') return finish(false); if (!here.length) return toast(tx('Your friends are not here yet', 'החברים עוד לא כאן'));
    if (id === 'dance') { danceT = 12; gatherT = poseT = 0; api.dance(); changeNeeds({ fun: 8 }); }
    if (id === 'gather') { gatherT = 6; danceT = 0; here.forEach((g) => { g.seat = null; }); }
    if (id === 'photo') { danceT = 0; poseT = 45; here.forEach((g) => { g.seat = null; }); setTimeout(() => api.photo(), 900); }
    if (id === 'cake' && party?.set.hasCake) {
      if (!party.blown) { party.blown = true; party.set.blowCandles(); party.set.burst(); chime([523, 523, 587, 523, 698, 659], 0.24); here.forEach((g) => say(g, T('Hooray!', 'יש! מזל טוב!'), 3)); addXP(10); changeNeeds({ fun: 12 }); }
      else if (!party.cut) { party.cut = true; party.set.cutCake(); changeNeeds({ hunger: 25, fun: 5 }); here.forEach((g) => say(g, T('Yum!', 'איזו עוגה טעימה!'), 3)); toast(tx('You shared the cake with everyone', 'חילקת עוגה לכולם'), 'good'); }
      else toast(tx('The cake is all gone', 'העוגה כבר נגמרה'));
    }
    draw();
  }
  let sig = '';
  function draw() {
    if (!spot) { card?.remove(); card = null; sig = ''; return; }
    const now = performance.now(), coming = guests.filter((g) => g.state === 'coming'), waiting = guests.filter((g) => g.state === 'wait'), eta = coming.length ? Math.max(1, Math.ceil((Math.max(...coming.map((g) => g.due)) - now) / 1000)) : 0;
    const line = eta ? tx(`Arriving in ${eta}…`, `מגיעים בעוד ${eta}…`) : waiting.length ? (spot.id === 'home' ? tx('Waiting at your home', 'מחכים לך בבית') : tx(`Waiting: ${spotName(spot)}`, `מחכים לך: ${spotName(spot)}`)) : party ? tx('Party time!', 'חוגגים!') : tx('Hanging out together', 'מבלים ביחד');
    const cakeOn = party?.set.hasCake && !party.cut, key = [line, cakeOn, party?.blown, guests.map((g) => g.b.id + g.state).join()].join('|');
    if (!card) { card = h('div', { class: 'hang-card' }); document.querySelector('.hud')?.append(card); sig = ''; }
    const above = [...document.querySelectorAll('.nav-banner:not(.hidden),.tut-card:not(.hidden),.invite-card:not(.hidden)')].map((q) => q.getBoundingClientRect()).filter((r) => r.height && r.top < innerHeight * 0.6); card.style.top = above.length ? `${Math.max(...above.map((r) => r.bottom)) + 8}px` : '';
    if (key === sig) return; sig = key;
    const btn = (id, ic, label) => h('button', { class: `hang-btn ${id}`, title: label, 'aria-label': label, onclick: () => act(id) }, icon(ic));
    card.replaceChildren(h('div', { class: 'hang-faces' }, guests.slice(0, 5).map((g) => h('img', { class: g.state, src: residents.portraitOf(g.b), alt: L(g.b.name) })), guests.length > 5 ? h('b', {}, `+${guests.length - 5}`) : null), h('div', { class: 'hang-line' }, line),
      h('div', { class: 'hang-acts' }, waiting.length && !coming.length ? h('button', { class: 'hang-btn go', title: tx('Take me there', 'לקחת אותי לשם'), 'aria-label': tx('Take me there', 'לקחת אותי לשם'), onclick: () => (spot.id === 'home' ? api.goHome() : api.go(spot.id)) }, icon(spot.id === 'home' ? 'home' : 'route')) : null,
        btn('dance', 'dance', tx('Dance together', 'לרקוד ביחד')), cakeOn ? btn('cake', 'gift', party.blown ? tx('Cut the cake', 'לחתוך את העוגה') : tx('Blow out the candles', 'לכבות את הנרות')) : null, btn('gather', 'users', tx('Gather around me', 'לקרוא לכולם אליי')), btn('photo', 'camera', tx('Group photo', 'תמונה משותפת')), btn('end', 'close', tx('Say goodbye', 'להיפרד'))));
  }
  bus.on('look', () => { sig = ''; }); bus.on('lang', () => { sig = ''; });
  return { invite, finish, update, act, seatTaken, guests, get active() { return !!spot; }, get spot() { return spot; }, get party() { return party; }, canPay: (i) => canAfford(PACKS[i].price), nearest: (p, max) => { let best = null, bd = max; for (const g of guests) { if (g.state !== 'with' || !g.b.c.root.visible) continue; const d = Math.hypot(p.x - g.b.pos.x, p.z - g.b.pos.z); if (d < bd) { bd = d; best = g.b; } } return best; } };
}
