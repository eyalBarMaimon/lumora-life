// The yellow Lumora taxi with a real cabin: open windows, seats, a steering wheel and room for a driver and a passenger.
import * as THREE from 'three';
import * as F from './furniture.js';
import { toon, basic, createBatch } from './mats.js';
const P = F.P, PI = Math.PI;
export const TAXI = { w: 1.02, l: 2.3, seat: [-0.42, -0.62], driver: [0.42, 0.35] };
let model = null;
export function taxiModel() {
  if (!model) {
    const g = new THREE.Group(), Y = toon(0xffc91f, { roughness: 0.32, metalness: 0.15 }), D = 0x24242c, W = 0xffffff, gl = toon(0xbfe8ff, { transparent: true, opacity: 0.25, depthWrite: false });
    P(g, F.RB(2.04, 0.5, 4.5, 0.2), Y, 0, 0.55, 0); P(g, F.RB(1.96, 0.36, 1.35, 0.16), Y, 0, 0.86, 1.52); P(g, F.RB(1.96, 0.36, 0.95, 0.16), Y, 0, 0.86, -1.72); for (const s of [-1, 1]) { P(g, F.RB(0.12, 0.36, 2.4, 0.05), Y, s * 0.96, 0.88, -0.15); for (let i = 0; i < 16; i++) for (const r of [0, 1]) P(g, F.BX(0.02, 0.09, 0.14), (i + r) % 2 ? D : W, s * 1.025, 0.7 + r * 0.09, -1.05 + i * 0.14); }
    P(g, F.BX(1.8, 0.05, 2.5), 0x4a4360, 0, 0.66, -0.1); P(g, F.RB(1.8, 0.1, 2.3, 0.05), Y, 0, 1.98, -0.25); for (const s of [-1, 1]) { P(g, F.CY(0.045, 0.045, 1.1, 8), Y, s * 0.88, 1.5, 0.98, 0, -0.42); P(g, F.CY(0.04, 0.04, 0.95, 8), D, s * 0.92, 1.5, -0.2); P(g, F.CY(0.05, 0.05, 1.05, 8), Y, s * 0.88, 1.5, -1.36, 0, 0.32); P(g, F.RB(0.14, 0.14, 0.24, 0.05), Y, s * 1.12, 1.12, 0.92); P(g, F.BX(0.12, 0.04, 0.2), D, s * 0.99, 0.95, -0.55); }
    P(g, F.BX(1.68, 0.98, 0.03), gl, 0, 1.5, 1.0, 0, -0.42); P(g, F.BX(1.68, 0.92, 0.03), gl, 0, 1.5, -1.38, 0, 0.32);
    for (const [x, z] of [[0.42, 0.25], [-0.42, 0.25]]) { P(g, F.RB(0.6, 0.16, 0.6, 0.06), 0x6b4bd8, x, 0.82, z); P(g, F.RB(0.6, 0.72, 0.14, 0.06), 0x6b4bd8, x, 1.2, z - 0.32, 0, -0.1); } P(g, F.RB(1.6, 0.16, 0.62, 0.06), 0x6b4bd8, 0, 0.82, -0.8); P(g, F.RB(1.6, 0.74, 0.14, 0.06), 0x6b4bd8, 0, 1.2, -1.14, 0, -0.12);
    P(g, F.RB(1.76, 0.24, 0.3, 0.08), D, 0, 1.0, 0.95); P(g, new THREE.TorusGeometry(0.17, 0.025, 8, 22), D, 0.42, 1.16, 0.72, 0, -0.5); P(g, F.BX(0.26, 0.14, 0.03), basic(0x6dffb0), 0, 1.16, 0.8);
    for (const s of [-1, 1]) { P(g, F.CY(0.15, 0.15, 0.08, 18), basic(0xfff4c2), s * 0.72, 0.82, 2.22, 0, PI / 2); P(g, F.RB(0.34, 0.14, 0.06, 0.03), basic(0xff3a4a), s * 0.72, 0.86, -2.21); for (const z of [1.42, -1.42]) { P(g, F.CY(0.38, 0.38, 0.26, 22), 0x1c1c22, s * 0.95, 0.38, z, 0, 0, PI / 2); P(g, F.CY(0.21, 0.21, 0.28, 14), 0xe4e8f0, s * 0.95, 0.38, z, 0, 0, PI / 2); } }
    P(g, F.RB(1.5, 0.2, 0.1, 0.05), D, 0, 0.5, 2.24); P(g, F.RB(1.9, 0.16, 0.16, 0.06), 0xdfe3ea, 0, 0.36, 2.22); P(g, F.RB(1.9, 0.16, 0.16, 0.06), 0xdfe3ea, 0, 0.36, -2.22); P(g, F.BX(0.5, 0.14, 0.03), W, 0, 0.55, -2.26);
    const c = document.createElement('canvas'); c.width = 256; c.height = 80; const x = c.getContext('2d'); x.fillStyle = '#fff3c4'; x.fillRect(0, 0, 256, 80); x.fillStyle = '#24242c'; x.font = 'bold 60px Rubik, Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('TAXI', 128, 44); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.userData.shared = true;
    P(g, F.RB(0.9, 0.28, 0.24, 0.06), D, 0, 2.14, -0.15); for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.23), new THREE.MeshBasicMaterial({ map: t })); m.position.set(0, 2.14, -0.15 + s * 0.125); if (s < 0) m.rotation.y = PI; g.add(m); }
    model = new THREE.Group(); const b = createBatch(1e6); b.addObject(g); b.build(model); model.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.geometry.userData.cached = true; } });
  }
  const m = model.clone(); m.userData.half = { w: TAXI.w, l: TAXI.l }; return m;
}
