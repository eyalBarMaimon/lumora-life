// The events of the places outside the city: the card with today's events the moment you arrive, and the events themselves – stage, dancers, parade,
// fireworks, music and a place to join in. The timetable is in world/regions/events.js. One event is alive at a time, only near its hours.
import * as THREE from 'three';
import * as F from '../world/furniture.js';
import { basic } from '../world/mats.js';
import { human, MODES } from '../film/people.js';
import { randomLook } from '../world/character.js';
import { eventsOn } from '../world/regions/events.js';
import { play, glowMat } from '../world/wonders.js';
import { clock } from '../core/time.js';
import { st } from '../core/state.js';
import { L } from '../core/i18n.js';
import { h, icon } from '../ui/dom.js';
import { ICONS } from '../ui/icons.js';
const PI = Math.PI, TAU = PI * 2, P = F.P, tx = (en, he) => ({ en, he }), T = (en, he) => L({ en, he }), hh = (n) => `${String(n).padStart(2, '0')}:00`;
const COL = [0xff5fa2, 0xffd34e, 0x6ec6ff, 0x8be08b, 0xb46bff, 0xff9f5a];
export const placeOf = (K) => (K.def.id === 'terminal' ? K.params?.at : K.def.id);
// all events of a place from now on: today, then tomorrow
export function localEvents(id, c = clock()) {
  const at = c.hour + c.minute / 60, today = eventsOn(id, c.weekday).map((e) => ({ e, day: 0, live: at >= e.h[0] && at < e.h[1], over: at >= e.h[1] }));
  return [...today.filter((q) => q.live), ...today.filter((q) => !q.live && !q.over), ...eventsOn(id, (c.weekday + 1) % 7).map((e) => ({ e, day: 1, live: false }))];
}
export const whenText = (q) => (q.live ? T(`Now, until ${hh(q.e.h[1])}`, `עכשיו, עד ${hh(q.e.h[1])}`) : `${q.day ? T('Tomorrow', 'מחר') : T('Today', 'היום')} · ${hh(q.e.h[0])}–${hh(q.e.h[1])}`);

export function createRegionEvents({ A, regions, player, cam }) {
  let K = null, live = null, timer = 0, joined = 0, jp = null, beat = 0, step = 0;
  // a free, flat and dry round place next to the wanted point
  function spot(at, R) {
    const [ax, az] = at || (K.spots?.[0] ? [K.spots[0].x, K.spots[0].z] : K.spawn), y = K.h(ax, az); let best = null, bs = 1e9;
    for (let r = 0; r <= 44; r += 2) { for (let a = 0; a < (r ? 14 : 1); a++) { const x = ax + Math.sin(a / 14 * TAU) * r, z = az + Math.cos(a / 14 * TAU) * r; let bad = Math.abs(K.h(x, z) - y) > 6 ? 9 : 0; const y0 = K.groundAt(x, z, 99); for (let k = 0; k < 13; k++) { const q = k ? R * (k % 2 ? 1 : 0.55) : 0, px = x + Math.sin(k / 12 * TAU) * q, pz = z + Math.cos(k / 12 * TAU) * q; if (!K.free(px, pz, 0.5)) bad += 1.2; if (Math.abs(K.groundAt(px, pz, 99) - y0) > 0.7) bad += 1.5; if (K.wet(px, pz) != null || Math.max(Math.abs(px), Math.abs(pz)) > K.size / 2 - 10) bad += 3; } bad += K.out.zones.filter((q) => q.active !== false && !q.ev && Math.hypot(q.x - K.root.position.x - x, q.z - z) < R * 0.7).length * 0.6; const s = bad * 10 + r; if (s < bs) { bs = s; best = [x, z, y0]; } } if (bs <= r) break; }
    return best;
  }
  const add = (o) => { live.parts.push(K.add(o)); return o; };
  function start(e) {
    const R = e.kind === 'parade' ? 6.5 : 4.6, [x, z, y] = spot(e.at, R); live = { e, x, z, y, R, parts: [], people: [], t: 0, burst: [] }; K.show = e.kind; const own = ['robot', 'sumo', 'kaiju'].includes(e.kind), c1 = Number('0x' + K.def.colors[0].slice(1)), c2 = Number('0x' + K.def.colors[1].slice(1));
    const g = new THREE.Group(), front = Math.atan2(K.spawn[0] - x, K.spawn[1] - z), q = Math.round(front / (PI / 2)) * PI / 2; live.ry = q;
    const ring = P(g, new THREE.TorusGeometry(R, 0.1, 8, 60).rotateX(PI / 2), glowMat(c2, 0.9), 0, 0.12, 0); ring.castShadow = false; const beam = P(g, new THREE.CylinderGeometry(0.5, 1.6, 44, 20, 1, true), basic(c2, { transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide }), 0, 22, 0); beam.castShadow = false; live.beam = beam;
    if (e.kind === 'dance') { P(g, F.CY(2.9, 3.1, 0.42, 40), c1, 0, 0.21, 0); P(g, F.CY(2.75, 2.75, 0.05, 40), 0xffffff, 0, 0.44, 0); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; P(g, F.SP(0.12, 10), glowMat(COL[i % 6], 1), Math.sin(a) * 2.95, 0.4, Math.cos(a) * 2.95); } }
    if (e.kind === 'fireworks') for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; P(g, F.CY(0.2, 0.24, 0.9, 12), COL[i], Math.sin(a) * 1.3, 0.45, Math.cos(a) * 1.3, 0, 0.12); }
    if (e.kind === 'parade') { const fl = new THREE.Group(); P(fl, F.RB(2.2, 0.8, 3.2, 0.3), c1, 0, 0.6, 0); for (let i = 0; i < 6; i++) P(fl, F.SP(0.16, 10), glowMat(COL[i], 1), (i % 2 ? 1 : -1) * 1.12, 0.8, (i >> 1) * 1 - 1); for (let i = 0; i < 7; i++) { P(fl, F.SP(0.42, 16), COL[i % 6], Math.sin(i * 2.4) * 0.7, 2.6 + (i % 3) * 0.55, Math.cos(i * 2.4) * 0.9); P(fl, F.CY(0.02, 0.02, 1.7, 5), 0xffffff, Math.sin(i * 2.4) * 0.35, 1.7, Math.cos(i * 2.4) * 0.45); } live.float = fl; g.add(fl); }
    { const s = Math.sin(q), c = Math.cos(q), W = 6.4; for (const k of [-1, 1]) P(g, F.CY(0.12, 0.16, 4.6, 12), c1, s * R + c * k * W / 2, 2.3, c * R - s * k * W / 2); live.sign = K.sign(e.name, x + s * R, y + 4.3, z + c * R, q, W, { icon: null, bg: K.def.colors[0], fg: '#ffffff', border: K.def.colors[1] }); live.parts.push(live.sign); }
    g.position.set(x, y, z); add(g); live.g = g;
    const crowd = (n, f) => { for (let i = 0; i < n; i++) { const o = human(randomLook()); f(o, i); add(o.g); live.people.push(o); } };
    if (e.kind === 'dance') crowd(5, (o, i) => { const a = i ? i / 4 * TAU + PI / 4 : 0, r = i ? 1.75 : 0; o.g.position.set(x + Math.sin(a) * r, y + 0.46, z + Math.cos(a) * r); o.g.rotation.y = q; o.mode = 'dance'; o.t = 0; o.on = true; });
    if (e.kind === 'parade') crowd(6, (o, i) => { o.mode = 'walk'; o.k = (i + 1) / 8; if (i % 2) { const p = P(o.g, F.SP(0.3, 12), COL[i], 0.45, 2.5, 0); p.scale.y = 1.2; } });
    else crowd(own || e.kind === 'fireworks' ? 7 : 5, (o, i) => { const n = own || e.kind === 'fireworks' ? 7 : 5, a = q + PI + (i - (n - 1) / 2) * 0.52, r = R - 0.6; o.g.position.set(x + Math.sin(a) * r, y, z + Math.cos(a) * r); o.g.rotation.y = a + PI; o.mode = ['cheer', 'wave', 'idle'][i % 3]; });
    live.zone = K.zone(x + Math.sin(q) * (R - 1.1), z + Math.cos(q) * (R - 1.1), 2.6, tx(`Join in: ${e.name.en}`, `להצטרף: ${e.name.he}`), () => join(e), { ev: true });
    for (let i = 0; i < 7 && e.kind === 'fireworks'; i++) { const n = 110, geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); const dir = Array.from({ length: n }, (_, k) => { const u = 1 - 2 * (k + 0.5) / n, w = Math.sqrt(1 - u * u), a = k * 2.39996; return [Math.cos(a) * w, u, Math.sin(a) * w]; }); const m = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.9, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); m.frustumCulled = false; m.visible = false; add(m); live.burst.push({ m, dir, t: 9, wait: i * 0.55 }); }
  }
  function stop() { if (!live) return; live.zone.active = false; { const i = K ? K.out.zones.indexOf(live.zone) : -1; if (i >= 0) K.out.zones.splice(i, 1); } for (const o of live.parts) o.removeFromParent(); for (const b of live.burst) { b.m.geometry.dispose(); b.m.material.dispose(); } if (K) K.show = null; if (joined > 0) player.pose = null; joined = 0; live = null; }
  function join(e) {
    const s = A.save(), d = clock().day, key = e.id + d; joined = 7; jp = [player.pos.x, player.pos.z]; s.ev = s.ev?.day === d ? s.ev : { day: d }; if (s.ev[key]) return; s.ev[key] = 1; A.earn(18, L(e.name)); A.addXP(15); A.changeNeeds({ fun: 22, energy: -3 }); A.dirty(); A.G.celebrate?.(); A.toast(T(`You are part of it: ${e.name.en}! +18 ₪`, `השתתפת באירוע: ${e.name.he}! +18 ₪`), 'good', 3500);
  }
  function tick(dt) {
    const v = live, t = (v.t += dt), near = Math.hypot(player.pos.x - K.root.position.x - v.x, player.pos.z - v.z), on = near < 60; v.beam.material.opacity = 0.12 + Math.sin(t * 2.4) * 0.05; if (v.sign) v.sign.scale.setScalar(1 + Math.sin(t * 3) * 0.02);
    if (v.float) { const a = t * 0.22; v.float.position.set(Math.sin(a) * v.R * 0.72, 0, Math.cos(a) * v.R * 0.72); v.float.rotation.y = a + PI / 2; v.people.forEach((o) => { const b = a - o.k * TAU; o.g.position.set(v.x + Math.sin(b) * v.R * 0.72, v.y, v.z + Math.cos(b) * v.R * 0.72); o.g.rotation.y = b + PI / 2; }); }
    if (on) for (const o of v.people) o.update(dt);
    for (const b of v.burst) { b.t += dt; if (b.t > 2.6 + b.wait) { b.t = 0; b.wait = Math.random() * 1.2; const a = Math.random() * TAU, r = 10 + Math.random() * 26; b.at = [v.x + Math.sin(a) * r, v.y + 26 + Math.random() * 16, v.z + Math.cos(a) * r]; b.s = 7 + Math.random() * 7; b.m.material.color.setHex(COL[Math.floor(Math.random() * 6)]); if (near < 90) { play(90, 0.4, 'sine', 0.09, 0.5); play(1400, 0.12, 'triangle', 0.025, 0.7); } } if (!b.at) continue; const up = 0.5, p = b.m.geometry.attributes.position, k = b.t; b.m.visible = k < 2.6; if (!b.m.visible) continue; const q = Math.max(0, k - up), f = k < up ? 0.02 : 1 - Math.exp(-q * 2.6), y = k < up ? b.at[1] - (1 - k / up) * 24 : b.at[1] - q * q * 1.3; b.dir.forEach(([x, y1, z], i) => p.setXYZ(i, b.at[0] + x * b.s * f, y + y1 * b.s * f, b.at[2] + z * b.s * f)); p.needsUpdate = true; b.m.material.opacity = k < up ? 0.8 : Math.max(0, 1 - q / 2.1); }
    // a merry tune in five notes
    if (near < 34 && v.e.kind !== 'fireworks' && st().settings.sound !== false && (beat -= dt) < 0) { beat = 0.24; const S = [262, 294, 330, 392, 440, 523, 587, 659], w = (1 - near / 34) * 0.09, M = [0, 2, 4, 2, 5, 4, 2, 3, 0, 2, 5, 7, 5, 4, 2, 1]; const i = step++ % 32; play(S[M[(i + (i > 15 ? 3 : 0)) % 16]], 0.2, 'triangle', w); if (i % 4 === 0) play(i % 8 ? 98 : 131, 0.3, 'sine', w * 1.6); if (i % 2) play(2400, 0.03, 'square', w * 0.16); }
    if (joined > 0) { joined -= dt; if (joined <= 0 || player.seat || Math.hypot(player.pos.x - jp[0], player.pos.z - jp[1]) > 0.4) { joined = 0; player.pose = null; } else player.pose = MODES.dance(t); }
  }
  const go = (q) => { A.closePanel(); if (regions.riding || !K) return; const [x, z] = live?.e === q.e ? [live.x, live.z] : spot(q.e.at, 4.6), R = 7, a = Math.atan2(K.spawn[0] - x, K.spawn[1] - z); A.G.leaveInterior(); A.G.fade(() => { let best = [x + Math.sin(a) * R, z + Math.cos(a) * R]; for (let k = 0; k < 16; k++) { const b = a + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.4, px = x + Math.sin(b) * R, pz = z + Math.cos(b) * R; if (K.free(px, pz, 0.6) && K.wet(px, pz) == null) { best = [px, pz]; break; } } const w = Math.atan2(x - best[0], z - best[1]); player.teleport(K.root.position.x + best[0], best[1], w, 99); cam.yaw = w + PI; cam.snap(player.pos); }, 300); };
  const cards = (id, act) => h('div', { class: 'rge-list' }, localEvents(id).map((q) => h('div', { class: `rge ${q.live ? 'live' : ''} ${q.day ? 'later' : ''}` }, h('span', { class: 'rge-ic' }, icon(ICONS[q.e.icon] ? q.e.icon : 'confetti')), h('div', {}, h('b', {}, L(q.e.name)), h('p', {}, L(q.e.text)), h('small', {}, whenText(q))), act && !q.day ? h('button', { class: `btn small ${q.live ? 'primary' : ''}`, onclick: () => go(q) }, T('Take me there', 'קחו אותי לשם')) : null)));
  const self = {
    get live() { return live; }, cards: () => (K ? cards(placeOf(K), K.def.id !== 'terminal') : null), has: () => !!K && eventsOn(placeOf(K), clock().weekday).length > 0,
    enter(k) { K = k; timer = 0; }, leave() { stop(); K = null; },
    // the card with what is on here, right after arriving
    welcome() { if (!K || K.def.hidden || !self.has()) return; A.openPanel({ title: T(`Events in ${K.def.name.en}`, `האירועים ב${K.def.name.he}`), icon: 'confetti', cls: 'rge-panel', body: h('div', {}, self.cards(), h('button', { class: 'btn', onclick: A.closePanel }, T('I will look around first', 'קודם אסתובב קצת'))) }); },
    update(dt) {
      if (!K || K.def.id === 'terminal' || K.def.hidden) return; if (live) tick(dt); if ((timer -= dt) > 0) return; timer = 1; const q = localEvents(K.def.id).find((w) => w.live); if (live && live.e !== q?.e) stop(); if (q && !live) { const first = K.time() < 6; start(q.e); if (!first) A.toast(T(`It starts now: ${q.e.name.en}!`, `מתחיל עכשיו: ${q.e.name.he}!`), 'good', 5000); }
    },
  };
  return self;
}
