// Player controller (walk / run / jump / wade / swim / dive / sit), 360° follow camera, input (keyboard / mouse / touch),
// personal vehicles and the pet follower.
import * as THREE from 'three';
import { buildCharacter } from '../world/character.js';
import { resolveCollisions } from '../world/city.js';
import { groundAt as terrainGround, waterAt } from '../world/terrain.js';
import { toon, mesh } from '../world/mats.js';
import { buildVehicleMesh } from '../world/vehicles.js';
import { buildPetMesh, dressPet } from '../world/creatures.js';
import { PET_WEAR, vehSpeed } from '../world/data.js';

// real-world scale: 1 unit = 1 m, the character is 1.75 m tall
export { vehSpeed };
export const TURBO = 1.3;
export const WALK = 10.4, RUN = 15.5, SWIM = 2.4, SWIM_FAST = 4, JUMP_V = 8.0, GRAVITY = 24;
export const SWIM_DEPTH = 1.25, STEP = 0.5, SURF = 1.04; // SURF: feet below the water line while swimming at the surface
export const groundAt = terrainGround;

export const input = { keys: new Set(), joy: { x: 0, y: 0 }, run: false, jump: false, dive: false, enabled: true, look: { x: 0, y: 0 } };
const typing = (e) => e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.isContentEditable;
window.addEventListener('keydown', (e) => { if (typing(e)) return; input.keys.add(e.code); if (e.code === 'Space') { input.jump = true; e.preventDefault(); } });
window.addEventListener('keyup', (e) => input.keys.delete(e.code));
window.addEventListener('blur', () => input.keys.clear());

export function createPlayer(scene, look) {
  const char = buildCharacter(look);
  scene.add(char.root);
  const pos = new THREE.Vector3(0, 0, 30);
  const vehicleHolder = new THREE.Group(); vehicleHolder.scale.setScalar(0.72); char.root.add(vehicleHolder);
  const self = { char, pos, rot: 0, vy: 0, mode: 'ground', speedNow: 0, vehicle: null, walked: 0, swum: 0, seat: null, hidden: false, water: null, depth: 0, onSplash: null, onMode: null, t: 0 };

  // riding state: v = speed along the heading, lean / steer drive the visuals, tank = turbo energy (0..1)
  const ride = self.ride = { v: 0, lean: 0, steer: 0, brake: 0, skid: 0, throttle: false, turbo: false, tank: 1, mesh: null };
  self.setVehicle = (v, color, finish) => {
    if (v?.id !== self.vehicle?.id) ride.v = 0;
    vehicleHolder.clear(); ride.mesh = null; ride.lean = ride.steer = ride.brake = ride.skid = 0; ride.turbo = false;
    char.root.rotation.z = 0; vehicleHolder.rotation.set(0, 0, 0);
    self.vehicle = v;
    if (!v) return;
    const isCar = v.kind === 'car' || v.kind === 'sport'; vehicleHolder.scale.setScalar(isCar ? 1 : 0.72);   // cars are full size, so the driver fits inside
    const open = v.model === 'convertible'; vehicleHolder.position.set(open ? -0.42 : 0, 0, open ? 0.5 : 0);      // open car: sit in the driver's seat
    ride.mesh = buildVehicleMesh(v, color, finish); vehicleHolder.add(ride.mesh);
  };
  self.setHidden = (h) => { self.hidden = h; char.root.visible = !h; };
  // sit / lie on furniture (towel, lounger, bench) until the player moves
  self.sitAt = (spot) => { self.seat = spot; pos.set(spot.x, spot.y ?? terrainGround(spot.x, spot.z), spot.z); self.rot = spot.rot || 0; self.vy = 0; };
  self.launch = (vx, vy, vz) => { self.seat = null; self.mode = 'air'; self.vy = vy; self.airV = { x: vx, z: vz }; };
  self.teleport = (x, z, rot, y = 0) => {
    const g = terrainGround(x, z, y), w = waterAt(x, z, self.t);
    const deep = w != null && w - g > SWIM_DEPTH;
    pos.set(x, deep ? w - SURF : g, z); if (rot !== undefined) self.rot = rot; self.vy = 0; self.airV = null; self.diveV = 0; self.seat = null; ride.v = 0;
    self.mode = deep ? 'swim' : w != null && w - g > 0.3 ? 'wade' : 'ground';
  };

  const tmp = new THREE.Vector3();
  // ---- driving: real acceleration, coasting, braking and a turning circle that widens with speed
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  function drive(dt, ix, iz, len, camYaw, wantTurbo, colliders, bounds, extra) {
    const def = self.vehicle, car = def.kind === 'car' || def.kind === 'sport', push = Math.min(1, len) > 0.1 ? Math.min(1, len) : 0;
    const handBrake = input.enabled && input.keys.has('Space');
    ride.turbo = wantTurbo && push > 0.5 && !handBrake && ride.v > 5 && ride.tank > (ride.turbo ? 0 : 0.15);
    ride.tank = Math.max(0, Math.min(1, ride.tank + dt * (ride.turbo ? -0.22 : 0.14)));
    let turn = 0, target = 0, backwards = false; ride.brake = 0;
    const top = vehSpeed(def) * (self.slow || 1) * (ride.turbo ? TURBO : 1);
    if (push) {
      const sin = Math.sin(camYaw), cos = Math.cos(camYaw), d = wrap(Math.atan2(ix * cos + iz * sin, -ix * sin + iz * cos) - self.rot);
      backwards = Math.abs(d) > 2.3 && ride.v > 3;          // pulling back brakes first, then the vehicle turns around
      if (!backwards) {
        const rate = (car ? 2.5 : 3.2) + 3.2 * Math.max(0, 1 - ride.v / 9);
        turn = Math.max(-rate, Math.min(rate, d * 6)); target = top * push * (0.45 + 0.55 * Math.max(0, Math.cos(d)));
      }
    }
    if (handBrake || backwards) { ride.brake = 1; ride.v = Math.max(0, ride.v - 34 * dt); }
    else if (ride.v < target) ride.v = Math.min(target, ride.v + (7 + def.speed * 3.4 + (ride.turbo ? 14 : 0)) * (1.15 - 0.75 * ride.v / top) * dt);
    else ride.v = Math.max(target, ride.v - (push ? 13 : 9) * dt);
    ride.throttle = !!push && !ride.brake && ride.v < target - 1;
    self.rot = wrap(self.rot + turn * dt);
    ride.steer += (turn - ride.steer) * Math.min(1, dt * 9);
    ride.skid = car && ride.v > 15 ? Math.min(1, Math.max(0, Math.abs(turn) - 1.5)) : 0;
    if (ride.v < 0.05) { ride.v = 0; return 0; }
    // move in small steps so nothing is skipped at high speed
    const dist = ride.v * dt, n = Math.max(1, Math.ceil(dist / 0.4)), dx = Math.sin(self.rot) * dist / n, dz = Math.cos(self.rot) * dist / n;
    const ox = pos.x, oz = pos.z; let gy = pos.y;
    for (let i = 0; i < n; i++) {
      tmp.set(pos.x + dx, pos.y, pos.z + dz);
      resolveCollisions(tmp, car ? 1.1 : 0.45, colliders, bounds); extra.pushOut?.(tmp, car ? 0.8 : 0.4);
      const ok = (x, z) => terrainGround(x, z, gy) <= gy + STEP;
      if (ok(tmp.x, tmp.z)) { pos.x = tmp.x; pos.z = tmp.z; } else if (ok(tmp.x, pos.z)) pos.x = tmp.x; else if (ok(pos.x, tmp.z)) pos.z = tmp.z; else break;
      gy = terrainGround(pos.x, pos.z, gy);
    }
    if (gy > pos.y + 0.3) pos.y = gy - 0.3;                 // climb with the road instead of sinking into a slope
    const moved = Math.hypot(pos.x - ox, pos.z - oz); self.walked += moved;
    if (moved < dist * 0.6) ride.v = Math.min(ride.v, Math.max(1.5, moved / dt));      // a wall takes the speed away
    return ride.v;
  }
  function poseVehicle(dt) {
    const v = self.vehicle, two = v.kind === 'bike' || v.kind === 'moped' || v.kind === 'kick', on = vehicleHolder.visible, k = Math.min(1, ride.v / 16);
    const lean = !on ? 0 : two ? -ride.steer * 0.17 * k : ride.steer * 0.028 * k;           // bikes lean into the turn, car bodies roll out of it
    ride.lean += (Math.max(-0.5, Math.min(0.5, lean)) - ride.lean) * Math.min(1, dt * 8);
    char.root.rotation.z = ride.lean;
    const pitch = two || !on ? 0 : ride.brake && ride.v > 2 ? 0.035 : ride.throttle ? -0.03 : 0;
    vehicleHolder.rotation.x += (pitch - vehicleHolder.rotation.x) * Math.min(1, dt * 6);
    vehicleHolder.position.y = on && ride.v > 1 && !two ? Math.sin(self.t * 31) * 0.006 * k : 0;
    for (const w of ride.mesh?.userData.wheels || []) { w.spin.rotation.x += (ride.v * dt) / (w.r * vehicleHolder.scale.x); if (w.front) w.steer.rotation.y = Math.max(-0.5, Math.min(0.5, ride.steer * 0.2)); }
  }
  self.update = (dt, camYaw, colliders, bounds, extra = {}) => {
    self.t += dt;
    if (self.hidden) { char.root.position.copy(pos); return; }
    let ix = 0, iz = 0;
    if (input.enabled) {
      const k = input.keys;
      if (k.has('KeyW') || k.has('ArrowUp')) iz -= 1;
      if (k.has('KeyS') || k.has('ArrowDown')) iz += 1;
      if (k.has('KeyA') || k.has('ArrowLeft')) ix -= 1;
      if (k.has('KeyD') || k.has('ArrowRight')) ix += 1;
      ix += input.joy.x; iz += input.joy.y;
    }
    const wantJump = input.jump && input.enabled; input.jump = false;
    const wantDive = input.enabled && (input.dive || input.keys.has('KeyC') || input.keys.has('ControlLeft'));
    const len = Math.hypot(ix, iz);
    const running = input.run || input.keys.has('ShiftLeft') || input.keys.has('ShiftRight');
    if (self.seat && !self.seat.lock && (len > 0.2 || wantJump)) { const b = self.seat.back; self.seat = null; if (b) { pos.set(b.x, b.y, b.z); } }
    if (self.seat?.follow) self.seat.follow(self); else self.tilt = 0;
    const indoor = pos.x > 1000;
    const g0 = terrainGround(pos.x, pos.z, pos.y);
    const w0 = waterAt(pos.x, pos.z, self.t);
    const inWater = self.mode === 'swim' || self.mode === 'dive' || self.mode === 'wade';
    let speed = 0;
    const driving = !!self.vehicle && !inWater && !self.seat && self.mode === 'ground';
    if (driving) speed = drive(dt, ix, iz, len, camYaw, running, colliders, bounds, extra);
    else if (len > 0.1 && !self.seat) {
      ix /= Math.max(1, len); iz /= Math.max(1, len);
      const sin = Math.sin(camYaw), cos = Math.cos(camYaw);
      const dx = ix * cos + iz * sin, dz = -ix * sin + iz * cos;
      const swimming = self.mode === 'swim' || self.mode === 'dive';
      const base = swimming ? (running ? SWIM_FAST : SWIM) : running ? RUN : WALK;
      speed = base * Math.min(1, len) * (self.slow || 1) * (self.mode === 'wade' ? 0.62 : 1);
      tmp.set(pos.x + dx * speed * dt, pos.y, pos.z + dz * speed * dt);
      resolveCollisions(tmp, 0.35, colliders, bounds);
      extra.pushOut?.(tmp, 0.35);
      // terrain: block steep steps unless climbing out of water or falling
      const canGo = (x, z) => {
        const g = terrainGround(x, z, pos.y);
        if (g <= pos.y + STEP) return true;
        if (inWater && w0 != null && g <= w0 + 0.6) return true;     // climb out of a pool / onto a rim
        return false;
      };
      const ox = pos.x, oz = pos.z;
      if (canGo(tmp.x, tmp.z)) { pos.x = tmp.x; pos.z = tmp.z; }
      else if (canGo(tmp.x, pos.z)) pos.x = tmp.x;
      else if (canGo(pos.x, tmp.z)) pos.z = tmp.z;
      const target = Math.atan2(dx, dz);
      let diff = target - self.rot; diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      self.rot += diff * Math.min(1, dt * (swimming ? 6 : 12));
      const moved = Math.hypot(pos.x - ox, pos.z - oz);
      if (swimming) self.swum += moved; else self.walked += moved;
    }
    // ---- vertical motion ----
    const g = terrainGround(pos.x, pos.z, pos.y);
    const w = waterAt(pos.x, pos.z, self.t);
    const depth = w != null ? w - g : 0;
    self.water = w; self.depth = depth;
    const prevMode = self.mode;
    if (self.seat) { self.mode = 'ground'; self.vy = 0; }
    else if (self.mode === 'air') {
      self.vy -= GRAVITY * dt; pos.y += self.vy * dt;
      if (self.airV) { tmp.set(pos.x + self.airV.x * dt, pos.y, pos.z + self.airV.z * dt); resolveCollisions(tmp, 0.35, colliders, bounds); pos.x = tmp.x; pos.z = tmp.z; }
      if (w != null && depth > SWIM_DEPTH && pos.y < w - 0.8) { self.mode = 'swim'; self.onSplash?.(pos.x, w, pos.z, Math.min(1.6, -self.vy / 8)); self.diveV = Math.min(0, self.vy * 0.25); self.vy = 0; self.airV = null; }
      else if (pos.y <= g) { pos.y = g; self.vy = 0; self.airV = null; self.mode = w != null && depth > 0.3 ? 'wade' : 'ground'; if (w != null) self.onSplash?.(pos.x, w, pos.z, 0.6); }
    } else if (w != null && depth > SWIM_DEPTH) {
      // swimming at the surface or diving under it
      const surfaceY = w - SURF, floorY = g + 0.25;
      if (wantDive) { self.mode = 'dive'; pos.y = Math.max(floorY, pos.y - 2 * dt); }
      else {
        const rise = input.keys.has('Space') || wantJump ? 3.4 : 2.3;
        if (pos.y < surfaceY - 0.05) { self.mode = 'dive'; pos.y = Math.min(surfaceY, pos.y + rise * dt); }
        else { self.mode = 'swim'; pos.y += (surfaceY - pos.y) * Math.min(1, dt * 4); }
        if (self.diveV) { pos.y += self.diveV * dt; self.diveV = Math.min(0, self.diveV + dt * 6); pos.y = Math.max(floorY, pos.y); }
      }
      if (prevMode !== 'swim' && prevMode !== 'dive' && prevMode !== 'air') self.onSplash?.(pos.x, w, pos.z, 0.5);
      self.vy = 0;
    } else {
      // on the ground (maybe wading)
      if (g < pos.y - (driving ? 1.1 : 0.4)) { self.mode = 'air'; self.vy = 0; }
      else {
        pos.y += (g - pos.y) * Math.min(1, dt * (g > pos.y ? 14 : 20));
        if (Math.abs(g - pos.y) < 0.02) pos.y = g;
        self.mode = w != null && depth > 0.3 ? 'wade' : 'ground';
        if (wantJump && !self.vehicle) { self.vy = self.mode === 'wade' ? JUMP_V * 0.75 : JUMP_V; self.mode = 'air'; }
      }
    }
    if (prevMode !== self.mode) self.onMode?.(self.mode, prevMode);
    if (!driving && self.vehicle) { ride.v = self.mode === 'air' ? ride.v : 0; ride.turbo = false; ride.brake = ride.skid = 0; }
    self.speedNow = speed;
    char.root.position.copy(pos);
    char.root.rotation.y = self.rot;
    const tl = self.seat?.follow ? self.tilt || 0 : 0; if (tl || self.tilted) { char.root.rotation.order = tl ? 'YXZ' : 'XYZ'; char.root.rotation.x = tl; self.tilted = !!tl; }   // leaning back and forth on a swing
    if (self.vehicle) poseVehicle(dt);
    vehicleHolder.visible = !!self.vehicle && !inWater && self.mode !== 'swim' && self.mode !== 'dive';
    let animMode = self.mode === 'ground' ? 'ground' : self.mode;
    if (self.seat) animMode = self.seat.anim || (self.seat.lie ? 'lie' : 'sit');
    if (self.dancing && len < 0.1 && self.mode === 'ground') animMode = 'dance'; else if (len > 0.1) self.dancing = false;
    if (self.pose && !self.seat) animMode = 'pose';
    if (self.vehicle && vehicleHolder.visible) {
      char.animate(dt, 0, self.vehicle.kind === 'kick' ? 'ground' : 'drive', { seatY: self.vehicle.kind === 'kick' ? 1.08 : self.vehicle.kind === 'bike' || self.vehicle.kind === 'moped' ? 1.02 : self.vehicle.model === 'convertible' ? 0.98 : 0.34 });
    } else char.animate(dt, self.seat?.walk ?? speed / WALK, animMode, { vy: self.vy, pose: self.seat?.pose || self.pose, asleep: self.seat?.asleep, kick: self.seat?.kick, seatY: self.seat?.seatY ?? 0.5 });
  };
  return self;
}

// ---------- camera ----------
export function createCamera(renderer) {
  const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.25, 560);
  const cam = { camera, yaw: 0, pitch: 0.38, dist: 7.5, targetDist: 7.5, look: new THREE.Vector3(), follow: null, underwater: false, userT: 10, minPitch: -0.35, maxPitch: 1.45 };
  const el = renderer.domElement;
  const pointers = new Map(); let pinch = 0;
  el.style.touchAction = 'none';
  el.addEventListener('pointerdown', (e) => { pointers.set(e.pointerId, { x: e.clientX, y: e.clientY }); el.setPointerCapture?.(e.pointerId); if (pointers.size === 2) pinch = 0; });
  const up = (e) => { pointers.delete(e.pointerId); pinch = 0; };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  el.addEventListener('pointermove', (e) => {
    const p = pointers.get(e.pointerId); if (!p) return;
    if (pointers.size >= 2) {
      const [a, b] = [...pointers.values()]; p.x = e.clientX; p.y = e.clientY;
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch) cam.targetDist = Math.max(2.2, Math.min(30, cam.targetDist - (d - pinch) * 0.04));
      pinch = d; return;
    }
    const sens = e.pointerType === 'touch' ? 0.008 : 0.006;
    cam.yaw -= (e.clientX - p.x) * sens;
    cam.pitch = Math.max(cam.minPitch, Math.min(cam.maxPitch, cam.pitch + (e.clientY - p.y) * sens * 0.75));
    p.x = e.clientX; p.y = e.clientY; cam.userT = 0;
  });
  el.addEventListener('wheel', (e) => { cam.targetDist = Math.max(2.2, Math.min(30, cam.targetDist + e.deltaY * 0.012)); e.preventDefault(); }, { passive: false });
  el.addEventListener('contextmenu', (e) => e.preventDefault());

  const want = new THREE.Vector3(), lookT = new THREE.Vector3(); let kick = 0, baseFov = 55;
  cam.update = (dt, target, indoor, blocked, opts = {}) => {
    cam.userT += dt;
    // keyboard orbit
    if (input.enabled) {
      if (input.keys.has('KeyQ')) { cam.yaw += dt * 2; cam.userT = 0; }
      if (input.keys.has('KeyE') && input.keys.has('ShiftLeft')) { cam.yaw -= dt * 2; cam.userT = 0; }
      if (input.keys.has('PageUp')) cam.pitch = Math.max(cam.minPitch, cam.pitch - dt);
      if (input.keys.has('PageDown')) cam.pitch = Math.min(cam.maxPitch, cam.pitch + dt);
    }
    // vehicles / buses: swing behind the heading when the user is not steering the camera
    if (opts.heading !== undefined && cam.userT > 1.5) { let d = opts.heading + Math.PI - cam.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); cam.yaw += d * Math.min(1, dt * (1.5 + (opts.rush || 0) * 1.6)); }
    const tdist = opts.dist ?? cam.targetDist;
    cam.dist += (tdist - cam.dist) * Math.min(1, dt * 6);
    let d = indoor ? Math.min(cam.dist, 6.5) : cam.dist; let pulled = false;
    const p = indoor ? Math.max(cam.pitch, 0.35) : cam.pitch;
    const headY = target.y + (opts.headH ?? 1.5);
    // how far the view is free in a direction; with a wall right behind you the camera looks from higher up and not from inside your hair
    const free = (a) => { const cx = Math.sin(cam.yaw) * Math.cos(a), cy = Math.sin(a), cz = Math.cos(cam.yaw) * Math.cos(a); for (let k = 1; k <= 14; k++) { const dd = (d * k) / 14; if (blocked(target.x + cx * dd, headY + cy * dd, target.z + cz * dd)) return (d * (k - 1)) / 14; } return d; };
    let lifted = 0;
    if (blocked && !indoor && opts.maxY == null) { const near = Math.min(d, 3.6); if (free(p) < near) for (let a = p + 0.2; a < 1.35; a += 0.2) if (free(a) >= near) { lifted = a - p; break; } }
    cam.lift = (cam.lift || 0) + (lifted - (cam.lift || 0)) * Math.min(1, dt * 5); if (cam.lift < 0.004) cam.lift = 0;
    const pp = p + cam.lift, dirX = Math.sin(cam.yaw) * Math.cos(pp), dirY = Math.sin(pp), dirZ = Math.cos(cam.yaw) * Math.cos(pp);
    if (blocked) { const f = free(pp); if (f < d) { d = Math.max(opts.minD ?? (indoor ? 0.6 : 1.2), f); pulled = true; } }
    // diving: keep the camera inside the same body of water (never behind the pool wall / under the deck)
    if (!indoor && opts.maxY != null) {
      d = Math.min(d, 4.5);
      for (let k = 0; k < 12; k++) {
        const x = target.x + dirX * d, z = target.z + dirZ * d, w = waterAt(x, z, opts.t || 0);
        if (w != null && terrainGround(x, z) < opts.maxY - 0.25) break;
        d = Math.max(1, d * 0.75); pulled = true;
      }
    }
    want.set(target.x + dirX * d, headY + dirY * d, target.z + dirZ * d);
    // never under the floor (but allowed under water while diving)
    if (!indoor) { const gy = terrainGround(want.x, want.z) + 0.3; if (want.y < gy) want.y = gy; if (opts.maxY != null && want.y > opts.maxY) { want.y = Math.max(gy, opts.maxY); }
      // not diving: the camera never dips into a pool / fountain / the sea it passes over
      if (opts.maxY == null) { const w = waterAt(want.x, want.z, opts.t || 0); if (w != null && want.y < w + 0.35) want.y = w + 0.35; } }
    else want.y = Math.max(0.5, opts.floorY ?? 0, want.y);
    // the view widens with speed
    kick += ((opts.rush || 0) - kick) * Math.min(1, dt * 3.5);
    const fov = baseFov + kick * 16; if (Math.abs(camera.fov - fov) > 0.05) { camera.fov = fov; camera.updateProjectionMatrix(); }
    camera.position.lerp(want, pulled ? 1 : Math.min(1, dt * (9 + (opts.rush || 0) * 16)));
    lookT.set(target.x, headY - (opts.swim ? 0.4 : 0.08), target.z);
    cam.look.lerp(lookT, Math.min(1, dt * (10 + (opts.rush || 0) * 20)));
    camera.lookAt(cam.look);
    const wy = indoor ? null : waterAt(camera.position.x, camera.position.z, opts.t || 0);
    cam.underwater = wy != null && camera.position.y < wy - 0.05;
  };
  cam.snap = (target) => {
    const y = (target.y || 0) + 1.5;
    camera.position.set(target.x + Math.sin(cam.yaw) * Math.cos(cam.pitch) * cam.dist, y + Math.sin(cam.pitch) * cam.dist, target.z + Math.cos(cam.yaw) * Math.cos(cam.pitch) * cam.dist);
    cam.look.set(target.x, y, target.z);
    camera.lookAt(cam.look);
  };
  cam.resize = () => { camera.aspect = innerWidth / innerHeight; baseFov = camera.fov = innerWidth < innerHeight ? 68 : 55; camera.updateProjectionMatrix(); };
  window.addEventListener('resize', cam.resize); cam.resize();
  return cam;
}

// ---------- pet ----------
export { buildPetMesh };
export function createPetFollower(scene) {
  let obj = null, pet = null; const pos = new THREE.Vector3(); let trick = null, trickT = 0, scale = 1, t = 0;
  return {
    set(p) {
      if (obj) scene.remove(obj);
      obj = null; pet = p;
      if (!p) return;
      obj = buildPetMesh(p.type, { shiny: p.shiny }); dressPet(obj, p.wear || {}, PET_WEAR); scene.add(obj);
      scale = (p.stage === 'baby' ? 0.65 : p.stage === 'young' ? 0.82 : 1) * 0.55;   // pet follower size (the user asked for smaller pets)
      obj.scale.setScalar(scale);
    },
    teleport(p) { pos.set(p.x - 1.5, 0, p.z - 1.5); },
    doTrick(name) { trick = name; trickT = 1.6; },
    setVisible(v) { if (obj) obj.visible = v; },
    update(dt, player) {
      if (!obj) return;
      t += dt;
      const behind = new THREE.Vector3(player.pos.x - Math.sin(player.rot) * 1.1 + Math.cos(player.rot) * 0.7, 0, player.pos.z - Math.cos(player.rot) * 1.1 - Math.sin(player.rot) * 0.7);
      const d = pos.distanceTo(behind);
      if (d > 30) pos.copy(behind);
      const moving = d > 0.6;
      if (d > 0.4) { pos.lerp(behind, Math.min(1, dt * 3)); obj.rotation.y = Math.atan2(behind.x - pos.x, behind.z - pos.z); }
      const g = terrainGround(pos.x, pos.z, player.pos.y + 0.3), w = waterAt(pos.x, pos.z, t);
      const swim = w != null && w - g > 0.35;
      obj.position.set(pos.x, swim ? w - 0.3 : g + (moving ? Math.abs(Math.sin(t * 9)) * 0.06 : 0), pos.z);
      const u = obj.userData;
      u.tail.rotation.z = Math.sin(t * 8) * 0.5;
      u.legs.forEach((l, i) => (l.rotation.x = moving || swim ? Math.sin(t * 12 + (i % 2 ? Math.PI : 0) + (i > 1 ? Math.PI / 2 : 0)) * 0.7 : 0));
      u.head.rotation.y = moving ? 0 : Math.sin(t * 0.7) * 0.4;
      u.wings?.forEach((w, i) => (w.rotation.z = (i ? -1 : 1) * (moving ? Math.sin(t * 14) * 0.5 : Math.sin(t * 2) * 0.08)));
      if (trickT > 0) {
        trickT -= dt;
        if (trick === 'spin') obj.rotation.y += dt * 10;
        if (trick === 'jump') obj.position.y += Math.sin(((1.6 - trickT) / 1.6) * Math.PI) * 0.8;
        obj.rotation.x = trick === 'sit' ? -0.4 : 0;
      } else obj.rotation.x = 0;
    },
    get active() { return pet; },
  };
}
