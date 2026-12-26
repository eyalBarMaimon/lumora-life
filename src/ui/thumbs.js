// Product photo studio: renders catalog photos of clothes (on a model), vehicles, pets, pet wear, pet furniture and
// eggs from the game's own 3D models, once, in the background. Photos are cached as data URLs.
import { buildHomeItem } from '../world/homeitems.js';
import { isCachedGeo } from '../world/furniture.js';
import * as THREE from 'three';
import { buildCharacter, normalizeLook } from '../world/character.js';
import { buildVehicleMesh } from '../world/vehicles.js';
import { buildPetMesh, buildWearable, buildPetFurniture, buildEggMesh, dressPet } from '../world/creatures.js';
import { clothById, DRESSES, VEHICLES, PET_WEAR, PET_HOME, eggById } from '../world/data.js';
import { h, icon } from './dom.js';
import { buildFood, hasFood } from '../world/foods3d.js';

const SIZE = 320;
const cache = new Map();          // key -> dataURL
const waiting = new Map();        // key -> [img...]
const queue = [];
let studio = null, busy = false; const mine = [];   // photos of the player's own looks, oldest first

function getStudio() {
  if (studio) return studio;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(SIZE, SIZE);
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffffff, 0xc9b8ff, 2.0));
  const key = new THREE.DirectionalLight(0xffffff, 2.3); key.position.set(3, 5, 4); scene.add(key);
  const rim = new THREE.DirectionalLight(0xd8ccff, 1.3); rim.position.set(-4, 3, -3); scene.add(rim);
  const cam = new THREE.PerspectiveCamera(30, 1, 0.02, 60);
  // soft contact shadow
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, 'rgba(40,25,90,.38)'); gr.addColorStop(1, 'rgba(40,25,90,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; scene.add(shadow);
  studio = { renderer, scene, cam, shadow };
  return studio;
}

// frames an object from a 3/4 angle so it fills the photo
function fit(obj, { yaw = 0.7, pitch = 0.32, pad = 1.18, shadow = true } = {}) {
  const S = getStudio();
  obj.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(obj);
  const size = box.getSize(new THREE.Vector3()), ctr = box.getCenter(new THREE.Vector3());
  const r = Math.max(size.x, size.y, size.z) * 0.62 + 0.001;
  const d = (r / Math.tan(THREE.MathUtils.degToRad(S.cam.fov / 2))) * pad;
  S.cam.position.set(ctr.x + Math.sin(yaw) * Math.cos(pitch) * d, ctr.y + Math.sin(pitch) * d, ctr.z + Math.cos(yaw) * Math.cos(pitch) * d);
  S.cam.lookAt(ctr);
  S.shadow.visible = shadow;
  S.shadow.position.set(ctr.x, box.min.y + 0.002, ctr.z);
  S.shadow.scale.setScalar(Math.max(size.x, size.z) * 1.5);
}

const MODEL = { skin: 0xf1c7a5, hair: 'short', hairColor: 0x3b2516, lips: 'smile', blush: 0.3, top: 'top_tee_white', bottom: 'bot_leggings', shoes: 'shoes_white' };
const NEUTRAL = { top: 0xe6e2ee, bottom: 0xcfcadb, shoes: 0xe9e6f0, coat: 0xe6e2ee };
// camera framing for each clothing slot: target [x, y], distance, yaw
const FRAME = { top: [0, 1.12, 2.05, 0.35], coat: [0, 1.12, 2.15, 0.4], bottom: [0, 0.6, 2.2, 0.35], shoes: [0, 0.1, 1.0, 0.6, 0.45], hat: [0, 1.55, 1.75, 0.45],
  glasses: [0, 1.42, 1.2, 0.3], earrings: [0.2, 1.36, 0.8, 1.1], necklace: [0, 1.17, 0.8, 0.2], bag: [0, 1.0, 1.9, 0.9], acc: [0, 1.1, 1.05, 0.25], socks: [0, 0.32, 1.75, 0.4, 0.1], hands: [0, 0.72, 1.0, 0.7] };

const ME_FRAME = { hair: [0, 1.38, 2.0, 0.55], face: [0, 1.42, 1.5, 0.22, 0.02], eyes: [0, 1.45, 1.0, 0.12, 0.02], mouth: [0, 1.34, 0.72, 0.1, 0.02], full: [0, 0.88, 3.7, 0.35], cape: [0, 0.8, 3.1, 2.5], back: [0, 1.0, 2.0, 2.6] };
// the item is on the back, or on the hand
const BACK = ['backpack', 'bearpack', 'wings'];
const hand = (ch) => { ch.root.updateMatrixWorld(true); return ch.bones.elbow[1].localToWorld(new THREE.Vector3(0, -0.24, 0)); };
const wrist = (ch) => { ch.root.updateMatrixWorld(true); return ch.bones.elbow[0].localToWorld(new THREE.Vector3(0, -0.2, 0)); };

function renderJob(spec) {
  const S = getStudio();
  let obj = null, disposeAll = false;
  if (spec.kind === 'me') {   // the player's own character trying something on
    const ch = buildCharacter(normalizeLook(spec.look), { noShadow: true }); let [tx, ty, d, yaw, pitch = 0.1] = ME_FRAME[spec.frame] || FRAME[spec.frame] || FRAME.top;
    ch.animate(0.016, 0); ch.bones.head.rotation.set(0, 0, 0); ch.bones.eyes.scale.y = 1; obj = ch.root; disposeAll = true; S.scene.add(obj);
    if (spec.frame === 'hands') { const w = hand(ch); tx = w.x; ty = w.y; }
    if (spec.frame === 'watch') { const w = wrist(ch); tx = w.x; ty = w.y; d = 0.62; yaw = -1.15; }
    S.cam.position.set(tx + Math.sin(yaw) * d, ty + Math.sin(pitch) * d, Math.cos(yaw) * d); S.cam.lookAt(tx, ty, 0); S.shadow.visible = ty < 1; S.shadow.position.set(0, 0.002, 0); S.shadow.scale.setScalar(1);
  } else if (spec.kind === 'cloth') {
    const c = clothById[spec.id];
    const lk = { ...MODEL, tint: { ...NEUTRAL } };
    if (c.slot === 'socks' || c.slot === 'shoes') lk.top = 'top_mini_black';
    if (c.style === 'cape') { lk.top = 'top_tee_white'; }
    if (c.slot === 'top' && DRESSES.includes(c.style)) lk.tint.bottom = 0xe9e6f0;
    lk[c.slot] = c.id; delete lk.tint[c.slot];
    if (c.slot === 'hat' || c.slot === 'earrings') lk.hair = 'bun';
    const ch = buildCharacter(normalizeLook(lk), { noShadow: true });
    ch.animate(0.016, 0); ch.bones.head.rotation.set(0, 0, 0); ch.bones.eyes.scale.y = 1;
    obj = ch.root; disposeAll = true;
    S.scene.add(obj);
    let [tx, ty, d, yaw, pitch = 0.12] = c.style === 'cape' ? ME_FRAME.cape : BACK.includes(c.style) ? ME_FRAME.back : FRAME[c.slot] || FRAME.top;
    if (c.slot === 'hands') { const w = hand(ch); tx = w.x; ty = w.y; }
    if (c.slot === 'bottom' && c.style === 'overalls') { ty = 0.8; d = 2.9; }
    if (['tallboot', 'ballet'].includes(c.style)) { ty = 0.2; d = 1.5; }
    if (c.style === 'handbag') { const w = hand(ch); tx = w.x; ty = w.y - 0.08; d = 1.15; }
    if (c.slot === 'acc' && c.style === 'watch') { const w = wrist(ch); tx = w.x; ty = w.y; d = 0.62; yaw = -1.15; }
    if (c.slot === 'top' && ['gown', 'dress', 'maxi', 'pinafore', 'tutudress'].includes(c.style)) { ty = 0.95; d = 2.7; }
    S.cam.position.set(tx + Math.sin(yaw) * d, ty + Math.sin(pitch) * d, Math.cos(yaw) * d); S.cam.lookAt(tx, ty, 0);
    S.shadow.visible = c.slot === 'shoes'; S.shadow.position.set(0, 0.002, 0); S.shadow.scale.setScalar(1);
  } else {
    if (spec.kind === 'vehicle') obj = buildVehicleMesh(VEHICLES.find((v) => v.id === spec.id), spec.color ?? 0xff4d6d, spec.finish);
    else if (spec.kind === 'pet') { obj = buildPetMesh(spec.type, { shiny: spec.shiny }); if (spec.wear) dressPet(obj, spec.wear, PET_WEAR); }
    else if (spec.kind === 'wear') { const def = PET_WEAR.find((x) => x.id === spec.id); obj = buildPetMesh(spec.on || 'cat'); dressPet(obj, { [def.slot]: def.id }, PET_WEAR); void buildWearable; }
    else if (spec.kind === 'furniture') obj = buildPetFurniture(PET_HOME.find((x) => x.id === spec.id));
    else if (spec.kind === 'egg') obj = buildEggMesh(eggById[spec.id], { cracks: spec.cracks || 0 });
    else if (spec.kind === 'food') { obj = buildFood(spec.id); disposeAll = true; }
    else if (spec.kind === 'home') obj = buildHomeItem(spec.id);
    S.scene.add(obj);
    const o = { vehicle: { yaw: 0.85, pitch: 0.3, pad: 1.05 }, pet: { yaw: 0.6, pitch: 0.18, pad: 1.1 }, wear: { yaw: 0.55, pitch: 0.2, pad: 1.05 }, furniture: { yaw: 0.6, pitch: 0.42, pad: 1.12 }, egg: { yaw: 0.3, pitch: 0.12, pad: 1.25 }, food: { yaw: 0.55, pitch: 0.42, pad: 1.08 }, home: { yaw: 0.6, pitch: 0.45, pad: 1.12 } }[spec.kind];
    fit(obj, { ...o, ...(obj.userData.frame || {}) });
  }
  S.renderer.render(S.scene, S.cam);
  const url = spec.kind === 'me' ? S.renderer.domElement.toDataURL('image/webp', 0.86) : S.renderer.domElement.toDataURL('image/png');
  S.scene.remove(obj);
  if (disposeAll) obj.traverse((x) => x.geometry?.dispose());
  else if (spec.kind === 'home') obj.traverse((x) => { if (x.geometry && !isCachedGeo(x.geometry)) x.geometry.dispose(); });
  return url;
}

function pump() {
  if (busy) return;
  let next = queue.shift();
  // the look changed while this one was waiting: nobody is looking at it any more
  while (next && next.spec.kind === 'me' && !(waiting.get(next.key) || []).some((w) => w.isConnected)) { waiting.delete(next.key); next = queue.shift(); }
  if (!next) return;
  busy = true;
  requestAnimationFrame(() => {
    let url = null;
    try { url = renderJob(next.spec); } catch (e) { console.error('[thumbs]', e); }
    cache.set(next.key, url); if (next.spec.kind === 'me') { mine.push(next.key); while (mine.length > 420) cache.delete(mine.shift()); }
    for (const img of waiting.get(next.key) || []) setImg(img, url);
    waiting.delete(next.key);
    busy = false; pump();
  });
}
function setImg(wrap, url) {
  wrap.classList.remove('loading');
  if (!url) { wrap.classList.add('failed'); return; }
  const img = wrap.querySelector('img'); img.src = url;
}
export const photoKey = (spec) => JSON.stringify(spec);

// product photo element. spec.kind: cloth | vehicle | pet | wear | furniture | egg | icon
export function photo(spec, cls = '') {
  if (spec.kind === 'food' && !hasFood(spec.id)) spec = { kind: 'icon', icon: spec.icon, bg: spec.bg };
  if (spec.kind === 'tex') return h('div', { class: `ph ph-tex ${cls}` }, h('img', { alt: '', draggable: 'false', src: spec.url }));
  if (spec.kind === 'icon') return h('div', { class: `ph ph-icon ${cls}`, style: spec.bg ? { '--ph-bg': spec.bg } : null }, h('span', { class: 'ph-plate' }, icon(spec.icon, 'item')));
  const wrap = h('div', { class: `ph ${cls}`, style: spec.bg ? { '--ph-bg': spec.bg } : null }, h('img', { alt: '', draggable: 'false' }));
  const key = photoKey({ ...spec, bg: undefined });
  if (cache.has(key)) { setImg(wrap, cache.get(key)); return wrap; }
  wrap.classList.add('loading');
  if (waiting.has(key)) waiting.get(key).push(wrap); else waiting.set(key, [wrap]);
  // render only what is on screen (big stores have hundreds of products); the rest follow as you scroll
  const go = () => { if (!cache.has(key) && !queue.some((q) => q.key === key) && waiting.has(key)) { queue.unshift({ key, spec }); pump(); } };
  if (typeof IntersectionObserver === 'undefined') { go(); return wrap; }
  // observe against the scrolling panel (so the next row preloads), once the card is in the page
  requestAnimationFrame(() => {
    if (!wrap.isConnected) { go(); return; }
    let root = wrap.parentElement;
    while (root && root !== document.body && !/(auto|scroll)/.test(getComputedStyle(root).overflowY)) root = root.parentElement;
    const io = new IntersectionObserver((ents) => { if (ents.some((e) => e.isIntersecting)) { io.disconnect(); go(); } }, { root: root && root !== document.body ? root : null, rootMargin: '300px 0px' });
    io.observe(wrap);
  });
  return wrap;
}
// warm the cache in the background (e.g. after the game loads)
export function prefetch(specs) { for (const s of specs) { const k = photoKey(s); if (!cache.has(k) && !waiting.has(k)) { waiting.set(k, []); queue.push({ key: k, spec: s }); } } pump(); }
