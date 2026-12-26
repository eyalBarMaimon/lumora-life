// The Lumora sky cable: cabins that never stop moving between the beach and the green hills, high above the whole city.
import * as THREE from 'three';
import * as F from '../world/furniture.js';
import { toon, createBatch } from '../world/mats.js';
import { PROPS } from '../world/props.js';
import { PLACES, doorOf } from '../world/data.js';
import { L } from '../core/i18n.js';
import { st, markDirty } from '../core/state.js';
import { h, icon, ui, toast, openPanel, closePanel } from '../ui/dom.js';
const P = F.P, PI = Math.PI, T = (en, he) => L({ en, he }), R = 3.2, TOP = 40, N = 10;
const smooth = (a, b, v) => { const k = Math.max(0, Math.min(1, (v - a) / (b - a))); return k * k * (3 - 2 * k); };

export function createCable({ city, player, cam, pay, bus, addXP, changeNeeds, setRiding, nav }) {
  const S = PLACES.filter((p) => p.cable !== undefined).sort((a, b) => a.cable - b.cable), A = S[0].pos, B = S[1].pos, D = Math.hypot(B[0] - A[0], B[1] - A[1]), dx = (B[0] - A[0]) / D, dz = (B[1] - A[1]) / D, nx = -dz, nz = dx, H = PI * R, LEN = 2 * (D + H), root = new THREE.Group(); city.root.add(root);
  const alt = (d) => 0.25 + smooth(6, 74, d) * TOP + smooth(120, D / 2, d) * 4;
  // the loop: there on the right, around the wheel, back on the left, around the wheel
  const at = (s, o) => {
    s = ((s % LEN) + LEN) % LEN; let a, l, k; if (s < D) { a = s; l = R; k = 0; } else if (s < D + H) { const q = (s - D) / R; a = D + Math.sin(q) * R; l = Math.cos(q) * R; k = q; } else if (s < 2 * D + H) { a = D - (s - D - H); l = -R; k = PI; } else { const q = (s - 2 * D - H) / R; a = -Math.sin(q) * R; l = -Math.cos(q) * R; k = PI + q; }
    o.x = A[0] + dx * a + nx * l; o.z = A[1] + dz * a + nz * l; o.y = alt(Math.max(0, Math.min(a, D - a))); o.yaw = Math.atan2(dx, dz) - k; o.a = a; return o;
  };
  const speedAt = (s) => { const p = at(s, {}), e = Math.min(p.a, D - p.a); return 0.95 + smooth(5, 24, e) * 9.6; };
  const table = [0]; for (let s = 0; s < LEN; s += 0.5) table.push(table.at(-1) + 0.5 / speedAt(s + 0.25)); const TT = table.at(-1);
  const sAt = (t) => { t = ((t % TT) + TT) % TT; let a = 0, b = table.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (table[m] <= t) a = m; else b = m; } return (a + (t - table[a]) / (table[b] - table[a] || 1)) * 0.5; };
  // ropes and towers
  const stat = new THREE.Group(), pts = []; for (let i = 0; i <= 240; i++) { const p = at((i / 240) * LEN, {}); pts.push(new THREE.Vector3(p.x, p.y + 4.55, p.z)); } stat.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 480, 0.06, 5, true), toon(0x3a3a48)));
  const yaw = Math.atan2(dx, dz); for (const d of [60, 124, 240, 320, 376]) { const x = A[0] + dx * d, z = A[1] + dz * d, y = alt(Math.min(d, D - d)) + 4.7, g = new THREE.Group(); P(g, F.CY(0.45, 1, y, 18), 0xffffff, 0, y / 2, 0); for (let i = 1; i < 5; i++) P(g, F.CY(0.62 + (5 - i) * 0.09, 0.62 + (5 - i) * 0.09, 0.5, 18), [0xff70c8, 0x7c5cff, 0x4fd8ff, 0xffd34e][i - 1], 0, (y * i) / 5, 0); P(g, F.RB(R * 2 + 1.4, 0.5, 0.7, 0.15), 0x7c5cff, 0, y - 0.1, 0); for (const s of [-1, 1]) for (const q of [-0.7, 0, 0.7]) P(g, F.CY(0.2, 0.2, 0.16, 14), 0xffd34e, s * R, y - 0.28, q, 0, 0, PI / 2); P(g, F.CY(1.3, 1.5, 0.5, 20), 0xd8cff5, 0, 0.25, 0); g.position.set(x, 0, z); g.rotation.y = yaw; stat.add(g); city.colliders.push({ x, z, r: 1.35 }); }
  { const b = createBatch(1e6), o = new THREE.Group(); b.addObject(stat); b.build(o); root.add(o); }
  const cabs = Array.from({ length: N }, (_, i) => { const g = new THREE.Group(), b = createBatch(1e6); b.addObject(PROPS.gondola({ c: [0xff5c8a, 0x7c5cff, 0x2fc4d8, 0xffb020, 0x4fbf7a][i % 5] })); b.build(g); root.add(g); return { g, i, p: {} }; });
  const wheels = S.map((q) => { const g = new THREE.Group(); P(g, new THREE.TorusGeometry(R, 0.14, 10, 40).rotateX(PI / 2), 0xffd34e); for (let i = 0; i < 6; i++) P(g, F.BX(R * 2, 0.1, 0.16), 0xffffff, 0, 0, 0, (i * PI) / 6); P(g, F.CY(0.4, 0.4, 0.5, 18), 0x7c5cff); g.position.set(q.pos[0], 4.85, q.pos[1]); root.add(g); return g; });

  let t = 0, on = null, ticket = null, bar = null, fill = null, old = 0, sway = 0;
  const self = { get riding() { return !!on; }, get waiting() { return ticket; }, cabs, D };
  const show = (text, btn) => { bar?.remove(); fill = h('i', {}); bar = h('div', { class: 'taxi-bar' }, h('span', { class: 'taxi-ic sky' }, icon('cable')), h('div', { class: 'taxi-mid' }, h('b', {}, text), h('div', { class: 'taxi-prog' }, fill)), btn || null); ui().append(bar); };
  self.cancel = () => { bar?.remove(); bar = null; if (on) { player.seat = null; cam.targetDist = old; } on = null; ticket = null; };
  self.open = (place) => {
    if (on || ticket) return; const to = S[1 - place.cable];
    openPanel({ title: L(place.name), icon: 'cable', cls: 'mt-panel', body: h('div', { class: 'dialog' }, h('p', {}, T(`Fly over the whole city to ${to.name.en}. A cabin comes by every few seconds.`, `טסים מעל כל העיר אל ${to.name.he}. קרון מגיע כל כמה שניות.`)), h('button', { class: 'btn primary', 'data-cable': 1, onclick: () => { closePanel(); ticket = { place, to }; nav.cancel(); setRiding(false); show(T('The next cabin is on its way', 'הקרון הבא בדרך'), h('button', { class: 'btn small ghost', onclick: () => self.cancel() }, T('Cancel', 'ביטול'))); } }, icon('ticket'), ` ${T('Ride the cable car', 'לעלות לרכבל')} · ${T('Free', 'חינם')}`)) });
  };
  self.update = (dt) => {
    t += dt; sway += dt; for (const c of cabs) { const s = sAt(t + (c.i * TT) / N), p = at(s, c.p); c.s = s; c.g.position.set(p.x, p.y, p.z); c.g.rotation.set(0, p.yaw, p.y > 4 ? Math.sin(sway * 1.1 + c.i) * 0.02 : 0); } for (const w of wheels) w.rotation.y = -t * 0.3;
    if (ticket && !on) {
      const d = doorOf(ticket.place); if (Math.hypot(player.pos.x - d.x, player.pos.z - d.z) > 16) { self.cancel(); return toast(T('You left the cable car station', 'יצאתם מתחנת הרכבל'), 'bad'); }
      // a cabin that has turned around the wheel and is about to leave
      const s0 = ticket.place.cable === 0 ? 0 : D + H, c = cabs.find((q) => { const k = (((q.s - s0) % LEN) + LEN) % LEN; return k < 4 || k > LEN - 3; }); if (c) { on = { c, ...ticket }; ticket = null; old = cam.targetDist; cam.targetDist = 11; player.sitAt({ x: 0, z: 0, y: 0, rot: 0, seatY: 0.5, lock: true }); show(T(`To: ${on.to.name.en}`, `אל: ${on.to.name.he}`)); toast(T('Look around, you can see the whole city!', 'תסתכלו מסביב, רואים את כל העיר!'), 'info', 4500); }
    }
    if (on) {
      const { c } = on, y = c.g.rotation.y, a = Math.cos(y), b = Math.sin(y), ox = 0.7; player.pos.set(c.p.x + ox * a, c.p.y + 0.66, c.p.z - ox * b); player.rot = y - PI / 2; if (player.seat) { player.seat.x = player.pos.x; player.seat.z = player.pos.z; }
      const from = on.place.cable, k = from === 0 ? c.p.a / D : 1 - c.p.a / D; fill.style.width = `${Math.round(Math.max(0, k) * 100)}%`; if (cam.userT > 2.5 && k > 0.05 && k < 0.95) cam.yaw += dt * 0.09;
      if (k > 0.994) { const to = on.to, d = doorOf(to); cam.targetDist = old; on = null; bar?.remove(); bar = null; player.seat = null; player.teleport(d.x + Math.sin(d.rot) * 2, d.z + Math.cos(d.rot) * 2, d.rot); cam.snap(player.pos); changeNeeds({ fun: 14 }); addXP(12); const w = (st().cable ||= { rides: 0 }); w.rides++; markDirty(); toast(T(`Welcome to ${to.name.en}!`, `ברוכים הבאים אל ${to.name.he}!`), 'good'); bus.emit('reachPlace', { id: to.id }); }
    }
  };
  return self;
}
