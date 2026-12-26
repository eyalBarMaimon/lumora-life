// 3D character preview: drag to rotate 360°, drag up/down to tilt, wheel / pinch / buttons to zoom (full body ↔ face).
import * as THREE from 'three';
import { buildCharacter } from '../world/character.js';
import { h, icon } from './dom.js';

export function createPreview(container, look, { w = 260, h: hh = 320, controls = true, fill = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const el = renderer.domElement;
  el.classList.add('preview-canvas');
  const wrap = h('div', { class: 'preview-wrap' }, el);
  container.append(wrap);
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffffff, 0xb8a8ff, 1.9));
  const dl = new THREE.DirectionalLight(0xffffff, 1.9); dl.position.set(3, 5, 4); scene.add(dl);
  const rim = new THREE.DirectionalLight(0xc9b8ff, 1.2); rim.position.set(-3, 3, -4); scene.add(rim);
  const cam = new THREE.PerspectiveCamera(30, w / hh, 0.1, 50);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.8, 0.08, 40), new THREE.MeshStandardMaterial({ color: 0xe9e2ff, roughness: 0.6 }));
  disc.position.y = -0.04; scene.add(disc);
  const ch = buildCharacter(look, { noShadow: true });
  scene.add(ch.root);
  let W = w, H = hh;
  const size = () => {
    if (fill) { const r = wrap.getBoundingClientRect(); W = Math.max(160, r.width); H = Math.max(200, r.height); }
    renderer.setSize(W, H); cam.aspect = W / H; cam.updateProjectionMatrix();
  };
  size();
  const ro = fill && 'ResizeObserver' in window ? new ResizeObserver(size) : null; ro?.observe(wrap);
  // view state
  const v = { rot: 0.5, tilt: 0.12, zoom: 0, zoomT: 0, auto: true };
  const pointers = new Map(); let pinch = 0, idleT = 0;
  el.style.touchAction = 'none';
  el.addEventListener('pointerdown', (e) => { pointers.set(e.pointerId, { x: e.clientX, y: e.clientY }); el.setPointerCapture(e.pointerId); v.auto = false; idleT = 0; });
  const up = (e) => { pointers.delete(e.pointerId); pinch = 0; };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  el.addEventListener('pointermove', (e) => {
    const p = pointers.get(e.pointerId); if (!p) return;
    if (pointers.size >= 2) { const [a, b] = [...pointers.values()]; p.x = e.clientX; p.y = e.clientY; const d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch) v.zoomT = clamp(v.zoomT + (d - pinch) * 0.006, 0, 1); pinch = d; return; }
    v.rot += (e.clientX - p.x) * 0.012; v.tilt = clamp(v.tilt + (e.clientY - p.y) * 0.006, -0.35, 0.75);
    p.x = e.clientX; p.y = e.clientY;
  });
  el.addEventListener('wheel', (e) => { e.preventDefault(); v.zoomT = clamp(v.zoomT - e.deltaY * 0.0015, 0, 1); }, { passive: false });
  if (controls) {
    const bar = h('div', { class: 'pv-ctrl' },
      h('button', { title: '', onclick: () => { v.rot -= Math.PI / 4; v.auto = false; } }, icon('arrowLeft')),
      h('button', { onclick: () => { v.zoomT = v.zoomT > 0.5 ? 0 : 1; } }, icon('search')),
      h('button', { onclick: () => { v.zoomT = clamp(v.zoomT + 0.25, 0, 1); } }, icon('plus')),
      h('button', { onclick: () => { v.zoomT = clamp(v.zoomT - 0.25, 0, 1); } }, icon('minus')),
      h('button', { onclick: () => { v.rot += Math.PI / 4; v.auto = false; } }, icon('arrowRight')));
    wrap.append(bar);
  }
  let alive = true, last = performance.now();
  (function loop() {
    if (!alive) return;
    const now = performance.now(); const dt = Math.min(0.05, (now - last) / 1000); last = now;
    idleT += dt; if (!v.auto && idleT > 6 && pointers.size === 0) v.auto = true;
    // close to the face it stays in front and sways a little; from further away it turns all the way round
    if (v.auto && v.zoomT > 0.85) { const front = Math.round(v.rot / (Math.PI * 2)) * Math.PI * 2 + Math.sin(now / 1600) * 0.35; v.rot += (front - v.rot) * Math.min(1, dt * 5); } else if (v.auto) v.rot += dt * 0.45;
    v.zoom += (v.zoomT - v.zoom) * Math.min(1, dt * 8);
    // full body (dist 5.4, look at 0.92) -> face close-up (dist 1.75, look at 1.42, the height of the eyes)
    const dist = 5.4 - v.zoom * 3.65, ly = 0.92 + v.zoom * 0.5;
    cam.position.set(Math.sin(v.tilt * 0) * 0, ly + Math.sin(v.tilt) * dist, Math.cos(v.tilt) * dist);
    cam.lookAt(0, ly, 0);
    ch.root.rotation.y = v.rot;
    ch.animate(dt, 0);
    renderer.render(scene, cam);
    requestAnimationFrame(loop);
  })();
  return {
    setLook(l) { ch.setLook(l); },
    wave() { ch.wave = 1.2; },
    focusFace(on = true) { v.zoomT = typeof on === 'number' ? on : on ? 1 : 0; v.auto = true; v.rot = Math.round(v.rot / (Math.PI * 2)) * Math.PI * 2 + 0.3; },
    dispose() { alive = false; ro?.disconnect(); renderer.dispose(); renderer.forceContextLoss?.(); wrap.remove(); },
  };
}
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
