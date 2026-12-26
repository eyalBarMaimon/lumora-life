// Builds the 3D city of Lumora: terrain with real water bodies, roads with markings, detailed buildings
// (textured facades, storefronts, balconies, roofs), parks, beach, pools, props and landmarks.
// Static geometry is merged per material (createBatch) and repeated props are instanced to keep draw calls low.
import { makeSwing } from './swings.js';
import { createPlayground } from './playground.js';
import * as THREE from 'three';
import { splitInstances } from '../core/culler.js';
import { AREAS, inArea as areaHas } from './areas/index.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { toon, basic, mesh, pbr, textTexture, facadeTextures, storefrontTexture, noiseTexture, tileTexture, grassTexture, asphaltTexture, leafTexture, stripedTexture, createBatch, Q } from './mats.js';
import { ownerOf, isMine } from '../game/homes.js';
import { ROAD_LINES, ROAD_W, BLOCKS, BLOCK_HALF, WORLD, DISTRICTS, DISTRICT_GRID, PLACES, BUS_STOPS, doorOf, placeById } from './data.js';
import { EAST_BLOCKS, LAKE, POOLS, BOARDS, FOUNTAIN, PIER, SHORE_Z, SEA_LEVEL, BLOCK_TOP, PLAZA_TOP, seabed, cityBed, lakeBed, seaWave, groundAt } from './terrain.js';
import { L } from '../core/i18n.js';
import { buildGates, GATES } from './gates.js';
import { buildThemed, themeTop, SIGN_AT } from './themed.js';
import { createBadges, iconMarker } from './badges.js';
import { buildLandmarks, starGeometry, starMaterial } from './landmarks.js';

let seed = 1234;
const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const rr = (a, b) => a + rnd() * (b - a);
const pick = (a) => a[Math.floor(rnd() * a.length)];
const shade = (c, f) => new THREE.Color(c).multiplyScalar(f).getHex();
const scaleUV = (g, sx, sy = sx) => { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * sx, uv.getY(i) * sy); return g; };
const merge = (list) => mergeGeometries(list.map((g) => { const n = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(n.attributes)) if (!['position', 'normal', 'uv'].includes(k)) n.deleteAttribute(k); return n; }));
const ad = (parent, child) => { parent.add(child); return child; };
const tr = (g, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => { const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz)); return g.clone().applyMatrix4(m); };

export function createWaterMaterial(color = 0x2fb5e0, opacity = 0.8) {
  return Q.level === 'high'
    ? new THREE.MeshStandardMaterial({ color, transparent: true, opacity, roughness: 0.08, metalness: 0.15, side: THREE.DoubleSide })
    : new THREE.MeshPhongMaterial({ color, transparent: true, opacity, shininess: 90, specular: 0xffffff, side: THREE.DoubleSide });
}

export function buildCity(scene) {
  seed = 1234;
  const root = new THREE.Group();
  scene.add(root);
  const B = createBatch(120);
  const colliders = [];          // {minX,maxX,minZ,maxZ,h} or {x,z,r}
  const zones = [];              // interaction zones
  const signs = [];              // {mesh, text(), icon, opts} refreshed on language change
  const animated = [];           // fn(dt, t)
  const night = { windows: [], glow: [] };
  const box = (minX, maxX, minZ, maxZ, h = 0) => colliders.push({ minX, maxX, minZ, maxZ, h });
  const G = {
    box: new THREE.BoxGeometry(1, 1, 1), cyl: new THREE.CylinderGeometry(1, 1, 1, 14), cyl6: new THREE.CylinderGeometry(1, 1, 1, 6),
    sph: new THREE.SphereGeometry(1, 14, 10), cone: new THREE.ConeGeometry(1, 1, 14), rbox: new RoundedBoxGeometry(1, 1, 1, 2, 0.12),
    plane: new THREE.PlaneGeometry(1, 1), flat: new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), circle: new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2), torus: new THREE.TorusGeometry(1, 0.08, 6, 24),
  };
  const M = (c, o) => toon(c, o);
  const metal = M(0x4a4e5c, { roughness: 0.45, metalness: 0.6 });
  const white = M(0xf7f5f0);
  const wood = M(0xa8743f);
  const darkWood = M(0x6b4a2f);
  const glass = pbr({ color: 0xbfe3ff, transparent: true, opacity: 0.45, roughness: 0.05, metalness: 0.2 });
  const addSign = (text, opts, w, hgt, parent, x, y, z, ry = 0) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, hgt), new THREE.MeshBasicMaterial({ transparent: true, side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.rotation.y = ry; parent.add(m);
    signs.push({ mesh: m, text, opts });
    return m;
  };

  // ======================= terrain =======================
  // grass (with a hole for the lake), ends where the beach begins
  const grassShape = new THREE.Shape();
  grassShape.moveTo(-470, -205); grassShape.lineTo(267, -205); grassShape.lineTo(267, 207); grassShape.lineTo(692, 207); grassShape.lineTo(692, 470); grassShape.lineTo(-470, 470); grassShape.closePath();   // the neighborhoods in the east bring their own ground
  const lakeHole = new THREE.Path(); lakeHole.absarc(LAKE.x, -LAKE.z, LAKE.r, 0, Math.PI * 2, true); grassShape.holes.push(lakeHole);
  { const [fx, fz] = AREAS.forest.at, h = new THREE.Path(); h.absarc(fx, -fz, 87.5, 0, Math.PI * 2, true); grassShape.holes.push(h); }   // the magic forest brings its own hilly ground
  const grassGeo = new THREE.ShapeGeometry(grassShape, 64); grassGeo.rotateX(-Math.PI / 2); scaleUV(grassGeo, 1 / 9);
  const grassTex = grassTexture();
  const grassMat = pbr({ color: 0x7ccf6e, map: grassTex });
  const grass = new THREE.Mesh(grassGeo, grassMat); grass.position.y = -0.02; grass.receiveShadow = true; root.add(grass);

  // sand that slopes down into the sea bed
  const sandGeo = new THREE.PlaneGeometry(940, 420, 94, 120); sandGeo.rotateX(-Math.PI / 2); sandGeo.translate(0, 0, 195 + 210);
  { const p = sandGeo.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, cityBed(p.getX(i), p.getZ(i)) + (p.getZ(i) < SHORE_Z - 6 ? Math.sin(p.getX(i) * 0.3) * Math.cos(p.getZ(i) * 0.4) * 0.02 : 0)); sandGeo.computeVertexNormals(); }
  scaleUV(sandGeo, 940 / 7, 420 / 7);
  const sandMat = pbr({ color: 0xf4dfa5, map: noiseTexture(0xffffff, 0.1, 128, 3500, 'sand') });
  const sand = new THREE.Mesh(sandGeo, sandMat); sand.receiveShadow = true; root.add(sand);

  // animated sea
  const seaMat = createWaterMaterial(0x1fa8d8, 0.82);
  const seaGeo0 = new THREE.PlaneGeometry(940, 380, 72, 40); seaGeo0.rotateX(-Math.PI / 2); seaGeo0.translate(0, 0, 228 + 190);   // and the sea round the eastern side
  const sea = new THREE.Mesh(mergeGeometries([seaGeo0, ...[[266, 500, 186, 228, 18, 5], [500, 1100, 141, 228, 44, 8], [470, 1100, 228, 608, 40, 26], [662, 1100, -186, 141, 32, 24], [690, 1100, -700, -186, 24, 30]].map(([x1, x2, z1, z2, a, b]) => new THREE.PlaneGeometry(x2 - x1, z2 - z1, a, b).rotateX(-Math.PI / 2).translate((x1 + x2) / 2, 0, (z1 + z2) / 2))]), seaMat); sea.renderOrder = 2; root.add(sea);
  const seaPos = sea.geometry.attributes.position;
  let seaFrame = 0;
  animated.push((dt, t) => {
    if ((seaFrame++ & 1) === 0) return;          // every other frame is enough for slow waves
    for (let i = 0; i < seaPos.count; i++) seaPos.setY(i, SEA_LEVEL + seaWave(seaPos.getX(i), seaPos.getZ(i), t));
    seaPos.needsUpdate = true;
  });
  // foam lines that wash up and down the shore
  const foamMat = basic(0xffffff, { transparent: true, opacity: 0.7, depthWrite: false });
  const foams = [0, 1].map((k) => { const f = new THREE.Mesh(new THREE.PlaneGeometry(736, 1.2 + k).translate(-102, 0, 0), foamMat.clone()); f.rotation.x = -Math.PI / 2; f.renderOrder = 3; root.add(f); return f; });
  animated.push((dt, t) => foams.forEach((f, k) => { const ph = t * 0.6 + k * 1.7; f.position.set(0, 0.05 + k * 0.01, SHORE_Z + 1.2 + Math.sin(ph) * 1.6 + k * 1.5); f.material.opacity = 0.35 + Math.sin(ph) * 0.3; }));

  // ======================= roads =======================
  const asphaltMat = pbr({ color: 0x8a82ab, map: asphaltTexture(), roughness: 0.9 });
  const span = 412;
  for (const v of ROAD_LINES) {
    const a = scaleUV(new THREE.PlaneGeometry(ROAD_W, span), ROAD_W / 8, span / 8); a.rotateX(-Math.PI / 2);
    B.add(a, asphaltMat, v, 0.03, 0, 0, 1, 1, 1, 0, 0, { shadow: false });
    const b = scaleUV(new THREE.PlaneGeometry(span, ROAD_W), span / 8, ROAD_W / 8); b.rotateX(-Math.PI / 2);
    B.add(b, asphaltMat, 0, 0.032, v, 0, 1, 1, 1, 0, 0, { shadow: false });
  }
  // the way to the neighborhoods, and a green underlay that is seen from far away while they are not drawn
  for (const [z, w] of [[60, ROAD_W], [0, ROAD_W]]) { const g = scaleUV(new THREE.PlaneGeometry(62, w), 62 / 8, w / 8); g.rotateX(-Math.PI / 2); B.add(g, asphaltMat, 236, 0.028, z, 0, 1, 1, 1, 0, 0, { shadow: false }); }
  { const g = new THREE.Mesh(new THREE.PlaneGeometry(380, 340).rotateX(-Math.PI / 2), grassMat); g.position.set(474, -1.7, -36); root.add(g); }
  const paint = basic(0xf5f1e3), yellow = basic(0xffd75e);
  const dashGeo = new THREE.PlaneGeometry(0.3, 2.6).rotateX(-Math.PI / 2);
  const dashes = [];
  const nearX = (p) => ROAD_LINES.some((q) => Math.abs(q - p) < 8.5);
  for (const v of ROAD_LINES) for (let p = -203; p <= 203; p += 6) { if (nearX(p)) continue; dashes.push([v, p, 0], [p, v, 1]); }
  for (const z of [0, 60]) for (let x = 213; x < 266; x += 6) dashes.push([x, z, 1]);   // the two streets to the neighborhoods
  const dashIM = new THREE.InstancedMesh(dashGeo, yellow, dashes.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v3 = new THREE.Vector3(), sc = new THREE.Vector3(1, 1, 1);
  dashes.forEach(([x, z, rot], i) => { m4.compose(v3.set(x, 0.045, z), q.setFromEuler(e.set(0, rot ? Math.PI / 2 : 0, 0)), sc.set(1, 1, 1)); dashIM.setMatrixAt(i, m4); });
  root.add(dashIM);
  // continuous edge lines between intersections
  for (let i = 0; i < ROAD_LINES.length; i++) for (let j = 0; j + 1 < ROAD_LINES.length; j++) {
    const v = ROAD_LINES[i], a = ROAD_LINES[j] + 8.5, b = ROAD_LINES[j + 1] - 8.5, len = b - a, mid = (a + b) / 2;
    for (const s of [-1, 1]) {
      B.add(G.flat, paint, v + s * (ROAD_W / 2 - 0.45), 0.044, mid, 0, 0.18, 1, len, 0, 0, { shadow: false });
      B.add(G.flat, paint, mid, 0.044, v + s * (ROAD_W / 2 - 0.45), 0, len, 1, 0.18, 0, 0, { shadow: false });
    }
  }
  // crosswalks + stop lines
  const zebraGeo = new THREE.PlaneGeometry(0.75, 4).rotateX(-Math.PI / 2);
  const zebra = [];
  for (const x of ROAD_LINES) for (const z of ROAD_LINES) for (let k = -3; k <= 3; k++) {
    zebra.push([x + k * 1.5, z - 8.6, 0], [x + k * 1.5, z + 8.6, 0], [x - 8.6, z + k * 1.5, 1], [x + 8.6, z + k * 1.5, 1]);
  }
  for (const z of [0, 60]) for (let k = -3; k <= 3; k++) zebra.push([208.6, z + k * 1.5, 1]);
  const zebraIM = new THREE.InstancedMesh(zebraGeo, paint, zebra.length);
  zebra.forEach(([x, z, rot], i) => { m4.compose(v3.set(x, 0.046, z), q.setFromEuler(e.set(0, rot ? Math.PI / 2 : 0, 0)), sc.set(1, 1, 1)); zebraIM.setMatrixAt(i, m4); });
  root.add(zebraIM);

  // ======================= blocks: sidewalks with curbs, district ground =======================
  const sidewalkMat = pbr({ color: 0xffffff, map: tileTexture(0xf0dcf2, 0xd6bde3, 4, 'sw') });
  const pavingMat = pbr({ color: 0xffffff, map: tileTexture(0xe9d3ef, 0xcdb2dc, 2, 'pv') });
  const groundMats = {};
  const districtMat = (d) => groundMats[d] ||= ['downtown', 'urban', 'plaza'].includes(d)
    ? pbr({ color: 0xffffff, map: tileTexture(DISTRICTS[d].ground, shade(DISTRICTS[d].ground, 0.85), 3, d) })
    : pbr({ color: DISTRICTS[d].ground, map: d === 'beach' ? sandMat.map : grassTex });
  const curbMat = M(0xd9c6ee);
  const holesFor = (bx, bz) => {
    const holes = [];
    for (const p of POOLS) if (Math.abs(p.x - bx) < BLOCK_HALF && Math.abs(p.z - bz) < BLOCK_HALF) { const h = new THREE.Path(); const x0 = p.x - p.w / 2, x1 = p.x + p.w / 2, z0 = -(p.z - p.d / 2), z1 = -(p.z + p.d / 2); h.moveTo(x0, z0); h.lineTo(x0, z1); h.lineTo(x1, z1); h.lineTo(x1, z0); h.closePath(); holes.push(h); }
    if (Math.abs(bx - FOUNTAIN.x) < BLOCK_HALF && Math.abs(bz - FOUNTAIN.z) < BLOCK_HALF) { const h = new THREE.Path(); h.absarc(FOUNTAIN.x, -FOUNTAIN.z, FOUNTAIN.rim, 0, Math.PI * 2, true); holes.push(h); }
    return holes;
  };
  const slab = (cx, cz, half, holes, depth) => {
    const s = new THREE.Shape(); s.moveTo(cx - half, -(cz - half)); s.lineTo(cx + half, -(cz - half)); s.lineTo(cx + half, -(cz + half)); s.lineTo(cx - half, -(cz + half)); s.closePath();
    s.holes.push(...holes);
    const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 40 }); g.rotateX(-Math.PI / 2); scaleUV(g, 1 / 4);
    return g;
  };
  BLOCKS.forEach((bz, r) => BLOCKS.forEach((bx, c) => {
    const d = DISTRICT_GRID[r][c];
    const holes = holesFor(bx, bz);
    B.add(slab(bx, bz, BLOCK_HALF, holes, BLOCK_TOP), sidewalkMat, 0, 0, 0, 0, 1, 1, 1, 0, 0, { shadow: false });
    B.add(slab(bx, bz, BLOCK_HALF - 2.8, holes, 0.02), districtMat(d), 0, BLOCK_TOP, 0, 0, 1, 1, 1, 0, 0, { shadow: false });
    for (const s of [-1, 1]) { B.add(G.box, curbMat, bx + s * BLOCK_HALF, 0.15, bz, 0, 0.35, 0.32, BLOCK_HALF * 2 + 0.35); B.add(G.box, curbMat, bx, 0.15, bz + s * BLOCK_HALF, 0, BLOCK_HALF * 2 + 0.35, 0.32, 0.35); }
  }));

  { const g = scaleUV(new THREE.PlaneGeometry(ROAD_W, 48), ROAD_W / 8, 6).rotateX(-Math.PI / 2); B.add(g, asphaltMat, 262, 0.04, 30, 0, 1, 1, 1, 0, 0, { shadow: false }); }
  // the pavement along the eastern side of the city, the two streets to the neighborhoods, and two more blocks of houses
  const walk = (x1, x2, z1, z2) => { const w = x2 - x1, d = z2 - z1; B.add(scaleUV(new THREE.PlaneGeometry(w, d), w / 4, d / 4).rotateX(-Math.PI / 2), sidewalkMat, (x1 + x2) / 2, 0.036, (z1 + z2) / 2, 0, 1, 1, 1, 0, 0, { shadow: false }); };
  for (const [a, b] of [[-110, -6.2], [6.2, 53.8], [66.2, 121]]) walk(206.2, 209.8, a, b);
  for (const z of [0, 60]) for (const s of [-1, 1]) { walk(209.8, 267, z + s * 8 - 1.8, z + s * 8 + 1.8); B.add(G.flat, paint, 238, 0.044, z + s * (ROAD_W / 2 - 0.45), 0, 56, 1, 0.18, 0, 0, { shadow: false }); }
  for (const [x1, x2, z1, z2] of EAST_BLOCKS) { const w = x2 - x1, d = z2 - z1, cx = (x1 + x2) / 2, cz = (z1 + z2) / 2, top = scaleUV(new THREE.PlaneGeometry(w, d), w / 4, d / 4).rotateX(-Math.PI / 2), in2 = scaleUV(new THREE.PlaneGeometry(w - 6, d - 6), (w - 6) / 9, (d - 6) / 9).rotateX(-Math.PI / 2); B.add(top, sidewalkMat, cx, BLOCK_TOP, cz, 0, 1, 1, 1, 0, 0, { shadow: false }); B.add(in2, grassMat, cx, BLOCK_TOP + 0.02, cz, 0, 1, 1, 1, 0, 0, { shadow: false }); for (const s of [-1, 1]) { B.add(G.box, curbMat, cx + s * w / 2, 0.13, cz, 0, 0.35, 0.28, d + 0.35); B.add(G.box, curbMat, cx, 0.13, cz + s * d / 2, 0, w + 0.35, 0.28, 0.35); } }

  // ======================= buildings =======================
  const facMats = new Map();
  function facadeMat(style, color) {
    const k = style + color;
    if (!facMats.has(k)) {
      const { map, emissiveMap } = facadeTextures(style, color);
      const m = pbr({ color: 0xffffff, map, emissiveMap, emissive: 0xffd98a, emissiveIntensity: 0, roughness: style === 'glass' ? 0.3 : 0.85, metalness: style === 'glass' ? 0.3 : 0 });
      facMats.set(k, m); night.windows.push(m);
    }
    return facMats.get(k);
  }
  const wallGeo = (w, hh) => scaleUV(new THREE.PlaneGeometry(w, hh), w / 14, hh / 12.8);
  const roofMats = { pitched: [M(0xc8553d), M(0x5b6f8a), M(0x8a5a44), M(0x3f7f6a), M(0x7b61c9), M(0xc75b9b), M(0x6a4fb8)], flat: M(0xd3c3ec), solar: M(0x24345a, { roughness: 0.3, metalness: 0.4 }) };
  // ---- 3D facade detail: real window frames / sills / lintels (instanced per 120 m cell), floor bands,
  // corner pilasters, glass-tower fins, cornices. Placed exactly on the facade texture's window grid:
  // one tile = 4 bays of 3.5 m x 4 floors of 3.2 m, starting at the face's left edge and the block top.
  const WIN = {
    plaster: { cx: 1.75, w: 1.64, y: 0.6, h: 2.05 },
    brick: { cx: 1.75, w: 1.64, y: 0.6, h: 2.05 },
    modern: { cx: 1.75, w: 2.96, y: 0.4, h: 2.35 },
  };
  const unitGeo = {};
  const vcBox = (sx, sy, sz, x, y, z, color) => {
    const g = new THREE.BoxGeometry(sx, sy, sz); g.translate(x, y, z);
    const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
  };
  function windowUnit(style) {
    if (unitGeo[style]) return unitGeo[style];
    const { w, h } = WIN[style], t = 0.09, dz = style === 'modern' ? 0.06 : 0.08;
    const fc = style === 'modern' ? 0x3a3f49 : 0xfbfaf7;
    const parts = [
      vcBox(w + 2 * t, t, dz, 0, h / 2 + t / 2, dz / 2, fc), vcBox(w + 2 * t, t, dz, 0, -h / 2 - t / 2, dz / 2, fc),
      vcBox(t, h, dz, -w / 2 - t / 2, 0, dz / 2, fc), vcBox(t, h, dz, w / 2 + t / 2, 0, dz / 2, fc),
      vcBox(0.05, h, 0.04, 0, 0, 0.02, fc),                                        // centre mullion
    ];
    if (style !== 'modern') parts.push(vcBox(w + 0.34, 0.07, 0.22, 0, -h / 2 - t - 0.035, 0.11, 0xe9e4da));   // stone sill
    if (style === 'brick') parts.push(vcBox(w + 0.36, 0.24, 0.06, 0, h / 2 + t + 0.12, 0.03, 0x8e4a35));   // brick lintel
    if (style === 'plaster') parts.push(vcBox(w + 0.3, 0.07, 0.14, 0, h / 2 + t + 0.06, 0.07, 0xf4f1ea));  // little hood
    return (unitGeo[style] = mergeGeometries(parts));
  }
  const winInst = new Map();   // `${style}|${cell}` -> matrices
  const winMat = M(0xffffff, { vertexColors: true, roughness: 0.6 });
  const _wm = new THREE.Matrix4(), _wq = new THREE.Quaternion(), _we = new THREE.Euler(), _wp = new THREE.Vector3(), _ws = new THREE.Vector3(1, 1, 1);
  const maxWinFloors = Q.level === 'high' ? 99 : Q.level === 'medium' ? 4 : 0;
  function facadeDetail(x, z, w, d, hgt, style, color, o) {
    const y0 = BLOCK_TOP + (o.base || 0), floors = Math.floor((hgt - 0.3) / 3.2 + 0.05);
    const faces = [
      { cx: x, cz: z + d / 2, rot: 0, len: w }, { cx: x, cz: z - d / 2, rot: Math.PI, len: w },
      { cx: x + w / 2, cz: z, rot: Math.PI / 2, len: d }, { cx: x - w / 2, cz: z, rot: -Math.PI / 2, len: d },
    ];
    const band = M(shade(color, style === 'brick' ? 0.78 : 0.9));
    for (const f of faces) {
      const ax = Math.cos(f.rot), az = -Math.sin(f.rot), nx = Math.sin(f.rot), nz = Math.cos(f.rot);
      const at = (lx, out = 0) => [f.cx + ax * lx + nx * out, f.cz + az * lx + nz * out];
      if (style === 'glass') {
        // vertical fins on the bay lines + spandrel bands on every floor
        for (let k = 1; k * 3.5 < f.len - 0.5; k++) { const [px, pz] = at(-f.len / 2 + k * 3.5, 0.17); B.add(G.box, metal, px, y0 + hgt / 2, pz, f.rot, 0.12, hgt, 0.34); }
        for (let fl = 1; fl <= floors; fl++) { const [px, pz] = at(0, 0.07); B.add(G.box, band, px, y0 + fl * 3.2 - 0.05, pz, f.rot, f.len, 0.26, 0.14); }
        continue;
      }
      // floor bands (string courses) between floors
      for (let fl = 1; fl < floors; fl++) { const [px, pz] = at(0, 0.05); B.add(G.box, band, px, y0 + fl * 3.2 - 0.04, pz, f.rot, f.len + 0.1, 0.16, 0.1); }
      // window frames on the texture grid
      const spec = WIN[style]; if (!spec) continue;
      for (let fl = 0; fl < Math.min(floors, maxWinFloors); fl++) {
        const wy = y0 + fl * 3.2 + spec.y + spec.h / 2;
        if (wy + spec.h / 2 > y0 + hgt - 0.2) break;
        for (let k = 0; (k + 1) * 3.5 <= f.len + 0.01; k++) {
          const lx = -f.len / 2 + k * 3.5 + spec.cx;
          const [px, pz] = at(lx, 0.005);
          if (o.door && wy - spec.h / 2 < y0 + 4.7 && Math.hypot(px - o.door.x, pz - o.door.z) < 10.5) continue;   // storefront / sign area
          const cell = `${style}|${Math.floor(px / 120)},${Math.floor(pz / 120)}`;
          if (!winInst.has(cell)) winInst.set(cell, []);
          winInst.get(cell).push(_wm.compose(_wp.set(px, wy, pz), _wq.setFromEuler(_we.set(0, f.rot, 0)), _ws).clone());
        }
      }
    }
    if (style === 'brick' || style === 'plaster') {
      // corner pilasters
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.add(G.box, band, x + sx * (w / 2), y0 + hgt / 2, z + sz * (d / 2), 0, 0.55, hgt, 0.55);
    }
    // cornice below the roof line (flat roofs)
    if (o.roof !== 'pitched') B.add(G.box, M(shade(color, style === 'glass' ? 0.7 : 1.1)), x, y0 + hgt - 0.12, z, 0, w + 0.44, 0.24, d + 0.44);
    else { // eaves fascia + gutters on pitched houses
      const alongX = w >= d;
      for (const s of [-1, 1]) B.add(G.box, M(0xf4f1ea), x + (alongX ? 0 : s * (w / 2 + 0.72)), y0 + hgt - 0.02, z + (alongX ? s * (d / 2 + 0.72) : 0), 0, alongX ? w + 0.9 : 0.14, 0.16, alongX ? 0.14 : d + 0.9);
    }
  }
  function buildWindowInstances() {
    for (const [key, list] of winInst) {
      const style = key.split('|')[0];
      const im = new THREE.InstancedMesh(windowUnit(style), winMat, list.length);
      list.forEach((m, i) => im.setMatrixAt(i, m));
      im.computeBoundingSphere(); im.castShadow = false; im.receiveShadow = true;
      root.add(im);
    }
    winInst.clear();
  }
  function building(x, z, w, d, hgt, color, o = {}) {
    const style = o.style || 'plaster', y0 = BLOCK_TOP + (o.base || 0), top = y0 + hgt;
    const fm = facadeMat(style, color);
    if (!o.base) B.add(G.box, M(shade(color, 0.72)), x, y0 + 0.35, z, 0, w + 0.3, 0.7, d + 0.3);
    B.add(wallGeo(w, hgt), fm, x, y0 + hgt / 2, z + d / 2, 0);
    B.add(wallGeo(w, hgt), fm, x, y0 + hgt / 2, z - d / 2, Math.PI);
    B.add(wallGeo(d, hgt), fm, x + w / 2, y0 + hgt / 2, z, Math.PI / 2);
    B.add(wallGeo(d, hgt), fm, x - w / 2, y0 + hgt / 2, z, -Math.PI / 2);
    facadeDetail(x, z, w, d, hgt, style, color, o);
    let roofH = 0.9;
    if (o.roof === 'pitched') {
      const alongX = w >= d, spanW = alongX ? d : w, len = alongX ? w : d, rh = Math.min(spanW * 0.42, 6);
      const sh = new THREE.Shape(); sh.moveTo(-spanW / 2 - 0.7, 0); sh.lineTo(spanW / 2 + 0.7, 0); sh.lineTo(0, rh); sh.closePath();
      const g = new THREE.ExtrudeGeometry(sh, { depth: len + 0.9, bevelEnabled: false }); g.translate(0, 0, -(len + 0.9) / 2);
      B.add(g, o.roofMat || pick(roofMats.pitched), x, top, z, alongX ? Math.PI / 2 : 0);
      B.add(G.box, M(0xb5654a), x + (alongX ? w * 0.25 : spanW * 0.2), top + rh * 0.6, z + (alongX ? -spanW * 0.12 : d * 0.25), 0, 0.9, rh * 0.9 + 1, 0.9);
      roofH = rh;
    } else {
      B.add(G.box, roofMats.flat, x, top + 0.1, z, 0, w, 0.2, d);
      const pc = shade(color, 1.08);
      for (const s of [-1, 1]) { B.add(G.box, M(pc), x, top + 0.45, z + s * (d / 2), 0, w + 0.5, 0.9, 0.4); B.add(G.box, M(pc), x + s * (w / 2), top + 0.45, z, 0, 0.4, 0.9, d + 0.5); }
      if (o.solar) for (let i = 0; i < 3; i++) B.add(G.box, roofMats.solar, x - w / 4 + (i * w) / 4, top + 0.7, z, 0, w / 5, 0.08, d * 0.5, -0.35);
      else if (w * d > 120) {
        B.add(G.box, M(0xd7dbe0), x - w * 0.2, top + 0.7, z + d * 0.15, 0, 2.2, 1.2, 1.6);
        B.add(G.box, M(0xd7dbe0), x + w * 0.22, top + 0.6, z - d * 0.2, 0, 1.6, 1, 1.6);
        if (rnd() < 0.5) { B.add(G.cyl, M(0x9aa3ad), x + w * 0.25, top + 1.7, z + d * 0.2, 0, 1.1, 2.6, 1.1); B.add(G.cone, M(0x7d858f), x + w * 0.25, top + 3.3, z + d * 0.2, 0, 1.2, 0.7, 1.2); }
      }
      if (o.antenna) { B.add(G.cyl6, M(0xdddddd), x, top + 4, z, 0, 0.15, 8, 0.15); B.add(G.sph, basic(0xff4d4d), x, top + 8.1, z, 0, 0.25, 0.25, 0.25); }
    }
    // balconies on the two long faces
    if (o.balconies && hgt > 7) {
      const floors = Math.floor(hgt / 3.2), bays = Math.floor(w / 3.5);
      for (const s of [-1, 1]) for (let f = 1; f < floors; f++) for (let k = 0; k < bays; k++) {
        if ((k + f) % 2 && o.balconies !== 'all') continue;
        const bx = x - w / 2 + 1.75 + k * 3.5, by = y0 + f * 3.2, bz = z + s * (d / 2 + 0.55);
        B.add(G.box, M(0xf2efe9), bx, by + 0.05, bz, 0, 2.8, 0.18, 1.1);
        B.add(G.box, o.glassRail ? glass : M(0x3d3f4a), bx, by + 0.55, bz + s * 0.52, 0, 2.8, 0.85, 0.06);
        for (const t of [-1, 1]) B.add(G.box, M(0x3d3f4a), bx + t * 1.37, by + 0.55, bz, 0, 0.06, 0.85, 1.05);
        if (rnd() < 0.3) B.add(G.sph, M(pick([0x5cbf60, 0xff8fb4, 0xffd34e])), bx + 0.9, by + 0.45, bz, 0, 0.35, 0.3, 0.35);
      }
    }
    if (!o.base) colliders.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, h: top + roofH });
    else { const c = colliders.find((k) => k.minX <= x && k.maxX >= x && k.minZ <= z && k.maxZ >= z && k.h != null); if (c) c.h = Math.max(c.h, top + roofH); }
  }
  // ---- varied silhouettes (setbacks, round towers, turrets, crowns, glowing edges) so the skyline is not a field of boxes
  const PYR = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1).rotateY(Math.PI / 4);
  const DOME = new THREE.SphereGeometry(1, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2);
  const neon = [0x7ee8ff, 0xff8fd8, 0xc9a2ff, 0xfff07a].map((c) => basic(c));
  const snapH = (h) => Math.max(1, Math.round(h / 3.2)) * 3.2 + 0.3;
  const tier = (x, z, w, d, base, hgt, color, o = {}) => building(x, z, w, d, hgt, color, { ...o, base });
  function edgeGlow(x, z, w, d, y0, hgt, mat) {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.add(G.box, mat, x + sx * (w / 2 + 0.05), y0 + hgt / 2, z + sz * (d / 2 + 0.05), 0, 0.2, hgt, 0.2, 0, 0, { shadow: false });
    for (const s of [-1, 1]) { B.add(G.box, mat, x, y0 + hgt - 0.05, z + s * (d / 2 + 0.06), 0, w + 0.3, 0.18, 0.12, 0, 0, { shadow: false }); B.add(G.box, mat, x + s * (w / 2 + 0.06), y0 + hgt - 0.05, z, 0, 0.12, 0.18, d + 0.3, 0, 0, { shadow: false }); }
  }
  function roundTower(x, z, r, hgt, color, o = {}) {
    const y0 = BLOCK_TOP + (o.base || 0), style = o.style || 'glass', top = y0 + hgt;
    const bays = Math.max(4, Math.round((2 * Math.PI * r) / 3.5));
    const g = scaleUV(new THREE.CylinderGeometry(r, r, hgt, bays * 2, 1, true), (bays * 3.5) / 14, hgt / 12.8);
    B.add(g, facadeMat(style, color), x, y0 + hgt / 2, z);
    const band = M(shade(color, style === 'brick' ? 0.78 : 0.88));
    for (let fl = 1; fl * 3.2 < hgt - 0.6; fl++) B.add(G.cyl, band, x, y0 + fl * 3.2 - 0.05, z, 0, r + 0.1, 0.22, r + 0.1);
    B.add(G.cyl, roofMats.flat, x, top + 0.1, z, 0, r + 0.1, 0.2, r + 0.1);
    B.add(G.cyl, M(shade(color, 1.08)), x, top + 0.45, z, 0, r + 0.28, 0.7, r + 0.28);
    if (o.cap === 'cone') B.add(G.cone, o.capMat || pick(roofMats.pitched), x, top + 0.8 + r * 0.9, z, 0, r + 0.5, r * 1.8, r + 0.5);
    else if (o.cap === 'dome') B.add(DOME, o.capMat || glass, x, top + 0.8, z, 0, r * 0.95, r * 0.75, r * 0.95);
    else if (o.cap === 'spire') { B.add(G.cone, metal, x, top + 0.8 + r, z, 0, r * 0.55, r * 2, r * 0.55); B.add(G.cyl6, metal, x, top + 0.8 + 2 * r + 3, z, 0, 0.12, 6, 0.12); }
    if (o.glow) B.add(G.cyl, o.glow, x, top + 0.82, z, 0, r + 0.32, 0.12, r + 0.32, 0, 0, { shadow: false });
    if (!o.noCollide) colliders.push({ x, z, r: r + 0.1 });
  }
  const _bu = new THREE.Vector3(0, 1, 0);
  function beam(a, b, r, mat) { const d = new THREE.Vector3().subVectors(b, a), m = mesh(G.cyl6, mat); m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(_bu, d.clone().normalize()); m.scale.set(r, d.length(), r); B.addObject(m); }
  // Lumora Tower: the tallest tower, stepped glass with a round crown and a spinning golden star
  function lumoraTower(x, z) {
    const y = BLOCK_TOP;
    building(x, z, 18, 18, 22.7, 0xa9c4ff, { style: 'glass' });
    tier(x, z, 13.5, 13.5, 22.7, 19.5, 0xc3a9ff, { style: 'glass' });
    roundTower(x, z, 5.2, 16.3, 0xa9c4ff, { base: 42.2, cap: 'dome', glow: neon[1] });
    edgeGlow(x, z, 18, 18, y, 22.7, neon[0]); edgeGlow(x, z, 13.5, 13.5, y + 22.7, 19.5, neon[1]);
    B.add(G.cyl6, metal, x, y + 42.2 + 16.3 + 4.5, z, 0, 0.2, 5, 0.2);
    const star = mesh(starGeometry(3, 0.8), starMaterial(), x, y + 42.2 + 16.3 + 9.5, z); root.add(star);
    animated.push((dt, t) => { star.rotation.y = t * 0.7; });
    addSign(() => L({ en: 'Lumora Tower', he: 'מגדל לומורה' }), { icon: 'star', bg: '#6c4cf1', fg: '#fff', font: 'bold 56px Rubik, Arial' }, 9, 2.2, root, x, y + 19, z + 9.06);
  }
  // Sky Needle: observation tower with a glowing saucer deck
  function needleTower(x, z) {
    const y = BLOCK_TOP, legM = M(0xf4f1ff, { metalness: 0.3, roughness: 0.4 });
    B.add(G.cyl, M(0xd9c8ef), x, y + 1, z, 0, 6.5, 2, 6.5);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2, c = Math.cos(a), s2 = Math.sin(a);
      const p0 = new THREE.Vector3(x + c * 5.4, y + 2, z + s2 * 5.4), p1 = new THREE.Vector3(x + c * 1.3, y + 22, z + s2 * 1.3), p2 = new THREE.Vector3(x + c * 3.2, y + 42, z + s2 * 3.2);
      beam(p0, p1, 0.55, legM); beam(p1, p2, 0.5, legM);
    }
    B.add(G.cyl, legM, x, y + 23, z, 0, 1.2, 42, 1.2);
    B.add(G.cone, white, x, y + 41.6, z, 0, 9, 3, 9, Math.PI);
    B.add(G.cyl, white, x, y + 43.6, z, 0, 9.4, 1.2, 9.4);
    B.add(G.cyl, glass, x, y + 45.2, z, 0, 8.6, 2, 8.6);
    B.add(G.cone, M(0x8f7cff), x, y + 47.2, z, 0, 9.6, 2, 9.6);
    B.add(G.torus, neon[0], x, y + 43.6, z, 0, 9.6, 9.6, 9.6, Math.PI / 2);
    B.add(G.cyl, white, x, y + 50, z, 0, 3, 1.4, 3);
    B.add(G.cone, metal, x, y + 58, z, 0, 0.8, 14, 0.8);
    B.add(G.sph, neon[1], x, y + 65.2, z, 0, 0.45, 0.45, 0.45);
    colliders.push({ x, z, r: 6.6 });
  }
  // door + storefront on one face (local +z = outward)
  function facadeFront(g, p, faceW) {
    const shop = p.type !== 'home' && p.type !== 'apts';
    if (shop) {
      const sw = Math.min(faceW - 1.5, 18);
      const sf = new THREE.Mesh(new THREE.PlaneGeometry(sw, 4.4), pbr({ map: storefrontTexture(shade(p.color, 0.8), p.type === 'food' ? 0xff6b6b : 0x7c5cff), roughness: 0.4 }));
      sf.position.set(0, 2.45, 0.08); g.add(sf);
      const aw = new THREE.Mesh(new THREE.BoxGeometry(Math.min(sw, 12), 0.12, 2.2), pbr({ map: stripedTexture(p.type === 'food' ? 0xff6b6b : p.type === 'clothing' ? 0xb69cff : 0x3fb6ff, 0xffffff, 10) }));
      aw.position.set(0, 4.45, 1.0); aw.rotation.x = 0.28; aw.castShadow = true; g.add(aw);
      for (const s of [-1, 1]) ad(g, mesh(G.cyl6, metal, s * (Math.min(sw, 12) / 2 - 0.2), 4.05, 2.0)).scale.set(0.05, 0.8, 0.05);
      // planters by the door
      for (const s of [-1, 1]) { ad(g, mesh(G.rbox, M(0x9a8f84), s * 2.6, 0.45, 0.7)).scale.set(0.9, 0.9, 0.9); g.add(mesh(new THREE.IcosahedronGeometry(0.6, 1), M(0x4fae5a, { flatShading: true }), s * 2.6, 1.25, 0.7)); }
    }
    if (p.house) {   // homes get a people-sized front door with a lamp on each side, so the name sign fits above it
      ad(g, mesh(G.box, M(0xf4efe6), 0, 1.45, 0.12)).scale.set(2.3, 2.9, 0.25);
      ad(g, mesh(G.box, darkWood, 0, 1.32, 0.26)).scale.set(1.7, 2.6, 0.08);
      ad(g, mesh(G.sph, M(0xe8c15a, { metalness: 0.6, roughness: 0.3 }), 0.6, 1.3, 0.34)).scale.setScalar(0.08);
      ad(g, mesh(G.box, M(0xcfc8bd), 0, 0.08, 0.9)).scale.set(3.0, 0.16, 1.4);
      for (const s of [-1, 1]) { const l = mesh(G.box, basic(0xfff1b8), s * 1.45, 2.0, 0.25, false); l.scale.set(0.2, 0.42, 0.2); g.add(l); }
      return;
    }
    ad(g, mesh(G.box, M(0xf4efe6), 0, 1.85, 0.12)).scale.set(2.9, 3.7, 0.25);
    ad(g, mesh(G.box, shop ? glass : darkWood, 0, 1.7, 0.26)).scale.set(2.2, 3.3, 0.08);
    if (!shop) ad(g, mesh(G.sph, M(0xe8c15a, { metalness: 0.6, roughness: 0.3 }), 0.75, 1.7, 0.34)).scale.setScalar(0.09);
    ad(g, mesh(G.box, M(0xcfc8bd), 0, 0.08, 0.9)).scale.set(3.4, 0.16, 1.4);
    const lampL = mesh(G.box, basic(0xfff1b8), 0, 3.85, 0.3, false); lampL.scale.set(0.6, 0.18, 0.18); g.add(lampL);
  }

  // signs: text + vector icon, re-rendered on language change
  const doorPadMat = basic(0x7c5cff, { transparent: true, opacity: 0.5, depthWrite: false });
  animated.push((dt, t) => { doorPadMat.opacity = 0.28 + Math.sin(t * 3) * 0.16; });
  const padGeo = new THREE.RingGeometry(0.9, 1.35, 32).rotateX(-Math.PI / 2);
  const DSTYLE = { downtown: 'glass', urban: 'brick', luxury: 'modern', family: 'plaster', beach: 'plaster', fun: 'modern' };
  // ---- player houses: every neighbourhood has its own kinds of houses, each one different
  const houseGreens = [];
  function houseShape(p) {
    const [x, z] = p.pos, [w, d, hh] = p.size, door = doorOf(p), v = p.variant, c = p.color, rm = roofMats.pitched[(p.num * 3) % roofMats.pitched.length];
    const fz = p.face === 'n' ? -1 : 1;
    if (p.hood === 'family') {
      if (v === 0) building(x, z, w, d, hh, c, { door, roof: 'pitched', roofMat: rm });
      else if (v === 1) { building(x, z, w * 0.7, d, hh, c, { door, roof: 'pitched', roofMat: rm }); building(x + w * 0.38, z - fz * d * 0.15, w * 0.45, d * 0.7, hh * 0.72, shade(c, 0.96), { roof: 'pitched', roofMat: rm }); }
      else if (v === 2) { building(x, z, w, d, hh * 0.55, c, { door }); tier(x, z, w * 0.9, d * 0.8, hh * 0.55, hh * 0.5, shade(c, 1.04), { roof: 'pitched', roofMat: rm }); }
      else { building(x, z, w, d, hh, c, { door, roof: 'pitched', roofMat: rm }); roundTower(x - w / 2 + 0.9, z + fz * (d / 2 - 0.9), 1.6, hh + 2.6, 0xffffff, { style: 'plaster', cap: 'cone' }); }
      for (const s2 of [-1, 1]) B.add(G.box, M(0xffffff), door.x + s2 * 2, BLOCK_TOP + 1.4, door.z + fz * 0.8, 0, 0.22, 2.8, 0.22);     // porch posts
      B.add(G.box, rm, door.x, BLOCK_TOP + 2.9, door.z + fz * 0.2, 0, 5, 0.2, 2.2);
      houseGreens.push(['tree', x + w / 2 + 2.5, z, 'round'], ['bed', door.x + 3.2, door.z + fz * 1.6], ['bush', door.x - 3, door.z + fz * 1.2]);
    } else if (p.hood === 'luxury') {
      if (v === 0) { building(x, z + fz * d * 0.075, w, d * 0.85, 3.6, c, { door, style: 'modern' }); tier(x + w * 0.18, z, w * 0.8, d * 0.6, 3.6, 3.4, c, { style: 'modern', solar: true }); B.add(G.box, M(0xff6fb1), x + w * 0.18, BLOCK_TOP + 3.65, z + fz * d * 0.3, 0, w * 0.8, 0.12, 0.1, 0, 0, { shadow: false }); }
      else if (v === 1) building(x, z, w, d, hh, c, { door, style: 'modern', balconies: 'all', glassRail: true });
      else if (v === 2) { building(x, z, w, d, hh * 0.6, c, { door, style: 'modern' }); roundTower(x + w / 2 - 2.4, z - fz * (d / 2 - 2.4), 2.4, hh + 2.5, 0xe9f3ff, { style: 'glass', cap: 'dome' }); }
      else { building(x, z, w, d, hh * 0.55, c, { door, style: 'modern' }); tier(x - w * 0.12, z, w * 0.7, d * 0.7, hh * 0.55, hh * 0.45, shade(c, 0.97), { style: 'modern', solar: true }); }
      houseGreens.push(['palm', x + w / 2 + 2.2, z + fz * 4], ['palm', x - w / 2 - 2.2, z + fz * 4], ['bush', door.x + 3.5, door.z + fz * 1.2]);
    } else if (p.hood === 'beach') {
      const rb = [roofMats.pitched[1], roofMats.pitched[3], roofMats.pitched[4]][p.num % 3];
      if (v === 0) { building(x, z, w, d, hh, c, { door, roof: 'pitched', roofMat: rb }); roundTower(x - w / 2 + 0.6, z + fz * (d / 2 - 0.6), 1.6, hh + 2.6, 0xffffff, { style: 'plaster', cap: 'cone' }); }
      else if (v === 1) building(x, z, w, d, hh, c, { door, balconies: 'all', glassRail: true });
      else if (v === 2) { building(x, z, w, d, hh * 0.55, c, { door }); tier(x, z, w * 0.75, d * 0.75, hh * 0.55, hh * 0.5, shade(c, 1.05), { roof: 'pitched', roofMat: rb }); }
      else { building(x, z, w, d, hh * 0.8, c, { door, roof: 'pitched', roofMat: rb }); roundTower(x + w / 2 - 1.4, z, 1.5, hh + 5, 0xffffff, { style: 'plaster', cap: 'cone', capMat: M(0xff5c7a) }); }
      B.add(G.box, M(0xd6a878), door.x, BLOCK_TOP + 0.12, door.z + fz * 1.2, 0, 5, 0.24, 2.6);   // wooden deck
      houseGreens.push(['palm', x + w / 2 + 2, z + fz * 3]);
    } else {   // urban townhouses: tall and narrow, brick
      if (v === 0) building(x, z, w, d, hh, c, { door, style: 'brick', roof: 'pitched', roofMat: rm });
      else if (v === 1) { building(x, z, w, d, hh, c, { door, style: 'brick', balconies: true }); roundTower(x + w / 2 - 1.1, z + fz * (d / 2 - 1.1), 1.4, hh + 3, c, { style: 'brick', cap: 'cone' }); }
      else if (v === 2) { building(x, z, w, d, hh, c, { door, style: 'brick' }); tier(x, z, w * 0.6, d * 0.6, hh, 3.2, shade(c, 1.1), { style: 'modern', roof: 'pitched' }); }
      else building(x, z, w, d, hh + 3, c, { door, style: 'brick', roof: 'pitched', roofMat: rm, balconies: true });
      houseGreens.push(['bush', door.x + 2.6, door.z + fz * 0.9], ['bush', door.x - 2.6, door.z + fz * 0.9]);
    }
  }
  for (const p of PLACES) {
    if (!p.size) continue;
    const [x, z] = p.pos; const [w, d, hh] = p.size;
    const style = p.id === 'cityhall' || p.id === 'library' || p.id === 'bank' ? 'plaster' : p.id === 'mall' || p.id === 'hotel' ? 'glass' : DSTYLE[p.district] || 'plaster';
    const roof = p.type === 'home' && (p.district === 'family' || p.district === 'beach') ? 'pitched' : null;
    const sideOn = p.face === 'e' || p.face === 'w';
    const themed = !p.house && buildThemed(p, sideOn ? d : w, sideOn ? w : d, hh, { root, B, y0: BLOCK_TOP, pos: { x, z }, rot: doorOf(p).rot, night, animated, colliders });
    if (themed) colliders.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, h: BLOCK_TOP + themeTop[p.id] });
    else if (p.house && p.variant !== 'orig') houseShape(p);
    else building(x, z, w, d, hh, p.color, { door: doorOf(p), style, roof, balconies: p.id === 'hotel' ? 'all' : !!p.apts, glassRail: p.id === 'hotel' || p.id === 'apts_beach', solar: p.district === 'luxury', antenna: p.id === 'hospital' });
    if (p.apts) { const ry = BLOCK_TOP + hh; B.add(G.box, M(shade(p.color, 0.8)), x, ry + 0.5, z, 0, w + 0.6, 1, d + 0.6); roundTower(x + w / 2 - 2, z - d / 2 + 2, 1.6, hh + 4, shade(p.color, 1.1), { cap: 'dome' }); }
    const door = doorOf(p);
    const faceW = p.face === 'n' || p.face === 's' ? w : d;
    const dg = new THREE.Group(); dg.position.set(door.x - Math.sin(door.rot) * 1.2, BLOCK_TOP, door.z - Math.cos(door.rot) * 1.2); dg.rotation.y = door.rot; root.add(dg);
    facadeFront(dg, p, faceW);
    const pad = new THREE.Mesh(padGeo, doorPadMat); pad.position.set(0, 0.04, 2.0); dg.add(pad);
    const sw = Math.min(faceW * 0.75, 13);
    if (p.house) addSign(() => { const o = ownerOf(p.id); return `${L(p.name)} · ${o ? (isMine(p.id) ? L({ en: 'Home ♥', he: 'הבית שלי ♥' }) : o) : L({ en: 'Free!', he: 'פנוי!' })}`; }, { icon: '🏡', bg: '#ffffffee', fg: '#3b2d6b', border: '#ff6fb1' }, 5.2, 1.3, dg, 0, 3.72, 0.32);
    else addSign(() => L(p.name), { icon: p.icon, bg: '#ffffffee', fg: '#3b2d6b', border: '#7c5cff' }, ...(SIGN_AT[p.id] ? [SIGN_AT[p.id][0], SIGN_AT[p.id][0] / 4, dg, 0, SIGN_AT[p.id][1], SIGN_AT[p.id][2]] : [sw, sw / 4, dg, 0, Math.min(hh - 1.3, 6.4), 0.3]));
    zones.push({ kind: 'door', id: p.id, x: door.x + Math.sin(door.rot) * 0.6, z: door.z + Math.cos(door.rot) * 0.6, r: 2.4, place: p });
    // ---- landmark details
    if (p.id === 'cityhall' || p.id === 'library' || p.id === 'bank') {
      const n = p.id === 'cityhall' ? 8 : 4, colW = Math.min(faceW - 4, n * 3.4);
      for (let i = 0; i < n; i++) { const c = mesh(G.cyl, white, -colW / 2 + (i * colW) / (n - 1), 3.6, 2.4); c.scale.set(0.45, 7, 0.45); dg.add(c); }
      ad(dg, mesh(G.box, white, 0, 7.4, 2.4)).scale.set(colW + 2, 0.7, 2.2);
      const ped = new THREE.Shape(); ped.moveTo(-colW / 2 - 1, 0); ped.lineTo(colW / 2 + 1, 0); ped.lineTo(0, 2.4); ped.closePath();
      dg.add(mesh(new THREE.ExtrudeGeometry(ped, { depth: 1.8, bevelEnabled: false }), white, 0, 7.75, 1.5));
      for (let i = 0; i < 3; i++) { const top = 0.08 * (i + 1), dep = 3.0 - i * 0.8; ad(dg, mesh(G.box, M(0xe8e2d6), 0, top / 2, 1.1 + dep / 2)).scale.set(colW + 3 - i * 0.4, top, dep); }
      for (const s of [-1, 1]) { const rx = s * 1.6; for (const pz of [2.2, 4.3]) ad(dg, mesh(G.cyl6, metal, rx, 0.55, pz)).scale.set(0.03, 1.0, 0.03); const rl = mesh(G.cyl6, metal, rx, 1.02, 3.25); rl.scale.set(0.025, 2.2, 0.025); rl.rotation.x = Math.PI / 2; dg.add(rl); }
    }
    if (p.id === 'community') {
      const cols = [0xff5c8a, 0xff9f5a, 0xffd34e, 0x8be08b, 0x3fb6ff, 0x7c5cff], fw = d;
      cols.forEach((c, i) => {   // a fan of coloured fins on both sides of the door, stepping up to the roof
        for (const s of [-1, 1]) { const o = s * (8 + i * 1.15), hgt = 5 + i * 1.15; ad(dg, mesh(G.rbox, M(c), o, hgt / 2, 0.7)).scale.set(0.55, hgt, 1.1); }
        const arc = mesh(new THREE.TorusGeometry(5.6 - i * 0.42, 0.21, 10, 40, Math.PI), M(c), 0, 7.3, 0.55); dg.add(arc);
      });
    }
    if (p.id === 'mall') { const c = mesh(G.box, glass, x, BLOCK_TOP + 5.2, z - d / 2 - 2.5); c.scale.set(16, 0.3, 5); root.add(c); for (const s of [-1, 1]) ad(root, mesh(G.cyl, metal, x + s * 7.6, BLOCK_TOP + 2.6, z - d / 2 - 4.6)).scale.set(0.15, 5.2, 0.15); }
    if (p.id === 'home_family') {
      for (let i = -4; i <= 4; i++) { B.add(G.box, white, x + 13, BLOCK_TOP + 0.6, z + i * 2.6, 0, 0.18, 1.2, 0.18); }
      B.add(G.box, white, x + 13, BLOCK_TOP + 1.0, z, 0, 0.1, 0.12, 21); B.add(G.box, white, x + 13, BLOCK_TOP + 0.55, z, 0, 0.1, 0.12, 21);
    }
  }

  // ======================= filler buildings =======================
  const footprints = PLACES.filter((p) => p.size).map((p) => ({ x: p.pos[0], z: p.pos[1], w: p.size[0] + 10, d: p.size[1] + 10 }));
  for (const p of POOLS) footprints.push({ x: p.x, z: p.z, w: p.w + 14, d: p.d + 14 });
  const special = new Set(['0,0', '-80,80']); // plaza, park
  const overlaps = (x, z, w, d) => footprints.some((f) => Math.abs(f.x - x) < (f.w + w) / 2 && Math.abs(f.z - z) < (f.d + d) / 2);
  const trees = { round: [], pine: [], palm: [] }, bushes = [], flowers = [];
  const inArea = (x, z, m = 1) => Object.values(AREAS).some((a) => areaHas(a, x, z, m));
  const eastRoad = (x, z) => (x > 205 && x < 275 && (Math.abs(z - 60) < 11 || Math.abs(z) < 11)) || EAST_BLOCKS.some((b) => x > b[0] - 1 && x < b[1] + 1 && z > b[2] - 1 && z < b[3] + 1);   // the way to the neighborhoods stays clear
  const tree = (x, z, kind = 'round', s = 1) => { if (inArea(x, z) || eastRoad(x, z) || GATES.some((p) => Math.hypot(x - p.pos[0], z - p.pos[1]) < 17)) return; trees[kind].push([x, z, s, groundAt(x, z)]); colliders.push({ x, z, r: 0.5 * s }); };
  const bush = (x, z, s = 1) => !inArea(x, z) && !eastRoad(x, z) && bushes.push([x, z, s, groundAt(x, z)]);
  const flowerBed = (x, z, n = 10, rad = 1.2) => { if (!inArea(x, z, 2)) for (let i = 0; i < n; i++) { const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * rad; flowers.push([x + Math.cos(a) * r, z + Math.sin(a) * r, groundAt(x, z)]); } };
  for (const [k, gx, gz, kind] of houseGreens) { if (k === 'tree' || k === 'palm') tree(gx, gz, k === 'palm' ? 'palm' : kind || 'round', 1); else if (k === 'bush') bush(gx, gz, 1.1); else flowerBed(gx, gz, 8, 1); }
  BLOCKS.forEach((bz, r) => BLOCKS.forEach((bx, c) => {
    if (special.has(`${bx},${bz}`)) return;
    const d = DISTRICT_GRID[r][c];
    for (const [ox, oz] of [[-15, -15], [15, -15], [-15, 15], [15, 15]]) {
      const x = bx + ox, z = bz + oz;
      const w = rr(12, 20), dd = rr(12, 20);
      if (overlaps(x, z, w, dd)) { if (!overlaps(x, z, 4, 4) && d !== 'downtown' && d !== 'urban') tree(x, z, d === 'beach' ? 'palm' : 'round', rr(0.9, 1.3)); continue; }
      if (d === 'downtown') {
        const H = rr(22, 46), c = pick([0x9fb7ff, 0xc3a9ff, 0x8fd0ff, 0xe0c8ff, 0xa9c4ff]), v = rnd(), glow = pick(neon);
        if (bx === 0 && bz === -80 && ox === 15 && oz === -15) lumoraTower(x, z);
        else if (bx === 80 && bz === 0 && ox === 15 && oz === -15) needleTower(x, z);
        else if (v < 0.24) {   // wedding-cake setbacks
          const h1 = snapH(H * 0.5), h2 = snapH(H * 0.3), h3 = snapH(H * 0.22);
          building(x, z, w, dd, h1, c, { style: 'glass' });
          tier(x, z, w * 0.74, dd * 0.74, h1, h2, c, { style: 'glass' });
          tier(x, z, w * 0.48, dd * 0.48, h1 + h2, h3, c, { style: 'glass', antenna: true });
          edgeGlow(x, z, w * 0.48, dd * 0.48, BLOCK_TOP + h1 + h2, h3, glow);
        } else if (v < 0.44) {  // round glass tower on a podium
          building(x, z, w, dd, 6.7, c, { style: 'modern' });
          roundTower(x, z, Math.min(w, dd) * 0.4, snapH(H), c, { base: 6.7, cap: rnd() < 0.5 ? 'dome' : 'spire', glow });
        } else if (v < 0.6) {   // twin towers + sky bridge
          const tw = w * 0.38, Ha = snapH(H), Hb = snapH(H * 0.8), by = BLOCK_TOP + snapH(H * 0.45);
          building(x - w * 0.3, z, tw, dd * 0.8, Ha, c, { style: 'glass' }); building(x + w * 0.3, z, tw, dd * 0.8, Hb, c, { style: 'glass', antenna: true });
          B.add(G.box, glass, x, by + 1.6, z, 0, w * 0.6 - tw + 0.4, 3, 3.2); B.add(G.box, M(0xe8e4f4), x, by, z, 0, w * 0.6 - tw + 0.6, 0.3, 3.6);
          edgeGlow(x - w * 0.3, z, tw, dd * 0.8, BLOCK_TOP, Ha, glow);
        } else if (v < 0.78) {  // pyramid crown + mast
          const hh = snapH(H), ph = Math.min(w, dd) * 0.55;
          building(x, z, w * 0.85, dd * 0.85, hh, c, { style: 'glass' });
          B.add(PYR, M(shade(c, 0.75), { metalness: 0.4, roughness: 0.3 }), x, BLOCK_TOP + hh + 0.9 + ph / 2, z, 0, w * 0.85, ph, dd * 0.85);
          B.add(G.cyl6, metal, x, BLOCK_TOP + hh + 0.9 + ph + 2.5, z, 0, 0.14, 5, 0.14);
          edgeGlow(x, z, w * 0.85, dd * 0.85, BLOCK_TOP, hh, glow);
        } else building(x, z, w, dd, H, c, { style: 'glass', antenna: rnd() < 0.5 });
      } else if (d === 'urban') {
        const H = snapH(rr(12, 24)), c = pick([0xff9fc0, 0xff9f8a, 0xffc3a0, 0xe58fb5, 0xffb3d9]), v = rnd();
        building(x, z, w, dd, H, c, { style: 'brick', balconies: true, roof: v < 0.2 ? 'pitched' : undefined });
        if (v >= 0.2 && v < 0.5) roundTower(x + w / 2 - 1.2, z + dd / 2 - 1.2, 2.4, H + 3.5, c, { style: 'brick', cap: 'cone' });          // corner turret
        else if (v >= 0.5 && v < 0.72) tier(x - w * 0.1, z - dd * 0.1, w * 0.62, dd * 0.62, H, 6.7, shade(c, 1.08), { style: 'modern', roof: 'pitched' });   // penthouse
        else if (v >= 0.72) {   // rooftop water tower
          const tx = x + w * 0.2, tz = z - dd * 0.2, ty = BLOCK_TOP + H + 0.9;
          for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.add(G.box, darkWood, tx + sx * 0.9, ty + 1, tz + sz * 0.9, 0, 0.18, 2, 0.18);
          B.add(G.cyl, wood, tx, ty + 3.2, tz, 0, 1.4, 2.4, 1.4); B.add(G.cone, darkWood, tx, ty + 4.9, tz, 0, 1.6, 1, 1.6);
        }
      } else if (d === 'luxury') {
        const c = pick([0xffffff, 0xfaf0dc, 0xf3efe6]);
        if (rnd() < 0.55) {     // cantilevered two-volume villa
          building(x, z, w, dd * 0.8, 3.5, c, { style: 'modern' });
          tier(x + w * 0.2, z - dd * 0.06, w * 0.8, dd * 0.6, 3.5, 3.5, c, { style: 'modern', solar: rnd() < 0.5 });
          B.add(G.box, pick(neon), x + w * 0.2, BLOCK_TOP + 3.55, z - dd * 0.06 + dd * 0.3 + 0.08, 0, w * 0.8, 0.12, 0.1, 0, 0, { shadow: false });
        } else building(x, z, w, dd * 0.8, rr(6, 9), c, { style: 'modern', solar: rnd() < 0.5, balconies: 'all', glassRail: true });
        tree(x + w / 2 + 2.5, z + 7, 'palm', 1); bush(x - w / 2 - 1.5, z + 6, 1.2);
      } else if (d === 'family') {
        const ww = rr(10, 13), d2 = rr(9, 12), c = pick([0xfff0d6, 0xdff3ff, 0xffe1e1, 0xe8ffd9, 0xfff5b8, 0xf1e1ff, 0xffd9ec]), hh = rr(5, 7), rm = pick(roofMats.pitched);
        building(x, z, ww, d2, hh, c, { roof: 'pitched', roofMat: rm });
        if (rnd() < 0.6) building(x + ww * 0.42, z + d2 * 0.3, ww * 0.5, d2 * 0.7, hh * 0.75, c, { roof: 'pitched', roofMat: rm });   // L-shaped wing
        for (const s2 of [-1, 1]) B.add(G.box, white, x - ww * 0.15 + s2 * 2, BLOCK_TOP + 1.4, z + d2 / 2 + 1.8, 0, 0.25, 2.8, 0.25);  // porch
        B.add(G.box, rm, x - ww * 0.15, BLOCK_TOP + 2.9, z + d2 / 2 + 1.0, 0, 5, 0.22, 2.4);
        tree(x + 8, z + 8, 'round', 1); bush(x - ww / 2 - 1.2, z + d2 / 2 + 1.2); flowerBed(x + 2, z + d2 / 2 + 2, 8, 1);
      } else if (d === 'beach') {
        const bw = rr(10, 13), bd = rr(9, 11), bh = rr(5, 7), c = pick([0xbfe9ff, 0xffd6e8, 0xfff1b5, 0xc9ffe5]);
        building(x, z, bw, bd, bh, c, { roof: 'pitched', roofMat: pick([roofMats.pitched[1], roofMats.pitched[3], roofMats.pitched[4]]) });
        if (rnd() < 0.35) roundTower(x - bw / 2 + 0.6, z + bd / 2 - 0.6, 1.8, bh + 3, 0xffffff, { style: 'plaster', cap: 'cone' });
      } else if (d === 'fun') {
        const H = rr(8, 14), c = pick([0xff9ff3, 0x54a0ff, 0xfeca57, 0x9b7bff, 0x48dbfb]), v = rnd(), m = Math.min(w, dd);
        building(x, z, w, dd, H, c, { style: 'modern' });
        if (v < 0.45) B.add(DOME, M(shade(c, 1.15)), x, BLOCK_TOP + H + 0.2, z, 0, m * 0.42, m * 0.34, m * 0.42);
        else if (v < 0.8) { edgeGlow(x, z, w, dd, BLOCK_TOP, H, pick(neon)); roundTower(x + w / 2, z + dd / 2, 2.2, H + 4, c, { style: 'modern', cap: 'dome', capMat: M(0xffd166) }); }
      }
    }
  }));
  // street trees + planters on downtown/urban sidewalks
  BLOCKS.forEach((bz) => BLOCKS.forEach((bx) => {
    if (special.has(`${bx},${bz}`)) return;
    for (const s of [-1, 1]) for (const k of [-20, 0, 20]) {
      for (const [x, z] of [[bx + k, bz + s * (BLOCK_HALF - 1.4)], [bx + s * (BLOCK_HALF - 1.4), bz + k]]) {
        if (PLACES.some((p) => p.size && Math.hypot(doorOf(p).x - x, doorOf(p).z - z) < 7) || BUS_STOPS.some((b) => Math.hypot(b.pos[0] - x, b.pos[1] - z) < 6)) continue;
        if (rnd() < 0.55) tree(x, z, Math.abs(bz) > 120 && bz > 0 ? 'palm' : 'round', 0.75);
      }
    }
  }));

  // ======================= central plaza =======================
  {
    const s = new THREE.Shape(); s.absarc(0, 0, 30, 0, Math.PI * 2, false);
    const h = new THREE.Path(); h.absarc(0, 0, FOUNTAIN.rim, 0, Math.PI * 2, true); s.holes.push(h);
    const g = new THREE.ExtrudeGeometry(s, { depth: PLAZA_TOP - BLOCK_TOP, bevelEnabled: false, curveSegments: 64 }); g.rotateX(-Math.PI / 2);
    // paving stones in rings around the fountain, with worn lit edges, darker bands and a star of coloured stones
    const N = matchMedia('(pointer: coarse)').matches ? 1024 : 2048, c = document.createElement('canvas'); c.width = c.height = N; const x2 = c.getContext('2d'), u = N / 60;
    x2.fillStyle = '#d3b4e2'; x2.fillRect(0, 0, N, N); x2.translate(N / 2, N / 2);
    let sd = 9; const rn = () => ((sd = (sd * 16807) % 2147483647) - 1) / 2147483646;
    for (let k = 0; k < 24; k++) { const r0 = 6 + k, r1 = r0 + 1, n = Math.round((r0 + 0.5) * 2 * Math.PI / 1.5 / 8) * 8, band = k % 6 === 5, off = k % 2 ? 0.5 : 0;
      for (let i = 0; i < n; i++) { const g0 = 0.035 / r0, a0 = ((i + off) / n) * Math.PI * 2 + g0, a1 = ((i + 1 + off) / n) * Math.PI * 2 - g0, star = !band && k > 2 && k < 21 && (i % (n / 8) < 1); const l = (band ? 80 : star ? 82 : 91) + (rn() - 0.5) * 4.5; x2.fillStyle = band ? `hsl(278 46% ${l}%)` : star ? `hsl(330 70% ${l + 4}%)` : `hsl(${292 + rn() * 14} 44% ${l}%)`;
        x2.beginPath(); x2.arc(0, 0, (r0 + 0.035) * u, a0, a1); x2.arc(0, 0, (r1 - 0.035) * u, a1, a0, true); x2.closePath(); x2.fill();
        x2.lineWidth = 0.05 * u; x2.strokeStyle = 'rgba(255,255,255,.55)'; x2.beginPath(); x2.arc(0, 0, (r1 - 0.07) * u, a0, a1); x2.stroke(); x2.strokeStyle = 'rgba(90,50,130,.16)'; x2.beginPath(); x2.arc(0, 0, (r0 + 0.07) * u, a0, a1); x2.stroke(); } }
    for (let i = 0; i < 9000; i++) { const a = rn() * 7, r = Math.sqrt(rn()) * 30 * u; x2.fillStyle = i % 2 ? 'rgba(90,50,130,.10)' : 'rgba(255,255,255,.25)'; x2.fillRect(Math.cos(a) * r, Math.sin(a) * r, 2, 2); }
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const uv = g.attributes.uv, pos = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / 60 + 0.5, -pos.getZ(i) / 60 + 0.5);
    const floor = new THREE.Mesh(g, pbr({ map: tex })); floor.position.y = BLOCK_TOP; floor.receiveShadow = true; root.add(floor);
  }
  // fountain: rim, bowl, water you can wade and swim in, tiered column with jets
  const stone = M(0xe8dcc8), basinTile = pbr({ color: 0xffffff, map: tileTexture(0x7fd0e6, 0x5ab4cf, 6, 'basin') });
  root.add(mesh(new THREE.LatheGeometry([[FOUNTAIN.r, FOUNTAIN.rimTop], [FOUNTAIN.rim, FOUNTAIN.rimTop], [FOUNTAIN.rim + 0.05, PLAZA_TOP - 0.05]].map(([a, b]) => new THREE.Vector2(a, b)), 64), stone));
  root.add(mesh(new THREE.TorusGeometry((FOUNTAIN.r + FOUNTAIN.rim) / 2, 0.32, 8, 64).rotateX(Math.PI / 2), stone, 0, FOUNTAIN.rimTop, 0));
  const bowl = new THREE.LatheGeometry([[FOUNTAIN.column, FOUNTAIN.floorMid], [2.5, FOUNTAIN.floorMid], [6.0, FOUNTAIN.floorEdge], [FOUNTAIN.r, FOUNTAIN.floorEdge], [FOUNTAIN.r, FOUNTAIN.rimTop]].map(([a, b]) => new THREE.Vector2(a, b)), 64);
  scaleUV(bowl, 6, 2);
  const bowlM = new THREE.Mesh(bowl, basinTile); basinTile.side = THREE.DoubleSide; bowlM.receiveShadow = true; root.add(bowlM);
  const fWater = new THREE.Mesh(new THREE.RingGeometry(FOUNTAIN.column, FOUNTAIN.r, 64, 2).rotateX(-Math.PI / 2), createWaterMaterial(0x5fd3f3, 0.7));
  fWater.position.y = FOUNTAIN.level; fWater.renderOrder = 2; root.add(fWater);
  for (const [r, y, hh] of [[1.0, 0.6, 2.6], [0.7, 3.4, 1.4]]) ad(root, mesh(G.cyl, stone, 0, y + hh / 2 - 0.6, 0)).scale.set(r, hh, r);
  root.add(mesh(new THREE.LatheGeometry([[0, 0], [2.4, 0.15], [2.6, 0.55], [2.2, 0.6], [0.5, 0.3]].map(([a, b]) => new THREE.Vector2(a, b)), 32), stone, 0, 2.5, 0));
  root.add(mesh(new THREE.LatheGeometry([[0, 0], [1.3, 0.12], [1.4, 0.4], [1.1, 0.45], [0.3, 0.25]].map(([a, b]) => new THREE.Vector2(a, b)), 32), stone, 0, 4.1, 0));
  colliders.push({ x: 0, z: 0, r: FOUNTAIN.column + 0.2 });
  const JN = 64, jetMat = new THREE.MeshBasicMaterial({ color: 0xd5f6ff, transparent: true, opacity: 0.85 });
  // drops right in front of the camera shrink away instead of covering the screen
  jetMat.onBeforeCompile = (q) => { q.vertexShader = q.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position * smoothstep(1.6, 4.5, length((modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz));'); };
  const jetIM = new THREE.InstancedMesh(new THREE.SphereGeometry(0.13, 8, 6), jetMat, JN);
  root.add(jetIM);
  animated.push((dt, t) => {
    for (let i = 0; i < JN; i++) {
      const a = (i / 32) * Math.PI * 2, ring = i < 32, p = (t * 0.8 + (i % 8) / 8) % 1;
      const r0 = ring ? 2.5 : 1.3, r1 = ring ? 5.2 : 2.6, y0 = ring ? 2.9 : 4.6;
      m4.makeTranslation(Math.cos(a) * (r0 + (r1 - r0) * p), y0 + Math.sin(p * Math.PI) * (ring ? 1.2 : 1.8) - p * (y0 - FOUNTAIN.level), Math.sin(a) * (r0 + (r1 - r0) * p));
      jetIM.setMatrixAt(i, m4);
    }
    jetIM.instanceMatrix.needsUpdate = true;
  });
  const seats = [], sitAt = (g, list) => { g.updateMatrixWorld(true); for (const [x, z, h, r = 0] of list) { const q = new THREE.Vector3(x, 0, z).applyMatrix4(g.matrixWorld), e2 = new THREE.Euler().setFromQuaternion(g.getWorldQuaternion(new THREE.Quaternion()), 'YXZ'); seats.push({ x: q.x, y: q.y, z: q.z, h, rot: e2.y + r }); } };
  const swing = (x, z, rot, o) => { const w = makeSwing(o); w.group.position.set(x, groundAt(x, z), z); w.group.rotation.y = rot; root.add(w.group); const n = seats.length; sitAt(w.group, w.seats.map((s) => [s.x, 0, 0.5, s.ry])); w.seats.forEach((s, i) => Object.assign(seats[n + i], { follow: w.follow(i), lie: s.lie, swing: true })); animated.push((dt) => w.update(dt)); for (const s of [-1, 1]) { const k = o.kind === 'hammock' ? 1.85 : 1.25; colliders.push({ x: x + Math.cos(rot) * s * k, z: z - Math.sin(rot) * s * k, r: 0.2 }); } };
  const bench = (x, z, rot = 0, y = groundAt(x, z)) => {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rot;
    for (let i = 0; i < 4; i++) ad(g, mesh(G.box, wood, 0, 0.52, -0.25 + i * 0.17)).scale.set(2.2, 0.07, 0.13);
    for (let i = 0; i < 3; i++) ad(g, mesh(G.box, wood, 0, 0.8 + i * 0.17, -0.42)).scale.set(2.2, 0.12, 0.06);
    for (const sx of [-1, 1]) { ad(g, mesh(G.box, metal, sx * 0.95, 0.27, 0)).scale.set(0.08, 0.5, 0.6); ad(g, mesh(G.box, metal, sx * 0.95, 0.85, -0.45)).scale.set(0.08, 0.7, 0.06); }
    B.addObject(g); sitAt(g, [[-0.55, 0, 0.55], [0.55, 0, 0.55]]);
  };
  const bin = (x, z) => { const y = groundAt(x, z); B.add(G.cyl, M(0x3d6b4f), x, y + 0.5, z, 0, 0.32, 1, 0.32); B.add(G.cyl, metal, x, y + 1.03, z, 0, 0.35, 0.06, 0.35); };
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.2; bench(Math.cos(a) * 14, Math.sin(a) * 14, -a - Math.PI / 2); }
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; tree(Math.cos(a) * 25, Math.sin(a) * 25, 'round', 1.2); flowerBed(Math.cos(a + 0.26) * 25, Math.sin(a + 0.26) * 25, 9, 1.1); }
  for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + 0.6; bin(Math.cos(a) * 12.5, Math.sin(a) * 12.5); }
  // concert stage
  const stage = new THREE.Group(); stage.position.set(18, PLAZA_TOP, 16); stage.rotation.y = -Math.PI * 0.75; root.add(stage);
  ad(stage, mesh(G.rbox, M(0x3d2f63), 0, 0.6, 0)).scale.set(12, 1.2, 7);
  for (let i = 0; i < 3; i++) ad(stage, mesh(G.box, M(0x5a3e8c), 0, 0.15 + i * 0.35, 3.8 + i * 0.4 - 0.8)).scale.set(4, 0.3, 0.5);
  for (const sx of [-6, 6]) for (const sz of [-3.2, 3.2]) ad(stage, mesh(G.box, metal, sx, 4, sz)).scale.set(0.3, 8, 0.3);
  for (const sz of [-3.2, 3.2]) ad(stage, mesh(G.box, metal, 0, 8, sz)).scale.set(12.3, 0.3, 0.3);
  for (const sx of [-6, 6]) ad(stage, mesh(G.box, metal, sx, 8, 0)).scale.set(0.3, 0.3, 6.7);
  for (const sx of [-5, 5]) ad(stage, mesh(G.rbox, M(0x22222a), sx, 2.4, -2.2)).scale.set(1.4, 2.4, 1.2);
  const screenC = document.createElement('canvas'); screenC.width = 512; screenC.height = 192; const sg = screenC.getContext('2d');
  const screenTex = new THREE.CanvasTexture(screenC); screenTex.colorSpace = THREE.SRGBColorSpace;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(8, 3), new THREE.MeshBasicMaterial({ map: screenTex })); screen.position.set(0, 5.4, -3.1); stage.add(screen);
  const drawScreen = (on, t = 0) => {
    const gr = sg.createLinearGradient(0, 0, 512, 192); gr.addColorStop(0, on ? `hsl(${(t * 40) % 360},80%,55%)` : '#2b2350'); gr.addColorStop(1, on ? `hsl(${(t * 40 + 120) % 360},80%,45%)` : '#3d2f63');
    sg.fillStyle = gr; sg.fillRect(0, 0, 512, 192); sg.fillStyle = '#fff'; sg.font = 'bold 64px Rubik, Arial'; sg.textAlign = 'center'; sg.textBaseline = 'middle';
    sg.fillText(on ? 'LUMORA LIVE' : 'LUMORA', 256, 96); screenTex.needsUpdate = true;
  };
  drawScreen(false);
  const stageLights = [];
  for (let i = 0; i < 6; i++) { const l = mesh(new THREE.CylinderGeometry(0.25, 0.4, 0.6, 10), basic(0x555555), -5 + i * 2, 7.6, -3.2, false); stage.add(l); stageLights.push(l); }
  const beams = []; for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.ConeGeometry(2, 9, 16, 1, true), new THREE.MeshBasicMaterial({ color: [0xff4d6d, 0xffd166, 0x06d6a0, 0x7c5cff][i], transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); b.position.set(-4.5 + i * 3, 3.2, -1); b.visible = false; stage.add(b); beams.push(b); }
  box(12, 24, 10, 22, 2);
  // city board
  const board = new THREE.Group(); board.position.set(-10, PLAZA_TOP, -22); root.add(board);
  ad(board, mesh(G.rbox, darkWood, 0, 3.2, 0)).scale.set(8, 4.6, 0.4);
  ad(board, mesh(G.box, M(0xfff8e7), 0, 3.2, 0.21)).scale.set(7.2, 3.8, 0.05);
  for (let i = 0; i < 6; i++) { const n = mesh(G.box, M([0xffadad, 0xffd6a5, 0xfdffb6, 0xcaffbf, 0x9bf6ff, 0xbdb2ff][i]), -2.3 + (i % 3) * 2.3, 3.9 - Math.floor(i / 3) * 1.5, 0.26); n.scale.set(1.8, 1.2, 0.04); n.rotation.z = (i % 2 ? 1 : -1) * 0.05; board.add(n); ad(board, mesh(G.sph, basic(0xe8384f), -2.3 + (i % 3) * 2.3, 4.4 - Math.floor(i / 3) * 1.5, 0.3, false)).scale.setScalar(0.08); }
  for (const sx of [-3.6, 3.6]) ad(board, mesh(G.box, darkWood, sx, 0.6, 0)).scale.set(0.3, 1.2, 0.3);
  ad(board, mesh(G.box, darkWood, 0, 5.75, 0.1)).scale.set(8.6, 0.25, 0.9);
  addSign(() => L({ en: 'City Board', he: 'לוח הודעות עירוני' }), { icon: 'clipboard', bg: '#7c5cff', fg: '#fff' }, 6, 1.5, board, 0, 6.6, 0.25);
  box(-14, -6, -22.4, -21.6, 6);
  zones.push({ kind: 'board', id: 'board', x: -10, z: -19.5, r: 3 });
  // flower gardens project
  const gardens = new THREE.Group(); root.add(gardens);
  const gardenFlowers = [];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + 0.1, gx = Math.cos(a) * 19, gz = Math.sin(a) * 19;
    gardens.add(mesh(new THREE.CylinderGeometry(1.6, 1.7, 0.45, 16), stone, gx, PLAZA_TOP + 0.2, gz));
    gardens.add(mesh(new THREE.CylinderGeometry(1.45, 1.45, 0.06, 16), M(0x6b4a2f), gx, PLAZA_TOP + 0.44, gz, false));
    for (let k = 0; k < 9; k++) gardenFlowers.push([gx + Math.cos(k * 0.7) * (k % 3) * 0.5, gz + Math.sin(k * 0.7) * (k % 3) * 0.5]);
  }
  const gfIM = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.28, 0), M(0xffffff, { flatShading: true }), gardenFlowers.length);
  gardenFlowers.forEach(([x, z], i) => { m4.makeTranslation(x, PLAZA_TOP + 0.72, z); gfIM.setMatrixAt(i, m4); gfIM.setColorAt(i, new THREE.Color(pick([0xff5d8f, 0xffd60a, 0xc77dff, 0xff9f1c, 0xffffff]))); });
  gardens.add(gfIM);

  // ======================= Rainbow Park =======================
  const park = { x: -80, z: 80 };
  const pathMat = pbr({ color: 0xe8d6ae, map: noiseTexture(0xffffff, 0.08, 64, 800, 'path') });
  { const ring = new THREE.RingGeometry(16, 19, 64).rotateX(-Math.PI / 2); B.add(ring, pathMat, park.x, BLOCK_TOP + 0.03, park.z, 0, 1, 1, 1, 0, 0, { shadow: false }); for (const a of [0, Math.PI / 2]) B.add(new THREE.PlaneGeometry(3, 62).rotateX(-Math.PI / 2), pathMat, park.x, BLOCK_TOP + 0.025, park.z, a, 1, 1, 1, 0, 0, { shadow: false }); }
  for (let i = 0; i < 16; i++) { const a = rnd() * Math.PI * 2, r = rr(21, 30); tree(park.x + Math.cos(a) * r, park.z + Math.sin(a) * r, 'round', rr(1, 1.5)); }
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.4; flowerBed(park.x + Math.cos(a) * 20.8, park.z + Math.sin(a) * 20.8, 14, 1.4); bush(park.x + Math.cos(a + 0.3) * 23, park.z + Math.sin(a + 0.3) * 23, 1.3); }
  const playground = createPlayground({ root, colliders, zones });
  for (let i = 0; i < 4; i++) bench(park.x - 20 + i * 13, park.z + 21, Math.PI);
  for (let i = 0; i < 2; i++) { const pt = new THREE.Group(); pt.position.set(park.x + 18, BLOCK_TOP, park.z - 8 + i * 6); ad(pt, mesh(G.box, wood, 0, 0.75, 0)).scale.set(2.4, 0.1, 1.2); for (const s of [-1, 1]) ad(pt, mesh(G.box, wood, 0, 0.42, s * 0.95)).scale.set(2.4, 0.08, 0.35); for (const s of [-1, 1]) ad(pt, mesh(G.box, wood, s * 1, 0.38, 0)).scale.set(0.1, 0.75, 1.9); B.addObject(pt); sitAt(pt, [-1, 1].flatMap((s) => [-0.6, 0.6].map((x) => [x, s * 0.95, 0.46, s > 0 ? Math.PI : 0]))); }

  swing(park.x - 27, park.z + 14, Math.PI / 2, { color: 0xff7aa2 }); swing(park.x - 27, park.z + 8, Math.PI / 2, { color: 0x6ec6ff });

  // ======================= street lamps (instanced) + night glow =======================
  const poleGeo = merge([tr(G.cyl, 0, 2.6, 0, 0, 0, 0, 0.11, 5.2, 0.11), tr(G.cyl, 0, 0.3, 0, 0, 0, 0, 0.22, 0.6, 0.22), tr(G.box, 0, 5.15, 0.55, 0, 0, 0, 0.08, 0.08, 1.2), tr(G.box, 0, 5.05, 1.2, 0, 0, 0, 0.55, 0.18, 0.75)]);
  const headGeo = new THREE.BoxGeometry(0.45, 0.05, 0.6).translate(0, 4.94, 1.2);
  const lampMat = new THREE.MeshBasicMaterial({ color: 0x777777 });
  const lampPos = [];
  for (const v of ROAD_LINES) for (let p = -180; p <= 180; p += 40) {
    lampPos.push([v + 7.4, p + 20, -Math.PI / 2], [p + 20, v + 7.4, Math.PI], [v - 7.4, p, Math.PI / 2], [p, v - 7.4, 0]);
  }
  for (const z of [0, 60]) for (const [x, s] of [[219, 1], [231, -1], [243, 1], [255, -1]]) lampPos.push([x, z + s * 7.4, s > 0 ? Math.PI : 0]);
  const doors = PLACES.filter((p) => p.size).map(doorOf);
  for (let i = lampPos.length - 1; i >= 0; i--) {
    const [x, z] = lampPos[i];
    if (doors.some((d) => Math.hypot(d.x - x, d.z - z) < 9) || BUS_STOPS.some((b) => Math.hypot(b.pos[0] - x, b.pos[1] - z) < 7) || z < -206 || Math.hypot(x, z) < 32) lampPos.splice(i, 1);
  }
  const poleIM = new THREE.InstancedMesh(poleGeo, M(0x3d3d4a, { metalness: 0.5, roughness: 0.4 }), lampPos.length);
  const headIM = new THREE.InstancedMesh(headGeo, lampMat, lampPos.length);
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xffc46b, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  const glowIM = new THREE.InstancedMesh(new THREE.CircleGeometry(3.4, 24).rotateX(-Math.PI / 2), glowMat, lampPos.length);
  lampPos.forEach(([x, z, ry], i) => {
    const y = groundAt(x, z);
    m4.compose(v3.set(x, y, z), q.setFromEuler(e.set(0, ry, 0)), sc.set(1, 1, 1)); poleIM.setMatrixAt(i, m4); headIM.setMatrixAt(i, m4);
    m4.makeTranslation(x + Math.sin(ry) * 1.2, 0.3, z + Math.cos(ry) * 1.2); glowIM.setMatrixAt(i, m4);
    colliders.push({ x, z, r: 0.3 });
  });
  poleIM.castShadow = true; glowIM.renderOrder = 4; root.add(poleIM, headIM, glowIM);

  // ======================= bus stops (shelter + live ETA board) =======================
  const stopBoards = [];
  for (const s of BUS_STOPS) {
    const [x, z] = s.pos;
    const g = new THREE.Group(); g.position.set(x, groundAt(x, z), z); root.add(g);
    const nX = ROAD_LINES.reduce((a, b) => (Math.abs(b - x) < Math.abs(a - x) ? b : a));
    const nZ = ROAD_LINES.reduce((a, b) => (Math.abs(b - z) < Math.abs(a - z) ? b : a));
    g.rotation.y = Math.abs(nX - x) < Math.abs(nZ - z) ? (nX > x ? Math.PI / 2 : -Math.PI / 2) : (nZ > z ? 0 : Math.PI);
    ad(g, mesh(G.rbox, M(0x2b7fff), 0, 3.0, -0.5)).scale.set(5, 0.22, 2.4);
    ad(g, mesh(G.box, glass, 0, 1.6, -1.55)).scale.set(4.6, 2.6, 0.06);
    for (const sx of [-2.3, 2.3]) { ad(g, mesh(G.box, glass, sx, 1.6, -0.9)).scale.set(0.06, 2.6, 1.3); ad(g, mesh(G.box, metal, sx, 1.5, -1.55)).scale.set(0.1, 3, 0.1); }
    ad(g, mesh(G.box, wood, 0, 0.62, -1.15)).scale.set(3.2, 0.1, 0.55);
    sitAt(g, [[-1, -1.1, 0.66], [0, -1.1, 0.66], [1, -1.1, 0.66]]);
    for (const sx of [-1.3, 1.3]) ad(g, mesh(G.box, metal, sx, 0.31, -1.15)).scale.set(0.08, 0.6, 0.4);
    ad(g, mesh(G.cyl6, metal, 2.9, 1.9, 0.4)).scale.set(0.08, 3.8, 0.08);
    { const dsc = ad(g, mesh(G.cyl, M(0x2b7fff), 2.9, 3.75, 0.4)); dsc.scale.set(0.45, 0.06, 0.45); dsc.rotation.x = Math.PI / 2; }
    // ETA board (canvas updated by transit)
    const c = document.createElement('canvas'); c.width = 256; c.height = 160;
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter;
    const bm = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.0), new THREE.MeshBasicMaterial({ map: tex }));
    bm.position.set(-1.4, 2.1, -1.5); g.add(bm);
    ad(g, mesh(G.box, M(0x22222a), -1.4, 2.1, -1.53)).scale.set(1.7, 1.1, 0.04);
    stopBoards.push({ stop: s, canvas: c, tex, mesh: bm, group: g });
    addSign(() => L(s.name), { icon: 'bus', bg: '#2b7fff', fg: '#fff', font: 'bold 52px Rubik, Arial' }, 4.4, 1.1, g, 0, 3.75, -0.5);
    zones.push({ kind: 'bus', id: s.id, x, z, r: 3.4, stop: s });
    // shelter back wall collider (world space)
    const bw = new THREE.Vector3(0, 0, -1.55).applyAxisAngle(new THREE.Vector3(0, 1, 0), g.rotation.y);
    const along = Math.abs(Math.sin(g.rotation.y)) > 0.5;
    colliders.push(along ? { minX: x + bw.x - 0.15, maxX: x + bw.x + 0.15, minZ: z - 2.3, maxZ: z + 2.3, h: 3 } : { minX: x - 2.3, maxX: x + 2.3, minZ: z + bw.z - 0.15, maxZ: z + bw.z + 0.15, h: 3 });
  }

  // ======================= beach =======================
  const boardwalkMat = pbr({ map: stripedTexture(0xc9a27a, 0xb58d63, 16) });
  { const g = scaleUV(new THREE.PlaneGeometry(440, 5), 40, 1); g.rotateX(-Math.PI / 2); B.add(g, boardwalkMat, 0, 0.05, WORLD.beachZ + 13, 0, 1, 1, 1, 0, 0, { shadow: false }); }
  const towelZones = [];
  for (let x = -230; x <= 230; x += 22) {
    tree(x + rr(-4, 4), WORLD.beachZ + rr(4, 9), 'palm', rr(1, 1.4));
    if (Math.abs(x - 120) < 10) continue;
    if (rnd() < 0.75) {
      let ux = x + rr(-8, 8); const uz = WORLD.beachZ + rr(17, 27), gt = PLACES.find((p) => p.gate && p.pos[1] > 205 && p.pos[1] < 235 && Math.abs(p.pos[0] - ux) < 14); if (gt) ux = gt.pos[0] + (ux < gt.pos[0] ? -15 : 15);   // keep entrances on the beach clear
      const col = pick([0xff6b6b, 0x4ecdc4, 0xffe66d, 0xb69cff]);
      B.add(G.cyl6, white, ux, 1.4, uz, 0, 0.06, 2.8, 0.06);
      const um = new THREE.ConeGeometry(2.3, 0.8, 12, 1, true);
      B.add(um, pbr({ map: stripedTexture(col, 0xffffff, 12), side: THREE.DoubleSide }), ux, 2.9, uz);
      const tc = pick([0xff9f1c, 0x2ec4b6, 0xe71d36, 0x7c5cff]);
      const towel = new THREE.PlaneGeometry(1.1, 2.1).rotateX(-Math.PI / 2);
      const tw = ux + 1.6, tz = uz + 0.4;
      B.add(towel, pbr({ map: stripedTexture(tc, 0xffffff, 6) }), tw, 0.05, tz, 0.3, 1, 1, 1, 0, 0, { shadow: false });
      towelZones.push({ kind: 'towel', id: 'towel' + towelZones.length, x: tw, z: tz, r: 1.5, rot: 0.3, y: 0.05 });
      if (rnd() < 0.5) { const lx = ux - 1.8; const lg = new THREE.Group(); lg.position.set(lx, 0.02, uz); lg.rotation.y = 0.2; ad(lg, mesh(G.box, white, 0, 0.4, 0.3)).scale.set(0.75, 0.08, 1.4); const back = mesh(G.box, white, 0, 0.7, -0.6); back.scale.set(0.75, 0.08, 0.8); back.rotation.x = 0.8; lg.add(back); for (const s of [-1, 1]) for (const t of [-1, 1]) ad(lg, mesh(G.cyl6, metal, s * 0.3, 0.2, t * 0.55 + 0.2)).scale.set(0.04, 0.4, 0.04); B.addObject(lg); towelZones.push({ kind: 'lounger', id: 'lounger' + towelZones.length, x: lx, z: uz, r: 1.4, rot: 0.2 + Math.PI, y: 0.02 }); }
    }
  }
  zones.push(...towelZones);
  for (const [x, c] of [[-175, 0xff7aa2], [-70, 0x5ad1c6], [12, 0xffb84a], [131, 0x9b8cff]]) swing(x, WORLD.beachZ + 18.5, 0, { kind: 'hammock', color: c });
  // lifeguard tower
  const lg = new THREE.Group(); lg.position.set(-60, 0.02, WORLD.beachZ + 25); root.add(lg);
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const l = mesh(G.box, white, sx * 1.1, 1.6, sz * 1.1); l.scale.set(0.2, 3.4, 0.2); l.rotation.z = -sx * 0.08; l.rotation.x = sz * 0.08; lg.add(l); }
  ad(lg, mesh(G.box, M(0xff4d4d), 0, 3.6, 0)).scale.set(2.8, 0.2, 2.8);
  ad(lg, mesh(G.rbox, M(0xff4d4d), 0, 4.4, 0)).scale.set(2.4, 1.6, 2.4);
  ad(lg, mesh(G.cone, white, 0, 5.7, 0)).scale.set(2.2, 1.1, 2.2);
  for (let i = 0; i < 6; i++) ad(lg, mesh(G.box, wood, 0, 0.3 + i * 0.55, 2.0 - i * 0.12)).scale.set(0.9, 0.08, 0.25);
  const flagLG = mesh(G.plane, M(0xffd34e, { side: THREE.DoubleSide }), 0.6, 7.0, 0, false); flagLG.scale.set(1.2, 0.7, 1); lg.add(flagLG); ad(lg, mesh(G.cyl6, metal, 0, 6.6, 0)).scale.set(0.04, 1.8, 0.04);
  animated.push((dt, t) => { flagLG.rotation.y = Math.sin(t * 3) * 0.4; });
  box(-61.5, -58.5, WORLD.beachZ + 23.5, WORLD.beachZ + 26.5, 6);
  // volleyball net + beach balls
  const vb = new THREE.Group(); vb.position.set(30, 0.02, WORLD.beachZ + 22); root.add(vb);
  for (const s of [-4, 4]) ad(vb, mesh(G.cyl6, white, s, 1.3, 0)).scale.set(0.08, 2.6, 0.08);
  ad(vb, mesh(G.box, M(0x222222, { transparent: true, opacity: 0.55 }), 0, 2.1, 0)).scale.set(8, 0.9, 0.02);
  ad(vb, mesh(G.box, white, 0, 2.55, 0)).scale.set(8, 0.08, 0.05);
  B.addObject(vb); root.remove(vb);
  for (const bx of [24, 37, -120]) B.add(new THREE.SphereGeometry(0.4, 12, 10), pbr({ map: stripedTexture(0xff5c8a, 0xffffff, 6) }), bx, 0.42, WORLD.beachZ + 25 + (bx % 3));
  // sandcastle
  { const sx = -100, sz = WORLD.beachZ + 29; B.add(G.box, M(0xe8cf92), sx, 0.3, sz, 0, 2, 0.6, 2); for (const [ox, oz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { B.add(G.cyl, M(0xe8cf92), sx + ox, 0.6, sz + oz, 0, 0.35, 1.2, 0.35); B.add(G.cone, M(0xe8cf92), sx + ox, 1.4, sz + oz, 0, 0.4, 0.5, 0.4); } }
  // buoys marking the swim zone
  const buoyIM = new THREE.InstancedMesh(new THREE.SphereGeometry(0.45, 10, 8), M(0xff5c3a), 24);
  root.add(buoyIM);
  animated.push((dt, t) => { for (let i = 0; i < 24; i++) { const x = -230 + i * 20; m4.makeTranslation(x, SEA_LEVEL + seaWave(x, 282, t) + 0.1, 282); buoyIM.setMatrixAt(i, m4); } buoyIM.instanceMatrix.needsUpdate = true; });
  // pier project (walkable deck; swimmers pass below)
  const pier = new THREE.Group(); root.add(pier);
  ad(pier, mesh(G.box, M(0xb08358), (PIER.minX + PIER.maxX) / 2, PIER.top - 0.2, (PIER.minZ + PIER.maxZ) / 2)).scale.set(PIER.maxX - PIER.minX, 0.4, PIER.maxZ - PIER.minZ);
  for (let i = 0; i < 12; i++) for (const sx of [PIER.minX + 0.3, PIER.maxX - 0.3]) ad(pier, mesh(G.cyl6, M(0x7a5a3a), sx, -2.5, PIER.minZ + 4 + i * 5.5)).scale.set(0.25, 7, 0.25);
  for (const sx of [PIER.minX + 0.1, PIER.maxX - 0.1]) ad(pier, mesh(G.box, M(0x8a6a4a), sx, PIER.top + 0.5, (PIER.minZ + PIER.maxZ) / 2)).scale.set(0.12, 0.1, PIER.maxZ - PIER.minZ);
  const pierLamp = mesh(G.sph, basic(0xffe08a), 120, PIER.top + 3, PIER.maxZ - 2, false); pierLamp.scale.setScalar(0.4); pier.add(pierLamp);
  ad(pier, mesh(G.cyl6, metal, 120, PIER.top + 1.4, PIER.maxZ - 2)).scale.set(0.1, 2.8, 0.1);
  const pierRails = [{ minX: PIER.minX - 0.2, maxX: PIER.minX + 0.1, minZ: SHORE_Z + 1, maxZ: PIER.maxZ, h: 2 }, { minX: PIER.maxX - 0.1, maxX: PIER.maxX + 0.2, minZ: SHORE_Z + 1, maxZ: PIER.maxZ, h: 2 }];

  // ======================= Splash Lagoon + villa pool =======================
  const poolTile = pbr({ color: 0xffffff, map: tileTexture(0x8fe0f5, 0x62c3e0, 8, 'pool'), side: THREE.DoubleSide });
  const deckTile = pbr({ color: 0xffffff, map: tileTexture(0xf3efe6, 0xd9d2c3, 4, 'deck') });
  const poolWaters = [];
  for (const p of POOLS) {
    const x0 = p.x - p.w / 2, x1 = p.x + p.w / 2, z0 = p.z - p.d / 2, z1 = p.z + p.d / 2;
    const fl = (x, z) => groundAt(Math.max(x0 + 0.01, Math.min(x1 - 0.01, x)), Math.max(z0 + 0.01, Math.min(z1 - 0.01, z)));
    const floor = new THREE.PlaneGeometry(p.w, p.d, 24, 12).rotateX(-Math.PI / 2); const fp = floor.attributes.position;
    for (let i = 0; i < fp.count; i++) fp.setY(i, fl(p.x + fp.getX(i), p.z + fp.getZ(i)));
    floor.computeVertexNormals(); scaleUV(floor, p.w / 4, p.d / 4);
    B.add(floor, poolTile, p.x, 0, p.z, 0, 1, 1, 1, 0, 0, { shadow: false });
    // walls: strips from the floor up to the deck
    const wall = (ax, az, bx, bz) => {
      const len = Math.hypot(bx - ax, bz - az), segs = 24;
      const g = new THREE.PlaneGeometry(len, 1, segs, 1); const gp = g.attributes.position;
      for (let i = 0; i < gp.count; i++) { const u = (gp.getX(i) + len / 2) / len, top = gp.getY(i) > 0; const wx = ax + (bx - ax) * u, wz = az + (bz - az) * u; gp.setXYZ(i, wx, top ? BLOCK_TOP : fl(wx, wz) - 0.02, wz); }
      g.computeVertexNormals(); scaleUV(g, len / 4, 0.6);
      B.add(g, poolTile, 0, 0, 0, 0, 1, 1, 1, 0, 0, { shadow: false });
    };
    wall(x0, z0, x1, z0); wall(x1, z0, x1, z1); wall(x1, z1, x0, z1); wall(x0, z1, x0, z0);
    // coping + deck
    for (const s of [-1, 1]) { B.add(G.box, white, p.x, BLOCK_TOP + 0.04, p.z + s * (p.d / 2 + 0.3), 0, p.w + 1.2, 0.1, 0.6); B.add(G.box, white, p.x + s * (p.w / 2 + 0.3), BLOCK_TOP + 0.04, p.z, 0, 0.6, 0.1, p.d); }
    for (const s of [-1, 1]) { B.add(G.box, deckTile, p.x, BLOCK_TOP + 0.012, p.z + s * (p.d / 2 + 3), 0, p.w + 12, 0.02, 4.8, 0, 0, { shadow: false }); B.add(G.box, deckTile, p.x + s * (p.w / 2 + 3.6), BLOCK_TOP + 0.012, p.z, 0, 4.8, 0.02, p.d + 1.2, 0, 0, { shadow: false }); }
    const water = new THREE.Mesh(new THREE.PlaneGeometry(p.w, p.d, Math.ceil(p.w / 2), Math.ceil(p.d / 2)).rotateX(-Math.PI / 2), createWaterMaterial(0x35c8f0, 0.62));
    water.position.set(p.x, p.level, p.z); water.renderOrder = 2; root.add(water); poolWaters.push(water);
    // ladder at the shallow end
    const lx = p.axis === 'x' ? x0 + 0.25 : p.x - p.w / 2 + 1.5, lz = p.axis === 'x' ? p.z - p.d / 2 + 1.5 : z0 + 0.25;
    for (const s of [-0.35, 0.35]) { const rail = mesh(new THREE.TorusGeometry(0.45, 0.04, 6, 12, Math.PI), M(0xd9d9e3, { metalness: 0.8, roughness: 0.25 }), lx + (p.axis === 'x' ? 0 : s), BLOCK_TOP + 0.3, lz + (p.axis === 'x' ? s : 0)); rail.rotation.y = p.axis === 'x' ? Math.PI / 2 : 0; root.add(rail); }
    if (p.id === 'pool') {
      // lane ropes
      for (let k = 1; k < 4; k++) { const z = z0 + (k * p.d) / 4; const rope = mesh(new THREE.CylinderGeometry(0.07, 0.07, p.w, 6), pbr({ map: stripedTexture(0xff5c3a, 0xffffff, 24) }), p.x, p.level + 0.04, z, false); rope.rotation.z = Math.PI / 2; root.add(rope); }
      // diving board (walkable, see terrain BOARDS)
      const bd = BOARDS[0];
      ad(root, mesh(G.rbox, M(0x3fb6ff), (bd.minX + bd.maxX) / 2, bd.top - 0.08, (bd.minZ + bd.maxZ) / 2)).scale.set(bd.maxX - bd.minX, 0.14, bd.maxZ - bd.minZ);
      ad(root, mesh(G.box, white, bd.maxX - 0.8, (BLOCK_TOP + bd.top) / 2, (bd.minZ + bd.maxZ) / 2)).scale.set(1.2, bd.top - BLOCK_TOP, 1.0);
      for (let i = 0; i < 3; i++) ad(root, mesh(G.box, white, bd.maxX + 0.5 + i * 0.01, BLOCK_TOP + 0.15 + i * 0.28, (bd.minZ + bd.maxZ) / 2)).scale.set(0.5, 0.08, 1);
      zones.push({ kind: 'dive', id: 'diveboard', x: bd.maxX + 1.2, z: (bd.minZ + bd.maxZ) / 2, r: 1.6 });
      // loungers + umbrellas on the deck
      for (let i = 0; i < 6; i++) {
        const lx2 = x0 + 1.5 + i * 3.4, lz2 = z1 + 3.2;
        const g = new THREE.Group(); g.position.set(lx2, BLOCK_TOP, lz2); g.rotation.y = Math.PI;
        ad(g, mesh(G.rbox, white, 0, 0.4, 0.3)).scale.set(0.8, 0.12, 1.5); const back = mesh(G.rbox, white, 0, 0.72, -0.62); back.scale.set(0.8, 0.1, 0.8); back.rotation.x = 0.8; g.add(back);
        ad(g, mesh(G.box, M(pick([0x3fb6ff, 0xff8fb4, 0xffd34e])), 0, 0.48, 0.3)).scale.set(0.7, 0.05, 1.3);
        B.addObject(g);
        zones.push({ kind: 'lounger', id: 'plounger' + i, x: lx2, z: lz2, r: 1.3, rot: 0, y: BLOCK_TOP });
        if (i % 2 === 0) { B.add(G.cyl6, white, lx2 + 1.7, BLOCK_TOP + 1.4, lz2, 0, 0.05, 2.8, 0.05); B.add(new THREE.ConeGeometry(1.8, 0.6, 10, 1, true), pbr({ map: stripedTexture(0x3fb6ff, 0xffffff, 10), side: THREE.DoubleSide }), lx2 + 1.7, BLOCK_TOP + 2.9, lz2); }
      }
      // lifeguard chair + fence + sign
      const lc = new THREE.Group(); lc.position.set(x0 - 2.5, BLOCK_TOP, p.z); ad(lc, mesh(G.box, white, 0, 1.2, 0)).scale.set(0.9, 0.1, 0.9); for (const s of [-1, 1]) ad(lc, mesh(G.box, white, s * 0.4, 0.6, 0)).scale.set(0.08, 1.2, 0.9); ad(lc, mesh(G.box, M(0xff4d4d), 0, 1.7, -0.4)).scale.set(0.9, 0.9, 0.08); B.addObject(lc);
      const fz0 = z0 - 6, fz1 = z1 + 6, fx0 = x0 - 7, fx1 = x1 + 7;
      for (const [ax, az, bx, bz] of [[fx0, fz0, fx1, fz0], [fx0, fz1, fx1, fz1], [fx0, 93, fx0, fz1]]) {   // the garage stands at the north-west corner
        const len = Math.hypot(bx - ax, bz - az), cx = (ax + bx) / 2, cz = (az + bz) / 2, rot = az === bz ? 0 : Math.PI / 2;
        if (az === fz0) { for (const [a, b] of [[Math.max(ax, 75.5), cx - 3], [cx + 3, bx]]) if (b > a) B.add(G.box, glass, (a + b) / 2, BLOCK_TOP + 0.6, az, 0, b - a, 1.2, 0.05); }
        else B.add(G.box, glass, cx, BLOCK_TOP + 0.6, cz, rot, len, 1.2, 0.05);
      }
      addSign(() => L(placeById.pool.name), { icon: 'swim', bg: '#3fb6ff', fg: '#fff', font: 'bold 56px Rubik, Arial' }, 6, 1.5, root, p.x, BLOCK_TOP + 2.6, fz0 - 0.1, Math.PI);
      ad(root, mesh(G.box, metal, p.x - 3.2, BLOCK_TOP + 1.3, fz0)).scale.set(0.12, 2.6, 0.12); ad(root, mesh(G.box, metal, p.x + 3.2, BLOCK_TOP + 1.3, fz0)).scale.set(0.12, 2.6, 0.12);
    } else {
      for (let i = 0; i < 2; i++) { const g = new THREE.Group(); g.position.set(x1 + 2.6, BLOCK_TOP, p.z - 2 + i * 3.2); g.rotation.y = -Math.PI / 2; ad(g, mesh(G.rbox, white, 0, 0.4, 0.3)).scale.set(0.8, 0.12, 1.5); const back = mesh(G.rbox, white, 0, 0.72, -0.62); back.scale.set(0.8, 0.1, 0.8); back.rotation.x = 0.8; g.add(back); B.addObject(g); zones.push({ kind: 'lounger', id: 'vlounger' + i, x: x1 + 2.6, z: p.z - 2 + i * 3.2, r: 1.3, rot: Math.PI / 2, y: BLOCK_TOP }); }
      tree(x0 - 3, z0 - 2, 'palm', 1.2); tree(x1 + 4, z1 + 3, 'palm', 1.1);
    }
  }
  animated.push((dt, t) => { for (const w of poolWaters) { const pp = w.geometry.attributes.position; for (let i = 0; i < pp.count; i++) pp.setY(i, Math.sin(pp.getX(i) * 0.9 + t * 2) * 0.025 + Math.cos(pp.getZ(i) * 1.1 + t * 1.6) * 0.02); pp.needsUpdate = true; } fWater.position.y = FOUNTAIN.level + Math.sin(t * 2) * 0.015; });

  // ======================= Ferris wheel (project) =======================
  const ferris = new THREE.Group(); ferris.position.set(176, BLOCK_TOP, 104); root.add(ferris);
  const wheel = new THREE.Group(); wheel.position.y = 14; ferris.add(wheel);
  const fwMat = M(0xff5ca8, { metalness: 0.3, roughness: 0.45 });
  for (const zz of [-0.6, 0.6]) { const rim = mesh(new THREE.TorusGeometry(11, 0.28, 8, 48), fwMat, 0, 0, zz); wheel.add(rim); }
  ad(wheel, mesh(new THREE.CylinderGeometry(0.8, 0.8, 1.8, 16), metal, 0, 0, 0)).rotation.x = Math.PI / 2;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    for (const zz of [-0.6, 0.6]) { const sp = mesh(G.box, M(0xffffff), Math.cos(a) * 5.5, Math.sin(a) * 5.5, zz); sp.scale.set(0.15, 11, 0.15); sp.rotation.z = a + Math.PI / 2; wheel.add(sp); }
    const cab = new THREE.Group(); cab.position.set(Math.cos(a) * 11, Math.sin(a) * 11, 0); cab.userData.a = a; wheel.add(cab);
    ad(cab, mesh(G.rbox, M([0xffd166, 0x06d6a0, 0x118ab2, 0xef476f][i % 4]), 0, -1.1, 0)).scale.set(1.8, 1.5, 1.6);
    ad(cab, mesh(G.cone, white, 0, -0.15, 0)).scale.set(1.2, 0.5, 1.2);
  }
  for (const sx of [-1, 1]) for (const sz of [-1.4, 1.4]) { const leg = mesh(G.box, white, sx * 4, 7, sz); leg.scale.set(0.5, 15, 0.5); leg.rotation.z = sx * 0.28; ferris.add(leg); }
  animated.push((dt) => { if (!ferris.visible) return; wheel.rotation.z += dt * 0.15; wheel.children.forEach((c) => { if (c.userData.a !== undefined) c.rotation.z = -wheel.rotation.z; }); });
  const ferrisCol = { minX: 170, maxX: 182, minZ: 101, maxZ: 107, h: 26 };
  const scaffold = new THREE.Group(); scaffold.position.set(176, BLOCK_TOP, 104); root.add(scaffold);
  for (let i = 0; i < 6; i++) ad(scaffold, mesh(G.box, M(0xffb703), -5 + i * 2, 4, 0)).scale.set(0.3, 8, 0.3);
  ad(scaffold, mesh(G.box, M(0xffb703), 0, 8, 0)).scale.set(12, 0.3, 0.3);
  ad(scaffold, mesh(G.box, white, 0, 1, 1)).scale.set(12, 1, 0.1);
  for (let i = 0; i < 5; i++) ad(scaffold, mesh(G.cone, M(0xff7b00), -4 + i * 2, 0.4, 2)).scale.set(0.3, 0.8, 0.3);

  // ======================= Whisper Woods + Crystal Lake =======================
  const lakeBedGeo = new THREE.RingGeometry(0.01, LAKE.r + 0.6, 64, 14).rotateX(-Math.PI / 2);
  { const p = lakeBedGeo.attributes.position; for (let i = 0; i < p.count; i++) { const d = Math.hypot(p.getX(i), p.getZ(i)); p.setY(i, d >= LAKE.r ? 0.0 : lakeBed(d)); } lakeBedGeo.computeVertexNormals(); scaleUV(lakeBedGeo, 6); }
  const lakeBedM = new THREE.Mesh(lakeBedGeo, pbr({ color: 0x8a7a55, map: sandMat.map })); lakeBedM.position.set(LAKE.x, 0, LAKE.z); lakeBedM.receiveShadow = true; root.add(lakeBedM);
  const lakeWater = new THREE.Mesh(new THREE.CircleGeometry(LAKE.r + 0.3, 64).rotateX(-Math.PI / 2), createWaterMaterial(0x3aa3c8, 0.78));
  lakeWater.position.set(LAKE.x, LAKE.level, LAKE.z); lakeWater.renderOrder = 2; root.add(lakeWater);
  // shore rocks and reeds
  const rockIM = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.8, 0), M(0x9a9a92, { flatShading: true }), 26);
  const reedIM = new THREE.InstancedMesh(new THREE.ConeGeometry(0.06, 1.6, 4), M(0x6f9a3a), 90);
  for (let i = 0; i < 26; i++) { const a = rnd() * Math.PI * 2, r = LAKE.r + rr(0.5, 2.5); m4.compose(v3.set(LAKE.x + Math.cos(a) * r, 0.1, LAKE.z + Math.sin(a) * r), q.setFromEuler(e.set(rnd(), rnd() * 3, rnd())), sc.set(rr(0.6, 1.4), rr(0.4, 0.8), rr(0.6, 1.4))); rockIM.setMatrixAt(i, m4); }
  for (let i = 0; i < 90; i++) { const a = 2.4 + rnd() * 1.6 + (i % 2 ? Math.PI : 0), r = LAKE.r - rr(0.3, 2.5); m4.compose(v3.set(LAKE.x + Math.cos(a) * r, LAKE.level + 0.6, LAKE.z + Math.sin(a) * r), q.setFromEuler(e.set(rr(-0.2, 0.2), 0, rr(-0.2, 0.2))), sc.set(1, rr(0.7, 1.3), 1)); reedIM.setMatrixAt(i, m4); }
  rockIM.castShadow = true; root.add(rockIM, reedIM);
  // little wooden dock
  B.add(G.box, wood, 0, 0.25, LAKE.z + LAKE.r - 1, 0, 3, 0.15, 6);
  for (const s of [-1.3, 1.3]) for (const k of [0, 2.5]) B.add(G.cyl6, darkWood, s, -0.5, LAKE.z + LAKE.r - 3 + k, 0, 0.12, 1.6, 0.12);
  // trails
  const dirt = pbr({ color: 0xc9a878, map: noiseTexture(0xffffff, 0.1, 64, 900, 'dirt') });
  for (const [x1, z1, x2, z2] of [[20, -200, 20, -240], [20, -240, -150, -290], [-150, -290, -205, -300], [20, -240, 160, -300]]) {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const g = scaleUV(new THREE.PlaneGeometry(4, len), 1, len / 4); g.rotateX(-Math.PI / 2);
    B.add(g, dirt, (x1 + x2) / 2, 0.012, (z1 + z2) / 2, Math.atan2(x2 - x1, z2 - z1), 1, 1, 1, 0, 0, { shadow: false });
  }
  for (let i = 0; i < 260; i++) {
    const x = rr(-255, 255), z = rr(-325, -205);
    if (Math.hypot(x - LAKE.x, z - LAKE.z) < 34) continue;
    if (Math.abs(x - 20) < 5 && z > -242) continue;
    if (Math.hypot(x + 205, z + 300) < 10) continue;
    if (distToSeg(x, z, 20, -240, -150, -290) < 4 || distToSeg(x, z, -150, -290, -205, -300) < 4 || distToSeg(x, z, 20, -240, 160, -300) < 4) continue;
    tree(x, z, rnd() < 0.55 ? 'pine' : 'round', rr(1, 1.8));
    if (rnd() < 0.3) bush(x + rr(-3, 3), z + rr(-3, 3), rr(0.8, 1.4));
  }
  for (let i = 0; i < 40; i++) { const x = rr(-250, 250), z = rr(-325, -210); if (Math.hypot(x - LAKE.x, z - LAKE.z) > 32) flowerBed(x, z, 5, 1.2); }
  // ducks
  for (let i = 0; i < 6; i++) {
    const d = new THREE.Group(); root.add(d);
    ad(d, mesh(G.sph, M(0xffffff), 0, 0.3, 0)).scale.set(0.45, 0.32, 0.6);
    ad(d, mesh(G.sph, M(i % 2 ? 0x2f8f4e : 0x8a6a4a), 0, 0.75, 0.4)).scale.setScalar(0.27);
    const bk = mesh(G.cone, M(0xffa500), 0, 0.72, 0.72); bk.scale.set(0.1, 0.25, 0.1); bk.rotation.x = Math.PI / 2; d.add(bk);
    ad(d, mesh(G.cone, M(0xffffff), 0, 0.45, -0.55)).rotation.x = -1.2;
    animated.push((dt, t) => { const a = t * 0.08 + i * 1.05; const r = 9 + i * 2.2; d.position.set(LAKE.x + Math.cos(a) * r, LAKE.level - 0.05 + Math.sin(t * 2 + i) * 0.03, LAKE.z + Math.sin(a) * r); d.rotation.y = -a; });
  }
  // fox den (secret)
  const den = new THREE.Group(); den.position.set(-205, 0, -300); root.add(den);
  den.add(mesh(new THREE.SphereGeometry(4, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), M(0x8d8d8d, { flatShading: true })));
  den.add(mesh(new THREE.CircleGeometry(1.6, 16), basic(0x111111), 0, 1.2, 3.95, false));
  for (let i = 0; i < 6; i++) den.add(mesh(new THREE.DodecahedronGeometry(0.7, 0), M(0x7d7d75, { flatShading: true }), Math.cos(i) * 4.4, 0.3, Math.sin(i) * 4.4));
  const fox = new THREE.Group(); fox.position.set(0, 0, 5.5); den.add(fox);
  const foxMat = new THREE.MeshBasicMaterial({ color: 0xffa64d, transparent: true, opacity: 0.9 });
  ad(fox, mesh(G.sph, foxMat, 0, 0.6, 0, false)).scale.set(0.5, 0.45, 0.75);
  ad(fox, mesh(G.sph, foxMat, 0, 1.1, 0.55, false)).scale.setScalar(0.38);
  for (const s of [-1, 1]) ad(fox, mesh(G.cone, foxMat, s * 0.2, 1.5, 0.5, false)).scale.set(0.14, 0.35, 0.14);
  ad(fox, mesh(G.cone, foxMat, 0, 0.8, -0.85, false)).scale.set(0.25, 1, 0.25);
  fox.children.at(-1).rotation.x = -1.2;
  colliders.push({ x: -205, z: -300, r: 4.2 });
  zones.push({ kind: 'secret', id: 'secret_fox', x: -205, z: -294, r: 4.5, place: placeById.secret_fox });
  animated.push((dt, t) => { fox.position.y = Math.sin(t * 2) * 0.1; foxMat.opacity = 0.5 + Math.sin(t * 3) * 0.3; });
  zones.push({ kind: 'lake', id: 'lake', x: LAKE.x + 4, z: LAKE.z + LAKE.r + 2.5, r: 5, place: placeById.lake });

  // ======================= outskirts =======================
  for (let i = 0; i < 70; i++) { const x = rnd() < 0.5 ? rr(-258, -208) : rr(208, 258); const z = rr(-195, 195); tree(x, z, 'round', rr(1, 1.6)); if (rnd() < 0.4) bush(x + 3, z + 2); }

  // the deep forest behind the trails, and the green strip in the west (their own random numbers, so the rest of the city stays as it was)
  { let q = 991; const R = () => (q = (q * 16807) % 2147483647) / 2147483647, r2 = (a, b) => a + R() * (b - a);
    for (let i = 0; i < 330; i++) { const x = r2(-288, 258), z = r2(-450, -328), k = R(), s2 = r2(1.1, 2), b = R(); tree(x, z, k < 0.6 ? 'pine' : 'round', s2); if (b < 0.25) bush(x + 2.5, z + 2, 1.1); }
    for (let i = 0; i < 260; i++) { const x = r2(262, 678), z = r2(-450, -211); tree(x, z, R() < 0.5 ? 'pine' : 'round', r2(1.1, 2)); if (R() < 0.3) bush(x + 2.5, z + 2, 1.1); }   // north of the neighborhoods
    for (let i = 0; i < 46; i++) { const x = r2(-288, -261), z = r2(-328, 195), s2 = r2(1, 1.7); tree(x, z, 'round', s2); }
    for (let i = 0; i < 60; i++) { const a = R() * Math.PI * 2, d = r2(91, 97), x = AREAS.forest.at[0] + Math.cos(a) * d, z = AREAS.forest.at[1] + Math.sin(a) * d; if (z > -276 && Math.abs(x + 85) < 9 || z > -292 && Math.abs(z + 240 + (20 - x) * 0.294) < 5) continue; tree(x, z, R() < 0.5 ? 'pine' : 'round', r2(1.2, 2)); } }

  // ======================= instanced vegetation =======================
  // leafy crowns: soft balls of leaves, lit on top and darker underneath. The shade is part of the shape, so it costs nothing to draw
  const shaded = (g, lo, hi, dark = 0.86) => { const p = g.attributes.position, n = g.attributes.normal, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const k = dark + (1.28 - dark) * Math.min(1, Math.max(0, ((p.getY(i) - lo) / (hi - lo)) * 0.7 + (n.getY(i) * 0.5 + 0.5) * 0.3)); c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = k; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; };
  // every little face takes its leaves from the side it looks at, so there are no stretched poles and no seams
  const leafUV = (g, k = 0.62) => { const n = g.index ? g.toNonIndexed() : g, p = n.attributes.position, uv = n.attributes.uv, A = new THREE.Vector3(), B2 = new THREE.Vector3(), C2 = new THREE.Vector3(); for (let i = 0; i < p.count; i += 3) { A.fromBufferAttribute(p, i); B2.fromBufferAttribute(p, i + 1).sub(A); C2.fromBufferAttribute(p, i + 2).sub(A); B2.cross(C2); const x = Math.abs(B2.x), y = Math.abs(B2.y), z = Math.abs(B2.z); for (let j = i; j < i + 3; j++) { const a = p.getX(j), b = p.getY(j), c = p.getZ(j); if (y >= x && y >= z) uv.setXY(j, a * k, c * k); else if (x >= z) uv.setXY(j, c * k + 0.37, b * k); else uv.setXY(j, a * k + 0.71, b * k); } } return n; };
  const puff = (r, x, y, z, sy = 0.92) => tr(new THREE.IcosahedronGeometry(r, 2), x, y, z, x * 2, y * 3 + z, z, 1, sy, 1);
  const crownRound = shaded(leafUV(merge([puff(1.5, 0, 0.1, 0), puff(1.1, 1.1, -0.4, 0.35), puff(1.12, -1.0, -0.3, -0.45), puff(0.95, 0.15, 1.05, -0.2), puff(0.92, -0.35, -0.35, 1.1), puff(0.9, 0.4, -0.3, -1.1)])), -1.5, 1.9);
  const crownPine = shaded(leafUV(merge([0, 1, 2, 3].map((i) => new THREE.ConeGeometry(1.95 - i * 0.42, 2.0 - i * 0.12, 14, 1).rotateY(i * 0.7).translate(0, 0.9 + i * 0.86, 0)))), 0, 4.4, 0.66);
  const palmTrunk = merge(Array.from({ length: 7 }, (_, i) => tr(G.cyl6, (i * i) * 0.018, i * 0.95 + 0.48, 0, 0, 0, -i * 0.035, 0.24 - i * 0.012, 1.0, 0.24 - i * 0.012)));
  const leaves = []; for (let k = 0; k < 8; k++) { const lf = new THREE.PlaneGeometry(0.9, 3.4, 1, 6); const lp = lf.attributes.position; for (let i = 0; i < lp.count; i++) { const yy = lp.getY(i) + 1.7; lp.setXYZ(i, lp.getX(i) * (1 - yy / 4), -Math.pow(yy / 3.4, 2) * 1.4, yy); } lf.computeVertexNormals(); lf.rotateY((k / 8) * Math.PI * 2); leaves.push(lf); }
  leaves.push(tr(G.sph, 0.2, -0.3, 0.15, 0, 0, 0, 0.22, 0.22, 0.22), tr(G.sph, -0.2, -0.3, 0.1, 0, 0, 0, 0.22, 0.22, 0.22));
  const palmCrown = merge(leaves);
  const trunkGeo = merge([new THREE.CylinderGeometry(0.17, 0.25, 2.4, 14).translate(0, 1.5, 0), new THREE.CylinderGeometry(0.25, 0.29, 0.22, 14).translate(0, 0.2, 0), new THREE.CylinderGeometry(0.29, 0.38, 0.1, 14).translate(0, 0.05, 0), tr(new THREE.CylinderGeometry(0.07, 0.12, 1.1, 7), 0.32, 2.45, 0.05, 0, 0, -0.7), tr(new THREE.CylinderGeometry(0.06, 0.11, 1.0, 7), -0.28, 2.5, -0.08, 0, 0, 0.65)]);
  const foliage = { main: pbr({ color: 0x5cbf60, map: leafTexture(), vertexColors: true }), alt: pbr({ color: 0x3f9f52, map: leafTexture(), vertexColors: true }), palm: M(0x3fae5a, { side: THREE.DoubleSide, flatShading: true }) };
  const trunkMat = M(0x8a5a35);
  // the airport's forecourt: paving from the street to the doors, blue guide lines, benches and trees around it
  { const Y = BLOCK_TOP + 0.03; B.add(scaleUV(new THREE.PlaneGeometry(15.5, 36), 4, 9).rotateX(-Math.PI / 2), sidewalkMat, 217.4, Y, 160, 0, 1, 1, 1, 0, 0, { shadow: false }); for (const q of [-1, 1]) { B.add(G.box, M(0x2b7fff), 217.4, Y, 160 + q * 2.2, 0, 15.5, 0.03, 0.22); B.add(G.box, M(0xffffff), 217.4, Y + 0.12, 160 + q * 17.9, 0, 15.5, 0.24, 0.3); }
    for (const z of [146, 151]) bench(213.5, z, Math.PI / 2, Y); bin(213.4, 148.5); for (const [x, z] of [[214, 130], [226, 127], [240, 131], [254, 126], [256, 140], [256, 178], [252, 192], [238, 190], [224, 193], [213, 188]]) { trees.round.push([x, z, 1 + ((x * 7) % 4) * 0.1, BLOCK_TOP]); colliders.push({ x, z, r: 0.5 }); } }
  const nonPalm = trees.round.length + trees.pine.length;
  const trunkIM = new THREE.InstancedMesh(trunkGeo, trunkMat, Math.max(1, nonPalm));
  const palmTrunkIM = new THREE.InstancedMesh(palmTrunk, M(0xa77b4f), Math.max(1, trees.palm.length));
  const roundIM = new THREE.InstancedMesh(crownRound, foliage.main, Math.max(1, trees.round.length));
  const pineIM = new THREE.InstancedMesh(crownPine, foliage.alt, Math.max(1, trees.pine.length));
  const palmIM = new THREE.InstancedMesh(palmCrown, foliage.palm, Math.max(1, trees.palm.length));
  let ti = 0; const col = new THREE.Color();
  const tint = (im, i) => im.setColorAt(i, col.setHSL(0, 0, 0.82 + rnd() * 0.3));
  trees.round.forEach(([x, z, s, y], i) => { m4.compose(v3.set(x, y, z), q.setFromEuler(e.set(0, i, 0)), sc.set(s, s, s)); trunkIM.setMatrixAt(ti++, m4); m4.compose(v3.set(x, y + 3.5 * s, z), q, sc.set(s, s * 0.92, s)); roundIM.setMatrixAt(i, m4); tint(roundIM, i); });
  trees.pine.forEach(([x, z, s, y], i) => { m4.compose(v3.set(x, y, z), q.identity(), sc.set(s * 0.8, s * 0.7, s * 0.8)); trunkIM.setMatrixAt(ti++, m4); m4.compose(v3.set(x, y + 2.4 * s, z), q.setFromEuler(e.set(0, i, 0)), sc.set(s, s, s)); pineIM.setMatrixAt(i, m4); tint(pineIM, i); });
  trees.palm.forEach(([x, z, s, y], i) => { m4.compose(v3.set(x, y, z), q.setFromEuler(e.set(0, i * 1.7, 0)), sc.set(s, s, s)); palmTrunkIM.setMatrixAt(i, m4); m4.compose(v3.set(x + 36 * 0.018 * s * Math.cos(i * 1.7), y + 6.6 * s, z - 36 * 0.018 * s * Math.sin(i * 1.7)), q.setFromEuler(e.set(0, i * 1.3, 0)), sc.set(s, s, s)); palmIM.setMatrixAt(i, m4); });
  const bushIM = new THREE.InstancedMesh(shaded(leafUV(merge([puff(0.8, 0, 0, 0), puff(0.58, 0.55, -0.12, 0.1), puff(0.55, -0.52, -0.14, -0.08), puff(0.5, 0.05, -0.1, 0.5)]), 0.8), -0.75, 0.75), foliage.main, Math.max(1, bushes.length));
  bushes.forEach(([x, z, s, y], i) => { m4.compose(v3.set(x, y + 0.55 * s, z), q.setFromEuler(e.set(0, i, 0)), sc.set(s * 1.2, s * 0.8, s)); bushIM.setMatrixAt(i, m4); tint(bushIM, i); });
  // real little flowers: five petals around a yellow heart, on a stem with two leaves
  const painted = (g, hex) => { const n = g.index ? g.toNonIndexed() : g, k = new THREE.Color(hex), c = new Float32Array(n.attributes.position.count * 3); for (let i = 0; i < c.length; i += 3) k.toArray(c, i); n.deleteAttribute('uv'); n.setAttribute('color', new THREE.BufferAttribute(c, 3)); return n; };
  const petals = merge(Array.from({ length: 5 }, (_, i) => { const a = (i / 5) * Math.PI * 2; return tr(new THREE.SphereGeometry(0.1, 7, 5), Math.cos(a) * 0.105, 0, Math.sin(a) * 0.105, 0, -a, 0.3, 1.15, 0.36, 0.82); }));
  const stemGeo = mergeGeometries([painted(new THREE.CylinderGeometry(0.018, 0.024, 0.4, 5).translate(0, 0.2, 0), 0x4f9a3a), ...[1, -1].map((s) => painted(tr(new THREE.SphereGeometry(0.1, 6, 4), s * 0.085, 0.13, 0, 0, 0, s * 0.55, 1.1, 0.16, 0.42), 0x62b548)), painted(tr(new THREE.SphereGeometry(0.062, 8, 6), 0, 0.425, 0, 0, 0, 0, 1, 0.75, 1), 0xffd23c)]);
  const flowerIM = new THREE.InstancedMesh(petals, M(0xffffff), Math.max(1, flowers.length));
  const stemIM = new THREE.InstancedMesh(stemGeo, M(0xffffff, { vertexColors: true }), Math.max(1, flowers.length));
  const fcols = [0xff5d8f, 0xffd60a, 0xc77dff, 0xff9f1c, 0xffffff, 0xff4d4d, 0x7fd8ff];
  flowers.forEach(([x, z, y], i) => { const hgt = rr(0.25, 0.45); m4.compose(v3.set(x, y, z), q.identity(), sc.set(1, hgt / 0.4, 1)); stemIM.setMatrixAt(i, m4); m4.makeTranslation(x, y + hgt, z); flowerIM.setMatrixAt(i, m4); flowerIM.setColorAt(i, col.setHex(pick(fcols))); });
  for (const im of [trunkIM, palmTrunkIM, roundIM, pineIM, palmIM, bushIM]) { im.castShadow = true; im.receiveShadow = true; root.add(splitInstances(im, 90)); }
  root.add(splitInstances(flowerIM, 60), splitInstances(stemIM, 60));

  // finalize merged static geometry
  buildLandmarks(root, { colliders, animated });
  const gates = buildGates(root, { B, colliders, zones, animated, groundAt });
  // the north-eastern block: town houses along the street (the other block belongs to the airport)
  { const T = [[0xffc9a8, 'brick', 13.1], [0xbfe0ff, 'plaster', 16.3], [0xffe3a3, 'modern', 9.9], [0xe0c8ff, 'plaster', 13.1], [0xc6efc4, 'brick', 9.9], [0xffc4dc, 'plaster', 16.3], [0xfff1d6, 'modern', 13.1], [0xb8ece8, 'brick', 9.9]]; let i = 0;
    for (const [x1, , z1, z2] of EAST_BLOCKS.slice(0, 1)) for (const [x, turn] of [[x1 + 13, 0], [x1 + 41, 3]]) for (let z = z1 + 14; z < z2 - 8; z += 20) { const [c, style, h] = T[(i++ + turn) % 8]; building(x, z, 14, 14, h, c, { style, balconies: i % 2 ? 'all' : null, glassRail: i % 4 === 1, roof: i % 3 === 0 ? 'pitched' : null, roofMat: roofMats.pitched[i % 7] }); const f = x < x1 + 20 ? -1 : 1, dx = x + f * 7.15; B.add(G.box, M(0xffffff), dx, BLOCK_TOP + 1.35, z, 0, 0.16, 2.7, 2.2); B.add(G.box, M(shade(c, 0.6)), dx + f * 0.06, BLOCK_TOP + 1.25, z, 0, 0.14, 2.4, 1.6); B.add(G.box, M(shade(c, 0.8)), dx + f * 0.8, BLOCK_TOP + 2.95, z, 0, 1.8, 0.16, 3); B.add(G.box, sidewalkMat, dx + f * 1.2, BLOCK_TOP + 0.05, z, 0, 2.6, 0.1, 2.6); } }
  buildWindowInstances();
  B.build(root);
  // floating place badges (icon disc + name plate) above every place
  const badgeItems = [];
  for (const p of PLACES) {
    if (p.secret || p.house) continue;
    const [x, z] = p.pos;
    if (p.size) badgeItems.push({ place: p, x, z, y: BLOCK_TOP + (themeTop[p.id] || p.size[2] + 2.5) + 2 });
    else if (p.gate) badgeItems.push({ place: p, x: p.pos[0], z: p.pos[1], y: p.gate === 'skyisle' ? 17 : 11, scale: 9 });
    else badgeItems.push({ place: p, x: (p.entry || p.pos)[0], z: (p.entry || p.pos)[1] - (p.entry ? 3 : 0), y: p.id === 'plaza' ? 12 : 7, scale: 9 });
  }
  const badges = createBadges(scene, badgeItems);
  // "?" marker over the notice board: it has messages for you
  const boardQ = iconMarker('help', '#ffb020', 1.3); boardQ.position.set(-10, 8.6, -22); root.add(boardQ);
  animated.push((dt, tt) => { boardQ.position.y = 8.6 + Math.sin(tt * 2.2) * 0.2; });

  // ======================= update / state =======================
  let t = 0;
  function update(dt, pos) { t += dt; for (const f of animated) f(dt, t, pos); }
  let lastNight = -1;
  function setNight(f) {
    if (Math.abs(f - lastNight) < 0.01) return; lastNight = f;
    const lampsOn = f > 0.35;
    lampMat.color.setHex(lampsOn ? 0xfff0c0 : 0x8a8a8a);
    glowMat.opacity = lampsOn ? Math.min(0.32, (f - 0.35) * 1.2) : 0;
    for (const m of night.windows) m.emissiveIntensity = f * 1.05;
    for (const m of night.glow) m.color.setHex(lampsOn ? 0xfff27a : 0xffe066);
    pierLamp.material.color.setHex(lampsOn ? 0xfff0a0 : 0x888888);
    fox.visible = f > 0.5;
  }
  function setSeason(season) {
    gates.setSeason(season); badges.setSeason(season);
    const cols = [[0xffbfe0, 0x4fa65a, 0x8fdc7a], [0x4cb85a, 0x3c9f4e, 0x7ccf6e], [0xe8943a, 0xc9672f, 0xa9c46a], [0x9fb7a5, 0x5f8f6a, 0xbfd2c4]][season];
    foliage.main.color.setHex(cols[0]); foliage.alt.color.setHex(cols[1]); grassMat.color.setHex(cols[2]);
  }
  let gardensOn = false, festOn = false;
  function setFest(on) { festOn = on; gardens.visible = gardensOn && !on; }   // the planters move aside for the festival stalls
  function setProjects(projects) {
    gardensOn = !!projects.gardens; gardens.visible = gardensOn && !festOn;
    ferris.visible = !!projects.ferris; scaffold.visible = !projects.ferris;
    const iF = colliders.indexOf(ferrisCol);
    if (projects.ferris && iF < 0) colliders.push(ferrisCol); if (!projects.ferris && iF >= 0) colliders.splice(iF, 1);
    pier.visible = !!projects.pier; PIER.built = !!projects.pier;
    for (const r of pierRails) { const i = colliders.indexOf(r); if (projects.pier && i < 0) colliders.push(r); if (!projects.pier && i >= 0) colliders.splice(i, 1); }
  }
  let concertOn = false, screenT = 0;
  function setConcert(on) { concertOn = on; stageLights.forEach((l, i) => (l.material = basic(on ? [0xff4d6d, 0xffd166, 0x06d6a0, 0x118ab2, 0xc77dff, 0xff9f1c][i] : 0x555555))); beams.forEach((b) => (b.visible = on)); drawScreen(on); }
  animated.push((dt, tt) => {
    if (!concertOn) return;
    stageLights.forEach((l, i) => l.scale.setScalar(1 + Math.abs(Math.sin(tt * 4 + i)) * 0.5));
    beams.forEach((b, i) => { b.rotation.z = Math.sin(tt * 1.5 + i) * 0.5; b.rotation.x = Math.cos(tt * 1.2 + i) * 0.3; });
    if ((screenT += dt) > 0.15) { screenT = 0; drawScreen(true, tt); }
  });
  function refreshSigns() {
    badges.refresh();
    for (const s of signs) {
      s.mesh.material.map?.dispose();
      s.mesh.material.map = textTexture(s.text(), s.opts);
      s.mesh.material.needsUpdate = true;
    }
  }
  const blocksCamera = (x, y, z) => colliders.some((c) => c.h && y < c.h && x > c.minX - 0.5 && x < c.maxX + 0.5 && z > c.minZ - 0.5 && z < c.maxZ + 0.5);
  refreshSigns();
  return { gates, seats, playground, blocksCamera, root, badges, colliders, zones, update, setNight, setSeason, setProjects, setFest, setConcert, refreshSigns, stagePos: { x: 18, z: 16 }, stopBoards, time: () => t };
}

function distToSeg(px, pz, x1, z1, x2, z2) {
  const dx = x2 - x1, dz = z2 - z1;
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (pz - z1) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(px - (x1 + t * dx), pz - (z1 + t * dz));
}

// Collision resolution for a circle of radius r against all colliders
export function resolveCollisions(pos, r, colliders, bounds = WORLD) {
  for (const c of colliders) {
    if (c.y0 !== undefined && pos.y !== undefined && (pos.y < c.y0 || pos.y >= c.y1)) continue;   // storey-specific (mall floors)
    if (c.r !== undefined) {
      const dx = pos.x - c.x, dz = pos.z - c.z; const d = Math.hypot(dx, dz); const min = c.r + r;
      if (d < min && d > 0.0001) { pos.x = c.x + (dx / d) * min; pos.z = c.z + (dz / d) * min; }
    } else {
      const cx = Math.max(c.minX, Math.min(pos.x, c.maxX)), cz = Math.max(c.minZ, Math.min(pos.z, c.maxZ));
      const dx = pos.x - cx, dz = pos.z - cz; const d2 = dx * dx + dz * dz;
      if (d2 < r * r) {
        if (d2 > 0.000001) { const d = Math.sqrt(d2); pos.x = cx + (dx / d) * r; pos.z = cz + (dz / d) * r; }
        else {
          const l = pos.x - c.minX, rr2 = c.maxX - pos.x, t = pos.z - c.minZ, b = c.maxZ - pos.z; const m = Math.min(l, rr2, t, b);
          if (m === l) pos.x = c.minX - r; else if (m === rr2) pos.x = c.maxX + r; else if (m === t) pos.z = c.minZ - r; else pos.z = c.maxZ + r;
        }
      }
    }
  }
  pos.x = Math.max(bounds.minX, Math.min(bounds.maxX, pos.x));
  pos.z = Math.max(bounds.minZ, Math.min(bounds.maxZ, pos.z));
}
