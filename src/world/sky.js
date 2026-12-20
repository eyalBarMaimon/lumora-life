// Sun, moon, sky colors, day/night lighting and weather particles (rain / snow / storm).
import * as THREE from 'three';

const KEYS = [ // [time fraction, sky color, sun intensity, hemi intensity, fog]
  [0.0, 0x0b1030, 0.0, 0.35],
  [0.22, 0x1d2350, 0.0, 0.4],
  [0.26, 0xff9e7a, 0.5, 0.6],   // sunrise
  [0.32, 0x8fd3ff, 1.6, 0.9],
  [0.5, 0x7cc8ff, 2.0, 1.0],
  [0.72, 0x8fd3ff, 1.6, 0.9],
  [0.78, 0xff8a65, 0.6, 0.6],   // sunset
  [0.83, 0x2a2a5e, 0.05, 0.42],
  [1.0, 0x0b1030, 0.0, 0.35],
];

export function createSky(scene, renderer) {
  const hemi = new THREE.HemisphereLight(0xffffff, 0x88aa77, 1);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff2dd, 2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera; sc.left = -60; sc.right = 60; sc.top = 60; sc.bottom = -60; sc.near = 1; sc.far = 300;
  sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.05;
  scene.add(sun, sun.target);
  const ambientNight = new THREE.AmbientLight(0x6070c0, 0);
  scene.add(ambientNight);

  scene.background = new THREE.Color(0x7cc8ff);
  scene.fog = new THREE.Fog(0x7cc8ff, 140, 420);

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
  const cloudMat = new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 });
  for (let i = 0; i < 26; i++) {
    const c = new THREE.Group();
    for (let k = 0; k < 4; k++) { const s = new THREE.Mesh(new THREE.SphereGeometry(4 + Math.random() * 3, 8, 6), cloudMat); s.position.set(k * 5 - 7, Math.random() * 2, Math.random() * 3); c.add(s); }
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

  function update(dt, frac, focus, w, region) {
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
    sun.intensity = sunI; hemi.intensity = hemiI;
    nightF = Math.max(0, Math.min(1, 1 - (sunI / 1.6)));
    ambientNight.intensity = nightF * 0.5;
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
    clouds.children.forEach((c) => { c.position.x += dt * 2; if (c.position.x > focus.x + 320) c.position.x = focus.x - 320; });
    cloudMat.color.setHex(overcast > 0.4 ? 0x9aa3b2 : 0xffffff);
    cloudMat.opacity = 0.6 + overcast * 0.4;
    clouds.visible = true;
    // precipitation around the focus; snow only in suitable areas (woods / north), rain elsewhere
    let p = w === 'rain' || w === 'storm' ? 'rain' : w === 'snow' ? (region === 'nature' || focus.z < -120 ? 'snow' : 'rain') : null;
    if (focus.indoor) p = null;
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
