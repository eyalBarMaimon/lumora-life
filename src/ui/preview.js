// Small rotating 3D character preview used by the creator, wardrobe and shops.
import * as THREE from 'three';
import { buildCharacter } from '../world/character.js';

export function createPreview(container, look, { w = 260, h = 320 } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio));
  renderer.setSize(w, h);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.append(renderer.domElement);
  renderer.domElement.classList.add('preview-canvas');
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffffff, 0xb8a8ff, 2.2));
  const dl = new THREE.DirectionalLight(0xffffff, 1.5); dl.position.set(3, 5, 4); scene.add(dl);
  const cam = new THREE.PerspectiveCamera(32, w / h, 0.1, 50);
  cam.position.set(0, 2.1, 7.2); cam.lookAt(0, 1.4, 0);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 0.1, 32), new THREE.MeshToonMaterial({ color: 0xe9e2ff }));
  disc.position.y = -0.05; scene.add(disc);
  let ch = buildCharacter(look);
  scene.add(ch.root);
  let rot = 0.4, drag = false, lx = 0, alive = true;
  const el = renderer.domElement;
  el.addEventListener('pointerdown', (e) => { drag = true; lx = e.clientX; });
  window.addEventListener('pointerup', () => (drag = false));
  el.addEventListener('pointermove', (e) => { if (drag) { rot += (e.clientX - lx) * 0.01; lx = e.clientX; } });
  let last = performance.now();
  (function loop() {
    if (!alive) return;
    const now = performance.now(); const dt = (now - last) / 1000; last = now;
    if (!drag) rot += dt * 0.5;
    ch.root.rotation.y = rot;
    ch.animate(dt, 0);
    renderer.render(scene, cam);
    requestAnimationFrame(loop);
  })();
  return {
    setLook(l) { ch.setLook(l); },
    wave() { ch.wave = 1.2; },
    dispose() { alive = false; renderer.dispose(); renderer.forceContextLoss?.(); el.remove(); },
  };
}
