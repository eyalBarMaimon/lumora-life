// Party decorations that are set up anywhere (living room, beach, pool, park): speakers, snack table, balloons,
// and depending on the package a birthday cake, disco ball, bunting, DJ booth and confetti cannons.
import * as THREE from 'three';
import * as F from './furniture.js';
import { buildFood } from './foods3d.js';
import { disposeTree } from './mats.js';
const P = F.P, PI = Math.PI, TAU = PI * 2;
const COLS = [0xff5fa2, 0xffd34e, 0x4cc9f0, 0x8be08b, 0xb46bff, 0xff9f5a];

export function buildParty({ tier = 0, R = 3, indoor = false, ceil = 4.2 } = {}) {
  const g = new THREE.Group(), ticks = [], colliders = []; const own = [];
  const mat = (color, o = {}) => { const m = new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, ...o }); own.push(m); return m; };
  const edge = Math.max(1.7, R - 0.55);
  // dance floor: glowing tiles that change colours with the beat
  const n = 6, size = Math.min(0.62, (edge * 1.25) / n), tiles = [];
  P(g, F.RB(n * size + 0.16, 0.05, n * size + 0.16, 0.02), 0x3a2f6b, 0, 0.025, 0);
  const tg = new THREE.InstancedMesh(new THREE.BoxGeometry(size - 0.04, 0.03, size - 0.04), new THREE.MeshBasicMaterial({ color: 0xffffff }), n * n); own.push(tg.geometry, tg.material);
  { const m = new THREE.Matrix4(); for (let i = 0; i < n * n; i++) { m.makeTranslation(((i % n) - (n - 1) / 2) * size, 0.055, (Math.floor(i / n) - (n - 1) / 2) * size); tg.setMatrixAt(i, m); tiles.push(i); } } g.add(tg);
  const c = new THREE.Color(); let beat = -1;
  ticks.push((dt, t) => { const b = Math.floor(t * 2.13); if (b === beat) return; beat = b; for (const i of tiles) { const x = i % n, z = Math.floor(i / n); c.setHex(COLS[(x * (b % 3 + 1) + z * 2 + b) % COLS.length]).lerp(new THREE.Color(0xffffff), (x + z + b) % 2 ? 0.15 : 0.45); tg.setColorAt(i, c); } tg.instanceColor.needsUpdate = true; });
  // speakers with cones that jump to the beat
  for (const s of [-1, 1]) {
    const sp = new THREE.Group(); sp.position.set(s * edge * 0.86, 0, -edge * 0.62); sp.rotation.y = -s * 0.5; g.add(sp);
    P(sp, F.RB(0.62, 1.35, 0.5, 0.06), 0x3b2f63, 0, 0.68, 0); P(sp, F.RB(0.52, 1.24, 0.03, 0.02), 0x251d45, 0, 0.68, 0.25);
    const cones = [[0.4, 0.2], [0.93, 0.15]].map(([y, r]) => { const k = new THREE.Group(); k.position.set(0, y, 0.27); sp.add(k); P(k, F.CY(r, r, 0.04, 24), COLS[s > 0 ? 0 : 2], 0, 0, 0, 0, PI / 2); P(k, F.CY(r * 0.76, r * 0.76, 0.05, 24), 0x1c1636, 0, 0, 0.006, 0, PI / 2); P(k, F.SP(r * 0.3, 14), 0xffffff, 0, 0, 0.02); return k; });
    ticks.push((dt, t) => { const q = 1 + Math.pow(Math.max(0, Math.sin(t * 2.13 * TAU / 2)), 6) * 0.14; for (const k of cones) k.scale.setScalar(q); });
    colliders.push({ x: sp.position.x, z: sp.position.z, r: 0.42 });
  }
  // snack table
  const tb = new THREE.Group(); tb.position.set(0, 0, -edge); g.add(tb);
  P(tb, F.RB(2.1, 0.06, 0.8, 0.03), 0xffffff, 0, 0.8, 0); P(tb, F.RB(2.16, 0.5, 0.86, 0.04), COLS[0], 0, 0.56, 0);
  for (let i = 0; i < 9; i++) P(tb, F.SP(0.13, 12), i % 2 ? 0xffffff : 0xffd34e, -1.0 + i * 0.25, 0.36, 0.42).scale.set(1, 0.9, 0.25);
  for (const s of [-1, 1]) for (const z of [-0.3, 0.3]) P(tb, F.CY(0.03, 0.03, 0.4, 8), 0x9b8ab8, s * 0.95, 0.2, z);
  const foods = tier ? ['pepperoni', 'popcorn', 'soda', 'muffin', 'fries'] : ['popcorn', 'pepperoni', 'soda'];
  foods.forEach((id, i) => { const f = buildFood(id); if (!f) return; const x = tier ? [-0.85, -0.52, 0.5, 0.78, 0.98][i] : -0.6 + i * 0.6; f.scale.multiplyScalar(tier ? 0.2 : 0.26); f.position.set(x, 0.84, 0.08); tb.add(f); });
  colliders.push({ minX: -1.1, maxX: 1.1, minZ: -edge - 0.45, maxZ: -edge + 0.45 });
  // the cake: three layers and candles that can be blown out
  const flames = []; let cake = null;
  if (tier) {
    cake = new THREE.Group(); cake.position.set(0, 0.83, 0); tb.add(cake); P(cake, F.CY(0.36, 0.36, 0.02, 28), 0xffffff, 0, 0.01, 0);
    [[0.3, 0.16, 0xff8fc0], [0.22, 0.14, 0xfff3d6], [0.14, 0.12, 0x9be0ff]].reduce((y, [r, hh, col]) => { P(cake, F.CY(r, r, hh, 28), col, 0, y + hh / 2, 0); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; P(cake, F.SP(r * 0.15, 10), 0xffffff, Math.cos(a) * r * 0.95, y + hh, Math.sin(a) * r * 0.95); } return y + hh; }, 0.02);
    for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU, x = Math.cos(a) * 0.075, z = Math.sin(a) * 0.075; P(cake, F.CY(0.011, 0.011, 0.11, 8), COLS[i], x, 0.5, z); const f = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffd34e })); own.push(f.geometry, f.material); f.position.set(x, 0.58, z); cake.add(f); flames.push(f); }
    ticks.push((dt, t) => flames.forEach((f, i) => f.scale.set(1, 1.6 + Math.sin(t * 13 + i * 2) * 0.3, 1)));
  }
  // balloon bunches
  const bunch = (x, z, k) => { const b = new THREE.Group(); b.position.set(x, 0, z); g.add(b); P(b, F.CY(0.12, 0.14, 0.12, 14), 0xffd34e, 0, 0.06, 0); const top = new THREE.Group(); b.add(top); for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU, r = i ? 0.26 : 0, y = 1.75 + (i % 2) * 0.28 + (i ? 0 : 0.35), bx = Math.cos(a) * r, bz = Math.sin(a) * r; const q = P(top, F.SP(0.2, 18), COLS[(i + k) % 6], bx, y, bz); q.scale.y = 1.18; P(top, F.SP(0.045, 8), 0xffffff, bx + 0.07, y + 0.1, bz + 0.13); const L = Math.hypot(bx, y - 0.3), st = P(top, F.CY(0.005, 0.005, 1, 4), 0xf3eefc, bx / 2, (y - 0.1) / 2 + 0.05, bz / 2, 0, bz / L, -bx / L); st.scale.y = y - 0.25; } ticks.push((dt, t) => { top.rotation.z = Math.sin(t * 1.2 + k) * 0.05; top.rotation.x = Math.cos(t * 0.9 + k) * 0.04; }); };
  bunch(edge * 0.92, edge * 0.42, 0); bunch(-edge * 0.92, edge * 0.42, 3);
  if (tier) { bunch(1.45, -edge - 0.05, 1); bunch(-1.45, -edge - 0.05, 4); }
  // bunting between two poles behind the table
  if (tier) {
    const H = indoor ? 2.9 : 3.1, w = Math.max(2.1, edge * 0.95), z = -edge - 0.35;
    for (const s of [-1, 1]) { P(g, F.CY(0.05, 0.06, H, 12), 0xffffff, s * w, H / 2, z); P(g, F.SP(0.1, 14), 0xffd34e, s * w, H, z); }
    const flag = new THREE.Shape(); flag.moveTo(-0.13, 0); flag.lineTo(0.13, 0); flag.lineTo(0, -0.3); flag.closePath(); const fg = new THREE.ShapeGeometry(flag); own.push(fg); const fm = COLS.map((q) => { const m = new THREE.MeshBasicMaterial({ color: q, side: THREE.DoubleSide }); own.push(m); return m; });
    const N = Math.round(w * 2 / 0.32), sway = [];
    for (let i = 0; i <= N; i++) { const k = i / N, x = -w + k * w * 2, y = H - 0.08 - Math.sin(k * PI) * 0.45; const f = new THREE.Mesh(fg, fm[i % 6]); f.position.set(x, y, z); g.add(f); sway.push(f); }
    ticks.push((dt, t) => sway.forEach((f, i) => { f.rotation.x = Math.sin(t * 2 + i * 0.5) * 0.16; }));
  }
  // disco ball with light spots that run over the floor
  if (tier) {
    const y = indoor ? Math.min(ceil - 0.75, 3.35) : 3.9, ball = new THREE.Group(); ball.position.y = y; g.add(ball);
    const bg = new THREE.SphereGeometry(0.34, 18, 12).toNonIndexed(); bg.computeVertexNormals(); const cols = new Float32Array(bg.attributes.position.count * 3); for (let i = 0; i < cols.length / 3; i += 6) { const v = 0.6 + Math.random() * 0.4; c.setHSL(0.68 + Math.random() * 0.25, 0.45, v); for (let k = 0; k < 6 && i + k < cols.length / 3; k++) cols.set([c.r, c.g, c.b], (i + k) * 3); } bg.setAttribute('color', new THREE.BufferAttribute(cols, 3)); const bm = new THREE.MeshBasicMaterial({ vertexColors: true }); own.push(bg, bm); ball.add(new THREE.Mesh(bg, bm));
    if (indoor) P(g, F.CY(0.012, 0.012, ceil - y - 0.3, 6), 0xbfb6da, 0, (ceil + y + 0.3) / 2, 0);
    else { for (const s of [-1, 1]) P(g, F.CY(0.05, 0.07, 4.4, 10), 0xe9e4fb, s * edge * 0.98, 2.2, -0.1); P(g, F.CY(0.045, 0.045, edge * 1.96, 10), 0xe9e4fb, 0, 4.36, -0.1, 0, 0, PI / 2); P(g, F.CY(0.012, 0.012, 0.3, 6), 0xbfb6da, 0, 4.2, 0); for (const s of [-1, 1]) colliders.push({ x: s * edge * 0.98, z: -0.1, r: 0.1 }); }
    const spots = []; const sg = new THREE.CircleGeometry(0.3, 20).rotateX(-PI / 2); own.push(sg); for (let i = 0; i < 14; i++) { const s = new THREE.Mesh(sg, mat(COLS[i % 6], { opacity: 0.5 })); s.position.y = 0.09 + i * 0.001; g.add(s); spots.push(s); }
    ticks.push((dt, t) => { ball.rotation.y = t * 0.9; spots.forEach((s, i) => { const a = t * (0.5 + (i % 3) * 0.12) * (i % 2 ? 1 : -1) + i * 1.7, r = (0.5 + ((i * 37) % 10) / 14) * R * 0.95; s.position.x = Math.cos(a) * r; s.position.z = Math.sin(a) * r; s.scale.setScalar(0.8 + 0.4 * Math.sin(t * 2 + i)); }); });
  }
  // DJ booth with turning records
  if (tier > 1) {
    const dj = new THREE.Group(); dj.position.set(edge * 0.98, 0, -edge * 0.02 - 0.3); dj.rotation.y = -PI / 2; g.add(dj);
    P(dj, F.RB(1.5, 0.95, 0.6, 0.08), 0x7c5cff, 0, 0.48, 0); P(dj, F.RB(1.56, 0.08, 0.66, 0.03), 0xffffff, 0, 0.98, 0); P(dj, F.RB(1.2, 0.5, 0.03, 0.02), 0x251d45, 0, 0.48, 0.31);
    const bars = []; for (let i = 0; i < 9; i++) { const b = P(dj, F.BX(0.09, 0.4, 0.02), F.C(COLS[i % 6]), -0.48 + i * 0.12, 0.3, 0.335); bars.push(b); } ticks.push((dt, t) => bars.forEach((b, i) => { const v = 0.25 + Math.abs(Math.sin(t * 4.2 + i * 1.3)) * 0.75; b.scale.y = v; b.position.y = 0.28 + v * 0.2; }));
    for (const s of [-1, 1]) { const d = new THREE.Group(); d.position.set(s * 0.45, 1.04, 0); dj.add(d); P(d, F.CY(0.22, 0.22, 0.02, 28), 0x1c1636, 0, 0, 0); P(d, F.CY(0.08, 0.08, 0.024, 20), COLS[s > 0 ? 0 : 1], 0, 0, 0); P(d, F.BX(0.02, 0.026, 0.1), 0xffffff, 0, 0, 0.15); ticks.push((dt) => { d.rotation.y += dt * 3 * s; }); }
    colliders.push({ x: dj.position.x, z: dj.position.z, r: 0.6 });
  }
  // confetti: small bursts all along the party, a big one on demand
  const CN = 110, conf = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.07, 0.11), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), CN); own.push(conf.geometry, conf.material); conf.frustumCulled = false; conf.visible = false; g.add(conf);
  const bits = Array.from({ length: CN }, (_, i) => { conf.setColorAt(i, c.setHex(COLS[i % 6])); return { p: new THREE.Vector3(), v: new THREE.Vector3(), r: Math.random() * 9 }; }); let cT = 0; const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e3 = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1);
  const burst = () => { cT = 5; conf.visible = true; bits.forEach((b, i) => { const s = i % 2 ? 1 : -1; b.p.set(s * edge * 0.9, 0.6, -edge * 0.5); b.v.set(-s * (0.8 + Math.random() * 2.6), 4 + Math.random() * 3.4, 0.4 + Math.random() * 2.4); }); };
  ticks.push((dt, t) => { if (cT <= 0) return; cT -= dt; bits.forEach((b, i) => { b.v.y = Math.max(-1.1, b.v.y - 7 * dt); b.v.x *= 1 - dt * 0.8; b.v.z *= 1 - dt * 0.8; b.p.addScaledVector(b.v, dt); if (b.p.y < 0.07) { b.p.y = 0.07; b.v.set(0, 0, 0); } if (indoor && b.p.y > ceil - 0.2) { b.p.y = ceil - 0.2; b.v.y = -0.4; } e3.set(b.v.y ? t * 5 + b.r : PI / 2, b.r, b.v.y ? t * 3 : 0); m4.compose(b.p, q4.setFromEuler(e3), one); conf.setMatrixAt(i, m4); }); conf.instanceMatrix.needsUpdate = true; if (cT <= 0) conf.visible = false; });
  let T = 0, every = 14;
  return {
    group: g, colliders, edge, hasCake: !!tier, burst, blowCandles: () => flames.forEach((f) => { f.visible = false; }), cutCake: () => { if (cake) cake.scale.set(1, 0.7, 1); },
    update(dt) { T += dt; for (const f of ticks) f(dt, T); if (tier > 1 && (every -= dt) <= 0) { every = 24; burst(); } },
    dispose() { g.removeFromParent(); for (const o of own) o.dispose?.(); disposeTree(g, F.isCachedGeo); },
  };
}
