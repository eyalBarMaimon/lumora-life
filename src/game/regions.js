// Regions: every place outside the city (airport, flights, the four worlds, the special areas, the ship, the metro…).
// One region is alive at a time. It is loaded on demand, built far away from the city and removed when the player leaves.
import * as THREE from 'three';
import { createRegionEvents } from './regionevents.js';
import { st, setAway, markDirty, pay, addXP, changeNeeds, earn, addItem } from '../core/state.js';
import { L } from '../core/i18n.js';
import { clock, isOpen } from '../core/time.js';
import { createKit, RX, tx } from '../world/kit.js';
import { PROPS } from '../world/props.js';
import { setRegionTerrain } from '../world/terrain.js';
import { REGIONS } from '../world/regions/index.js';
import { h, toast, openPanel, closePanel, icon, ui } from '../ui/dom.js';
import { ICONS, iconFor } from '../ui/icons.js';
import { PLACES, placeById, doorOf } from '../world/data.js';
import { WR } from '../world/worldrooms.js';
import { deferCharacters } from '../world/character.js';

const T = (en, he) => L({ en, he });
const saveOf = (id) => { const s = st(); s.worlds ||= {}; return (s.worlds[id] ||= { q: {}, seen: {} }); };

export function createRegions(G) {
  const { scene, player, cam, city, transit, pet, nav } = G;
  let cur = null, building = null, busy = false, ride = null, last = null, hotT = 0, chip = null, chipText = '', pending = null;
  const self = { get current() { return cur; }, get busy() { return busy; }, get riding() { return ride; }, get id() { return cur?.def.id || null; }, get pending() { return pending; } };

  // ---------- what region code may ask of the game ----------
  // host = the region that is open now, or an area that stands inside the city (game/embeds.js), moved by dx, dz
  const main = { get K() { return cur; }, get id() { return cur?.def.id || building; }, dx: 0, dz: 0 };
  const makeApi = (host) => { const api = {
    G, player, cam, toast, pay, addXP, changeNeeds, earn, addItem, T, h, openPanel, closePanel, icon,
    save: () => saveOf(host.id), dirty: markDirty,
    travel: (id, o) => self.travel(id, o),
    sit: (spot, o = {}) => { G.setRiding(false); player.sitAt(host.dx || host.dz ? { ...spot, x: spot.x + host.dx, z: spot.z + host.dz } : spot); if (!o.quiet) changeNeeds({ energy: 3, fun: 2 }); G.bus.emit('relax', { kind: spot.lie ? 'lounger' : 'bench' }); o.onSit?.(); },
    say: (name, line, extra) => openPanel({ title: L(name), icon: 'chat', body: h('div', { class: 'dialog' }, h('p', {}, L(line)), extra || null, h('button', { class: 'btn', onclick: closePanel }, T('Bye!', 'להתראות!'))) }),
    buy: (price, label) => { if (price && !pay(price, L(label))) { toast(T('Not enough money', 'אין מספיק כסף'), 'bad'); return false; } return true; },
    // carry the player along a curve (slides, boats, balloons, cable cars). curve is in local coordinates
    ride: (o) => {
      if (ride) return false; G.setRiding(false); nav.cancel();
      ride = { t: 0, len: o.curve.getLength(), ...o, host }; ride.dur = o.dur || ride.len / (o.speed || 6);
      player.sitAt({ x: player.pos.x, z: player.pos.z, y: player.pos.y, rot: player.rot, seatY: o.seatY ?? 0.5, lock: true, anim: o.anim, lie: o.lie }); if (o.mesh && !o.mesh.parent) host.K.add(o.mesh); if (o.dist) { ride.oldDist = cam.targetDist; cam.targetDist = o.dist; } return true;
    },
    stopRide: () => endRide(),
    fade: G.fade, riding: () => !!ride, at: (x, z) => ({ x: RX + host.dx + x, z: host.dz + z }),
  }; api.quest = (id) => quest(host, id); return api; };
  const api = makeApi(main); WR.api = api;
  const up = new THREE.Vector3(), tan = new THREE.Vector3();
  function stepRide(dt) {
    const r = ride; r.t += dt; let k = Math.min(1, r.t / r.dur); if (r.ease) k = k * k * (3 - 2 * k);
    r.curve.getPointAt(k, up); r.curve.getTangentAt(Math.min(0.999, k), tan);
    const yaw = r.yaw !== undefined ? r.yaw : Math.atan2(tan.x, tan.z);
    if (r.mesh) { r.mesh.position.copy(up); if (!r.keepYaw) r.mesh.rotation.y = yaw; if (r.tilt) r.mesh.rotation.x = -Math.asin(tan.y) * r.tilt; }
    const [ox, oy, oz] = r.offset || [0, 0, 0], c = Math.cos(yaw), s = Math.sin(yaw);
    player.pos.set(RX + r.host.dx + up.x + ox * c + oz * s, up.y + oy, r.host.dz + up.z - ox * s + oz * c); player.rot = yaw + (r.face || 0);
    if (player.seat) { player.seat.x = player.pos.x; player.seat.z = player.pos.z; }
    if (r.follow !== false && cam.userT > 1.5) { let d = yaw + Math.PI + (r.camSide || 0) - cam.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); cam.yaw += d * Math.min(1, dt * 1.6); }
    r.step?.(k, dt, r); if (k >= 1) endRide();
  }
  function endRide() {
    const r = ride; if (!r) return; ride = null; if (r.oldDist) cam.targetDist = r.oldDist; player.seat = null;
    if (r.end) player.teleport(RX + r.host.dx + r.end[0], r.host.dz + r.end[1], r.endRot ?? player.rot, r.end[2] ?? 99); if (r.mesh && r.home) { r.mesh.position.set(...r.home); if (r.homeYaw !== undefined) r.mesh.rotation.y = r.homeYaw; }
    else if (r.mesh && r.remove) r.mesh.removeFromParent(); r.done?.();
  }

  const events = createRegionEvents({ A: api, regions: self, player, cam }); self.events = events;

  // ---------- missions: find things around the world, then come back for the reward ----------
  function bindQuests(K, host = main) {
    const defs = K.def.quests || []; K.quests = {};
    for (const q of defs) {
      const S = () => { const w = saveOf(K.def.id); return (w.q[q.id] ||= { got: [], on: false, done: 0 }); };
      const items = q.items.map(([x, z, y], i) => { const g = PROPS[q.prop || 'star'](q.opts || {}); const by = y ?? K.groundAt(x, z, 99); g.position.set(x, by, z); g.scale.setScalar(q.scale || 1); K.add(g); return { g, x, z, y: by, i, phase: i * 1.7 }; });
      const sync = () => { const s = S(); for (const it of items) it.g.visible = s.on && !s.got.includes(it.i); };
      sync(); K.quests[q.id] = { q, S, items, sync };
      K.tick((dt, t, p) => { const s = S(); if (!s.on) return; for (const it of items) { if (!it.g.visible) continue; it.g.rotation.y = t * 1.6 + it.phase; it.g.position.y = it.y + 0.25 + Math.sin(t * 2.2 + it.phase) * 0.15; if (Math.hypot(p.x - RX - it.x, p.z - it.z) < 1.7 && Math.abs(p.y - it.y) < 3) { s.got.push(it.i); markDirty(); sync(); G.ping?.(); changeNeeds({ fun: 4 }); const left = items.length - s.got.length; toast(left ? `${L(q.what)} ${s.got.length}/${items.length}` : T(`You found everything! Go back to ${q.giver.en}`, `מצאת הכול! חוזרים אל ${q.giver.he}`), 'good', left ? 2200 : 5000); } } });
    }
  }
  // talk to the mission giver
  const quest = (host, id) => {
    const Q = host.K.quests[id], { q, S, items, sync } = Q, s = S(), today = clock().day;
    const body = (txt, btn) => openPanel({ title: L(q.giver), icon: 'chat', body: h('div', { class: 'dialog' }, h('b', {}, L(q.title)), h('p', {}, L(txt)), btn, h('button', { class: 'btn', onclick: closePanel }, T('Bye!', 'להתראות!'))) });
    if (s.on && s.got.length >= items.length) {
      const again = s.done > 0, money = again ? Math.round(q.reward / 2) : q.reward; s.on = false; s.got = []; s.done++; s.day = today; earn(money, L(q.title)); addXP(again ? 20 : 50); changeNeeds({ fun: 15 }); if (!again && q.item) addItem(q.item); markDirty(); sync(); G.celebrate?.();
      return body(q.thanks, h('p', { class: 'good' }, `+${money} ₪ · +${again ? 20 : 50} XP`));
    }
    if (s.on) return body(tx(`${q.text.en} (${s.got.length}/${items.length})`, `${q.text.he} (${s.got.length}/${items.length})`));
    if (s.day === today) return body(tx('You already helped me today. Come back tomorrow!', 'כבר עזרת לי היום. אפשר לחזור מחר!'));
    return body(q.text, h('button', { class: 'btn primary', onclick: () => { s.on = true; s.got = []; markDirty(); sync(); closePanel(); toast(`${L(q.title)}: ${L(q.what)} 0/${items.length}`, 'good', 4500); } }, T('I will help!', 'אני אעזור!')));
  };
  const questLine = () => { if (!cur) return ''; for (const { q, S, items } of Object.values(cur.quests)) { const s = S(); if (s.on) return `${L(q.what)} ${s.got.length}/${items.length}`; } return ''; };

  // ---------- travelling ----------
  const card = h('div', { class: 'rg-card' }); ui().append(card);
  const showCard = (d, kind) => { card.innerHTML = ''; const ic = d.icon && ICONS[d.icon] ? d.icon : 'compass'; card.style.setProperty('--c1', d.colors?.[0] || '#7c5cff'); card.style.setProperty('--c2', d.colors?.[1] || '#ff8fd8'); card.append(h('div', { class: 'rg-in' }, h('div', { class: 'rg-ic' }, icon(ic)), h('b', {}, L(d.name)), h('span', {}, L(kind || d.sub || tx('On the way…', 'בדרך…'))), h('i', { class: 'rg-dots' }, h('u'), h('u'), h('u')))); card.classList.add('on'); };
  const CITY = { id: 'city', name: tx('Lumora', 'לומורה'), icon: 'city', colors: ['#7c5cff', '#ff8fd8'], sub: tx('Back to the city', 'חוזרים לעיר') };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  function close() {
    setAway(1); endRide(); if (!cur) return; events.leave(); cur.onLeave?.(); cur.dispose(); cur = null; setRegionTerrain(null); player.seat = null; player.setHidden(false); cam.override = null;
    city.root.visible = true; transit.root.visible = true; city.badges.setVisible?.(true); chip?.remove(); chip = null; chipText = '';
  }
  self.close = close; self.makeApi = makeApi; self.bindQuests = bindQuests;
  self.updateRide = (dt) => { if (ride && !cur) stepRide(dt); };   // rides of the areas inside the city
  // id = region or 'city'; o = {at:[x,z,rot,y], gate:'name', place:'cityPlaceId', pos:[x,z,rot], params, kind, quiet}
  self.travel = async (id, o = {}) => {
    if (busy) return false; if (id === 'city') st().abroad = null; else if (id === 'ship') st().abroad = null; else if (REGIONS[id]?.world && (!st().cruise || o.gate === 'air')) st().abroad = id; const d = id === 'city' ? CITY : REGIONS[id]; if (!d) return false;
    busy = true; pending = o.keep || null; if (!o.quiet) closePanel(); G.setRiding(false); nav.cancel(); transit.state.waiting = null;
    if (!o.quiet) { showCard(d, o.kind); await wait(420); } else { G.fadeOn(true); await wait(260); }
    const t0 = performance.now();
    try {
      const mod = id === 'city' ? null : await d.load();
      if (!o.quiet) await wait(60);
      G.leaveInterior(); close();
      if (id === 'city') {
        const p = o.place && placeById[o.place], dr = p ? doorOf(p) : null;
        if (o.pos) player.teleport(o.pos[0], o.pos[1], o.pos[2] ?? 0); else if (dr) player.teleport(dr.x + Math.sin(dr.rot) * 3, dr.z + Math.cos(dr.rot) * 3, dr.rot); else player.teleport(0, 24, Math.PI);
        cam.yaw = o.yaw ?? player.rot;
      } else {
        building = id; const K = createKit(scene, d); K.api = api; K.params = o.params || {}; K.K0 = K.params; deferCharacters(true);
        try { mod.build(K); bindQuests(K); K.finish(); } finally { deferCharacters(false); } cur = K; setRegionTerrain(K.out); { const land = id === 'terminal' ? REGIONS[K.params.at] : d; setAway(land?.world ? (id === 'terminal' ? 1.25 : 1.6) : 1); } events.enter(K);
        city.root.visible = false; transit.root.visible = false; city.badges.setVisible?.(false); G.hidePeople();
        const g = o.at || (o.gate && K.gates?.[o.gate]) || K.spawn || [0, 0, 0]; player.teleport(RX + g[0], g[1], g[2] ?? 0, g[3] ?? 99);
        cam.yaw = o.yaw ?? (g[4] ?? player.rot + Math.PI); cam.pitch = 0.3;
        const w = saveOf(id); if (!w.seen.here) { w.seen.here = clock().day || 1; markDirty(); if (!d.hidden) setTimeout(() => { toast(T(`New place: ${d.name.en}`, `מקום חדש: ${d.name.he}`), 'good', 5000); addXP(25); }, 1200); }
        if (!d.hidden) { chip = h('button', { class: 'rg-chip', onclick: () => G.openMap() }); ui().append(chip); }
        K.onEnter?.(o);
      }
      if (pet.active) pet.teleport(player.pos); last = null; pending = null; cam.snap(player.pos); G.bus.emit('region', { id });
    } catch (e) { console.error('[region]', e); close(); player.teleport(0, 24, Math.PI); cam.snap(player.pos); toast(T('The trip was cancelled, you are back in the city', 'הנסיעה בוטלה, חזרת לעיר'), 'bad'); }
    if (cur) await G.prepare(cur.root).catch(() => {});
    const min = o.quiet ? 0 : 900 - (performance.now() - t0); if (min > 0) await wait(min); else await wait(120);
    card.classList.remove('on'); G.fadeOn(false); busy = false; if (cur && !o.keep && !cur.def.hidden) setTimeout(() => { if (cur?.def.id === id && !ride && !document.querySelector('.panel')) events.welcome(); }, 1500); return true;
  };
  self.restore = (p) => { const gate = PLACES.find((q) => q.travel === p.region && q.season != null); if (gate && !isOpen(gate)) return self.travel('city', { place: gate.id }); if (REGIONS[p.region]?.hidden && REGIONS[st().abroad]) return self.travel(st().abroad, { gate: 'air', keep: p, kind: tx('Welcome back', 'ברוך שובך') }); if (!REGIONS[p.region] || REGIONS[p.region].hidden) return self.travel(REGIONS[p.region]?.back || 'city', { keep: p }); return self.travel(p.region, { at: [p.x - RX, p.z, p.rot || 0, p.y ?? 99], keep: p, kind: tx('Welcome back', 'ברוך שובך') }); };

  // ---------- every frame ----------
  self.update = (dt, night) => {
    const K = cur; if (!K) return; const p = player.pos;
    if (ride) stepRide(dt);
    K.update(dt, p); K.setNight(K.def.dark ? 1 : night);
    // hot lava: a playful hop back to safe ground
    if (!ride && !player.seat && K.out.hot(p.x, p.z, p.y) && p.y < 3) { if (last && hotT <= 0) { hotT = 1; toast(T('Hot hot hot! Jump back!', 'חם חם חם! קופצים בחזרה!'), 'bad', 1800); player.teleport(last.x, last.z, player.rot + Math.PI, last.y + 0.5); player.launch(0, 5, 0); } }
    else if (player.mode === 'ground' && (self._s = (self._s || 0) + dt) > 0.35) { self._s = 0; if (K.groundAt(p.x - RX, p.z, p.y) > -3) last = { x: p.x, z: p.z, y: p.y }; }
    events.update(dt);
    if (hotT > 0) hotT -= dt;
    // out of the world
    if (p.y < -30) { const g = K.spawn; player.teleport(RX + g[0], g[1], g[2], g[3] ?? 99); }
    if (chip) { const q = questLine(), s = `${L(K.def.name)}|${q}`; if (s !== chipText) { chipText = s; chip.innerHTML = ''; chip.append(icon(K.def.icon && ICONS[K.def.icon] ? K.def.icon : 'compass'), h('b', {}, L(K.def.name)), q ? h('span', {}, q) : null); } }
    for (const pl of K.places) { const w = saveOf(K.def.id); if (w.seen[pl.id]) continue; const d = doorOf(pl); if (Math.hypot(d.x - p.x, d.z - p.z) < 12) { w.seen[pl.id] = 1; markDirty(); addXP(5); } }
  };
  self.refreshSigns = (changed) => cur?.refreshSigns(changed);

  // ---------- map ----------
  const maps = new WeakMap();
  function mapImage(K) {
    if (maps.has(K)) return maps.get(K);
    const n = 512, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), im = g.createImageData(n / 2, n / 2), S = K.size;
    for (let j = 0; j < n / 2; j++) for (let i = 0; i < n / 2; i++) { const x = (i / (n / 2) - 0.5) * S, z = (j / (n / 2) - 0.5) * S, v = K.wet(x, z) ?? K.colorAt(x, z), k = Math.min(1.12, 0.94 + K.h(x, z) * 0.006), o = (j * n / 2 + i) * 4; im.data[o] = Math.min(255, (v >> 16) * k); im.data[o + 1] = Math.min(255, ((v >> 8) & 255) * k); im.data[o + 2] = Math.min(255, (v & 255) * k); im.data[o + 3] = 255; }
    const t = document.createElement('canvas'); t.width = t.height = n / 2; t.getContext('2d').putImageData(im, 0, 0); g.drawImage(t, 0, 0, n, n);
    const P = (v) => (v / S + 0.5) * n, css = (v) => '#' + (v ?? 0xffffff).toString(16).padStart(6, '0');
    for (const m of K.mapShapes) { if (m.line) { g.strokeStyle = css(m.color); g.lineWidth = (m.w / S) * n; g.lineCap = g.lineJoin = 'round'; g.beginPath(); m.line.forEach(([x, z], i) => g[i ? 'lineTo' : 'moveTo'](P(x), P(z))); g.stroke(); } else if (m.r) { g.fillStyle = css(m.color); g.beginPath(); g.arc(P(m.cx), P(m.cz), (m.r / S) * n, 0, 7); g.fill(); } }
    for (const m of K.mapShapes) if (m.b) { const [x, z, w, d] = m.b; g.fillStyle = 'rgba(40,30,80,.25)'; g.fillRect(P(x) + 2, P(z) + 2, (w / S) * n, (d / S) * n); g.fillStyle = css(m.color); g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.fillRect(P(x), P(z), (w / S) * n, (d / S) * n); g.strokeRect(P(x), P(z), (w / S) * n, (d / S) * n); }
    maps.set(K, c); return c;
  }
  self.mapImage = (K) => mapImage(K);
  self.drawMini = (g) => { const K = cur, S = K.size; g.fillStyle = '#' + (K.def.edge ?? 0x5cc8ea).toString(16).padStart(6, '0'); g.fillRect(RX - S * 2, -S * 2, S * 4, S * 4); g.drawImage(mapImage(K), RX - S / 2, -S / 2, S, S); g.fillStyle = '#7c5cff'; for (const p of K.places) { g.beginPath(); g.arc(p.pos[0], p.pos[1], 3, 0, 7); g.fill(); } for (const { items } of Object.values(K.quests)) { g.fillStyle = '#ffd34e'; for (const it of items) if (it.g.visible) { g.beginPath(); g.arc(RX + it.x, it.z, 3, 0, 7); g.fill(); } } };
  self.openMap = () => {
    const K = cur; if (!K) return; const S = K.size, cv = h('canvas', { class: 'rg-map', width: 1024, height: 1024 }), g = cv.getContext('2d'); let pick = null;
    const spots = [...K.places.map((p) => { const d = doorOf(p); return { name: p.name, icon: iconFor(p.icon, false) || 'pin', x: d.x + Math.sin(d.rot) * 2 - RX, z: d.z + Math.cos(d.rot) * 2, rot: d.rot + Math.PI }; }), ...(K.spots || [])];
    const draw = () => {
      g.drawImage(mapImage(K), 0, 0, 1024, 1024); const P = (v) => (v / S + 0.5) * 1024;
      for (const { q, items } of Object.values(K.quests)) for (const it of items) if (it.g.visible) { g.fillStyle = '#ffd34e'; g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.arc(P(it.x), P(it.z), 12, 0, 7); g.fill(); g.stroke(); void q; }
      spots.forEach((s, i) => { const x = P(s.x), y = P(s.z); g.fillStyle = pick === i ? '#ff4d8d' : '#7c5cff'; g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); g.arc(x, y, 25, 0, 7); g.fill(); g.stroke(); G.drawIcon(g, ICONS[s.icon] ? s.icon : 'pin', x, y, 30, '#ffffff', 2.4); });
      const px = P(player.pos.x - RX), py = P(player.pos.z); g.save(); g.translate(px, py); g.rotate(Math.PI - player.rot); g.fillStyle = '#ff2f5e'; g.strokeStyle = '#fff'; g.lineWidth = 6; g.beginPath(); g.moveTo(0, -30); g.lineTo(21, 22); g.lineTo(0, 11); g.lineTo(-21, 22); g.closePath(); g.stroke(); g.fill(); g.restore();
    };
    const list = h('div', { class: 'rg-list' });
    const go = (s) => { closePanel(); if (ride) return; G.leaveInterior(); G.fade(() => { player.teleport(RX + s.x, s.z, s.rot ?? 0, s.y ?? 99); cam.yaw = (s.rot ?? 0) + Math.PI; cam.snap(player.pos); pet.teleport(player.pos); }, 300); };
    spots.forEach((s, i) => list.append(h('button', { class: 'rg-spot', onclick: () => { if (pick === i) return go(s); pick = i; [...list.children].forEach((b, k) => b.classList.toggle('on', k === i)); draw(); } }, icon(ICONS[s.icon] ? s.icon : 'pin'), h('span', {}, L(s.name)), h('em', {}, T('Go', 'קדימה')))));
    cv.addEventListener('click', (e) => { const r = cv.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * 1024, y = ((e.clientY - r.top) / r.height) * 1024; let b = -1, bd = 60; spots.forEach((s, i) => { const d = Math.hypot((s.x / S + 0.5) * 1024 - x, (s.z / S + 0.5) * 1024 - y); if (d < bd) { bd = d; b = i; } }); if (b >= 0) list.children[b].click(); });
    draw();
    openPanel({ title: L(K.def.name), icon: 'map', wide: true, cls: 'rg-mapp', body: h('div', { class: 'rg-mapbody' }, h('div', { class: 'rg-mapbox' }, cv), h('div', { class: 'rg-side' }, h('p', {}, L(K.def.about || K.def.name)), list, events.has() ? h('button', { class: 'btn', 'data-local-events': 1, onclick: () => { closePanel(); events.welcome(); } }, icon('confetti'), T('Events here', 'האירועים כאן')) : null, K.def.world ? h('button', { class: 'btn primary', 'data-room': 1, onclick: () => { closePanel(); G.goRoom(); } }, icon('bed'), st().cruise && !st().abroad ? T('To my cabin on the ship', 'לתא שלי באונייה') : T('To my hotel room', 'לחדר שלי במלון')) : K.def.home === false ? null : h('button', { class: 'btn primary', onclick: () => self.goBack() }, T('Back to Lumora city', 'חזרה לעיר לומורה')))) });
  };
  // the land you are in when you are abroad (by plane or as a port of the cruise), or null
  self.abroad = () => (!cur ? null : cur.def.world ? cur.def.id : ['terminal', 'arrivals'].includes(cur.def.id) && cur.K0?.at && cur.K0.at !== 'airport' ? cur.K0.at : cur.def.id === 'flight' ? cur.def.id : null);
  self.goBack = () => { const b = cur?.def.exit; closePanel(); return self.travel('city', b ? { place: b.place, pos: b.pos, yaw: b.yaw } : {}); };
  return self;
}
