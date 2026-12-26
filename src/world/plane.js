// The Lumora Air jet: one big friendly passenger plane, used at the gates, on the runway and in the air. Nose points to +z.
import * as THREE from 'three';
import { P, RB, BX, CY, SP } from './furniture.js';
import { toon, textTexture } from './mats.js';
const PI = Math.PI;
export const PLANE = { len: 40, r: 3.3, floor: -1.25 };

export function buildPlane({ a = 0x7c5cff, b = 0xff8fd8, gear = true } = {}) {
  const g = new THREE.Group(), white = toon(0xffffff), belly = toon(0xdfe6f5), glass = toon(0x4a78c8, { emissive: 0x274a8a, emissiveIntensity: 0.4 }), shield = toon(0x4a78c8, { emissive: 0x274a8a, emissiveIntensity: 0.4, side: THREE.DoubleSide });
  const prof = [[0.02, 20.6], [0.9, 20.2], [1.8, 19.2], [2.6, 17.4], [3.1, 15.2], [3.3, 12.5], [3.3, -9], [3.0, -13], [2.2, -17], [1.2, -20.2], [0.35, -21.8], [0.02, -22]].map(([r, z]) => new THREE.Vector2(r, z));
  // the profile runs from the tail to the nose, so the skin faces outwards: solid from outside, see-through from the seats
  P(g, new THREE.LatheGeometry([...prof].reverse(), 36).rotateX(PI / 2), white);
  P(g, new THREE.LatheGeometry(prof.slice(3, 9).map((v) => new THREE.Vector2(v.x + 0.015, v.y)).reverse(), 18, PI * 0.72, PI * 0.56).rotateX(PI / 2).rotateZ(PI), belly);
  // the coloured line, the windows and the doors on both sides
  for (const s of [-1, 1]) {
    P(g, BX(0.06, 0.5, 26), a, s * 3.2, -0.72, 2); P(g, BX(0.06, 0.2, 26), b, s * 3.14, -1.15, 2);
    for (let i = 0; i < 20; i++) P(g, RB(0.08, 0.62, 0.44, 0.04), glass, s * 3.27, 0.42, 13 - i * 1.2).userData.win = true;
    for (const z of [14.6, -11.6]) { P(g, RB(0.1, 2.2, 1.3, 0.05), 0xe9eefb, s * 3.16, -0.05, z); P(g, RB(0.12, 0.4, 0.4, 0.04), glass, s * 3.18, 0.5, z).userData.win = true; }
  }
  // everything on the nose lies on the skin: panes over an arc of the body, the smile and the cheeks where a front view hits it
  const rAt = (z) => { for (let i = 1; i < prof.length; i++) if (z >= prof[i].y) { const a = prof[i - 1], b = prof[i]; return a.x + ((b.x - a.x) * (a.y - z)) / (a.y - b.y); } return 0; }, zAt = (r) => { for (let i = 1; i < 6; i++) if (r <= prof[i].x) { const a = prof[i - 1], b = prof[i]; return a.y - ((a.y - b.y) * (r - a.x)) / (b.x - a.x); } return 12.5; };
  for (const [a0, a1] of [[-1.12, -0.62], [-0.56, -0.03], [0.03, 0.56], [0.62, 1.12]]) { const m = new THREE.PlaneGeometry(1, 1, 8, 8), q = m.attributes.position; for (let i = 0; i < q.count; i++) { const th = a0 + (q.getX(i) + 0.5) * (a1 - a0), z = 17.3 + (0.5 - q.getY(i)) * 1.7, r = rAt(z) + 0.05; q.setXYZ(i, Math.sin(th) * r, Math.cos(th) * r, z); } m.computeVertexNormals(); P(g, m, shield, 0, 0, 0); }
  // smile under the nose
  { const on = (x, y) => new THREE.Vector3(x, y, zAt(Math.hypot(x, y)) + 0.03), pts = []; for (let i = 0; i <= 16; i++) { const u = (i / 16) * 2 - 1; pts.push(on(u * 1.05, -0.95 + u * u * 0.6)); } P(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 28, 0.09, 8), 0xff5c8a, 0, 0, 0); for (const s of [-1, 1]) { const p = on(s * 1.5, -0.3); P(g, SP(0.27, 16), 0xffb3cf, p.x, p.y, p.z - 0.1); } }
  // wings, engines, tail
  const wing = (pts, t) => { const s = new THREE.Shape(); pts.forEach(([x, y], i) => s[i ? 'lineTo' : 'moveTo'](x, y)); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.12, bevelSegments: 2 }).rotateX(PI / 2); };
  for (const s of [-1, 1]) {
    P(g, wing([[s * 2.6, 5], [s * 18, -5.5], [s * 18, -8], [s * 2.6, -3.5]], 0.3), belly, 0, -1.3, 0); P(g, RB(0.25, 2.2, 2.2, 0.1), a, s * 18.1, -0.5, -6.8, 0, -0.3);
    P(g, wing([[s * 1.2, -15.5], [s * 7.2, -19.4], [s * 7.2, -20.8], [s * 1.2, -19]], 0.22), belly, 0, 0.9, 0);
    P(g, CY(1.12, 1.0, 3.6, 22), a, s * 7.4, -2.6, 1.2, 0, PI / 2); P(g, CY(0.92, 0.92, 0.1, 22), 0x2b2b3a, s * 7.4, -2.6, 3.02, 0, PI / 2); P(g, new THREE.TorusGeometry(1.05, 0.12, 8, 24), 0xffffff, s * 7.4, -2.6, 3.0); P(g, SP(0.3), b, s * 7.4, -2.6, 3.08); P(g, BX(0.3, 1.1, 2.4), belly, s * 7.4, -1.6, 0.4);
  }
  const fin = new THREE.Shape(); fin.moveTo(-13.5, 0); fin.lineTo(-19, 7); fin.lineTo(-21.6, 7); fin.lineTo(-20.6, 0); fin.closePath(); P(g, new THREE.ExtrudeGeometry(fin, { depth: 0.4, bevelEnabled: true, bevelSize: 0.1, bevelThickness: 0.1, bevelSegments: 2 }).translate(0, 0, -0.2).rotateY(-PI / 2), a, 0, 2.3, 0);
  for (const s of [-1, 1]) { const st = new THREE.Shape(); for (let i = 0; i < 10; i++) { const q = PI / 2 + (i / 10) * PI * 2, r = i % 2 ? 0.55 : 1.2; st[i ? 'lineTo' : 'moveTo'](Math.cos(q) * r, Math.sin(q) * r); } P(g, new THREE.ShapeGeometry(st), toon(0xffd34e, { side: THREE.DoubleSide, emissive: 0xffb000, emissiveIntensity: 0.4 }), s * 0.36, 6.2, -18.9, s * PI / 2); }
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.6), new THREE.MeshBasicMaterial({ map: textTexture('LUMORA AIR', { bg: 'rgba(255,255,255,0)', fg: '#5b3df5', font: 'bold 84px Rubik, Arial', w: 640, h: 114 }), transparent: true })); m.position.set(s * 3.13, 1.75, 6); m.rotation.y = s * PI / 2; m.rotation.x = 0; m.rotation.order = 'YXZ'; m.rotation.x = -0.42; m.userData.keep = true; g.add(m); }
  if (gear) for (const [x, z] of [[0, 15], [-2.6, -1.5], [2.6, -1.5]]) { P(g, CY(0.14, 0.14, 2.2, 8), 0x9aa3b5, x, -3.9, z); for (const s of [-1, 1]) P(g, CY(0.62, 0.62, 0.4, 18), 0x2b2b3a, x + s * 0.36, -4.75, z, 0, 0, PI / 2); }
  return g;   // stands on its wheels when lifted by 5.35 m
}
export const PLANE_Y = 5.37;
