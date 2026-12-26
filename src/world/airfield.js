// Shared airport pieces: live flight screens, ticket desks, the boarding gate and the small
// airfield that every world has.
import * as THREE from 'three';
import * as F from './furniture.js';
import { fareOf, fareText } from '../game/tickets.js';
import { toon, basic } from './mats.js';
import { buildPlane, PLANE_Y } from './plane.js';
import { board, STATUS, ticket, openCheckin, openPass, destOf } from '../game/tickets.js';
import { L } from '../core/i18n.js';
import { drawIcon } from '../ui/icons.js';
import { tx } from './kit.js';
const PI = Math.PI, P = F.P;

export function flightScreen(K, x, y, z, ry, from, w = 9) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d'), tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const G = new THREE.Group(); P(G, F.RB(w + 0.4, w / 2 + 0.4, 0.3, 0.12), 0x2b2350, 0, 0, 0);
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 2), new THREE.MeshBasicMaterial({ map: tex })); m.position.z = s * 0.17; if (s < 0) m.rotation.y = PI; m.userData.keep = true; G.add(m); }
  K.put(G, x, z, ry, { y }); let acc = 9;
  const draw = () => {
    const he = L(tx('a', 'ב')) === 'ב', rows = board(from); g.direction = he ? 'rtl' : 'ltr'; g.fillStyle = '#1c1546'; g.fillRect(0, 0, 1024, 512); g.fillStyle = '#5b3df5'; g.fillRect(0, 0, 1024, 92);
    g.fillStyle = '#fff'; g.font = 'bold 52px Rubik, Arial'; g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillText(L(tx('Departures', 'טיסות יוצאות')), 512, 48); drawIcon(g, 'plane', he ? 730 : 294, 46, 54, '#ffd34e', 2.4);
    const X = (v) => (he ? 1024 - v : v), al = he ? 'right' : 'left'; g.font = '26px Rubik, Arial'; g.fillStyle = '#a99cf0'; [[90, tx('Destination', 'יעד')], [470, tx('Time', 'שעה')], [600, tx('Gate', 'שער')], [710, tx('Price', 'מחיר')], [830, tx('Status', 'מצב')]].forEach(([q, t]) => { g.textAlign = al; g.fillText(L(t), X(q), 118); });
    rows.forEach((r, i) => { const yy = 182 + i * 78; g.fillStyle = i % 2 ? '#241b58' : '#2c2269'; g.beginPath(); g.roundRect(18, yy - 35, 988, 70, 16); g.fill(); drawIcon(g, r.d.icon, X(52), yy, 44, r.d.colors[1], 2.4); g.textAlign = al; g.fillStyle = '#fff'; g.font = 'bold 34px Rubik, Arial'; g.fillText(L(r.d.name), X(90), yy, 360); g.fillStyle = '#ffe27a'; g.fillText(r.time, X(470), yy); g.fillStyle = '#fff'; g.fillText(String(r.gate), X(615), yy); g.fillText(fareText(fareOf(r.d)), X(700), yy); g.fillStyle = { boarding: '#6ef0a0', soon: '#ffc14d', ontime: '#8fd6ff' }[r.status]; g.font = 'bold 28px Rubik, Arial'; g.fillText(L(STATUS[r.status]), X(830), yy, 170); });
    tex.needsUpdate = true;
  };
  K.tick((dt) => { if ((acc += dt) > 3) { acc = 0; draw(); } });
}

export function deskNpc(K, x, z, ry, from, onDone) {
  const G = new THREE.Group(); P(G, F.RB(3.2, 1.05, 0.9, 0.08), 0xffffff, 0, 0.52, 0); P(G, F.RB(3.3, 0.08, 1.05, 0.03), 0x7c5cff, 0, 1.08, 0); P(G, F.BX(3.0, 0.5, 0.04), 0xff8fd8, 0, 0.55, 0.46); P(G, F.RB(0.5, 0.36, 0.05, 0.02), 0x2b2b3a, 0.7, 1.35, 0);
  K.put(G, x, z, ry, { c: [3.4, 1.0] }); const s = Math.sin(ry), c = Math.cos(ry);
  const who = K.npc({ x: x - s * 1.0, z: z - c * 1.0, ry, name: tx('Lumora Air', 'לומורה אייר'), look: { ...UNIFORM(K) }, r: 0.1 });
  K.zone(x + s * 1.9, z + c * 1.9, 2.5, tx('Talk to the clerk: Buy a flight ticket', 'לדבר עם הפקידה ולקנות כרטיס'), () => { who.talk = 6; who.c.wave = 1; openCheckin(from, onDone, null, true); });
}
export const UNIFORM = (K) => ({ skin: K.pick([0xf1c7a5, 0xd9a57c, 0x8d5a3c, 0xffdfc4]), hair: K.pick(['bun', 'short', 'bob', 'ponytail']), hairColor: K.pick([0x4a2f1b, 0x2b1d14, 0xb5651d]), eyeColor: 0x3b2a1a, face: 'smile', top: 'top_shirt_white', bottom: 'bot_skirt_pleat', shoes: 'shoes_white', hat: null, glasses: null, bag: null, necklace: null, acc: null });

// check the ticket and fly
export function boardFlight(K, from, gate) {
  const f = ticket(), A = K.api, T = A.T;
  if (!f || f.from !== from) { A.toast(T('Buy a ticket first, at the ticket desk', 'קודם קונים כרטיס בדלפק הכרטיסים'), 'bad'); return openCheckin(from); }
  if (gate && f.gate !== gate) { A.toast(T(`Your flight leaves from gate ${f.gate}`, `הטיסה שלך יוצאת משער ${f.gate}`), 'bad'); return openPass(from); }
  A.toast(T(`Welcome aboard! Seat ${f.seat}`, `ברוכים הבאים למטוס! מושב ${f.seat}`), 'good');
  return A.travel('flight', { params: { ...f }, kind: tx(`Boarding to ${destOf(f.to).name.en}`, `עולים לטיסה אל ${destOf(f.to).name.he}`) });
}

// the little airport of a world: an open terminal roof, a desk, a screen, a belt, benches and a jet with stairs
export function airfield(K, x, z, colors = [0x0fb5ba, 0xffd166], plane = [0, -30]) {
  const id = K.def.id, y = K.h(x, z), G = new THREE.Group();
  P(G, F.RB(26, 0.3, 14, 0.1), 0xf4eefc, 0, 0.1, 0); for (const a of [-1, 1]) for (const i of [-1, 0, 1]) { P(G, F.CY(0.3, 0.36, 5.4, 16), 0xffffff, i * 11.5, 2.8, a * 5.8); P(G, F.SP(0.5), colors[1], i * 11.5, 5.4, a * 5.8); }
  const roof = new THREE.CylinderGeometry(17, 17, 28, 40, 1, true, -0.47, 0.94).rotateZ(PI / 2).rotateY(PI / 2); const s = P(G, roof.rotateX(0), toon(colors[0], { side: THREE.DoubleSide }), 0, -9.6, 0, PI / 2, 0, 0); s.rotation.set(0, 0, 0);
  s.geometry = (() => { const n = 18, pos = [], idx = []; for (let j = 0; j <= 1; j++) for (let i = 0; i <= n; i++) { const u = (i / n) * 2 - 1; pos.push((j * 2 - 1) * 14, 5.6 + (1 - u * u) * 1.9, u * 7.8); if (!j && i < n) { const q = i; idx.push(q, q + 1, q + n + 1, q + 1, q + n + 2, q + n + 1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; })(); s.position.set(0, 0, 0);
  K.put(G, x, z, 0, { y }); K.floor(x - 13, x + 13, z - 7, z + 7, y + 0.25); for (const a of [-1, 1]) for (const i of [-1, 0, 1]) K.circ(x + i * 11.5, z + a * 5.8, 0.4);
  K.sign(tx(`${K.def.name.en} Airport`, `שדה התעופה · ${K.def.name.he}`), x, y + 6.1, z + 7.9, 0, 12, { icon: 'plane' });
  flightScreen(K, x - 7, y + 3.4, z - 5.0, 0, id, 5.4);
  { const g = new THREE.Group(); P(g, F.RB(9, 4.6, 1.2, 0.3), colors[0], 0, 2.3, 0); P(g, F.RB(6.4, 3.6, 0.3, 0.12), 0xffffff, 0, 1.85, 0.6); for (const s of [-1, 1]) P(g, F.BX(2.8, 3.1, 0.1), toon(0x9fdcff, { emissive: 0x3a86c8, emissiveIntensity: 0.35 }), s * 1.45, 1.6, 0.78); P(g, F.RB(9.6, 0.5, 2.2, 0.2), colors[1], 0, 4.75, 0.6); K.put(g, x + 4.5, z - 4.6, 0, { y: y + 0.2, c: [9, 1.4] }); K.sign(tx('Terminal · Duty free', 'טרמינל · דיוטי פרי'), x + 4.5, y + 4.25, z - 3.85, 0, 5.6, { icon: 'plane', both: false }); }
  const terminal = () => K.api.travel('terminal', { gate: 'city', params: { at: id }, kind: tx('Entering the terminal…', 'נכנסים לטרמינל…') });
  K.zone(x + 4.5, z - 2.6, 2.6, tx('Enter the airport terminal', 'להיכנס לטרמינל'), terminal);
  for (const q of [-3.5, 0.5]) { K.put(F.waitingRow(4, colors[1]), x + q, z + 3, PI, { c: [2.5, 0.6] }); for (let i = 0; i < 4; i++) K.seat(x + q - 0.9 + i * 0.6, z + 3, PI, { seatY: 0.49 }); }
  // the jet with boarding stairs
  const px = x + plane[0], pz = z + plane[1], py = K.h(px, pz); K.put(buildPlane({ a: colors[0], b: colors[1] }), px, pz, PI / 2, { y: py + PLANE_Y }); K.box(px - 21, px + 20, pz - 3, pz + 3, py + 8); K.box(px - 9, px + 6, pz - 18, pz + 18, 0, py + 2.2, py + 7);
  const S = new THREE.Group(); for (let i = 0; i < 14; i++) P(S, F.BX(2.2, 0.1, 0.42), 0xdfe6f5, 0, 0.3 + i * 0.29, 5.6 - i * 0.4); for (const a of [-1, 1]) P(S, F.BX(0.08, 0.08, 7), colors[1], a * 1.1, 3.2, 3, 0, 0.62); K.put(S, px + 14.6, pz + 3.2, 0, { y: py }); K.box(px + 13.4, px + 15.8, pz + 3, pz + 9);
  K.badge(tx('Departures', 'טיסות'), 'plane', '#2b7fff', px + 14.6, py + 10, pz + 6);
  K.zone(px + 14.6, pz + 10, 2.8, tx('To the terminal: tickets and gates', 'לטרמינל: כרטיסים ושערים'), terminal);
  K.gates = { ...(K.gates || {}), air: [px + 14.6, pz + 13, 0, undefined, PI] }; K.spawn ||= K.gates.air; K.spots = [...(K.spots || []), { name: tx('Airport', 'שדה התעופה'), icon: 'plane', x, z: z + 5, rot: PI }];
  void basic;
}
