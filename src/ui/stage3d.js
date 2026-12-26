// A full screen 3D stage with its own renderer for the big games (bowling, the arcade): real materials, reflections of the room in
// everything shiny, soft shadows. While it is open the city behind it is not drawn.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { h, icon } from './dom.js';
import { L } from '../core/i18n.js';
import { st } from '../core/state.js';
import { Q, disposeTree } from '../world/mats.js';
import { screen } from '../core/quality.js';
import { isCachedGeo } from '../world/furniture.js';
import { tone } from '../game/work.js';

let gl = null, live = null, env = null, actx = null, sharp = 1;   // sharp: a weak graphics card draws fewer pixels, and the games remember it
export const stageOpen = () => live;
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k, ease = (k) => { k = clamp(k); return k * k * (3 - 2 * k); };
export const beep = (...a) => { if (st().settings.sound !== false) tone(...a); };
// a burst of noise: rolling, crashing, whooshing. f = colour of the noise, q = how narrow
export function noise(dur, vol, f = 900, q = 0.8, to = f, delay = 0) {
  if (st().settings.sound === false) return; try {
    actx ||= new (window.AudioContext || window.webkitAudioContext)(); const n = Math.ceil(actx.sampleRate * dur), b = actx.createBuffer(1, n, actx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const s = actx.createBufferSource(), fl = actx.createBiquadFilter(), g = actx.createGain(), t = actx.currentTime + delay; s.buffer = b; fl.type = 'bandpass'; fl.frequency.setValueAtTime(f, t); fl.frequency.exponentialRampToValueAtTime(Math.max(40, to), t + dur); fl.Q.value = q; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(0.03, dur * 0.2)); g.gain.exponentialRampToValueAtTime(0.0005, t + dur); s.connect(fl); fl.connect(g); g.connect(actx.destination); s.start(t); s.stop(t + dur);
  } catch { /* no sound */ }
}
export const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0, ...o });
export const neon = (color, k = 2.2) => new THREE.MeshStandardMaterial({ color: 0x000000, emissive: color, emissiveIntensity: k });
export function canvas(w, hh, draw, o = {}) { const c = document.createElement('canvas'); c.width = w; c.height = hh; const x = c.getContext('2d'); draw(x, w, hh); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (o.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...o.repeat); } t.redraw = (f) => { f(x, w, hh); t.needsUpdate = true; }; return t; }
// out of focus: the finished picture is made small and stretched again (blurring every shape on its own took half a minute)
export function soften(x, w, hh, k = 3) { const c = document.createElement('canvas'); c.width = Math.ceil(w / k / 1.5); c.height = Math.ceil(hh / k / 1.5); const q = c.getContext('2d'); q.imageSmoothingQuality = x.imageSmoothingQuality = 'high'; q.drawImage(x.canvas, 0, 0, c.width, c.height); x.drawImage(c, 0, 0, w, hh); }
export const mesh = (g, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = m.receiveShadow = true; g.add(m); return m; };

// openStage({cls, label, bg, fov, exposure, update(dt, t), onKey(e), onTap(e), onMove(e), onClose()}) -> {scene, cam, root, close, ...}
export function openStage(o) {
  if (live) return null;
  if (!gl) { gl = new THREE.WebGLRenderer({ antialias: Q.level !== 'low', powerPreference: 'high-performance' }); gl.outputColorSpace = THREE.SRGBColorSpace; gl.toneMapping = THREE.ACESFilmicToneMapping; gl.shadowMap.type = THREE.PCFShadowMap; const pm = new THREE.PMREMGenerator(gl); env = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose(); }
  gl.shadowMap.enabled = Q.level !== 'low'; gl.toneMappingExposure = o.exposure || 1;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(o.bg ?? 0x0b0620); scene.environment = env; scene.environmentIntensity = o.env ?? 0.5; const cam = new THREE.PerspectiveCamera(o.fov || 45, 1, 0.05, o.far || 120);
  let alive = true, last = performance.now(), t = 0, raf = 0, slow = 1, frames = 0, since = 0, bad = 0, held = false; const timers = [];
  const root = h('div', { class: `st3 ${o.cls || ''}`, role: 'dialog', 'aria-label': o.label }, h('div', { class: 'st3-view' }, gl.domElement), h('button', { class: 'st3-x', 'aria-label': L({ en: 'Close', he: 'סגירה' }), onclick: () => S.close() }, icon('close')));
  document.getElementById('ui').append(root); document.body.classList.add('st3-on');
  const size = () => { const w = root.clientWidth || innerWidth, hh = root.clientHeight || innerHeight; gl.setPixelRatio(Math.min(devicePixelRatio, Q.level === 'high' ? 1.75 : 1.25) * sharp); gl.setSize(w, hh); cam.aspect = w / hh; cam.updateProjectionMatrix(); S.wide = cam.aspect > 1; o.onSize?.(w, hh); };
  const key = (e) => { e.stopPropagation(); if (e.type === 'keydown' && e.code === 'Escape') return S.close(); o.onKey?.(e); };
  const S = {
    scene, cam, root, gl, wide: true, get alive() { return alive; }, get t() { return t; }, slow: (v) => { slow = v; }, later: (f, ms) => { timers.push(setTimeout(() => alive && f(), ms)); }, add: (...x) => root.append(...x),
    close() { if (!alive) return; alive = false; live = null; cancelAnimationFrame(raf); timers.forEach(clearTimeout); removeEventListener('resize', size); removeEventListener('keydown', key, true); removeEventListener('keyup', key, true); o.onClose?.(); disposeTree(scene, isCachedGeo); gl.renderLists.dispose(); root.remove(); document.body.classList.remove('st3-on'); },
  };
  live = S; addEventListener('resize', size); addEventListener('keydown', key, true); addEventListener('keyup', key, true); size();
  gl.domElement.onpointerdown = (e) => o.onTap?.(e); gl.domElement.onpointermove = (e) => o.onMove?.(e); gl.domElement.onpointerup = (e) => o.onUp?.(e);
  // fewer pixels when the pictures come too slowly
  const judge = (n) => { if (++frames < 45) return; const fps = 45000 / (n - since) * 60 / screen.hz; frames = 0; since = n; if (fps < 40 && ++bad > 1 && sharp > 0.6) { sharp = Math.max(0.6, sharp * 0.84); bad = 0; size(); } else if (fps >= 40) bad = 0; };
  const loop = (n) => { if (!alive) return; if (held) { last = since = n; frames = 0; raf = requestAnimationFrame(loop); return; } judge(n); const dt = Math.min(0.05, (n - last) / 1000) * slow; last = n; t += dt; try { o.update?.(dt, t); } catch (e) { console.error(e); S.close(); return; } if (alive) { gl.render(scene, cam); raf = requestAnimationFrame(loop); } };
  // everything is made ready for the graphics card before the first picture, so that nothing stops in the middle of a throw
  const wait = h('div', { class: 'st3-wait' }, h('i'), L({ en: 'Getting ready…', he: 'מתכוננים…' }));
  const prepare = () => Promise.race([gl.compileAsync(scene, cam).catch(() => {}), new Promise((r) => setTimeout(r, 15000))]); S.prepare = async () => { if (!alive) return; held = true; const late = setTimeout(() => alive && root.append(wait), 350); await prepare(); clearTimeout(late); wait.remove(); held = false; last = since = performance.now(); frames = 0; };
  Promise.resolve().then(async () => { if (!alive) return; root.append(wait); await prepare(); wait.remove(); if (!alive) return; const off = []; scene.traverse((q) => { if (!q.visible) { q.visible = true; off.push(q); } }); gl.render(scene, cam); for (const q of off) q.visible = false; last = since = performance.now(); raf = requestAnimationFrame(loop); });
  return S;
}
// paper confetti that falls in front of the camera
export function confetti(scene, n = 220) {
  const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.05, 0.03), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), n), cc = [0xff4fa3, 0xffd34e, 0x29d3ff, 0x8be08b, 0xffffff, 0x9a5bff].map((c) => new THREE.Color(c)), p = Array.from({ length: n }, () => ({ y: -9 })); m.frustumCulled = false; for (let i = 0; i < n; i++) m.setColorAt(i, cc[i % 6]); m.visible = false; scene.add(m);
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1); let life = 0;
  return { fire(x, y, z, w = 2, d = 1) { life = 5; m.visible = true; for (const c of p) Object.assign(c, { x: x + (Math.random() - 0.5) * w, y: y + Math.random() * 1.2, z: z + (Math.random() - 0.5) * d, v: 0.5 + Math.random() * 0.7, r: Math.random() * 6, s: 2 + Math.random() * 6 }); }, update(dt, t) { if (life <= 0) { m.visible = false; return; } life -= dt; p.forEach((c, i) => { c.y -= c.v * dt; m.setMatrixAt(i, M.compose(v.set(c.x + Math.sin(t * 2 + c.r) * 0.06, c.y, c.z), q.setFromEuler(e.set(t * c.s, c.r, t * c.s * 0.7)), one)); }); m.instanceMatrix.needsUpdate = true; } };
}
