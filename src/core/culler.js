// Leaves out what is too small to be seen: a flower pot 150 m away is less than a few pixels, but it costs the graphics card as much as a
// near one. Everything that never moves is checked a little at a time, so the check itself costs almost nothing.
import * as THREE from 'three';
import { Q } from '../world/mats.js';
const HIDE = 9, S = new THREE.Sphere(), M = new THREE.Matrix4();
export function createCuller(scene, camera) {
  let list = [], i = 0, n = 0, stamp = -1;
  const limit = () => ({ high: 0.0035, medium: 0.005, low: 0.008 })[Q.level] / Math.max(0.7, Q.far);
  const collect = () => {
    list = []; const walk = (o) => { if (o.isSkinnedMesh || o.isBone || o.isSprite || o.userData.noCull) return; if (o.isMesh && o.geometry?.attributes.position && o.frustumCulled && o.material && o.material.fog !== false) list.push(o); for (const c of o.children) walk(c); }; walk(scene); i = 0;
  };
  return {
    get size() { return list.length; }, get hidden() { return list.filter((o) => !o.layers.isEnabled(0)).length; },
    update() {
      if (++stamp % 600 === 0) collect(); const cam = camera.position, k = limit() * (camera.fov / 55); n = Math.min(list.length, Math.ceil(list.length / 14));
      for (let q = 0; q < n; q++) {
        const o = list[i = (i + 1) % list.length]; if (!o.parent) continue; const g = o.geometry; let size;
        if (o.isInstancedMesh) { if (!o.boundingSphere) continue; S.copy(o.boundingSphere).applyMatrix4(o.matrixWorld); if (!g.boundingSphere) continue; size = g.boundingSphere.radius * 1.6; const d = Math.max(0.1, S.center.distanceTo(cam) - S.radius); set(o, size / d > k); continue; }
        if (!g.boundingSphere) { if (!g.attributes.position.array) continue; g.computeBoundingSphere(); } S.copy(g.boundingSphere).applyMatrix4(o.matrixWorld); set(o, S.radius / Math.max(0.1, S.center.distanceTo(cam) - S.radius) > k * (o.layers.isEnabled(0) ? 0.9 : 1));
      }
    },
  };
  function set(o, on) { if (o.layers.isEnabled(0) !== on) { if (on) o.layers.enable(0); else { o.layers.enable(HIDE); o.layers.disable(0); } } }
}
// one big crowd of instances (all the trees of the city) becomes a group per piece of land, so that what is behind you is not drawn
export function splitInstances(im, cell = 80) {
  const cells = new Map(); for (let i = 0; i < im.count; i++) { im.getMatrixAt(i, M); const k = `${Math.floor(M.elements[12] / cell)},${Math.floor(M.elements[14] / cell)}`; if (!cells.has(k)) cells.set(k, []); cells.get(k).push(i); }
  const out = new THREE.Group(); out.name = im.name || 'scatter'; const c = new THREE.Color();
  for (const ids of cells.values()) { const p = new THREE.InstancedMesh(im.geometry, im.material, ids.length); ids.forEach((id, i) => { im.getMatrixAt(id, M); p.setMatrixAt(i, M); if (im.instanceColor) { im.getColorAt(id, c); p.setColorAt(i, c); } }); p.castShadow = im.castShadow; p.receiveShadow = im.receiveShadow; p.renderOrder = im.renderOrder; p.computeBoundingSphere(); p.matrixAutoUpdate = false; out.add(p); }
  im.dispose(); return out;
}
