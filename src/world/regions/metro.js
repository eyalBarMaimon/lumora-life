// The Lumora metro: nine real stations along one line. Trains run in both directions all the time, stop at every
// station, open their doors, and carry whoever is inside. The last stretch goes through a glass tunnel under the sea.
import * as THREE from 'three';
import * as F from '../furniture.js';
import { toon, basic } from '../mats.js';
import { buildCharacter, randomLook } from '../character.js';
import { PROPS } from '../props.js';
import { tx, RX, shade } from '../kit.js';
import { shopStall } from '../rides.js';
import { drawIcon } from '../../ui/icons.js';
import { L } from '../../core/i18n.js';
import { STATIONS, stationOf, openLineMap } from '../../game/metro.js';
import { makeTrain, seatSpots, MT } from '../metrotrain.js';
const PI = Math.PI, P = F.P, T = (en, he) => L({ en, he }), hx = (c) => parseInt(c.slice(1), 16);
const TX = 6.9, PX = 4.7, HL = 20, GATE = 12, CEIL = 5.4, WALL = 9.6, VMAX = 21, ACC = 4.2, DWELL = 9;
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), rtl = (s) => (/[\u0590-\u05FF]/.test(s) ? 'rtl' : 'ltr');
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return { c, t, g: c.getContext('2d') }; };

export function build(K) {
  const A = K.api, home = stationOf(K.params.at), N = STATIONS.length, last = STATIONS[N - 1], sea0 = STATIONS[N - 2].z + 30, sea1 = last.z - 30;
  K.ground({ h: () => 0, res: 20, hide: true, color: (x, z) => { const s = STATIONS.reduce((a, b) => (Math.abs(b.z - z) < Math.abs(a.z - z) ? b : a)), i = Math.abs(s.z - z) < HL; return i && Math.abs(x) < PX ? 0xe9e4f8 : i && Math.abs(x) < WALL ? hx(s.color) : Math.abs(x) < WALL ? 0x6d63a8 : z > sea0 && z < sea1 ? 0x1b8fd0 : 0x2a2450; } });
  const nearOnly = [];   // [group, z, distance]: things that are drawn only when you are close
  const group = (z, d = 105) => { const g = new THREE.Group(); K.add(g); nearOnly.push([g, z, d]); return g; };

  // ---------- stations ----------
  const screens = [], gates = [], muralTex = [];
  const drawMural = (s, m) => { const { g, c, t } = m, W = c.width, H = c.height, gr = g.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, s.color); gr.addColorStop(0.5, s.c2); gr.addColorStop(1, s.color); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(255,255,255,${0.08 + (i % 4) * 0.05})`; g.beginPath(); g.arc((i * 197) % W, (i * 71) % H, 14 + (i * 13) % 46, 0, PI * 2); g.fill(); }
    for (let i = 0; i < 9; i++) { const x = W * (i + 0.5) / 9; if (i === 1 || i === 4 || i === 7) continue; drawIcon(g, s.icon, x, H / 2 + (i % 2 ? -14 : 14), 84, '#ffffff', 2); }
    for (const k of [1, 4, 7]) { const x = W * (k + 0.5) / 9; g.fillStyle = 'rgba(43,35,80,.9)'; g.beginPath(); g.roundRect(x - 180, H / 2 - 40, 360, 80, 22); g.fill(); g.fillStyle = '#fff'; g.font = 'bold 42px Rubik, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = rtl(L(s.name)); g.fillText(L(s.name), x, H / 2 + 3, 336); }
    t.needsUpdate = true; };
  const station = (s) => {
    const g = new THREE.Group(), z = s.z, a = hx(s.color), b = hx(s.c2), pale = 0xf3efff; g.position.z = 0;
    // platform, edges, track beds
    P(g, box(PX * 2 + 0.7, 1.2, HL * 2), 0xe9e4f8, 0, -0.6, 0); for (let i = 0; i < 20; i++) for (const q of [-1, 1]) for (const r of [0, 1]) P(g, box(0.94, 0.02, 0.94), (i + r) % 2 ? shade(a, 1.25) : shade(b, 1.05), q * (2.12 + r * 0.96), 0.011, -HL + 1 + i * 2 + (r ? 0 : 0.96)).castShadow = false; for (const q of [-1, 1]) { P(g, box(0.5, 0.03, HL * 2), 0xffd34e, q * (PX + 0.05), 0.012, 0); }
    // outer walls with a mural, ceiling with light rings
    const m = canvas(2048, 200); drawMural(s, m); muralTex.push([s, m]); const mm = new THREE.MeshBasicMaterial({ map: m.t });
    for (const q of [-1, 1]) { P(g, box(0.3, 7.6, HL * 2), pale, q * WALL, 2, 0); const pl = new THREE.Mesh(new THREE.PlaneGeometry(HL * 2, 3.9), mm); pl.position.set(q * (WALL - 0.17), 1.9, 0); pl.rotation.y = -q * PI / 2; g.add(pl); P(g, box(0.12, 0.18, HL * 2), basic(0xfff6e0), q * (WALL - 0.2), 4.15, 0); }
    P(g, box(WALL * 2 + 0.4, 0.3, HL * 2), pale, 0, CEIL + 0.15, 0); for (let i = 0; i < 6; i++) { P(g, new THREE.TorusGeometry(1.5, 0.09, 8, 36), basic(i % 2 ? 0xfff6e0 : b), 0, CEIL - 0.12, -16 + i * 5.6, 0, PI / 2); P(g, box(WALL * 2, 0.22, 0.3), a, 0, CEIL - 0.05, -18.8 + i * 5.6); }
    // end walls with the two tunnel mouths; the stair well on the +z side
    for (const e of [-1, 1]) { for (const q of [-1, 1]) { P(g, box(0.35, 7.6, 0.4), pale, q * (WALL - 0.4), 2, e * HL); P(g, box(4.7, 1.7, 0.4), a, q * TX, 4.6, e * HL); P(g, box(0.12, 0.12, 0.42), basic(b), q * TX, 3.68, e * HL); } if (e < 0) { P(g, box(9.3, 5.4, 0.4), b, 0, 2.7, -HL); P(g, box(8.2, 4.2, 0.1), pale, 0, 2.5, -HL + 0.24); } else for (const q of [-1, 1]) P(g, box(1.65, 5.4, 0.4), b, q * 3.85, 2.7, HL); if (e > 0) P(g, box(6.2, 0.9, 0.4), a, 0, 4.95, HL); }
    // escalators up to the street
    for (const q of [-1, 1]) P(g, box(0.3, 9, 13), pale, q * 3.05, 4.4, HL + 6.4); P(g, box(6.4, 0.3, 13), pale, 0, 9.2, HL + 6.4); P(g, box(6.4, 4, 0.3), basic(0xdff3ff), 0, 7.4, HL + 12.8); for (const q of [-1.9, 0, 1.9]) { P(g, box(0.18, 0.7, 14.6), 0x7c5cff, q - 0.0, 3.4, HL + 6, 0, -0.56); P(g, box(0.22, 0.1, 14.6), 0x2b2350, q, 3.84, HL + 6, 0, -0.56); } P(g, box(5.9, 0.3, 14.6), 0x8d83b5, 0, 2.55, HL + 6.1, 0, -0.56);
    // glass wall along both platform edges, with openings where the train doors stop
    const gl = toon(0xcfeeff, { transparent: true, opacity: 0.2, depthWrite: false }), e = [-HL, ...MT.doors.flatMap((d) => [d - 1, d + 1]), HL];
    for (const q of [-1, 1]) { for (let i = 0; i < e.length; i += 2) { const w = e[i + 1] - e[i], c = (e[i] + e[i + 1]) / 2; P(g, box(0.08, 2.3, w), gl, q * PX, 1.2, c); P(g, box(0.14, 0.16, w), a, q * PX, 0.1, c); P(g, box(0.14, 0.14, w), a, q * PX, 2.4, c); K.box(q * PX - 0.08, q * PX + 0.08, z + e[i], z + e[i + 1]); } P(g, box(0.3, 0.34, HL * 2), pale, q * PX, 2.62, 0); for (const d of MT.doors) { P(g, box(0.32, 0.12, 2), basic(0x6dffb0), q * PX, 2.62, d); for (const k of [-0.5, 0.5]) P(g, box(0.9, 0.02, 0.5), 0xffffff, q * (PX - 0.8), 0.022, d + k * 2.4, 0.5 * q * Math.sign(k)); } }
    // pillars, benches, plants
    for (const pz of [-13, -5.5, 2, 8.6]) { P(g, F.CY(0.34, 0.34, CEIL, 18), 0xffffff, 0, CEIL / 2, pz); P(g, F.CY(0.4, 0.4, 0.5, 18), a, 0, 0.25, pz); P(g, F.CY(0.4, 0.4, 0.2, 18), b, 0, 2.6, pz); K.circ(0, z + pz, 0.42); }
    // turnstiles
    for (let i = 0; i < 5; i++) { P(g, F.RB(0.4, 1.05, 1.5, 0.1), 0xffffff, -4 + i * 2, 0.52, GATE); P(g, F.RB(0.42, 0.1, 1.5, 0.05), a, -4 + i * 2, 1.08, GATE); P(g, box(0.2, 0.02, 0.3), basic(0x6dffb0), -4 + i * 2, 1.14, GATE + 0.4); K.box(-4.2 + i * 2, -3.8 + i * 2, z + GATE - 0.75, z + GATE + 0.75); } P(g, box(PX * 2, 0.5, 0.2), pale, 0, 3.2, GATE); for (const q of [-1, 1]) P(g, box(0.2, 3.4, 0.2), pale, q * (PX - 0.15), 1.7, GATE);
    // ticket machines and the help desk in the hall
    for (const k of [0, 1]) { P(g, F.RB(0.7, 1.9, 1, 0.08), k ? a : 0x7c5cff, -4.15, 0.95, 14.6 + k * 1.4); P(g, box(0.05, 0.6, 0.7), basic(0x9fe8ff), -3.78, 1.35, 14.6 + k * 1.4); P(g, box(0.06, 0.1, 0.5), 0x2b2350, -3.78, 0.75, 14.6 + k * 1.4); } K.box(-4.6, -3.8, z + 14, z + 16.6);
    // the theme of this station at the far end
    const pr = (n, x, zz, sc = 1, o, ry = 0) => { const q = PROPS[n](o || {}); q.position.set(x, 0, zz); q.scale.setScalar(sc); q.rotation.y = ry; g.add(q); K.circ(x, z + zz, 0.5 * sc); };
    ({ beach: () => { pr('umbrella', -2.6, -18, 1, { color: 0xff5c7a }); pr('sandcastle', 2.6, -18.2, 0.5); }, plaza: () => { pr('fountain', 0, -17.4, 0.45); }, family: () => { pr('gift', -2.6, -18.3, 1.1, { c: 0x4fc3f7 }); pr('gift', -1.4, -18.6, 0.8, { c: 0xffd34e }); pr('snowman', 2.6, -18.3, 0.8); }, urban: () => { pr('statue', 0, -17.8, 0.7, { c: 0x8be0ff }); }, nature: () => { pr('bigflower', -2.8, -18.2, 0.8, { c: 0xff5d8f }); pr('mushroom', 2.7, -18.2, 0.9, {}); pr('bush', 0, -18.6, 1.1, {}); }, luxury: () => { pr('crystal', -2.6, -18.2, 1, { c: 0xffd34e }); pr('statue', 0, -17.9, 0.7, {}); pr('crystal', 2.6, -18.2, 1, { c: 0x7fe3ff }); }, fun: () => { pr('star', -2.6, -18.3, 1.4, {}); pr('flagpole', 2.8, -18.4, 0.55, { c: 0xff4fd8 }); }, air: () => { pr('flagpole', -2.8, -18.4, 0.55, { c: 0x2b7fff }); pr('statue', 0, -17.9, 0.7, { c: 0xffffff }); pr('flagpole', 2.8, -18.4, 0.55, { c: 0xff8fd8 }); }, metropolis: () => { pr('crystal', -2.6, -18.2, 1.2, { c: 0xff4fd8 }); pr('crystal', 2.6, -18.2, 1.2, { c: 0x8f5bff }); } })[s.id]?.();
    K.put(g, 0, z, 0, { y: 0 }); K.sign(s.name, 0, 3.3, z - HL + 0.35, 0, 6.4, { both: false }); K.sign(s.name, 0, 3.75, z + GATE + 0.05, 0, 4.4); K.sign(tx('Up to the street', 'יציאה לרחוב'), 0, 4.95, z + HL - 0.25, PI, 3.4, { both: false });
    // hall and stair walls
    K.box(-PX, PX, z - HL - 0.3, z - HL + 0.3); for (const q of [-1, 1]) { K.box(Math.min(q * 2.9, q * PX), Math.max(q * 2.9, q * PX), z + HL - 0.2, z + HL + 0.2); } K.box(-3, 3, z + HL + 0.6, z + HL + 1.6);
    for (const [x, zz] of [[0, -9.2], [0, -1.7], [0, 5.3]]) for (const q of [-1, 1]) K.bench(x + q * 0.62, z + zz, q * PI / 2, q > 0 ? a : b);
    // glass flaps of the turnstiles
    const fl = [], fm = toon(0xff8fb0, { transparent: true, opacity: 0.55 }); const fg = group(z); for (let i = 0; i < 4; i++) for (const q of [-1, 1]) { const f = P(fg, box(0.78, 0.8, 0.06), fm, -3 + i * 2 + q * 0.4, 0.65, z + GATE); fl.push([f, f.position.x, q]); }
    gates.push({ s, fl, fm, k: 0 });
    // moving steps
    const st = []; for (const lane of [-0.95, 0.95]) for (let i = 0; i < 24; i++) st.push([P(fg, box(1.6, 0.3, 0.62), i % 2 ? 0x55506e : 0x676183, 0, 0, 0), lane, i]); K.tick((dt, t, p) => { if (!fg.visible || Math.abs(p.z - z) > 40) return; for (const [m2, lane, i] of st) { const k = ((i / 24 + (lane < 0 ? t : -t) * 0.055) % 1 + 1) % 1; m2.position.set(lane, k * 7.6 - 0.1, z + HL + k * 12.2); } });
    // screens: next trains in both directions
    const sg = group(z, 45); for (const q of [-1, 1]) { const v = canvas(512, 192), mt = new THREE.MeshBasicMaterial({ map: v.t }), f = new THREE.Group(); P(f, F.RB(2.9, 1.2, 0.14, 0.05), 0x2b2350, 0, 0, 0); for (const k of [-1, 1]) { const m2 = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 1.01), mt); m2.position.z = k * 0.08; if (k < 0) m2.rotation.y = PI; f.add(m2); P(f, F.CY(0.03, 0.03, 1.6, 6), 0xffffff, k, 1.3, 0); } f.position.set(q * 2.7, 3.35, z + 0.2); sg.add(f); screens.push({ s, dir: q, ...v, txt: '' }); }
    // people who help
    K.npc({ x: 3.4, z: z + 15.4, ry: -PI / 2 - 0.4, name: tx('Station helper', 'עוזר התחנה'), look: { ...randomLook(), top: 'suit' }, lines: [tx(`This is ${s.name.en}. Up the escalator: ${s.near.en}.`, `זו תחנת ${s.name.he}. למעלה בדרגנוע: ${s.near.he}.`), tx('Wait behind the yellow line. The glass doors open together with the train.', 'מחכים מאחורי הקו הצהוב. דלתות הזכוכית נפתחות יחד עם הרכבת.'), tx('Trains on the right go to the Metropolis, trains on the left go to the beach.', 'הרכבות בצד ימין נוסעות למטרופולין, והרכבות בצד שמאל נוסעות לחוף.')] });
    // zones
    K.zone(-3.2, z + 15.3, 1.7, tx('The metro is free!', 'הרכבת התחתית בחינם!'), () => A.toast(T('Riding is free: just walk through the gate, it opens by itself', 'הנסיעה בחינם: פשוט הולכים אל השער והוא נפתח לבד'), 'good', 4500));
    K.zone(0, z + HL - 1.4, 2, tx(`Up to the street: ${s.name.en}`, `עולים לרחוב: ${s.name.he}`), () => goUp(s)); K.zone(0, z - 14.6, 1.9, tx('Look at the line map', 'להסתכל במפת הקו'), () => openLineMap(s.id, live)); K.zone(3.2, z + 17.6, 1.5, tx('Look at the line map', 'להסתכל במפת הקו'), () => openLineMap(s.id, live));
  };
  for (const s of STATIONS) station(s);
  // a snack stall and a street musician on the platforms where people wait the longest
  shopStall(K, -3.0, STATIONS[1].z - 16.4, PI / 2, { name: tx('Platform Snacks', 'חטיפי הרציף'), icon: '☕', c: 0xff70c8, goods: [0xffd34e, 0xff9f45, 0x8be08b], place: { menu: 'cafe' } });
  for (const i of [1, 3, 6]) { const s = STATIONS[i]; const n = K.npc({ x: 3.4, z: s.z - 16.4, ry: -0.7, anim: null, name: tx('Metro musician', 'נגן התחתית'), label: tx('Listen to the music (tip 2 ₪)', 'להקשיב למוזיקה (טיפ 2 ₪)'), act: (q) => { if (!A.buy(2, tx('A tip for the musician', 'טיפ לנגן'))) return; q.c.wave = 1; notesT = 6; A.changeNeeds({ fun: 9 }); A.toast(T('A happy song fills the station!', 'שיר שמח ממלא את התחנה!'), 'good'); } }); void n; const am = new THREE.Group(); P(am, F.RB(0.5, 0.6, 0.35, 0.06), 0x2b2350, 0, 0.3, 0); P(am, F.CY(0.17, 0.17, 0.03, 18), 0x9a93c8, 0, 0.32, 0.18, 0, PI / 2); K.put(am, 4.05, s.z - 17.3, -0.7); }
  let notesT = 0; const notes = Array.from({ length: 8 }, (_, i) => { const m = K.add(P(new THREE.Group(), F.SP(0.09, 8), basic([0xff70c8, 0xffd34e, 0x6fe3ff][i % 3]))); m.visible = false; return m; });
  K.tick((dt, t, p) => { notesT = Math.max(0, notesT - dt); notes.forEach((m, i) => { m.visible = notesT > 0; if (m.visible) { const k = (t * 0.5 + i / 8) % 1, s = nearest(p.z); m.position.set(3.4 + Math.sin(k * 8 + i) * 0.6, 1.2 + k * 2.4, s.z - 16.4 + Math.cos(k * 6 + i * 2) * 0.5); } }); });
  for (const s of STATIONS) K.crowd(4, { x: 0, z: s.z - 2, r: 13, ok: (x, z) => Math.abs(x) < 3.9 && Math.abs(x) > 1.6 && z > s.z - 15 && z < s.z + 10, speed: 0.4 });

  // ---------- tunnels ----------
  const tunnel = (z1, z2) => { const w = z2 - z1, m = (z1 + z2) / 2, g = new THREE.Group(); for (const q of [-1, 1]) { P(g, box(4.7, 0.2, w), 0x3a3560, q * TX, -1.15, 0); for (const k of [-1, 1]) P(g, box(0.25, 5.4, w), 0x4a4478, q * TX + k * 2.35, 1.4, 0); P(g, box(4.7, 0.25, w), 0x3a3560, q * TX, 3.85, 0); for (let z = -w / 2 + 3; z < w / 2; z += 6) { P(g, box(0.06, 0.12, 2.2), basic(0xffe9a8), q * (TX + 2.2), 2.7, z); P(g, box(4.5, 0.18, 0.5), 0x5c5590, q * TX, 3.65, z + 3); } for (const [y, c] of [[1.1, 0xff70c8], [1.45, 0x7c5cff], [1.8, 0x4fd8ff]]) P(g, box(0.05, 0.12, w), basic(c), q * (TX + 2.21), y, 0); } K.put(g, 0, m, 0, { y: 0 }); };
  const rails = (z1, z2) => { const w = z2 - z1, m = (z1 + z2) / 2, g = new THREE.Group(); for (const q of [-1, 1]) { P(g, box(4.8, 0.1, w), 0x4d4775, q * TX, -1.24, 0); for (const k of [-0.75, 0.75]) P(g, box(0.1, 0.14, w), 0xb9c2d6, q * TX + k, -1.1, 0); for (let z = -w / 2 + 0.6; z < w / 2; z += 1.6) P(g, box(2.2, 0.08, 0.3), 0x8a6a55, q * TX, -1.17, z); } K.put(g, 0, m, 0, { y: 0 }); };
  tunnel(STATIONS[0].z - 82, STATIONS[0].z - HL); rails(STATIONS[0].z - 82, STATIONS[0].z - HL); tunnel(last.z + HL, last.z + 82); rails(last.z + HL, last.z + 82);
  STATIONS.forEach((s, i) => { rails(s.z - HL, s.z + HL); if (i === N - 1) return; const n = STATIONS[i + 1]; for (let z = s.z + HL; z < n.z - HL; z += 50) rails(z, Math.min(z + 50, n.z - HL)); if (i < N - 2) tunnel(s.z + HL, n.z - HL); else { tunnel(s.z + HL, sea0); tunnel(sea1, n.z - HL); } });
  // ---------- under the sea ----------
  {
    const len = sea1 - sea0, m = (sea0 + sea1) / 2, sea = group(m, 190), st = new THREE.Group(); sea.add(new THREE.Mesh(new THREE.BoxGeometry(74, 34, len + 0.5), new THREE.MeshBasicMaterial({ color: 0x1b8fd0, side: THREE.BackSide, fog: false })).translateZ(m).translateY(9));
    const gl = toon(0xbff0ff, { transparent: true, opacity: 0.13, depthWrite: false, side: THREE.DoubleSide }); for (const q of [-1, 1]) { const tube = P(sea, new THREE.CylinderGeometry(3, 3, len, 28, 1, true).rotateX(PI / 2), gl, q * TX, 0.9, m); tube.castShadow = false; }
    for (let z = 0; z <= len; z += 8) for (const q of [-1, 1]) P(st, new THREE.TorusGeometry(3.02, 0.11, 8, 30), 0xe8f6ff, q * TX, 0.9, z - len / 2); P(st, box(72, 0.6, len), 0xf0dcae, 0, -4.2, 0); for (const q of [-1, 1]) for (let z = 0; z <= len; z += 16) P(st, box(1, 3.2, 1), 0xdfe7f5, q * TX, -2.9, z - len / 2);
    for (let i = 0; i < 60; i++) { const q = i % 2 ? 1 : -1, x = q * (12 + K.rnd() * 19), z = -len / 2 + 4 + K.rnd() * (len - 8), n = i % 5; const o = n < 2 ? PROPS.coral({ c: K.pick([0xff7f9e, 0xffb347, 0xc78bff, 0xff5c7a]) }) : n === 2 ? PROPS.rock({ c: 0x8f8ab8 }) : n === 3 ? PROPS.reed() : PROPS.coral({ c: 0x6fe3c8 }); o.scale.setScalar(1.4 + K.rnd() * 2.2); o.position.set(x, -3.95, z); st.add(o); }
    for (let i = 0; i < 10; i++) { const o = PROPS.coral({ c: [0xff7f9e, 0xffd34e][i % 2] }); o.scale.setScalar(1.6); o.position.set((i % 2 ? 1 : -1) * 1.4, -3.95, -len / 2 + 6 + i * (len - 12) / 9); st.add(o); }
    const wreck = PROPS.boat({ c: 0x9a6a45, sail: 0xd8cfb8 }); wreck.scale.setScalar(2.4); wreck.position.set(22, -3.4, 14); wreck.rotation.set(0.1, 0.8, 0.35); st.add(wreck); const ch = PROPS.chest(); ch.scale.setScalar(1.8); ch.position.set(14.5, -3.9, 8); st.add(ch); K.put(st, 0, m, 0, { y: 0 });
    const fish = []; for (let i = 0; i < 40; i++) { const f = new THREE.Group(), c = K.pick([0xff9f45, 0xffd34e, 0xff70c8, 0x8be0ff, 0xffffff, 0xb78bff]), b = P(f, F.SP(0.3, 12), c, 0, 0, 0); b.scale.set(0.45, 0.8, 1.3); P(f, F.CY(0.02, 0.28, 0.35, 4), c, 0, 0, -0.5, 0, PI / 2).scale.x = 0.3; for (const s of [-1, 1]) P(f, F.SP(0.05, 6), 0x1b1b2b, s * 0.12, 0.06, 0.25); f.traverse((o) => { o.castShadow = false; }); f.scale.setScalar(0.8 + K.rnd() * 1.4); sea.add(f); fish.push({ f, x: (i % 2 ? 1 : -1) * (11.5 + K.rnd() * 14), y: -2 + K.rnd() * 9, z: K.rnd() * len, v: (K.rnd() < 0.5 ? -1 : 1) * (1.2 + K.rnd() * 2.4), p: K.rnd() * 7 }); }
    const whale = new THREE.Group(); { const b = P(whale, F.SP(1, 26), 0x3f78c9, 0, 0, 0); b.scale.set(2.3, 2, 5.4); const w = P(whale, F.SP(1, 22), 0xdff0ff, 0, -0.6, 0.6); w.scale.set(2, 1.6, 4.4); for (const s of [-1, 1]) { P(whale, F.SP(0.16, 10), 0x1b1b2b, s * 1.75, 0.1, 3.4); const fin = P(whale, F.SP(1, 14), 0x356bb8, s * 2.6, -0.7, 1, 0, 0, s * -0.4); fin.scale.set(1.5, 0.2, 0.7); const t = P(whale, F.SP(1, 14), 0x356bb8, s * 1, 0.4, -6, s * 0.6); t.scale.set(1.5, 0.2, 0.8); } P(whale, F.CY(0.5, 1.3, 2.6, 14), 0x3f78c9, 0, 0.2, -5, 0, PI / 2); sea.add(whale); }
    K.tick((dt, t) => { if (!sea.visible) return; for (const o of fish) { const z = (((o.z + o.v * t) % len) + len) % len; o.f.position.set(o.x + Math.sin(t * 0.7 + o.p) * 0.8, o.y + Math.sin(t * 1.1 + o.p) * 0.4, sea0 + z); o.f.rotation.y = (o.v < 0 ? PI : 0) + Math.sin(t * 5 + o.p) * 0.18; } const a = t * 0.12; whale.position.set(Math.sin(a) * 26 > 0 ? 24 : -24, 5 + Math.sin(t * 0.4), m + Math.cos(a) * len * 0.42); whale.rotation.y = Math.sin(a) * Math.sign(whale.position.x) > 0 ? PI : 0; whale.rotation.z = Math.sin(t * 0.5) * 0.05; });
  }

  // ---------- trains ----------
  const NT = 7, trains = [], sides = []; for (let i = 0; i < N; i++) sides.push([i, 1]); for (let i = N - 1; i >= 0; i--) sides.push([i, -1]);
  // the first train is just arriving where you come in
  const k0 = sides.findIndex(([i, d]) => i === home.i && d === (home.i === N - 1 ? -1 : 1));
  for (let n = 0; n < NT; n++) { const [i, dir] = sides[(k0 - 1 + Math.round((n * sides.length) / NT) + sides.length) % sides.length], tr = { ...makeTrain(), n, i, dir, z: STATIONS[i].z, v: 0, state: 'dwell', t: n === 0 ? 5 : DWELL - n * 0.7, k: 1, txt: '' }; K.add(tr.g); trains.push(tr); }
  function live() { return trains.map((t) => ({ z: t.z, dir: t.dir })); }
  const nextStop = (t) => (t.i + t.dir >= 0 && t.i + t.dir < N ? STATIONS[t.i + t.dir] : STATIONS[t.i]);   // at the end of the line it turns around
  const nearest = (z) => STATIONS.reduce((a, b) => (Math.abs(b.z - z) < Math.abs(a.z - z) ? b : a));
  const endOf = (t) => t.i + t.dir < 0 || t.i + t.dir >= N;
  const busy = (t) => { const turn = endOf(t), i = turn ? t.i : t.i + t.dir, d = turn ? -t.dir : t.dir; return trains.some((o) => o !== t && ((o.i === i && o.dir === d && o.state !== 'run') || (o.state !== 'dwell' && o.to?.i === i && o.to?.dir === d))); };
  const place = (t) => { t.g.position.set(t.dir * TX, 0, t.z); t.g.rotation.y = t.dir > 0 ? 0 : PI; t.g.visible = Math.abs(t.z - K.focus) < 130; };
  // what the screens inside the train say
  const drawTrain = (t) => { const s = t.state === 'dwell' ? STATIONS[t.i] : STATIONS[t.to.i], key = `${t.state === 'dwell'}${s.id}${t.dir}${L(tx('a', 'b'))}`; if (key === t.txt) return; t.txt = key; const g = t.canvas.getContext('2d'); g.fillStyle = '#2b2350'; g.fillRect(0, 0, 768, 128); g.fillStyle = s.color; g.beginPath(); g.roundRect(10, 10, 74, 60, 14); g.fill(); drawIcon(g, s.icon, 47, 40, 42, '#fff', 2.2);
    const txt = (t.state === 'dwell' ? T('Now at: ', 'עכשיו ב: ') : T('Next: ', 'התחנה הבאה: ')) + L(s.name); g.fillStyle = '#fff'; g.font = 'bold 42px Rubik, Arial'; g.textBaseline = 'middle'; g.textAlign = 'center'; g.direction = rtl(txt); g.fillText(txt, 428, 42, 650); g.fillStyle = '#8d83b5'; g.fillRect(40, 100, 688, 5); STATIONS.forEach((q, i) => { const x = 40 + (688 * i) / (N - 1); g.fillStyle = q === s ? '#ffd34e' : q.color; g.beginPath(); g.arc(x, 102, q === s ? 15 : 9, 0, PI * 2); g.fill(); }); t.tex.needsUpdate = true; };

  // the walls of the train you are in move with it
  const cab = { on: null }, hideAt = 99999, X = MT.W / 2, mob = [];
  const wall = (x1, x2, z1, z2, door) => { const c = K.box(0, 0, 0, 0); mob.push({ c, x1, x2, z1, z2, door }); };
  { const e = [-15, ...MT.doors.flatMap((z) => [z - 1, z + 1]), 15]; for (let i = 0; i < e.length; i += 2) wall(-X - 1.4, -X + 0.02, e[i], e[i + 1]); for (const z of MT.doors) wall(-X - 1.4, -X + 0.02, z - 1, z + 1, true); wall(X - 0.55, X + 4, -19, 19); for (const s of [-1, 1]) wall(-X, X, s > 0 ? MT.cab - 0.1 : -15, s > 0 ? 15 : -MT.cab + 0.1); for (const c of [-7, 0, 7]) wall(-X, -X + 0.55, c - 1.3, c + 1.3); }
  const setMob = (t) => { for (const m of mob) { if (!t || (m.door && t.k > 0.6)) { m.c.minX = m.c.maxX = hideAt; m.c.minZ = m.c.maxZ = hideAt; continue; } const d = t.dir, x1 = m.x1 * d, x2 = m.x2 * d, z1 = m.z1 * d, z2 = m.z2 * d; m.c.minX = RX + d * TX + Math.min(x1, x2); m.c.maxX = RX + d * TX + Math.max(x1, x2); m.c.minZ = t.z + Math.min(z1, z2); m.c.maxZ = t.z + Math.max(z1, z2); } };
  setMob(null);
  // the glass doors of the platform you stand on
  const psd = []; { const gm = toon(0xcfeeff, { transparent: true, opacity: 0.35 }); for (const q of [-1, 1]) for (const d of MT.doors) { const pair = [-1, 1].map((s) => { const m = new THREE.Group(); P(m, box(0.06, 2.25, 0.96), gm, 0, 1.15, 0); P(m, box(0.09, 0.12, 0.96), 0xffffff, 0, 0.1, 0); P(m, box(0.09, 0.08, 0.96), 0xffffff, 0, 2.28, 0); P(m, box(0.09, 2.2, 0.07), 0xffffff, 0, 1.15, -s * 0.45); K.add(m); return { m, s }; }); psd.push({ q, d, pair, c: K.box(0, 0, 0, 0) }); } }
  // seats inside the train
  const spots = seatSpots(), taken = new Set(), seatZ = [];
  for (let i = 0; i < 6; i++) seatZ.push(K.zone(0, 0, 0.95, tx('Sit down', 'לשבת'), () => 0, { seat: true, active: false }));
  // passengers sit in the two trains closest to you
  const pass = [0, 1].map((k) => ({ t: null, list: [2, 6, 11, 15, 21, 25, 29, 32].filter((_, i) => i % 2 === k || i < 3).map((s) => { const c = buildCharacter(randomLook()); c.root.traverse((o) => { o.castShadow = false; }); const [x, z] = spots[s]; c.root.position.set(x, 0, z); c.root.rotation.y = x > 0 ? -PI / 2 : PI / 2; taken.add(s); return c; }) }));
  // people who get off and walk to the escalator, and people who get on
  const actors = Array.from({ length: 6 }, () => { const c = buildCharacter(randomLook()); c.root.visible = false; K.add(c.root); return { c, path: null }; });
  const flow = (t, s) => { const q = t.dir, free = actors.filter((a) => !a.path); for (let i = 0; i < 2; i++) { const o = free.pop(); if (!o) break; const d = s.z + MT.doors[(i * 2 + t.n) % 4] * q, lane = q * (2.1 + i * 0.7), gx = q * (i ? 3 : 1); o.path = [[q * 6, d], [q * 3.6, d], [lane, d + 1.4], [lane, s.z + GATE - 2.2], [gx, s.z + GATE - 0.8], [gx, s.z + GATE + 1.6], [-0.95, s.z + HL - 0.4], [-0.95, s.z + HL + 11, 7]]; o.k = 0; o.wait = 0.5 + i; o.c.root.position.set(q * 6, 0, d); }
    for (let i = 0; i < 2; i++) { const o = free.pop(); if (!o) break; const d = s.z + MT.doors[(i * 2 + 1 + t.n) % 4] * q; o.path = [[q * (2.2 + i * 0.5), d - 3], [q * 3.6, d], [q * 6.4, d]]; o.k = 0; o.wait = 1.4 + i * 0.6; o.c.root.position.set(o.path[0][0], 0, o.path[0][1]); o.on = t; } };
  const walk = (dt) => { for (const a of actors) { if (!a.path) continue; const r = a.c.root; r.visible = Math.abs(r.position.z - K.focus) < 45; if (a.wait > 0) { a.wait -= dt; a.c.animate(dt, 0); continue; } const n = a.path[a.k + 1]; if (!n || (a.on && a.on.state !== 'dwell')) { a.path = null; a.on = null; r.visible = false; continue; } const y = n[2] || 0, dx = n[0] - r.position.x, dz = n[1] - r.position.z, d = Math.hypot(dx, dz), v = 1.7 * dt; if (d <= v) { a.k++; continue; } r.position.x += (dx / d) * v; r.position.z += (dz / d) * v; if (y) r.position.y = Math.max(0, ((r.position.z - (n[1] - 11.4)) / 11.4) * 6.8); else r.position.y = 0; r.rotation.y = Math.atan2(dx, dz); a.c.animate(dt, y ? 0 : 1.7); } };

  K.focus = home.z; const pl = A.player, cam = A.cam;
  const carry = (dz) => { pl.pos.z += dz; if (pl.seat) pl.seat.z += dz; cam.camera.position.z += dz; cam.look.z += dz; };
  // the end of the line: the train goes out to the side track and comes back on the other side. Everything inside turns with it.
  const turnAround = (t) => { const x0 = t.dir * TX; t.dir = -t.dir; if (cab.on !== t) return; const x1 = t.dir * TX, f = (o, w) => { o.x = w + x1 - (o.x - w - x0); o.z = 2 * t.z - o.z; }; f(pl.pos, RX); if (pl.seat) { f(pl.seat, RX); pl.seat.rot += PI; } pl.rot += PI; f(cam.camera.position, RX); f(cam.look, RX); cam.yaw += PI; };
  const atDoor = (t) => { const lx = Math.abs(pl.pos.x - RX), dz = (pl.pos.z - t.z) * t.dir; return Math.sign(pl.pos.x - RX) === t.dir && lx > PX - 0.45 && lx < TX - X + 0.55 && MT.doors.some((d) => Math.abs(d - dz) < 1.1); };
  const ding = (s) => A.toast(s, 'info', 2600);
  function step(t, dt) {
    if (t.state === 'dwell') {
      t.t += dt; const open = t.t > 0.6 && t.t < DWELL - 1.6, was = t.k; if (!open && t.k > 0.5 && t.t > 1 && atDoor(t)) { t.t = DWELL - 1.7; } t.k = Math.max(0, Math.min(1, t.k + (open ? 1 : -1) * dt * 1.7)); if (was === 0 && t.k > 0) { const s = STATIONS[t.i]; if (Math.abs(s.z - K.focus) < 30) flow(t, s); }
      if (t.t >= DWELL && t.k === 0) { if (busy(t)) { t.t = DWELL; return; } const turn = endOf(t); t.to = turn ? { i: t.i, dir: -t.dir, turn: true } : { i: t.i + t.dir, dir: t.dir }; t.state = 'run'; t.v = 0; if (cab.on === t) ding(T(`Next station: ${STATIONS[t.to.i].name.en}`, `התחנה הבאה: ${STATIONS[t.to.i].name.he}`)); }
      return;
    }
    const target = t.to.turn ? STATIONS[t.i].z + t.dir * 58 : STATIONS[t.to.i].z, left = Math.abs(target - t.z), vm = Math.min(t.fast && cab.on === t ? VMAX * 1.4 : VMAX, Math.sqrt(2 * ACC * left) + 0.25); t.v = Math.min(vm, t.v + ACC * dt); const d = Math.min(left, t.v * dt) * Math.sign(target - t.z); t.z += d; if (cab.on === t) carry(d);
    if (left < 0.02 || Math.abs(target - t.z) < 0.01) { if (cab.on === t) carry(target - t.z); t.z = target; if (t.to.turn) { turnAround(t); t.to = { i: t.i, dir: t.dir }; t.v = 0; t.state = 'run'; return; } t.i = t.to.i; t.state = 'dwell'; t.t = 0; t.v = 0; if (cab.on === t) { const s = STATIONS[t.i]; ding(T(`This is ${s.name.en}`, `הגענו לתחנת ${s.name.he}`)); A.changeNeeds({ fun: 2 }); if (s.id === 'metropolis') A.save().sea = 1; } }
  }
  // the screens on the platform
  const etaOf = (s, dir) => { let best = 999; for (const t of trains) { let sec = t.state === 'dwell' ? Math.max(0, DWELL - t.t) : 0, i = t.i, d = t.dir, z = t.z; if (t.state === 'dwell' && t.i === s.i && t.dir === dir && t.t < DWELL - 2) return 0; for (let n = 0; n < 40; n++) { let tz; if (n === 0 && t.state === 'run') { if (t.to.turn) { sec += 8; d = -d; tz = STATIONS[i].z; } else { i = t.to.i; d = t.to.dir; tz = STATIONS[i].z; } } else if (i + d < 0 || i + d >= N) { sec += 12; d = -d; tz = STATIONS[i].z; } else { i += d; tz = STATIONS[i].z; } sec += Math.abs(tz - z) / VMAX + 4.5; z = tz; if (i === s.i && d === dir) break; sec += DWELL; if (sec > best) break; } best = Math.min(best, sec); } return best; };
  let scrT = 0; const drawScreens = () => { for (const v of screens) { if (Math.abs(v.s.z - K.focus) > 40) continue; const dest = v.dir > 0 ? last : STATIONS[0], e = etaOf(v.s, v.dir), txt = `${L(dest.name)}|${e < 1 ? 0 : Math.ceil(e / 5) * 5}`; if (v.txt === txt) continue; v.txt = txt; const g = v.g; g.fillStyle = '#2b2350'; g.fillRect(0, 0, 512, 192); g.fillStyle = dest.color; g.fillRect(0, 0, 512, 62); drawIcon(g, 'train', 34, 32, 40, '#fff', 2.2); g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.textAlign = 'center'; const nm = T('To: ', 'לכיוון: ') + L(dest.name); g.direction = rtl(nm); g.font = 'bold 34px Rubik, Arial'; g.fillText(nm, 282, 34, 430); const m = e < 1 ? T('Doors are open. All aboard!', 'הדלתות פתוחות. עולים!') : T(`Next train in ${Math.ceil(e / 5) * 5} minutes`, `הרכבת הבאה בעוד ${Math.ceil(e / 5) * 5} דקות`); g.fillStyle = e < 1 ? '#6dffb0' : '#ffd34e'; g.font = 'bold 32px Rubik, Arial'; g.fillText(m, 256, 104, 490); g.fillStyle = '#cfc6ff'; g.font = '25px Rubik, Arial'; const via = STATIONS.filter((q) => (q.i - v.s.i) * v.dir > 0).slice(...(v.dir > 0 ? [0, 3] : [-3])); if (v.dir < 0) via.reverse(); const vt = via.length ? via.map((q) => L(q.name)).join(' · ') : T('End of the line', 'סוף הקו'); g.direction = rtl(vt); g.fillText(vt, 256, 156, 490); v.t.needsUpdate = true; } };
  // which lamp follows you
  const lamp = K.lamp(0, 4.6, home.z, 0xfff0d8, 26, 26), lamp2 = K.lamp(0, 4.6, home.z + 14, 0xfff0d8, 16, 18);

  K.metro = { boost: 1 };
  K.tick((dt, t) => {
    const lx = pl.pos.x - RX, side = Math.sign(lx) || 1;
    // on a train?
    if (cab.on && (Math.abs(lx) < TX - X - 0.12 || A.riding())) { const s = STATIONS[cab.on.i]; void s; cab.on = null; } else if (!cab.on && Math.abs(lx) > TX - X - 0.12 && !A.riding()) { cab.on = trains.find((q) => q.dir === side && Math.abs(q.z - pl.pos.z) < 15) || null; if (cab.on) { cab.on.fast = false; if (!A.save().rode) { A.save().rode = 1; A.dirty(); A.addXP(15); } } else pl.teleport(RX + side * 3.4, nearest(pl.pos.z).z, 0); }
    for (let n = Math.max(1, Math.ceil(dt / 0.05)), i = 0; i < n * K.metro.boost; i++) for (const q of trains) step(q, dt / n);
    K.focus = pl.pos.z; const here = nearest(K.focus), on = cab.on;
    for (const q of trains) { place(q); if (q.g.visible) { q.open(q.k); drawTrain(q); } } setMob(on);
    for (const [g, z, d] of nearOnly) g.visible = Math.abs(z - K.focus) < d;
    // platform doors follow the train
    for (const p of psd) { const tr = trains.find((q) => q.dir === p.q && q.i === here.i && q.state === 'dwell'), k = tr ? tr.k : 0; for (const { m, s } of p.pair) m.position.set(p.q * PX, 0, here.z + p.d + s * (0.5 + k * 0.94)); const c = p.c; if (k > 0.6 || on) { c.minX = c.maxX = c.minZ = c.maxZ = hideAt; } else { c.minX = RX + p.q * PX - 0.08; c.maxX = RX + p.q * PX + 0.08; c.minZ = here.z + p.d - 1; c.maxZ = here.z + p.d + 1; } }
    // turnstiles
    for (const g of gates) { g.k += ((Math.abs(pl.pos.z - g.s.z - GATE) < 4.5 ? 1 : 0) - g.k) * Math.min(1, dt * 9); if (Math.abs(g.s.z - K.focus) < 40) { g.fm.color.setHex(0x6dffb0); for (const [f, x, q] of g.fl) f.position.x = x + q * g.k * 0.42; } }
    // passengers and seats
    const two = [...trains].sort((a, b) => Math.abs(a.z - K.focus) - Math.abs(b.z - K.focus)).slice(0, 2); if (on && two[0] !== on) { two[1] = two[0]; two[0] = on; }
    for (const p of pass) if (!two.includes(p.t)) { p.t = two.find((q) => !pass.some((o) => o.t === q)); if (p.t) for (const c of p.list) p.t.g.add(c.root); }
    for (const p of pass) if (p.t?.g.visible) for (const c of p.list) c.animate(dt, 0, 'sit', { seatY: 0.5 });
    if (on && !pl.seat) { const d = on.dir, lz = (pl.pos.z - on.z) * d, px = (lx - d * TX) * d, by = spots.map(([x, z], i) => [Math.hypot(x - px, z - lz), i]).filter((q) => !taken.has(q[1])).sort((a, b) => a[0] - b[0]); seatZ.forEach((q, i) => { const [x, z] = spots[by[i][1]]; q.active = true; q.x = RX + d * (TX + x * 0.62); q.z = on.z + z * d; q.act = () => A.sit({ x: RX + d * (TX + x), z: on.z + z * d, y: 0, rot: (x > 0 ? -PI / 2 : PI / 2) + (d > 0 ? 0 : PI), seatY: 0.5 }, { quiet: true }); }); } else for (const q of seatZ) q.active = false;
    walk(dt); scrT -= dt; if (scrT <= 0) { scrT = 0.5; drawScreens(); }
    if (lamp) lamp.intensity = on ? 3 : 24; if (lamp2) lamp2.intensity = on ? 2 : 15;
    if (lamp) lamp.position.set(on ? on.dir * TX : 0, on ? 2.2 : 4.6, on ? pl.pos.z : here.z - 6); if (lamp2) lamp2.position.set(on ? on.dir * TX : 0, on ? 2.2 : 4.6, on ? pl.pos.z + 5 : here.z + 15);
  });
  Object.assign(K.metro, { trains, stations: STATIONS, on: () => cab.on });

  // ---------- up to the street ----------
  function goUp(s) {
    const c = new THREE.CatmullRomCurve3([[-0.95, 0, s.z + HL - 0.8], [-0.95, 0.4, s.z + HL + 0.6], [-0.95, 3.6, s.z + HL + 6], [-0.95, 6.4, s.z + HL + 10.6]].map((q) => new THREE.Vector3(...q)));
    A.ride({ curve: c, speed: 5, anim: 'stand', seatY: 0, dist: 3.4, end: [0, s.z + HL - 2.5, 0], done: () => { if (s.id === 'metropolis') A.travel('metropolis', { gate: 'metro', kind: s.name }); else A.travel('city', { place: 'mt_' + s.id, kind: s.name }); } });
  }
  // ---------- camera: inside the train, or inside the station ----------
  K.blockers.push((x, y, z) => { const t = cab.on; if (t) return Math.abs(x - t.dir * TX) > X - 0.16 || y > MT.H - 0.16 || Math.abs(z - t.z) > MT.cab - 0.15; const s = nearest(z); return Math.abs(x) > PX - 0.15 || y > CEIL - 0.3 || (y > 2.6 && Math.abs(z - s.z - GATE) < 0.45) || z < s.z - HL + 0.4 || (z > s.z + HL - 0.3 && (Math.abs(x) > 2.8 || z > s.z + HL + 12)); });
  K.spawn = [0, home.z + 16.6, PI]; K.gates = Object.fromEntries(STATIONS.map((s) => [s.id, [0, s.z + 16.6, PI]]));
  const rs = K.refreshSigns; K.refreshSigns = () => { rs(); for (const [s, m] of muralTex) drawMural(s, m); for (const v of screens) v.txt = ''; };
}
