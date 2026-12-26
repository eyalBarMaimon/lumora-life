// Prepares everything for the graphics card before it is seen: programs, shapes and pictures. Without this the game stops for a moment
// (sometimes for seconds) the first time that a new corner of the city comes into view.
import * as THREE from 'three';
import { Q } from '../world/mats.js';
import { lampCount } from '../world/lightrig.js';
const soon = (p, ms) => Promise.race([Promise.resolve(p).catch(() => {}), new Promise((r) => setTimeout(r, ms))]);
export function createWarmup({ renderer, scene, camera, rig }) {
  const keep = [], names = () => renderer.info.programs.length;
  const self = {
    covered: false, names,   // true = the screen is covered and nothing has to be drawn
    // the programs of everything under root, in the light of this place
    programs: (root, ms = 6000) => soon(renderer.compileAsync(root, camera, root === scene ? null : scene), ms),
    // the first real picture of everything, very small, while the screen is covered: sends shapes and textures to the graphics card
    // all = also what is hidden now because it is far away (whole areas wait like this), otherwise it is sent in the middle of a walk
    picture(root = scene, all = false) {
      const shown = []; if (all) root.traverse((o) => { if (o.visible || o.isLight) return; let lit = false; o.traverse((q) => { lit ||= !!q.isLight; }); if (!lit) { o.visible = true; shown.push(o); } });   // hidden lamps stay off: a different number of lamps means new programs for everything
      const off = []; root.traverseVisible((o) => { if (o.frustumCulled && (o.isMesh || o.isPoints || o.isSprite)) { o.frustumCulled = false; off.push(o); } }); const s = renderer.getSize(new THREE.Vector2());
      try { renderer.setViewport(0, 0, 8, 8); renderer.shadowMap.needsUpdate = true; renderer.render(scene, camera); } finally { renderer.setViewport(0, 0, s.x, s.y); for (const o of off) o.frustumCulled = true; for (const o of shown) o.visible = false; }
    },
    // the same materials in the light of a room: one small copy of every kind, so that the first door opens at once
    async rooms(ms = 8000) {
      const twin = new THREE.Scene(), seen = new Set(), n = lampCount(true); if (n === lampCount(false)) return; twin.fog = scene.fog; twin.environment = scene.environment;
      for (let i = 0; i < n; i++) twin.add(new THREE.PointLight(0xffffff, 1, 10, 1.6)); scene.traverseVisible((o) => { if (o.isLight && !o.isPointLight) { const l = o.clone(); twin.add(l); if (l.target) twin.add(l.target); } });
      scene.traverse((o) => { if (!o.isMesh || Array.isArray(o.material)) return; const m = o.material; if (m.isShaderMaterial || m.isMeshBasicMaterial || m.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile) return; const k = renderer.properties.get(m).currentProgram?.cacheKey; if (!k || seen.has(k)) return; seen.add(k); const c = o.clone(false); c.material = m.clone(); keep.push(c.material); twin.add(c); });
      await soon(renderer.compileAsync(twin, camera), ms); self.twin = twin;
    },
    // a room or a world was just built behind a covered screen: get it ready and only then show it
    async place(root, pos, indoor) { self.covered = true; try { rig.update(0, pos, indoor); scene.updateMatrixWorld(); await self.programs(root, 5000); if (Q.level !== 'low') self.picture(root); } finally { self.covered = false; } },
  };
  return self;
}
