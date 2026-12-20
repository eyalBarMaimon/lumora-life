// Stylized character builder (player, NPCs, creator preview). Faces +Z.
import * as THREE from 'three';
import { toon, mesh } from './mats.js';
import { clothById } from './data.js';

export const SKINS = [0xffe0c7, 0xf1c7a5, 0xe0a47a, 0xc68654, 0x8d5a3b, 0x5c3a24];
export const HAIR_COLORS = [0x1c1410, 0x4a2f1b, 0x8b5a2b, 0xe6c068, 0xd9472b, 0xf4f0e8, 0xff7eb6, 0x6c8cff];
export const EYE_COLORS = [0x3b2a1a, 0x2e6fd8, 0x2f9e57, 0x8a5a2b, 0x7a4cc2, 0x222222];
export const HAIRS = ['short', 'long', 'bun', 'spiky', 'curly', 'bald'];
export const FACES = ['smile', 'grin', 'calm'];

const G = {
  leg: new THREE.CylinderGeometry(0.17, 0.15, 0.8, 10),
  legHalf: new THREE.CylinderGeometry(0.175, 0.17, 0.4, 10),
  shoe: new THREE.BoxGeometry(0.3, 0.18, 0.42),
  torso: new THREE.CylinderGeometry(0.36, 0.4, 0.72, 14),
  arm: new THREE.CylinderGeometry(0.11, 0.1, 0.62, 8),
  sleeve: new THREE.CylinderGeometry(0.13, 0.13, 0.28, 8),
  hand: new THREE.SphereGeometry(0.12, 10, 8),
  head: new THREE.SphereGeometry(0.56, 24, 18),
  eye: new THREE.SphereGeometry(0.085, 12, 10),
  shine: new THREE.SphereGeometry(0.03, 6, 6),
  cheek: new THREE.SphereGeometry(0.08, 8, 6),
  hairCap: new THREE.SphereGeometry(0.6, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.55),
  skirt: new THREE.ConeGeometry(0.55, 0.6, 16, 1, true),
  dress: new THREE.ConeGeometry(0.62, 0.9, 16, 1, true),
};

export function buildCharacter(look) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const parts = {};
  const self = { root, body, parts, phase: 0, look: null, setLook, animate, wave: 0 };

  function setLook(lk) {
    self.look = { ...lk };
    body.clear();
    const skin = toon(lk.skin);
    const top = clothById[lk.top] || clothById.top_tee_white;
    const bot = clothById[lk.bottom] || clothById.bot_jeans;
    const shoes = clothById[lk.shoes] || clothById.shoes_white;
    const topM = toon(top.color);
    const botM = toon(bot.color);
    const isDress = top.style === 'dress';

    // legs (pivot at hip)
    parts.legs = [-0.18, 0.18].map((x) => {
      const pivot = new THREE.Group(); pivot.position.set(x, 0.92, 0);
      const fullCover = !isDress && bot.style === 'pants';
      const leg = mesh(G.leg, fullCover ? botM : skin, 0, -0.4, 0); pivot.add(leg);
      if (!isDress && bot.style === 'shorts') pivot.add(mesh(G.legHalf, botM, 0, -0.2, 0));
      pivot.add(mesh(G.shoe, toon(shoes.color), 0, -0.82, 0.05));
      body.add(pivot); return pivot;
    });
    if (!isDress && bot.style === 'skirt') { const s = mesh(G.skirt, botM, 0, 0.72, 0); body.add(s); }
    // torso
    const torso = mesh(G.torso, topM, 0, 1.26, 0); body.add(torso);
    if (isDress) body.add(mesh(G.dress, topM, 0, 0.62, 0));
    if (top.style === 'jacket') { body.add(mesh(new THREE.BoxGeometry(0.22, 0.66, 0.1), toon(0xffffff), 0, 1.26, 0.35)); }
    if (top.style === 'hoodie') { const hood = mesh(new THREE.TorusGeometry(0.3, 0.1, 8, 16), topM, 0, 1.62, -0.18); hood.rotation.x = Math.PI / 2.4; body.add(hood); }
    // arms (pivot at shoulder)
    const longSleeve = top.style === 'hoodie' || top.style === 'jacket';
    parts.arms = [-0.5, 0.5].map((x) => {
      const pivot = new THREE.Group(); pivot.position.set(x, 1.56, 0);
      pivot.add(mesh(G.arm, longSleeve ? topM : skin, 0, -0.3, 0));
      if (!longSleeve && !isDress) pivot.add(mesh(G.sleeve, topM, 0, -0.1, 0));
      if (isDress) pivot.add(mesh(G.sleeve, topM, 0, -0.06, 0));
      pivot.add(mesh(G.hand, skin, 0, -0.64, 0));
      pivot.rotation.z = x < 0 ? -0.08 : 0.08;
      body.add(pivot); return pivot;
    });
    // head
    const head = new THREE.Group(); head.position.y = 2.15; body.add(head); parts.head = head;
    head.add(mesh(G.head, skin));
    const eyeM = toon(lk.eyeColor || 0x3b2a1a);
    for (const x of [-0.2, 0.2]) {
      const e = mesh(G.eye, eyeM, x, 0.02, 0.5, false); e.scale.set(1, 1.35, 0.6); head.add(e);
      head.add(mesh(G.shine, toon(0xffffff), x + 0.03, 0.07, 0.56, false));
      const ch = mesh(G.cheek, toon(0xff9aa2), x * 1.6, -0.15, 0.45, false); ch.scale.set(1, 0.6, 0.4); head.add(ch);
    }
    const mouthM = toon(0x7a2e2e);
    if (lk.face === 'grin') { const m = mesh(new THREE.SphereGeometry(0.11, 12, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mouthM, 0, -0.2, 0.5, false); m.scale.z = 0.5; head.add(m); }
    else if (lk.face === 'calm') head.add(mesh(new THREE.BoxGeometry(0.14, 0.03, 0.03), mouthM, 0, -0.2, 0.53, false));
    else { const m = mesh(new THREE.TorusGeometry(0.09, 0.022, 6, 12, Math.PI), mouthM, 0, -0.17, 0.52, false); m.rotation.z = Math.PI; head.add(m); }
    // hair
    const hairM = toon(lk.hairColor);
    const hs = lk.hair;
    if (hs !== 'bald') {
      const cap = mesh(G.hairCap, hairM, 0, 0.02, -0.03); cap.rotation.x = -0.25; head.add(cap);
      if (hs === 'long') { const back = mesh(new THREE.BoxGeometry(0.95, 0.9, 0.3), hairM, 0, -0.35, -0.35); head.add(back); }
      if (hs === 'bun') head.add(mesh(new THREE.SphereGeometry(0.24, 12, 10), hairM, 0, 0.6, -0.15));
      if (hs === 'spiky') for (let i = 0; i < 7; i++) { const c = mesh(new THREE.ConeGeometry(0.12, 0.35, 6), hairM, Math.cos(i) * 0.3, 0.5 + (i % 2) * 0.05, Math.sin(i) * 0.25 - 0.1); c.rotation.set(Math.sin(i) * 0.5, 0, -Math.cos(i) * 0.5); head.add(c); }
      if (hs === 'curly') for (let i = 0; i < 9; i++) head.add(mesh(new THREE.SphereGeometry(0.17, 8, 6), hairM, Math.cos(i * 0.7) * 0.45, 0.25 + Math.sin(i * 1.3) * 0.15, Math.sin(i * 0.7) * 0.35 - 0.15));
    }
    // accessories
    const hat = clothById[lk.hat];
    if (hat) {
      const m = toon(hat.color);
      if (hat.style === 'cap') { head.add(mesh(new THREE.SphereGeometry(0.62, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), m, 0, 0.12, 0)); head.add(mesh(new THREE.BoxGeometry(0.7, 0.05, 0.45), m, 0, 0.14, 0.55)); }
      if (hat.style === 'beanie') { const b = mesh(new THREE.SphereGeometry(0.63, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), m, 0, 0.1, 0); b.scale.y = 1.25; head.add(b); head.add(mesh(new THREE.SphereGeometry(0.12, 8, 6), toon(0xffffff), 0, 0.88, 0)); }
      if (hat.style === 'sunhat') { head.add(mesh(new THREE.CylinderGeometry(1.0, 1.0, 0.05, 24), m, 0, 0.32, 0)); head.add(mesh(new THREE.SphereGeometry(0.58, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), m, 0, 0.3, 0)); }
      if (hat.style === 'crown') { head.add(mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.22, 14, 1, true), m, 0, 0.62, 0)); for (let i = 0; i < 6; i++) head.add(mesh(new THREE.ConeGeometry(0.07, 0.2, 5), m, Math.cos(i) * 0.36, 0.82, Math.sin(i) * 0.36)); }
    }
    const gl = clothById[lk.glasses];
    if (gl) {
      const m = toon(gl.color);
      for (const x of [-0.2, 0.2]) {
        if (gl.style === 'round') head.add(mesh(new THREE.TorusGeometry(0.13, 0.025, 6, 16), m, x, 0.03, 0.55, false));
        else head.add(mesh(new THREE.BoxGeometry(0.3, 0.17, 0.04), toon(0x111111), x, 0.04, 0.56, false));
      }
      head.add(mesh(new THREE.BoxGeometry(0.14, 0.03, 0.03), m, 0, 0.06, 0.57, false));
    }
    const bag = clothById[lk.bag];
    if (bag) {
      if (bag.style === 'backpack') body.add(mesh(new THREE.BoxGeometry(0.6, 0.66, 0.3), toon(bag.color), 0, 1.3, -0.46));
      else parts.arms[1].add(mesh(new THREE.BoxGeometry(0.34, 0.28, 0.14), toon(bag.color), 0.05, -0.72, 0));
    }
    const neck = clothById[lk.necklace];
    if (neck) { const n = mesh(new THREE.TorusGeometry(0.3, 0.035, 6, 20), toon(neck.color, { emissive: neck.color, emissiveIntensity: 0.15 }), 0, 1.6, 0.05); n.rotation.x = Math.PI / 2.2; body.add(n); }
  }

  function animate(dt, speed) {
    // speed: 0 idle, ~1 walk, ~2 run
    if (speed > 0.05) self.phase += dt * (6 + speed * 4);
    const sw = Math.sin(self.phase) * Math.min(1, speed) * 0.7;
    parts.legs[0].rotation.x = sw; parts.legs[1].rotation.x = -sw;
    parts.arms[0].rotation.x = -sw * 0.9; parts.arms[1].rotation.x = sw * 0.9;
    if (self.wave > 0) { self.wave -= dt; parts.arms[1].rotation.z = 2.6 + Math.sin(self.wave * 14) * 0.3; parts.arms[1].rotation.x = 0; }
    else parts.arms[1].rotation.z = 0.08;
    body.position.y = speed > 0.05 ? Math.abs(Math.sin(self.phase)) * 0.08 : Math.sin(performance.now() / 600) * 0.02;
  }

  setLook(look);
  return self;
}

export function randomLook(rng = Math.random) {
  const pick = (a) => a[Math.floor(rng() * a.length)];
  const tops = ['top_tee_white', 'top_tee_coral', 'top_tee_sky', 'top_hoodie_lilac', 'top_jacket_denim', 'top_dress_sun', 'top_tee_neon', 'top_tee_tropic', 'top_hoodie_black'];
  return {
    skin: pick(SKINS), hair: pick(HAIRS.slice(0, 5)), hairColor: pick(HAIR_COLORS), eyeColor: pick(EYE_COLORS), face: pick(FACES),
    top: pick(tops), bottom: pick(['bot_jeans', 'bot_shorts_khaki', 'bot_skirt_pink', 'bot_pants_black', 'bot_shorts_wave']),
    shoes: pick(['shoes_white', 'shoes_black', 'shoes_red', 'shoes_flip']),
    hat: rng() < 0.25 ? pick(['hat_cap_red', 'hat_beanie', 'hat_sun']) : null,
    glasses: rng() < 0.2 ? pick(['glasses_round', 'glasses_sun']) : null,
    bag: rng() < 0.2 ? 'bag_backpack' : null, necklace: null,
  };
}
