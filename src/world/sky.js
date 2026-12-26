// Sun, moon, sky colors, day/night lighting and weather particles (rain / snow / storm).
import * as THREE from 'three';

const KEYS = [ // [time fraction, sky color, sun intensity, hemi intensity, fog]
  [0.0, 0x1a1d5a, 0.0, 0.6],    // nights are a deep friendly violet, never pitch black
  [0.22, 0x2b2e6e, 0.0, 0.62],
  [0.26, 0xff9e7a, 0.6, 0.85],   // sunrise
  [0.32, 0x7cc4ff, 1.8, 1.2],
  [0.5, 0x5fb4ff, 2.2, 1.35],
  [0.72, 0x7cc4ff, 1.8, 1.2],
  [0.78, 0xff8a65, 0.7, 0.85],   // sunset
  [0.83, 0x3a3480, 0.05, 0.65],
  [1.0, 0x1a1d5a, 0.0, 0.6],
];

export function createSky(scene, renderer) {
  const hemi = new THREE.HemisphereLight(0xffffff, 0xb59ce0, 1);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff2dd, 2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera; sc.left = -60; sc.right = 60; sc.top = 60; sc.bottom = -60; sc.near = 1; sc.far = 300;
  sun.shadow.bias = -0.002; sun.shadow.normalBias = 0.12;
  scene.add(sun, sun.target);
  const ambientNight = new THREE.AmbientLight(0x6070c0, 0);
  scene.add(ambientNight);

  scene.background = new THREE.Color(0x7cc8ff);
  scene.fog = new THREE.Fog(0x7cc8ff, 170, 470);

  // stars
  const starGeo = new THREE.BufferGeometry();
  const sp = [];
  for (let i = 0; i < 900; i++) { const a = Math.random() * Math.PI * 2, b = Math.random() * Math.PI * 0.45; sp.push(Math.cos(a) * Math.cos(b) * 380, Math.sin(b) * 380 + 20, Math.sin(a) * Math.cos(b) * 380); }
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  const starMat = new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0, fog: false });
  const stars = new THREE.Points(starGeo, starMat); scene.add(stars);
  const moon = new THREE.Mesh(new THREE.SphereGeometry(8, 16, 12), new THREE.MeshBasicMaterial({ color: 0xfff7d6, fog: false }));
  const sunBall = new THREE.Mesh(new THREE.SphereGeometry(10, 16, 12), new THREE.MeshBasicMaterial({ color: 0xfff1a8, fog: false }));
  scene.add(moon, sunBall);

  // clouds
  const clouds = new THREE.Group(); scene.add(clouds);
  const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true, transparent: true, opacity: 0.95, fog: false, toneMapped: false }), DAYC = new THREE.Color(2.6, 2.6, 2.6), WET = new THREE.Color(0xa9b4c8), NIGHTC = new THREE.Color(0x3a4272);
  // five shapes, each one soft puffs on a flat base: white on top, a cool shade underneath
  const puff = new THREE.IcosahedronGeometry(1, 4), shapes = Array.from({ length: 5 }, (_, j) => { const n = 6 + (j % 3), pos = [], col = [], P0 = puff.attributes.position, lo = new THREE.Color(0xc3d3f2), hi = new THREE.Color(0xffffff), c = new THREE.Color();
    for (let k = 0; k < n; k++) { const e = 1 - Math.abs(k / (n - 1) - 0.5) * 1.5, r = 2.4 + e * 4.6 + Math.random() * 1.4, X = (k - (n - 1) / 2) * 4.3, Z = (Math.random() - 0.5) * 5; for (let i = 0; i < P0.count; i++) { const y = Math.max(P0.getY(i), -0.32) * r * 0.9 + r * 0.28; pos.push(P0.getX(i) * r * 1.15 + X, y, P0.getZ(i) * r + Z); c.copy(lo).lerp(hi, THREE.MathUtils.smoothstep(y, -1, 4.6)); col.push(c.r, c.g, c.b); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g; });
  for (let i = 0; i < 22; i++) {
    const c = new THREE.Mesh(shapes[i % 5], cloudMat); c.scale.setScalar(0.8 + Math.random() * 0.7); c.rotation.y = (Math.random() - 0.5) * 0.9;
    c.position.set(Math.random() * 600 - 300, 70 + Math.random() * 25, Math.random() * 600 - 300);
    clouds.add(c);
  }

  // precipitation
  const N = 3000;
  const pGeo = new THREE.BufferGeometry();
  const pPos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { pPos[i * 3] = Math.random() * 80 - 40; pPos[i * 3 + 1] = Math.random() * 40; pPos[i * 3 + 2] = Math.random() * 80 - 40; }
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  const rainMat = new THREE.PointsMaterial({ color: 0xaad4ff, size: 0.18, transparent: true, opacity: 0.7 });
  const snowMat = new THREE.PointsMaterial({ color: 0xffffff, size: 0.35, transparent: true, opacity: 0.95 });
  const precip = new THREE.Points(pGeo, rainMat); precip.visible = false; precip.frustumCulled = false; scene.add(precip);
  let flash = 0;

  const ca = new THREE.Color(), cb = new THREE.Color();
  let weather = 'sunny';
  let nightF = 0;

  function update(dt, frac, focus, w, region, pal = null) {   // pal = the look of a region's sky
    if (pal?.frac !== undefined) frac = pal.frac; if (pal?.weather !== undefined) w = pal.weather;
    weather = w;
    // interpolate sky keys
    let i = 0; while (i < KEYS.length - 2 && frac > KEYS[i + 1][0]) i++;
    const [f0, c0, s0, h0] = KEYS[i]; const [f1, c1, s1, h1] = KEYS[i + 1];
    const k = (frac - f0) / (f1 - f0 || 1);
    ca.setHex(c0).lerp(cb.setHex(c1), k);
    let sunI = s0 + (s1 - s0) * k, hemiI = h0 + (h1 - h0) * k;
    const overcast = w === 'cloudy' ? 0.35 : w === 'rain' || w === 'snow' ? 0.55 : w === 'storm' ? 0.75 : 0;
    ca.lerp(cb.setHex(0x8a94a6), overcast * 0.8 * Math.min(1, sunI));
    sunI *= 1 - overcast * 0.75; hemiI *= 1 - overcast * 0.3;
    if (flash > 0) { flash -= dt; hemiI += flash * 4; }
    if (w === 'storm' && Math.random() < dt * 0.15) flash = 0.25;
    scene.background.copy(ca); scene.fog.color.copy(ca);
    scene.fog.near = w === 'rain' || w === 'storm' || w === 'snow' ? 60 : 140;
    scene.fog.far = w === 'rain' || w === 'storm' || w === 'snow' ? 300 : 420; // (the underwater view overrides both per frame)
    if (pal) {
      if (pal.sky !== undefined) { const dk = pal.fixed ? 1 : 0.25 + 0.75 * Math.min(1, sunI / 1.6); ca.lerp(cb.setHex(pal.sky).multiplyScalar(dk), pal.k ?? 0.6); scene.background.copy(ca); scene.fog.color.copy(ca); }
      if (pal.fog) { scene.fog.near = pal.fog[0]; scene.fog.far = pal.fog[1]; }
      sunI = Math.max(pal.minSun || 0, sunI * (pal.sun ?? 1)); hemiI = Math.max(pal.minHemi || 0, hemiI * (pal.hemi ?? 1));
    }
    if (focus.indoor) { sunI *= 0.45; hemiI = Math.min(hemiI, 0.75); }   // indoors the room lights do the work (no washed-out interiors)
    sun.intensity = sunI; hemi.intensity = hemiI;
    nightF = Math.max(0, Math.min(1, 1 - (sunI / 1.6))); if (pal?.night !== undefined) nightF = pal.night;
    ambientNight.intensity = nightF * 0.8;
    // sun arc: rises east (+x), sets west (-x)
    const ang = (frac - 0.25) * Math.PI * 2;
    const dir = new THREE.Vector3(Math.cos(ang), Math.sin(ang), 0.35).normalize();
    sun.position.set(focus.x + dir.x * 120, Math.max(10, dir.y * 120), focus.z + dir.z * 120);
    sun.target.position.set(focus.x, 0, focus.z);
    sun.color.setHex(frac < 0.3 || frac > 0.72 ? 0xffc29a : 0xfff2dd);
    sunBall.position.set(focus.x + dir.x * 330, dir.y * 330, focus.z + 100);
    sunBall.visible = dir.y > -0.05 && overcast < 0.5;
    moon.position.set(focus.x - dir.x * 330, -dir.y * 330, focus.z + 100);
    moon.visible = dir.y < 0.1;
    stars.position.set(focus.x, 0, focus.z);
    starMat.opacity = Math.max(0, nightF - 0.3) * (1 - overcast);
    clouds.children.forEach((c) => { c.position.x += dt * 2; const o = c.position.x - focus.x; if (o > 320 || o < -320) c.position.x = focus.x - 320 + ((((o + 320) % 640) + 640) % 640); });
    cloudMat.color.copy(DAYC).lerp(WET, Math.min(1, overcast * 1.5)).lerp(NIGHTC, nightF); cloudMat.opacity = 0.93;
    clouds.visible = !(pal && pal.clouds === false); if (pal?.stars) starMat.opacity = Math.max(starMat.opacity, pal.stars); if (pal?.noSun) { sunBall.visible = moon.visible = false; }
    // precipitation around the focus; snow only in suitable areas (woods / north), rain elsewhere
    let p = w === 'rain' || w === 'storm' ? 'rain' : w === 'snow' ? (region === 'nature' || focus.z < -120 ? 'snow' : 'rain') : null;
    if (focus.indoor) p = null;
    p = null;   // falling particles disabled: the point sprites read as hail / ice cubes. Weather shows through sky, light and fog.
    precip.visible = !!p;
    if (p) {
      precip.material = p === 'snow' ? snowMat : rainMat;
      const speed = p === 'snow' ? 4 : w === 'storm' ? 45 : 30;
      const arr = pGeo.attributes.position.array;
      for (let j = 0; j < N; j++) {
        arr[j * 3 + 1] -= speed * dt;
        if (p === 'snow') arr[j * 3] += Math.sin(j + arr[j * 3 + 1]) * dt * 0.5;
        if (arr[j * 3 + 1] < 0) arr[j * 3 + 1] = 40;
      }
      pGeo.attributes.position.needsUpdate = true;
      precip.position.set(focus.x, 0, focus.z);
    }
    return nightF;
  }
  return { update, get night() { return nightF; }, sun, hemi };
}
