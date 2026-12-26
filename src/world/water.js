// Water effects: expanding ripple rings, splash droplets, rising bubbles while diving, and the underwater look.
import * as THREE from 'three';

export function createWaterFX(scene) {
  // ripples
  const ringGeo = new THREE.RingGeometry(0.82, 1, 40).rotateX(-Math.PI / 2);
  const ripples = [];
  for (let i = 0; i < 28; i++) {
    const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false }));
    m.visible = false; m.renderOrder = 4; scene.add(m); ripples.push({ m, life: 0, max: 1, size: 1 });
  }
  let ri = 0;
  function ripple(x, y, z, size = 1, life = 1.4) {
    const r = ripples[ri++ % ripples.length];
    r.m.position.set(x, y + 0.03, z); r.life = life; r.max = life; r.size = size; r.m.visible = true;
  }
  // droplets + bubbles (points with per-particle velocity)
  function particles(n, color, size, opacity) {
    const geo = new THREE.BufferGeometry(); const pos = new Float32Array(n * 3).fill(-999);
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color, size, transparent: true, opacity, depthWrite: false }));
    pts.frustumCulled = false; scene.add(pts);
    return { pts, pos, vel: new Float32Array(n * 3), life: new Float32Array(n), n, next: 0, floor: new Float32Array(n) };
  }
  const drops = particles(260, 0xe8f8ff, 0.22, 0.9);
  const bubbles = particles(120, 0xcff3ff, 0.16, 0.7);
  function emit(sys, x, y, z, vx, vy, vz, life, floor = -99) {
    const i = sys.next++ % sys.n;
    sys.pos[i * 3] = x; sys.pos[i * 3 + 1] = y; sys.pos[i * 3 + 2] = z;
    sys.vel[i * 3] = vx; sys.vel[i * 3 + 1] = vy; sys.vel[i * 3 + 2] = vz; sys.life[i] = life; sys.floor[i] = floor;
  }
  function splash(x, y, z, strength = 1) {
    const n = Math.round(18 + strength * 34);
    for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, sp = (0.8 + Math.random() * 2.4) * (0.6 + strength * 0.5); emit(drops, x, y + 0.1, z, Math.cos(a) * sp, 2.5 + Math.random() * 4 * strength, Math.sin(a) * sp, 1.4, y); }
    ripple(x, y, z, 1.2 + strength, 1.6); ripple(x, y, z, 0.6 + strength * 0.6, 1.1);
  }
  function bubble(x, y, z, surface) { emit(bubbles, x + (Math.random() - 0.5) * 0.4, y, z + (Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 0.3, 1.2 + Math.random(), (Math.random() - 0.5) * 0.3, 3, surface); }

  // underwater overlay (DOM) + fog swap
  const overlay = document.createElement('div'); overlay.className = 'underwater'; document.getElementById('ui').append(overlay);
  let under = false;
  function setUnderwater(on, scn) { // call every frame after the sky (it rewrites fog each frame)
    if (on !== under) { under = on; overlay.classList.toggle('on', on); }
    if (on && scn.fog) { scn.fog.near = 0.5; scn.fog.far = 34; scn.fog.color.set(0x1d86ad); scn.background.set(0x1d86ad); }
  }

  function update(dt) {
    for (const r of ripples) {
      if (r.life <= 0) continue;
      r.life -= dt; const k = 1 - r.life / r.max;
      r.m.scale.setScalar(0.3 + k * 2.2 * r.size); r.m.material.opacity = (1 - k) * 0.55;
      if (r.life <= 0) r.m.visible = false;
    }
    for (const sys of [drops, bubbles]) {
      const p = sys.pos, v = sys.vel;
      for (let i = 0; i < sys.n; i++) {
        if (sys.life[i] <= 0) continue;
        sys.life[i] -= dt;
        if (sys === drops) v[i * 3 + 1] -= 14 * dt;
        p[i * 3] += v[i * 3] * dt; p[i * 3 + 1] += v[i * 3 + 1] * dt; p[i * 3 + 2] += v[i * 3 + 2] * dt;
        const done = sys === drops ? p[i * 3 + 1] < sys.floor[i] && v[i * 3 + 1] < 0 : p[i * 3 + 1] > sys.floor[i];
        if (done || sys.life[i] <= 0) { sys.life[i] = 0; p[i * 3 + 1] = -999; }
      }
      sys.pts.geometry.attributes.position.needsUpdate = true;
    }
  }
  return { ripple, splash, bubble, update, setUnderwater, get underwater() { return under; } };
}
