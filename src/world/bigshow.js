// The big show on the stage of the central plaza: the artists of Lumora play their songs one after the other, with a troupe of dancers,
// moving light beams, lasers, fire, smoke, confetti, a glowing floor, a screen with the words and a crowd with light sticks.
// The player can dance, clap to the beat, switch to the TV cameras and ask the artists for an autograph.
import * as THREE from 'three';
import { Lamp } from './lightrig.js';
import * as F from './furniture.js';
import { basic, Q } from './mats.js';
import { crowdMesh, troupe, liveScreen, STEPS } from './concert.js';
import { ACTS, actById } from '../game/concertdata.js';
import { createSongs } from '../core/songs.js';
import { duckMusic } from '../core/music.js';
import { st, markDirty, addXP, changeNeeds } from '../core/state.js';
import { bus } from '../core/events.js';
import { L } from '../core/i18n.js';
import { h, icon, ui, toast, openPanel, closePanel, panelOpen } from '../ui/dom.js';
const PI = Math.PI, P = F.P, tx = (en, he) => ({ en, he }), T = (en, he) => L({ en, he }), hex = (c) => '#' + c.toString(16).padStart(6, '0');

export function createBigShow({ g, ids, stage, colliders, zones, player, cam, burst }) {
  const HI = { high: 1, medium: 0.65, low: 0.35 }[Q.level] || 0.65, sound = () => st().settings.sound !== false, songs = createSongs(() => (sound() ? 0.2 + (st().settings.musicVol ?? 0.5) * 0.8 : 0)), acts = ids.map((id) => actById[id]);
  const add = (o) => (g.add(o), o), W = (x, z) => [stage.x + x * Math.cos(stage.ry) + z * Math.sin(stage.ry), stage.z - x * Math.sin(stage.ry) + z * Math.cos(stage.ry)];
  // ---------- screen, side lights, truss ----------
  const scr = liveScreen(768, 288), screen = add(new THREE.Mesh(new THREE.PlaneGeometry(9.6, 3.6), new THREE.MeshBasicMaterial({ map: scr.tex }))); screen.position.set(0, 5.5, -2.55);
  const glow = [], shine = (c) => { const m = new THREE.MeshBasicMaterial({ color: c }); glow.push(m); return m; }, rig = new THREE.Group(); add(rig); P(rig, F.BX(11, 0.34, 0.34), 0xd8d2ff, 0, 7.75, 1.9);
  for (const s of [-1, 1]) { P(rig, F.CY(0.16, 0.2, 9, 10), 0xd8d2ff, s * 5.5, 3.2, 1.9); for (let i = 0; i < 6; i++) P(rig, F.BX(0.5, 0.82, 0.12), shine(0xffffff), s * 5.5, 1.1 + i * 0.98, 2.12); P(rig, F.RB(1.1, 1.0, 0.9, 0.1), 0x15112e, s * 5.6, -0.65, 3.0); P(rig, F.CY(0.34, 0.34, 0.06, 20), 0x3b3570, s * 5.6, -0.65, 3.47, 0, PI / 2); }
  P(rig, F.BX(9.4, 0.14, 0.1), shine(0xffffff), 0, -0.12, 3.12);
  // the glowing floor
  const NX = 12, NZ = 7, tiles = add(new THREE.InstancedMesh(new THREE.PlaneGeometry(0.73, 0.73).rotateX(-PI / 2), basic(0xffffff), NX * NZ)), tm = new THREE.Matrix4(), tc = new THREE.Color(); for (let i = 0; i < NX * NZ; i++) { tiles.setMatrixAt(i, tm.makeTranslation(-4.29 + (i % NX) * 0.78, 0.03, 2.5 - Math.floor(i / NX) * 0.78)); tiles.setColorAt(i, tc.set(0x2a1f66)); } tiles.frustumCulled = false; let tb = -1;
  // ---------- the crowd in front ----------
  const spots = []; for (let z = 6.2; z < 15.4; z += 1.05) for (let x = -9.5; x <= 9.5; x += 0.98) { if (Math.abs(x) < 1.25 || Math.abs(x) > 6 + (z - 6) * 0.5 || Math.random() > 0.55 + 0.3 * HI) continue; const px = x + (Math.random() - 0.5) * 0.45, pz = z + (Math.random() - 0.5) * 0.45, [wx, wz] = W(px, pz); if (Math.hypot(wx, wz) > 6.6 && !colliders.some((c) => (c.r !== undefined ? Math.hypot(c.x - wx, c.z - wz) < c.r + 0.35 : wx > c.minX - 0.35 && wx < c.maxX + 0.35 && wz > c.minZ - 0.35 && wz < c.maxZ + 0.35))) spots.push([px, -1.2, pz, PI + Math.atan2(px, pz) * 0.6]); }
  const crowd = crowdMesh(spots); add(crowd.mesh);
  // ---------- beams, lasers, fire, smoke, confetti ----------
  const fxMat = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false });
  const bg = new THREE.ConeGeometry(0.85, 13, 16, 1, true).translate(0, -6.5, 0), beams = Array.from({ length: 10 }, (_, i) => { const m = add(new THREE.Mesh(bg, fxMat(0xffffff, 0.1))); m.position.set(-4.8 + (i % 5) * 2.4, 7.6, i < 5 ? 1.9 : -2.4); return m; });
  const lasers = Array.from({ length: 8 }, (_, i) => { const m = add(new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 34, 5).translate(0, 17, 0), fxMat(0x4dff9a, 0.75))); m.position.set(i % 2 ? 5.3 : -5.3, 1.6, 1.6); m.visible = false; return m; });
  const flames = [-4.5, -2.7, 2.7, 4.5].map((x) => { const q = add(new THREE.Group()); for (const [r, hh, c] of [[0.3, 2.5, 0xff4a0a], [0.19, 1.9, 0xff8a1a], [0.1, 1.2, 0xffd86a]]) q.add(new THREE.Mesh(new THREE.ConeGeometry(r, hh, 10, 1, true).translate(0, hh / 2, 0), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.62, depthWrite: false, fog: false }))); q.position.set(x, 0, 2.85); q.visible = false; return q; });
  const PF = Array.from({ length: 20 }, () => ({ x: -4.6 + Math.random() * 9.2, z: 3.1 - Math.random() * 1.6, p: Math.random(), s: 0.5 + Math.random() * 0.6 })), puffs = add(new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshBasicMaterial({ color: 0xdcd2ff, transparent: true, opacity: 0.11, depthWrite: false }), PF.length)); puffs.frustumCulled = false;
  const CN = Math.round(380 * HI), CC = [0xff4fa3, 0xffd34e, 0x29d3ff, 0x8be08b, 0xffffff, 0x9a5bff], CF = Array.from({ length: CN }, () => ({ y: -9 })), conf = add(new THREE.InstancedMesh(new THREE.PlaneGeometry(0.15, 0.1), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }), CN)); conf.frustumCulled = false; conf.visible = false; for (let i = 0; i < CN; i++) conf.setColorAt(i, tc.set(CC[i % 6]));
  let confT = 0, flameT = 0; const confetti = (sec = 5) => { confT = sec; conf.visible = true; for (const c of CF) { c.x = (Math.random() - 0.5) * 18; c.z = 2 + Math.random() * 14; c.y = 5 + Math.random() * 7; c.v = 1.2 + Math.random() * 1.1; c.r = Math.random() * 6; } }, fires = (s) => { flameT = s; };
  const wash = new Lamp(0xff4fa3, 0, 24, 1.2); wash.position.set(0, 5, 8); add(wash);

  // ---------- the running order ----------
  let act = null, ai = -1, tr = null, phase = 'wait', pt = 0, energy = 0.4, meter = 0, combo = 0, lastBeat = -1, lastPart = '', tick = -1, fw = 0, fwT = 0, duck = false, T0 = 0;
  const data = () => { const s = st(); s.concert = s.concert || { seen: 0, signed: [] }; return s.concert; }, close = () => Math.hypot(player.pos.x - stage.x, player.pos.z - stage.z) < 26;
  const setAct = (i) => { tr?.dispose(); tr = null; ai = i; act = acts[i] || null; if (!act) return; tr = troupe(act, g, { dancers: Q.level === 'low' ? 3 : 6, k: 0.62 }); crowd.U.uA.value.setHex(act.color); crowd.U.uB.value.setHex(act.color2); wash.color.setHex(act.color); lasers.forEach((q, k) => q.material.color.setHex(k % 2 ? act.color2 : act.color)); };
  const begin = (p) => { phase = p; pt = 0; const here = close();
    if (p === 'count') { setAct(-1); songs.start(); } if (p === 'enter') { setAct(ai + 1); songs.start(); songs.cheer(1.1, 2.5); fires(1.1); if (here) toast(`${L(tx('On stage', 'על הבמה'))}: ${L(act.name)}!`, 'good', 3000); }
    if (p === 'song') { songs.play(act.song); lastBeat = -1; lastPart = ''; meter = 0; } if (p === 'bow') { songs.stopSong(); songs.cheer(1.3, 4); confetti(5); if (here) { changeNeeds({ fun: 12 }); addXP(12); } }
    if (p === 'final') { fw = 14; confetti(9); songs.cheer(1.5, 7); if (here) { data().seen++; markDirty(); bus.emit('show', { id: 'concert' }); } } };
  function sign() { if (!act || !['bow', 'enter', 'final'].includes(phase)) return toast(T('Wait for the end of the song', 'מחכים לסוף השיר'), 'info'); const s = data(), a = act, fresh = !s.signed.includes(a.id); if (fresh) { s.signed.push(a.id); markDirty(); addXP(15); }
    openPanel({ title: L(a.name), icon: 'mic', body: h('div', { class: 'cl-end' }, h('div', { class: 'ar-poster', style: { '--a': hex(a.color), '--b': hex(a.color2) } }, icon('mic'), h('b', {}, L(a.name)), h('small', {}, L(a.about)), h('i', {}, T('With love', 'באהבה גדולה'))), h('p', {}, T('Thank you for singing with us tonight!', 'תודה ששרתם איתנו הערב!')), h('p', { class: 'good' }, fresh ? T(`A new autograph! ${s.signed.length} of ${ACTS.length}`, `חתימה חדשה! ${s.signed.length} מתוך ${ACTS.length}`) : T('You already have this autograph', 'החתימה הזאת כבר אצלך')), h('button', { class: 'btn primary', onclick: () => closePanel() }, T('Thank you!', 'תודה!'))) }); }
  const [zx, zz] = W(6.9, 4.6), zone = { kind: 'stall', id: 'show_sign', active: true, x: zx, z: zz, r: 2.2, label: tx('Ask for an autograph', 'לבקש חתימה'), act: sign }; zones.push(zone);

  // ---------- the bar at the bottom: dance, clap, camera ----------
  let mode = 0, dance = false, clapP = 0, posed = false, shot = -1; const cams = [tx('My view', 'המבט שלי'), tx('Close to the stage', 'מקרוב לבמה'), tx('TV cameras', 'מצלמות השידור')], lbl = h('span', {}, ''), fill = h('i'), line = h('div', { class: 'ar-line' }), dot = h('em');
  const B = (ic, en, he, fn, k) => h('button', { class: 'ar-btn', 'data-ar': k, onclick: fn }, icon(ic), h('span', {}, T(en, he)));
  const danceB = B('music', 'Dance', 'לרקוד', () => { dance = !dance; danceB.classList.toggle('on', dance); }, 'dance'), clapB = B('heart', 'Clap', 'למחוא כף', () => clap(), 'clap'), camB = B('camera', 'Camera', 'מצלמה', () => { mode = (mode + 1) % 3; toast(L(cams[mode]), 'info', 1600); }, 'cam');
  const bar = h('div', { class: 'ar-bar hidden' }, line, h('div', { class: 'ar-row' }, danceB, clapB, h('div', { class: 'ar-meter' }, lbl, h('div', { class: 'ar-track' }, fill), dot), camB)); ui().append(bar); let shown = false;
  function clap() { songs.clap(); const s = songs.state(); clapP = 0.25; if (!s || s.t < 0) return; const off = Math.abs(((s.beat + 0.5) % 1) - 0.5) * (60 / s.song.bpm); if (off < 0.13) { combo++; meter = Math.min(1, meter + 0.045 + Math.min(0.05, combo * 0.006)); clapB.classList.add('hit'); setTimeout(() => clapB.classList.remove('hit'), 160); } else { combo = 0; meter = Math.max(0, meter - 0.03); }
    if (meter >= 1) { meter = 0; fires(2); confetti(4); songs.cheer(1.3, 3); changeNeeds({ fun: 8 }); addXP(10); toast(T('The whole plaza is jumping with you!', 'כל הכיכר קופצת איתך!'), 'good'); } }
  const onKey = (e) => { if (shown && e.code === 'KeyC' && !e.repeat && !panelOpen() && !/INPUT|TEXTAREA/.test(document.activeElement?.tagName)) clap(); }; addEventListener('keydown', onKey);
  const v = new THREE.Vector3(), cP = new THREE.Vector3(), cL = new THREE.Vector3(), e3 = new THREE.Euler(), qn = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), tv = (dt, c) => { c.position.copy(cP); c.lookAt(cL); };
  const SHOTS = [[[0, 2.2, 10], [0, 2, 0]], [[-5, 1.4, 6], [0, 1.6, 0]], [[7.5, 5.4, 12], [0, 2, 0]], [[0, 5.6, 15.5], [0, 2.6, 0]], [[4.4, 1.2, 5.4], [-0.8, 1.7, -0.5]]];
  const free = () => { if (posed) { player.pose = null; posed = false; } if (cam.override === tv) cam.override = null; if (shown) { shown = false; bar.classList.add('hidden'); } };

  const self = {
    songs, crowd: spots.length, begin: (p, i) => { if (i !== undefined) ai = i - 1; begin(p); }, clap, get act() { return act; }, get troupe() { return tr; }, get phase() { return phase; }, get meter() { return meter; }, get shown() { return shown; },
    update(dt, near, night) {
      const d = Math.hypot(player.pos.x - stage.x, player.pos.z - stage.z), hear = near && d < 42; T0 += dt; if (hear !== duck) { duck = hear; duckMusic(hear); }
      if (!near) { if (songs.state()) { songs.stopSong(); phase = 'wait'; pt = -1; ai = Math.max(-1, ai - 1); } songs.volume(0); free(); return; }
      pt += dt; songs.volume(Math.max(0, 1 - Math.max(0, d - 9) / 33) ** 1.5); songs.update(); const s = songs.state(), beat = s ? Math.max(0, s.beat) : T0 * 1.6, b1 = Math.floor(beat), hit = 1 - (beat - b1), part = s?.part || '', chorus = part === 'chorus' || part === 'solo', on = phase === 'song' && s && s.t >= 0 ? s : null;
      if (phase === 'wait' && pt > 0.4) begin(ai < 0 ? 'count' : 'enter'); else if (phase === 'count' && pt > 6) begin('enter'); else if (phase === 'enter' && pt > 3) begin('song'); else if (phase === 'song' && (!s || s.over)) begin('bow'); else if (phase === 'bow' && pt > 7) begin(ai < acts.length - 1 ? 'enter' : 'final'); else if (phase === 'final' && pt > 14) { ai = -1; begin('enter'); }
      if (on && b1 !== lastBeat) { lastBeat = b1; dot.classList.remove('p'); void dot.offsetWidth; dot.classList.add('p'); } if (on && part !== lastPart) { if (part === 'chorus') { fires(1.5); songs.cheer(0.6, 1.5); if (!act.calm) confetti(3); } if (part === 'solo') { songs.cheer(0.8, 2); fires(1); } lastPart = part; }
      const want = phase === 'song' ? (act?.calm ? (chorus ? 0.62 : 0.4) : chorus ? 1 : 0.6) + meter * 0.2 : phase === 'bow' || phase === 'final' ? 1 : 0.45; energy += (want - energy) * Math.min(1, dt * 2);
      crowd.U.uBeat.value = beat; crowd.U.uE.value = energy; g.worldToLocal(v.copy(player.pos)); crowd.U.uP.value.copy(v); tr?.update(dt, on, phase === 'bow' || phase === 'final');
      if (phase === 'count') { const n = Math.max(1, Math.ceil(6 - pt)); scr.draw(null, null, { count: n, title: L(tx('The show starts in…', 'המופע מתחיל בעוד…')) }); if (n !== tick) { tick = n; songs.tick(n === 1 ? 880 : 440); } } else if (phase === 'final') scr.draw(act, null, { big: L(tx('Thank you, Lumora!', 'תודה, לומורה!')), sub: L(tx('What a night', 'איזה ערב!')) }); else scr.draw(act, on, phase === 'enter' && act ? { sub: L(act.about) } : {});
      // lights: soft by day, strong in the dark
      const c1 = act?.color ?? 0x7c5cff, c2 = act?.color2 ?? 0x29d3ff, dk = 0.35 + 0.65 * night, slow = act?.calm; glow.forEach((m, i) => m.color.setHex((i + b1) % 2 ? c1 : c2).multiplyScalar(0.55 + (i % 3 === b1 % 3 ? hit * 0.45 : 0)));
      beams.forEach((m, i) => { m.material.color.setHex((i + Math.floor(beat / 4)) % 2 ? c1 : c2); m.material.opacity = dk * (phase === 'count' ? 0.05 : 0.08 + (i % 2 === b1 % 2 ? hit * 0.14 : 0.03)); m.rotation.set(-0.5 + Math.sin(T0 * (slow ? 0.4 : 1.1) + i * 0.9) * 0.42, 0, Math.sin(T0 * (slow ? 0.35 : 0.9) + i * 1.5) * 0.5); });
      lasers.forEach((m, i) => { m.visible = !!on && chorus && !slow; if (m.visible) { m.material.opacity = 0.75 * dk; m.rotation.set(0.95 + Math.sin(T0 * 1.3 + i) * 0.3, 0, (i % 2 ? 1 : -1) * (0.2 + (i / 8) * 0.8 + Math.sin(T0 * 2 + i) * 0.12)); } });
      wash.intensity = night * ((on ? 16 : 8) + hit * 20 * energy);
      if (b1 !== tb) { tb = b1; const md = Math.floor(b1 / 8) % 4; for (let i = 0; i < NX * NZ; i++) { const x = i % NX, y = Math.floor(i / NX), lit = md === 0 ? (x + y + b1) % 2 : md === 1 ? (Math.floor(Math.hypot(x - 5.5, (y - 3) * 1.3) - b1) & 3) === 0 : md === 2 ? (x + b1) % 4 < 2 : (x * 7 + y * 13 + b1 * 5) % 5 < 2; tiles.setColorAt(i, lit ? tc.setHex((x + y) % 3 ? c1 : c2) : tc.set(0x241a5c)); } tiles.instanceColor.needsUpdate = true; }
      flameT -= dt; flames.forEach((q, i) => { q.visible = flameT > 0; if (q.visible) q.scale.set(1 + Math.sin(T0 * 31 + i) * 0.16, Math.min(1, flameT * 3) * (0.85 + Math.sin(T0 * 23 + i * 2) * 0.22), 1); });
      PF.forEach((q, i) => { q.p = (q.p + dt * 0.1) % 1; const k = q.s * (0.6 + q.p * 1.5) * Math.sin(q.p * PI); tm.makeScale(k * 1.5, k * 0.6, k); tm.setPosition(q.x + Math.sin(T0 * 0.3 + i), 0.12 + q.p * 0.6, q.z + q.p * 1.6); puffs.setMatrixAt(i, tm); }); puffs.instanceMatrix.needsUpdate = true;
      if (conf.visible) { confT -= dt; let any = false; CF.forEach((c, i) => { if (c.y > -1.1) { c.y -= c.v * dt; c.x += Math.sin(T0 * 1.7 + i) * dt * 0.4; any = true; } const fly = c.y > -1.1; tm.compose(v.set(c.x, fly ? c.y : confT > -4 ? -1.13 : -9, c.z), qn.setFromEuler(e3.set(fly ? T0 * 3 + c.r : PI / 2, c.r + (fly ? T0 : 0), 0)), one); conf.setMatrixAt(i, tm); }); conf.instanceMatrix.needsUpdate = true; if (!any && confT < -5) conf.visible = false; }
      if (fw > 0 && (fwT -= dt) < 0) { fwT = 0.4 + Math.random() * 0.4; fw--; burst(); songs.boom(); }
      // the player and the bar
      const here = d < 24 && !player.vehicle, busy = panelOpen(); if (here !== shown) { shown = here; bar.classList.toggle('hidden', !here); if (!here) { dance = false; danceB.classList.remove('on'); mode = 0; } }
      clapP -= dt; if (clapP > 0) { player.pose = { s: [-0.05, -0.05, 0.1, 0.1, -1.5, -1.5, -0.5, -0.5, clapP > 0.14 ? -0.3 : 0.25, clapP > 0.14 ? -0.3 : 0.25] }; posed = true; } else if (here && dance && !player.seat && !(player.speedNow > 0.3)) { player.pose = STEPS[['wave', 'clap', 'right', 'left', 'star', 'body', 'punch', 'wide'][Math.floor(beat / 4) % 8]](b1 % 2); posed = true; if ((self.fun = (self.fun || 0) + dt) > 5) { self.fun = 0; changeNeeds({ fun: 3 }); } } else if (posed) { player.pose = null; posed = false; }
      if (here) { lbl.textContent = phase === 'song' ? (meter > 0.02 ? T('Crowd energy', 'אנרגיית הקהל') : T('Clap to the beat (C)', 'מוחאים כף בקצב (C)')) : phase === 'count' ? T('Starting soon', 'תכף מתחילים') : act ? L(act.name) : ''; fill.style.width = `${Math.round(meter * 100)}%`; const ln = on?.line ? L(on.line) : ''; if (line.dataset.t !== ln) { line.dataset.t = ln; line.textContent = ln; line.classList.toggle('on', !!ln); } }
      if (here && mode && !busy) { const nr = mode === 1 && tr?.lead, n = nr ? 9 + (Math.floor(beat / 16) % 3) : Math.floor(beat / 8) % SHOTS.length, LX = nr ? tr.lead.c.root.position.x : 0, LZ = nr ? tr.lead.c.root.position.z : 0, [a, b] = nr ? [[[LX - 1.8, 1.5, LZ + 3.6], [LX + 2.3, 1.9, LZ + 4.2], [LX, 1.2, LZ + 3]][n - 9], [LX, 1.15, LZ]] : SHOTS[n]; v.set(a[0] + Math.sin(T0 * 0.3) * (nr ? 0.4 : 1.1), a[1] + Math.cos(T0 * 0.27) * 0.25, a[2]); g.localToWorld(v); if (n !== shot) { shot = n; cP.copy(v); } cP.lerp(v, Math.min(1, dt * 2)); g.localToWorld(cL.set(b[0], b[1], b[2])); cam.override = tv; } else if (cam.override === tv) cam.override = null;
    },
    dispose() { free(); if (duck) duckMusic(false); const i = zones.indexOf(zone); if (i >= 0) zones.splice(i, 1); removeEventListener('keydown', onKey); bar.remove(); tr?.dispose(); crowd.dispose(); scr.dispose(); songs.dispose(); },
  };
  return self;
}
