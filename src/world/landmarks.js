// Skyline landmarks from the Lumora key art: roller coaster, lighthouse, waterfall cliff, floating island,
// airship and the golden star over the plaza fountain. Static parts are batched; moving parts are animated.
import * as THREE from 'three';
import { toon, basic, mesh, createBatch } from './mats.js';
import { groundAt } from './terrain.js';

// five-point star (extruded, centred, standing in the XY plane)
export function starGeometry(size = 1, depth = 0.35) {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? size * 0.45 : size, a = Math.PI / 2 + (i * Math.PI) / 5;
    const x = Math.cos(a) * r, y = Math.sin(a) * r;
    i ? s.lineTo(x, y) : s.moveTo(x, y);
  }
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: depth * 0.5, bevelSize: size * 0.08, bevelSegments: 2 });
  g.center();
  return g;
}
export const starMaterial = () => toon(0xffc93c, { emissive: 0xffb000, emissiveIntensity: 0.55, metalness: 0.35, roughness: 0.35 });

const _up = new THREE.Vector3(0, 1, 0);
const GEO = {
  cyl: new THREE.CylinderGeometry(1, 1, 1, 14), cyl6: new THREE.CylinderGeometry(1, 1, 1, 6), cone: new THREE.ConeGeometry(1, 1, 16),
  box: new THREE.BoxGeometry(1, 1, 1), sph: new THREE.SphereGeometry(1, 16, 12), rock: new THREE.DodecahedronGeometry(1, 1),
};

export function buildLandmarks(root, { colliders, animated }) {
  const B = createBatch(200);
  const M = (c, o) => toon(c, o);
  const white = M(0xffffff), steel = M(0x8b7cf6, { metalness: 0.35, roughness: 0.4 }), rail = M(0xff5ca8, { metalness: 0.4, roughness: 0.35 });
  const beam = (a, b, r, mat) => {
    const d = new THREE.Vector3().subVectors(b, a), m = mesh(GEO.cyl6, mat);
    m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(_up, d.clone().normalize()); m.scale.set(r, d.length(), r);
    B.addObject(m);
  };

  // ---------- golden star over the plaza fountain ----------
  const fStar = mesh(starGeometry(1.5, 0.4), starMaterial(), 0, 7.6, 0); root.add(fStar);
  const fHalo = mesh(new THREE.TorusGeometry(2.1, 0.07, 8, 40), basic(0xfff3b0, { transparent: true, opacity: 0.7 }), 0, 7.6, 0); root.add(fHalo);
  B.add(GEO.cyl, M(0xe8dcc8), 0, 5.7, 0, 0, 0.25, 2.4, 0.25);
  animated.push((dt, t) => { fStar.rotation.y = t * 0.8; fStar.position.y = 7.6 + Math.sin(t * 1.6) * 0.15; fHalo.rotation.x = Math.PI / 2 + Math.sin(t) * 0.3; fHalo.rotation.y = t * 0.5; });

  // ---------- roller coaster (east meadow) ----------
  {
    const P = [[218, -90, 7], [236, -100, 16], [252, -80, 30], [250, -50, 9], [232, -30, 15], [246, -5, 22], [250, 30, 8], [236, 55, 18], [248, 85, 11], [232, 110, 6], [214, 90, 13], [220, 50, 24], [212, 10, 10], [222, -25, 18], [212, -60, 9]];
    const curve = new THREE.CatmullRomCurve3(P.map(([x, z, y]) => new THREE.Vector3(x, groundAt(x, z) + y, z)), true, 'centripetal');
    const N = 420, pts = curve.getSpacedPoints(N), L = [], R = [];
    for (let i = 0; i < N; i++) {
      const tng = curve.getTangentAt(i / N), side = new THREE.Vector3(-tng.z, 0, tng.x).normalize();
      L.push(pts[i].clone().addScaledVector(side, 0.65)); R.push(pts[i].clone().addScaledVector(side, -0.65));
      if (i % 3 === 0) beam(L[i], R[i], 0.06, steel);                                     // sleepers
      if (i % 14 === 0 && Math.abs(pts[i].z) > 10 && Math.abs(pts[i].z - 60) > 10) {                                                                // supports down to the ground
        const g = groundAt(pts[i].x, pts[i].z);
        for (const p of [L[i], R[i]]) beam(new THREE.Vector3(p.x, g, p.z), p, 0.16, white);
        if (pts[i].y - g > 8) beam(new THREE.Vector3(L[i].x, g + (pts[i].y - g) * 0.5, L[i].z), new THREE.Vector3(R[i].x, g + (pts[i].y - g) * 0.5, R[i].z), 0.1, white);
        colliders.push({ x: pts[i].x, z: pts[i].z, r: 1.0 });
      }
    }
    for (const side of [L, R]) B.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(side, true), N, 0.16, 6, true), rail);
    B.add(new THREE.TubeGeometry(curve, N, 0.22, 6, true), steel);
    // station
    B.add(GEO.box, M(0xc3a9ff), 214, groundAt(214, -60) + 0.3, -60, 0, 7, 0.6, 14);
    B.add(GEO.box, M(0xff8fd8), 214, groundAt(214, -60) + 4.4, -60, 0, 8, 0.4, 15);
    for (const s of [-1, 1]) for (const k of [-6, 6]) B.add(GEO.cyl6, white, 214 + s * 3.4, groundAt(214, -60) + 2.3, -60 + k, 0, 0.18, 4, 0.18);
    // train
    const train = [];
    const cols = [0xff4d8d, 0xffd166, 0x3fb6ff, 0x21b573];
    for (let i = 0; i < 4; i++) {
      const car = new THREE.Group();
      const body = mesh(new THREE.BoxGeometry(1.7, 0.7, 2.2), M(cols[i])); body.position.y = 0.55; car.add(body);
      const front = mesh(new THREE.BoxGeometry(1.7, 0.5, 0.3), M(0xffffff)); front.position.set(0, 1.0, 1.0); car.add(front);
      root.add(car); train.push(car);
    }
    let u = 0;
    const tmp = new THREE.Vector3();
    animated.push((dt) => {
      const y = curve.getPointAt(u).y, speed = 0.018 + Math.max(0, 30 - y) * 0.0012;   // faster at the bottom of the hills
      u = (u + dt * speed) % 1;
      train.forEach((car, i) => { const k = (u - i * 0.0075 + 1) % 1; car.position.copy(curve.getPointAt(k)); car.lookAt(tmp.copy(car.position).add(curve.getTangentAt(k))); });
    });
  }

  // ---------- lighthouse (east end of the beach) ----------
  {
    const x = 238, z = 214, g0 = groundAt(x, z);
    B.add(GEO.cyl, M(0xb8a28a), x, g0 + 0.6, z, 0, 4.2, 1.2, 4.2);
    const segs = 6, H = 17;
    for (let i = 0; i < segs; i++) {
      const r0 = 2.8 - (i / segs) * 1.0, r1 = 2.8 - ((i + 1) / segs) * 1.0;
      B.add(new THREE.CylinderGeometry(r1, r0, H / segs, 20), M(i % 2 ? 0xffffff : 0xff4d6d), x, g0 + 1.2 + (i + 0.5) * (H / segs), z);
    }
    const top = g0 + 1.2 + H;
    B.add(GEO.cyl, M(0x3d3f4a), x, top + 0.15, z, 0, 2.6, 0.3, 2.6);
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; B.add(GEO.cyl6, white, x + Math.cos(a) * 2.4, top + 0.8, z + Math.sin(a) * 2.4, 0, 0.06, 1, 0.06); }
    B.add(GEO.cyl, toon(0xfff6c8, { emissive: 0xffe28a, emissiveIntensity: 0.9 }), x, top + 1.6, z, 0, 1.4, 2.6, 1.4);
    B.add(GEO.cone, M(0xff4d6d), x, top + 3.7, z, 0, 1.8, 1.8, 1.8);
    B.add(GEO.sph, M(0xffd166), x, top + 4.8, z, 0, 0.3, 0.3, 0.3);
    B.add(new THREE.BoxGeometry(1.4, 2.4, 0.2), M(0x6b4a2f), x, g0 + 2.4, z + 2.55);
    const beamM = basic(0xfff3a6, { transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide });
    const lightBeam = new THREE.Mesh(new THREE.ConeGeometry(4, 40, 16, 1, true).translate(0, -20, 0).rotateZ(Math.PI / 2), beamM);
    lightBeam.position.set(x, top + 1.6, z); root.add(lightBeam);
    animated.push((dt, t) => { lightBeam.rotation.y = t * 0.6; });
    colliders.push({ x, z, r: 4.3 });
  }

  // ---------- cliff with a waterfall (west edge) ----------
  {
    const cx = -242, cz = -20, rockM = M(0xa58a78, { flatShading: true }), rockD = M(0x8c7464, { flatShading: true }), grassM = M(0x63b95a, { flatShading: true });
    let s = 7;
    const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 26; i++) {
      const z = cz - 26 + r() * 52, x = cx - 10 + r() * 10, h = 12 + r() * 14, w = 5 + r() * 5;
      B.add(GEO.rock, i % 3 ? rockM : rockD, x, h * 0.45, z, r() * 3, w, h * 0.6, w * 0.9);
      B.add(GEO.rock, grassM, x, h * 0.45 + h * 0.52, z, r() * 3, w * 0.9, 1.4, w * 0.85);
      if (r() < 0.5) { B.add(GEO.cyl6, M(0x8a5a3a), x, h * 1.0 + 1.6, z, 0, 0.25, 3, 0.25); B.add(GEO.cone, M(0x2f8f4e), x, h * 1.0 + 4, z, 0, 1.8, 4, 1.8); }
    }
    // the fall itself: scrolling striped water down the east face, foam and a pool
    const c = document.createElement('canvas'); c.width = 64; c.height = 256; const x2 = c.getContext('2d');
    const grd = x2.createLinearGradient(0, 0, 64, 0); grd.addColorStop(0, '#7fd8f7'); grd.addColorStop(0.5, '#c9f2ff'); grd.addColorStop(1, '#7fd8f7');
    x2.fillStyle = grd; x2.fillRect(0, 0, 64, 256);
    for (let i = 0; i < 40; i++) { x2.fillStyle = `rgba(255,255,255,${0.3 + Math.random() * 0.5})`; x2.fillRect(Math.random() * 64, Math.random() * 256, 2 + Math.random() * 3, 20 + Math.random() * 50); }
    const tex = new THREE.CanvasTexture(c); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(2, 3); tex.colorSpace = THREE.SRGBColorSpace;
    const fallM = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.92, side: THREE.DoubleSide });
    const fallX = cx + 9.5;
    const fall = new THREE.Mesh(new THREE.PlaneGeometry(8, 24), fallM); fall.position.set(fallX, 12.2, cz); fall.rotation.y = Math.PI / 2; root.add(fall);
    const pool = new THREE.Mesh(new THREE.CircleGeometry(7, 32).rotateX(-Math.PI / 2), toon(0x4fc3f7, { transparent: true, opacity: 0.85, roughness: 0.1 })); pool.position.set(fallX + 5, groundAt(fallX + 5, cz) + 0.08, cz); root.add(pool);
    const foam = []; for (let i = 0; i < 6; i++) { const f = mesh(GEO.sph, basic(0xffffff, { transparent: true, opacity: 0.8 })); f.position.set(fallX + 1 + Math.random() * 2, pool.position.y + 0.3, cz - 2.5 + i); root.add(foam[i] = f); }
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; B.add(GEO.rock, rockD, fallX + 5 + Math.cos(a) * 7.4, 0.3, cz + Math.sin(a) * 7.4, a, 1.1, 0.7, 1.1); }
    animated.push((dt, t) => { tex.offset.y = (t * 1.4) % 1; foam.forEach((f, i) => f.scale.setScalar(0.6 + Math.abs(Math.sin(t * 3 + i)) * 0.5)); });
    colliders.push({ minX: cx - 14, maxX: fallX - 0.2, minZ: cz - 31, maxZ: cz + 31, h: 30 });
  }

  // ---------- floating island + airship (sky decor) ----------
  const island = new THREE.Group(); island.position.set(160, 70, -210); root.add(island);
  island.add(mesh(new THREE.ConeGeometry(14, 16, 9), M(0x9a7b66, { flatShading: true }), 0, -8, 0)).rotation.x = Math.PI;
  island.add(mesh(new THREE.CylinderGeometry(14.5, 14, 1.6, 9), M(0x6cc45f, { flatShading: true }), 0, 0.4, 0));
  island.add(mesh(new THREE.BoxGeometry(5, 4, 5), M(0xffe1f0), -3, 3.2, 2));
  island.add(mesh(new THREE.ConeGeometry(4.2, 3, 4), M(0x8b5cf6), -3, 6.7, 2)).rotation.y = Math.PI / 4;
  for (const [x, z] of [[5, -3], [7, 4], [1, -7]]) { island.add(mesh(GEO.cyl6, M(0x8a5a3a), x, 2.2, z)).scale.set(0.3, 3, 0.3); island.add(mesh(GEO.sph, M(0x4fbf6a), x, 4.6, z)).scale.set(2, 2.2, 2); }
  const fallI = new THREE.Mesh(new THREE.PlaneGeometry(2, 14), new THREE.MeshBasicMaterial({ map: tex2(), transparent: true, opacity: 0.8, side: THREE.DoubleSide })); fallI.position.set(13, -6, 0); fallI.rotation.y = Math.PI / 2; island.add(fallI);
  const ship = new THREE.Group(); root.add(ship);
  ship.add(mesh(GEO.sph, M(0xf3f0ff), 0, 0, 0)).scale.set(3.2, 3.2, 9);
  ship.add(mesh(new THREE.BoxGeometry(2, 1.4, 4), M(0x8b5cf6), 0, -3.6, 0));
  for (const s of [-1, 1]) ship.add(mesh(new THREE.BoxGeometry(0.2, 3, 2.4), M(0xff5ca8), s * 2.4, 0, -7.4));
  ship.add(mesh(new THREE.BoxGeometry(6.6, 0.2, 2.4), M(0xff5ca8), 0, 0, -7.4));
  animated.push((dt, t) => {
    island.position.y = 70 + Math.sin(t * 0.4) * 1.5; island.rotation.y = t * 0.02;
    const a = t * 0.025; ship.position.set(Math.cos(a) * 190, 62 + Math.sin(t * 0.3) * 2, Math.sin(a) * 170 - 20); ship.rotation.y = -a;
  });

  B.build(root);
}

function tex2() {
  const c = document.createElement('canvas'); c.width = 16; c.height = 64; const x = c.getContext('2d');
  x.fillStyle = '#bdefff'; x.fillRect(0, 0, 16, 64); x.fillStyle = '#ffffff'; for (let i = 0; i < 10; i++) x.fillRect(Math.random() * 16, Math.random() * 64, 2, 10);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
