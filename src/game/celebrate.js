// Level-up celebration: for 10 seconds a spotlight shines on the player, a glowing light cone and confetti fall around them,
// the character dances and a big banner says "You reached a new level!".
import * as THREE from 'three';
import { h } from '../ui/dom.js';
import { L } from '../core/i18n.js';
import { Lamp } from '../world/lightrig.js';

const DUR = 10;
export function createCelebration(scene, player) {
  const g = new THREE.Group(); g.visible = false; scene.add(g);
  const spot = new Lamp(0xfff2c4, 0, 12, 1.2); spot.position.set(0, 4.4, 0.8); g.add(spot);
  // soft light beam + a glowing ring on the floor
  const beamM = new THREE.MeshBasicMaterial({ color: 0xfff2b0, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 2.1, 9, 32, 1, true), beamM); beam.position.y = 4.5; g.add(beam);
  const ringM = new THREE.MeshBasicMaterial({ color: 0xffe27a, transparent: true, opacity: 0.55, depthWrite: false });
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.5, 2.1, 48), ringM); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.04; g.add(ring);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1.5, 48), new THREE.MeshBasicMaterial({ color: 0xfff6d0, transparent: true, opacity: 0.35, depthWrite: false })); disc.rotation.x = -Math.PI / 2; disc.position.y = 0.035; g.add(disc);
  // confetti and stars
  const COLS = [0xff5fa2, 0xffd34e, 0x6ec6ff, 0x8be08b, 0xb46bff, 0xff9f5a];
  const bits = [];
  const confGeo = new THREE.PlaneGeometry(0.12, 0.2), starGeo = new THREE.OctahedronGeometry(0.13);
  for (let i = 0; i < 90; i++) {
    const star = i % 6 === 0;
    const m = new THREE.Mesh(star ? starGeo : confGeo, new THREE.MeshBasicMaterial({ color: COLS[i % COLS.length], side: THREE.DoubleSide }));
    g.add(m); bits.push({ m, a: Math.random() * Math.PI * 2, r: 0.4 + Math.random() * 2.2, y: Math.random() * 8, v: 0.9 + Math.random() * 1.4, spin: (Math.random() - 0.5) * 8 });
  }
  let banner = null, t = 0, lvl = 0, endAt = 0;   // real-time seconds, so it lasts 10 s even when the frame rate drops
  function start(level) {
    lvl = level; t = DUR; endAt = performance.now() + DUR * 1000; g.visible = true;
    banner?.remove();
    banner = h('div', { class: 'lvl-banner' },
      h('div', { class: 'lvl-burst' }), h('div', { class: 'lvl-star' }, '★'),
      h('b', {}, L({ en: 'You reached a new level!', he: 'עלית לרמה חדשה!' })),
      h('span', { class: 'lvl-num' }, L({ en: `Level ${level}`, he: `רמה ${level}` })));
    document.body.append(banner);
  }
  function update(dt) {
    if (t <= 0) return;
    t = (endAt - performance.now()) / 1000;
    const p = player.pos;
    g.position.set(p.x, p.y || 0, p.z);
    const fadeIn = Math.min(1, (DUR - t) * 2), fadeOut = Math.min(1, t * 1.5), k = Math.min(fadeIn, fadeOut);
    spot.intensity = 46 * k; beamM.opacity = 0.22 * k; ringM.opacity = 0.55 * k * (0.75 + 0.25 * Math.sin(t * 6));
    ring.scale.setScalar(1 + 0.08 * Math.sin(t * 5)); beam.rotation.y += dt * 0.6;
    for (const b of bits) {
      b.y -= b.v * dt; if (b.y < 0) b.y = 8; b.a += dt * 0.6;
      b.m.position.set(Math.cos(b.a) * b.r, b.y, Math.sin(b.a) * b.r);
      b.m.rotation.x += b.spin * dt; b.m.rotation.y += b.spin * 0.7 * dt; b.m.visible = k > 0.05;
    }
    player.dancing = true;                       // the character dances (walking away stops it; standing still resumes)
    if (t <= 0) { g.visible = false; spot.intensity = 0; player.dancing = false; banner?.classList.add('out'); const b = banner; setTimeout(() => b?.remove(), 500); banner = null; }
  }
  return { start, update, get active() { return t > 0 && performance.now() < endAt; }, get level() { return lvl; } };
}
