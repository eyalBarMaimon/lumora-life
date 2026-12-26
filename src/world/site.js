// A temporary event in the city (a ceremony, a film set, a premiere): props, people who talk, a crowd, confetti and zones in one local space.
import * as THREE from 'three';
import { createBatch, disposeTree, charRange, Q } from './mats.js';
import { buildCharacter, normalizeLook, randomLook } from './character.js';
import { crowdMesh } from './concert.js';
import { groundAt } from './terrain.js';
import { ROAD_LINES } from './data.js';
import { canvasSprite, drawBubble } from '../game/residents.js';
import { L } from '../core/i18n.js';
const PI = Math.PI;
const onRoad = (x, z) => Math.abs(x) < 212 && Math.abs(z) < 212 && ROAD_LINES.some((r) => Math.abs(x - r) < 6.8 || Math.abs(z - r) < 6.8);

// merge everything that never moves into a few meshes; what the ticks move stays alone
export function settle(g, ticks = []) {
  const snap = () => { g.updateMatrixWorld(true); const m = new Map(); g.traverse((o) => { if (o.isMesh) m.set(o, o.matrixWorld.elements.join()); }); return m; };
  const run = (t) => { for (const f of ticks) f(t); g.userData.play?.(t); }; run(0.05); const a = snap(); run(0.93); const b = snap(); run(2.31); const c = snap();
  const inv = new THREE.Matrix4().copy(g.matrixWorld).invert(), B = createBatch(100000), gone = []; for (const [o, e] of a) { if (b.get(o) !== e || c.get(o) !== e || o.material.transparent || o.material.map || o.isInstancedMesh) continue; B.addMatrix(o.geometry, o.material, new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld), { shadow: o.castShadow, receive: true }); gone.push(o); }
  const out = new THREE.Group(); B.build(out); for (const o of gone) o.removeFromParent(); g.add(out); return g;
}
export function createSite({ scene, colliders, zones, x, z, ry = 0 }) {
  const root = new THREE.Group(), y0 = groundAt(x, z, 1); root.position.set(x, y0, z); root.rotation.y = ry; scene.add(root); const S = Math.sin(ry), C = Math.cos(ry), people = [], ticks = [], cols = [], zs = [], crowds = []; let conf = null, confT = 0, near = true, zn = 0;
  const W = (a, b) => [x + a * C + b * S, z - a * S + b * C];
  const s = {
    root, people, world: W, get near() { return near; }, add: (o, a = 0, b = 0, r = 0, y = 0) => { o.position.set(a, y, b); o.rotation.y = r; root.add(o); return o; }, tick: (f) => ticks.push(f),
    circ: (a, b, r) => { const [wx, wz] = W(a, b), c = { x: wx, z: wz, r }; colliders.push(c); cols.push(c); return c; },
    zone: (a, b, r, label, act) => { const [wx, wz] = W(a, b), q = { kind: 'stall', id: `site_${Math.round(x)}_${zn++}`, active: true, x: wx, z: wz, r, label, act }; zones.push(q); zs.push(q); return q; },
    person: (look, a, b, r = 0, o = {}) => { const c = buildCharacter(normalizeLook(look || randomLook())); c.root.position.set(a, 0, b); c.root.rotation.y = r; root.add(c.root); const p = { c, x: a, z: b, r, pose: null, mode: 'ground', speed: 0, talk: 0, ...o }; people.push(p); return p; },
    walkTo: (p, a, b, v = 2.2, done) => { p.to = [a, b, v, done]; },
    say: (p, text, sec = 4) => { const t = typeof text === 'string' ? text : L(text); if (!p.bub) { p.bub = canvasSprite(512, 160, 3.4, 1.06); p.bub.sp.position.y = 2.75; p.bub.sp.material.depthTest = false; p.bub.sp.renderOrder = 20; p.c.root.add(p.bub.sp); } drawBubble(p.bub, t); p.bub.sp.visible = true; p.talk = sec; s.last = t; },
    // spots for a crowd that looks at a point; nobody stands on a road, in a wall or on the carpet
    spots: (list, at = [0, 0]) => list.filter(([a, b]) => { const [wx, wz] = W(a, b); return !onRoad(wx, wz) && !colliders.some((c) => (c.r !== undefined ? Math.hypot(c.x - wx, c.z - wz) < c.r + 0.3 : wx > c.minX - 0.3 && wx < c.maxX + 0.3 && wz > c.minZ - 0.3 && wz < c.maxZ + 0.3)); }).map(([a, b]) => [a, 0, b, Math.atan2(at[0] - a, at[1] - b)]),
    crowd: (spots, o = {}) => { const c = crowdMesh(Q.level === 'low' ? spots.filter((_, i) => i % 2) : spots, { sticks: false, ...o }); root.add(c.mesh); crowds.push(c); c.joy = 0.3; return c; },
    confetti: (sec = 8, r = 8) => { if (!conf) { const n = Q.level === 'low' ? 90 : 260, m = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.16, 0.1), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), n), cc = [0xff4fa3, 0xffd34e, 0x29d3ff, 0x8be08b, 0xffffff, 0x9a5bff].map((q) => new THREE.Color(q)); for (let i = 0; i < n; i++) m.setColorAt(i, cc[i % 6]); m.frustumCulled = false; root.add(m); conf = { m, p: Array.from({ length: n }, () => ({})) }; } confT = sec; for (const q of conf.p) Object.assign(q, { x: (Math.random() - 0.5) * r * 2, z: 3 + (Math.random() - 0.5) * r * 1.6, y: 4 + Math.random() * 7, v: 1.1 + Math.random(), r: Math.random() * 6 }); },
    update(dt, t, player, hidden) {
      const d = Math.hypot(player.pos.x - x, player.pos.z - z); near = !hidden && d < 120; root.visible = near; if (!near) return d; for (const f of ticks) f(t, dt);
      for (const p of people) { if (p.to) { const [a, b, v, done] = p.to, dx = a - p.x, dz = b - p.z, l = Math.hypot(dx, dz), k = Math.min(l, v * dt); if (l < 0.05) { p.to = null; p.speed = 0; done?.(); } else { p.x += (dx / l) * k; p.z += (dz / l) * k; p.r = Math.atan2(dx, dz); p.speed = v / 3.4; } p.c.root.position.x = p.x; p.c.root.position.z = p.z; } let dr = p.r - p.c.root.rotation.y; dr = Math.atan2(Math.sin(dr), Math.cos(dr)); p.c.root.rotation.y += dr * Math.min(1, dt * 7); const vis = d < charRange() + 14; p.c.root.visible = vis; if (p.talk > 0 && (p.talk -= dt) <= 0) p.bub.sp.visible = false; if (!vis) continue; const ps = !p.speed && (typeof p.pose === 'function' ? p.pose(t) : p.pose); p.c.animate(dt, p.speed, ps ? 'pose' : p.mode, { pose: ps, seatY: p.seatY }); }
      for (const c of crowds) { c.U.uBeat.value = t * 1.9; c.U.uE.value += (c.joy - c.U.uE.value) * Math.min(1, dt * 2.5); const a = player.pos.x - x, b = player.pos.z - z; c.U.uP.value.set(a * C - b * S, player.pos.y - y0, a * S + b * C); }
      if (conf && confT > -3) { confT -= dt; const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1), v = new THREE.Vector3(); conf.p.forEach((c, i) => { if (c.y > 0.06) { c.y -= c.v * dt; c.x += Math.sin(t * 1.6 + i) * dt * 0.4; } m.compose(v.set(c.x, confT > -3 ? Math.max(0.05, c.y) : -9, c.z), q.setFromEuler(e.set(c.y > 0.06 ? t * 3 + c.r : PI / 2, c.r + t, 0)), one); conf.m.setMatrixAt(i, m); }); conf.m.instanceMatrix.needsUpdate = true; }
      return d;
    },
    dispose() { for (const c of cols) { const i = colliders.indexOf(c); if (i >= 0) colliders.splice(i, 1); } for (const q of zs) { const i = zones.indexOf(q); if (i >= 0) zones.splice(i, 1); } for (const c of crowds) { c.mesh.removeFromParent(); c.dispose(); } scene.remove(root); for (const p of people) { p.bub?.tex.dispose(); disposeTree(p.c.root); } disposeTree(root); },
  };
  return s;
}
// the best side of a spot to look at: where the most people can stand
export function bestSide(x, z, colliders, r0 = 8.5, r1 = 13) { let best = 0, n0 = -1; for (let i = 0; i < 4; i++) { const ry = i * PI / 2, S = Math.sin(ry), C = Math.cos(ry); let n = 0; for (let b = r0 - 4; b <= r1; b += 1.2) for (let a = -6; a <= 6; a += 1.2) { const wx = x + a * C + b * S, wz = z - a * S + b * C; if (!onRoad(wx, wz) && !colliders.some((c) => (c.r !== undefined ? Math.hypot(c.x - wx, c.z - wz) < c.r + 0.3 : wx > c.minX - 0.3 && wx < c.maxX + 0.3 && wz > c.minZ - 0.3 && wz < c.maxZ + 0.3))) n += b < r0 ? 2 : 1; } if (n > n0) { n0 = n; best = ry; } } return best; }
