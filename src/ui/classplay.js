// What you actually do in a class: painting on a canvas, cooking step by step, playing the piano.
// Each game gets { teacher, def, onDone(score 0..1, extra), onQuit } and draws itself in a wide panel.
import { h, openPanel, closePanel, setPanelBody, toast, icon } from './dom.js';
import { L } from '../core/i18n.js';
import { tone, ingEl, ING } from '../game/work.js';
import { photo } from './thumbs.js';

const tx = (en, he) => ({ en, he });
export const good = () => { tone(880, 0.12, 'triangle', 0.14); tone(1320, 0.18, 'triangle', 0.14, 0.1); };
export const bad = () => tone(220, 0.22, 'sawtooth', 0.07);
export const pop = () => tone(660, 0.07, 'triangle', 0.12);
export const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const says = (T, text, small) => h('div', { class: 'cp-say' }, h('img', { src: T.pic, alt: '' }), h('div', { class: 'cp-bub' }, h('b', {}, L(T.name)), h('span', {}, L(text)), small ? h('small', {}, L(small)) : null));
export const dots = (n, i) => h('div', { class: 'cp-dots' }, Array.from({ length: n }, (_, k) => h('i', { class: k < i ? 'done' : k === i ? 'on' : '' })));
// opens the panel; leaving before the end calls onQuit exactly once
export function stage(def, cls, onQuit, cleanup) {
  const S = { over: false };
  openPanel({ title: L(def.name), icon: def.icon, wide: true, body: h('div'), cls: `cp-panel ${cls}`, onClose: () => { cleanup?.(); if (!S.over) onQuit(); } });
  S.finish = (fn) => { S.over = true; closePanel(); fn(); };
  return S;
}

// ================================================================ painting
const W = 480, H = 360;
const ell = (x, cx, cy, rx, ry, a = 0) => { x.beginPath(); x.ellipse(cx, cy, rx, ry, a, 0, Math.PI * 2); };
const THEMES = {
  sunset: { name: tx('Sunset at the beach', 'שקיעה בחוף'), steps: [
    [tx('Fill the sky with orange or pink', 'ממלאים את השמיים בכתום או ורוד'), '#ff9f5a', (x) => { x.beginPath(); x.rect(0, 0, W, 190); }],
    [tx('Paint the sea in blue', 'צובעים את הים בכחול'), '#2f86d8', (x) => { x.beginPath(); x.rect(0, 190, W, 105); }],
    [tx('Add a big round sun', 'מוסיפים שמש גדולה ועגולה'), '#ffd21a', (x) => ell(x, 240, 150, 62, 62)],
    [tx('Paint the sand', 'צובעים את החול'), '#f0d39a', (x) => { x.beginPath(); x.moveTo(0, 300); x.quadraticCurveTo(240, 270, W, 305); x.lineTo(W, H); x.lineTo(0, H); x.closePath(); }],
    [tx('Finish with a little sailboat', 'מסיימים עם סירת מפרש קטנה'), '#e63946', (x) => { x.beginPath(); x.moveTo(330, 236); x.lineTo(410, 236); x.lineTo(394, 258); x.lineTo(346, 258); x.closePath(); x.moveTo(368, 230); x.lineTo(368, 170); x.lineTo(408, 230); x.closePath(); }]] },
  flowers: { name: tx('Flowers in a vase', 'פרחים באגרטל'), steps: [
    [tx('Start with a soft background', 'מתחילים ברקע רך'), '#ffe1ec', (x) => { x.beginPath(); x.rect(0, 0, W, 280); }],
    [tx('Paint the table', 'צובעים את השולחן'), '#c08a5a', (x) => { x.beginPath(); x.rect(0, 280, W, 80); }],
    [tx('Now the vase', 'עכשיו האגרטל'), '#3f9bff', (x) => { x.beginPath(); x.moveTo(205, 190); x.lineTo(275, 190); x.quadraticCurveTo(320, 260, 280, 315); x.lineTo(200, 315); x.quadraticCurveTo(160, 260, 205, 190); x.closePath(); }],
    [tx('Green stems and leaves', 'גבעולים ועלים ירוקים'), '#3fae5a', (x) => { x.beginPath(); for (const a of [170, 232, 294]) x.rect(a, 105, 16, 85); }],
    [tx('And big happy flowers', 'ופרחים גדולים ושמחים'), '#ff4d8d', (x) => { x.beginPath(); for (const [a, b] of [[178, 88], [240, 62], [302, 88]]) { x.moveTo(a + 34, b); x.arc(a, b, 34, 0, 7); } }]] },
  cat: { name: tx('Portrait of a cat', 'דיוקן של חתול'), steps: [
    [tx('Choose a background colour', 'בוחרים צבע לרקע'), '#bfe9ff', (x) => { x.beginPath(); x.rect(0, 0, W, H); }],
    [tx('Paint a round head', 'מציירים ראש עגול'), '#ffb454', (x) => ell(x, 240, 200, 112, 100)],
    [tx('Two pointy ears', 'שתי אוזניים מחודדות'), '#ff9a3c', (x) => { x.beginPath(); x.moveTo(140, 150); x.lineTo(150, 50); x.lineTo(215, 108); x.closePath(); x.moveTo(340, 150); x.lineTo(330, 50); x.lineTo(265, 108); x.closePath(); }],
    [tx('Big eyes', 'עיניים גדולות'), '#2b2350', (x) => { x.beginPath(); for (const a of [198, 282]) { x.moveTo(a + 20, 185); x.ellipse(a, 185, 20, 26, 0, 0, 7); } }],
    [tx('A pink nose and cheeks', 'אף ולחיים ורודים'), '#ff7aa2', (x) => { x.beginPath(); x.ellipse(240, 222, 15, 11, 0, 0, 7); for (const a of [165, 315]) { x.moveTo(a + 19, 235); x.ellipse(a, 235, 19, 13, 0, 0, 7); } }]] },
  bookmark: { name: tx('My bookmark', 'הסימנייה שלי'), steps: [
    [tx('Paint the long bookmark', 'צובעים את הסימנייה הארוכה'), '#7c5cff', (x) => { x.beginPath(); x.roundRect(40, 90, 400, 180, 26); }],
    [tx('Add a bright stripe on both sides', 'מוסיפים פס בהיר משני הצדדים'), '#ffd21a', (x) => { x.beginPath(); x.rect(62, 90, 44, 180); x.rect(374, 90, 44, 180); }],
    [tx('Paint a big heart in the middle', 'מציירים לב גדול באמצע'), '#ff7aa2', (x) => { x.beginPath(); x.moveTo(240, 246); x.bezierCurveTo(120, 178, 176, 92, 240, 146); x.bezierCurveTo(304, 92, 360, 178, 240, 246); x.closePath(); }],
    [tx('Finish with little dots around the heart', 'מסיימים בנקודות קטנות מסביב ללב'), '#fff6c9', (x) => { x.beginPath(); for (const [a, b] of [[140, 124], [140, 236], [340, 124], [340, 236]]) { x.moveTo(a + 17, b); x.arc(a, b, 17, 0, 7); } }]] },
  cover: { name: tx('Your book cover', 'כריכה לספר שלך'), steps: [
    [tx('Pick a colour for the whole cover', 'בוחרים צבע לכל הכריכה'), '#5b3fe0', (x) => { x.beginPath(); x.rect(0, 0, W, H); }],
    [tx('Paint the title ribbon on top', 'מציירים למעלה סרט לכותרת'), '#ffd34e', (x) => { x.beginPath(); x.rect(70, 36, 340, 66); }],
    [tx('Paint the hero of the story in the middle', 'מציירים באמצע את גיבור/ת הסיפור'), '#ff8fc4', (x) => ell(x, 240, 210, 70, 78)],
    [tx('Add magic stars around', 'מוסיפים מסביב כוכבי קסם'), '#fff6c9', (x) => { x.beginPath(); for (const [a, b] of [[90, 170], [120, 280], [390, 170], [360, 285]]) { x.moveTo(a + 22, b); x.arc(a, b, 22, 0, 7); } }]] },
};
const PAL = ['#e63946', '#ff7aa2', '#ff9f5a', '#ffd21a', '#fff6c9', '#8be08b', '#3fae5a', '#bfe9ff', '#2f86d8', '#7c5cff', '#8a5a35', '#f0d39a', '#ffffff', '#2b2350'];

export function paint({ teacher: T, def, onDone, onQuit }) {
  const key = def.theme || shuffle(['sunset', 'flowers', 'cat'])[0], th = THEMES[key];
  const S = stage(def, 'cp-paint', onQuit);
  const cv = h('canvas', { width: W, height: H, class: 'cp-canvas' }), g = cv.getContext('2d', { willReadFrequently: true });
  const gd = h('canvas', { width: W, height: H, class: 'cp-guide' }), gg = gd.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H); g.lineCap = g.lineJoin = 'round';
  let i = 0, color = th.steps[0][1], size = 46, last = null, cover = 0, undo = [], scores = [], mask = null, before = null;
  const small = document.createElement('canvas'); small.width = 120; small.height = 90; const sx = small.getContext('2d', { willReadFrequently: true });
  const shrink = (src) => { sx.clearRect(0, 0, 120, 90); sx.drawImage(src, 0, 0, 120, 90); return sx.getImageData(0, 0, 120, 90).data; };
  const side = h('div', { class: 'cp-side' });
  function begin() {
    const m = document.createElement('canvas'); m.width = W; m.height = H; const x = m.getContext('2d'); th.steps[i][2](x); x.fillStyle = '#000'; x.fill(); mask = shrink(m).slice(); before = shrink(cv).slice();
    cover = 0; color = th.steps[i][1]; size = i === 0 ? 70 : 34;
    gg.clearRect(0, 0, W, H); gg.setLineDash([10, 8]); gg.lineWidth = 3; th.steps[i][2](gg); gg.strokeStyle = '#ffffff'; gg.stroke(); gg.lineDashOffset = 9; gg.strokeStyle = '#5b3fe0'; gg.stroke(); gg.lineDashOffset = 0;
    draw();
  }
  function measure() {
    const now = shrink(cv); let all = 0, hit = 0;
    for (let k = 0; k < now.length; k += 4) { if (mask[k + 3] < 128) continue; all++; if (Math.abs(now[k] - before[k]) + Math.abs(now[k + 1] - before[k + 1]) + Math.abs(now[k + 2] - before[k + 2]) > 24) hit++; }
    cover = Math.min(1, hit / Math.max(1, all) / 0.6); draw();
  }
  const pt = (e) => { const r = cv.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H]; };
  const line = (a, b) => { g.strokeStyle = color; g.lineWidth = size; g.beginPath(); g.moveTo(...a); g.lineTo(b[0] + 0.01, b[1]); g.stroke(); };
  cv.addEventListener('pointerdown', (e) => { cv.setPointerCapture(e.pointerId); undo.push(g.getImageData(0, 0, W, H)); if (undo.length > 8) undo.shift(); last = pt(e); line(last, last); });
  cv.addEventListener('pointermove', (e) => { if (!last) return; const q = pt(e); line(last, q); last = q; });
  const up = () => { if (last) { last = null; measure(); } }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  function next() {
    scores.push(cover); good();
    if (++i < th.steps.length) return begin();
    gg.clearRect(0, 0, W, H);
    const o = document.createElement('canvas'); o.width = 280; o.height = 210; o.getContext('2d').drawImage(cv, 0, 0, 280, 210); const img = o.toDataURL('image/jpeg', 0.78);
    S.finish(() => onDone(scores.reduce((a, b) => a + b, 0) / scores.length, { img, title: th.name }));
  }
  function draw() {
    const ok = cover >= 0.5;
    side.replaceChildren(says(T, th.steps[i][0], tx('The dashed line shows where. Your own colours are welcome!', 'הקו המקווקו מראה איפה. אפשר לבחור צבעים משלך!')), dots(th.steps.length, i),
      h('div', { class: 'cp-pal' }, PAL.map((c) => h('button', { class: `cp-col ${c === color ? 'on' : ''}`, style: { background: c }, 'aria-label': c, onclick: () => { color = c; pop(); draw(); } }))),
      h('div', { class: 'cp-row' }, [12, 34, 70].map((s) => h('button', { class: `cp-size ${s === size ? 'on' : ''}`, 'aria-label': String(s), onclick: () => { size = s; draw(); } }, h('i', { style: { width: `${8 + s / 3}px`, height: `${8 + s / 3}px` } }))),
        h('button', { class: 'btn small ghost', onclick: () => { const u = undo.pop(); if (u) { g.putImageData(u, 0, 0); measure(); } } }, icon('refresh'), ' ', L(tx('Undo', 'ביטול')))),
      h('div', { class: 'progress cp-prog' }, h('i', { style: { width: `${cover * 100}%` } })),
      h('button', { class: `btn ${ok ? 'primary' : ''} cp-next`, disabled: !ok, onclick: next }, L(i === th.steps.length - 1 ? tx('My painting is ready!', 'הציור שלי מוכן!') : tx('Next step', 'לשלב הבא'))));
  }
  setPanelBody(h('div', { class: 'cp-two' }, h('div', { class: 'cp-easel' }, h('b', { class: 'cp-title' }, L(th.name)), h('div', { class: 'cp-cvwrap' }, cv, gd)), side));
  begin();
}

// ================================================================ cooking
const RECIPES = [
  { item: 'cookie', count: 3, name: tx('Chocolate-chip cookies', 'עוגיות שוקולד צ׳יפס'), steps: [
    ['add', ['flour', 'sugar', 'butter', 'egg']], ['stir', '#f0d39a'], ['add', ['choc']], ['place', '#c98a4a'], ['heat', tx('Bake the cookies: take them out when golden', 'אופים: מוציאים כשהעוגיות זהובות')]] },
  { item: 'margherita', count: 2, name: tx('Pizza Margherita', 'פיצה מרגריטה'), steps: [
    ['add', ['flour', 'water', 'salt']], ['knead'], ['add', ['sauce', 'mozz', 'basil']], ['heat', tx('Into the oven! Take it out when the cheese bubbles', 'לתנור! מוציאים כשהגבינה מבעבעת')]] },
  { item: 'tomato_pasta', count: 2, name: tx('Fresh tomato pasta', 'פסטה עגבניות טרייה'), steps: [
    ['add', ['water', 'salt', 'pasta']], ['heat', tx('Boil the pasta: stop when it is just soft', 'מבשלים את הפסטה: עוצרים כשהיא רכה בדיוק')], ['cut', 'tomato'], ['add', ['sauce', 'garlic', 'basil']], ['stir', '#d7261e']] },
];
export function cook({ teacher: T, def, onDone, onQuit, recipe }) {
  const R = RECIPES.find((r) => r.item === recipe) || RECIPES[Math.floor(Math.random() * RECIPES.length)];
  let raf = 0, i = 0, mistakes = 0; const scores = [], bowl = [];
  const S = stage(def, 'cp-cook', onQuit, () => cancelAnimationFrame(raf));
  const next = (sc) => { cancelAnimationFrame(raf); scores.push(sc); good(); if (++i < R.steps.length) return show(); S.finish(() => onDone(Math.max(0.1, scores.reduce((a, b) => a + b, 0) / scores.length), { item: R.item, count: R.count, title: R.name })); };
  const frame = (say, body, hint) => setPanelBody(h('div', { class: 'cp-cookbox' }, h('div', { class: 'cp-dish' }, photo({ kind: 'food', id: R.item }), h('b', {}, L(R.name)), dots(R.steps.length, i)), says(T, say, hint), body));
  const bowlEl = () => h('div', { class: 'cp-bowl' }, h('div', { class: 'cp-in' }, bowl.slice(-6).map((id) => ingEl(id))));
  const STEP = {
    add(list) {
      let k = 0, miss = 0; const pool = shuffle([...list, ...shuffle(Object.keys(ING).filter((x) => !list.includes(x))).slice(0, 8 - list.length)]);
      const names = (l) => l.map((id) => L({ en: ING[id][0], he: ING[id][1] })).join(', ');
      const render = () => frame(tx(`Add to the bowl, in order: ${names(list)}`, `מוסיפים לקערה לפי הסדר: ${names(list)}`), h('div', { class: 'cp-area' }, bowlEl(),
        h('div', { class: 'cook-ings' }, pool.map((id) => h('button', { class: `ing ${list.slice(0, k).includes(id) ? 'used' : ''}`, disabled: list.slice(0, k).includes(id), 'data-id': id, onclick: () => {
          if (id !== list[k]) { miss++; mistakes++; bad(); return toast(L(tx(`Now we need: ${names([list[k]])}`, `עכשיו צריך: ${names([list[k]])}`)), 'bad'); }
          bowl.push(id); pop(); if (++k >= list.length) next(Math.max(0, 1 - miss * 0.25)); else render();
        } }, ingEl(id), h('small', {}, names([id])))))));
      render();
    },
    stir(color) {
      let p = 0, ang = null; const fill = h('i'), spoon = h('div', { class: 'cp-spoon' });
      const b = h('div', { class: 'cp-bowl big stir', style: { '--mix': color } }, h('div', { class: 'cp-mix' }), spoon);
      const mv = (e) => { if (!(e.buttons || e.pointerType === 'touch')) return; const r = b.getBoundingClientRect(), a = Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2); if (ang != null) { const d = Math.atan2(Math.sin(a - ang), Math.cos(a - ang)); p += Math.min(0.5, Math.abs(d)) / (Math.PI * 2 * 5); spoon.style.transform = `rotate(${a}rad)`; fill.style.width = `${p * 100}%`; if (p >= 1) { p = -99; next(1); } } ang = a; };
      b.addEventListener('pointerdown', (e) => { b.setPointerCapture(e.pointerId); ang = null; }); b.addEventListener('pointermove', mv);
      frame(tx('Stir well: hold and move in circles', 'מערבבים היטב: לוחצים ומסובבים במעגלים'), h('div', { class: 'cp-area' }, b, h('div', { class: 'progress cp-prog' }, fill)));
    },
    knead() {
      let n = 0; const fill = h('i'), d = h('button', { class: 'cp-dough', 'aria-label': L(tx('Dough', 'בצק')), onclick: () => { n++; tone(150 + (n % 3) * 30, 0.08, 'sine', 0.2); d.style.transform = `scale(${1 + (n % 2 ? 0.16 : -0.02) + n * 0.012}, ${1 - (n % 2 ? 0.18 : 0) - n * 0.012}) rotate(${n * 7}deg)`; fill.style.width = `${(n / 16) * 100}%`; if (n === 16) next(1); } });
      frame(tx('Knead the dough: press it again and again', 'לשים את הבצק: לוחצים עליו שוב ושוב'), h('div', { class: 'cp-area' }, d, h('div', { class: 'progress cp-prog' }, fill)));
    },
    cut(id) {
      let n = 0; const board = h('div', { class: 'cp-board' }, h('div', { class: 'cp-veg' }, ingEl(id)));
      for (let k = 0; k < 6; k++) board.append(h('button', { class: 'cp-cut', 'aria-label': `${k + 1}`, style: { left: `${20 + k * 12}%` }, onclick: (e) => { if (k !== n) { bad(); mistakes++; return; } n++; e.currentTarget.classList.add('done'); tone(1700, 0.04, 'square', 0.06); if (n === 6) next(1); } }));
      frame(tx('Chop: tap the lines from left to right', 'חותכים: לוחצים על הקווים משמאל לימין'), h('div', { class: 'cp-area' }, board));
    },
    place(color) {
      let n = 0; const tray = h('div', { class: 'cp-tray' }, Array.from({ length: 9 }, () => h('button', { class: 'cp-spot', 'aria-label': L(tx('Spot', 'מקום')), onclick: (e) => { const el = e.currentTarget; if (el.classList.contains('on')) return; el.classList.add('on'); el.style.background = color; pop(); if (++n === 9) next(1); } })));
      frame(tx('Shape the cookies and put them on the tray', 'יוצרים עוגיות ומניחים על התבנית'), h('div', { class: 'cp-area' }, tray));
    },
    heat(text) {
      let p = 0, t = performance.now(); const needle = h('i', { class: 'cp-needle' });
      const stop = () => { const d = Math.abs(p - 0.74); next(d < 0.08 ? 1 : d < 0.16 ? 0.7 : 0.35); toast(L(d < 0.08 ? tx('Perfect timing!', 'בדיוק בזמן!') : p < 0.7 ? tx('A little early, still tasty', 'קצת מוקדם, עדיין טעים') : tx('A little late, but crispy', 'קצת מאוחר, אבל פריך')), d < 0.16 ? 'good' : 'info'); };
      frame(text, h('div', { class: 'cp-area' }, h('div', { class: 'cp-oven' }, photo({ kind: 'food', id: R.item })), h('div', { class: 'cp-heat' }, needle), h('button', { class: 'btn primary cp-stop', onclick: stop }, L(tx('Take it out!', 'להוציא!')))), tx('Stop the marker in the green zone', 'עוצרים את הסמן באזור הירוק'));
      const loop = (now) => { p += Math.min(0.05, (now - t) / 1000) / 6; t = now; needle.style.left = `${Math.min(1, p) * 100}%`; if (p >= 1) return stop(); raf = requestAnimationFrame(loop); }; raf = requestAnimationFrame(loop);
    },
  };
  const show = () => { const [k, a] = R.steps[i]; STEP[k](a); };
  show();
}

// ================================================================ piano
const FREQ = [261.63, 293.66, 329.63, 349.23, 392.0, 440.0, 493.88, 523.25];
const NOTE = [tx('C', 'דו'), tx('D', 'רה'), tx('E', 'מי'), tx('F', 'פה'), tx('G', 'סול'), tx('A', 'לה'), tx('B', 'סי'), tx('C', 'דו')];
const KEYCOL = ['#ff5c8a', '#ff9f5a', '#ffd21a', '#8be08b', '#3fae9a', '#3f9bff', '#7c5cff', '#ff5c8a'];
const SONGS = [
  { id: 'star', name: tx('Twinkle Twinkle', 'נצנץ כוכב קטן'), ph: [[0, 0, 4, 4, 5, 5, 4], [3, 3, 2, 2, 1, 1, 0], [4, 4, 3, 3, 2, 2, 1], [0, 0, 4, 4, 5, 5, 4]] },
  { id: 'joy', name: tx('Ode to Joy', 'אודה לשמחה'), ph: [[2, 2, 3, 4], [4, 3, 2, 1], [0, 0, 1, 2], [2, 1, 1], [2, 2, 3, 4], [1, 0, 0]] },
  { id: 'jacques', name: tx('Frère Jacques', 'אחינו יעקב'), ph: [[0, 1, 2, 0], [0, 1, 2, 0], [2, 3, 4], [2, 3, 4], [4, 5, 4, 3, 2, 0]] },
];
export const note = (n, vol = 0.22) => { tone(FREQ[n], 0.7, 'triangle', vol); tone(FREQ[n] * 2, 0.4, 'sine', vol * 0.35); };
export function music({ teacher: T, def, onDone, onQuit, song }) {
  const G = SONGS.find((s) => s.id === song) || SONGS[Math.floor(Math.random() * SONGS.length)];
  let i = 0, k = 0, phase = 'listen', miss = 0, alive = true; const timers = new Set();
  const later = (f, ms) => { const t = setTimeout(() => { timers.delete(t); if (alive) f(); }, ms); timers.add(t); };
  const onKey = (e) => { const n = /^(?:Digit|Numpad)([1-8])$/.exec(e.code); if (n && !e.repeat) press(+n[1] - 1); };
  const S = stage(def, 'cp-music', onQuit, () => { alive = false; timers.forEach(clearTimeout); removeEventListener('keydown', onKey); });
  addEventListener('keydown', onKey);
  const all = G.ph.flat();
  const keys = NOTE.map((n, x) => h('button', { class: 'cp-key', style: { '--k': KEYCOL[x] }, onpointerdown: () => press(x) }, h('small', {}, String(x + 1)), h('b', {}, L(n))));
  const top = h('div', { class: 'cp-mtop' });
  const glow = (n, ms = 260) => { keys[n].classList.add('hit'); setTimeout(() => keys[n].classList.remove('hit'), ms); };
  const hint = (n) => keys.forEach((q, x) => q.classList.toggle('next', x === n));
  const staff = (l, d) => h('div', { class: 'cp-staff' }, l.map((n, x) => h('i', { class: x < d ? 'done' : x === d ? 'on' : '', style: { background: KEYCOL[n], bottom: `${8 + n * 10}px` } }, L(NOTE[n]))));
  const head = (say, l, d) => top.replaceChildren(says(T, say, tx(`Song: ${G.name.en} · click the keys or press 1–8`, `השיר: ${G.name.he} · לוחצים על הקלידים או על 1–8`)), dots(G.ph.length + 1, i), staff(l, d));
  function listen() {
    phase = 'listen'; hint(-1); const l = G.ph[i]; head(tx('Listen and watch the keys', 'מקשיבים ומסתכלים על הקלידים'), l, -1);
    l.forEach((n, x) => later(() => { note(n); glow(n, 330); }, 500 + x * 430));
    later(() => { phase = 'play'; k = 0; head(tx('Now you!', 'עכשיו תורך!'), l, 0); }, 600 + l.length * 430);
  }
  function press(n) {
    if (!alive || phase === 'listen' || phase === 'wait') return;
    const l = phase === 'concert' ? all : G.ph[i]; note(n); glow(n);
    if (n !== l[k]) { miss++; bad(); hint(l[k]); return; }
    hint(-1); k++;
    if (phase === 'concert') { hint(l[k] ?? -1); const s = Math.max(0, k - 4); head(tx('Your recital! Follow the glowing key', 'הקונצרט שלך! עוקבים אחרי הקליד הזוהר'), all.slice(s, s + 9), k - s); } else head(tx('Now you!', 'עכשיו תורך!'), l, k);
    if (k < l.length) return;
    if (phase === 'concert') { phase = 'wait'; good(); return later(() => S.finish(() => onDone(Math.max(0.2, 1 - miss / (all.length * 0.9)), { title: G.name })), 700); }
    phase = 'wait'; good(); i++;
    later(() => { if (i < G.ph.length) return listen(); phase = 'concert'; k = 0; hint(all[0]); head(tx('Your recital! Follow the glowing key', 'הקונצרט שלך! עוקבים אחרי הקליד הזוהר'), all.slice(0, 9), 0); }, 650);
  }
  setPanelBody(h('div', { class: 'cp-musicbox' }, top, h('div', { class: 'cp-keys' }, keys)));
  listen();
}
