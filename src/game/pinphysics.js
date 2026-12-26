// Ten pins and a ball as real rigid bodies: every pin is three spheres on one axis, so that it wobbles, topples, spins, knocks the next
// one over and rolls away. Which pins have to go down is decided beforehand by the throw; the others only rock and stay.
import * as THREE from 'three';
export const PIN_H = 0.381, BALL_R = 0.109;
const SPH = [[-0.145, 0.034], [-0.055, 0.058], [0.155, 0.032]], CG = 0.15, INV_I = 95, G = 9.8, up = new THREE.Vector3(0, 1, 0);   // centre of the pin 15 cm above the floor
const a = new THREE.Vector3(), b = new THREE.Vector3(), r = new THREE.Vector3(), v = new THREE.Vector3(), n = new THREE.Vector3(), t = new THREE.Vector3(), j = new THREE.Vector3(), dq = new THREE.Quaternion();

export function createPins(spots) {
  const pins = spots.map((s, i) => ({ i, home: s, p: new THREE.Vector3(s.x, CG, s.z), q: new THREE.Quaternion(), v: new THREE.Vector3(), w: new THREE.Vector3(), on: true, live: false, goes: false, rock: 0, rockA: 0, due: 0, down: false }));
  let ball = null, clock = 0, hits = [];
  const ax = (p, o, k) => o.copy(up).applyQuaternion(p.q).multiplyScalar(k).add(p.p);
  function kick(p, at, imp) { p.v.add(imp); r.copy(at).sub(p.p); p.w.addScaledVector(j.copy(r).cross(imp), INV_I); }   // imp = impulse for a mass of one
  function wake(p, dir, k) { p.live = true; p.due = 0; hits.push({ x: p.p.x, z: p.p.z, k }); }
  // the pins that will fall this time, the ones nearest to the way of the ball first
  function plan(count, x) { const up2 = pins.filter((p) => p.on); up2.sort((c, d) => Math.abs(c.home.x - x) + c.home.r * 0.03 - Math.abs(d.home.x - x) - d.home.r * 0.03); up2.forEach((p, i) => { p.goes = i < count; p.due = 0; }); clock = 0; return up2.slice(0, count); }
  function step(dt) {
    clock += dt;
    for (const p of pins) {
      if (!p.on) continue;
      // the ball
      if (ball) { a.set(p.live ? p.p.x : p.home.x, 0.12, p.live ? p.p.z : p.home.z); const dx = a.x - ball.x, dz = a.z - ball.z, d = Math.hypot(dx, dz), y = p.live ? p.p.y : CG; if (d < BALL_R + 0.058 && y < 0.36 && ball.y > -0.02) { if (p.goes) { const s = Math.max(2, ball.speed), nx = dx / (d || 1), nz = dz / (d || 1); if (!p.live) { wake(p, null, 1); kick(p, a.set(p.p.x - nx * 0.05, 0.1, p.p.z - nz * 0.05), j.clone().set(nx * s * 0.62 + (Math.random() - 0.5) * 0.7, 0.35 + Math.random() * 0.9, nz * s * 0.55 - s * 0.2)); } else { p.p.x = ball.x + nx * (BALL_R + 0.06); p.p.z = ball.z + nz * (BALL_R + 0.06); p.v.x += nx * 0.8; p.v.z += nz * 0.8 - 0.4; } ball.push = (ball.push || 0) - nx * 0.012; } else if (!p.rock) { p.rock = 1; p.rockA = Math.atan2(dx, dz); hits.push({ x: p.p.x, z: p.p.z, k: 0.3 }); } } }
      if (!p.live) {
        // a pin that was marked to fall but that nobody touched: the nearest rolling pin or the shock of the deck takes it
        if (p.goes && ball?.passed) { p.due += dt; if (p.due > 0.1 + p.home.r * 0.07 + p.i * 0.035) { const near = pins.filter((q) => q.live).sort((c, d) => c.p.distanceToSquared(p.p) - d.p.distanceToSquared(p.p))[0]; const s = near ? Math.sign(p.home.x - near.p.x) || 1 : 1; wake(p, null, 0.6); kick(p, a.set(p.p.x, CG + 0.12, p.p.z), j.clone().set(s * (0.75 + Math.random() * 0.4), 0.05, -0.35 - Math.random() * 0.4)); } }
        if (p.rock > 0) p.rock = Math.max(0, p.rock - dt * 0.7); continue;
      }
      p.v.y -= G * dt; p.v.multiplyScalar(1 - 0.12 * dt); p.w.multiplyScalar(1 - 0.5 * dt); if (p.w.lengthSq() > 900) p.w.setLength(30);
      p.p.addScaledVector(p.v, dt); const wl = p.w.length(); if (wl > 1e-4) { dq.setFromAxisAngle(n.copy(p.w).divideScalar(wl), wl * dt); p.q.premultiply(dq).normalize(); }
      // the floor, the side walls of the pit and the curtain at the back
      const lane = Math.abs(p.p.x) < 0.56 && p.p.z > -1.06, floor = lane ? 0 : p.p.z < -1.06 ? -0.35 : -0.09;
      for (const [k, rad] of SPH) {
        ax(p, a, k); if (a.y - rad < floor) hit(p, a, n.set(0, 1, 0), floor - a.y + rad, 0.32, 0.42);
        if (Math.abs(a.x) > 0.84 - rad) hit(p, a, n.set(-Math.sign(a.x), 0, 0), Math.abs(a.x) - 0.84 + rad, 0.45, 0.1); if (a.z < -1.75 + rad) hit(p, a, n.set(0, 0, 1), -1.75 + rad - a.z, 0.12, 0.3);
      }
      if (p.p.y < floor + 0.1 && p.v.lengthSq() < 0.02 && p.w.lengthSq() < 0.3) { p.v.multiplyScalar(0.9); p.w.multiplyScalar(0.9); }
      // still on its feet after a while: help it over
      ax(p, b, 1).sub(p.p); if (b.y > 0.93 && p.p.y > floor + 0.12) { p.up = (p.up || 0) + dt; if (p.up > 0.35) { p.up = 0; kick(p, a.set(p.p.x, p.p.y + 0.15, p.p.z), j.clone().set((Math.random() - 0.5) * 0.9, 0, -0.5)); } } else { p.up = 0; if (b.y < 0.55) p.down = true; }
    }
    // pin against pin
    for (let i = 0; i < pins.length; i++) for (let k = i + 1; k < pins.length; k++) { const p = pins[i], q = pins[k]; if (!p.on || !q.on || (!p.live && !q.live) || p.p.distanceToSquared(q.p) > 0.16) continue; for (const [c, rc] of SPH) for (const [d, rd] of SPH) { ax(p, a, c); ax(q, b, d); n.copy(a).sub(b); const l = n.length(), pen = rc + rd - l; if (pen <= 0 || l < 1e-5) continue; n.divideScalar(l); touch(p, q, pen); } }
  }
  function hit(p, at, nn, pen, bounce, fric) {
    p.p.addScaledVector(nn, pen); r.copy(at).sub(p.p); v.copy(p.w).cross(r).add(p.v); const vn = v.dot(nn); if (vn >= 0) return; t.copy(r).cross(nn); const k = 1 + t.lengthSq() * INV_I, J = (-(1 + (vn < -0.35 ? bounce : 0)) * vn) / k; if (vn < -1.1 && nn.y > 0.5) hits.push({ x: p.p.x, z: p.p.z, k: Math.min(1, -vn * 0.12) });
    j.copy(nn).multiplyScalar(J); t.copy(v).addScaledVector(nn, -vn); const tl = t.length(); if (tl > 1e-4) j.addScaledVector(t, -Math.min(fric * J, tl / (1 + r.lengthSq() * INV_I)) / tl); p.v.add(j); p.w.addScaledVector(t.copy(r).cross(j), INV_I);
  }
  function touch(p, q, pen) {
    // a pin that has to stay only rocks; one that has to fall wakes up
    for (const [s, o] of [[p, q], [q, p]]) if (!s.live) { if (s.goes) wake(s, null, 0.8); else { if (!s.rock) { s.rock = 0.8; s.rockA = Math.atan2(s.p.x - o.p.x, s.p.z - o.p.z); } } }
    const ip = p.live ? 1 : 0, iq = q.live ? 1 : 0; if (!ip && !iq) return; const sum = ip + iq; p.p.addScaledVector(n, pen * ip / sum); q.p.addScaledVector(n, -pen * iq / sum);
    const ra = a.clone().sub(p.p), rb = b.clone().sub(q.p); v.copy(p.w).cross(ra).add(p.v); if (iq) v.sub(q.w.clone().cross(rb).add(q.v)); const vn = v.dot(n); if (vn >= 0) return;
    const ka = ip * (1 + ra.clone().cross(n).lengthSq() * INV_I), kb = iq * (1 + rb.clone().cross(n).lengthSq() * INV_I), J = -(1.55 * vn) / (ka + kb); j.copy(n).multiplyScalar(J); if (vn < -0.8) hits.push({ x: p.p.x, z: p.p.z, k: Math.min(1, -vn * 0.2) });
    if (ip) { p.v.add(j); p.w.addScaledVector(ra.cross(j), INV_I); } if (iq) { q.v.sub(j); q.w.addScaledVector(rb.cross(j), -INV_I); }
  }
  return {
    pins, plan, get hits() { const h = hits; hits = []; return h; }, setBall: (o) => { ball = o; },
    update(dt) { const s = 1 / 240; let k = Math.min(14, Math.ceil(dt / s)); const q = dt / k; while (k--) step(q); },
    matrix(p, m, lift = 0) { if (!p.live) { const k = p.rock * p.rock * 0.13 * Math.sin((1 - p.rock) * 26); n.set(Math.cos(p.rockA), 0, -Math.sin(p.rockA)); dq.setFromAxisAngle(n, k); a.set(0, CG, 0).applyQuaternion(dq); return m.compose(a.set(p.home.x + a.x, a.y + lift, p.home.z + a.z), dq, b.set(1, 1, 1)); } return m.compose(a.copy(p.p).setY(p.p.y + lift), p.q, b.set(1, 1, 1)); },
    settled: () => pins.every((p) => !p.on || !p.live || (p.v.lengthSq() < 0.05 && p.w.lengthSq() < 1)), standing: () => pins.filter((p) => p.on && !p.goes).length,
    clear() { for (const p of pins) if (p.goes) { p.on = false; p.goes = false; } }, reset() { for (const p of pins) { p.on = true; p.live = p.goes = p.down = false; p.rock = 0; p.up = 0; p.due = 0; p.p.set(p.home.x, CG, p.home.z); p.q.identity(); p.v.set(0, 0, 0); p.w.set(0, 0, 0); } },
  };
}
export const CGY = CG;
