// The way up to the Floating Island: a spiral of clouds. You jump from cloud to cloud; pink clouds throw you high up, clouds with a
// flag are checkpoints (whoever falls is caught there), and on top a rainbow gate leads to the island.
import * as THREE from 'three';
import * as F from '../furniture.js';
import { basic } from '../mats.js';
import { PROPS } from '../props.js';
import { tx, V } from '../kit.js';
import { play, glowMat } from '../wonders.js';
const PI = Math.PI, TAU = PI * 2, P = F.P;

export function build(K) {
  const A = K.api, T = A.T, RB = [0xff5c7a, 0xff9f45, 0xffe066, 0x5fd08f, 0x4fc3f7, 0x9b7bff];
  K.ground({ res: 4, h: () => 0, color: () => 0x8fd97f, hide: true });
  const white = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0xcfe2ff, emissiveIntensity: 0.32 }), pink = new THREE.MeshLambertMaterial({ color: 0xffc4e6, emissive: 0xff8fd0, emissiveIntensity: 0.35 }), gold = new THREE.MeshLambertMaterial({ color: 0xfff0c0, emissive: 0xffd98a, emissiveIntensity: 0.35 });
  // ---------- the start: a round cloud garden ----------
  const SX = 0, SZ = 21; { const g = new THREE.Group(); P(g, F.CY(3.4, 3.7, 0.24, 40), 0xffffff, 0, 0.08, 0); P(g, F.CY(2.9, 2.9, 0.06, 40), 0xbfe3ff, 0, 0.22, 0); for (let i = 0; i < 6; i++) P(g, new THREE.TorusGeometry(3.5 - i * 0.26, 0.13, 8, 40, PI), RB[i], 0, 0.1, -1.4); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) P(g, F.SP(0.55 + (i % 2) * 0.2, 14), white, s * (2.7 + Math.cos(i * 1.4) * 0.6), 0.45 + (i % 3) * 0.25, -1.4 + Math.sin(i * 1.4) * 0.6); K.put(g, SX, SZ, 0, { y: 0 }); K.disc(SX, SZ, 3.4, 0.2); for (const s of [-1, 1]) K.circ(SX + s * 2.9, SZ - 1.4, 0.7); K.sign(tx('Cloud Climb to the Floating Island', 'מסלול העננים לאי המרחף'), SX, 4.7, SZ - 1.2, 0, 7.4, { icon: 'balloon', bg: '#e056b8', fg: '#ffffff' }); }
  // ---------- the clouds ----------
  const L = []; let a = 0.42, y = 0.75, r = 17.5; const N = 34, BOUNCE = new Set([7, 14, 21, 28]), CHECK = new Set([0, 6, 13, 20, 27]);
  for (let i = 0; i < N; i++) { const R = i > 27 ? r - (i - 27) * 1.2 : r + Math.sin(i * 1.7) * 1.6; L.push({ i, x: Math.sin(a) * R, z: Math.cos(a) * R, y, r: CHECK.has(i) ? 2.5 : BOUNCE.has(i) ? 2.1 : 1.95 - (i % 3) * 0.12, kind: BOUNCE.has(i) ? 'bounce' : CHECK.has(i) ? 'check' : '', sq: 0, a }); const up = BOUNCE.has(i) ? 3.5 : 0.92; y += up; a += (6.1 + Math.min(1.1, i * 0.035)) / R; }
  const TOP = { x: 0, z: 0, y: y - 0.1, r: 6.2 };
  for (const q of L) { const g = q.g = K.add(new THREE.Group()), m = q.kind === 'bounce' ? pink : q.kind === 'check' ? gold : white; P(g, F.SP(1, 22), m, 0, -0.42, 0).scale.set(q.r * 0.98, 0.45, q.r * 0.98); for (let k = 0; k < 8; k++) { const b = k / 8 * TAU + q.i; P(g, F.SP(0.62 + (k * 7 % 4) * 0.12, 14), m, Math.sin(b) * q.r * 0.8, -0.5 - (k % 2) * 0.14, Math.cos(b) * q.r * 0.8).scale.y = 0.72; } P(g, F.SP(0.9, 14), m, 0.3, -0.95, -0.2).scale.y = 0.6; g.position.set(q.x, q.y, q.z); K.disc(q.x, q.z, q.r + 0.12, q.y);
    if (q.kind === 'check') { const f = new THREE.Group(); P(f, F.CY(0.05, 0.05, 2, 8), 0xffffff, 0, 1, 0); P(f, F.SP(0.1, 10), 0xffc93c, 0, 2.05, 0); q.flag = P(f, F.BX(0.8, 0.5, 0.04), q.i ? 0xd9d3e8 : 0x5fd08f, 0.42, 1.7, 0); q.flag.material = new THREE.MeshLambertMaterial({ color: 0xd9d3e8 }); f.position.set(Math.sin(q.a) * (q.r - 0.4), 0, Math.cos(q.a) * (q.r - 0.4)); g.add(f); }
    if (q.kind === 'bounce') for (let k = 0; k < 3; k++) P(g, new THREE.TorusGeometry(0.4 + k * 0.35, 0.05, 6, 28).rotateX(PI / 2), 0xffffff, 0, 0.05, 0); }
  // little stars over some clouds
  const stars = L.filter((q) => !q.kind && q.i % 3 === 2).map((q) => { const g = K.add(PROPS.star({})); g.scale.setScalar(0.8); g.position.set(q.x, q.y + 1.1, q.z); return { g, q, off: 0 }; });
  // ---------- the top: a big cloud with the rainbow gate ----------
  { const g = new THREE.Group(); P(g, F.SP(1, 30), white, 0, -0.9, 0).scale.set(TOP.r, 0.95, TOP.r); for (let k = 0; k < 16; k++) { const b = k / 16 * TAU; P(g, F.SP(1.1 + (k * 5 % 4) * 0.2, 16), white, Math.sin(b) * TOP.r * 0.86, -0.9 - (k % 2) * 0.25, Math.cos(b) * TOP.r * 0.86).scale.y = 0.72; } for (let c = 0; c < 6; c++) P(g, new THREE.TorusGeometry(3.3 - c * 0.2, 0.12, 8, 44, PI), basic(RB[c]), 0, 0, -2.6); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) P(g, F.SP(0.55, 12), white, s * (2.8 + (i % 2) * 0.5), 0.25 + (i >> 1) * 0.4, -2.6 + (i % 2) * 0.3); K.put(g, TOP.x, TOP.z, 0, { y: TOP.y }); K.disc(TOP.x, TOP.z, TOP.r, TOP.y);
    const v = K.add(new THREE.Mesh(new THREE.CircleGeometry(2.1, 36, 0, PI), basic(0xffd9f4, { transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }))); v.position.set(TOP.x, TOP.y + 0.02, TOP.z - 2.6); K.tick((dt, t) => { v.material.opacity = 0.42 + 0.16 * Math.sin(t * 2.4); });
    K.sign(tx('Floating Island', 'האי המרחף'), TOP.x, TOP.y + 4.1, TOP.z - 2.5, 0, 5, { icon: 'balloon', bg: '#e056b8', fg: '#ffffff' }); K.badge(tx('Floating Island', 'האי המרחף'), 'balloon', '#e056b8', TOP.x, TOP.y + 7.4, TOP.z, 10);
    const Y = { y0: TOP.y - 1, y1: TOP.y + 3 }; K.zone(TOP.x, TOP.z - 1.6, 2.4, tx('Through the gate to the Floating Island', 'דרך השער אל האי המרחף'), () => { last = 0; A.travel('skyisle', { gate: 'city' }); }, Y); K.zone(TOP.x + 3.6, TOP.z + 2.4, 1.7, tx('Slide down on a cloud', 'לגלוש למטה על ענן'), () => down(TOP), Y); }
  // ---------- going down: a cloud sledge that circles to the start ----------
  const sled = K.add(new THREE.Group()); for (let k = 0; k < 7; k++) P(sled, F.SP(0.6, 12), white, Math.sin(k) * 0.7 * (k ? 1 : 0), -0.1, Math.cos(k) * 0.8 * (k ? 1 : 0)).scale.y = 0.7; sled.visible = false;
  function down(q) { const pts = [], turns = Math.max(0.5, q.y / 17), a0 = Math.atan2(q.x, q.z), a1 = a0 + Math.ceil(turns) * TAU + (0 - a0); for (let i = 0; i <= 28; i++) { const k = i / 28, R = 12 + (k > 0.85 ? (k - 0.85) / 0.15 * 7 : 0), s = Math.min(1, k * 6), b = a0 + (a1 - a0) * k; pts.push(V(q.x * (1 - s) + Math.sin(b) * R * s, q.y * (1 - k) + 0.5 + (k < 0.12 ? 0.6 : 0), q.z * (1 - s) + Math.cos(b) * R * s)); } last = 0; clock = -1; sled.visible = true; A.ride({ curve: new THREE.CatmullRomCurve3(pts), mesh: sled, speed: 13, seatY: 0.35, dist: 9, end: [SX, SZ + 1, 99], endRot: 0, done: () => { sled.visible = false; A.changeNeeds({ fun: 10 }); } }); }
  for (const q of L) if (q.kind === 'check' && q.i) K.zone(q.x, q.z, 1.7, tx('Slide down on a cloud', 'לגלוש למטה על ענן'), () => down(q), { y0: q.y - 1, y1: q.y + 2.5 });
  K.zone(SX, SZ + 1.6, 1.8, tx('How does the cloud climb work?', 'איך עולים בעננים?'), () => A.say(tx('Cloud Climb', 'מסלול העננים'), tx('Jump from cloud to cloud, all the way up! Pink clouds throw you high. Reach a flag and it saves your place: if you fall, a cloud brings you back to it. On top, the rainbow gate takes you to the Floating Island.', 'קופצים מענן לענן עד למעלה! עננים ורודים מעיפים אתכם גבוה. דגל שומר את המקום: אם נופלים, ענן מחזיר אליו. למעלה מחכה שער הקשת אל האי המרחף.')));
  // ---------- the climb itself ----------
  let last = 0, clock = -1, catching = 0, landed = -1, done = 0;
  K.tick((dt, t, p) => {
    const x = p.x - K.root.position.x, z = p.z, py = p.y, pl = A.player, far = Math.hypot(x, z) > 40;
    for (const q of L) { q.sq = Math.max(0, q.sq - dt * 2.6); q.g.scale.set(1 + q.sq * 0.16, 1 - q.sq * 0.32, 1 + q.sq * 0.16); if (q.flag) q.flag.rotation.y = Math.sin(t * 3 + q.i) * 0.25; }
    for (const s of stars) { s.off -= dt; s.g.visible = s.off <= 0; s.g.rotation.y = t * 2 + s.q.i; if (!far && s.g.visible && Math.hypot(x - s.q.x, z - s.q.z) < 1.4 && Math.abs(py + 0.6 - s.g.position.y) < 1.6) { s.off = 90; play(880 + s.q.i * 14, 0.22); A.earn(1, T('Cloud star', 'כוכב ענן')); } }
    if (clock >= 0) clock += dt; if (far || A.riding()) { if (far) { last = 0; clock = -1; } return; }
    if ((catching -= dt) > 0) return;
    if (pl.mode === 'ground') { let on = -1; for (const q of L) if (Math.abs(py - q.y) < 0.3 && Math.hypot(x - q.x, z - q.z) < q.r + 0.3) { on = q.i; break; }
      if (on >= 0 && on !== landed) { const q = L[on]; q.sq = 1; play(420 + on * 16, 0.12, 'sine', 0.09); if (clock < 0 && on < 3) clock = 0; if (q.kind === 'check' && on > last) { last = on; q.flag.material.color.setHex(0x5fd08f); play(784, 0.18); play(1047, 0.28, 'triangle', 0.16, 0.14); A.toast(T('Saved! If you fall, you come back here', 'נשמר! אם נופלים חוזרים לכאן'), 'good', 2200); } }
      landed = on; if (on >= 0 && L[on].kind === 'bounce') { landed = -1; L[on].sq = 1; play(330, 0.2, 'sine'); play(660, 0.25, 'sine', 0.14, 0.08); const v = pl.airV && Math.hypot(pl.airV.x, pl.airV.z) > 1 ? pl.airV : { x: 0, z: 0 }; pl.launch(v.x * 0.4, 14.6, v.z * 0.4); }
      if (on < 0 && Math.abs(py - TOP.y) < 0.4 && Math.hypot(x - TOP.x, z - TOP.z) < TOP.r && t - done > 20) { done = t; const s = A.save(), secs = clock > 0 ? Math.round(clock) : 0, d = Math.floor(Date.now() / 1.44e6); let line = T('You made it to the top of the clouds!', 'הגעתם לראש העננים!'); if (secs) { const rec = !s.best || secs < s.best; if (rec) { s.best = secs; A.dirty(); } line += T(` ${secs} seconds${rec ? ', a new record!' : ` (best: ${s.best})`}`, ` ${secs} שניות${rec ? ', שיא חדש!' : ` (השיא: ${s.best})`}`); } if (s.day !== d) { s.day = d; A.dirty(); A.earn(25, T('Cloud Climb', 'מסלול העננים')); } A.addXP(12); A.changeNeeds({ fun: 20 }); A.toast(line, 'good', 5000); [523, 659, 784, 1047, 1319].forEach((f, i) => play(f, 0.35, 'triangle', 0.16, i * 0.12)); clock = -1; last = Math.max(last, 27); } }
    // caught by the last flag
    if (last && py < L[last].y - 5.5) { catching = 1.4; const q = L[last]; play(500, 0.3, 'sine'); play(380, 0.4, 'sine', 0.14, 0.12); A.fade(() => { pl.launch(0, 0, 0); pl.teleport(A.at(q.x, 0).x, A.at(0, q.z).z, q.a + PI / 2, q.y + 0.4); q.sq = 1; landed = q.i; A.cam.snap?.(pl.pos); A.toast(T('A cloud caught you!', 'ענן תפס אתכם!'), 'info', 1800); }, 260); }
  });
  // small clouds and a rainbow around the spiral
  for (let i = 0; i < 14; i++) { const g = K.add(new THREE.Group()), b = i * 2.4, R = 21.5 + (i % 3) * 2, h = 5 + i * 2.9; for (let k = 0; k < 4; k++) P(g, F.SP(0.8 + (k % 2) * 0.4, 12), white, (k - 1.5) * 0.9, (k % 2) * 0.3, 0).castShadow = false; K.tick((dt, t) => g.position.set(Math.sin(b + t * 0.03) * R, h + Math.sin(t * 0.5 + i) * 0.4, Math.cos(b + t * 0.03) * R)); }
  K.many('flower', Array.from({ length: 26 }, (_, i) => [Math.sin(i * 2.4) * (4 + i * 0.6), Math.cos(i * 2.4) * (4 + i * 0.6), 1.3, i, 0]), { opts: { c: 0xffffff } }); K.bench(SX - 5.4, SZ - 0.4, 0.7, 0xff70c8); K.bench(SX + 5.4, SZ - 0.4, -0.7, 0x9b7bff); void glowMat;
  K.npc({ x: 5, z: 23.4, ry: -0.5, name: tx('Captain Breeze junior', 'בריזי שומר/ת העננים'), lines: [tx('Look at the next cloud, run and jump. Do not hurry!', 'מסתכלים על הענן הבא, רצים וקופצים. בלי לחץ!'), tx('The pink clouds are my favourite. Boing!', 'הכי כיף לקפוץ על העננים הוורודים. בוינג!')] });
  K.climb = { L, TOP, get last() { return last; } }; K.spots = [];
}
