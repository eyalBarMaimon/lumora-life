// Player controller, follow camera, input (keyboard / mouse / touch), vehicles and pet follower.
import * as THREE from 'three';
import { buildCharacter } from '../world/character.js';
import { resolveCollisions } from '../world/city.js';
import { toon, mesh } from '../world/mats.js';

export const WALK = 7, RUN = 12;

export const input = { keys: new Set(), joy: { x: 0, y: 0 }, run: false, enabled: true };
window.addEventListener('keydown', (e) => { if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return; input.keys.add(e.code); });
window.addEventListener('keyup', (e) => input.keys.delete(e.code));
window.addEventListener('blur', () => input.keys.clear());

export function createPlayer(scene, look) {
  const char = buildCharacter(look);
  scene.add(char.root);
  const pos = new THREE.Vector3(0, 0, 30);
  const vehicleHolder = new THREE.Group(); char.root.add(vehicleHolder);
  const self = { char, pos, rot: 0, speedNow: 0, vehicle: null, groundY: 0, walked: 0 };

  self.setVehicle = (v, color) => {
    vehicleHolder.clear();
    self.vehicle = v;
    char.body.position.y = 0;
    if (!v) return;
    const m = toon(color);
    const dark = toon(0x222222);
    const wheel = (x, z, r = 0.45) => { const w = mesh(new THREE.CylinderGeometry(r, r, 0.25, 12), dark, x, r, z); w.rotation.z = Math.PI / 2; vehicleHolder.add(w); };
    if (v.kind === 'bike' || v.kind === 'kick' || v.kind === 'moped') {
      wheel(0, 0.9, v.kind === 'kick' ? 0.25 : 0.5); wheel(0, -0.9, v.kind === 'kick' ? 0.25 : 0.5);
      vehicleHolder.add(mesh(new THREE.BoxGeometry(0.2, 0.2, 1.9), m, 0, v.kind === 'kick' ? 0.3 : 0.7, 0));
      vehicleHolder.add(mesh(new THREE.BoxGeometry(0.12, 1.2, 0.12), m, 0, v.kind === 'kick' ? 0.9 : 1.1, 0.9));
      vehicleHolder.add(mesh(new THREE.BoxGeometry(0.9, 0.1, 0.1), dark, 0, v.kind === 'kick' ? 1.5 : 1.7, 0.9));
      if (v.kind === 'moped') vehicleHolder.add(mesh(new THREE.BoxGeometry(0.7, 0.6, 1.3), m, 0, 0.8, -0.2));
    } else {
      const sport = v.kind === 'sport';
      vehicleHolder.add(mesh(new THREE.BoxGeometry(2.3, sport ? 0.8 : 1, sport ? 4.6 : 3.8), m, 0, 0.8, 0));
      vehicleHolder.add(mesh(new THREE.BoxGeometry(2, 0.7, sport ? 1.8 : 2), toon(0xcfe8ff, { transparent: true, opacity: 0.6 }), 0, sport ? 1.5 : 1.65, -0.3));
      wheel(-1.15, 1.3); wheel(1.15, 1.3); wheel(-1.15, -1.3); wheel(1.15, -1.3);
    }
  };

  self.update = (dt, camYaw, colliders, bounds) => {
    let ix = 0, iz = 0;
    if (input.enabled) {
      const k = input.keys;
      if (k.has('KeyW') || k.has('ArrowUp')) iz -= 1;
      if (k.has('KeyS') || k.has('ArrowDown')) iz += 1;
      if (k.has('KeyA') || k.has('ArrowLeft')) ix -= 1;
      if (k.has('KeyD') || k.has('ArrowRight')) ix += 1;
      ix += input.joy.x; iz += input.joy.y;
    }
    const len = Math.hypot(ix, iz);
    const running = input.run || input.keys.has('ShiftLeft') || input.keys.has('ShiftRight');
    let speed = 0;
    if (len > 0.1) {
      ix /= Math.max(1, len); iz /= Math.max(1, len);
      // camera-relative
      const sin = Math.sin(camYaw), cos = Math.cos(camYaw);
      const dx = ix * cos + iz * sin, dz = -ix * sin + iz * cos;
      const base = self.vehicle ? WALK * self.vehicle.speed : running ? RUN : WALK;
      speed = base * Math.min(1, len) * (self.slow || 1);
      const ox = pos.x, oz = pos.z;
      pos.x += dx * speed * dt; pos.z += dz * speed * dt;
      const target = Math.atan2(dx, dz);
      let diff = target - self.rot; diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      self.rot += diff * Math.min(1, dt * 12);
      resolveCollisions(pos, self.vehicle && self.vehicle.speed > 2.5 ? 1.2 : 0.6, colliders, bounds);
      self.walked += Math.hypot(pos.x - ox, pos.z - oz);
    }
    self.speedNow = speed;
    char.root.position.set(pos.x, groundAt(pos.x, pos.z), pos.z);
    char.root.rotation.y = self.rot;
    if (self.vehicle) { char.animate(dt, 0); char.parts.legs.forEach((l) => (l.rotation.x = self.vehicle.kind === 'kick' ? 0 : -1.2)); char.body.position.y = self.vehicle.kind === 'kick' ? 0.3 : 0.5; }
    else char.animate(dt, speed / WALK);
  };
  return self;
}

// raised surfaces: sidewalks/blocks (0.25), plaza (0.39)
export function groundAt(x, z) {
  if (x > 1000) return 0;
  if (Math.hypot(x, z) < 30) return 0.39;
  const inBlock = (v) => [-160, -80, 0, 80, 160].some((c) => Math.abs(v - c) <= 34);
  if (z > -200 && z < 200 && inBlock(x) && inBlock(z)) return 0.25;
  if (x > 116 && x < 124 && z > 236 && z < 294) return 1.1;
  return 0.02;
}

export function createCamera(renderer) {
  const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.3, 900);
  const cam = { camera, yaw: 0, pitch: 0.55, dist: 16, targetDist: 16, look: new THREE.Vector3() };
  const el = renderer.domElement;
  let dragging = false, lx = 0, ly = 0, pinch = 0;
  el.addEventListener('pointerdown', (e) => { dragging = true; lx = e.clientX; ly = e.clientY; el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointerup', (e) => { dragging = false; el.releasePointerCapture?.(e.pointerId); });
  el.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    cam.yaw -= (e.clientX - lx) * 0.006; cam.pitch = Math.max(0.12, Math.min(1.35, cam.pitch + (e.clientY - ly) * 0.004));
    lx = e.clientX; ly = e.clientY;
  });
  el.addEventListener('wheel', (e) => { cam.targetDist = Math.max(6, Math.min(40, cam.targetDist + e.deltaY * 0.02)); }, { passive: true });
  el.addEventListener('touchmove', (e) => {
    if (e.touches.length === 2) {
      const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
      if (pinch) cam.targetDist = Math.max(6, Math.min(40, cam.targetDist - (d - pinch) * 0.05));
      pinch = d;
    }
  }, { passive: true });
  el.addEventListener('touchend', () => (pinch = 0));
  window.addEventListener('keydown', (e) => { if (e.code === 'KeyQ') cam.yaw += 0.15; if (e.code === 'KeyE' && e.shiftKey) cam.yaw -= 0.15; });

  cam.update = (dt, target, indoor, blocked) => {
    cam.dist += (cam.targetDist - cam.dist) * Math.min(1, dt * 6);
    let d = indoor ? Math.min(cam.dist, 11) : cam.dist; let pulled = false;
    const p = indoor ? Math.max(cam.pitch, 0.5) : cam.pitch;
    // pull the camera in front of walls / buildings
    if (blocked) {
      for (let k = 1; k <= 12; k++) {
        const dd = (d * k) / 12;
        if (blocked(target.x + Math.sin(cam.yaw) * Math.cos(p) * dd, target.y + 2 + Math.sin(p) * dd, target.z + Math.cos(cam.yaw) * Math.cos(p) * dd)) { d = Math.max(2.5, (d * (k - 1)) / 12); pulled = true; break; }
      }
    }
    const want = new THREE.Vector3(target.x + Math.sin(cam.yaw) * Math.cos(p) * d, target.y + 2 + Math.sin(p) * d, target.z + Math.cos(cam.yaw) * Math.cos(p) * d);
    camera.position.lerp(want, pulled ? 1 : Math.min(1, dt * 8));
    cam.look.lerp(new THREE.Vector3(target.x, target.y + 1.8, target.z), Math.min(1, dt * 10));
    camera.lookAt(cam.look);
  };
  cam.snap = (target) => {
    camera.position.set(target.x + Math.sin(cam.yaw) * cam.dist, target.y + 8, target.z + Math.cos(cam.yaw) * cam.dist);
    cam.look.set(target.x, target.y + 1.8, target.z);
    camera.lookAt(cam.look);
  };
  window.addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });
  return cam;
}

// ---- Pet follower ----
export function buildPetMesh(type) {
  const g = new THREE.Group();
  const col = { dog: 0xd2a679, cat: 0x9a9a9a, rabbit: 0xffffff, fox: 0xffa64d }[type] || 0xd2a679;
  const m = type === 'fox' ? new THREE.MeshBasicMaterial({ color: col }) : toon(col);
  g.add(mesh(new THREE.SphereGeometry(0.5, 12, 10), m, 0, 0.55, 0));
  const head = mesh(new THREE.SphereGeometry(0.38, 12, 10), m, 0, 0.95, 0.45); g.add(head);
  for (const x of [-0.13, 0.13]) g.add(mesh(new THREE.SphereGeometry(0.06, 6, 6), toon(0x111111), x, 1.0, 0.8, false));
  if (type === 'rabbit') for (const x of [-0.12, 0.12]) g.add(mesh(new THREE.CapsuleGeometry(0.08, 0.45, 4, 8), m, x, 1.5, 0.4));
  else if (type === 'dog') for (const x of [-0.3, 0.3]) g.add(mesh(new THREE.SphereGeometry(0.14, 8, 6), toon(0x8a5a35), x, 1.05, 0.4));
  else for (const x of [-0.18, 0.18]) g.add(mesh(new THREE.ConeGeometry(0.11, 0.28, 5), m, x, 1.3, 0.45));
  const tail = mesh(new THREE.CylinderGeometry(0.05, 0.1, type === 'fox' ? 0.9 : 0.5, 6), m, 0, 0.7, -0.6); tail.rotation.x = -0.9; g.add(tail);
  for (const [x, z] of [[-0.25, 0.25], [0.25, 0.25], [-0.25, -0.25], [0.25, -0.25]]) g.add(mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.3, 6), m, x, 0.15, z));
  g.userData.tail = tail;
  return g;
}
export function createPetFollower(scene) {
  let obj = null, pet = null; const pos = new THREE.Vector3(); let trick = null, trickT = 0, scale = 1;
  return {
    set(p) {
      if (obj) scene.remove(obj);
      obj = null; pet = p;
      if (!p) return;
      obj = buildPetMesh(p.type); scene.add(obj);
      scale = p.stage === 'baby' ? 0.6 : p.stage === 'young' ? 0.8 : 1;
      obj.scale.setScalar(scale);
    },
    teleport(p) { pos.set(p.x - 1.5, 0, p.z - 1.5); },
    doTrick(name) { trick = name; trickT = 1.6; },
    update(dt, player) {
      if (!obj) return;
      const behind = new THREE.Vector3(player.pos.x - Math.sin(player.rot) * 2 + Math.cos(player.rot) * 1.2, 0, player.pos.z - Math.cos(player.rot) * 2 - Math.sin(player.rot) * 1.2);
      const d = pos.distanceTo(behind);
      if (d > 30) pos.copy(behind);
      if (d > 0.4) { pos.lerp(behind, Math.min(1, dt * 3)); obj.rotation.y = Math.atan2(behind.x - pos.x, behind.z - pos.z); }
      obj.position.set(pos.x, groundAt(pos.x, pos.z) + (d > 0.6 ? Math.abs(Math.sin(performance.now() / 120)) * 0.15 : 0), pos.z);
      obj.userData.tail.rotation.z = Math.sin(performance.now() / 150) * 0.5;
      if (trickT > 0) {
        trickT -= dt;
        if (trick === 'spin') obj.rotation.y += dt * 10;
        if (trick === 'jump') obj.position.y += Math.sin((1.6 - trickT) / 1.6 * Math.PI) * 2;
        if (trick === 'sit') obj.rotation.x = -0.4; else obj.rotation.x = 0;
      } else obj.rotation.x = 0;
    },
    get active() { return pet; },
  };
}
