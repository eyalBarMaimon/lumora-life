// What you see from the balcony of a home in one of the seven neighborhoods: the street below, the neighbours' houses in the
// style of the neighborhood, its trees, and the sea, the flower fields, the clouds, the sunset or the rainbow behind them.
// Built in the interior's local frame, the balcony looks towards -x (like cityview.js).
import * as THREE from 'three';
import { toon, basic } from './mats.js';
import * as F from './furniture.js';
import { PROPS } from './props.js';
import { HOODS } from './data.js';

const Y0 = -4.4, PI = Math.PI, P = F.P, RB = [0xff5c6c, 0xff9f45, 0xffd93d, 0x5fd068, 0x4d9bff, 0x9b6bff];
const LOOK = {
  gardens: { ground: 0x8fdc78, road: 0xffd9e8, edge: 0xff7ab8, roofs: [0xff8fb8, 0xb18cff, 0xff9f7a], roof: 'cone', tree: 'cherry', sky: ['#4aa8ff', '#bfe6ff', '#ffe1f0'] },
  eden: { ground: 0x9fdd8c, road: 0xe8d6ae, edge: 0x2fb573, roofs: [0xe0b767, 0xd6a950], roof: 'cone', tree: 'palm', sky: ['#2fa8ff', '#a9ecff', '#fff3cf'] },
  dreams: { ground: 0xf6dfa6, road: 0xf3dfb4, edge: 0x3fb8e8, roofs: [0x3fa8e8, 0xff7f7f, 0x2fc0c8], roof: 'cone', tree: 'palm', sky: ['#38a4ff', '#a8e4ff', '#e6fbff'] },
  clouds: { ground: 0xe4f4ff, road: 0xf7fbff, edge: 0xa9c8ff, roofs: [0x9fd0ff, 0xffb8e0, 0xc3b0ff], roof: 'dome', tree: 'cherry', sky: ['#6fb4ff', '#cfe9ff', '#ffffff'] },
  sunset: { ground: 0xf3c98f, road: 0xffc79c, edge: 0xff7a45, roofs: [0xff7a45, 0xd97ab8], roof: 'flat', tree: 'palm', sky: ['#7a5bc8', '#ff8f8a', '#ffd98a'] },
  rainbow: { ground: 0x9be58a, road: 0xefe8ff, edge: 0xa45bff, roofs: RB, roof: 'cone', tree: 'tree', sky: ['#4aa8ff', '#b8e4ff', '#fff0fb'] },
  village: { ground: 0xa9d873, road: 0xd8bd92, edge: 0x9a6a3c, roofs: [0xb5653a, 0x8a6a4a, 0xc0703f], roof: 'cone', tree: 'tree', sky: ['#58b0ff', '#c6e8ff', '#fff2d8'] },
};
export function buildHoodView(parent, liveG, W, D, hood) {
  const S = LOOK[hood], hd = HOODS.find((q) => q.id === hood), g = new THREE.Group(); parent.add(g); let seed = 91; const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const flat = (w, d, m, x, y, z) => P(g, new THREE.PlaneGeometry(w, d).rotateX(-PI / 2), m, x, y, z), ticks = [], put = (kind, x, z, s = 1, o) => { const q = PROPS[kind](o); q.position.set(x, Y0, z); q.scale.setScalar(s); q.rotation.y = rnd() * 6; g.add(q); };
  flat(400, 400, S.ground, -120, Y0, 0); P(g, F.BX(W + 0.6, -Y0, D + 0.6), hd.colors[1], 0, Y0 / 2 - 0.15, 0);
  flat(7, 300, S.road, -26, Y0 + 0.03, 0); for (const s of [-1, 1]) flat(0.35, 300, S.edge, -26 + s * 3.4, Y0 + 0.05, 0); if (hood === 'rainbow') RB.forEach((c, i) => flat(1.15, 300, c, -26 + (i - 2.5) * 1.15, Y0 + 0.04, 0));
  const glass = toon(0xa9e2ff, { emissive: 0xffd98a, emissiveIntensity: 0.15 }), size = hd.size;
  const house = (x, z, i) => { const q = new THREE.Group(), [w, d, h] = size, c = hd.colors[i % 6], r = S.roofs[i % S.roofs.length]; q.position.set(x, Y0, z); q.rotation.y = PI / 2; P(q, F.BX(w, h, d), c, 0, h / 2, 0);
    if (S.roof === 'cone') P(q, new THREE.ConeGeometry(Math.SQRT1_2, 1, 4).rotateY(PI / 4), r, 0, h + 2.1, 0).scale.set(w + 1.6, 4.2, d + 1.6); else if (S.roof === 'dome') { P(q, new THREE.SphereGeometry(4, 24, 14, 0, PI * 2, 0, PI / 2), r, 0, h, 0).scale.y = 1.15; for (const [a, b] of [[-1, 1], [1, 1], [0, 1]]) P(q, F.SP(1.3, 12), 0xffffff, a * w / 2, h, b * d / 2); } else { for (let k = 0; k < 3; k++) P(q, F.BX(w + 0.1, 0.8, d + 0.1), [0xffe08a, 0xffb46b, 0xd97ab8][k], 0, h - 0.4 - k * 0.8, 0); P(q, F.BX(w + 0.4, 0.4, d + 0.4), 0xffffff, 0, h + 0.1, 0); }
    P(q, F.BX(1.9, 2.7, 0.2), 0xffffff, 0, 1.35, d / 2 + 0.03); P(q, F.BX(1.5, 2.4, 0.24), r, 0, 1.2, d / 2 + 0.05); for (const y of h > 5.5 ? [2, h - 1.6] : [2]) for (const s of [-1, 1]) { P(q, F.BX(2, 1.8, 0.16), 0xffffff, s * w * 0.3, y, d / 2 + 0.03); P(q, F.BX(1.65, 1.45, 0.22), glass, s * w * 0.3, y, d / 2 + 0.05); P(q, F.BX(0.08, 1.45, 0.26), 0xffffff, s * w * 0.3, y, d / 2 + 0.05); } g.add(q); };
  let n = 0; for (const x of [-42, -78]) for (let z = -66; z <= 66; z += 22) if (!(x < -50 && ['dreams', 'sunset'].includes(hood))) house(x - (x < -50 ? rnd() * 8 : 0), z + (x < -50 ? 9 : 0), n++);
  for (let z = -80; z <= 80; z += 11) { put(S.tree, -34 + rnd(), z + 5.5, 0.8 + rnd() * 0.3); put('lamp', -21.5, z, 1); } for (let i = 0; i < 26; i++) put('flower', -16 - rnd() * 4, -30 + i * 2.4, 1.6 + rnd(), { c: [0xff5d8f, 0xffd34e, 0xffffff][i % 3] });
  if (hood === 'gardens') for (let r = 0; r < 7; r++) flat(3.4, 260, [0xff5d8f, 0xffd34e, 0xb18cff, 0xffffff][r % 4], -100 - r * 6, Y0 + 0.4, 0);
  if (['dreams', 'sunset', 'eden'].includes(hood)) { flat(260, 400, toon(0x23bfe0), hood === 'eden' ? -250 : -190, Y0 + 0.12, 0); for (let i = 0; i < 3; i++) { const b = PROPS.boat({ c: [0xff5c7a, 0xffd34e, 0x7c5cff][i] }); b.scale.setScalar(2); liveG.add(b); const x = -136 - i * 24, y = Y0 + 0.2; ticks.push((t) => { b.position.set(x, y + Math.sin(t + i) * 0.2, ((t * (1.5 + i * 0.6) + i * 70) % 220) - 110); }); } }
  if (hood === 'sunset') for (const [r, c, o, k] of [[46, 0xffa05a, 0.4, 0], [30, 0xffd36b, 0.95, 1], [26, 0xffe9a8, 1, 2]]) { const m = P(g, new THREE.CircleGeometry(r, 48).rotateY(PI / 2), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, fog: false }), -270 + k, Y0 + 20, 0); void m; }
  if (hood === 'rainbow') RB.forEach((c, i) => P(g, new THREE.TorusGeometry(58 - i * 3, 1.6, 8, 60, PI).rotateY(PI / 2), basic(c), -130, Y0 - 4, 0)); if (hood === 'clouds') for (let i = 0; i < 40; i++) P(g, F.SP(1, 12), basic(0xffffff), -96 - rnd() * 60, Y0 - 1 + rnd() * 3, -100 + i * 5).scale.set(6, 3.5, 6);
  if (hood === 'village') { P(g, F.CY(3, 4.4, 14, 18), 0xfff3dc, -104, Y0 + 7, 14); P(g, new THREE.ConeGeometry(3.8, 4, 18), 0xb5653a, -104, Y0 + 16, 14); const v = new THREE.Group(); v.position.set(-99.6, Y0 + 13, 14); v.rotation.y = PI / 2; const w = new THREE.Group(); v.add(w); for (let i = 0; i < 4; i++) { const b = new THREE.Group(); P(b, F.BX(2, 8, 0.1), 0xfff9ee, 1, 5, 0); P(b, F.BX(0.3, 9.4, 0.2), 0x8a5a35, 0, 4.7, 0); b.rotation.z = i * PI / 2; w.add(b); } liveG.add(v); ticks.push((t) => { w.rotation.z = t * 0.5; }); }
  // little cars drive up and down the street
  for (let i = 0; i < 5; i++) { const car = P(liveG, F.RB(1.8, 1.1, 3.6, 0.3), [0xff7aa2, 0xffd34e, 0x6ec6ff, 0x8be0b0, 0xb69cff][i], 0, Y0 + 0.8, 0); P(car, F.RB(1.5, 0.7, 1.9, 0.25), 0xe6f6ff, 0, 0.75, -0.1); for (const a of [-1, 1]) for (const b of [-1, 1]) P(car, F.CY(0.36, 0.36, 0.25, 14), 0x2b2b33, a * 0.9, -0.42, b * 1.1, 0, 0, PI / 2); const dir = i % 2 ? 1 : -1; ticks.push((t) => { car.position.z = ((((t * (5 + i) + i * 61) % 280) + 280) % 280 - 140) * dir; car.position.x = -26 + dir * 1.7; car.rotation.y = dir > 0 ? 0 : PI; }); }
  const c = document.createElement('canvas'); c.width = 16; c.height = 256; const x = c.getContext('2d'), gr = x.createLinearGradient(0, 0, 0, 140); S.sky.forEach((k, i) => gr.addColorStop(i / 2, k)); x.fillStyle = gr; x.fillRect(0, 0, 16, 256); const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(330, 24, 16), new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false, depthWrite: false, transparent: true })); dome.position.x = -60; dome.renderOrder = -1; dome.userData.keep = true; g.add(dome);
  for (let i = 0; i < 12; i++) for (let k = 0; k < 4; k++) P(g, F.SP(1, 10), basic(0xffffff), -150 - rnd() * 70 , 50 + (i % 4) * 14 + rnd() * 3, -170 + i * 30 + k * 6).scale.set(7, 4.5, 6);
  // it is bright outside: the room's soft light alone would make the street look grey
  const sunny = new Map(), lit = (m) => { if (!m.emissive || m.map) return m; if (!sunny.has(m)) { const q = m.clone(); q.emissive.copy(m.color).multiplyScalar(0.34); q.emissiveIntensity = 1; sunny.set(m, q); } return sunny.get(m); };
  for (const r of [g, liveG]) r.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; o.material = lit(o.material); } }); let t = 0;
  return { group: g, update(dt) { t += dt; for (const f of ticks) f(t); } };
}
