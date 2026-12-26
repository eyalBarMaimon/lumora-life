// The film projector: plays a directed 3D film (sets, actors, shots, subtitles) into a picture that hangs on the cinema screen.
import * as THREE from 'three';
import { P } from '../world/furniture.js';
import { PROPS } from '../world/props.js';
import { createBatch, toon, basic } from '../world/mats.js';
import { haloTex } from './cast.js';
import { L } from '../core/i18n.js';
import { withTakes } from './takes.js';
const ease = (k) => k * k * (3 - 2 * k), lerp = (a, b, k) => a + (b - a) * k, V = (a) => new THREE.Vector3(...a);
export const ASPECT = 2.5;

function setKit() {
  const g = new THREE.Group(), deco = new THREE.Group(), live = [];
  const S = {
    THREE, g, P, toon, basic, PROPS, live, deco,
    put(o, x = 0, z = 0, ry = 0, s = 1, y = 0) { o.position.set(x, (S.ground ? S.ground(x, z) : 0) + y, z); o.rotation.y = ry; o.scale.multiplyScalar(s); deco.add(o); return o; }, liveAdd(o, x = 0, y = 0, z = 0) { o.position.set(x, y, z); g.add(o); live.push(o); return o; },
    land(size, seg, c, f, { c2 = null, flat = false } = {}) { S.ground = f; const q = new THREE.PlaneGeometry(size, size, seg, seg).rotateX(-Math.PI / 2), p = q.attributes.position, col = new Float32Array(p.count * 3), a = new THREE.Color(c), b = new THREE.Color(c2 ?? c), m = new THREE.Color(); for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, f(x, z)); m.copy(a).lerp(b, 0.5 + 0.5 * Math.sin(x * 0.6 + Math.sin(z * 0.5) * 2) * Math.cos(z * 0.45)); m.toArray(col, i * 3); } q.setAttribute('color', new THREE.BufferAttribute(col, 3)); q.computeVertexNormals(); const o = new THREE.Mesh(q, toon(0xffffff, { vertexColors: true, flatShading: flat })); o.receiveShadow = true; g.add(o); return o; },
    stars(n = 500, r = 150, size = 1.5, low = 0.04) { const pos = [], col = []; for (let i = 0; i < n; i++) { const rn = (m) => ((Math.sin(i * m + 2.3) * 43758.5453) % 1 + 1) % 1, a = rn(12.9898) * 6.2832, h = low + (1 - low) * rn(78.233), q = Math.sqrt(1 - h * h), b = 0.55 + ((i * 7) % 10) / 22; pos.push(Math.cos(a) * q * r, h * r, Math.sin(a) * q * r); col.push(b, b, b * (i % 4 ? 1 : 0.75)); } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); const o = new THREE.Points(q, new THREE.PointsMaterial({ size: size * 2.4, sizeAttenuation: false, vertexColors: true, transparent: true, map: haloTex(), blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); g.add(o); return o; },
    halo(c, s, x, y, z, o = 0.8) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); m.scale.setScalar(s); m.position.set(x, y, z); g.add(m); return m; },
    // drifting specks: fireflies, bubbles, snow, dust
    motes(n, box, { c = 0xffe9a0, size = 0.16, v = [0, 0.3, 0], sway = 0.5, at = [0, 0, 0] } = {}) { const q = new THREE.BufferGeometry(), a = new Float32Array(n * 3), sd = Array.from({ length: n }, (_, i) => [((i * 0.618) % 1), ((i * 0.381 + 0.2) % 1), ((i * 0.754 + 0.4) % 1), i * 1.7]); q.setAttribute('position', new THREE.BufferAttribute(a, 3)); const o = new THREE.Points(q, new THREE.PointsMaterial({ size, color: c, map: haloTex(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); o.frustumCulled = false; o.position.set(...at); g.add(o); const md = (x) => ((x % 1) + 1) % 1; S.ticks.push((t) => { sd.forEach((s, i) => { a[i * 3] = (md(s[0] + v[0] * t / box[0]) - 0.5) * box[0] + Math.sin(t * 0.9 + s[3]) * sway; a[i * 3 + 1] = md(s[1] + v[1] * t / box[1]) * box[1]; a[i * 3 + 2] = (md(s[2] + v[2] * t / box[2]) - 0.5) * box[2] + Math.cos(t * 0.8 + s[3]) * sway; }); q.attributes.position.needsUpdate = true; }); return o; },
    ticks: [], sky: ['#0d1440', '#2a2f7a', '#6a5bb8'], fog: [0x3a3f88, 18, 80], hemi: [0x9fb0ff, 0x4a3f78, 1.3], sun: [0xcfd8ff, 1.6, [6, 12, 8]],
    done() { const b = createBatch(100000); deco.updateMatrixWorld(true); const keep = []; deco.traverse((o) => { if (!o.isMesh) return; if (o.material.transparent) keep.push(o); else b.addMatrix(o.geometry, o.material, o.matrixWorld, { shadow: o.castShadow, receive: true }); }); b.build(g); for (const o of keep) { o.matrixWorld.decompose(o.position, o.quaternion, o.scale); g.add(o); } const c = document.createElement('canvas'); c.width = 4; c.height = 256; const x = c.getContext('2d'), gr = x.createLinearGradient(0, 0, 0, 256); S.sky.forEach((q, i) => gr.addColorStop(0.5 * i / (S.sky.length - 1), q)); gr.addColorStop(1, S.sky.at(-1)); x.fillStyle = gr; x.fillRect(0, 0, 4, 256); S.skyTex = new THREE.CanvasTexture(c); S.skyTex.colorSpace = THREE.SRGBColorSpace; return S; },
  };
  return S;
}

export function createFilm(film, { quality = 'high', onSay, onEnd, score } = {}) {
  const def = withTakes(film);
  const W = quality === 'high' ? 1280 : quality === 'medium' ? 960 : 640, H = Math.round(W / ASPECT);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(38, ASPECT, 0.1, 420); scene.add(cam);
  const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: quality === 'high' ? 4 : 0 });
  const hemi = new THREE.HemisphereLight(0xffffff, 0x888888, 1), sun = new THREE.DirectionalLight(0xffffff, 1.5), rim = new THREE.DirectionalLight(0xbfc8ff, 0.7); scene.add(hemi, sun, sun.target, rim); rim.position.set(-4, 6, -9);
  sun.castShadow = quality !== 'low'; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 0.5, far: 60 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(200, 32, 24), new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false, depthWrite: false })); dome.renderOrder = -10; scene.add(dome);
  // title cards and the fade to black are held in front of the lens
  const cardC = document.createElement('canvas'); cardC.width = 1280; cardC.height = 512; const cardT = new THREE.CanvasTexture(cardC); cardT.colorSpace = THREE.SRGBColorSpace;
  const lens = (m, o) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m); q.renderOrder = o; q.position.z = -0.5; q.frustumCulled = false; cam.add(q); return q; }, card = lens(new THREE.MeshBasicMaterial({ map: cardT, transparent: true, opacity: 0, depthTest: false, depthWrite: false, fog: false, toneMapped: false }), 900), black = lens(new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 1, depthTest: false, depthWrite: false, fog: false }), 901);
  const starts = []; let dur = 0; for (const s of def.shots) { starts.push(dur); dur += s.d; }
  const sets = {}, cast = {}, todo = [...Object.keys(def.sets).map((k) => () => { const S = setKit(); def.sets[k](S); S.done(); S.g.visible = false; scene.add(S.g); sets[k] = S; }), () => { for (const k in def.cast) { let a = def.cast[k](); if (a.isObject3D) a = { g: a, face: {}, h: 1, update() {}, thing: true }; a.g.visible = false; scene.add(a.g); cast[k] = a; } }];
  const A = { t: 0, i: -1, dur, ready: false, ended: false, line: null, texture: rt.texture, scene, cam, sets, cast, set: null, def };
  const drawCard = (lines) => { const x = cardC.getContext('2d'); x.clearRect(0, 0, 1280, 512); x.textAlign = 'center'; x.textBaseline = 'middle'; x.direction = /[֐-׿]/.test(lines.map((l) => l[0]).join('')) ? 'rtl' : 'ltr'; for (const [txt, y, size, c = '#ffffff'] of lines) { x.font = `800 ${size}px Rubik, Arial, sans-serif`; x.lineJoin = 'round'; x.lineWidth = size * 0.17; x.strokeStyle = 'rgba(28,16,66,.72)'; x.strokeText(txt, 640, y); x.fillStyle = c; x.fillText(txt, 640, y); } cardT.needsUpdate = true; };
  let tracks = null, said = 0, vo = 0; const tmp = new THREE.Vector3(), tp = new THREE.Vector3(), tl = new THREE.Vector3();
  const vec = (a, set) => (a.length === 2 ? [a[0], set.ground ? set.ground(a[0], a[1]) : 0, a[1]] : a);
  function enter(i) {
    const s = def.shots[i], set = sets[s.set || def.shots.slice(0, i).reverse().find((q) => q.set).set] || Object.values(sets)[0]; /* scenery that could not be built must not stop the film */ A.i = i; A.shot = s; A.set = set; said = 0; for (const k in sets) sets[k].g.visible = sets[k] === set;
    dome.material.map = set.skyTex; dome.material.needsUpdate = true; scene.fog = set.fog ? new THREE.Fog(set.fog[0], set.fog[1], set.fog[2]) : null; hemi.color.setHex(set.hemi[0]); hemi.groundColor.setHex(set.hemi[1]); hemi.intensity = set.hemi[2]; sun.color.setHex(set.sun[0]); sun.intensity = set.sun[1]; rim.intensity = set.rim ?? 0.7; if (s.mood) score?.mood(s.mood);
    tracks = {}; for (const k in cast) { const a = cast[k], tr = s.act?.[k]; a.g.visible = !!tr; if (!tr) continue; let p = [0, 0, 0], r = 0, q = {}; tracks[k] = (Array.isArray(tr[0]) ? tr : [[0, tr]]).map(([t, o]) => { const n = { m: 'idle', f: q.f || 'happy', s: q.s ?? 1, rx: q.rx ?? 0, rz: q.rz ?? 0, look: null, turn: 0, nod: 0, ...o, t }; n.p = o.p ? vec(o.p, set) : p; if (o.to) n.to = vec(o.to, set); if (o.r === undefined) n.r = n.to ? Math.atan2(n.to[0] - n.p[0], n.to[2] - n.p[2]) : r; if (typeof n.r === 'number') r = n.r; p = n.to || n.p; q = n; return n; }); a.fresh = true; }
    s.on?.(A); if (s.card) drawCard(s.card(L)); if (s.sfx) for (const q of s.sfx) q.done = false;
  }
  function frame(dt) {
    const s = A.shot, lt = A.t - starts[A.i], k = Math.min(1, lt / s.d), set = A.set;
    for (const n in tracks) {
      const tr = tracks[n], a = cast[n]; let j = 0; while (j < tr.length - 1 && tr[j + 1].t <= lt) j++; const o = tr[j], end = tr[j + 1]?.t ?? s.d, q = Math.min(1, (lt - o.t) / Math.max(0.01, end - o.t)); a.g.position.set(...o.p);
      if (o.to) { const e = o.ease ? ease(q) : q; a.g.position.set(lerp(o.p[0], o.to[0], e), lerp(o.p[1], o.to[1], e), lerp(o.p[2], o.to[2], e)); if (set.ground && !o.fly) a.g.position.y = set.ground(a.g.position.x, a.g.position.z); if (o.arc) a.g.position.y += Math.sin(e * Math.PI) * o.arc; }
      let r = o.r; if (typeof r === 'string') { const b = cast[r].g.position; r = Math.atan2(b.x - a.g.position.x, b.z - a.g.position.z); } let dr = ((r - a.g.rotation.y + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; a.g.rotation.y += a.fresh ? dr : dr * Math.min(1, dt * 7); a.g.rotation.x = o.rx; a.g.rotation.z = o.rz; if (!a.size) a.size = a.g.scale.x; a.g.scale.setScalar(a.size * (Array.isArray(o.s) ? lerp(o.s[0], o.s[1], ease(q)) : o.s)); a.fresh = false;
      a.mode = o.m; a.turn = o.turn; a.nod = o.nod; if (o.set) Object.assign(a, o.set); if (!a.thing) { a.face.mood = o.f; a.face.lookX = o.look ? o.look[0] : 0; a.face.lookY = o.look ? o.look[1] : 0; a.face.talk = A.line?.who === n; } a.update(dt);
    }
    const say = s.say || []; while (said < say.length && say[said][0] <= lt) { const [at, who, en, he] = say[said], txt = L({ en, he }); A.line = { who, txt, end: starts[A.i] + Math.min(say[said + 1]?.[0] ?? s.d, at + Math.max(1.8, txt.length * 0.078)) }; said++; onSay?.(A.line, def.names?.[who]); }
    if (A.line && A.t >= A.line.end) { A.line = null; onSay?.(null); } if (A.line && cast[A.line.who]) { vo -= dt; if (vo <= 0) { score?.voice(def.voices?.[A.line.who] ?? 1); vo = 0.1 + Math.random() * 0.09; } }
    for (const q of s.sfx || []) if (!q.done && lt >= q[0]) { q.done = true; score?.sfx(q[1]); }
    s.tick?.(A, lt, k, dt); for (const f of set.ticks) f(A.t, dt);
    const c = s.cam, e = s.lin ? k : ease(k), at = (v, out) => (typeof v === 'string' ? out.copy(cast[v].g.position).add(tmp.set(0, cast[v].h * 0.62, 0)) : out.set(...v)); const p1 = c[2] || c[0], l1 = c[3] || c[1]; at(c[0], tp); if (c[2]) tp.lerp(V(p1), e); at(c[1], tl); if (c[3]) { const b = at(l1, new THREE.Vector3()); tl.lerp(b, e); }
    if (s.follow) { const f = cast[s.follow].g.position; tp.add(f); tl.add(f); } tp.x += Math.sin(A.t * 0.7) * 0.02; tp.y += Math.sin(A.t * 0.9) * 0.015; if (s.shake) { tp.x += Math.sin(A.t * 47) * s.shake; tp.y += Math.sin(A.t * 53) * s.shake; }
    cam.position.copy(tp); cam.up.set(0, 1, 0); cam.lookAt(tl); const fov = Array.isArray(c[4]) ? lerp(c[4][0], c[4][1], e) : c[4] || 36; if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); } const h = 2 * 0.5 * Math.tan(fov * Math.PI / 360); card.scale.set(h * ASPECT, h, 1); black.scale.set(h * ASPECT * 1.1, h * 1.1, 1);
    dome.position.copy(cam.position); const d = set.sun[2]; sun.target.position.set(tl.x, 0, tl.z); sun.position.set(tl.x + d[0] * 1.6, d[1] * 1.6, tl.z + d[2] * 1.6);
    const fi = s.in ?? 0, fo = s.out ?? 0; black.material.opacity = Math.max(fi ? 1 - Math.min(1, lt / fi) : 0, fo ? 1 - Math.min(1, (s.d - lt) / fo) : 0); black.visible = black.material.opacity > 0.001; const ct = s.cardT || [0.4, s.d - 0.4]; card.material.opacity = s.card ? Math.min(1, Math.max(0, Math.min((lt - ct[0]) / 0.7, (ct[1] - lt) / 0.6))) : 0; card.visible = card.material.opacity > 0.001;
  }
  A.build = () => { if (todo.length) { try { todo.shift()(); } catch (e) { console.error('film ' + def.id, e); } } A.ready = !todo.length; if (A.ready && A.i < 0) enter(0); return A.ready; };
  A.update = (dt) => { if (!A.ready || A.ended) return; A.t += dt; if (A.t >= dur) { A.t = dur - 0.001; A.ended = true; A.line = null; onSay?.(null); } let i = starts.length - 1; while (starts[i] > A.t) i--; if (i !== A.i) { A.line = null; onSay?.(null); enter(i); } frame(dt); };
  A.seek = (t) => { while (!A.build()); A.ended = false; A.t = Math.max(0, t - 0.6); let i = starts.length - 1; while (starts[i] > t) i--; A.t = Math.max(starts[i], t - 1.2); enter(i); while (A.t < t) { A.t = Math.min(t, A.t + 0.05); frame(0.05); } };
  A.render = (renderer) => { if (!A.ready) return; const old = renderer.getRenderTarget(); scene.updateMatrixWorld(); renderer.setRenderTarget(rt); renderer.shadowMap.needsUpdate = true; renderer.render(scene, cam); renderer.setRenderTarget(old); };
  A.dispose = () => { scene.traverse((o) => { if (o.geometry && !o.geometry.userData.cached) o.geometry.dispose(); if (o.isLight) o.dispose?.(); }); for (const k in sets) sets[k].skyTex.dispose(); cardT.dispose(); rt.dispose(); };
  A.starts = starts; return A;
}
