// Everything you see and hear while riding: dust and exhaust, tyre marks, turbo flames, wind streaks, headlights at
// night, the speedometer and a soft engine sound. All pooled, so a long drive creates no garbage.
import * as THREE from 'three';
import { groundAt } from './terrain.js';

const rand = (a, b) => a + Math.random() * (b - a);
function softDot() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
}
// headlight pool on the road: two soft cones that start at the lamps
function beamTexture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 256; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 256, 0, 0); g.addColorStop(0, 'rgba(255,240,196,.85)'); g.addColorStop(0.5, 'rgba(255,240,196,.32)'); g.addColorStop(1, 'rgba(255,240,196,0)');
  x.filter = 'blur(7px)'; x.fillStyle = g;
  for (const s of [-1, 1]) { x.beginPath(); x.moveTo(64 + s * 12, 250); x.lineTo(64 + s * 28, 250); x.lineTo(64 + s * 54, 10); x.lineTo(64 - s * 4, 10); x.fill(); }
  return new THREE.CanvasTexture(c);
}

export function createRideFX(scene) {
  const dot = softDot();
  // ---------- puffs (sprites): dust, exhaust smoke, turbo flames
  const puffs = [];
  for (let i = 0; i < 70; i++) {
    const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, transparent: true, opacity: 0, depthWrite: false }));
    m.visible = false; scene.add(m); puffs.push({ m, life: 0, max: 1, vx: 0, vy: 0, vz: 0, s0: 1, s1: 2, o: 0.5 });
  }
  let pi = 0;
  function puff(x, y, z, vx, vy, vz, color, s0, s1, life, o, glow = false) {
    const p = puffs[pi++ % puffs.length];
    p.m.position.set(x, y, z); Object.assign(p, { vx, vy, vz, s0, s1, life, max: life, o });
    p.m.material.color.setHex(color); p.m.material.blending = glow ? THREE.AdditiveBlending : THREE.NormalBlending; p.m.visible = true;
  }
  // ---------- tyre marks: a ring buffer of flat dark strips that fade out
  const MARKS = 160, markGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const marks = new THREE.InstancedMesh(markGeo, new THREE.MeshBasicMaterial({ color: 0x1c1a22, transparent: true, opacity: 0.38, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), MARKS);
  marks.frustumCulled = false; marks.renderOrder = 2; scene.add(marks);
  const markLife = new Float32Array(MARKS), dm = new THREE.Object3D(); let mi = 0;
  const markData = Array.from({ length: MARKS }, () => ({ x: 0, y: -99, z: 0, r: 0, l: 1, w: 0.1 }));
  const setMark = (i, k) => { const d = markData[i]; dm.position.set(d.x, d.y, d.z); dm.rotation.set(0, d.r, 0); dm.scale.set(Math.max(0.0001, d.w * k), 1, Math.max(0.0001, d.l)); dm.updateMatrix(); marks.setMatrixAt(i, dm.matrix); };
  for (let i = 0; i < MARKS; i++) setMark(i, 0);
  const lastTyre = [null, null];
  function tyre(side, x, z, w) {
    const l = lastTyre[side], y = groundAt(x, z) + 0.035;
    if (l) { const dx = x - l.x, dz = z - l.z, len = Math.hypot(dx, dz); if (len < 0.35) return; if (len < 3) { const i = mi++ % MARKS; Object.assign(markData[i], { x: (x + l.x) / 2, y, z: (z + l.z) / 2, r: Math.atan2(dx, dz), l: len + 0.05, w }); markLife[i] = 5; setMark(i, 1); } }
    lastTyre[side] = { x, z };
  }
  // ---------- wind streaks beside the road at high speed
  const STREAKS = 34, streakM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false });
  const streaks = new THREE.InstancedMesh(new THREE.BoxGeometry(0.03, 0.03, 1), streakM, STREAKS); streaks.frustumCulled = false; scene.add(streaks);
  const sd = Array.from({ length: STREAKS }, () => ({ x: 0, y: -99, z: 0, on: false }));
  // ---------- headlights
  const beam = new THREE.Mesh(new THREE.PlaneGeometry(9, 17).rotateX(-Math.PI / 2).rotateY(Math.PI), new THREE.MeshBasicMaterial({ map: beamTexture(), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -3 }));
  beam.visible = false; beam.renderOrder = 3; scene.add(beam);

  // ---------- speedometer
  const el = document.createElement('div'); el.className = 'speedo'; el.dir = 'ltr';
  el.innerHTML = '<svg viewBox="0 0 120 120"><path class="sp-track" d="M25 95 A50 50 0 1 1 95 95"/><path class="sp-val" pathLength="100" d="M25 95 A50 50 0 1 1 95 95"/></svg><b>0</b><small></small><div class="sp-turbo"><i></i></div>';
  document.getElementById('ui').append(el);
  const val = el.querySelector('.sp-val'), num = el.querySelector('b'), unit = el.querySelector('small'), tank = el.querySelector('.sp-turbo i');
  let shownKmh = -1, shownTank = -1;

  // ---------- engine sound (created on the first ride, after a user gesture)
  let audio = null;
  function engine(on, k, kind, turbo) {
    if (!audio) {
      if (!on || !(navigator.userActivation?.hasBeenActive ?? true)) return;
      try {
        const a = new (window.AudioContext || window.webkitAudioContext)(), o1 = a.createOscillator(), o2 = a.createOscillator(), f = a.createBiquadFilter(), g = a.createGain();
        const len = a.sampleRate, buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
        const n = a.createBufferSource(), nf = a.createBiquadFilter(), ng = a.createGain(); n.buffer = buf; n.loop = true; nf.type = 'bandpass'; nf.frequency.value = 700; ng.gain.value = 0;
        o1.type = 'sawtooth'; o2.type = 'triangle'; f.type = 'lowpass'; g.gain.value = 0;
        o1.connect(f); o2.connect(f); f.connect(g); g.connect(a.destination); n.connect(nf); nf.connect(ng); ng.connect(a.destination); o1.start(); o2.start(); n.start();
        audio = { a, o1, o2, f, g, nf, ng };
      } catch { audio = { dead: true }; }
    }
    if (audio.dead) return;
    const t = audio.a.currentTime, motor = kind === 'motor' ? 1 : kind === 'electric' ? 0.35 : 0, hz = kind === 'electric' ? 180 + k * 420 : 46 + k * 105 + (turbo ? 26 : 0);
    audio.o1.frequency.setTargetAtTime(hz, t, 0.08); audio.o2.frequency.setTargetAtTime(hz * (kind === 'electric' ? 2 : 0.5), t, 0.08); audio.f.frequency.setTargetAtTime(220 + k * 900, t, 0.1);
    audio.g.gain.setTargetAtTime(on ? motor * (0.016 + k * 0.022) : 0, t, 0.12);
    audio.nf.frequency.setTargetAtTime(400 + k * 1100, t, 0.15); audio.ng.gain.setTargetAtTime(on ? k * k * 0.03 : 0, t, 0.15);   // wind / wheels on the road
  }
  document.addEventListener('visibilitychange', () => { if (audio?.a) document.hidden ? audio.a.suspend() : audio.a.resume(); });

  let acc = 0;
  function update(dt, { riding, player, night = 0, unitText = 'km/h', sound = true }) {
    const v = player.vehicle, r = player.ride, active = riding && v && player.mode === 'ground', k = active ? Math.min(1, player.speedNow / 40) : 0;
    const kind = !v ? 'none' : v.model === 'escooter' ? 'electric' : v.kind === 'kick' || v.kind === 'bike' ? 'human' : 'motor', car = v && (v.kind === 'car' || v.kind === 'sport');
    engine(active && sound, k, kind, r.turbo);
    // speedometer
    el.classList.toggle('on', !!active);
    if (active) {
      const kmh = Math.round(player.speedNow * 3.6), tk = Math.round(r.tank * 100);
      if (kmh !== shownKmh) { shownKmh = kmh; num.textContent = kmh; val.style.strokeDashoffset = String(100 - Math.min(100, kmh / 1.75)); }
      if (tk !== shownTank) { shownTank = tk; tank.style.width = tk + '%'; }
      if (unit.textContent !== unitText) unit.textContent = unitText;
      el.classList.toggle('turbo', r.turbo);
    }
    const sin = Math.sin(player.rot), cos = Math.cos(player.rot), px = player.pos.x, py = player.pos.y, pz = player.pos.z;
    const at = (side, back) => [px + cos * side - sin * back, pz - sin * side - cos * back];
    if (active) {
      const rear = car ? 2.05 : 0.75, half = car ? 0.85 : 0;
      acc += dt;
      if (acc > 0.028) {
        acc = 0;
        const slide = r.brake > 0.4 && player.speedNow > 5 || r.skid > 0.35;
        if (slide) for (const s of car ? [-1, 1] : [0]) { const [x, z] = at(s * half, rear); puff(x, py + 0.15, z, rand(-0.6, 0.6), rand(0.4, 1), rand(-0.6, 0.6), 0xf2f0ee, 0.3, 1.5, 0.8, 0.45); }
        else if (player.speedNow > 9 && Math.random() < 0.55) { const [x, z] = at(rand(-1, 1) * (half || 0.1), rear); puff(x, py + 0.1, z, rand(-0.4, 0.4), rand(0.2, 0.7), rand(-0.4, 0.4), 0xe8dcc6, 0.15, 0.85, 0.7, 0.28); }
        if (r.turbo && kind !== 'human') for (const s of car ? [-1, 1] : [0.18]) { const [x, z] = at(s * (car ? 0.42 : 1), rear + 0.2), b = player.speedNow * 0.84; for (const [c, s0] of [[0x59c7ff, 0.34], [0xffa63d, 0.5]]) puff(x, py + (car ? 0.38 : 0.42), z, sin * b + rand(-0.3, 0.3), rand(-0.1, 0.3), cos * b + rand(-0.3, 0.3), c, s0, 0.06, 0.26, 0.95, true); }
        else if (kind === 'motor' && r.throttle && player.speedNow < 14) { const [x, z] = at(0.35, rear + 0.2); puff(x, py + 0.32, z, -sin * 0.8, 0.4, -cos * 0.8, 0xc9ccd6, 0.12, 0.6, 0.7, 0.3); }
      }
      if ((r.brake > 0.4 && player.speedNow > 4) || r.skid > 0.35) { const w = car ? 0.17 : 0.09; if (car) for (const i of [0, 1]) { const [x, z] = at(i ? half : -half, rear); tyre(i, x, z, w); } else { const [x, z] = at(0, 0.6); tyre(0, x, z, w); } }
      else lastTyre[0] = lastTyre[1] = null;
    } else lastTyre[0] = lastTyre[1] = null;
    // puffs
    for (const p of puffs) {
      if (p.life <= 0) continue;
      p.life -= dt; if (p.life <= 0) { p.m.visible = false; continue; }
      const q = p.life / p.max; p.m.position.x += p.vx * dt; p.m.position.y += p.vy * dt; p.m.position.z += p.vz * dt;
      p.m.scale.setScalar(p.s0 + (p.s1 - p.s0) * (1 - q)); p.m.material.opacity = p.o * q;
    }
    // tyre marks fade
    for (let i = 0; i < MARKS; i++) if (markLife[i] > 0) { markLife[i] -= dt; if (markLife[i] < 1.2) setMark(i, Math.max(0, markLife[i] / 1.2)); }
    marks.instanceMatrix.needsUpdate = true;
    // wind streaks
    const wind = active ? Math.max(0, (player.speedNow - 20) / 22) : 0;
    streakM.opacity += (Math.min(0.55, wind * 0.6) - streakM.opacity) * Math.min(1, dt * 5);
    streaks.visible = streakM.opacity > 0.01;
    if (streaks.visible) {
      for (let i = 0; i < STREAKS; i++) {
        const q = sd[i], dx = q.x - px, dz = q.z - pz, f = dx * sin + dz * cos;
        if (!q.on || f < -9 || f > 40 || Math.abs(dx * cos - dz * sin) > 12) { const side = (Math.random() < 0.5 ? -1 : 1) * rand(1.9, 7), [x, z] = at(side, -rand(14, 38)); q.x = x; q.z = z; q.y = py + rand(0.5, 4.5); q.on = true; }
        dm.position.set(q.x, q.y, q.z); dm.rotation.set(0, player.rot, 0); dm.scale.set(1, 1, 1 + player.speedNow * 0.07); dm.updateMatrix(); streaks.setMatrixAt(i, dm.matrix);
      }
      streaks.instanceMatrix.needsUpdate = true;
    }
    // headlights
    const lit = active && kind !== 'none' && v.model !== 'skate' && v.model !== 'kick' ? Math.max(0, Math.min(1, night)) : 0;
    beam.visible = lit > 0.05;
    if (beam.visible) { const [x, z] = at(0, -(car ? 10 : 9.2)); beam.position.set(x, py + 0.06, z); beam.rotation.y = player.rot; beam.scale.set(car ? 1 : 0.5, 1, 1); beam.material.opacity = lit * 0.75; }
  }
  return { update, get stats() { return { puffs: puffs.filter((p) => p.life > 0).length, marks: markLife.filter((l) => l > 0).length, streaks: streaks.visible, beam: beam.visible }; } };
}
