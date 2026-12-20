// Mini-games: job shifts, bowling, arcade, fair ring-toss, school lessons, cinema films.
import { h, openPanel, closePanel, setPanelBody } from './dom.js';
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

// Bowling: stop the moving aim marker close to the center
export function bowling(onDone) {
  let frame = 0, score = 0, pos = 0, dir = 1, raf = 0, rolling = false;
  const body = h('div', { class: 'mg' });
  openPanel({ title: t('bowling'), icon: '🎳', body, onClose: () => cancelAnimationFrame(raf) });
  const lane = h('div', { class: 'lane' }, h('div', { class: 'pins' }, '🎳'), h('div', { class: 'aim' }), h('div', { class: 'ball' }, '🔵'));
  const info = h('div', { class: 'mg-top' });
  const btn = h('button', { class: 'btn primary', onclick: roll }, t('throw'));
  body.append(info, lane, btn);
  const upd = () => { info.innerHTML = ''; info.append(`${t('frame')} ${Math.min(frame + 1, 5)}/5`, h('span', {}, `🎯 ${score}`)); };
  upd();
  (function loop() { if (!rolling) { pos += dir * 0.022; if (Math.abs(pos) > 1) dir *= -1; lane.querySelector('.ball').style.left = `${50 + pos * 42}%`; } raf = requestAnimationFrame(loop); })();
  function roll() {
    if (rolling || frame >= 5) return;
    rolling = true;
    const acc = 1 - Math.min(1, Math.abs(pos));
    const pins = Math.max(0, Math.min(10, Math.round(acc * 10 + (Math.random() - 0.5) * 2)));
    score += pins; frame++;
    lane.querySelector('.ball').classList.add('go');
    setTimeout(() => {
      lane.querySelector('.ball').classList.remove('go');
      info.innerHTML = ''; info.append(pins === 10 ? '💥 STRIKE!' : `${pins} ${t('pins')}`, h('span', {}, `🎯 ${score}`));
      rolling = false;
      if (frame >= 5) { btn.remove(); body.append(h('div', { class: 'mg-result' }, h('p', {}, t('bowling_result', { s: score })), h('button', { class: 'btn primary', onclick: closePanel }, t('great')))); onDone(score); }
      else setTimeout(upd, 700);
    }, 700);
  }
}

// Arcade: tap the stars for 15 seconds
export function arcade(onDone) {
  let hits = 0, left = 15, timer = 0, moveT = 0;
  const body = h('div', { class: 'mg' });
  openPanel({ title: t('arcade'), icon: '🕹️', body, onClose: () => { clearInterval(timer); clearInterval(moveT); } });
  const info = h('div', { class: 'mg-top' });
  const field = h('div', { class: 'arcade-field' });
  body.append(info, field);
  const star = h('button', { class: 'star', onclick: () => { hits++; place(); } }, '⭐');
  field.append(star);
  const place = () => { star.style.left = `${5 + Math.random() * 80}%`; star.style.top = `${5 + Math.random() * 75}%`; upd(); };
  const upd = () => { info.innerHTML = ''; info.append(`⏱️ ${left}s`, h('span', {}, `⭐ ${hits}`)); };
  place();
  moveT = setInterval(place, 900);
  timer = setInterval(() => {
    left--; upd();
    if (left <= 0) { clearInterval(timer); clearInterval(moveT); field.remove(); body.append(h('div', { class: 'mg-result' }, h('p', {}, t('arcade_result', { s: hits })), h('button', { class: 'btn primary', onclick: closePanel }, t('great')))); onDone(hits); }
  }, 1000);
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

// Cinema: short original animated film made of emoji scenes
export function movie(m, onDone) {
  let k = 0, timer = 0;
  const screen = h('div', { class: 'movie-screen' });
  openPanel({ title: L(m.name), icon: '🎬', body: screen, onClose: () => clearInterval(timer) });
  const show = () => { screen.innerHTML = ''; screen.append(h('div', { class: 'scene' }, m.scenes[k]), h('div', { class: 'subtitle' }, t(`movie_${m.id}_${k}`))); };
  show();
  timer = setInterval(() => {
    k++;
    if (k >= m.scenes.length) { clearInterval(timer); screen.innerHTML = ''; screen.append(h('div', { class: 'scene' }, '🎉'), h('div', { class: 'subtitle' }, t('the_end')), h('button', { class: 'btn primary', onclick: closePanel }, t('great'))); onDone(); return; }
    show();
  }, 2600);
}
