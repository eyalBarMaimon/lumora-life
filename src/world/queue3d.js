// Queue lanes: chrome posts with a coloured belt between them, and small standing signs that name the next station.
// const q = queueMaze(K); q.rope([[x, z], [x, z], ...], colour); q.sign(1, name, x, z, ry, colour, icon); q.done();
import * as THREE from 'three';
import * as F from './furniture.js';
import { toon } from './mats.js';
import { tx } from './kit.js';
const POST = new THREE.LatheGeometry([[0, 0], [0.19, 0], [0.19, 0.025], [0.06, 0.06], [0.034, 0.09], [0.034, 0.9], [0.055, 0.92], [0.055, 1.02], [0.03, 1.04], [0, 1.04]].map(([a, b]) => new THREE.Vector2(a, b)), 16), BELT = new THREE.BoxGeometry(1, 0.07, 0.014);
export function queueMaze(K) {
  const posts = new Map(), belts = [], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), C = new THREE.Color();
  return {
    rope(pts, colour) {
      for (let i = 1; i < pts.length; i++) {
        const [x1, z1] = pts[i - 1], [x2, z2] = pts[i], len = Math.hypot(x2 - x1, z2 - z1), n = Math.max(1, Math.round(len / 2.2)); let last = null;
        for (let k = 0; k <= n; k++) { const x = x1 + ((x2 - x1) * k) / n, z = z1 + ((z2 - z1) * k) / n; posts.set(`${x.toFixed(1)},${z.toFixed(1)}`, [x, z]); if (last) belts.push({ x: (x + last[0]) / 2, z: (z + last[1]) / 2, l: len / n - 0.07, a: -Math.atan2(z2 - z1, x2 - x1), colour }); last = [x, z]; }
        K.box(Math.min(x1, x2) - 0.1, Math.max(x1, x2) + 0.1, Math.min(z1, z2) - 0.1, Math.max(z1, z2) + 0.1);
      }
    },
    sign(n, name, x, z, ry, colour, icon) {
      const g = new THREE.Group(), P = F.P; P(g, F.CY(0.24, 0.28, 0.05, 20), 0x3b3552, 0, 0.025, 0); P(g, F.CY(0.035, 0.035, 1.7, 10), 0xd9deea, 0, 0.88, 0); P(g, F.RB(1.98, 0.66, 0.06, 0.03), 0xe6def5, 0, 1.92, 0); K.put(g, x, z, ry, { c: 0.25 });
      K.sign(tx(`${n}  ${name.en}`, `${n}  ${name.he}`), x + Math.sin(ry) * 0.045, 1.92, z + Math.cos(ry) * 0.045, ry, 1.84, { icon, bg: '#' + new THREE.Color(colour).getHexString(), fg: '#ffffff', both: false, ratio: 3.5 });
    },
    done() {
      const list = [...posts.values()], a = new THREE.InstancedMesh(POST, toon(0xdfe4ef), list.length), b = new THREE.InstancedMesh(BELT, toon(0xffffff), belts.length); a.castShadow = true;
      list.forEach(([x, z], i) => a.setMatrixAt(i, M.makeTranslation(x, 0.09, z))); belts.forEach((q, i) => { b.setMatrixAt(i, M.compose(new THREE.Vector3(q.x, 1.06, q.z), Q.setFromAxisAngle(Y, q.a), new THREE.Vector3(q.l, 1, 1))); b.setColorAt(i, C.set(q.colour)); }); a.frustumCulled = b.frustumCulled = false; K.add(a); K.add(b);
    },
  };
}
