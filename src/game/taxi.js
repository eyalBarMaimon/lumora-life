// Taxis: order one from the map (or wave at one in the street), it drives to you, you get in and it drives you there.
import * as THREE from 'three';
import { L } from '../core/i18n.js';
import { doorOf } from '../world/data.js';
import { buildCharacter, randomLook } from '../world/character.js';
import { drivePath, driveAt } from '../world/transit.js';
import { taxiModel, TAXI } from '../world/taximodel.js';
import { h, icon, ui, toast } from '../ui/dom.js';
const tx = (en, he) => ({ en, he }), T = (en, he) => L({ en, he });
const MAX = 17, ACC = 5.5;

export function createTaxi({ scene, transit, player, cam, city, nav, bus, pay, fare, fade, setRiding, fx, addXP, resolve }) {
  const self = { get riding() { return state === 'ride'; }, get state() { return state; }, get car() { return car; } };
  let state = null, car = null, driver = null, route = null, s = 0, v = 0, wait = 0, ghost = 0, block = 0, dest = null, bar = null, hold = null, old = 0, fill = null, info = null, honk = 0;
  const pos = { x: 0, z: 0 }, dir = { x: 0, z: 1 }, zone = { kind: 'stall', id: 'taxi', x: 0, z: 0, r: 4.6, active: true, label: tx('Get in the taxi', 'לעלות למונית'), act: () => board() };
  const LINES = [tx('Hello! Buckle up, we are on our way.', 'שלום! חוגרים חגורה ויוצאים לדרך.'), tx('Lovely day for a drive!', 'איזה יום יפה לנסיעה!'), tx('I know a shortcut. Off we go!', 'אני מכיר קיצור דרך. נוסעים!')];

  function show(text, buttons = [], prog = false) {
    bar?.remove(); fill = prog ? h('i', {}) : null; info = h('b', {}, text);
    bar = h('div', { class: 'taxi-bar' }, h('span', { class: 'taxi-ic' }, icon('taxi')), h('div', { class: 'taxi-mid' }, info, fill ? h('div', { class: 'taxi-prog' }, fill) : null), ...buttons.map(([t, f, c]) => h('button', { class: `btn small ${c || ''}`, onclick: f }, t))); ui().append(bar);
  }
  const place = () => { driveAt(route, s, pos, dir); car.position.set(pos.x, 0.035, pos.z); car.rotation.y = Math.atan2(dir.x, dir.z); };
  function clear() { bar?.remove(); bar = null; if (car) { scene.remove(car); } driver = null; car = null; state = null; dest = null; if (hold) { hold.mesh.visible = true; hold = null; } }
  self.cancel = () => { if (state === 'ride') { player.seat = null; cam.targetDist = old; } clear(); };

  // choose a road point some way off, so that you see it drive up
  function farPoint(p) {
    let best = null, bd = 1e9; for (const [dx, dz] of [[60, 0], [-60, 0], [0, 60], [0, -60], [80, 40], [-80, -40], [40, -80], [-40, 80]]) { const q = { x: Math.max(-200, Math.min(200, p.x + dx)), z: Math.max(-200, Math.min(200, p.z + dz)) }, r = drivePath(q, p); if (r && r.len > 38 && r.len < bd) { bd = r.len; best = r; } } return best;
  }
  self.order = (target, pl, from) => {
    if (state === 'ride') return toast(T('You are already in a taxi', 'אתם כבר בתוך מונית'), 'bad');
    clear(); dest = { target, pl }; const p = { x: player.pos.x, z: player.pos.z }; route = (from && drivePath(from, p)) || farPoint(p); if (!route) return fast();
    car = taxiModel(); scene.add(car); driver = buildCharacter({ ...randomLook(), top: 'shirt' }); driver.root.position.set(TAXI.driver[0], 0.34, TAXI.driver[1]); car.add(driver.root); s = 0; v = 6; ghost = 0; block = 0; wait = 0; state = 'come'; place();
    show(T('A taxi is on its way to you', 'מונית בדרך אליכם'), [[T('Cancel', 'ביטול'), () => { clear(); toast(T('The taxi was cancelled', 'המונית בוטלה')); }, 'ghost']], true);
  };
  function board() {
    if (state !== 'wait') return; if (!pay(fare, T('Taxi ride', 'נסיעה במונית'))) return toast(T('Not enough money', 'אין מספיק כסף'), 'bad');
    const d = dest.pl?.size || dest.pl?.entry ? doorOf(dest.pl) : { ...dest.target, rot: 0 }; dest.door = d; const r = drivePath(pos, d); if (!r || r.len < 14) return fast(true); setRiding(false); nav.cancel(); route = r; s = 0; v = 0; state = 'ride'; old = cam.targetDist; cam.targetDist = Math.max(8, Math.min(old, 9.5));
    player.sitAt({ x: pos.x, z: pos.z, y: 0, rot: 0, seatY: 0.5, lock: true }); toast(L(LINES[(Math.random() * LINES.length) | 0]), 'info', 3500); show(T(`On the way to: ${dest.target.name}`, `בדרך אל: ${dest.target.name}`), [[T('Arrive now', 'להגיע מיד'), () => fast(true)]], true); stepSeat();
  }
  const stepSeat = () => { const y = car.rotation.y, c = Math.cos(y), q = Math.sin(y), [ox, oz] = TAXI.seat; player.pos.set(pos.x + ox * c + oz * q, 0.36, pos.z - ox * q + oz * c); player.rot = y; if (player.seat) { player.seat.x = player.pos.x; player.seat.z = player.pos.z; } };
  // straight to the door
  function fast(paid) {
    const { target, pl } = dest; if (!paid && !pay(fare, T('Taxi ride', 'נסיעה במונית'))) { clear(); return toast(T('Not enough money', 'אין מספיק כסף'), 'bad'); }
    fade(() => { const d = pl?.size || pl?.entry ? doorOf(pl) : { ...target, rot: 0 }, q = new THREE.Vector3(d.x + Math.sin(d.rot || 0) * 3, 0, d.z + Math.cos(d.rot || 0) * 3); if (state === 'ride') cam.targetDist = old; player.seat = null; clear(); resolve(q); player.teleport(q.x, q.z); cam.snap(player.pos); done(target, pl); }, 500);
  }
  const done = (target, pl) => { addXP(5); toast(T(`You have arrived: ${target.name}`, `הגעתם אל: ${target.name}`), 'good'); if (pl) bus.emit('reachPlace', { id: pl.id }); };
  function arrive() {
    const { target, pl, door } = dest, side = Math.sign((door.x - pos.x) * dir.z - (door.z - pos.z) * dir.x) || 1, q = new THREE.Vector3(pos.x + dir.z * side * 3.4, 0, pos.z - dir.x * side * 3.4); resolve(q);
    cam.targetDist = old; player.seat = null; player.teleport(q.x, q.z, Math.atan2(door.x - q.x, door.z - q.z)); state = 'leave'; bar?.remove(); bar = null; wait = 1.2; const far = Math.hypot(door.x - q.x, door.z - q.z); done(target, pl); dest = null;
    if (far > 14) nav.start({ x: door.x + Math.sin(door.rot || 0) * 1.5, z: door.z + Math.cos(door.rot || 0) * 1.5, name: target.name, placeId: pl?.id }, 'walk', player.pos, { walk: 5, vehicle: 20 });
    const a = drivePath(pos, { x: pos.x + dir.x * 90, z: pos.z + dir.z * 90 }); route = a && a.len > 20 ? a : route; s = a && a.len > 20 ? 0 : s; v = 0;
  }
  // something in our lane ahead?
  function free() {
    if (ghost > 0) return 99; let m = 99;
    for (const o of transit.vehicles) { if (o === hold) continue; const rx = o.pos.x - pos.x, rz = o.pos.z - pos.z; if (rx * rx + rz * rz > 500) continue; const dot = o.dir.x * dir.x + o.dir.z * dir.z, a = rx * dir.x + rz * dir.z, lat = Math.abs(rx * dir.z - rz * dir.x), al = Math.abs(dot) > 0.7 ? o.half.l : o.half.w + 0.5, w = Math.abs(dot) > 0.7 ? o.half.w : o.half.l; if (a > 0 && lat < w + TAXI.w + 0.25) m = Math.min(m, a - al - TAXI.l); }
    if (state !== 'ride') { const rx = player.pos.x - pos.x, rz = player.pos.z - pos.z, a = rx * dir.x + rz * dir.z; if (a > 0 && Math.abs(rx * dir.z - rz * dir.x) < 1.9) m = Math.min(m, a - TAXI.l - 0.8); }
    return m;
  }
  self.peds = () => (car ? [-1, 0, 1].map((k) => ({ x: pos.x + dir.x * k * 1.9, z: pos.z + dir.z * k * 1.9 })) : []);
  self.pushOut = (p, r) => { if (!car || state === 'ride') return; const rx = p.x - pos.x, rz = p.z - pos.z, a = rx * dir.x + rz * dir.z, l = rx * dir.z - rz * dir.x, hl = TAXI.l + r, hw = TAXI.w + r; if (Math.abs(a) < hl && Math.abs(l) < hw) { const q = Math.sign(l || 1) * (hw - Math.abs(l)); p.x += dir.z * q; p.z -= dir.x * q; } };
  self.zone = (p) => {
    if (state === 'wait') { zone.x = pos.x; zone.z = pos.z; return Math.hypot(p.x - pos.x, p.z - pos.z) < zone.r ? zone : null; }
    if (state) return null; const o = transit.vehicles.find((q) => q.taxi && q.mesh.visible && Math.hypot(q.pos.x - p.x, q.pos.z - p.z) < 5.5); return o ? { kind: 'stall', id: 'taxi_hail', x: o.pos.x, z: o.pos.z, r: 5.5, active: true, label: tx('Wave to the taxi', 'לעצור מונית'), act: () => self.hail(o) } : null;
  };
  self.hail = null;
  // the hailed taxi leaves the traffic for as long as it works for you
  self.take = (o) => { hold = o; };
  self.orderFrom = (target, pl, o) => { const p = { x: o.pos.x, z: o.pos.z }; self.order(target, pl, p); if (state) { hold = o; o.mesh.visible = false; } };

  self.update = (dt) => {
    if (!car) return; driver?.animate(dt, 0, 'drive', { seatY: 0.5 });
    if (state === 'wait') { wait += dt; const d = Math.hypot(player.pos.x - pos.x, player.pos.z - pos.z); if (d > 26 && wait > 6) { const { target, pl } = dest; self.order(target, pl, { ...pos }); return; } if (wait > 90) { clear(); toast(T('The taxi drove off', 'המונית נסעה'), 'bad'); } return; }
    if (state === 'leave' && wait > 0) { wait -= dt; return; }
    const left = route.len - s, gap = free(); if (gap < 2.4 && left > 1) block += dt; else block = Math.max(0, block - dt); if (block > 3) { block = 0; ghost = 3.5; } ghost -= dt;
    const turn = route.turnIn(s), want = Math.min(MAX, Math.sqrt(2 * 4.2 * Math.max(0, left)) + 0.35, turn < 16 ? 6 + turn * 0.55 : MAX, Math.max(0, (gap - 2) * 1.6)); v += Math.max(-13 * dt, Math.min(ACC * dt, want - v)); v = Math.max(0, v); s = Math.min(route.len, s + v * dt); place(); if (fill) fill.style.width = `${Math.round((s / route.len) * 100)}%`;
    if (state === 'ride') { stepSeat(); if (cam.userT > 1.5) { let d = car.rotation.y + Math.PI - cam.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); cam.yaw += d * Math.min(1, dt * 1.8); } }
    if (left < 0.4) { v = 0; if (state === 'come') { state = 'wait'; wait = 0; show(T(`Your taxi is here! ${dest.target.name} · ${fare} ₪`, `המונית הגיעה! ${dest.target.name} · ${fare} ₪`), [[T('Get in', 'לעלות'), () => board(), 'primary'], [T('Cancel', 'ביטול'), () => { state = 'leave'; bar?.remove(); bar = null; dest = null; route = drivePath(pos, { x: pos.x + dir.x * 90, z: pos.z + dir.z * 90 }) || route; s = 0; wait = 0; }, 'ghost']]); toast(T('Beep beep! The taxi is waiting for you', 'ביפ ביפ! המונית מחכה לכם'), 'good'); } else if (state === 'ride') arrive(); else if (state === 'leave') clear(); }
    if (state === 'leave' && Math.hypot(player.pos.x - pos.x, player.pos.z - pos.z) > 85) clear();
  };
  void city; void fx; void honk; return self;
}
