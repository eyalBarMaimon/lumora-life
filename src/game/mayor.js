// Meetings with the mayor and what comes out of them. A resident books an hour, sits down in the office, talks in their own words
// (game/mayortalk.js) and whatever the two agree on really happens: a building site and then a new corner of the city with the
// resident's name on it, or a decision that holds for some days (free rides, a sale, higher pay, fireworks).
import * as THREE from 'three';
import { st, markDirty, addXP, changeNeeds, addNews, earn } from '../core/state.js';
import { clock, temperature } from '../core/time.js';
import { bus } from '../core/events.js';
import { L } from '../core/i18n.js';
import { toast } from '../ui/dom.js';
import { notifyMessage } from '../ui/notify.js';
import { openBooking, meetingScreen } from '../ui/mayorplay.js';
import { IDEAS, POLICIES, SPOTS, wishById, spotById, BUILD_MIN } from './mayordata.js';
import { createTalk } from './mayortalk.js';
import { MAYOR } from './ceremony.js';
import { createMoments } from './moments.js';
import { tone } from './work.js';
import { CORNERS, city, ceremonyOn, ceremonyName, PREMIERE } from './citydays.js';
import { CIVIC, worksite, plate } from '../world/civic3d.js';
import { createSite, settle, bestSide } from '../world/site.js';
import { portrait, normalizeLook } from '../world/character.js';
import { ROAD_LINES, BUS_STOPS, doorOf, homePlace, placeById } from '../world/data.js';
import { groundAt, waterAt } from '../world/terrain.js';
import { disposeTree } from '../world/mats.js';
const tx = (en, he) => ({ en, he }), T = (en, he) => L({ en, he }), PI = Math.PI, R = 4.2, MAX = 14;
const now = () => st().time.minutes, hm = (m) => `${String(Math.floor((m % 1440) / 60)).padStart(2, '0')}:${String(Math.floor(m % 60)).padStart(2, '0')}`;
export const civic = () => { const s = city(); s.ideas ||= []; s.policy ||= {}; s.wishes ||= []; return s; };

export function createMayor({ scene, player, cam, colliders, zones, embeds, people, navigate, enterHall }) {
  const built = new Map(); let t = 0, chat = null, pic = null, visits = 0;
  const mayorPic = () => { if (!pic) { try { pic = portrait(normalizeLook(MAYOR), '#ffe3a8', 160); } catch { pic = ''; } } return pic; };
  // ---------- the appointment ----------
  const meeting = () => { const m = civic().meet; return m && now() <= m.at + 120 ? m : null; };
  const canGo = () => { const m = meeting(); return !!m && now() >= m.at - 15; };
  function slots() { const out = [], n = now(), base = n - (n % 1440); let q = Math.ceil((n + 10) / 30) * 30; for (; out.length < 4 && q < base + 20 * 60; q += out.length < 2 ? 30 : 120) if (q % 1440 >= 540) out.push(q); for (const h of [9, 11, 14, 17]) out.push(base + 1440 + h * 60); return out.slice(0, 8); }
  const when = (m) => (Math.floor(m / 1440) === Math.floor(now() / 1440) ? tx(`today at ${hm(m)}`, `היום בשעה ${hm(m)}`) : tx(`tomorrow at ${hm(m)}`, `מחר בשעה ${hm(m)}`));
  function book(at) { civic().meet = { at, told: false }; markDirty(); const w = when(at); toast(T(`Your meeting with the mayor: ${w.en}, at City Hall`, `נקבעה פגישה עם ראש העיר: ${w.he}, בעירייה`), 'good', 4500); bus.emit('mayorMeet'); }
  const cancel = () => { civic().meet = null; markDirty(); toast(T('The meeting was cancelled', 'הפגישה בוטלה'), 'info'); };

  // ---------- free ground ----------
  const nearRoad = (x, z, m) => (ROAD_LINES.some((v) => (Math.abs(x - v) < m && Math.abs(z) < 214) || (Math.abs(z - v) < m && Math.abs(x) < 214))) || (x > 200 && x < 275 && (Math.abs(z - 60) < m || Math.abs(z) < m));
  function findPlace(id) {
    const s = civic(), h = id === 'home' ? homePlace(st().profile.home) : null, d = h ? doorOf(h) : null, at = d ? [d.x, d.z] : spotById[id]?.at; if (!at) return null;
    const hoods = at[0] > 262, a = hoods ? embeds.get('hoods') : null; if (a && !a.K) return 'later'; const solid = [...colliders, ...(a ? embeds.solids(at[0], at[1]) : [])].filter((c) => { const x = c.r !== undefined ? c.x : (c.minX + c.maxX) / 2, z = c.r !== undefined ? c.z : (c.minZ + c.maxZ) / 2; return Math.hypot(x - at[0], z - at[1]) < 110; }), zs = [...zones, ...(a ? a.K.out.zones.map((q) => ({ x: q.x + a.dx, z: q.z + a.dz, r: q.r })) : [])];
    const ok = (x, z) => !nearRoad(x, z, 7 + R) && Math.hypot(x, z) > 36 && Math.hypot(x - PREMIERE.x, z - PREMIERE.z) > 18 && !CORNERS.some((c) => Math.hypot(c.x - x, c.z - z) < 11) && !s.ideas.some((q) => Math.hypot(q.x - x, q.z - z) < 10) && !BUS_STOPS.some((q) => Math.hypot(q.pos[0] - x, q.pos[1] - z) < 8)
      && !people().some((n) => Math.hypot(n.x - x, n.z - z) < R + 3)
      && !zs.some((q) => Math.hypot(q.x - x, q.z - z) < (q.r || 1.5) + R + 0.6) && !solid.some((c) => (c.r !== undefined ? Math.hypot(c.x - x, c.z - z) < c.r + R + 0.3 : x > c.minX - R - 0.3 && x < c.maxX + R + 0.3 && z > c.minZ - R - 0.3 && z < c.maxZ + R + 0.3))
      && [[0, 0], [R, 0], [-R, 0], [0, R], [0, -R]].every(([a, b]) => waterAt(x + a, z + b, 0, 1) == null && Math.abs(groundAt(x + a, z + b, 99) - groundAt(x, z, 99)) < 0.22) && (!a || !a.K.paths?.some((p) => p.pts.some((q, i) => i && segD(x - a.x, z - a.z, p.pts[i - 1], q) < p.w / 2 + R)));
    for (let r = 0; r < 76; r += 2) for (let i = 0, n = Math.max(1, Math.round(r * 1.6)); i < n; i++) { const w = (i / n) * PI * 2, x = Math.round((at[0] + Math.cos(w) * r) * 2) / 2, z = Math.round((at[1] + Math.sin(w) * r) * 2) / 2; if (ok(x, z)) return { x, z, ry: bestSide(x, z, solid) }; }
    return null;
  }
  const segD = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], k = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a[0] - dx * k, z - a[1] - dz * k); };

  // ---------- what the mayor can say yes to ----------
  const active = (id) => (civic().policy[id] || 0) > now();
  function check(wish, spot) {
    const s = civic(); if (s.ideas.length >= MAX) return { ok: false, why: tx('The budget of this season is all used up.', 'התקציב של העונה הזאת נגמר.') };
    if (s.ideas.some((q) => q.kind === wish.id && q.spot === spot.id)) return { ok: false, why: tx('We already have one there.', 'כבר יש לנו שם אחת כזאת.') };
    if (spot.id === 'home' && !st().profile.home) return { ok: false, why: tx('You do not have a home yet.', 'עדיין אין לך בית.') };
    const p = findPlace(spot.id); if (p === 'later') { embeds.build(embeds.get('hoods')); return { ok: true }; } return p ? { ok: true } : { ok: false, why: tx('There is no free ground left there.', 'לא נשאר שם שטח פנוי.') };
  }
  const env = {
    now: () => { const s = civic(), c = clock(), e = ceremonyOn(c.day), list = s.ideas.map((q) => wishById[q.kind].title); return { name: st().profile.charName || T('my friend', 'ידידי'), temp: temperature(c), stats: { built: s.ideas.length, names: list.slice(-4), room: Math.max(0, MAX - s.ideas.length) }, today: e && !e.done ? tx(`Today at 15:00 I hold a ceremony: ${ceremonyName(e).en}. Come!`, `היום ב־15:00 אני עורך טקס: ${ceremonyName(e).he}. כדאי לבוא!`) : tx('No ceremony today. A quiet day, thank goodness.', 'אין היום טקס. יום שקט, סוף סוף.') }; },
    check, active,
  };
  async function sign({ wish, spot }) {
    const s = civic(), who = st().profile.charName || '';
    if (wish.build) {
      if (spot.at?.[0] > 262 || (spot.id === 'home' && homePlace(st().profile.home)?.area)) await embeds.build(embeds.get('hoods'));
      const p = findPlace(spot.id); if (!p || p === 'later') { toast(T('No free ground was found there after all', 'בסוף לא נמצא שם שטח פנוי'), 'bad'); return null; }
      const q = { id: `i${Date.now().toString(36)}`, kind: wish.id, spot: spot.id, x: p.x, z: p.z, ry: p.ry, at: now(), open: now() + BUILD_MIN, by: who }; s.ideas.push(q);
      addNews({ key: 'idea' + q.id, icon: '🏗️', mayor: true, title: tx(`The mayor approved: ${wish.name.en} ${spot.name.en}`, `ראש העיר אישר: ${wish.name.he} ${spot.name.he}`), body: tx(`The idea came from ${who}. The crew is already at work.`, `הרעיון הגיע מ${who}. הצוות כבר עובד.`) }); addXP(30); markDirty(); sync(); return q;
    }
    s.policy[wish.id] = wish.id === 'fire' ? fireEnd() : now() + wish.days * 1440; addXP(20); markDirty(); bus.emit('policy', wish.id);
    addNews({ key: 'pol' + wish.id + clock().day, icon: '📜', mayor: true, title: tx(`The mayor decided: ${wish.name.en}`, `ראש העיר החליט: ${wish.name.he}`), body: tx(`The idea came from ${who}. ${wish.id === 'fire' ? 'Tonight at 20:00.' : `Valid for ${wish.days} days.`}`, `הרעיון הגיע מ${who}. ${wish.id === 'fire' ? 'הערב ב־20:00.' : `בתוקף ל־${wish.days} ימים.`}`) }); return wish;
  }
  // fireworks: this evening at eight, or tomorrow's when the evening is over
  const fireEnd = () => { const n = now(), base = n - (n % 1440); return base + (n % 1440 < 21.5 * 60 ? 0 : 1440) + 22 * 60; };
  const fireworks = (n = now()) => { const e = civic().policy.fire || 0; return n < e && n >= e - 120; };

  // ---------- the corners in the city ----------
  const status = (q) => (now() >= q.open ? 'open' : `work${Math.floor(((now() - q.at) / (q.open - q.at)) * 3)}`);
  function drop(id) { const b = built.get(id); if (!b) return; b.site.dispose(); scene.remove(b.g); disposeTree(b.g); for (const c of b.cols) { const i = colliders.indexOf(c); if (i >= 0) colliders.splice(i, 1); } if (b.zone) { const i = zones.indexOf(b.zone); if (i >= 0) zones.splice(i, 1); } built.delete(id); }
  function stand(q, mode) {
    const had = built.get(q.id); drop(q.id); const wish = wishById[q.kind]; if (!wish) return; const g = new THREE.Group(), y = groundAt(q.x, q.z, 99), ticks = [], glow = []; g.position.set(q.x, y, q.z); g.rotation.y = q.ry; const S = Math.sin(q.ry), C = Math.cos(q.ry), at = (a, b) => [q.x + a * C + b * S, q.z - a * S + b * C];
    const open = mode === 'open', solid = open ? CIVIC[q.kind](g, (f) => ticks.push(f), glow) : worksite(g, (f) => ticks.push(f), Number(mode.slice(4)) / 3); settle(g, ticks);
    const sign = plate(open ? tx(`${wish.title.en} · ${q.by}’s idea`, `${wish.title.he} · רעיון של ${q.by}`) : tx(`Soon: ${wish.title.en} · ${q.by}’s idea`, `בקרוב: ${wish.title.he} · רעיון של ${q.by}`), open ? 2.1 : 2.7, open ? 0.85 : 1.5, open ? '#5b3fe0' : '#ff7a2f'); sign.position.set(open ? 2.7 : 0, 0.1, open ? 3.1 : 3.9); sign.name = 'sign'; if (open) sign.rotation.y = -0.45; g.add(sign); scene.add(g);
    const cols = solid.map(([a, b, r]) => { const [x, z] = at(a, b); return { x, z, r, corner: true }; }); colliders.push(...cols); const site = createSite({ scene, colliders, zones, x: q.x, z: q.z, ry: q.ry });
    if (!open) for (const [a, b, r, look] of [[-1.7, 1.7, 2.6, 'hat_cap_yellow'], [1.6, 1.5, -2.5, 'hat_cap_red']]) { const p = site.person({ hat: look, bag: null, top: 'top_tee_white' }, a, b, r); p.pose = (k) => { const h = Math.abs(Math.sin(k * 3.6 + a)); return { s: [0, 0, 0.1, 0.1, -0.5, -1.9 + h * 1.1, -0.5, -0.7 + h * 0.4, 0, 0] }; }; }
    let zone = null; if (open) { const [x, z] = at(0, 2.6); zone = { kind: 'stall', id: 'idea_' + q.id, active: true, x, z, r: 2.3, label: wish.act, act: () => use(q) }; zones.push(zone); }
    built.set(q.id, { q, g, ticks, cols, zone, mode, site, light: glow.light, glow }); if (open && had && had.mode !== 'open') opened(q);
  }
  function opened(q) {
    const w = wishById[q.kind], p = spotById[q.spot]; q.fresh = true; addNews({ key: 'open' + q.id, icon: '🎉', mayor: true, title: tx(`${w.title.en} is open!`, `${w.title.he} נפתחה!`.replace(/^(פסל|גן|חדר|הסקייטפארק|שער)(.*)נפתחה!$/, '$1$2נפתח!')), body: tx(`${q.by} asked, the city built.`, `${q.by} ביקשו, והעיר בנתה.`) }); markDirty();
    notifyMessage({ from: tx('The Mayor of Lumora', 'ראש העיר של לומורה'), img: mayorPic() || null, icon: 'cityhall', text: tx(`${w.title.en} is ready ${p.name.en}. Come and see it!`, `${w.title.he}: הכול מוכן ${p.name.he}. בואו לראות!`), onOpen: () => navigate({ x: q.x + Math.sin(q.ry) * 5, z: q.z + Math.cos(q.ry) * 5, name: L(w.title) }) });
  }
  const moments = createMoments({ scene, player, cam, tone, sound: () => st().settings.sound !== false });
  function use(q) {
    if (moments.now) return; const g = built.get(q.id)?.g, sign = g?.getObjectByName('sign');
    if (moments.play(q.kind, { g, x: q.x, z: q.z, ry: q.ry }, () => { if (sign) sign.visible = true; enjoyed(q); }) && sign) sign.visible = false;   // the sign would stand in front of the camera
  }
  function enjoyed(q) {
    const w = wishById[q.kind], day = clock().day, first = q.used !== day; toast(L(w.done), 'good', 3200); player.char.wave = 0.8;
    if (q.fresh) { q.fresh = false; built.get(q.id)?.site.confetti(7); earn(25, T('Thank you from the city', 'תודה מהעירייה')); addXP(25); toast(T('Your idea is open! The city thanks you with 25 ₪', 'הרעיון שלך נפתח! העירייה מודה לך עם 25 ₪'), 'good', 5000); }
    if (!first) return markDirty(); q.used = day; changeNeeds(w.needs); if (w.xp) addXP(w.xp); if (w.pay) earn(w.pay, T('Recycling', 'מיחזור')); markDirty();
  }
  function sync() { const s = civic(); for (const id of [...built.keys()]) if (!s.ideas.some((q) => q.id === id)) drop(id); for (const q of s.ideas) { if (q.x > 262 && !embeds.get('hoods').K) continue; const m = status(q); if (built.get(q.id)?.mode !== m) stand(q, m); } }

  // ---------- the talk itself ----------
  function start(it) {
    if (chat) return; const talk = createTalk(env), m = it?.npcs?.find((c) => c.isMayor); visits++; civic().meet = null; civic().met = (civic().met || 0) + 1; markDirty(); bus.emit('mayorTalk');
    if (m) { player.teleport(m.root.position.x + (innerWidth < 900 ? 0 : 1.7), m.root.position.z + 2.7, innerWidth < 900 ? PI : PI + 0.5); m.wave = 1.4; }
    let say = 0; const close = () => { if (!chat) return; chat = null; if (cam.close === shot) cam.close = null; if (m) m.pose = null; ui.remove(); };
    const shot = (dt, c) => { if (!m) return; const o = m.root.position; const k = Math.sin(t * 0.22) * 0.25; if (innerWidth < 900) { c.position.set(o.x + 1.55 + k, 1.95, o.z + 4.1); c.lookAt(o.x - 0.12, 0.55, o.z + 0.3); } else { c.position.set(o.x - 0.5 + k, 1.85, o.z + 3.5); c.lookAt(o.x + 1.05, 1.15, o.z); } };
    if (m) { cam.close = shot; m.pose = (q) => (say > 0 ? { s: [0, 0, 0, 0, -0.75 + Math.sin(q * 3.1) * 0.25, -0.7 + Math.sin(q * 2.3 + 1) * 0.3, -1.1, -1.1 + Math.sin(q * 2.7) * 0.2, 0.25, 0.25], hx: Math.sin(q * 5) * 0.05 } : { s: [0, 0, 0, 0, -0.35, -0.35, -1.25, -1.25, -0.12, -0.12] }); }
    const ui = meetingScreen({ pic: mayorPic(), talk, spots: SPOTS, spotFree: (id) => check(talkWish(), spotById[id]).ok, onSay: (n) => { say = n; }, onClose: close, onDeal: async (d) => { const r = await sign(d); if (m) m.wave = 1.4; return r; }, onNote: (x) => { const s = civic(); s.wishes.unshift(x); s.wishes.length = Math.min(12, s.wishes.length); s.suggestions = (s.suggestions || 0) + 1; markDirty(); }, seed: visits + clock().day });
    const talkWish = () => ui.wish || IDEAS[0]; chat = { ui, close, talk, step: (dt) => { say = Math.max(0, say - dt); } };
  }
  // from the desk in City Hall, the board in the plaza and the phone
  function open(it) { if (canGo() && it) return start(it); openBooking({ pic: mayorPic(), slots: slots(), when, meeting: meeting(), canGo: canGo(), inHall: !!it, book, cancel, start: () => (it ? start(it) : enterHall()), state: () => civic(), wishById, spotById, status, show: (q) => navigate({ x: q.x + Math.sin(q.ry) * 5, z: q.z + Math.cos(q.ry) * 5, name: L(wishById[q.kind].title) }), left: (id) => (civic().policy[id] || 0) - now(), policies: POLICIES }); }

  bus.on('minute', () => {
    sync(); const m = civic().meet; if (!m) return; const d = m.at - now();
    if (!m.told && d <= 20 && d > -100) { m.told = true; markDirty(); notifyMessage({ from: tx('The Mayor of Lumora', 'ראש העיר של לומורה'), img: mayorPic() || null, icon: 'cityhall', text: d > 0 ? tx(`We meet at ${hm(m.at)} in my office at City Hall. See you soon!`, `נפגשים ב־${hm(m.at)} אצלי בלשכה בעירייה. נתראה!`) : tx('I am waiting for you in my office at City Hall!', 'אני מחכה לך בלשכה שלי בעירייה!'), onOpen: enterHall }); }
    if (d < -120) { civic().meet = null; markDirty(); toast(T('You missed the meeting with the mayor. You can book another one', 'הפגישה עם ראש העיר עברה. אפשר לקבוע חדשה'), 'info', 5000); }
  });
  sync();
  return {
    moments, open, start, book, cancel, slots, meeting, canGo, active, sign, findPlace, check, sync, fireworks, env, get chat() { return chat; }, built,
    marks() {
      const s = civic(), out = s.ideas.map((q) => { const w = wishById[q.kind], o = status(q) === 'open'; return { x: q.x, z: q.z, name: o ? w.title : tx(`Being built: ${w.title.en}`, `בבנייה: ${w.title.he}`), desc: tx(`${q.by}’s idea`, `רעיון של ${q.by}`), icon: o ? w.icon : 'crane', color: o ? '#7c5cff' : '#ff7a2f', small: true, to: [q.x + Math.sin(q.ry) * 4.6, q.z + Math.cos(q.ry) * 4.6], live: !!q.fresh, now: !!q.fresh }; });
      if (canGo()) { const d = doorOf(placeById.cityhall); out.push({ x: d.x, z: d.z, to: [d.x + Math.sin(d.rot) * 1.6, d.z + Math.cos(d.rot) * 1.6], live: true, now: true, name: tx('Meeting with the mayor', 'פגישה עם ראש העיר'), icon: 'tophat', color: '#5b3fe0' }); } return out;
    },
    update(dt, night, hidden) {
      t += dt; chat?.step(dt);
      for (const b of built.values()) { const d = b.site.update(dt, t, player, hidden); b.g.visible = !hidden && d < 170; if (!b.g.visible) continue; if (d < 70) for (const f of b.ticks) f(t); if (b.light) b.light.intensity = night * 32; }
      moments.update(dt);
    },
  };
}
