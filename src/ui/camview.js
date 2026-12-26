// The phone camera as a real viewfinder: drag to aim, pinch / wheel / slider / buttons to zoom, tap to focus, front camera with
// poses, live filters, a sticker you can place anywhere, grid, timer, and only then the shutter.
import * as THREE from 'three';
import { h, icon as svg, toast } from './dom.js';
import { drawIcon } from './icons.js';
import { L, t } from '../core/i18n.js';
import { st, markDirty } from '../core/state.js';
import { bus } from '../core/events.js';
import { input } from '../game/player.js';

const tx = (en, he) => L({ en, he });
export const PHOTO_FILTERS = { none: 'none', warm: 'sepia(.35) saturate(1.4)', cool: 'saturate(1.2) hue-rotate(20deg) brightness(1.05)', pop: 'saturate(2) contrast(1.15)', bw: 'grayscale(1) contrast(1.1)', dream: 'saturate(1.6) brightness(1.1) hue-rotate(-15deg)', retro: 'sepia(.6) contrast(.9)' };
export const STICKER_COLORS = { star: '#ffc83d', heart: '#ff4d6d', rainbow: '#7c5cff', glasses: '#2b2350', party: '#ff7a3d', fox: '#ff8a3d', sun: '#ffb020', flower: '#ff6fa8' };
const STICKERS = ['', 'star', 'heart', 'glasses', 'fox', 'sun', 'flower'];
const POSES = [['hand', () => tx('Wave', 'נפנוף')], ['smile', () => tx('Stand', 'עמידה')], ['music', () => tx('Dance', 'ריקוד')], ['trophy', () => tx('Hands up', 'ידיים למעלה')]];
const MAXZ = { back: 6, front: 2.5 };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function stampSticker(g, id, x, y, r) { g.fillStyle = 'rgba(255,255,255,.92)'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); drawIcon(g, id, x, y, r * 1.27, STICKER_COLORS[id] || '#7c5cff', 2.4); }

export function createCamView({ cam, player, renderer, scene, blocked, badges, onShare }) {
  let ui = null, el = null, S = null, wasBadges = true;
  const eye = new THREE.Vector3(), dir = new THREE.Vector3(), beep = (f, d = 0.06, type = 'sine', v = 0.12) => { if (st().settings.sound === false) return; try { const a = (beep.a ||= new (window.AudioContext || window.webkitAudioContext)()), o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(v, a.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + d); o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + d); } catch { /* no sound */ } };

  function setZoom(z) { S.zoomT = clamp(z, 1, MAXZ[S.side]); }
  function flip() { S.side = S.side === 'back' ? 'front' : 'back'; S.yaw = S.side === 'front' ? 0.28 : player.rot; S.pitch = S.side === 'front' ? 0.06 : 0; S.zoom = S.zoomT = 1; draw(); beep(520); }

  function open({ side = 'back' } = {}) {
    if (el) return; S = { side: 'front', yaw: 0, pitch: 0, zoom: 1, zoomT: 1, filter: 'none', sticker: '', sx: 0.86, sy: 0.14, grid: true, timer: 0, count: 0, pose: 0, t: 0, shot: null }; if (side === 'back') S.side = 'front'; else S.side = 'back';
    input.enabled = false; input.keys.clear(); wasBadges = badges?.root?.visible ?? true; badges?.setVisible(false);
    ui = {}; el = h('div', { class: 'camv', role: 'dialog', 'aria-label': t('app_camera') }); document.body.append(el); document.body.classList.add('camv-on');
    flip(); addEventListener('keydown', key, true); addEventListener('keyup', swallow, true);
  }
  function close() {
    if (!el) return; el.remove(); el = null; S = null; document.body.classList.remove('camv-on'); renderer.domElement.style.filter = ''; removeEventListener('keydown', key, true); removeEventListener('keyup', swallow, true);
    player.char.root.visible = true; badges?.setVisible(wasBadges); input.enabled = true;
  }
  const swallow = (e) => { e.stopPropagation(); if (S) S.held?.delete(e.code); };
  const key = (e) => {
    e.stopPropagation(); if (e.code === 'Tab') return; e.preventDefault();
    if (e.code === 'Escape') return S.shot ? retake() : close(); if (S.shot) return;
    if (e.code === 'Space' || e.code === 'Enter') { if (!e.repeat) shutter(); } else if (e.code === 'Equal' || e.code === 'NumpadAdd') setZoom(S.zoomT * 1.2); else if (e.code === 'Minus' || e.code === 'NumpadSubtract') setZoom(S.zoomT / 1.2); else if (e.code === 'KeyF') flip(); else (S.held ||= new Set()).add(e.code);
  };

  // dragging moves the view the way a phone does; two fingers zoom; a short tap focuses
  function aimer(node) {
    const ptr = new Map(); let pinch = 0, z0 = 1, moved = 0;
    node.addEventListener('pointerdown', (e) => { node.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; if (ptr.size === 2) { const [a, b] = [...ptr.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); z0 = S.zoomT; moved = 99; } });
    node.addEventListener('pointermove', (e) => { const q = ptr.get(e.pointerId); if (!q || !S) return; const dx = e.clientX - q[0], dy = e.clientY - q[1]; ptr.set(e.pointerId, [e.clientX, e.clientY]); if (ptr.size === 2) { const [a, b] = [...ptr.values()]; setZoom(z0 * Math.hypot(a[0] - b[0], a[1] - b[1]) / (pinch || 1)); return; } moved += Math.abs(dx) + Math.abs(dy); turn(dx, dy); });
    const up = (e) => { if (ptr.delete(e.pointerId) && moved < 7 && e.type === 'pointerup' && S && !S.shot) focus(e.clientX, e.clientY); }; node.addEventListener('pointerup', up); node.addEventListener('pointercancel', up);
    node.addEventListener('wheel', (e) => { e.preventDefault(); setZoom(S.zoomT * Math.exp(-e.deltaY * 0.0014)); }, { passive: false });
  }
  function turn(dx, dy) { const k = 0.0042 / S.zoom; if (S.side === 'back') { S.yaw += dx * k; S.pitch = clamp(S.pitch + dy * k, -1.2, 1.35); } else { S.yaw = clamp(S.yaw - dx * k, -1.5, 1.5); S.pitch = clamp(S.pitch + dy * k * 0.8, -0.35, 0.9); } }
  function focus(x, y) { ui.focus.style.left = `${x}px`; ui.focus.style.top = `${y}px`; ui.focus.classList.remove('go'); void ui.focus.offsetWidth; ui.focus.classList.add('go'); beep(1250, 0.05); }

  function draw() {
    el.replaceChildren(); const area = h('div', { class: 'camv-area' }); aimer(area); ui.focus = h('div', { class: 'camv-focus' }); ui.flash = h('div', { class: 'camv-flash' }); ui.count = h('div', { class: 'camv-count' });
    ui.sticker = h('div', { class: 'camv-sticker' }); stickerDrag(ui.sticker);
    ui.zoom = h('input', { type: 'range', min: 0, max: 100, step: 1, value: Math.round(Math.log(S.zoomT) / Math.log(MAXZ[S.side]) * 100), class: 'camv-range', 'aria-label': tx('Zoom', 'זום'), oninput: (e) => setZoom(Math.pow(MAXZ[S.side], e.target.value / 100)) }); ui.label = h('b', { class: 'camv-x', dir: 'ltr' }, '1.0×');
    const round = (ic, label, fn, on) => h('button', { class: `camv-btn ${on ? 'on' : ''}`, 'aria-label': label, title: label, onclick: fn }, svg(ic));
    const steps = S.side === 'back' ? [1, 2, 4, 6] : [1, 1.5, 2.5];
    el.append(area, ui.focus, ui.sticker,
      h('div', { class: `camv-grid ${S.grid ? '' : 'off'}` }, h('i'), h('i'), h('i'), h('i')),
      h('div', { class: 'camv-top' }, round('close', tx('Close camera', 'סגירת המצלמה'), close), h('span', { class: 'camv-hint' }, tx('Drag to aim · pinch or scroll to zoom', 'גוררים כדי לכוון · צובטים או גוללים לזום')),
        h('button', { class: `camv-btn txt ${S.timer ? 'on' : ''}`, 'aria-label': tx('Timer', 'טיימר'), onclick: () => { S.timer = S.timer === 0 ? 3 : S.timer === 3 ? 10 : 0; draw(); } }, svg('clock'), h('small', {}, S.timer ? `${S.timer}` : tx('off', 'כבוי'))), round('target', tx('Grid lines', 'קווי עזר'), () => { S.grid = !S.grid; draw(); }, S.grid)),
      h('div', { class: 'camv-bottom' },
        S.side === 'front' ? h('div', { class: 'camv-row' }, POSES.map(([ic, lab], i) => h('button', { class: `camv-pill ${S.pose === i ? 'on' : ''}`, onclick: () => { S.pose = i; draw(); } }, svg(ic), lab()))) : null,
        h('div', { class: 'camv-zoom', dir: 'ltr' }, h('button', { class: 'camv-btn sm', 'aria-label': tx('Zoom out', 'התרחקות'), onclick: () => setZoom(S.zoomT / 1.35) }, svg('minus')), ui.zoom, h('button', { class: 'camv-btn sm', 'aria-label': tx('Zoom in', 'התקרבות'), onclick: () => setZoom(S.zoomT * 1.35) }, svg('plus')), ui.label, h('div', { class: 'camv-steps' }, steps.map((z) => h('button', { class: 'camv-pill z', onclick: () => setZoom(z) }, `${z}×`)))),
        h('div', { class: 'camv-row' }, Object.keys(PHOTO_FILTERS).map((f) => h('button', { class: `camv-pill ${S.filter === f ? 'on' : ''}`, onclick: () => { S.filter = f; draw(); } }, h('i', { class: 'camv-dot', style: `filter:${PHOTO_FILTERS[f]}` }), t(`f_${f}`)))),
        h('div', { class: 'camv-row' }, STICKERS.map((x) => h('button', { class: `camv-pill ic ${S.sticker === x ? 'on' : ''}`, 'aria-label': x || t('none'), onclick: () => { S.sticker = x; draw(); } }, svg(x || 'ban')))),
        h('div', { class: 'camv-main' }, h('button', { class: 'camv-last', 'aria-label': t('gallery'), onclick: () => { if (st().photos[0]) show(st().photos[0], true); else toast(t('no_photos'), 'bad'); } }, st().photos[0] ? h('img', { src: st().photos[0], alt: '' }) : svg('image')), h('button', { class: 'camv-shutter', 'aria-label': t('take_photo'), onclick: shutter }, h('i')), round('refresh', tx('Switch camera (selfie)', 'החלפת מצלמה (סלפי)'), flip))),
      ui.count, ui.flash);
    renderer.domElement.style.filter = PHOTO_FILTERS[S.filter]; placeSticker();
  }
  function placeSticker() { const q = ui.sticker; q.style.display = S.sticker ? '' : 'none'; if (!S.sticker) return; q.replaceChildren(svg(S.sticker)); q.style.color = STICKER_COLORS[S.sticker]; q.style.left = `${S.sx * 100}%`; q.style.top = `${S.sy * 100}%`; }
  function stickerDrag(q) { q.addEventListener('pointerdown', (e) => { q.setPointerCapture(e.pointerId); q.on = true; }); q.addEventListener('pointermove', (e) => { if (!q.on) return; S.sx = clamp(e.clientX / innerWidth, 0.06, 0.94); S.sy = clamp(e.clientY / innerHeight, 0.06, 0.94); q.style.left = `${S.sx * 100}%`; q.style.top = `${S.sy * 100}%`; }); for (const n of ['pointerup', 'pointercancel']) q.addEventListener(n, () => { q.on = false; }); }

  function shutter() { if (!S || S.shot || S.count > 0) return; if (S.timer) { S.count = S.timer; S.tick = Math.ceil(S.count); ui.count.textContent = S.tick; beep(880); } else snap(); }
  function snap() {
    place(0); renderer.shadowMap.needsUpdate = true; renderer.render(scene, cam.camera); const src = renderer.domElement, k = Math.min(1, 760 / Math.max(src.width, src.height)), w = Math.round(src.width * k), hh = Math.round(src.height * k), c = document.createElement('canvas'); c.width = w; c.height = hh; const g = c.getContext('2d');
    g.filter = PHOTO_FILTERS[S.filter]; g.drawImage(src, 0, 0, w, hh); g.filter = 'none'; if (S.sticker) stampSticker(g, S.sticker, S.sx * w, S.sy * hh, Math.min(w, hh) * 0.09); g.fillStyle = 'rgba(255,255,255,.85)'; g.font = 'bold 20px Rubik, Arial'; g.textAlign = 'left'; g.fillText('Lumora Life', 16, hh - 16);
    const url = c.toDataURL('image/jpeg', 0.8); st().stats.photos++; bus.emit('photo'); beep(1900, 0.04, 'square', 0.08); setTimeout(() => beep(900, 0.06, 'square', 0.08), 70); ui.flash.classList.remove('go'); void ui.flash.offsetWidth; ui.flash.classList.add('go'); show(url, false);
  }
  function retake() { S.shot = null; el.querySelector('.camv-result')?.remove(); el.classList.remove('done'); draw(); }
  function show(url, old) {
    S.shot = url; el.classList.add('done'); el.querySelector('.camv-result')?.remove(); const s = st();
    const save = h('button', { class: 'btn primary', onclick: () => { s.photos.unshift(url); s.photos.length = Math.min(s.photos.length, 12); markDirty(); toast(t('photo_saved'), 'good'); retake(); } }, svg('save'), ' ', t('save'));
    el.append(h('div', { class: 'camv-result' }, h('div', { class: 'camv-card' }, h('img', { src: url, alt: '' }), h('div', { class: 'row' }, old ? null : save, h('button', { class: 'btn', onclick: () => { const u = url; close(); onShare(u); } }, svg('chat'), ' ', t('share')), h('button', { class: 'btn ghost', onclick: retake }, svg('camera'), ' ', old ? tx('Back to the camera', 'חזרה למצלמה') : tx('Take another', 'לצלם שוב'))))));
  }

  // where the phone is held right now
  function place(dt) {
    const c = cam.camera, r = player.char.root; S.zoom += (S.zoomT - S.zoom) * (dt ? Math.min(1, dt * 10) : 1); r.updateWorldMatrix(true, false); eye.setFromMatrixPosition(r.matrixWorld);
    const low = player.mode === 'swim' || player.mode === 'dive' ? 0.75 : player.seat?.lie ? 0.7 : player.seat ? 1.15 : 1.5;
    if (S.side === 'back') { r.visible = false; eye.y += low; dir.set(Math.sin(S.yaw) * Math.cos(S.pitch), Math.sin(S.pitch), Math.cos(S.yaw) * Math.cos(S.pitch)); c.position.copy(eye); c.lookAt(eye.add(dir)); }
    else {
      r.visible = true; const a = player.rot + S.yaw, face = eye.y + low - 0.22; let d = 2.5; dir.set(Math.sin(a) * Math.cos(S.pitch), Math.sin(S.pitch), Math.cos(a) * Math.cos(S.pitch)); const hit = blocked(); for (let k = 1; k <= 10 && hit; k++) if (hit(eye.x + dir.x * d * k / 10, face + dir.y * d * k / 10, eye.z + dir.z * d * k / 10)) { d = Math.max(0.9, d * (k - 1) / 10); break; }
      c.position.set(eye.x + dir.x * d, face + 0.12 + dir.y * d, eye.z + dir.z * d); c.lookAt(eye.x, face - 0.3, eye.z);
      if (player.mode === 'ground' && !player.seat && !player.vehicle && dt) { r.rotation.y = player.rot; const q = Math.sin(S.t * 5) * 0.08; if (S.pose === 0) { player.char.wave = 1; player.char.animate(0, 0); } else if (S.pose === 2) player.char.animate(dt, 0, 'dance'); else if (S.pose === 3) player.char.animate(dt, 0, 'pose', { pose: { s: [0, 0, 0, 0, -2.75 + q, -2.75 - q, -0.2, -0.2, 0.25, 0.25], y: 0 } }); }
    }
    const f = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad((innerHeight > innerWidth ? 68 : 55) / 2)) / S.zoom)); if (Math.abs(c.fov - f) > 0.01) { c.fov = f; c.updateProjectionMatrix(); } c.updateMatrixWorld();
  }
  function frame(dt) {
    if (!S) return; S.t += dt;
    if (S.held?.size && !S.shot) { const v = dt * 260, k = S.held; turn((k.has('ArrowLeft') || k.has('KeyA') ? v : 0) - (k.has('ArrowRight') || k.has('KeyD') ? v : 0), (k.has('ArrowUp') || k.has('KeyW') ? v : 0) - (k.has('ArrowDown') || k.has('KeyS') ? v : 0)); }
    if (S.count > 0) { S.count -= dt; const n = Math.ceil(S.count); if (n !== S.tick) { S.tick = n; ui.count.textContent = n > 0 ? n : ''; if (n > 0) beep(880); } if (S.count <= 0) { S.count = 0; ui.count.textContent = ''; snap(); } }
    place(dt); const lab = `${S.zoom.toFixed(1)}×`; if (ui.label.textContent !== lab) { ui.label.textContent = lab; if (document.activeElement !== ui.zoom || !ui.zoom.matches(':active')) ui.zoom.value = Math.round(Math.log(S.zoomT) / Math.log(MAXZ[S.side]) * 100); }
  }
  return { open, close, frame, isOpen: () => !!el, state: () => S };
}
