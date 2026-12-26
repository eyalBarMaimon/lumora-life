// The real 3D city seen from a home balcony: the home sits on the 5th floor of an apartment block, and below and around it
// stand 3D towers, houses and shops (the same facade textures as the city), streets with lane marks, trees, cars that
// drive, a park and a sky dome with clouds. Built in the interior's local frame; the balcony looks towards -x.
import * as THREE from 'three';
import { facadeTextures, toon, basic, pbr } from './mats.js';
import * as F from './furniture.js';

const FLOOR_Y = -15;     // street level below the apartment
export function buildCityView(parent, liveG, W, D) {
  const g = new THREE.Group(); parent.add(g);
  const cars = [];
  let seed = 41; const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const facMats = new Map();
  const fac = (style, color) => { const k = style + color; if (!facMats.has(k)) { const { map } = facadeTextures(style, color); facMats.set(k, pbr({ color: 0xffffff, map })); } return facMats.get(k); };
  const uvBox = (w, h, d) => { const geo = new THREE.BoxGeometry(w, h, d); const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) { const face = Math.floor(i / 4); const sx = face < 2 ? d : w; uv.setXY(i, uv.getX(i) * sx / 14, uv.getY(i) * h / 12.8); } return geo; };
  const uvCyl = (r, h) => { const geo = new THREE.CylinderGeometry(r, r, h, 24, 1, false); const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (Math.PI * 2 * r) / 14, uv.getY(i) * h / 12.8); return geo; };
  const add = (geo, mat, x, y, z, ry = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.y = ry; g.add(m); return m; };
  const STYLES = ['brick', 'glass', 'modern', 'plaster'];
  const PAL = [0xffb3c7, 0xb69cff, 0x9ad0ff, 0xffd98a, 0x8be0b0, 0xff9f7a, 0xfff1c9, 0xc9b6ff, 0x7fd6ff, 0xffc6e0];
  const roofM = [toon(0xff7aa2), toon(0x7b61c9), toon(0x5ab0ff), toon(0xffb238), toon(0x3fae5a)];

  // our own apartment block: the facade below and above the home so the balcony hangs on a real building
  add(uvBox(W + 0.6, -FLOOR_Y, D + 0.6), fac('plaster', 0xfff1f8), 0, FLOOR_Y / 2 - 0.15, 0);
  add(uvBox(W + 0.6, 9, D + 0.6), fac('plaster', 0xfff1f8), 0, 4.2 + 4.5 + 0.15, 0);
  add(new THREE.BoxGeometry(W + 1.6, 0.6, D + 1.6), toon(0xff9ec7), 0, 13.9, 0);

  // ground: streets, sidewalks, grass, park
  add(new THREE.PlaneGeometry(400, 400), toon(0x8fd694), -120, FLOOR_Y, 0).rotation.x = -Math.PI / 2;
  const roadM = toon(0x5b5f6e), walkM = toon(0xe9e2f2), lineM = basic(0xffffff);
  const roads = [];
  for (const x of [-22, -62, -102]) roads.push({ x, z: 0, w: 9, d: 400 });
  for (const z of [-34, 6, 46]) roads.push({ x: -120, z, w: 400, d: 9 });
  for (const r of roads) {
    add(new THREE.PlaneGeometry(r.w + 5, r.d + 5), walkM, r.x, FLOOR_Y + 0.02, r.z).rotation.x = -Math.PI / 2;
    add(new THREE.PlaneGeometry(r.w, r.d), roadM, r.x, FLOOR_Y + 0.04, r.z).rotation.x = -Math.PI / 2;
    const along = r.d > r.w;
    for (let k = -190; k < 190; k += 8) { const m = add(new THREE.PlaneGeometry(along ? 0.25 : 3, along ? 3 : 0.25), lineM, along ? r.x : r.x + k, FLOOR_Y + 0.06, along ? r.z + k : r.z); m.rotation.x = -Math.PI / 2; }
  }
  // park with a pond and fountain right below the balcony
  add(new THREE.CircleGeometry(7, 32), toon(0x5ec8ff, { emissive: 0x2a9bd6, emissiveIntensity: 0.25 }), -40, FLOOR_Y + 0.05, -14).rotation.x = -Math.PI / 2;
  add(new THREE.CylinderGeometry(1.2, 1.6, 1.4, 16), toon(0xffffff), -40, FLOOR_Y + 0.7, -14);
  add(new THREE.SphereGeometry(0.9, 12, 8), toon(0xbfe9ff, { transparent: true, opacity: 0.7 }), -40, FLOOR_Y + 2.0, -14);
  const tree = (x, z, s = 1) => { add(new THREE.CylinderGeometry(0.25 * s, 0.35 * s, 2.6 * s, 8), toon(0x8a5a35), x, FLOOR_Y + 1.3 * s, z); for (let i = 0; i < 3; i++) add(new THREE.SphereGeometry((1.5 - i * 0.25) * s, 10, 8), toon(i % 2 ? 0x52b788 : 0x74c69d), x + (i - 1) * 0.5 * s, FLOOR_Y + (3 + i * 0.8) * s, z + (i % 2) * 0.4 * s); };
  for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2; tree(-40 + Math.cos(a) * (10 + (i % 3) * 2), -14 + Math.sin(a) * (10 + (i % 2) * 3), 0.9 + (i % 3) * 0.15); }
  for (const r of roads) for (let k = -180; k < 180; k += 14) { const along = r.d > r.w; if (rnd() < 0.5) tree(along ? r.x + (r.w / 2 + 3.5) * (k % 28 ? 1 : -1) : r.x + k, along ? r.z + k : r.z + (r.d / 2 + 3.5) * (k % 28 ? 1 : -1), 0.8); }

  // city blocks between the streets: towers, round towers, stepped towers, houses with pitched roofs, shops with awnings
  const blocks = [];
  for (const [x1, x2] of [[-57, -27], [-97, -67], [-150, -107]]) for (const [z1, z2] of [[-90, -39], [-29, 1], [11, 41], [51, 90]]) blocks.push([x1, x2, z1, z2]);
  blocks.push([-17, -12, 18, 80], [-17, -12, -80, -22]);
  for (const [x1, x2, z1, z2] of blocks) {
    const far = (x1 + x2) / 2 < -60;
    for (let x = x1 + 4; x < x2 - 3; x += 12) for (let z = z1 + 5; z < z2 - 4; z += 13) {
      if (x1 === -57 && z1 === -29 && Math.hypot(x + 40, z + 14) < 16) continue;   // keep the park open
      const kind = rnd(), col = PAL[Math.floor(rnd() * PAL.length)], style = STYLES[Math.floor(rnd() * STYLES.length)];
      const bx = x + (rnd() - 0.5) * 2, bz = z + (rnd() - 0.5) * 2;
      if (kind < 0.22 && x2 - x1 > 10) {             // pitched-roof house
        const hh = 7 + rnd() * 3, w = 8, d = 9;
        add(uvBox(w, hh, d), fac('plaster', col), bx, FLOOR_Y + hh / 2, bz);
        const roof = add(new THREE.ConeGeometry(w * 0.78, 4, 4), roofM[Math.floor(rnd() * roofM.length)], bx, FLOOR_Y + hh + 2, bz, Math.PI / 4); roof.scale.z = d / w;
      } else if (kind < 0.42) {                      // round tower with a dome
        const r = 4 + rnd() * 1.5, hh = 20 + rnd() * 30;
        add(uvCyl(r, hh), fac(style, col), bx, FLOOR_Y + hh / 2, bz);
        add(new THREE.SphereGeometry(r * 0.98, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), roofM[Math.floor(rnd() * roofM.length)], bx, FLOOR_Y + hh, bz);
      } else if (kind < 0.66) {                      // stepped tower
        let y = FLOOR_Y, w = 9 + rnd() * 2, d = 9 + rnd() * 2;
        for (let k = 0; k < 3; k++) { const hh = 10 + rnd() * 14; add(uvBox(w, hh, d), fac(style, col), bx, y + hh / 2, bz); y += hh; w *= 0.72; d *= 0.72; }
        add(new THREE.CylinderGeometry(0.15, 0.15, 6, 6), toon(0xd9dde5), bx, y + 3, bz);
        add(new THREE.SphereGeometry(0.35, 8, 6), basic(0xff4d6d), bx, y + 6.1, bz);
      } else if (kind < 0.84) {                      // tall glass tower with a crown
        const hh = 34 + rnd() * 40, w = 9, d = 9;
        add(uvBox(w, hh, d), fac('glass', col), bx, FLOOR_Y + hh / 2, bz);
        add(new THREE.BoxGeometry(w + 0.6, 1.2, d + 0.6), toon(0xffffff), bx, FLOOR_Y + hh + 0.6, bz);
        add(new THREE.ConeGeometry(2.5, 5, 4), roofM[Math.floor(rnd() * roofM.length)], bx, FLOOR_Y + hh + 3.6, bz, Math.PI / 4);
      } else {                                       // low shop with a striped awning
        const hh = 6 + rnd() * 2, w = 10, d = 9;
        add(uvBox(w, hh, d), fac('modern', col), bx, FLOOR_Y + hh / 2, bz);
        const aw = add(new THREE.BoxGeometry(0.2, 0.25, d + 0.4), toon(roofM[0].color.getHex()), bx + w / 2 + 0.9, FLOOR_Y + 3.4, bz); aw.rotation.z = 0.5;
        add(new THREE.BoxGeometry(w + 0.3, 0.6, d + 0.3), toon(0xffffff), bx, FLOOR_Y + hh + 0.3, bz);
      }
      void far;
    }
  }
  // a ferris wheel and hot-air balloons for a happy skyline
  const wheel = new THREE.Group(); wheel.position.set(-135, FLOOR_Y + 22, 60); liveG.add(wheel);
  wheel.add(new THREE.Mesh(new THREE.TorusGeometry(18, 0.5, 8, 48), toon(0xff7aa2)));
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; const sp = new THREE.Mesh(new THREE.BoxGeometry(0.3, 18, 0.3), toon(0xffffff)); sp.position.set(Math.cos(a) * 9, Math.sin(a) * 9, 0); sp.rotation.z = a + Math.PI / 2; wheel.add(sp); const cab = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), toon(PAL[i % PAL.length])); cab.position.set(Math.cos(a) * 18, Math.sin(a) * 18 - 1.4, 0); wheel.add(cab); }
  wheel.rotation.y = Math.PI / 2;
  for (const [x, y, z, c] of [[-70, 30, -50, 0xff7aa2], [-110, 38, 20, 0xffd34e], [-55, 26, 70, 0x6ec6ff]]) { add(new THREE.SphereGeometry(4, 16, 12), toon(c), x, y, z).scale.y = 1.2; add(new THREE.BoxGeometry(1.6, 1.4, 1.6), toon(0xb07a46), x, y - 6.4, z); }
  // cars driving along the streets (animated in update)
  for (let i = 0; i < 22; i++) {
    const r = roads[i % roads.length], along = r.d > r.w, car = F.P(liveG, F.RB(1.9, 1.3, 4.2, 0.3), PAL[i % PAL.length], 0, FLOOR_Y + 0.75, 0);
    F.P(car, F.RB(1.6, 0.6, 2.1, 0.25), 0xcfe8ff, 0, 0.8, -0.2);
    const lane = (i % 2 ? 1 : -1) * 2.1;
    cars.push({ m: car, r, along, lane, t: rnd() * 380 - 190, v: (6 + rnd() * 5) * (i % 2 ? 1 : -1) });
  }
  // sky dome with soft clouds
  const sky = document.createElement('canvas'); sky.width = 64; sky.height = 256; const sx = sky.getContext('2d');
  const grd = sx.createLinearGradient(0, 0, 0, 256); grd.addColorStop(0, '#4aa8ff'); grd.addColorStop(0.55, '#a9ddff'); grd.addColorStop(0.75, '#ffe1f0'); grd.addColorStop(1, '#ffe9c9'); sx.fillStyle = grd; sx.fillRect(0, 0, 64, 256);
  const skyT = new THREE.CanvasTexture(sky); skyT.colorSpace = THREE.SRGBColorSpace;
  const dome = add(new THREE.SphereGeometry(330, 24, 16), new THREE.MeshBasicMaterial({ map: skyT, side: THREE.BackSide, fog: false, depthWrite: false, transparent: true }), -60, 0, 0); dome.renderOrder = -1; dome.userData.keep = true;
  for (let i = 0; i < 14; i++) { const cl = new THREE.Group(); for (let k = 0; k < 4; k++) { const s = new THREE.Mesh(new THREE.SphereGeometry(4 + rnd() * 3, 10, 8), basic(0xffffff)); s.position.set(k * 4 - 6, rnd() * 2, rnd() * 2); cl.add(s); } cl.position.set(-60 - rnd() * 200, 40 + rnd() * 40, -150 + rnd() * 300); cl.userData.keep = true; g.add(cl); }
  for (const root of [g, liveG]) root.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
  return {
    group: g,
    update(dt) { for (const c of cars) { c.t += c.v * dt; if (c.t > 190) c.t = -190; if (c.t < -190) c.t = 190; if (c.along) { c.m.position.x = c.r.x + c.lane; c.m.position.z = c.r.z + c.t; c.m.rotation.y = c.v > 0 ? 0 : Math.PI; } else { c.m.position.x = c.r.x + c.t; c.m.position.z = c.r.z + c.lane; c.m.rotation.y = c.v > 0 ? Math.PI / 2 : -Math.PI / 2; } } wheel.rotation.x += dt * 0.08; },
  };
}
