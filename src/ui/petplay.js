// Pet care up close: a cosy 3D stage where you really pour the food, throw the toy and brush the fur.
// openCare(kind, pet, item, done): kind = feed | play | groom. done() runs once, when the scene ends or is closed.
import * as THREE from 'three';
import { h, icon } from './dom.js';
import { L } from '../core/i18n.js';
import { st } from '../core/state.js';
import * as F from '../world/furniture.js';
import { buildPetMesh, dressPet } from '../world/creatures.js';
import { buildFood } from '../world/foods3d.js';
import { PET_WEAR } from '../world/data.js';
import { disposeTree } from '../world/mats.js';
import { tone } from '../game/work.js';

const PI = Math.PI, tx = (en, he) => L({ en, he }), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
let gl = null, live = null;
const renderer = () => { if (!gl) { gl = new THREE.WebGLRenderer({ antialias: true }); gl.outputColorSpace = THREE.SRGBColorSpace; gl.toneMapping = THREE.NoToneMapping; gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap; } return gl; };
const beep = (...a) => { if (st().settings.sound !== false) tone(...a); };

// ---------- the room
function room() {
  const s = new THREE.Scene(); s.background = new THREE.Color(0xffe3ef);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(22, 9), new THREE.MeshBasicMaterial({ map: F.canvasTex('care-wall', 512, 256, (c, w, hh) => { const g = c.createLinearGradient(0, 0, 0, hh); g.addColorStop(0, '#ffd3e6'); g.addColorStop(1, '#ffeef5'); c.fillStyle = g; c.fillRect(0, 0, w, hh); c.fillStyle = '#ffffff88'; for (let y = 0; y < 5; y++) for (let x = 0; x < 11; x++) { const a = x * 50 + (y % 2) * 25, b = y * 48 + 26; c.beginPath(); c.ellipse(a, b, 8, 6.5, 0, 0, 7); c.fill(); for (const [i, j] of [[-9, -7], [-3, -11], [4, -11], [10, -7]]) { c.beginPath(); c.arc(a + i, b + j, 2.8, 0, 7); c.fill(); } } }) })); wall.position.set(0, 4.4, -3.6); s.add(wall);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(22, 14).rotateX(-PI / 2), F.C(0xeec394)); floor.position.z = 2; floor.receiveShadow = true; s.add(floor);
  F.P(s, F.BX(22, 0.3, 0.1), 0xffffff, 0, 0.15, -3.54); const rug = new THREE.Mesh(new THREE.CircleGeometry(2.9, 48).rotateX(-PI / 2), F.C(0x9ad9c4)); rug.position.set(0, 0.012, 0.4); rug.receiveShadow = true; s.add(rug); const rim = new THREE.Mesh(new THREE.RingGeometry(2.45, 2.62, 48).rotateX(-PI / 2), F.C(0xffffff)); rim.position.set(0, 0.02, 0.4); s.add(rim);
  const at = (o, x, y, z, r = 0) => { o.position.set(x, y, z); o.rotation.y = r; o.traverse((m) => { if (m.isMesh) m.castShadow = true; }); s.add(o); return o; };
  at(F.windowView(2.6, 1.9, 0x9ad9ff), -3.2, 2.9, -3.5); at(F.plant(2), 4.9, 0, -2.7); at(F.beanbag(0xffb84d), -4.8, 0, -2.2, 0.5); at(F.picture(1.2, 0.9, 2), 2.9, 3.0, -3.5); at(F.floorLamp(), 3.4, 0, -3.0);
  s.add(new THREE.HemisphereLight(0xffffff, 0xffd9e8, 1.75)); const sun = new THREE.DirectionalLight(0xfff2dc, 1.7); sun.position.set(3.5, 7, 5); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5 }); sun.shadow.radius = 4; s.add(sun);
  return s;
}
// ---------- small particles that float up and fade: hearts, crumbs, bubbles, sparkles
export function particles(scene) {
  const pool = []; const heart = (() => { const q = new THREE.Shape(); q.moveTo(0, -0.5); q.bezierCurveTo(-0.9, 0.1, -0.5, 0.75, 0, 0.3); q.bezierCurveTo(0.5, 0.75, 0.9, 0.1, 0, -0.5); return new THREE.ExtrudeGeometry(q, { depth: 0.16, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 }); })();
  const ball = new THREE.SphereGeometry(0.5, 14, 10), star = new THREE.OctahedronGeometry(0.5, 0);
  const add = (kind, x, y, z, n = 1, col) => { for (let i = 0; i < n; i++) { const m = new THREE.Mesh(kind === 'heart' ? heart : kind === 'spark' ? star : ball, new THREE.MeshBasicMaterial({ color: col ?? (kind === 'heart' ? 0xff4d7e : kind === 'spark' ? 0xffd34e : kind === 'bubble' ? 0xd8f4ff : 0xb9763f), transparent: true, opacity: kind === 'bubble' ? 0.6 : 1 }));
    const sz = kind === 'heart' ? 0.3 : kind === 'bubble' ? 0.1 + Math.random() * 0.14 : kind === 'spark' ? 0.12 : 0.05; m.scale.setScalar(sz); m.position.set(x + (Math.random() - 0.5) * 0.5, y, z + (Math.random() - 0.5) * 0.3); scene.add(m); pool.push({ m, kind, life: kind === 'crumb' ? 0.6 : 1.4, max: kind === 'crumb' ? 0.6 : 1.4, o: m.material.opacity, v: [(Math.random() - 0.5) * (kind === 'crumb' ? 1.6 : 0.6), kind === 'crumb' ? 1.4 + Math.random() : 0.8 + Math.random() * 0.5, (Math.random() - 0.5) * 0.6] }); } };
  const update = (dt) => { for (let i = pool.length - 1; i >= 0; i--) { const p = pool[i]; p.life -= dt; if (p.kind === 'crumb') p.v[1] -= 6 * dt; p.m.position.x += p.v[0] * dt; p.m.position.y = Math.max(0.03, p.m.position.y + p.v[1] * dt); p.m.position.z += p.v[2] * dt; p.m.material.opacity = p.o * clamp(p.life / p.max * 1.6, 0, 1); if (p.kind === 'spark') p.m.rotation.y += dt * 6; if (p.life <= 0) { scene.remove(p.m); p.m.material.dispose(); pool.splice(i, 1); } } };
  return { add, update, clear() { for (const p of pool) { scene.remove(p.m); p.m.material.dispose(); } pool.length = 0; heart.dispose(); ball.dispose(); star.dispose(); } };
}
// ---------- the pet as an actor: walk to a point, eat, jump, look, wag
export function actor(p, scene) {
  const o = buildPetMesh(p.type, { shiny: p.shiny }); dressPet(o, p.wear || {}, PET_WEAR); const size = (p.stage === 'baby' ? 0.95 : p.stage === 'young' ? 1.1 : 1.22); o.scale.setScalar(size); o.traverse((m) => { if (m.isMesh) m.castShadow = true; }); scene.add(o);
  const u = o.userData, head0 = u.head.position.clone(), a = { o, u, size, x: 0, z: 0, rot: 0, face: null, to: null, speed: 3.4, eat: 0, joy: 0, hop: 0, happy: 0, look: 0, t: 0, leg: 0, y: 0 };
  a.go = (x, z, then) => { a.to = { x, z, then }; }; a.jump = (v = 1) => { if (a.hop <= 0) { a.hop = 1; a.hopV = v; } };
  a.head = () => { const v = new THREE.Vector3(0, 0.05, 0.4); return u.head.localToWorld(v); };
  a.update = (dt) => {
    a.t += dt; let moving = false;
    if (a.to) { const dx = a.to.x - a.x, dz = a.to.z - a.z, d = Math.hypot(dx, dz), s = Math.min(d, a.speed * dt); if (d < 0.06) { const f = a.to.then; a.to = null; f?.(); } else { a.x += dx / d * s; a.z += dz / d * s; a.want = Math.atan2(dx, dz); moving = true; } } else if (a.face != null) a.want = a.face;
    if (a.want != null) { let q = a.want - a.rot; q = Math.atan2(Math.sin(q), Math.cos(q)); a.rot += q * Math.min(1, dt * 11); }
    if (a.hop > 0) { a.hop -= dt * 1.9; } a.y = a.hop > 0 ? Math.sin((1 - a.hop) * PI) * 0.75 * (a.hopV || 1) : 0;
    o.position.set(a.x, a.y + (moving ? Math.abs(Math.sin(a.t * 11)) * 0.09 : 0), a.z); o.rotation.y = a.rot; a.leg += ((moving ? 1 : 0) - a.leg) * Math.min(1, dt * 12);
    u.legs.forEach((l, i) => { l.rotation.x = Math.sin(a.t * 15 + (i % 2 ? PI : 0) + (i > 1 ? PI / 2 : 0)) * 0.75 * a.leg + (a.hop > 0 ? (i > 1 ? 0.6 : -0.6) : 0); });
    u.tail.rotation.z = Math.sin(a.t * (7 + a.happy * 9)) * (0.35 + a.happy * 0.45); u.wings?.forEach((w, i) => { w.rotation.z = (i ? -1 : 1) * Math.sin(a.t * (a.hop > 0 || moving ? 18 : 2.4)) * (a.hop > 0 || moving ? 0.6 : 0.1); });
    const e = a.eat, chew = e > 0.5 ? Math.sin(a.t * 13) * 0.09 : 0; u.head.position.set(head0.x, head0.y - e * (u.plan === 'turtle' ? 0.06 : 0.34) + chew * 0.5, head0.z + e * 0.24); u.head.rotation.set(e * 0.62 + chew, a.look * (1 - e) + (moving ? 0 : Math.sin(a.t * 0.8) * 0.12 * (1 - e)), Math.sin(a.t * 1.7) * 0.07 * a.happy); u.body.rotation.x = e * (u.plan === 'bird' ? 0.45 : 0.1); u.body.scale.y = 1 + Math.sin(a.t * 2.6) * 0.012;
  };
  return a;
}
export function bowl(col) { const g = new THREE.Group(); F.P(g, new THREE.CylinderGeometry(0.4, 0.52, 0.26, 36), col, 0, 0.13, 0); const r = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.045, 12, 40).rotateX(PI / 2), F.C(0xffffff)); r.position.y = 0.27; g.add(r); const f = new THREE.Mesh(new THREE.CircleGeometry(0.37, 30).rotateX(-PI / 2), F.C(0xfff6ea)); f.position.y = 0.268; g.add(f); return g; }

export function careOpen() { return live; }
export function openCare(kind, p, item, done) {
  if (live) return; const R = renderer(), scene = room(), cam = new THREE.PerspectiveCamera(36, 1, 0.1, 60), fx = particles(scene), pet = actor(p, scene);
  let alive = true, ended = false, progress = 0, last = performance.now(), t = 0, step = null, tap = null; const ptr = { x: 0, y: 0, down: false, seen: false }, ray = new THREE.Raycaster(), plane = new THREE.Plane();
  const say = h('p', { class: 'care-say' }), fill = h('i', {}), act = h('button', { class: 'btn primary care-act' }), box = h('div', { class: 'care-view' }, R.domElement);
  const root = h('div', { class: 'care', role: 'dialog', 'aria-label': p.name }, box, h('div', { class: 'care-top' }, h('b', {}, icon(kind === 'feed' ? 'food' : kind === 'play' ? 'tennis' : 'brush'), ' ', p.name), h('div', { class: 'care-bar' }, fill), h('button', { class: 'care-x', 'aria-label': tx('Close', 'סגירה'), onclick: () => close() }, icon('close'))), h('div', { class: 'care-foot' }, say, act));
  document.getElementById('ui').append(root); document.body.classList.add('care-on');
  const note = (s) => { say.textContent = s; }, button = (label, fn) => { act.style.display = label ? '' : 'none'; act.textContent = label || ''; act.onclick = fn; }, set = (v) => { progress = clamp(v, 0, 1); fill.style.width = progress * 100 + '%'; };
  const size = () => { const w = root.clientWidth, hh = root.clientHeight; R.setPixelRatio(Math.min(devicePixelRatio, 2)); R.setSize(w, hh); cam.aspect = w / hh; const far = cam.aspect < 1 ? 9.6 : 7.4; cam.position.set(0, 2.7, far); cam.lookAt(0, 0.85, 0.2); cam.updateProjectionMatrix(); };
  const hit = (n, k) => { plane.set(n, k); const b = R.domElement.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2(((ptr.x - b.left) / b.width) * 2 - 1, -((ptr.y - b.top) / b.height) * 2 + 1), cam); return ray.ray.intersectPlane(plane, new THREE.Vector3()); };
  const love = (n = 4) => { const q = pet.head(); fx.add('heart', q.x, q.y + 0.85, q.z - 0.3, n); beep(660, 0.12, 'triangle', 0.12); beep(990, 0.16, 'triangle', 0.1, 0.09); };
  function close() { if (!alive) return; alive = false; live = null; removeEventListener('resize', size); removeEventListener('keydown', key, true); fx.clear(); scene.remove(pet.o); disposeTree(scene, F.isCachedGeo); root.remove(); document.body.classList.remove('care-on'); done?.(progress); }
  const key = (e) => { e.stopPropagation(); if (e.code === 'Escape') close(); };
  const finish = (text) => { if (ended) return; ended = true; set(1); pet.happy = 1; pet.eat = 0; pet.go(0, 0.4, () => { pet.face = 0; }); let k = 0; step = (dt) => { k -= dt; if (k <= 0) { k = 0.75; pet.jump(0.7); love(3); } pet.eat = Math.max(0, pet.eat - dt * 3); }; tap = null; note(text); button(tx('Lovely!', 'איזה כיף!'), close); };

  if (kind === 'feed') {
    const B = bowl(0x4cc9f0); B.position.set(1.0, 0, 0.9); scene.add(B); const food = buildFood(item.id) || new THREE.Group(), fs = item.id === 'petfood' ? 0.42 : 0.36; food.scale.setScalar(fs); food.position.set(1.0, 2.7, 0.9); food.traverse((m) => { if (m.isMesh) m.castShadow = true; }); scene.add(food);
    pet.x = -1.5; pet.z = 0.2; pet.face = 0.9; pet.happy = 0.5; note(tx('Tap the food to put it in the bowl', 'לוחצים על האוכל כדי לשים אותו בקערה')); let phase = 0, vy = 0, bites = 0, bt = 0; const N = 7;
    const kibble = item.id === 'petfood' ? Array.from({ length: 26 }, (_, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), F.C([0xb9763f, 0xd99a4f, 0x9c5b2e][i % 3])); m.castShadow = true; m.visible = false; scene.add(m); return { m, a: i * 2.4, r: Math.sqrt((i + 0.5) / 26) * 0.3, d: i * 0.045, y: 0 }; }) : null; let pour = 0;
    const drop = () => { if (phase) return; phase = 1; button(null); note(tx('Yum, here it comes…', 'יאמי, האוכל מגיע…')); }; button(tx('Serve the food', 'להגיש את האוכל'), drop); tap = drop;
    step = (dt) => {
      if (phase === 0) { food.position.y = 1.95 + Math.sin(t * 2.4) * 0.08; food.rotation.y += dt * 0.8; }
      else if (phase === 1) {
        if (kibble) { pour += dt; food.position.y = 1.95; food.position.x = 1.0 + Math.min(1, pour * 3) * 0.32; food.rotation.z = Math.min(1, pour * 3) * 2.0; for (const k of kibble) { const q = pour - 0.35 - k.d; if (q < 0) continue; k.m.visible = true; const y = Math.max(0.3 + (0.3 - k.r) * 0.25, 1.8 - q * q * 5); if (y < 0.5 && !k.hit) { k.hit = true; if (k.d % 0.18 < 0.05) beep(220 + Math.random() * 120, 0.04, 'square', 0.03); } k.m.position.set(1.0 + Math.cos(k.a) * k.r, y, 0.9 + Math.sin(k.a) * k.r); } if (pour > 2.2) { food.visible = false; phase = 2; } }
        else { vy -= 9 * dt; food.position.y += vy * dt; food.rotation.y *= 0.9; if (food.position.y < 0.28) { food.position.y = 0.28; beep(180, 0.1, 'sine', 0.15); fx.add('crumb', 1.0, 0.4, 0.9, 5); phase = 2; } }
        if (phase === 2) { pet.happy = 1; pet.go(1.0 - 1.02 * pet.size, 0.9, () => { pet.face = PI / 2; phase = 3; bt = 0; }); }
      } else if (phase === 3) {
        pet.eat = Math.min(1, pet.eat + dt * 3); bt += dt; if (bt > 0.62 && pet.eat >= 1) { bt = 0; bites++; set(bites / N); note(tx('Munch munch…', 'נְיָאם נְיָאם…')); beep(140 + Math.random() * 60, 0.07, 'sawtooth', 0.05); fx.add('crumb', 1.0, 0.42, 0.9, 5); const left = 1 - bites / N; if (kibble) kibble.forEach((k, i) => { if (i >= left * 26) k.m.visible = false; }); else food.scale.setScalar(Math.max(0.001, fs * Math.cbrt(left))); if (bites >= N) { food.visible = false; finish(tx(`${p.name} loved it!`, `${p.name}: איזו ארוחה טעימה!`)); } }
      }
    };
  } else if (kind === 'play') {
    const id = item?.id, chase = !id || id === 'petwand', toy = id ? buildFood(id) || new THREE.Group() : butterfly(); toy.scale.setScalar(id === 'petfrisbee' ? 0.36 : id === 'petwand' ? 0.8 : id ? 0.3 : 1); toy.traverse((m) => { if (m.isMesh) m.castShadow = true; }); scene.add(toy); pet.happy = 0.8; button(null);
    if (chase) {
      note(id ? tx('Move the feather wand and let your pet catch it!', 'מזיזים את שרביט הנוצות והחיה מנסה לתפוס!') : tx('Lead the butterfly around the room!', 'מובילים את הפרפר ברחבי החדר!')); const pos = new THREE.Vector3(1.4, 2.2, 1.0), goal = pos.clone(); let cool = 0, moved = 0, n = 0;
      step = (dt) => { if (ptr.seen) { const q = hit(new THREE.Vector3(0, 0, 1), -1.0); if (q) goal.set(clamp(q.x, -2.4, 2.4), clamp(q.y, 2.0, 2.6), 1.0); } else goal.set(Math.sin(t * 0.9) * 1.9, 2.2 + Math.sin(t * 1.7) * 0.2, 1.0); moved += pos.distanceTo(goal) * dt; pos.lerp(goal, Math.min(1, dt * 6)); toy.position.copy(pos); if (id) { toy.position.x -= 0.68; toy.position.y -= 0.95; } else toy.children.forEach((w) => { if (w.userData.wing) w.rotation.y = w.userData.wing * (0.4 + Math.sin(t * 22) * 0.8); });
        const dx = pos.x - pet.x; if (Math.abs(dx) > 0.55 && pet.hop <= 0) pet.go(pos.x - Math.sign(dx) * 0.45, 0.35); else if (!pet.to) pet.face = clamp(dx, -1, 1) * 1.1; cool -= dt; if (Math.abs(dx) < 0.75 && cool <= 0) { cool = 1.15; pet.jump(1.15); n++; set(n / 8); fx.add('spark', pos.x, pos.y, 0.8, 5); beep(520 + n * 60, 0.1, 'triangle', 0.12); if (n % 3 === 0) love(2); if (n >= 8) { toy.visible = false; finish(tx('What a fun game!', 'איזה משחק כיפי!')); } } };
    } else {
      const fris = id === 'petfrisbee'; let phase = 'hand', from = null, to = null, k = 0, n = 0; const hand = new THREE.Vector3(0, 0.75, 3.0); toy.position.copy(hand); pet.x = 0; pet.z = 0.3; pet.face = 0;
      note(fris ? tx('Tap where to throw the frisbee', 'לוחצים לאן לזרוק את הפריזבי') : tx('Tap the floor to throw the ball', 'לוחצים על הרצפה כדי לזרוק את הכדור'));
      const mouth = () => { const q = pet.head(); toy.position.set(q.x + Math.sin(pet.rot) * 0.12, q.y - 0.3, q.z + Math.cos(pet.rot) * 0.12); };
      tap = () => { if (phase !== 'hand') return; const q = hit(new THREE.Vector3(0, 1, 0), 0) || new THREE.Vector3(2, 0, -1); to = new THREE.Vector3(clamp(q.x, -3, 3), fris ? 1.5 : 0.18, clamp(q.z, -2.2, 1.4)); from = hand.clone(); k = 0; phase = 'fly'; note(tx('Fetch!', 'תביא!')); beep(480, 0.16, 'sine', 0.12); pet.speed = 4.6; pet.go(to.x, to.z); };
      step = (dt) => {
        if (phase === 'hand') { toy.position.y = hand.y + Math.sin(t * 3) * 0.04; toy.rotation.y += dt; }
        else if (phase === 'fly') { k = Math.min(1, k + dt * 1.25); toy.position.lerpVectors(from, to, k); toy.position.y += Math.sin(k * PI) * (fris ? 0.5 : 1.5); if (!fris && k > 0.82) toy.position.y = to.y + Math.abs(Math.sin((k - 0.82) * 17)) * 0.25; toy.rotation.y += dt * 14; if (!fris) toy.rotation.x += dt * 8; if (fris && k > 0.72 && pet.hop <= 0 && Math.hypot(pet.x - to.x, pet.z - to.z) < 1.6) pet.jump(0.9); if (k >= 1 && !pet.to) { phase = 'back'; toy.rotation.set(0, 0, 0); beep(740, 0.09, 'square', 0.05); fx.add('spark', to.x, 0.9, to.z, 5); pet.go(0, 1.5, () => { pet.face = 0; phase = 'give'; k = 0; }); } }
        else if (phase === 'back') mouth();
        else { k += dt; mouth(); if (k > 0.45) { n++; set(n / 3); love(3); toy.position.copy(hand); phase = 'hand'; pet.go(0, 0.4, () => { pet.face = 0; }); if (n >= 3) { toy.visible = false; finish(tx('Best fetch ever!', 'תפיסות מושלמות!')); } else note(tx(`Again! ${n} of 3`, `עוד פעם! ${n} מתוך 3`)); } }
      };
    }
  } else {
    const br = buildFood('petbrush') || new THREE.Group(); br.scale.setScalar(0.5); scene.add(br); pet.z = 0.2; pet.face = 0.75; pet.happy = 0.6; button(null); note(tx('Rub the brush over the fur', 'מעבירים את המברשת על הפרווה')); let px = null, foam = 0; const mid = new THREE.Vector3(1.8, 1.4, 1.2);
    const foams = []; const foamAt = (q) => { if (foams.length > 34) return; const m = new THREE.Mesh(new THREE.SphereGeometry(0.09 + Math.random() * 0.1, 12, 10), F.C(0xffffff)); m.position.set(q.x + (Math.random() - 0.5) * 0.25, q.y + (Math.random() - 0.5) * 0.2, 0.75 + Math.random() * 0.12); scene.add(m); foams.push(m); };
    step = (dt) => { const q = ptr.seen ? hit(new THREE.Vector3(0, 0, 1), -0.95) : null; if (q) mid.set(clamp(q.x, -2.4, 2.4), clamp(q.y, 0.25, 2.3), 0.95); br.position.lerp(mid, Math.min(1, dt * 14)); br.rotation.set(1.25, 0, Math.sin(t * 9) * (ptr.down ? 0.15 : 0)); const on = Math.abs(br.position.x - pet.x) < 1.0 && br.position.y < 1.9; pet.look = clamp((br.position.x - pet.x) * 0.5, -0.5, 0.5);
      if (px && on && ptr.down) { const d = px.distanceTo(br.position); set(progress + d * 0.055); foam += d; if (foam > 0.4) { foam = 0; foamAt(br.position); fx.add('bubble', br.position.x, br.position.y, 1.1, 2); beep(300 + Math.random() * 200, 0.04, 'sine', 0.05); if (Math.random() < 0.25) love(1); } if (progress >= 1) { br.visible = false; foams.forEach((m) => { scene.remove(m); m.geometry.dispose(); }); fx.add('spark', pet.x, 1.2, 0.9, 16); finish(tx('So clean and shiny!', 'איזו פרווה נקייה ומבריקה!')); } } px = (px || new THREE.Vector3()).copy(br.position); };
  }

  const cv = R.domElement; cv.onpointerdown = (e) => { ptr.x = e.clientX; ptr.y = e.clientY; ptr.down = ptr.seen = true; tap?.(); }; cv.onpointermove = (e) => { ptr.x = e.clientX; ptr.y = e.clientY; ptr.seen = true; }; const onUp = () => { ptr.down = false; }; cv.onpointerup = cv.onpointercancel = cv.onpointerleave = onUp;
  addEventListener('resize', size); addEventListener('keydown', key, true); size(); set(0);
  live = { kind, close, pet, get progress() { return progress; }, get ended() { return ended; } };
  const frame = (now) => { if (!alive) return; const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt; step?.(dt); pet.update(dt); fx.update(dt); R.render(scene, cam); requestAnimationFrame(frame); }; requestAnimationFrame(frame);
}
function butterfly() { const g = new THREE.Group(); for (const s of [-1, 1]) { const w = new THREE.Group(); w.userData.wing = s; for (const [y, r, c] of [[0.1, 0.17, 0xff8fc4], [-0.1, 0.12, 0xffd34e]]) { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 20), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })); m.position.set(s * r * 0.9, y, 0); w.add(m); } g.add(w); } F.P(g, new THREE.CapsuleGeometry(0.025, 0.24, 4, 8), 0x4a2f6b, 0, 0, 0); return g; }
