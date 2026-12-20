// Walkable interiors, generated per place type. Built far from the city at IX and swapped on enter/exit.
import * as THREE from 'three';
import { toon, basic, mesh, textTexture } from './mats.js';
import { buildCharacter, randomLook } from './character.js';
import { L } from '../core/i18n.js';

export const IX = 3000, IZ = 0;
const W = 26, D = 20;

const THEMES = {
  food: { floor: 0xf3d9b1, wall: 0xfff4e6, accent: 0xff7f6e },
  clothing: { floor: 0xf5f0ff, wall: 0xffffff, accent: 0xb69cff },
  grocery: { floor: 0xe9f5e9, wall: 0xffffff, accent: 0x4caf50 },
  bank: { floor: 0xe6ebf2, wall: 0xf7f9fc, accent: 0x2b6cb0 },
  cityhall: { floor: 0xeadfcf, wall: 0xfffaf0, accent: 0x8b5e34 },
  library: { floor: 0xc9a27a, wall: 0xfff1dc, accent: 0x7a4b2a },
  hospital: { floor: 0xeef7fb, wall: 0xffffff, accent: 0x4fc3f7 },
  pets: { floor: 0xfff0d9, wall: 0xfffaf2, accent: 0xff9f43 },
  school: { floor: 0xf7e9c6, wall: 0xfffbe8, accent: 0x3d9970 },
  cinema: { floor: 0x3b2559, wall: 0x2a1840, accent: 0xff4d6d },
  bowling: { floor: 0xd9b382, wall: 0x2b2d42, accent: 0x5ad1e6 },
  hotel: { floor: 0xf1e4cc, wall: 0xfffaf0, accent: 0xd4a373 },
  dealer: { floor: 0xe6e9ef, wall: 0xffffff, accent: 0x222222 },
  home: { floor: 0xe9cfa9, wall: 0xfdf6ec, accent: 0x9c89b8 },
};

export function buildInterior(scene, place, opts = {}) {
  const g = new THREE.Group(); g.position.set(IX, 0, IZ); scene.add(g);
  const th = THEMES[place.type] || THEMES.food;
  const zones = [];
  const colliders = [];
  const npcs = [];
  const box = (x1, x2, z1, z2) => colliders.push({ minX: IX + x1, maxX: IX + x2, minZ: IZ + z1, maxZ: IZ + z2 });
  const add = (o) => (g.add(o), o);

  // shell
  const floor = add(mesh(new THREE.BoxGeometry(W, 0.2, D), toon(th.floor), 0, -0.1, 0)); floor.receiveShadow = true;
  const wallM = toon(th.wall);
  add(mesh(new THREE.BoxGeometry(W, 8, 0.4), wallM, 0, 4, -D / 2));
  add(mesh(new THREE.BoxGeometry(0.4, 8, D), wallM, -W / 2, 4, 0));
  add(mesh(new THREE.BoxGeometry(0.4, 8, D), wallM, W / 2, 4, 0));
  add(mesh(new THREE.BoxGeometry(W / 2 - 2, 8, 0.4), wallM, -W / 4 - 1, 4, D / 2));
  add(mesh(new THREE.BoxGeometry(W / 2 - 2, 8, 0.4), wallM, W / 4 + 1, 4, D / 2));
  add(mesh(new THREE.BoxGeometry(4, 2.5, 0.4), wallM, 0, 6.75, D / 2));
  add(mesh(new THREE.BoxGeometry(W, 0.6, 0.5), toon(th.accent), 0, 0.3, -D / 2 + 0.3));
  // exit door
  add(mesh(new THREE.BoxGeometry(3.6, 5.4, 0.2), basic(0xbfe6ff), 0, 2.7, D / 2 + 0.1));
  const mat = add(mesh(new THREE.CircleGeometry(1.4, 20), basic(0x7c5cff, { transparent: true, opacity: 0.5 }), 0, 0.02, D / 2 - 1.4, false)); mat.rotation.x = -Math.PI / 2;
  zones.push({ kind: 'exit', x: IX, z: IZ + D / 2 - 1.2, r: 1.8 });
  box(-W / 2 - 1, -W / 2 + 0.3, -D / 2, D / 2); box(W / 2 - 0.3, W / 2 + 1, -D / 2, D / 2); box(-W / 2, W / 2, -D / 2 - 1, -D / 2 + 0.3);
  box(-W / 2, -2, D / 2 - 0.3, D / 2 + 1); box(2, W / 2, D / 2 - 0.3, D / 2 + 1);
  box(-2, 2, D / 2 + 0.6, D / 2 + 2);
  // title on back wall
  const title = add(new THREE.Mesh(new THREE.PlaneGeometry(10, 2.5), new THREE.MeshBasicMaterial({ map: textTexture(`${place.icon} ${L(place.name)}`, { bg: '#ffffff', fg: '#3b2d6b' }), transparent: true })));
  title.position.set(0, 6, -D / 2 + 0.25);
  // light
  const light = new THREE.PointLight(0xfff1d6, 60, 40, 1.5); light.position.set(0, 7, 0); g.add(light);
  const lamp = add(mesh(new THREE.SphereGeometry(0.5, 10, 8), basic(0xfff3c4), 0, 7.6, 0, false));

  function clerk(x, z, look) {
    const c = buildCharacter(look || randomLook());
    c.root.position.set(IX + x, 0, IZ + z);
    scene.add(c.root);
    npcs.push(c);
    return c;
  }
  function counter(x, z, w = 8, color = th.accent, tab = 'main', label = null) {
    add(mesh(new THREE.BoxGeometry(w, 1.3, 1.6), toon(color), x, 0.65, z));
    add(mesh(new THREE.BoxGeometry(w + 0.2, 0.15, 1.8), toon(0xffffff), x, 1.35, z));
    box(x - w / 2, x + w / 2, z - 0.8, z + 0.8);
    zones.push({ kind: 'panel', tab, x: IX + x, z: IZ + z + 2, r: 2.4, label });
  }
  function shelf(x, z, rot = 0, colors = [0xff7f6e, 0x6ec6ff, 0xffd34e, 0x9dff3a]) {
    const s = new THREE.Group(); s.position.set(x, 0, z); s.rotation.y = rot; g.add(s);
    s.add(mesh(new THREE.BoxGeometry(5, 3.2, 1), toon(0xffffff), 0, 1.6, 0));
    for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++) s.add(mesh(new THREE.BoxGeometry(0.7, 0.6, 0.5), toon(colors[(i + r) % colors.length]), -2 + i, 0.6 + r * 1, 0.3));
    const hw = rot ? 0.6 : 2.6, hd = rot ? 2.6 : 0.6;
    box(x - hw, x + hw, z - hd, z + hd);
  }
  function table(x, z) {
    add(mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.12, 16), toon(0xffffff), x, 1.2, z));
    add(mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.2, 8), toon(0x555555), x, 0.6, z));
    for (const a of [0, Math.PI]) add(mesh(new THREE.BoxGeometry(0.8, 0.8, 0.8), toon(th.accent), x + Math.cos(a) * 1.8, 0.4, z + Math.sin(a) * 1.8));
    colliders.push({ x: IX + x, z: IZ + z, r: 1.3 });
  }
  const rack = (x, z, color) => {
    add(mesh(new THREE.BoxGeometry(4, 0.1, 0.1), toon(0xaaaaaa), x, 3, z));
    for (const sx of [-2, 2]) add(mesh(new THREE.BoxGeometry(0.1, 3, 0.1), toon(0xaaaaaa), x + sx, 1.5, z));
    for (let i = 0; i < 6; i++) add(mesh(new THREE.BoxGeometry(0.5, 1.4, 0.9), toon([color, 0xffffff, 0xff9ec7, 0x6ec6ff][i % 4]), x - 1.6 + i * 0.65, 2.2, z));
    box(x - 2, x + 2, z - 0.6, z + 0.6);
  };

  const t = place.type;
  if (t === 'food') {
    counter(0, -6, 10);
    clerk(0, -8.2);
    add(mesh(new THREE.BoxGeometry(6, 2.5, 0.8), toon(0x6b4a2f), 0, 3.5, -D / 2 + 0.6));
    table(-7, 2); table(7, 2); table(-7, 6); table(7, 6);
  } else if (t === 'clothing') {
    counter(7, -6, 6, th.accent, 'main');
    clerk(7, -8.2);
    rack(-7, -5, 0xb69cff); rack(-7, 1, 0x9ad0ff); rack(1, 1, 0xffd34e);
    add(mesh(new THREE.BoxGeometry(2.5, 4.5, 0.2), new THREE.MeshPhongMaterial({ color: 0xdfefff, shininess: 120 }), -W / 2 + 0.4, 2.5, 6)).rotation.y = Math.PI / 2;
    zones.push({ kind: 'panel', tab: 'mirror', x: IX - W / 2 + 2, z: IZ + 6, r: 2, label: 'mirror' });
  } else if (t === 'grocery') {
    counter(6, 5, 5);
    clerk(6, 3);
    shelf(-7, -6); shelf(0, -6, 0, [0xff5252, 0xffeb3b, 0x8bc34a]); shelf(-7, 0, 0, [0x29b6f6, 0xffffff]); shelf(0, 0, 0, [0xffa726, 0x8d6e63]);
    zones[zones.length - 1].z = IZ + 7.2;
  } else if (t === 'bank') {
    counter(0, -6, 14);
    clerk(-4, -8.2); clerk(4, -8.2);
    add(mesh(new THREE.BoxGeometry(1.6, 3, 1), toon(0x2b6cb0), 10, 1.5, 4)); add(mesh(new THREE.BoxGeometry(1.2, 0.8, 0.1), basic(0x9fe6ff), 10, 2.2, 3.45));
    box(9.2, 10.8, 3.5, 4.5);
    zones.push({ kind: 'panel', tab: 'atm', x: IX + 10, z: IZ + 2.4, r: 1.8, label: 'atm' });
  } else if (t === 'cityhall') {
    counter(-5, -5, 7, 0x8b5e34, 'tasks');
    clerk(-5, -7.2);
    add(mesh(new THREE.BoxGeometry(5, 1.4, 2.4), toon(0x5c3d22), 7, 0.7, -6)); box(4.5, 9.5, -7.2, -4.8);
    const mayor = clerk(7, -8.2, { skin: 0xe0a47a, hair: 'short', hairColor: 0xf4f0e8, eyeColor: 0x3b2a1a, face: 'smile', top: 'top_jacket_white', bottom: 'bot_pants_black', shoes: 'shoes_black', hat: null, glasses: 'glasses_round', bag: null, necklace: null });
    mayor.isMayor = true;
    zones.push({ kind: 'panel', tab: 'mayor', x: IX + 7, z: IZ - 3, r: 2.2, label: 'mayor' });
    add(mesh(new THREE.BoxGeometry(1.2, 1.6, 1.2), toon(0xd62828), -10, 0.8, 5)); box(-10.6, -9.4, 4.4, 5.6);
    zones.push({ kind: 'panel', tab: 'suggest', x: IX - 8, z: IZ + 5, r: 1.8, label: 'suggest' });
    add(mesh(new THREE.BoxGeometry(3, 4, 0.2), toon(0xffd166), 10, 3, -D / 2 + 0.3));
    zones.push({ kind: 'panel', tab: 'projects', x: IX + 10, z: IZ - D / 2 + 2.5, r: 2, label: 'projects' });
  } else if (t === 'library') {
    for (let i = 0; i < 4; i++) shelf(-9 + i * 6, -8, 0, [0x7a4b2a, 0xb23a48, 0x2f6690, 0x3d9970]);
    zones.push({ kind: 'panel', tab: 'books', x: IX - 3, z: IZ - 5.5, r: 3, label: 'books' });
    for (const x of [6, 9]) { add(mesh(new THREE.BoxGeometry(2.2, 1.2, 1.2), toon(0xffffff), x, 0.6, 3)); add(mesh(new THREE.BoxGeometry(1.2, 0.9, 0.1), basic(0x6ec6ff), x, 1.7, 2.8)); }
    box(4.8, 10.2, 2.4, 3.6);
    zones.push({ kind: 'panel', tab: 'computer', x: IX + 7.5, z: IZ + 5, r: 2.2, label: 'computer' });
    counter(-7, 4, 5, 0x7a4b2a, 'main'); clerk(-7, 2);
    zones[zones.length - 1].z = IZ + 6.2;
    add(mesh(new THREE.BoxGeometry(4, 0.6, 2), toon(0x9c89b8), 0, 0.3, 4)); box(-2, 2, 3, 5);
  } else if (t === 'hospital') {
    counter(0, -6, 10, 0x4fc3f7, 'main');
    clerk(0, -8.2, { ...randomLook(), top: 'top_tee_white', bottom: 'bot_pants_black' });
    for (const x of [-9, 9]) { add(mesh(new THREE.BoxGeometry(3, 1, 5.5), toon(0xffffff), x, 0.5, 3)); add(mesh(new THREE.BoxGeometry(3, 0.3, 1.4), toon(0x9fd9ff), x, 1.1, 1)); box(x - 1.5, x + 1.5, 0.25, 5.75); }
  } else if (t === 'pets') {
    counter(6, -6, 7, 0xff9f43, 'main'); clerk(6, -8.2);
    for (let i = 0; i < 3; i++) {
      add(mesh(new THREE.BoxGeometry(3, 2.4, 2.4), new THREE.MeshLambertMaterial({ color: 0xe0f4ff, transparent: true, opacity: 0.5 }), -9 + i * 4, 1.2, -6.5));
      add(mesh(new THREE.SphereGeometry(0.6, 10, 8), toon([0xd2a679, 0x777777, 0xffffff][i]), -9 + i * 4, 0.7, -6.5));
    }
    box(-11, 0, -8, -5);
  } else if (t === 'school') {
    add(mesh(new THREE.BoxGeometry(10, 3.5, 0.2), toon(0x2f5d50), 0, 3.5, -D / 2 + 0.35));
    counter(0, -5, 4, 0x8b5e34, 'main');
    clerk(0, -7.2, { ...randomLook(), glasses: 'glasses_round' });
    for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) {
      const x = -7.5 + c * 5, z = 0.5 + r * 4;
      add(mesh(new THREE.BoxGeometry(2.2, 1, 1.2), toon(0xd4a373), x, 0.9, z)); box(x - 1.1, x + 1.1, z - 0.6, z + 0.6);
      if ((r + c) % 2 === 0) { const kid = clerk(x, z + 1.2); kid.root.rotation.y = Math.PI; kid.root.scale.setScalar(0.8); }
    }
  } else if (t === 'cinema') {
    add(mesh(new THREE.PlaneGeometry(18, 7), basic(0xf8f8ff), 0, 4.5, -D / 2 + 0.3, false));
    for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) { const x = -7.5 + c * 3, z = -1 + r * 3; add(mesh(new THREE.BoxGeometry(2, 1, 1.4), toon(0xc1121f), x, 0.5, z)); }
    box(-9, 9, -1.8, 6.8);
    counter(9, 8, 4, th.accent, 'main'); zones[zones.length - 1].z = IZ + 6; zones[zones.length - 1].x = IX + 9;
    clerk(9, 9.6).root.rotation.y = Math.PI;
    light.intensity = 25;
  } else if (t === 'bowling') {
    for (let i = 0; i < 3; i++) {
      const x = -8 + i * 5;
      add(mesh(new THREE.BoxGeometry(3, 0.1, 15), toon(0xe9c891), x, 0.05, -2));
      for (let k = 0; k < 6; k++) add(mesh(new THREE.CylinderGeometry(0.12, 0.2, 0.8, 8), toon(0xffffff), x - 0.6 + (k % 3) * 0.6, 0.45, -8.5 - Math.floor(k / 3) * 0.6));
      box(x - 1.5, x + 1.5, -9.5, 4.5);
    }
    zones.push({ kind: 'panel', tab: 'bowl', x: IX - 3, z: IZ + 6.5, r: 3, label: 'bowl' });
    for (let i = 0; i < 2; i++) { add(mesh(new THREE.BoxGeometry(1.6, 3, 1.4), toon([0xff4d6d, 0x5ad1e6][i]), 8 + i * 2.4, 1.5, -7)); add(mesh(new THREE.BoxGeometry(1.2, 1, 0.1), basic(0xfff27a), 8 + i * 2.4, 2.2, -6.25)); }
    box(7, 12, -7.8, -6.2);
    zones.push({ kind: 'panel', tab: 'arcade', x: IX + 9.2, z: IZ - 4.6, r: 2, label: 'arcade' });
    counter(9, 4, 4, th.accent, 'main'); clerk(9, 2);
    zones[zones.length - 1].z = IZ + 6.2;
  } else if (t === 'hotel') {
    counter(0, -6, 10, th.accent, 'main'); clerk(0, -8.2);
    for (const x of [-8, 8]) { add(mesh(new THREE.BoxGeometry(4.5, 1, 2), toon(0x9c6644), x, 0.5, 4)); add(mesh(new THREE.BoxGeometry(4.5, 1.4, 0.6), toon(0x9c6644), x, 1.2, 4.9)); box(x - 2.25, x + 2.25, 3, 5.2); }
    zones.push({ kind: 'panel', tab: 'rest', x: IX - 8, z: IZ + 1.8, r: 2.2, label: 'rest' });
  } else if (t === 'dealer') {
    counter(8, -6, 6, 0x222222, 'main'); clerk(8, -8.2);
    const cols = [0xff4d6d, 0x3a86ff, 0xffbe0b];
    cols.forEach((c, i) => {
      const x = -8 + i * 6, z = 2;
      add(mesh(new THREE.CylinderGeometry(2.6, 2.6, 0.2, 24), toon(0xdddddd), x, 0.1, z));
      add(mesh(new THREE.BoxGeometry(2.2, 1, 4.2), toon(c), x, 0.8, z)); add(mesh(new THREE.BoxGeometry(1.9, 0.8, 2.2), toon(0xcfe8ff), x, 1.6, z - 0.2));
      colliders.push({ x: IX + x, z: IZ + z, r: 2.6 });
    });
  } else if (t === 'home') {
    const s = opts.home || {};
    const wall = s.wall ?? th.wall;
    g.children.forEach((c) => { if (c.material === wallM) c.material = toon(wall); });
    floor.material = toon(s.floor ?? th.floor);
    // bed
    add(mesh(new THREE.BoxGeometry(4, 0.9, 6), toon(0xffffff), -9, 0.45, -5)); add(mesh(new THREE.BoxGeometry(4, 0.3, 3.5), toon(s.accent ?? 0x9c89b8), -9, 1.05, -3.8));
    add(mesh(new THREE.BoxGeometry(4, 2, 0.4), toon(0x8b5e34), -9, 1, -8)); box(-11, -7, -8.2, -2);
    zones.push({ kind: 'panel', tab: 'sleep', x: IX - 9, z: IZ - 0.6, r: 2, label: 'sleep' });
    // wardrobe
    add(mesh(new THREE.BoxGeometry(4, 5, 1.6), toon(0xd4a373), 9, 2.5, -8.6)); add(mesh(new THREE.BoxGeometry(0.1, 4.6, 0.1), toon(0x5c3d22), 9, 2.5, -7.75));
    box(7, 11, -9.6, -7.8);
    zones.push({ kind: 'panel', tab: 'wardrobe', x: IX + 9, z: IZ - 6, r: 2.2, label: 'wardrobe' });
    // sofa + tv + rug
    add(mesh(new THREE.BoxGeometry(6, 1, 2.2), toon(s.accent ?? 0x9c89b8), 0, 0.5, 5)); add(mesh(new THREE.BoxGeometry(6, 1.6, 0.6), toon(s.accent ?? 0x9c89b8), 0, 1.1, 6)); box(-3, 3, 3.9, 6.4);
    add(mesh(new THREE.BoxGeometry(5, 3, 0.2), basic(0x111111), 0, 3, -D / 2 + 0.4)); add(mesh(new THREE.BoxGeometry(4.6, 2.6, 0.05), basic(0x3a86ff), 0, 3, -D / 2 + 0.52, false));
    const rug = add(mesh(new THREE.CircleGeometry(3.5, 24), toon(s.rug ?? 0xf4a261), 0, 0.02, 0, false)); rug.rotation.x = -Math.PI / 2;
    zones.push({ kind: 'panel', tab: 'decor', x: IX, z: IZ + 2, r: 2, label: 'decor' });
    for (const [x, z] of [[-11.5, 8], [11.5, 8]]) { add(mesh(new THREE.CylinderGeometry(0.6, 0.45, 1, 10), toon(0xe76f51), x, 0.5, z)); add(mesh(new THREE.IcosahedronGeometry(1, 0), toon(0x52b788), x, 1.8, z)); }
  }

  const spawn = { x: IX, z: IZ + D / 2 - 3, rot: Math.PI };
  function update(dt, playerPos) {
    for (const n of npcs) {
      n.animate(dt, 0);
      const dx = playerPos.x - n.root.position.x, dz = playerPos.z - n.root.position.z;
      if (Math.hypot(dx, dz) < 8) n.root.rotation.y = Math.atan2(dx, dz);
    }
  }
  function dispose() {
    scene.remove(g);
    npcs.forEach((n) => scene.remove(n.root));
    g.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
    light.dispose();
  }
  return { group: g, zones, colliders, spawn, update, dispose, bounds: { minX: IX - W / 2, maxX: IX + W / 2, minZ: IZ - D / 2, maxZ: IZ + D / 2 + 2 } };
}
