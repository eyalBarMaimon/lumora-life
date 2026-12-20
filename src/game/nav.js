// Navigation: shortest path along the road grid (+ forest trails), ground arrows, compass arrow, ETA, arrival.
import * as THREE from 'three';
import { ROAD_LINES, BUS_STOPS } from '../world/data.js';
import { bus } from '../core/events.js';

const LO = ROAD_LINES[0], HI = ROAD_LINES[ROAD_LINES.length - 1];
const key = (x, z) => `${x},${z}`;

function projectToRoad(p) {
  let best = null, bd = Infinity;
  for (const v of ROAD_LINES) {
    const z = Math.max(LO, Math.min(HI, p.z)); const d1 = Math.hypot(p.x - v, p.z - z);
    if (d1 < bd) { bd = d1; best = { x: v, z, vertical: true, line: v }; }
    const x = Math.max(LO, Math.min(HI, p.x)); const d2 = Math.hypot(p.x - x, p.z - v);
    if (d2 < bd) { bd = d2; best = { x, z: v, vertical: false, line: v }; }
  }
  return best;
}
function segEnds(pr) {
  // the two intersections around a projected point
  const along = pr.vertical ? pr.z : pr.x;
  let a = LO, b = HI;
  for (const v of ROAD_LINES) if (v <= along) a = v;
  for (const v of [...ROAD_LINES].reverse()) if (v >= along) b = v;
  return pr.vertical ? [[pr.line, a], [pr.line, b]] : [[a, pr.line], [b, pr.line]];
}
// forest trails connect to the road grid at (20,-200)
function trail(p) {
  if (p.z > -204) return null;
  if (p.x < -60 && p.z < -270) return [{ x: p.x, z: p.z }, { x: -150, z: -290 }, { x: 20, z: -240 }, { x: 20, z: -200 }];
  if (p.x > 60 && p.z < -260) return [{ x: p.x, z: p.z }, { x: 160, z: -300 }, { x: 20, z: -240 }, { x: 20, z: -200 }];
  return [{ x: p.x, z: p.z }, { x: 20, z: -240 }, { x: 20, z: -200 }];
}

export function findPath(from, to) {
  const tFrom = trail(from), tTo = trail(to);
  const a = tFrom ? tFrom[tFrom.length - 1] : from;
  const b = tTo ? tTo[tTo.length - 1] : to;
  const direct = Math.hypot(a.x - b.x, a.z - b.z);
  let mid;
  if (direct < 30) mid = [];
  else {
    const pa = projectToRoad(a), pb = projectToRoad(b);
    // graph: intersections + projected points
    const nodes = new Map();
    const addEdge = (k1, p1, k2, p2) => {
      if (!nodes.has(k1)) nodes.set(k1, { p: p1, e: [] });
      if (!nodes.has(k2)) nodes.set(k2, { p: p2, e: [] });
      const w = Math.hypot(p1.x - p2.x, p1.z - p2.z);
      nodes.get(k1).e.push([k2, w]); nodes.get(k2).e.push([k1, w]);
    };
    for (let i = 0; i < ROAD_LINES.length; i++) for (let j = 0; j < ROAD_LINES.length; j++) {
      const x = ROAD_LINES[i], z = ROAD_LINES[j];
      if (i + 1 < ROAD_LINES.length) addEdge(key(x, z), { x, z }, key(ROAD_LINES[i + 1], z), { x: ROAD_LINES[i + 1], z });
      if (j + 1 < ROAD_LINES.length) addEdge(key(x, z), { x, z }, key(x, ROAD_LINES[j + 1]), { x, z: ROAD_LINES[j + 1] });
    }
    for (const [k, pr] of [['A', pa], ['B', pb]]) for (const [ex, ez] of segEnds(pr)) addEdge(k, { x: pr.x, z: pr.z }, key(ex, ez), { x: ex, z: ez });
    if (pa.vertical === pb.vertical && pa.line === pb.line) addEdge('A', pa, 'B', pb);
    // Dijkstra
    const dist = new Map([['A', 0]]); const prev = new Map(); const open = new Set(['A']);
    while (open.size) {
      let u = null, ud = Infinity; for (const k of open) if (dist.get(k) < ud) { ud = dist.get(k); u = k; }
      open.delete(u);
      if (u === 'B') break;
      for (const [v, w] of nodes.get(u).e) { const nd = ud + w; if (nd < (dist.get(v) ?? Infinity)) { dist.set(v, nd); prev.set(v, u); open.add(v); } }
    }
    mid = []; let k = 'B';
    while (k) { mid.unshift(nodes.get(k).p); k = prev.get(k); }
  }
  const pts = [...(tFrom || [from]), ...mid, ...(tTo ? [...tTo].reverse() : [to])];
  // dedupe
  return pts.filter((p, i) => i === 0 || Math.hypot(p.x - pts[i - 1].x, p.z - pts[i - 1].z) > 0.5);
}
export const pathLength = (pts) => pts.reduce((s, p, i) => (i ? s + Math.hypot(p.x - pts[i - 1].x, p.z - pts[i - 1].z) : 0), 0);
export const nearestStop = (p) => BUS_STOPS.reduce((a, b) => (Math.hypot(b.pos[0] - p.x, b.pos[1] - p.z) < Math.hypot(a.pos[0] - p.x, a.pos[1] - p.z) ? b : a));

export function createNav(scene) {
  const arrowShape = new THREE.Shape();
  arrowShape.moveTo(0, 1.1); arrowShape.lineTo(0.9, -0.2); arrowShape.lineTo(0.35, -0.2); arrowShape.lineTo(0.35, -1); arrowShape.lineTo(-0.35, -1); arrowShape.lineTo(-0.35, -0.2); arrowShape.lineTo(-0.9, -0.2); arrowShape.closePath();
  const geo = new THREE.ShapeGeometry(arrowShape);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({ color: 0x7c5cff, transparent: true, opacity: 0.9, depthWrite: false });
  const N = 16;
  const arrows = [];
  for (let i = 0; i < N; i++) { const m = new THREE.Mesh(geo, mat.clone()); m.renderOrder = 5; m.visible = false; scene.add(m); arrows.push(m); }
  const beacon = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 40, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false }));
  beacon.visible = false; scene.add(beacon);

  const nav = {
    active: false, target: null, final: null, mode: 'walk', path: [], remaining: 0, nextPoint: null, repathT: 0, phase: 'go',
    start(target, mode, from, speeds) {
      // target: {x, z, name, placeId}
      nav.final = target; nav.mode = mode; nav.speeds = speeds; nav.active = true; nav.phase = 'go';
      if (mode === 'bus') {
        const s1 = nearestStop(from), s2 = nearestStop(target);
        if (s1.id === s2.id || Math.hypot(target.x - from.x, target.z - from.z) < 60) { nav.mode = 'walk'; nav.target = target; }
        else { nav.target = { x: s1.pos[0], z: s1.pos[1], stop: s1, toStop: s2 }; nav.phase = 'toStop'; }
      } else nav.target = target;
      nav.repath(from);
      bus.emit('navChanged', nav);
    },
    cancel() { nav.active = false; arrows.forEach((a) => (a.visible = false)); beacon.visible = false; bus.emit('navChanged', nav); },
    repath(from) { nav.path = findPath(from, nav.target); },
    afterBusRide(from) { // continue on foot after the bus ride
      if (!nav.active) return;
      nav.phase = 'go'; nav.mode = 'walk'; nav.target = nav.final; nav.repath(from); bus.emit('navChanged', nav);
    },
    update(dt, p, indoor) {
      if (!nav.active) return;
      if (indoor) { arrows.forEach((a) => (a.visible = false)); beacon.visible = false; return; }
      nav.repathT -= dt;
      // drop passed points
      while (nav.path.length > 2 && Math.hypot(nav.path[1].x - p.x, nav.path[1].z - p.z) < 4) nav.path.shift();
      // skip a waypoint if we're already closer to the following segment
      if (nav.path.length > 2 && distSeg(p, nav.path[1], nav.path[2]) < 3) nav.path.shift();
      // off route? recompute
      if (nav.repathT <= 0) {
        nav.repathT = 1;
        const seg = nav.path.length > 1 ? distSeg(p, nav.path[0], nav.path[1]) : 0;
        if (seg > 10 || nav.path.length < 2) nav.repath(p);
      }
      const pts = [{ x: p.x, z: p.z }, ...nav.path.slice(1)];
      nav.remaining = pathLength(pts);
      nav.nextPoint = pts[1] || nav.target;
      const tgt = nav.target;
      if (Math.hypot(tgt.x - p.x, tgt.z - p.z) < 4.5) {
        if (nav.phase === 'toStop') { nav.phase = 'atStop'; bus.emit('navAtStop', { stop: tgt.stop, toStop: tgt.toStop }); arrows.forEach((a) => (a.visible = false)); beacon.visible = false; return; }
        if (nav.phase === 'atStop') return;
        const name = nav.final.name;
        nav.cancel();
        bus.emit('arrived', { name, placeId: nav.final.placeId });
        return;
      }
      if (nav.phase === 'atStop') return;
      // place arrows along the path ahead
      const t = performance.now() / 1000;
      let idx = 0, carry = 2.5 - ((t * 3) % 3.5);
      for (let i = 0; i < pts.length - 1 && idx < N; i++) {
        const a = pts[i], b = pts[i + 1];
        const len = Math.hypot(b.x - a.x, b.z - a.z);
        const ang = Math.atan2(b.x - a.x, b.z - a.z);
        let s = Math.max(0, carry);
        for (; s < len && idx < N; s += 3.5) {
          const m = arrows[idx++];
          m.visible = true;
          m.position.set(a.x + ((b.x - a.x) * s) / len, 0.45, a.z + ((b.z - a.z) * s) / len);
          m.rotation.y = ang + Math.PI;
          m.material.opacity = 0.95 * (1 - idx / N) + 0.1;
          m.scale.setScalar(1.2);
        }
        carry = s - len;
      }
      for (; idx < N; idx++) arrows[idx].visible = false;
      beacon.visible = true; beacon.position.set(tgt.x, 20, tgt.z);
      beacon.material.opacity = 0.18 + Math.sin(t * 3) * 0.08;
    },
    etaMinutes() {
      const speed = nav.mode === 'car' ? nav.speeds.vehicle : nav.mode === 'bus' ? 18 : nav.speeds.walk;
      return Math.max(1, Math.round(nav.remaining / speed)); // 1 real second = 1 game minute
    },
  };
  return nav;
}
function distSeg(p, a, b) {
  const dx = b.x - a.x, dz = b.z - a.z; const l2 = dx * dx + dz * dz || 1;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / l2));
  return Math.hypot(p.x - (a.x + t * dx), p.z - (a.z + t * dz));
}
