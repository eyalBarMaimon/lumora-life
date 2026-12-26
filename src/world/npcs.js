// City residents: wander sidewalks, the plaza and the promenade; can be talked to; gather at concerts.
import * as THREE from 'three';
import { buildCharacter, randomLook } from './character.js';
import { BLOCKS, NPC_NAMES, NPC_LINES, WORLD, districtAt } from './data.js';
import { groundAt } from './terrain.js';
import { charRange } from './mats.js';

const SPECIAL = [
  { id: 'sailor', name: { en: 'Old Captain Rafi', he: 'רב החובל רפי' }, pos: [-20, WORLD.beachZ + 13], route: 'idle',
    look: { skin: 0xc68654, hair: 'bald', hairColor: 0xf4f0e8, eyeColor: 0x2e6fd8, face: 'calm', top: 'top_jacket_denim', bottom: 'bot_pants_black', shoes: 'shoes_black', hat: 'hat_beanie', glasses: null, bag: null, necklace: null } },
  { id: 'gardener', name: { en: 'Gardener Lily', he: 'הגננת לילי' }, pos: [-70, 95], route: 'idle',
    look: { skin: 0xf1c7a5, hair: 'bun', hairColor: 0xd9472b, eyeColor: 0x2f9e57, face: 'grin', top: 'top_tee_tropic', bottom: 'bot_shorts_khaki', shoes: 'shoes_white', hat: 'hat_sun', glasses: null, bag: null, necklace: null } },
];

export function createNPCs(scene, count = 34) {
  const list = [];
  let s = 99;
  const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  for (let i = 0; i < count; i++) {
    const c = buildCharacter(randomLook(rnd));
    scene.add(c.root);
    const kind = i < 6 ? 'plaza' : i < 10 ? 'beach' : 'block';
    const bx = BLOCKS[Math.floor(rnd() * 5)], bz = BLOCKS[Math.floor(rnd() * 4)];
    const n = { c, name: NPC_NAMES[i % NPC_NAMES.length], line: NPC_LINES[i % NPC_LINES.length], kind, bx, bz, t: rnd() * 100, speed: 1.6 + rnd() * 0.5, pause: 0, dir: rnd() < 0.5 ? 1 : -1, talking: 0 };
    n.pos = new THREE.Vector3();
    place(n, 0);
    list.push(n);
  }
  for (const sp of SPECIAL) {
    const c = buildCharacter(sp.look); scene.add(c.root);
    const n = { c, special: sp.id, name: sp.name, kind: 'idle', pos: new THREE.Vector3(sp.pos[0], 0, sp.pos[1]), t: 0, talking: 0 };
    c.root.position.copy(n.pos);
    list.push(n);
  }

  function place(n, dt) {
    if (n.kind === 'plaza') {
      const r = 17 + Math.sin(n.t * 0.05) * 3;
      const a = n.t * n.speed * 0.02 * n.dir;
      n.target = new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r);
    } else if (n.kind === 'beach') {
      n.target = new THREE.Vector3(Math.sin(n.t * 0.01 * n.speed) * 200, 0, WORLD.beachZ + 13 + (n.dir > 0 ? 1.2 : -1.2));
    } else if (n.kind === 'block') {
      // walk the sidewalk ring of a block
      const per = 4 * 64; let p = ((n.t * n.speed * n.dir) % per + per) % per;
      const h = 32;
      let x, z;
      if (p < 64) { x = -h + p; z = -h; } else if (p < 128) { x = h; z = -h + (p - 64); } else if (p < 192) { x = h - (p - 128); z = h; } else { x = -h; z = h - (p - 192); }
      n.target = new THREE.Vector3(n.bx + x, 0, n.bz + z);
    }
  }

  let concert = null;
  function update(dt, player, opts = {}) {
    concert = opts.concert ? opts.stage : null;
    const pp = player;
    for (const n of list) {
      const c = n.c;
      const dPlayer = Math.hypot(pp.x - n.pos.x, pp.z - n.pos.z);
      if (dPlayer > charRange()) { c.root.visible = false; if (n.kind !== 'idle') { n.t += dt; place(n, dt); n.pos.copy(n.target); } continue; }
      c.root.visible = true;
      let speed = 0;
      if (n.talking > 0) {
        n.talking -= dt;
        c.root.rotation.y = Math.atan2(pp.x - n.pos.x, pp.z - n.pos.z);
      } else if (concert && n.kind === 'plaza') {
        const i = list.indexOf(n);
        const tx = concert.x - 6 + (i % 3) * 3, tz = concert.z - 8 + Math.floor(i / 3) * 2.5;
        const dx = tx - n.pos.x, dz = tz - n.pos.z; const d = Math.hypot(dx, dz);
        if (d > 0.5) { n.pos.x += (dx / d) * 3 * dt; n.pos.z += (dz / d) * 3 * dt; c.root.rotation.y = Math.atan2(dx, dz); speed = 1; }
        else { c.root.rotation.y = Math.atan2(concert.x - n.pos.x, concert.z - n.pos.z); c.animate(dt, 0, 'dance'); }
      } else if (n.kind !== 'idle') {
        n.t += dt;
        place(n, dt);
        const dx = n.target.x - n.pos.x, dz = n.target.z - n.pos.z; const d = Math.hypot(dx, dz);
        if (d > 0.05) {
          const step = Math.min(d, n.speed * dt * 1.6);
          n.pos.x += (dx / d) * step; n.pos.z += (dz / d) * step;
          c.root.rotation.y = Math.atan2(dx, dz);
          speed = d > 0.2 ? n.speed / 4.3 : 0;
          if (d > 10) n.pos.copy(n.target);
        }
      }
      c.root.position.set(n.pos.x, groundAt(n.pos.x, n.pos.z), n.pos.z);
      c.setShadow?.(dPlayer < 40);
      if (!(concert && n.kind === 'plaza' && speed === 0)) c.animate(dt, speed);
    }
  }
  function nearest(p, maxD = 3) {
    let best = null, bd = maxD;
    for (const n of list) { if (!n.c.root.visible) continue; const d = Math.hypot(p.x - n.pos.x, p.z - n.pos.z); if (d < bd) { bd = d; best = n; } }
    return best;
  }
  function setVisible(v) { list.forEach((n) => (n.c.root.visible = v)); }
  return { list, update, nearest, setVisible, districtAt };
}
