// Where your vehicles are: on the street where you left them, in a car park, or in the garage next to your home.
import { L } from '../core/i18n.js';
import { st, markDirty } from '../core/state.js';
import { clock } from '../core/time.js';
import { groundAt } from '../world/terrain.js';
import { VEHICLES, PLACES, ROAD_LINES, doorOf, placeById } from '../world/data.js';
import { buildVehicleMesh } from '../world/vehicles.js';
import { h, icon, toast, openPanel, closePanel } from '../ui/dom.js';
import { photo } from '../ui/thumbs.js';
import * as THREE from 'three';
import { basic } from '../world/mats.js';
import { SP } from '../world/furniture.js';
const T = (en, he) => L({ en, he }), tx = (en, he) => ({ en, he }), PI = Math.PI;
export const LOTS = PLACES.filter((p) => p.lot);
export const SLOTS = 6;
export const RENTALS = [['kick', 10], ['bike', 15], ['moto', 30], ['mini', 40]];
const defOf = (own) => VEHICLES.find((v) => v.id === own.id), isCar = (d) => d.kind === 'car' || d.kind === 'sport';
export const slotPos = (lot, i) => { const r = lot.rot || 0, lx = -8.5 + i * 3.4, lz = -3.2; return { x: lot.pos[0] + lx * Math.cos(r) + lz * Math.sin(r), z: lot.pos[1] - lx * Math.sin(r) + lz * Math.cos(r), rot: r }; };

export function createParking({ scene, city, player, pay, ctx, setRiding, isRiding, homeDoor, changeNeeds, addXP, fade }) {
  const shown = new Map(), self = {}; let washing = null, homeSpots = null, homeKey = '';
  const inLot = (p) => LOTS.find((l) => { const r = l.rot || 0, dx = p.x - l.pos[0], dz = p.z - l.pos[1], x = dx * Math.cos(r) - dz * Math.sin(r), z = dx * Math.sin(r) + dz * Math.cos(r); return Math.abs(x) < 12.5 && Math.abs(z) < 7.5; });
  const freeSlot = (lot, near) => { const used = new Set(st().vehicles.filter((v) => v.at?.lot === lot.id).map((v) => v.at.slot)); return Array.from({ length: SLOTS }, (_, i) => i).filter((i) => !used.has(i)).sort((a, b) => { const p = slotPos(lot, a), q = slotPos(lot, b); return near ? Math.hypot(p.x - near.x, p.z - near.z) - Math.hypot(q.x - near.x, q.z - near.z) : a - b; })[0]; };
  // free places beside your front door for the vehicles that stay at home
  function spotsAtHome() {
    const d = homeDoor(); if (!d) return []; const key = `${d.x}|${d.z}`; if (key === homeKey) return homeSpots; const more = ctx.embeds?.solids(d.x, d.z) ?? (ctx.embeds ? null : []); if (!more) return []; homeKey = key; homeSpots = []; const solid = [...city.colliders, ...more];
    const ok = (x, z) => !ROAD_LINES.some((v) => (Math.abs(x - v) < 7.6 && Math.abs(z) < 212) || (Math.abs(z - v) < 7.6 && Math.abs(x) < 212)) && !solid.some((c) => (c.r !== undefined ? Math.hypot(c.x - x, c.z - z) < c.r + 2 : x > c.minX - 2 && x < c.maxX + 2 && z > c.minZ - 2 && z < c.maxZ + 2)) && Math.abs((x - d.x) * Math.cos(d.rot) - (z - d.z) * Math.sin(d.rot)) > 3.6 && !homeSpots.some((q) => Math.hypot(q.x - x, q.z - z) < 4.4);
    for (let r = 5; r < 22 && homeSpots.length < 4; r += 1.2) for (let a = 0; a < 20 && homeSpots.length < 4; a++) { const w = d.rot + (a % 2 ? -1 : 1) * ((a >> 1) + 0.5) * (PI / 20) * 1.9, x = d.x + Math.sin(w) * r, z = d.z + Math.cos(w) * r; if (ok(x, z)) homeSpots.push({ x, z, rot: d.rot }); } return homeSpots;
  }
  function whereIs(own, i) { const s = st(); if (own.id === s.activeVehicle && isRiding()) return null; if (own.at?.lot) { const l = placeById[own.at.lot]; return l ? slotPos(l, own.at.slot) : null; } if (own.at) return own.at; const sp = spotsAtHome(), k = s.vehicles.filter((v) => !v.at).indexOf(own); void i; return sp[k] || null; }
  const locText = (own) => (own.id === st().activeVehicle && isRiding() ? T('You are riding it', 'אתם נוהגים בו') : own.at?.lot ? L(placeById[own.at.lot].name) : own.at ? T('Parked in the street', 'חונה ברחוב') : T('At home', 'ליד הבית'));
  // show every vehicle where it stands
  function sync() {
    const s = st(), day = clock().day; const gone = s.vehicles.filter((v) => v.rent && v.rent !== day); if (gone.length) { if (gone.some((v) => v.id === s.activeVehicle)) setRiding(false); s.vehicles = s.vehicles.filter((v) => !gone.includes(v)); if (!s.vehicles.some((v) => v.id === s.activeVehicle)) s.activeVehicle = s.vehicles[0]?.id || null; markDirty(); toast(T('The rental went back to the car park', 'הרכב השכור חזר לחניון'), 'info'); }
    const want = new Map(); s.vehicles.forEach((own, i) => { const p = whereIs(own, i), d = defOf(own); if (p && d) want.set(own.id, { own, d, p, key: `${p.x.toFixed(1)}|${p.z.toFixed(1)}|${own.color}|${own.finish}` }); });
    for (const [id, o] of shown) if (want.get(id)?.key !== o.key) { scene.remove(o.g); const k = city.colliders.indexOf(o.c); if (k >= 0) city.colliders.splice(k, 1); shown.delete(id); }
    for (const [id, w] of want) if (!shown.has(id)) { const g = buildVehicleMesh(w.d, w.own.color, w.own.finish), car = isCar(w.d); g.scale.setScalar(car ? 1 : 0.72); g.position.set(w.p.x, w.p.x > 262 ? groundAt(w.p.x, w.p.z, 99) + 0.04 : 0.04, w.p.z); g.rotation.y = w.p.rot || 0; scene.add(g); const c = { x: w.p.x, z: w.p.z, r: car ? 1.25 : 0.4 }; city.colliders.push(c); shown.set(id, { ...w, g, c }); }
  }
  self.sync = sync; self.setVisible = (v) => { for (const o of shown.values()) o.g.visible = v; };
  self.mounted = () => { const v = st().vehicles.find((x) => x.id === st().activeVehicle); if (v?.at) { delete v.at; markDirty(); } sync(); };
  // got off: the vehicle stays here, or in the nearest free bay of the car park
  self.leaveHere = () => {
    const v = st().vehicles.find((x) => x.id === st().activeVehicle); if (!v) return; const lot = inLot(player.pos), i = lot ? freeSlot(lot, player.pos) : undefined;
    if (lot && i !== undefined) { v.at = { lot: lot.id, slot: i }; const p = slotPos(lot, i); player.teleport(p.x, p.z + 3.9, 0); toast(T(`Parked at ${lot.name.en}`, `חנית ב${lot.name.he}`), 'good'); } else v.at = { x: +player.pos.x.toFixed(2), z: +player.pos.z.toFixed(2), rot: +player.rot.toFixed(2) }; markDirty(); sync();
  };
  const ride = (own) => { st().activeVehicle = own.id; markDirty(); const p = whereIs(own); if (p) player.teleport(p.x, p.z, p.rot || 0); setRiding(true); };
  self.zone = (p) => {
    if (washing) return null; if (isRiding()) { const l = inLot(p); if (l && freeSlot(l) !== undefined) return { kind: 'stall', id: 'park', x: p.x, z: p.z, r: 3, active: true, label: tx('Park here', 'לחנות כאן'), act: () => { setRiding(false); self.leaveHere(); } }; return null; }
    let best = null, bd = 3; for (const o of shown.values()) { const d = Math.hypot(o.p.x - p.x, o.p.z - p.z); if (d < bd) { bd = d; best = o; } } return best ? { kind: 'stall', id: 'veh', x: best.p.x, z: best.p.z, r: 3, active: true, label: tx(`Ride: ${best.d.name.en}`, `לנסוע: ${best.d.name.he}`), act: () => ride(best.own) } : null;
  };
  // ---------- the car park desk ----------
  self.open = (lot) => {
    const s = st(), box = h('div', { class: 'pk' }); const draw = () => {
      box.innerHTML = ''; const row = h('div', { class: 'pk-grid' });
      for (const own of s.vehicles) { const d = defOf(own); if (!d) continue; const here = own.at?.lot === lot.id; row.append(h('div', { class: 'pk-card', 'data-veh': own.id }, photo({ kind: 'vehicle', id: d.id, color: own.color, finish: own.finish || 'gloss' }), h('b', {}, L(d.name)), h('small', {}, own.rent ? T('Rented until tonight', 'שכור עד הלילה') : locText(own)), h('div', { class: 'row' }, here ? null : h('button', { class: 'btn small', onclick: () => { const i = freeSlot(lot); if (i === undefined) return toast(T('The car park is full', 'החניון מלא'), 'bad'); if (own.id === s.activeVehicle) setRiding(false); own.at = { lot: lot.id, slot: i }; markDirty(); sync(); draw(); toast(T('Your vehicle is waiting in the bay', 'הרכב מחכה לכם במקום החניה'), 'good'); } }, T('Bring it here', 'להביא לכאן')), h('button', { class: 'btn small primary', onclick: () => { if (!here) { const i = freeSlot(lot); if (i !== undefined) own.at = { lot: lot.id, slot: i }; } closePanel(); ride(own); } }, T('Drive', 'לנסוע'))))); }
      if (s.vehicles.length) box.append(h('h4', {}, icon('car'), ' ', T('My vehicles', 'הרכבים שלי')), row); else box.append(h('p', { class: 'hint' }, T('You have no vehicle yet. Rent one for the day, or buy one at Turbo Motors.', 'עדיין אין לכם רכב. אפשר לשכור ליום או לקנות בטורבו מוטורס.')));
      box.append(h('h4', {}, icon('clock'), ' ', T('Rent for the day', 'השכרה ליום')), h('div', { class: 'pk-grid' }, RENTALS.filter(([id]) => !s.vehicles.some((v) => v.id === id)).map(([id, price]) => { const d = VEHICLES.find((v) => v.id === id); return h('div', { class: 'pk-card' }, photo({ kind: 'vehicle', id, color: 0x7c5cff, finish: 'gloss' }), h('b', {}, L(d.name)), h('button', { class: 'btn small primary', 'data-rent': id, onclick: () => { const i = freeSlot(lot); if (i === undefined) return toast(T('The car park is full', 'החניון מלא'), 'bad'); if (!pay(price, T('Vehicle rental', 'השכרת רכב'))) return toast(T('Not enough money', 'אין מספיק כסף'), 'bad'); setRiding(false); s.vehicles.push({ id, color: 0x7c5cff, finish: 'gloss', rent: clock().day, at: { lot: lot.id, slot: i } }); s.activeVehicle ||= id; markDirty(); sync(); draw(); toast(T('It is waiting in the bay. Drive safely!', 'הוא מחכה במקום החניה. סעו בזהירות!'), 'good'); } }, `${T('Rent', 'לשכור')} · ${price} ₪`)); })));
      if (lot.wash) box.append(h('p', { class: 'hint' }, icon('sparkle'), ' ', T('There is a car wash here: drive into the blue tunnel.', 'יש כאן שטיפת רכב: נוהגים אל תוך המנהרה הכחולה.')));
    }; draw(); openPanel({ title: L(lot.name), icon: 'car', wide: true, cls: 'pk-panel', body: box });
  };
  // ---------- car wash: foam, brushes, and a shiny vehicle ----------
  const foam = Array.from({ length: 26 }, (_, i) => { const m = new THREE.Mesh(SP(0.22 + (i % 4) * 0.08, 10), basic([0xffffff, 0xdff6ff, 0xffd9f2][i % 3])); m.visible = false; scene.add(m); return m; });
  self.washZone = (p) => { const l = LOTS.find((q) => q.wash); if (washing || !l || !isRiding()) return null; const w = washAt(l); return Math.hypot(p.x - w.x, p.z - w.z) < 3.2 ? { kind: 'stall', id: 'wash', x: w.x, z: w.z, r: 3.2, active: true, label: tx('Wash the vehicle (5 ₪)', 'לשטוף את הרכב (5 ₪)'), act: () => { if (!pay(5, T('Car wash', 'שטיפת רכב'))) return toast(T('Not enough money', 'אין מספיק כסף'), 'bad'); washing = { t: 0, ...w }; self.brush = 1; } } : null; };
  const washAt = (l) => ({ x: l.pos[0] + l.wash[0], z: l.pos[1] + l.wash[1] });
  self.update = (dt) => {
    if (!washing) return; washing.t += dt; const k = washing.t; player.pos.x += (washing.x - player.pos.x) * Math.min(1, dt * 4); player.pos.z += (washing.z - player.pos.z) * Math.min(1, dt * 4);
    foam.forEach((m, i) => { m.visible = k < 4; const a = i * 2.4 + k * 1.6, r = 1.1 + (i % 5) * 0.16; m.position.set(washing.x + Math.sin(a) * r, 0.4 + ((i * 0.37 + k * 0.5) % 1.7), washing.z + Math.cos(a) * r * 1.7); m.scale.setScalar(Math.min(1, k * 2) * (k > 3 ? 4 - k : 1) + 0.01); });
    if (k > 4) { washing = null; self.brush = 0; foam.forEach((m) => { m.visible = false; }); const v = st().vehicles.find((x) => x.id === st().activeVehicle); if (v) { v.shine = clock().day; markDirty(); } changeNeeds({ fun: 10 }); addXP(8); toast(T('Sparkling clean!', 'נקי ומבריק!'), 'good'); }
  };
  self.washing = () => !!washing; void doorOf; void fade; void ctx; return self;
}
