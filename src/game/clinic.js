// A real check-up at the hospital: you sit on the exam bed and the doctor listens to your heart, takes your temperature,
// tests your reflexes and gives you a sticker. Four short steps, about 16 seconds.
import * as THREE from 'three';
import { st, addXP, changeNeeds, markDirty } from '../core/state.js';
import { L } from '../core/i18n.js';
import { clock } from '../core/time.js';
import { bus } from '../core/events.js';
import { h, icon, toast } from '../ui/dom.js';
import { input } from './player.js';
import { tone } from './work.js';
import * as F from '../world/furniture.js';

const PI = Math.PI, tx = (en, he) => L({ en, he }), SIT = [-8.3, -7.5], DOC = [-7.25, -7.5];
const STEPS = [
  { id: 'heart', icon: 'steth', sec: 5, name: () => tx('Listening to your heart', 'מקשיבים ללב'), text: () => tx('Take a deep breath…', 'נושמים עמוק…') },
  { id: 'temp', icon: 'thermometer', sec: 4, name: () => tx('Checking your temperature', 'מודדים חום'), text: () => tx('Almost done…', 'עוד רגע…') },
  { id: 'knee', icon: 'bolt', sec: 4, name: () => tx('Testing your reflexes', 'בודקים רפלקסים'), text: () => tx('A little tap on the knee!', 'דפיקה קטנה בברך!') },
  { id: 'gift', icon: 'star', sec: 3, name: () => tx('All done, well done!', 'סיימנו, כל הכבוד!'), text: () => tx('A sticker for a brave patient', 'מדבקה על האומץ!') },
];
export function createClinic({ player, cam, getInterior }) {
  let run = null; const beep = (...a) => { if (st().settings.sound !== false) tone(...a); };
  function tool(id) {
    const g = new THREE.Group();
    if (id === 'heart') { F.P(g, new THREE.CylinderGeometry(0.055, 0.055, 0.03, 20).rotateZ(PI / 2), 0xdfe5ee, 0, 0, 0); const c = new THREE.CatmullRomCurve3([[0.02, 0, 0], [0.18, -0.16, 0.04], [0.5, -0.1, 0.05], [0.72, 0.2, 0.02], [0.8, 0.42, 0]].map((v) => new THREE.Vector3(...v))); F.P(g, new THREE.TubeGeometry(c, 24, 0.014, 8), 0x2b3a5b, 0, 0, 0); }
    if (id === 'temp') { F.P(g, F.RB(0.3, 0.05, 0.045, 0.02), 0xffffff, 0.12, 0, 0); F.P(g, F.RB(0.12, 0.03, 0.05, 0.01), new THREE.MeshBasicMaterial({ color: 0x7fe3c4 }), 0.15, 0.015, 0); F.P(g, F.SP(0.022, 10), 0xc9d3df, -0.04, 0, 0); }
    if (id === 'knee') { F.P(g, F.CY(0.016, 0.016, 0.36, 10), 0xdfe5ee, 0, 0.18, 0); F.P(g, new THREE.ConeGeometry(0.075, 0.18, 3).rotateZ(PI / 2), 0xff6b4a, 0, 0.38, 0); }
    if (id === 'gift') { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * PI / 5 + PI / 2, r = i % 2 ? 0.055 : 0.12; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } const m = F.P(g, new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelSize: 0.006, bevelThickness: 0.006 }), 0xffc83d, 0, 0, 0); m.rotation.y = PI / 2; }
    return g;
  }
  function start() {
    const it = getInterior(), doc = it?.clinic?.doctor; if (!doc || run) return false;
    input.enabled = false; player.sitAt({ x: it.IX + SIT[0], z: it.IZ + SIT[1], rot: PI / 2, y: 0.24, seatY: 0.5 }); doc.busy = true; const home = doc.root.position.clone();
    const old = [cam.pitch, cam.targetDist, cam.yaw]; cam.yaw = 0.25; cam.pitch = 0.36; cam.targetDist = cam.dist = 3.5; cam.snap(player.pos);
    const dots = h('div', { class: 'clinic-steps' }, STEPS.map((s) => h('i', {}, icon(s.icon)))), body = h('div', {}), card = h('div', { class: 'clinic' }, dots, body); document.getElementById('ui').append(card);
    run = { it, doc, home, old, card, body, dots, i: -1, t: 0, walk: 0, tool: null, pulse: 64 + Math.floor(Math.random() * 14), temp: (36.4 + Math.floor(Math.random() * 5) / 10).toFixed(1), beat: 0 };
    body.append(h('h3', {}, tx('The doctor is coming…', 'הבדיקה מתחילה…'))); return true;
  }
  function next() {
    const r = run; if (r.tool) { r.it.group.remove(r.tool); r.tool = null; } r.i++; r.t = 0; r.kick = false; [...r.dots.children].forEach((d, k) => { d.className = k < r.i ? 'ok' : k === r.i ? 'on' : ''; });
    if (r.i >= STEPS.length) return result(); const S = STEPS[r.i]; r.tool = tool(S.id); r.it.group.add(r.tool); beep(620 + r.i * 90, 0.12, 'triangle', 0.12); r.live = null;
    if (S.id === 'heart') { r.live = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); r.live.setAttribute('class', 'clinic-ecg'); r.live.setAttribute('viewBox', '0 0 300 62'); r.path = document.createElementNS('http://www.w3.org/2000/svg', 'path'); r.live.append(r.path); }
    if (S.id === 'temp') r.live = h('div', { class: 'clinic-num' }, '35.0°C'); r.body.replaceChildren(h('h3', {}, S.name()), h('p', {}, S.text()), ...(r.live ? [r.live] : []));
  }
  function result() {
    const r = run, n = st().needs, tip = n.hunger < 35 ? tx('Advice: eat something healthy soon.', 'המלצה: כדאי לאכול משהו בריא בקרוב.') : n.fun < 35 ? tx('Advice: go and have some fun!', 'המלצה: ללכת ליהנות קצת!') : tx('You are in great shape. Keep it up!', 'הבריאות מצוינת. להמשיך כך!');
    r.over = true; r.body.replaceChildren(h('h3', {}, tx('Your results', 'התוצאות שלך')), h('div', { class: 'clinic-res' }, h('div', {}, h('b', {}, String(r.pulse)), tx('pulse', 'דופק')), h('div', {}, h('b', {}, r.temp + '°C'), tx('temperature', 'חום')), h('div', {}, h('b', {}, '★★★'), tx('reflexes', 'רפלקסים'))), h('p', {}, tip), h('button', { class: 'btn primary clinic-ok', onclick: () => end(true) }, tx('Thank you, doctor!', 'תודה רבה!')));
  }
  function end(ok) {
    const r = run; if (!r) return; run = null; r.card.remove(); if (r.tool) r.it.group.remove(r.tool); r.doc.busy = false; r.doc.root.position.copy(r.home); input.enabled = true; [cam.pitch, cam.targetDist, cam.yaw] = r.old;
    if (getInterior() === r.it) { player.teleport(r.it.IX - 7.2, r.it.IZ - 5.6, 0); cam.snap(player.pos); }
    if (!ok) return; changeNeeds({ energy: 60, hunger: 10 }); const s = st(), d = clock().day; if (s.checkupDay !== d) { s.checkupDay = d; addXP(12); } markDirty(); toast(tx('You feel much better!', 'מרגישים הרבה יותר טוב!'), 'good'); bus.emit('checkup');
  }
  function update(dt) {
    const r = run; if (!r) return; if (getInterior() !== r.it) return end(false); r.t += dt; const g = r.doc.root, X = r.it.IX, Z = r.it.IZ, S = STEPS[r.i];
    if (r.i < 0) { r.walk = Math.min(1, r.walk + dt * 0.75); const a = r.home, bx = X + DOC[0], bz = Z + DOC[1]; g.position.set(a.x + (bx - a.x) * r.walk, 0, a.z + (bz - a.z) * r.walk); g.rotation.y = r.walk < 1 ? Math.atan2(bx - a.x, bz - a.z) : -PI / 2; r.doc.animate(dt, r.walk < 1 ? 1 : 0); if (r.walk >= 1 && r.t > 1.6) next(); return; }
    g.rotation.y = -PI / 2; const reach = r.over ? 0 : 1, sw = Math.sin(r.t * 2.4) * 0.05;
    const low = S?.id === 'knee', arm = low ? -0.75 - (r.t % 2 < 0.25 ? 0.25 : 0) : -1.35 + sw; r.doc.animate(dt, 0, 'pose', { pose: { s: [0, 0, 0.04, 0.04, reach ? arm : 0.04, reach && S?.id === 'gift' ? arm : 0.04, reach ? -0.25 : -0.14, -0.14, 0.05, 0.05], sx: low ? 0.35 : 0.1 } });
    if (r.over) return;
    if (S.id === 'heart') { r.tool.position.set(SIT[0] + 0.24, 1.14 + sw * 0.4, SIT[1]); let p = ''; for (let x = 0; x <= 300; x += 3) { const q = ((x / 300) * 3 + r.t * 1.2) % 1; p += `${x ? 'L' : 'M'}${x} ${31 - (q > 0.42 && q < 0.46 ? -7 : q >= 0.46 && q < 0.5 ? 24 : q >= 0.5 && q < 0.54 ? -15 : Math.sin(q * 6.28) * 1.6)} `; } r.path.setAttribute('d', p); if (r.t - r.beat > 0.83 || r.t < r.beat) { r.beat = r.t; beep(70, 0.13, 'sine', 0.3); beep(58, 0.12, 'sine', 0.25, 0.2); } }
    if (S.id === 'temp') { r.tool.position.set(SIT[0] + 0.3, 1.36, SIT[1]); const k = Math.min(1, r.t / 3); r.live.textContent = (35 + (r.temp - 35) * k).toFixed(1) + '°C'; if (k === 1 && !r.kick) { r.kick = true; beep(1200, 0.1, 'square', 0.06); beep(1200, 0.1, 'square', 0.06, 0.18); } }
    if (S.id === 'knee') { const q = r.t % 2; r.tool.position.set(SIT[0] + 0.62, 0.7, SIT[1] + 0.12); r.tool.rotation.z = q < 0.25 ? 0.4 + q * 5 : Math.max(0.4, 1.6 - (q - 0.25) * 3); if (q > 0.22 && q < 0.3 && r.kick !== Math.floor(r.t / 2)) { r.kick = Math.floor(r.t / 2); beep(260, 0.06, 'square', 0.08); } player.seat.kick = q > 0.25 && q < 0.95 ? Math.sin((q - 0.25) / 0.7 * PI) : 0; }
    if (S.id === 'gift') { player.seat.kick = 0; r.tool.position.set(SIT[0] + 0.25 + Math.max(0, 0.5 - r.t * 0.5), 1.16, SIT[1] + 0.06); r.tool.scale.setScalar(1 + Math.max(0, 1 - r.t) * 0.6); if (!r.kick) { r.kick = true; player.char.wave = 1.2; } }
    if (r.t >= S.sec) next();
  }
  return { start, update, get running() { return !!run; }, get step() { return run ? run.i : null; } };
}
