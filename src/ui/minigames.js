// Mini-games: job shifts, bowling, arcade, fair ring-toss, school lessons.
import { h, icon, openPanel, closePanel, setPanelBody } from './dom.js';
import { t, L } from '../core/i18n.js';
import { LESSONS } from '../world/data.js';

// Serve-the-order shift for any job
export function jobShift(job, rankMult, onDone) {
  const total = 8; let i = 0, correct = 0, tips = 0, timer = null, left = 0;
  const custFaces = ['🧑', '👩', '👨', '🧒', '👵', '👴', '👱', '🧔'];
  const body = h('div', { class: 'mg' });
  openPanel({ title: `${L(job.name)} – ${t('shift')}`, icon: '💼', body, onClose: () => clearInterval(timer) });
  function next() {
    if (i >= total) return finish();
    const want = job.items[Math.floor(Math.random() * job.items.length)];
    left = 5;
    body.innerHTML = '';
    const bar = h('div', { class: 'timebar' }, h('i'));
    body.append(
      h('div', { class: 'mg-top' }, `${t('order')} ${i + 1}/${total}`, h('span', {}, `✅ ${correct}`)),
      h('div', { class: 'customer' }, h('div', { class: 'face' }, custFaces[i % custFaces.length]), h('div', { class: 'bubble' }, want)),
      bar,
      h('div', { class: 'mg-grid' }, [...job.items].sort(() => Math.random() - 0.5).map((it) => h('button', { class: 'mg-item', onclick: () => pick(it === want) }, it))),
    );
    clearInterval(timer);
    timer = setInterval(() => { left -= 0.1; bar.firstChild.style.width = `${(left / 5) * 100}%`; if (left <= 0) pick(false); }, 100);
  }
  function pick(ok) {
    clearInterval(timer);
    if (ok) { correct++; tips += Math.round(left); }
    i++;
    body.classList.add(ok ? 'flash-ok' : 'flash-bad');
    setTimeout(() => { body.classList.remove('flash-ok', 'flash-bad'); next(); }, 250);
  }
  function finish() {
    const pay = Math.round(job.pay * rankMult * (0.4 + 0.6 * (correct / total)));
    body.innerHTML = '';
    body.append(h('div', { class: 'mg-result' }, h('div', { class: 'big' }, correct >= 6 ? '🌟' : correct >= 3 ? '👍' : '😅'),
      h('p', {}, t('shift_result', { c: correct, n: total })), h('p', {}, `💵 ${t('salary')}: ${pay} · 🪙 ${t('tips')}: ${tips}`),
      h('button', { class: 'btn primary', onclick: () => { closePanel(); } }, t('great'))));
    onDone({ correct, pay, tips });
  }
  next();
}

// Bowling and the arcade machines are big 3D games: they are loaded when somebody plays
export const bowling = (onDone) => import('./bowlplay.js').then((m) => m.openBowling(onDone));

// done(n) gets 0..30 for the game that was played (null = left in the middle) and returns the money that was won
export const arcade = (onDone, id) => import('./arcadeplay.js').then((m) => m.openArcade(id, onDone));
// one card for every machine: its picture, what you do there and the price
export function arcadeCards(price, play) {
  const box = h('div', { class: 'ar-cards' });
  import('../world/arcade3d.js').then(({ ARCADE, screenArt }) => box.append(...ARCADE.map((g) => h('button', { class: 'ar-card', 'data-game': g.id, onclick: () => play(g.id) }, h('img', { src: screenArt(g.id).image.toDataURL('image/jpeg', 0.86), alt: '' }), h('b', {}, L(g.name)), h('small', {}, L(g.about)), h('em', {}, icon('coin'), `${price} ₪`)))));
  return box;
}

// Fair ring toss: 3 throws, stop the swinging ring over the bottle
export function ringToss(onDone) {
  let throws = 0, hits = 0, pos = 0, dir = 1, raf = 0;
  const body = h('div', { class: 'mg' });
  openPanel({ title: t('ring_toss'), icon: '🎯', body, onClose: () => cancelAnimationFrame(raf) });
  const info = h('div', { class: 'mg-top' });
  const field = h('div', { class: 'lane toss' }, h('div', { class: 'pins' }, '🍾'), h('div', { class: 'ball' }, '⭕'));
  const btn = h('button', { class: 'btn primary', onclick: go }, t('throw'));
  body.append(info, field, btn);
  const upd = () => { info.innerHTML = ''; info.append(`${t('throws')} ${throws}/3`, h('span', {}, `🎯 ${hits}`)); };
  upd();
  (function loop() { pos += dir * 0.03; if (Math.abs(pos) > 1) dir *= -1; field.querySelector('.ball').style.left = `${50 + pos * 42}%`; raf = requestAnimationFrame(loop); })();
  function go() {
    if (throws >= 3) return;
    throws++;
    if (Math.abs(pos) < 0.18) hits++;
    upd();
    if (throws >= 3) { cancelAnimationFrame(raf); btn.remove(); body.append(h('div', { class: 'mg-result' }, h('p', {}, hits ? t('toss_win', { n: hits }) : t('toss_lose')), h('button', { class: 'btn primary', onclick: closePanel }, t('great')))); onDone(hits); }
  }
}

// School lesson: 3 quiz questions
export function lesson(onDone) {
  const qs = [...LESSONS].sort(() => Math.random() - 0.5).slice(0, 3);
  let i = 0, right = 0;
  const body = h('div', { class: 'mg' });
  openPanel({ title: t('lesson'), icon: '📝', body });
  function show() {
    if (i >= qs.length) { setPanelBody(h('div', { class: 'mg-result' }, h('div', { class: 'big' }, right === 3 ? '🎓' : '📘'), h('p', {}, t('lesson_result', { r: right })), h('button', { class: 'btn primary', onclick: closePanel }, t('great')))); onDone(right); return; }
    const q = qs[i];
    body.innerHTML = '';
    body.append(h('div', { class: 'mg-top' }, `${t('question')} ${i + 1}/3`, h('span', {}, `✅ ${right}`)), h('h3', { class: 'quiz-q' }, L(q.q)),
      h('div', { class: 'quiz-a' }, q.a.map((a, k) => h('button', { class: 'btn', onclick: (e) => { const ok = k === q.ok; if (ok) right++; e.target.classList.add(ok ? 'ok' : 'bad'); setTimeout(() => { i++; show(); }, 500); } }, L(a)))));
  }
  show();
}

