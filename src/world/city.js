// Builds the 3D city of Lumora: districts, roads, buildings, props, landmarks, traffic.
import * as THREE from 'three';
import { toon, basic, mesh, textTexture } from './mats.js';
import { ROAD_LINES, ROAD_W, BLOCKS, BLOCK_HALF, WORLD, DISTRICTS, DISTRICT_GRID, PLACES, BUS_STOPS, doorOf, placeById } from './data.js';
import { L } from '../core/i18n.js';

let seed = 1234;
const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const rr = (a, b) => a + rnd() * (b - a);

export function buildCity(scene) {
  seed = 1234;
  const root = new THREE.Group();
  scene.add(root);
  const colliders = [];          // {minX,maxX,minZ,maxZ} or {x,z,r}
  const zones = [];              // interaction zones
  const signs = [];              // {mesh, place} for language refresh
  const animated = [];           // fn(dt, t)
  const night = { lamps: [], windows: [], glow: [] };
  const foliage = { main: toon(0x5cbf60), alt: toon(0x7fd36a), blossom: toon(0xffb3d9) };
  const box = (minX, maxX, minZ, maxZ) => colliders.push({ minX, maxX, minZ, maxZ });

  // ---------- ground ----------
  const grass = mesh(new THREE.PlaneGeometry(900, 900), toon(0x7ccf6e), 0, -0.02, 0, false);
  grass.rotation.x = -Math.PI / 2; grass.receiveShadow = true; root.add(grass);
  const grassMat = grass.material;

  // sand + sea
  const sand = mesh(new THREE.PlaneGeometry(900, 70), toon(0xf4dfa5), 0, 0.01, WORLD.beachZ + 30, false);
  sand.rotation.x = -Math.PI / 2; sand.receiveShadow = true; root.add(sand);
  const seaMat = new THREE.MeshPhongMaterial({ color: 0x3ec5e8, transparent: true, opacity: 0.88, shininess: 90, specular: 0xffffff });
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(900, 300, 60, 20), seaMat);
  sea.rotation.x = -Math.PI / 2; sea.position.set(0, 0.15, WORLD.seaZ + 150); root.add(sea);
  const seaPos = sea.geometry.attributes.position;
  animated.push((dt, t) => {
    for (let i = 0; i < seaPos.count; i++) { const x = seaPos.getX(i), y = seaPos.getY(i); seaPos.setZ(i, Math.sin(x * 0.08 + t * 1.2) * 0.25 + Math.cos(y * 0.1 + t) * 0.2); }
    seaPos.needsUpdate = true;
  });
  // foam line
  const foam = mesh(new THREE.PlaneGeometry(900, 2), basic(0xffffff, { transparent: true, opacity: 0.7 }), 0, 0.2, WORLD.seaZ, false);
  foam.rotation.x = -Math.PI / 2; root.add(foam);
  animated.push((dt, t) => { foam.position.z = WORLD.seaZ + Math.sin(t * 0.8) * 1.2; });

  // ---------- roads ----------
  const roadMat = toon(0x4b4f5c);
  const lineMat = basic(0xfff3c4);
  const span = 420;
  for (const v of ROAD_LINES) {
    const a = mesh(new THREE.PlaneGeometry(ROAD_W, span), roadMat, v, 0.03, 0, false); a.rotation.x = -Math.PI / 2; a.receiveShadow = true; root.add(a);
    const b = mesh(new THREE.PlaneGeometry(span, ROAD_W), roadMat, 0, 0.031, v, false); b.rotation.x = -Math.PI / 2; b.receiveShadow = true; root.add(b);
  }
  // dashed lane lines (instanced)
  const dashGeo = new THREE.PlaneGeometry(0.35, 2.4);
  const dashes = [];
  for (const v of ROAD_LINES) for (let p = -205; p <= 205; p += 6) {
    if (ROAD_LINES.some((q) => Math.abs(q - p) < 7)) continue;
    dashes.push([v, p, 0], [p, v, 1]);
  }
  const dashIM = new THREE.InstancedMesh(dashGeo, lineMat, dashes.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1);
  dashes.forEach(([x, z, rot], i) => { e.set(-Math.PI / 2, 0, rot ? Math.PI / 2 : 0); q.setFromEuler(e); m4.compose(new THREE.Vector3(x, 0.04, z), q, one); dashIM.setMatrixAt(i, m4); });
  root.add(dashIM);
  // crosswalks
  const zebra = basic(0xffffff);
  for (const x of ROAD_LINES) for (const z of ROAD_LINES) {
    for (let k = -2; k <= 2; k++) {
      for (const [dx, dz, rot] of [[k * 1.6, -8, 0], [k * 1.6, 8, 0], [-8, k * 1.6, 1], [8, k * 1.6, 1]]) {
        const s = mesh(new THREE.PlaneGeometry(0.8, 3), zebra, x + dx, 0.045, z + dz, false); s.rotation.set(-Math.PI / 2, 0, rot ? Math.PI / 2 : 0); root.add(s);
      }
    }
  }

  // ---------- blocks (sidewalk + district ground) ----------
  const sidewalk = toon(0xd9d4cc);
  BLOCKS.forEach((z, r) => BLOCKS.forEach((x, c) => {
    const d = DISTRICT_GRID[r][c];
    const sw = mesh(new THREE.BoxGeometry(BLOCK_HALF * 2, 0.25, BLOCK_HALF * 2), sidewalk, x, 0.12, z, false); sw.receiveShadow = true; root.add(sw);
    const g = mesh(new THREE.BoxGeometry(BLOCK_HALF * 2 - 5, 0.3, BLOCK_HALF * 2 - 5), toon(DISTRICTS[d].ground), x, 0.13, z, false); g.receiveShadow = true; root.add(g);
  }));

  // ---------- helpers ----------
  const winTexCache = new Map();
  function windowTexture(style) {
    if (winTexCache.has(style)) return winTexCache.get(style);
    const c = document.createElement('canvas'); c.width = 64; c.height = 64;
    const g = c.getContext('2d');
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, 64, 64);
    g.fillStyle = style === 'glass' ? '#9fc8ff' : '#7fa7d9';
    if (style === 'glass') g.fillRect(4, 6, 56, 50); else g.fillRect(16, 14, 32, 34);
    const tex = new THREE.CanvasTexture(c); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.colorSpace = THREE.SRGBColorSpace;
    const em = document.createElement('canvas'); em.width = 64; em.height = 64;
    const ge = em.getContext('2d'); ge.fillStyle = '#000'; ge.fillRect(0, 0, 64, 64); ge.fillStyle = '#ffd98a';
    if (style === 'glass') ge.fillRect(4, 6, 56, 50); else ge.fillRect(16, 14, 32, 34);
    const etex = new THREE.CanvasTexture(em); etex.wrapS = etex.wrapT = THREE.RepeatWrapping;
    winTexCache.set(style, [tex, etex]);
    return [tex, etex];
  }
  const winMatCache = new Map();
  function windowMat(color, cols, rows, style = 'win') {
    const key = `${color}-${cols}-${rows}-${style}`;
    if (winMatCache.has(key)) return winMatCache.get(key);
    const [tex, etex] = windowTexture(style);
    const map = tex.clone(); map.repeat.set(cols, rows); map.needsUpdate = true;
    const emap = etex.clone(); emap.repeat.set(cols, rows); emap.needsUpdate = true;
    const mat = new THREE.MeshLambertMaterial({ color, map, emissive: 0xffd98a, emissiveMap: emap, emissiveIntensity: 0 });
    night.windows.push(mat);
    winMatCache.set(key, mat);
    return mat;
  }
  function building(x, z, w, d, h, color, style = 'win', roof = null) {
    const floors = Math.max(1, Math.round(h / 3.2));
    const cols = Math.max(1, Math.round(w / 3.5));
    const colsD = Math.max(1, Math.round(d / 3.5));
    const matW = windowMat(color, cols, floors, style);
    const matD = windowMat(color, colsD, floors, style);
    const top = toon(new THREE.Color(color).multiplyScalar(0.85).getHex());
    const b = mesh(new THREE.BoxGeometry(w, h, d), [matD, matD, top, top, matW, matW], x, h / 2 + 0.25, z);
    root.add(b);
    colliders.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, h: h + (roof === 'pitched' ? h * 0.6 + 2 : 1) });
    if (roof === 'pitched') {
      const r = mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.75, h * 0.6 + 2, 4), toon(0xc8553d), x, h + 0.25 + (h * 0.6 + 2) / 2, z);
      r.rotation.y = Math.PI / 4; r.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d)); root.add(r);
    } else if (roof === 'flat') {
      root.add(mesh(new THREE.BoxGeometry(w + 0.6, 0.5, d + 0.6), toon(0xffffff), x, h + 0.5, z));
    } else if (roof === 'antenna') {
      root.add(mesh(new THREE.CylinderGeometry(0.15, 0.15, 6, 6), toon(0xdddddd), x, h + 3, z));
    }
    return b;
  }
  const trunkGeo = new THREE.CylinderGeometry(0.25, 0.35, 2.2, 6);
  const crownGeo = new THREE.IcosahedronGeometry(1.7, 0);
  const pineGeo = new THREE.ConeGeometry(1.6, 4.5, 7);
  const trunkMat = toon(0x8a5a35);
  const trees = { round: [], pine: [], palm: [] };
  function tree(x, z, kind = 'round', s = 1) {
    trees[kind].push([x, z, s]);
    colliders.push({ x, z, r: 0.6 * s });
  }
  function bench(x, z, rot = 0) {
    const g = new THREE.Group(); g.position.set(x, 0.25, z); g.rotation.y = rot;
    g.add(mesh(new THREE.BoxGeometry(2.4, 0.15, 0.7), toon(0xb07a4a), 0, 0.55, 0));
    g.add(mesh(new THREE.BoxGeometry(2.4, 0.6, 0.12), toon(0xb07a4a), 0, 0.95, -0.3));
    for (const sx of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(0.12, 0.55, 0.6), toon(0x444444), sx * 1.05, 0.27, 0));
    root.add(g);
  }

  // ---------- interactive places ----------
  for (const p of PLACES) {
    if (!p.size) continue;
    const [x, z] = p.pos; const [w, d, h] = p.size;
    const style = p.district === 'downtown' && h > 15 ? 'glass' : 'win';
    const roof = p.type === 'home' && (p.district === 'family' || p.district === 'beach') ? 'pitched' : p.district === 'luxury' ? 'flat' : null;
    building(x, z, w, d, h, p.color, style, roof);
    const door = doorOf(p);
    // door, awning, sign
    const dg = new THREE.Group(); dg.position.set(door.x, 0.25, door.z); dg.rotation.y = door.rot; root.add(dg);
    dg.add(mesh(new THREE.BoxGeometry(2.6, 3.4, 0.3), toon(0x6b4a2f), 0, 1.7, -1.2));
    dg.add(mesh(new THREE.BoxGeometry(1.0, 1.0, 0.1), basic(0xfff1b8), 0, 2.5, -1.0));
    const awn = mesh(new THREE.BoxGeometry(5, 0.25, 1.8), toon(p.type === 'home' ? 0xffffff : 0xff6b6b), 0, 3.9, -0.5); awn.rotation.x = 0.2; dg.add(awn);
    const pad = mesh(new THREE.CircleGeometry(1.4, 24), basic(0x7c5cff, { transparent: true, opacity: 0.55 }), 0, 0.03, 0.6, false); pad.rotation.x = -Math.PI / 2; dg.add(pad);
    animated.push((dt, t) => { pad.material.opacity = 0.35 + Math.sin(t * 3) * 0.2; });
    const signMesh = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(w * 0.8, 12), Math.min(w * 0.8, 12) / 4), new THREE.MeshBasicMaterial({ transparent: true }));
    signMesh.position.set(0, Math.min(h - 1, 6.2), -1.18); dg.add(signMesh);
    signs.push({ mesh: signMesh, place: p });
    zones.push({ kind: 'door', id: p.id, x: door.x + Math.sin(door.rot) * 0.6, z: door.z + Math.cos(door.rot) * 0.6, r: 2.4, place: p });
    // district flavor around special places
    if (p.id === 'home_villa') {
      const pool = mesh(new THREE.BoxGeometry(10, 0.2, 6), basic(0x44d1f0), x + 14, 0.32, z + 4, false); root.add(pool);
      root.add(mesh(new THREE.BoxGeometry(11, 0.15, 7), toon(0xffffff), x + 14, 0.26, z + 4, false));
      box(x + 9, x + 19, z + 1, z + 7);
      tree(x - 14, z + 6, 'palm', 1.2); tree(x + 22, z - 6, 'palm', 1.1);
    }
    if (p.id === 'home_family') {
      for (let i = -3; i <= 3; i++) root.add(mesh(new THREE.BoxGeometry(0.2, 1, 0.2), toon(0xffffff), x + 13, 0.75, z + i * 3));
      tree(x - 2, z + 14, 'round', 1.3); tree(x + 6, z - 14, 'round', 1.1);
      for (let i = 0; i < 8; i++) root.add(mesh(new THREE.SphereGeometry(0.4, 6, 5), toon([0xff6b9d, 0xffd166, 0xc77dff][i % 3]), x + 11, 0.6, z - 6 + i * 1.6, false));
    }
    if (p.id === 'cinema') {
      const marquee = new THREE.Mesh(new THREE.PlaneGeometry(10, 2.5), basic(0xffe066, { side: THREE.DoubleSide })); marquee.position.set(x - w / 2 - 0.4, 9, z); marquee.rotation.y = -Math.PI / 2; root.add(marquee);
      night.glow.push(marquee.material);
    }
  }
  function refreshSigns() {
    for (const s of signs) {
      s.mesh.material.map?.dispose();
      s.mesh.material.map = textTexture(`${s.place.icon} ${L(s.place.name)}`, { bg: '#ffffffee', fg: '#3b2d6b' });
      s.mesh.material.needsUpdate = true;
    }
    boardTitle.material.map?.dispose();
    boardTitle.material.map = textTexture(L({ en: '📋 City Board', he: '📋 לוח הודעות עירוני' }), { bg: '#7c5cff', fg: '#fff' });
    boardTitle.material.needsUpdate = true;
    for (const s of stopSigns) { s.mesh.material.map?.dispose(); s.mesh.material.map = textTexture(`🚌 ${L(s.stop.name)}`, { bg: '#2b7fff', fg: '#fff', font: 'bold 54px Rubik, Arial' }); s.mesh.material.needsUpdate = true; }
  }

  // ---------- filler buildings per block ----------
  const footprints = PLACES.filter((p) => p.size).map((p) => ({ x: p.pos[0], z: p.pos[1], w: p.size[0] + 10, d: p.size[1] + 10 }));
  const special = new Set(['0,0', '-80,80']); // plaza, park
  const overlaps = (x, z, w, d) => footprints.some((f) => Math.abs(f.x - x) < (f.w + w) / 2 && Math.abs(f.z - z) < (f.d + d) / 2);
  BLOCKS.forEach((bz, r) => BLOCKS.forEach((bx, c) => {
    if (special.has(`${bx},${bz}`)) return;
    const d = DISTRICT_GRID[r][c];
    for (const [ox, oz] of [[-15, -15], [15, -15], [-15, 15], [15, 15]]) {
      const x = bx + ox, z = bz + oz;
      const w = rr(12, 20), dd = rr(12, 20);
      if (overlaps(x, z, w, dd)) { if (!overlaps(x, z, 3, 3) && (d === 'family' || d === 'luxury' || d === 'beach')) tree(x, z, d === 'beach' ? 'palm' : 'round', rr(0.9, 1.3)); continue; }
      if (d === 'downtown') building(x, z, w, dd, rr(22, 46), [0x9fb7d9, 0xc0cfe6, 0x8ea6c8, 0xdfe7f2][Math.floor(rnd() * 4)], 'glass', 'antenna');
      else if (d === 'urban') building(x, z, w, dd, rr(12, 24), [0xd98e6c, 0xc77457, 0xe8b28f, 0xb5654a][Math.floor(rnd() * 4)], 'win');
      else if (d === 'luxury') { building(x, z, w, dd * 0.8, rr(6, 9), [0xffffff, 0xfaf0dc, 0xf3efe6][Math.floor(rnd() * 3)], 'glass', 'flat'); tree(x + w / 2 + 2, z + 6, 'palm', 1); }
      else if (d === 'family') { building(x, z, rr(10, 13), rr(9, 12), rr(5, 7), [0xfff0d6, 0xdff3ff, 0xffe1e1, 0xe8ffd9][Math.floor(rnd() * 4)], 'win', 'pitched'); tree(x + 8, z + 8, 'round', 1); }
      else if (d === 'beach') building(x, z, rr(10, 13), rr(9, 11), rr(5, 7), [0xbfe9ff, 0xffd6e8, 0xfff1b5, 0xc9ffe5][Math.floor(rnd() * 4)], 'win', 'pitched');
      else if (d === 'fun') building(x, z, w, dd, rr(8, 14), [0xff9ff3, 0x54a0ff, 0xfeca57, 0x5f27cd][Math.floor(rnd() * 4)], 'win');
    }
  }));

  // ---------- central plaza ----------
  const plazaFloor = mesh(new THREE.CylinderGeometry(30, 30, 0.12, 48), toon(0xf6e7c1), 0, 0.33, 0, false); plazaFloor.receiveShadow = true; root.add(plazaFloor);
  root.add(mesh(new THREE.CylinderGeometry(6.5, 7, 1, 32), toon(0xe0d4c0), 0, 0.8, 0));
  const water = mesh(new THREE.CylinderGeometry(6, 6, 0.2, 32), basic(0x5fd3f3), 0, 1.25, 0, false); root.add(water);
  root.add(mesh(new THREE.CylinderGeometry(0.6, 0.9, 3.2, 12), toon(0xe0d4c0), 0, 2.4, 0));
  root.add(mesh(new THREE.CylinderGeometry(2.2, 1.6, 0.4, 20), toon(0xe0d4c0), 0, 3.8, 0));
  colliders.push({ x: 0, z: 0, r: 7.2 });
  const jets = [];
  for (let i = 0; i < 24; i++) { const j = mesh(new THREE.SphereGeometry(0.18, 6, 5), basic(0xbff0ff, { transparent: true, opacity: 0.8 }), 0, 4, 0, false); root.add(j); jets.push({ m: j, a: (i / 24) * Math.PI * 2, o: i / 24 }); }
  animated.push((dt, t) => { for (const j of jets) { const p = (t * 0.7 + j.o) % 1; j.m.position.set(Math.cos(j.a) * p * 4, 4.1 + Math.sin(p * Math.PI) * 2.2, Math.sin(j.a) * p * 4); } });
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.2; bench(Math.cos(a) * 14, Math.sin(a) * 14, -a - Math.PI / 2); }
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; tree(Math.cos(a) * 24, Math.sin(a) * 24, 'round', 1.2); }
  // stage (south-east of fountain)
  const stage = new THREE.Group(); stage.position.set(18, 0.3, 16); stage.rotation.y = -Math.PI * 0.75; root.add(stage);
  stage.add(mesh(new THREE.BoxGeometry(12, 1.2, 7), toon(0x5a3e8c), 0, 0.6, 0));
  stage.add(mesh(new THREE.BoxGeometry(12, 0.4, 0.4), toon(0x333333), 0, 6, -3.2));
  for (const sx of [-6, 6]) stage.add(mesh(new THREE.BoxGeometry(0.4, 6, 0.4), toon(0x333333), sx, 3, -3.2));
  const stageLights = [];
  for (let i = 0; i < 5; i++) { const l = mesh(new THREE.SphereGeometry(0.35, 8, 6), basic(0x555555), -4 + i * 2, 5.6, -3.2, false); stage.add(l); stageLights.push(l); }
  box(12, 24, 10, 22);
  // city board (north side of plaza, facing south toward plaza center; near City Hall & Library)
  const board = new THREE.Group(); board.position.set(-10, 0.3, -22); root.add(board);
  board.add(mesh(new THREE.BoxGeometry(8, 4.5, 0.4), toon(0x6b4a2f), 0, 3.2, 0));
  board.add(mesh(new THREE.BoxGeometry(7.2, 3.6, 0.1), toon(0xfff8e7), 0, 3.2, 0.22));
  for (let i = 0; i < 6; i++) board.add(mesh(new THREE.BoxGeometry(1.8, 1.2, 0.05), toon([0xffadad, 0xffd6a5, 0xfdffb6, 0xcaffbf, 0x9bf6ff, 0xbdb2ff][i]), -2.3 + (i % 3) * 2.3, 3.9 - Math.floor(i / 3) * 1.5, 0.28));
  for (const sx of [-3.6, 3.6]) board.add(mesh(new THREE.BoxGeometry(0.3, 1.2, 0.3), toon(0x6b4a2f), sx, 0.6, 0));
  const boardTitle = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.5), new THREE.MeshBasicMaterial({ transparent: true }));
  boardTitle.position.set(0, 6.3, 0.25); board.add(boardTitle);
  box(-14, -6, -22.4, -21.6);
  zones.push({ kind: 'board', id: 'board', x: -10, z: -19.5, r: 3 });
  // flower gardens project
  const gardens = new THREE.Group(); root.add(gardens);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + 0.1;
    const bed = mesh(new THREE.CylinderGeometry(1.6, 1.6, 0.4, 12), toon(0x6b4a2f), Math.cos(a) * 19, 0.45, Math.sin(a) * 19, false); gardens.add(bed);
    for (let k = 0; k < 5; k++) gardens.add(mesh(new THREE.SphereGeometry(0.35, 6, 5), toon([0xff5d8f, 0xffd60a, 0xc77dff, 0xff9f1c][(i + k) % 4]), Math.cos(a) * 19 + Math.cos(k * 1.3) * 0.9, 0.85, Math.sin(a) * 19 + Math.sin(k * 1.3) * 0.9, false));
  }

  // ---------- Saturday fair stalls ----------
  const fair = new THREE.Group(); fair.visible = false; root.add(fair);
  const fairStalls = [
    { kind: 'fair_food', a: 2.4 }, { kind: 'fair_game', a: 3.2 }, { kind: 'fair_gifts', a: 4.0 }, { kind: 'fair_food', a: 5.6 }, { kind: 'fair_game', a: 0.9 },
  ];
  const fairZones = [];
  for (const s of fairStalls) {
    const x = Math.cos(s.a) * 11, z = Math.sin(s.a) * 11;
    const g = new THREE.Group(); g.position.set(x, 0.35, z); g.rotation.y = -s.a + Math.PI / 2 + Math.PI; fair.add(g);
    g.add(mesh(new THREE.BoxGeometry(4, 1.2, 1.6), toon(0xffffff), 0, 0.6, 0));
    for (let i = 0; i < 4; i++) g.add(mesh(new THREE.BoxGeometry(1, 0.3, 2.4), toon(i % 2 ? 0xff4d6d : 0xffffff), -1.5 + i, 3.2, 0));
    for (const sx of [-1.9, 1.9]) g.add(mesh(new THREE.CylinderGeometry(0.08, 0.08, 3, 6), toon(0xdddddd), sx, 1.6, 0));
    g.add(mesh(new THREE.SphereGeometry(0.5, 8, 6), toon(s.kind === 'fair_food' ? 0xffd166 : s.kind === 'fair_game' ? 0x06d6a0 : 0xef476f), 0, 1.6, 0));
    fairZones.push({ kind: 'stall', id: s.kind, x: Math.cos(s.a) * 8.5, z: Math.sin(s.a) * 8.5, r: 2.2, stall: s.kind, active: false });
  }
  zones.push(...fairZones);
  // balloons
  for (let i = 0; i < 14; i++) { const b = mesh(new THREE.SphereGeometry(0.5, 8, 8), toon([0xff4d6d, 0xffd166, 0x06d6a0, 0x118ab2][i % 4]), Math.cos(i) * 9, 6 + (i % 3), Math.sin(i) * 9, false); fair.add(b); animated.push((dt, t) => { b.position.y = 6 + (i % 3) + Math.sin(t + i) * 0.3; }); }

  // ---------- park ----------
  const park = { x: -80, z: 80 };
  for (let i = 0; i < 14; i++) tree(park.x + rr(-28, 28), park.z + rr(-28, 28), 'round', rr(1, 1.5));
  // playground
  root.add(mesh(new THREE.BoxGeometry(14, 0.1, 10), toon(0xf7c59f), park.x, 0.35, park.z, false));
  const slide = new THREE.Group(); slide.position.set(park.x - 3, 0.3, park.z); root.add(slide);
  slide.add(mesh(new THREE.BoxGeometry(2, 3, 2), toon(0xff6b6b), 0, 1.5, 0));
  const ramp = mesh(new THREE.BoxGeometry(1.4, 0.2, 4.5), toon(0xffd166), 0, 1.6, 2.8); ramp.rotation.x = 0.6; slide.add(ramp);
  box(park.x - 4, park.x - 2, park.z - 1, park.z + 1);
  const swing = new THREE.Group(); swing.position.set(park.x + 4, 0.3, park.z); root.add(swing);
  swing.add(mesh(new THREE.BoxGeometry(5, 0.25, 0.25), toon(0x118ab2), 0, 3.2, 0));
  for (const sx of [-2.4, 2.4]) swing.add(mesh(new THREE.BoxGeometry(0.25, 3.2, 0.25), toon(0x118ab2), sx, 1.6, 0));
  const seat = new THREE.Group(); seat.position.y = 3.2; swing.add(seat);
  seat.add(mesh(new THREE.BoxGeometry(1, 0.12, 0.5), toon(0xef476f), 0, -2.3, 0));
  animated.push((dt, t) => { seat.rotation.x = Math.sin(t * 2) * 0.5; });
  for (let i = 0; i < 4; i++) bench(park.x - 20 + i * 13, park.z + 22, Math.PI);

  // ---------- street lamps ----------
  const poleGeo = new THREE.CylinderGeometry(0.12, 0.15, 5, 6);
  const headGeo = new THREE.SphereGeometry(0.45, 8, 6);
  const lampMat = new THREE.MeshBasicMaterial({ color: 0x777777 });
  night.lampMat = lampMat;
  const lampPos = [];
  for (const v of ROAD_LINES) for (let p = -180; p <= 180; p += 40) { lampPos.push([v + 7.2, p + 20], [p + 20, v + 7.2]); }
  const doors = PLACES.filter((p) => p.size).map(doorOf);
  for (let i = lampPos.length - 1; i >= 0; i--) if (doors.some((d) => Math.hypot(d.x - lampPos[i][0], d.z - lampPos[i][1]) < 9)) lampPos.splice(i, 1);
  const poleIM = new THREE.InstancedMesh(poleGeo, toon(0x3d3d4a), lampPos.length);
  const headIM = new THREE.InstancedMesh(headGeo, lampMat, lampPos.length);
  lampPos.forEach(([x, z], i) => { m4.makeTranslation(x, 2.7, z); poleIM.setMatrixAt(i, m4); m4.makeTranslation(x, 5.3, z); headIM.setMatrixAt(i, m4); colliders.push({ x, z, r: 0.3 }); });
  poleIM.castShadow = true; root.add(poleIM, headIM);

  // ---------- bus stops ----------
  const stopSigns = [];
  for (const s of BUS_STOPS) {
    const [x, z] = s.pos;
    const g = new THREE.Group(); g.position.set(x, 0.25, z); root.add(g);
    // face the nearest road
    const nearX = ROAD_LINES.reduce((a, b) => (Math.abs(b - x) < Math.abs(a - x) ? b : a));
    const nearZ = ROAD_LINES.reduce((a, b) => (Math.abs(b - z) < Math.abs(a - z) ? b : a));
    g.rotation.y = Math.abs(nearX - x) < Math.abs(nearZ - z) ? (nearX > x ? Math.PI / 2 : -Math.PI / 2) : (nearZ > z ? 0 : Math.PI);
    g.add(mesh(new THREE.BoxGeometry(4.5, 0.2, 2), toon(0x2b7fff), 0, 3, -0.6));
    g.add(mesh(new THREE.BoxGeometry(4.5, 2.6, 0.1), new THREE.MeshLambertMaterial({ color: 0xcfe8ff, transparent: true, opacity: 0.5 }), 0, 1.5, -1.5));
    g.add(mesh(new THREE.BoxGeometry(3, 0.2, 0.6), toon(0x888888), 0, 0.6, -1.1));
    g.add(mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.6, 6), toon(0xdddddd), 2.6, 1.8, 0));
    const sm = new THREE.Mesh(new THREE.PlaneGeometry(4, 1), new THREE.MeshBasicMaterial({ transparent: true, side: THREE.DoubleSide }));
    sm.position.set(0, 3.7, -0.6); g.add(sm);
    stopSigns.push({ mesh: sm, stop: s });
    zones.push({ kind: 'bus', id: s.id, x, z, r: 3.2, stop: s });
  }

  // ---------- beach props ----------
  for (let x = -230; x <= 230; x += 22) {
    tree(x + rr(-4, 4), WORLD.beachZ + rr(4, 10), 'palm', rr(1, 1.4));
    if (rnd() < 0.6) {
      const ux = x + rr(-8, 8), uz = WORLD.beachZ + rr(16, 30);
      root.add(mesh(new THREE.CylinderGeometry(0.07, 0.07, 3, 6), toon(0xffffff), ux, 1.5, uz));
      root.add(mesh(new THREE.ConeGeometry(2.2, 0.9, 8), toon([0xff6b6b, 0x4ecdc4, 0xffe66d][Math.floor(rnd() * 3)]), ux, 3, uz));
      root.add(mesh(new THREE.BoxGeometry(1, 0.08, 2), toon([0xff9f1c, 0x2ec4b6, 0xe71d36][Math.floor(rnd() * 3)]), ux + 1.4, 0.1, uz, false));
    }
  }
  // promenade (boardwalk)
  const walk = mesh(new THREE.BoxGeometry(420, 0.2, 5), toon(0xc9a27a), 0, 0.1, WORLD.beachZ + 13, false); walk.receiveShadow = true; root.add(walk);
  // lifeguard tower
  const lg = new THREE.Group(); lg.position.set(-60, 0, WORLD.beachZ + 24); root.add(lg);
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) lg.add(mesh(new THREE.BoxGeometry(0.2, 3, 0.2), toon(0xffffff), sx, 1.5, sz));
  lg.add(mesh(new THREE.BoxGeometry(2.6, 2, 2.6), toon(0xff4d4d), 0, 4, 0));
  box(-61.5, -58.5, WORLD.beachZ + 22.5, WORLD.beachZ + 25.5);
  // sea collider (pier gap handled by project state)
  const seaCol = { minX: -500, maxX: 500, minZ: WORLD.seaZ + 6, maxZ: 900 };
  colliders.push(seaCol);
  // pier project
  const pier = new THREE.Group(); root.add(pier);
  pier.add(mesh(new THREE.BoxGeometry(6, 0.4, 60), toon(0xb08358), 120, 0.9, WORLD.seaZ + 26));
  for (let i = 0; i < 10; i++) for (const sx of [-2.8, 2.8]) pier.add(mesh(new THREE.CylinderGeometry(0.25, 0.25, 3, 6), toon(0x7a5a3a), 120 + sx, -0.3, WORLD.seaZ + i * 6));
  const pierLamp = mesh(new THREE.SphereGeometry(0.5, 8, 6), basic(0xffe08a), 120, 3.5, WORLD.seaZ + 55, false); pier.add(pierLamp);
  pier.add(mesh(new THREE.CylinderGeometry(0.12, 0.12, 3, 6), toon(0x444444), 120, 2, WORLD.seaZ + 55));
  const pierCols = [{ minX: 117.2 - 3, maxX: 117.2, minZ: WORLD.seaZ, maxZ: WORLD.seaZ + 57 }, { minX: 122.8, maxX: 125.8, minZ: WORLD.seaZ, maxZ: WORLD.seaZ + 57 }, { minX: 117, maxX: 123, minZ: WORLD.seaZ + 56, maxZ: WORLD.seaZ + 58 }];

  // ---------- fun park: Ferris wheel (project) ----------
  const ferris = new THREE.Group(); ferris.position.set(176, 0.3, 104); root.add(ferris);
  const wheel = new THREE.Group(); wheel.position.y = 14; ferris.add(wheel);
  wheel.add(mesh(new THREE.TorusGeometry(11, 0.35, 8, 40), toon(0xff5ca8)));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const sp = mesh(new THREE.BoxGeometry(0.2, 11, 0.2), toon(0xffffff), Math.cos(a) * 5.5, Math.sin(a) * 5.5, 0); sp.rotation.z = a + Math.PI / 2; wheel.add(sp);
    const cab = mesh(new THREE.BoxGeometry(1.8, 1.6, 1.6), toon([0xffd166, 0x06d6a0, 0x118ab2, 0xef476f][i % 4]), Math.cos(a) * 11, Math.sin(a) * 11 - 1, 0);
    cab.userData.a = a; wheel.add(cab);
  }
  for (const sx of [-1, 1]) { const leg = mesh(new THREE.BoxGeometry(0.5, 15, 0.5), toon(0xffffff), sx * 4, 7, 0); leg.rotation.z = sx * 0.28; ferris.add(leg); }
  animated.push((dt) => { if (!ferris.visible) return; wheel.rotation.z += dt * 0.15; wheel.children.forEach((c) => { if (c.userData.a !== undefined) c.rotation.z = -wheel.rotation.z; }); });
  const ferrisCol = { minX: 170, maxX: 182, minZ: 102, maxZ: 106 };
  const scaffold = new THREE.Group(); scaffold.position.set(176, 0.3, 104); root.add(scaffold);
  for (let i = 0; i < 6; i++) scaffold.add(mesh(new THREE.BoxGeometry(0.3, 8, 0.3), toon(0xffb703), -5 + i * 2, 4, 0));
  scaffold.add(mesh(new THREE.BoxGeometry(12, 0.3, 0.3), toon(0xffb703), 0, 8, 0));
  scaffold.add(mesh(new THREE.BoxGeometry(12, 1, 0.1), toon(0xffffff), 0, 1, 1));

  // ---------- nature: Whisper Woods ----------
  const lake = mesh(new THREE.CircleGeometry(28, 40), new THREE.MeshPhongMaterial({ color: 0x4fb8d8, shininess: 80 }), 0, 0.08, -272, false);
  lake.rotation.x = -Math.PI / 2; root.add(lake);
  colliders.push({ x: 0, z: -272, r: 27 });
  const dirt = toon(0xc9a878);
  for (const [x1, z1, x2, z2] of [[20, -200, 20, -240], [20, -240, -150, -290], [-150, -290, -205, -300], [20, -240, 160, -300]]) {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const p = mesh(new THREE.PlaneGeometry(4, len), dirt, (x1 + x2) / 2, 0.02, (z1 + z2) / 2, false);
    p.rotation.set(-Math.PI / 2, 0, Math.atan2(x2 - x1, z2 - z1)); root.add(p);
  }
  for (let i = 0; i < 260; i++) {
    const x = rr(-255, 255), z = rr(-325, -205);
    if (Math.hypot(x, z + 272) < 34) continue;
    if (Math.abs(x - 20) < 5 && z > -242) continue;
    if (Math.hypot(x + 205, z + 300) < 10) continue;
    if (distToSeg(x, z, 20, -240, -150, -290) < 4 || distToSeg(x, z, -150, -290, -205, -300) < 4 || distToSeg(x, z, 20, -240, 160, -300) < 4) continue;
    tree(x, z, rnd() < 0.55 ? 'pine' : 'round', rr(1, 1.8));
  }
  // ducks on lake
  for (let i = 0; i < 5; i++) {
    const d = new THREE.Group(); root.add(d);
    d.add(mesh(new THREE.SphereGeometry(0.5, 8, 6), toon(0xffffff), 0, 0.4, 0));
    d.add(mesh(new THREE.SphereGeometry(0.3, 8, 6), toon(0x2f8f4e), 0, 0.85, 0.35));
    d.add(mesh(new THREE.ConeGeometry(0.1, 0.3, 5), toon(0xffa500), 0, 0.8, 0.7)).rotation.x = Math.PI / 2;
    animated.push((dt, t) => { const a = t * 0.1 + i * 1.3; d.position.set(Math.cos(a) * (10 + i * 2.5), 0, -272 + Math.sin(a) * (10 + i * 2.5)); d.rotation.y = -a; });
  }
  // fox den (secret)
  const den = new THREE.Group(); den.position.set(-205, 0, -300); root.add(den);
  den.add(mesh(new THREE.SphereGeometry(4, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), toon(0x8d8d8d)));
  den.add(mesh(new THREE.CircleGeometry(1.6, 16), basic(0x111111), 0, 1.2, 3.95, false));
  const fox = new THREE.Group(); fox.position.set(0, 0, 5.5); den.add(fox);
  const foxMat = new THREE.MeshBasicMaterial({ color: 0xffa64d, transparent: true, opacity: 0.9 });
  fox.add(mesh(new THREE.SphereGeometry(0.6, 10, 8), foxMat, 0, 0.6, 0, false));
  fox.add(mesh(new THREE.SphereGeometry(0.42, 10, 8), foxMat, 0, 1.1, 0.5, false));
  fox.add(mesh(new THREE.ConeGeometry(0.15, 0.35, 5), foxMat, -0.2, 1.55, 0.5, false));
  fox.add(mesh(new THREE.ConeGeometry(0.15, 0.35, 5), foxMat, 0.2, 1.55, 0.5, false));
  fox.add(mesh(new THREE.ConeGeometry(0.25, 1, 6), foxMat, 0, 0.7, -0.8, false)).rotation.x = -1.2;
  colliders.push({ x: -205, z: -300, r: 4.2 });
  zones.push({ kind: 'secret', id: 'secret_fox', x: -205, z: -294, r: 4.5, place: placeById.secret_fox });
  animated.push((dt, t) => { fox.position.y = Math.sin(t * 2) * 0.1; foxMat.opacity = 0.5 + Math.sin(t * 3) * 0.3; });
  zones.push({ kind: 'lake', id: 'lake', x: 0, z: -242, r: 6, place: placeById.lake });

  // ---------- outskirts trees ----------
  for (let i = 0; i < 70; i++) { const x = rnd() < 0.5 ? rr(-258, -208) : rr(208, 258); const z = rr(-195, 195); tree(x, z, 'round', rr(1, 1.6)); }

  // ---------- instanced trees ----------
  const tCount = trees.round.length + trees.pine.length + trees.palm.length;
  const trunkIM = new THREE.InstancedMesh(trunkGeo, trunkMat, tCount);
  const roundIM = new THREE.InstancedMesh(crownGeo, foliage.main, Math.max(1, trees.round.length));
  const pineIM = new THREE.InstancedMesh(pineGeo, foliage.alt, Math.max(1, trees.pine.length));
  const palmLeafGeo = new THREE.ConeGeometry(2.6, 1.2, 6, 1, true);
  const palmIM = new THREE.InstancedMesh(palmLeafGeo, toon(0x3fae5a, { side: THREE.DoubleSide }), Math.max(1, trees.palm.length));
  let ti = 0;
  const v3 = new THREE.Vector3(), sc = new THREE.Vector3();
  const putTrunk = (x, z, s, hMul = 1) => { sc.set(s, s * hMul, s); m4.compose(v3.set(x, 1.1 * s * hMul + 0.2, z), q.identity(), sc); trunkIM.setMatrixAt(ti++, m4); };
  trees.round.forEach(([x, z, s], i) => { putTrunk(x, z, s); sc.set(s, s * 0.9, s); m4.compose(v3.set(x, 3.4 * s, z), q.setFromEuler(e.set(0, i, 0)), sc); roundIM.setMatrixAt(i, m4); });
  trees.pine.forEach(([x, z, s], i) => { putTrunk(x, z, s); sc.set(s, s, s); m4.compose(v3.set(x, 4 * s, z), q.identity(), sc); pineIM.setMatrixAt(i, m4); });
  trees.palm.forEach(([x, z, s], i) => { putTrunk(x, z, s * 0.8, 2.6); sc.set(s, s, s); m4.compose(v3.set(x, 5 * s + 0.4, z), q.setFromEuler(e.set(Math.PI, i, 0)), sc); palmIM.setMatrixAt(i, m4); });
  for (const im of [trunkIM, roundIM, pineIM, palmIM]) { im.castShadow = true; im.receiveShadow = true; root.add(im); }

  // ---------- traffic ----------
  const cars = [];
  const carColors = [0xff4d6d, 0x3a86ff, 0xffbe0b, 0x8338ec, 0x06d6a0, 0xffffff, 0xfb5607];
  function makeCar(color, bus = false) {
    const g = new THREE.Group();
    if (bus) {
      g.add(mesh(new THREE.BoxGeometry(3, 3, 10), toon(0x2b7fff), 0, 1.9, 0));
      g.add(mesh(new THREE.BoxGeometry(3.05, 1, 9), basic(0xcfe8ff), 0, 2.4, 0));
    } else {
      g.add(mesh(new THREE.BoxGeometry(2.2, 1, 4.2), toon(color), 0, 0.9, 0));
      g.add(mesh(new THREE.BoxGeometry(1.9, 0.8, 2.2), toon(0xcfe8ff), 0, 1.7, -0.2));
    }
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const w = mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.3, 10), toon(0x222222), sx * (bus ? 1.5 : 1.1), 0.45, sz * (bus ? 3.4 : 1.4)); w.rotation.z = Math.PI / 2; g.add(w);
    }
    root.add(g);
    return g;
  }
  for (let i = 0; i < 18; i++) {
    const horizontal = i % 2 === 0;
    const line = ROAD_LINES[i % ROAD_LINES.length];
    const dir = i % 4 < 2 ? 1 : -1;
    const isBus = i < 3;
    cars.push({ g: makeCar(carColors[i % carColors.length], isBus), horizontal, line, dir, p: rr(-200, 200), speed: isBus ? 9 : rr(10, 16) });
  }

  // ---------- update ----------
  let t = 0;
  function update(dt, player) {
    t += dt;
    for (const f of animated) f(dt, t);
    for (const c of cars) {
      const lane = c.line + c.dir * 3;
      const x = c.horizontal ? c.p : lane, z = c.horizontal ? lane : c.p;
      // stop for the player
      const ahead = c.horizontal ? (player.x - x) * c.dir : (player.z - z) * c.dir;
      const side = c.horizontal ? Math.abs(player.z - z) : Math.abs(player.x - x);
      const blocked = ahead > 0 && ahead < 8 && side < 2.5;
      if (!blocked) c.p += c.speed * dt * c.dir;
      if (c.p > 215) c.p = -215; if (c.p < -215) c.p = 215;
      c.g.position.set(c.horizontal ? c.p : lane, 0.05, c.horizontal ? lane : c.p);
      c.g.rotation.y = c.horizontal ? (c.dir > 0 ? Math.PI / 2 : -Math.PI / 2) : (c.dir > 0 ? 0 : Math.PI);
    }
    water.position.y = 1.25 + Math.sin(t * 2) * 0.03;
  }

  // ---------- state-driven visuals ----------
  function setNight(f, weatherDark = 0) {
    // f: 0 day .. 1 night
    const lampsOn = f > 0.35;
    lampMat.color.setHex(lampsOn ? 0xffe9a8 : 0x777777);
    for (const m of night.windows) m.emissiveIntensity = f * 0.9;
    for (const m of night.glow) m.color.setHex(lampsOn ? 0xfff27a : 0xffe066);
    pierLamp.material.color.setHex(lampsOn ? 0xfff0a0 : 0x888888);
    fox.visible = f > 0.5;
  }
  function setSeason(season) {
    const cols = [[0x6fd36a, 0x7fd36a, 0x8fdc7a], [0x4cb85a, 0x3c9f4e, 0x7ccf6e], [0xe8943a, 0xc9672f, 0xa9c46a], [0x9fb7a5, 0x5f8f6a, 0xbfd2c4]][season];
    foliage.main.color.setHex(season === 0 ? 0xffb3d9 : cols[0]);
    foliage.alt.color.setHex(cols[1]);
    grassMat.color.setHex(cols[2]);
  }
  function setProjects(projects) {
    gardens.visible = !!projects.gardens;
    ferris.visible = !!projects.ferris; scaffold.visible = !projects.ferris;
    const iF = colliders.indexOf(ferrisCol);
    if (projects.ferris && iF < 0) colliders.push(ferrisCol); if (!projects.ferris && iF >= 0) colliders.splice(iF, 1);
    pier.visible = !!projects.pier;
    // open the sea collider for the pier corridor
    const i = colliders.indexOf(seaCol);
    if (projects.pier) {
      if (i >= 0) colliders.splice(i, 1);
      if (!colliders.includes(pierCols[0])) {
        colliders.push({ minX: -500, maxX: 117.2, minZ: WORLD.seaZ + 6, maxZ: 900 }, { minX: 122.8, maxX: 500, minZ: WORLD.seaZ + 6, maxZ: 900 }, { minX: 117, maxX: 123, minZ: WORLD.seaZ + 57, maxZ: 900 });
        colliders.push(pierCols[0]);
      }
    }
  }
  function setFair(on) { fair.visible = on; fairZones.forEach((z) => (z.active = on)); }
  function setConcert(on) { stageLights.forEach((l, i) => l.material = basic(on ? [0xff4d6d, 0xffd166, 0x06d6a0, 0x118ab2, 0xc77dff][i] : 0x555555)); }
  let concertT = 0;
  animated.push((dt) => { concertT += dt; if (stageLights[0].material.color.getHex() !== 0x555555) stageLights.forEach((l, i) => { l.scale.setScalar(1 + Math.abs(Math.sin(concertT * 4 + i)) * 0.5); }); });

  const blocksCamera = (x, y, z) => colliders.some((c) => c.h && y < c.h && x > c.minX - 0.5 && x < c.maxX + 0.5 && z > c.minZ - 0.5 && z < c.maxZ + 0.5);
  refreshSigns();
  return { blocksCamera, root, colliders, zones, update, setNight, setSeason, setProjects, setFair, setConcert, refreshSigns, stagePos: { x: 18, z: 16 } };
}

function distToSeg(px, pz, x1, z1, x2, z2) {
  const dx = x2 - x1, dz = z2 - z1;
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (pz - z1) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(px - (x1 + t * dx), pz - (z1 + t * dz));
}

// Collision resolution for a circle of radius r against all colliders
export function resolveCollisions(pos, r, colliders, bounds = WORLD) {
  for (const c of colliders) {
    if (c.r !== undefined) {
      const dx = pos.x - c.x, dz = pos.z - c.z; const d = Math.hypot(dx, dz); const min = c.r + r;
      if (d < min && d > 0.0001) { pos.x = c.x + (dx / d) * min; pos.z = c.z + (dz / d) * min; }
    } else {
      const cx = Math.max(c.minX, Math.min(pos.x, c.maxX)), cz = Math.max(c.minZ, Math.min(pos.z, c.maxZ));
      const dx = pos.x - cx, dz = pos.z - cz; const d2 = dx * dx + dz * dz;
      if (d2 < r * r) {
        if (d2 > 0.000001) { const d = Math.sqrt(d2); pos.x = cx + (dx / d) * r; pos.z = cz + (dz / d) * r; }
        else { // inside the box: push out along the smallest axis
          const l = pos.x - c.minX, rr2 = c.maxX - pos.x, t = pos.z - c.minZ, b = c.maxZ - pos.z; const m = Math.min(l, rr2, t, b);
          if (m === l) pos.x = c.minX - r; else if (m === rr2) pos.x = c.maxX + r; else if (m === t) pos.z = c.minZ - r; else pos.z = c.maxZ + r;
        }
      }
    }
  }
  pos.x = Math.max(bounds.minX, Math.min(bounds.maxX, pos.x));
  pos.z = Math.max(bounds.minZ, Math.min(bounds.maxZ, pos.z));
}
