// The library's daily activities: story hour, write your own story, quiz, memory tournament and the volcano experiment.
// Same contract as classplay.js: { teacher, def, onDone(score 0..1, extra), onQuit }.
import { h, setPanelBody, icon } from './dom.js';
import { L } from '../core/i18n.js';
import { st } from '../core/state.js';
import { tone } from '../game/work.js';
import { stage, says, dots, shuffle, good, bad, pop } from './classplay.js';
import { scene, SW, SH } from './storyart.js';

const tx = (en, he) => ({ en, he });
const btn = (text, onclick, cls = 'primary') => h('button', { class: `btn ${cls}`, onclick }, L(text));

// ---------- a living picture
function picture(get) {
  const cv = h('canvas', { width: SW * 1.5, height: SH * 1.5, class: 'lb-pic' }), x = cv.getContext('2d'); let raf = 0, t0 = performance.now();
  const loop = (now) => { scene(x, (now - t0) / 1000, get()); raf = requestAnimationFrame(loop); }; raf = requestAnimationFrame(loop);
  return { cv, restart: () => { t0 = performance.now(); }, stop: () => cancelAnimationFrame(raf), shot: () => { const o = document.createElement('canvas'); o.width = 320; o.height = 180; scene(o.getContext('2d'), 2, get()); return o.toDataURL('image/jpeg', 0.8); } };
}

const STORIES = [
  { name: tx('The fox who lost the moon', 'השועל שאיבד את הירח'), pages: [
    [{ bg: 'night', act: [['fox', 320, 318, 1.25]] }, tx('Every night Feivel the little fox said good night to the moon. The moon always winked back.', 'בכל לילה אמר פייבל, השועל הקטן, לילה טוב לירח. והירח תמיד קרץ לו בחזרה.')],
    [{ bg: 'forest', act: [['fox', 210, 322, 1.2, { go: 120 }]] }, tx('One evening clouds covered the sky. "The moon is lost!" cried Feivel, and he ran to look for it.', 'ערב אחד כיסו עננים את השמיים. "הירח הלך לאיבוד!" קרא פייבל, ורץ לחפש אותו.')],
    [{ bg: 'forest', act: [['fox', 230, 322, 1.15], ['owl', 420, 318, 1.15]] }, tx('"Ask the lake," said the wise owl. "The lake remembers everything it sees."', '"תשאל את האגם," אמרה הינשופה החכמה. "האגם זוכר כל מה שהוא רואה."')],
    [{ bg: 'cave', act: [['fox', 250, 316, 1.15], ['lantern', 380, 300, 1.1]] }, tx('The way to the lake went through a dark cave. Feivel was afraid, but he found a lantern and kept walking.', 'הדרך לאגם עברה במערה חשוכה. פייבל פחד, אבל הוא מצא פנס והמשיך ללכת.')],
    [{ bg: 'night', act: [['fox', 240, 318, 1.15], ['star', 430, 236, 1]] }, tx('At the lake a small star waited. "The moon is only resting behind the clouds," it whispered.', 'ליד האגם חיכה כוכב קטן. "הירח רק נח מאחורי העננים," הוא לחש.')],
    [{ bg: 'night', act: [['fox', 210, 320, 1.15], ['owl', 330, 318, 1.05], ['star', 460, 232, 0.9]] }, tx('The wind blew, the clouds moved, and the moon winked. Feivel understood: some things are there even when we cannot see them.', 'הרוח נשבה, העננים זזו, והירח קרץ. פייבל הבין: יש דברים שנמצאים שם, גם כשלא רואים אותם.')]],
    ask: [[tx('Who told Feivel to ask the lake?', 'מי אמרה לפייבל לשאול את האגם?'), tx('The owl', 'הינשופה'), tx('The whale', 'הלווייתנית'), tx('The cat', 'החתולה')], [tx('What did he find in the cave?', 'מה הוא מצא במערה?'), tx('A lantern', 'פנס'), tx('A crown', 'כתר'), tx('A cake', 'עוגה')], [tx('Where was the moon?', 'איפה היה הירח?'), tx('Behind the clouds', 'מאחורי העננים'), tx('In the lake', 'בתוך האגם'), tx('In the cave', 'במערה')]] },
  { name: tx('The dragon who was cold', 'הדרקון שהיה לו קר'), pages: [
    [{ bg: 'castle', act: [['dragon', 320, 326, 1.2]] }, tx('Near an old castle lived a dragon called Pilpel. All dragons breathe fire, but Pilpel only breathed bubbles.', 'ליד טירה ישנה גר דרקון בשם פלפל. כל הדרקונים יורקים אש, אבל פלפל ירק רק בועות.')],
    [{ bg: 'cave', act: [['dragon', 320, 316, 1.15]] }, tx('In winter his cave was freezing. "A real dragon would light a fire," he sighed.', 'בחורף המערה שלו קפאה מקור. "דרקון אמיתי היה מדליק אש," הוא נאנח.')],
    [{ bg: 'village', act: [['kid', 210, 326, 1.15], ['dragon', 420, 326, 1.1]] }, tx('A girl called Mika heard him shiver. "Come to the village," she said. "Nobody is cold there."', 'ילדה בשם מיקה שמעה אותו רועד. "בוא לכפר," היא אמרה. "אצלנו לאף אחד לא קר."')],
    [{ bg: 'village', act: [['kid', 170, 326, 1.05], ['dragon', 330, 326, 1.15], ['cat', 480, 326, 1.05]] }, tx('Pilpel blew his bubbles, and everybody came out to laugh and to dance. Dancing is warm!', 'פלפל הפריח בועות, וכולם יצאו לצחוק ולרקוד. וריקוד מחמם!')],
    [{ bg: 'castle', act: [['dragon', 300, 326, 1.15], ['cake', 450, 326, 1]] }, tx('They baked him a cake, and on it was written: "To the only bubble dragon in the world".', 'אפו לו עוגה, והיה כתוב עליה: "לדרקון הבועות היחיד בעולם".')],
    [{ bg: 'night', act: [['kid', 220, 322, 1.05], ['dragon', 380, 322, 1.15]] }, tx('From that day Pilpel was never cold again, because friends are the best fire of all.', 'מאותו יום לפלפל כבר לא היה קר, כי חברים הם האש הכי טובה שיש.')]],
    ask: [[tx('What did Pilpel breathe?', 'מה פלפל ירק?'), tx('Bubbles', 'בועות'), tx('Fire', 'אש'), tx('Snow', 'שלג')], [tx('Who invited him to the village?', 'מי הזמינה אותו לכפר?'), tx('Mika', 'מיקה'), tx('The queen', 'המלכה'), tx('The owl', 'הינשופה')], [tx('What warmed everybody?', 'מה חימם את כולם?'), tx('Dancing together', 'לרקוד ביחד'), tx('A big oven', 'תנור גדול'), tx('The sun', 'השמש')]] },
  { name: tx('The robot and the whale', 'הרובוט והלווייתנית'), pages: [
    [{ bg: 'village', act: [['robot', 320, 326, 1.2]] }, tx('Bip the robot could count to a million, but he had never seen the sea.', 'ביפ הרובוט ידע לספור עד מיליון, אבל הוא מעולם לא ראה את הים.')],
    [{ bg: 'sea', act: [['boat', 300, 300, 1.25, { hop: 0, go: 60 }]] }, tx('So he built a small boat, painted the sail pink and set off.', 'אז הוא בנה סירה קטנה, צבע את המפרש בוורוד ויצא לדרך.')],
    [{ bg: 'sea', act: [['whale', 320, 312, 1.35, { hop: 0 }]] }, tx('Suddenly the water moved. A huge whale called Galia looked at him and sang.', 'פתאום המים זזו. לווייתנית ענקית בשם גליה הסתכלה עליו ושרה.')],
    [{ bg: 'sea', act: [['boat', 170, 296, 0.95, { hop: 0 }], ['whale', 430, 322, 1.1, { hop: 0 }]] }, tx('"I lost the last note of my song," said Galia. Bip counted the waves: one, two, three… and found it!', '"איבדתי את הצליל האחרון בשיר שלי," אמרה גליה. ביפ ספר את הגלים: אחת, שתיים, שלוש… ומצא אותו!')],
    [{ bg: 'space', act: [['robot', 240, 328, 1.15], ['star', 420, 236, 1]] }, tx('The song was so beautiful that the stars came down to listen.', 'השיר היה כל כך יפה, שהכוכבים ירדו להקשיב.')],
    [{ bg: 'sea', act: [['whale', 400, 320, 1.15, { hop: 0 }], ['star', 150, 190, 0.8]] }, tx('Bip stopped counting. "Some things," he said, "are better to feel than to count."', 'ביפ הפסיק לספור. "יש דברים," הוא אמר, "שעדיף להרגיש מאשר לספור."')]],
    ask: [[tx('What had Bip never seen?', 'מה ביפ מעולם לא ראה?'), tx('The sea', 'את הים'), tx('A cat', 'חתול'), tx('Snow', 'שלג')], [tx('What did the whale lose?', 'מה הלווייתנית איבדה?'), tx('A note', 'צליל'), tx('A ring', 'טבעת'), tx('Her friend', 'את החברה שלה')], [tx('What did Bip count?', 'מה ביפ ספר?'), tx('The waves', 'את הגלים'), tx('The fish', 'את הדגים'), tx('The clouds', 'את העננים')]] },
];
export function story({ teacher: T, def, onDone, onQuit }) {
  const G = STORIES[Math.floor(st().time.minutes / 10080) % STORIES.length]; let i = 0, q = 0, right = 0;
  const pic = picture(() => G.pages[Math.min(i, G.pages.length - 1)][0]), S = stage(def, 'cp-story', onQuit, pic.stop), low = h('div', { class: 'lb-low' });
  setPanelBody(h('div', { class: 'lb-book' }, h('b', { class: 'lb-title' }, L(G.name)), pic.cv, low));
  const total = G.pages.length + G.ask.length;
  function page() {
    pic.restart(); [392, 494, 587].forEach((f, k) => tone(f, 0.5, 'sine', 0.06, k * 0.12));
    low.replaceChildren(says(T, G.pages[i][1]), dots(total, i), h('div', { class: 'lb-nav' }, i ? btn(tx('Previous page', 'לעמוד הקודם'), () => { i--; page(); }, 'ghost') : null, btn(i === G.pages.length - 1 ? tx('And now, questions!', 'ועכשיו, שאלות!') : tx('Next page', 'לעמוד הבא'), () => { i++; i < G.pages.length ? page() : ask(); })));
  }
  function ask() {
    const [text, ...a] = G.ask[q]; let locked = false;
    low.replaceChildren(says(T, text), dots(total, G.pages.length + q), h('div', { class: 'lb-ans' }, shuffle(a).map((o) => h('button', { class: 'lb-a', 'data-ok': o === a[0] ? '1' : '0', onclick: (e) => {
      if (locked) return; locked = true; const ok = o === a[0]; if (ok) { right++; good(); } else bad(); e.currentTarget.classList.add(ok ? 'ok' : 'no'); low.querySelector('[data-ok="1"]').classList.add('ok');
      setTimeout(() => { if (S.over || !low.isConnected) return; ++q < G.ask.length ? ask() : S.finish(() => onDone(0.4 + 0.6 * right / G.ask.length, { title: G.name })); }, 950);
    } }, L(o)))));
  }
  page();
}

// ---------- write your own story: every choice changes the pictures and the text
const PICK = {
  hero: [tx('Who is the hero of the story?', 'מי בתפקיד הראשי בסיפור?'), [['fox', tx('A brave fox', 'שועל אמיץ'), tx('the brave fox', 'השועל האמיץ')], ['dragon', tx('A gentle dragon', 'דרקון עדין'), tx('the gentle dragon', 'הדרקון העדין')], ['robot', tx('A curious robot', 'רובוט סקרן'), tx('the curious robot', 'הרובוט הסקרן')], ['cat', tx('A clever cat', 'חתול חכם'), tx('the clever cat', 'החתול החכם')]]],
  place: [tx('Where does it happen?', 'איפה זה קורה?'), [['forest', tx('A magic forest', 'יער קסום'), tx('a magic forest', 'ביער קסום')], ['space', tx('A faraway planet', 'כוכב רחוק'), tx('a faraway planet', 'בכוכב רחוק')], ['castle', tx('An old castle', 'טירה עתיקה'), tx('an old castle', 'בטירה עתיקה')], ['village', tx('A tiny village', 'כפר קטנטן'), tx('a tiny village', 'בכפר קטנטן')]]],
  thing: [tx('What is found on the way?', 'מה מוצאים בדרך?'), [['key', tx('A golden key', 'מפתח זהב')], ['book', tx('A talking book', 'ספר מדבר')], ['lantern', tx('A lantern that never goes out', 'פנס שאף פעם לא נכבה')], ['star', tx('A fallen star', 'כוכב נופל')]]],
  pal: [tx('Who comes to help?', 'מי מגיע לעזור?'), [['owl', tx('A wise owl', 'ינשוף חכם')], ['kid', tx('A smiling child', 'ילד חייכן')], ['cat', tx('A street cat', 'חתול רחוב')], ['robot', tx('A small robot', 'רובוט קטן')]]],
  end: [tx('How does it end?', 'איך זה נגמר?'), [['cake', tx('With a big party', 'במסיבה גדולה'), tx('They held a party that the whole land still remembers.', 'הם חגגו מסיבה שכל הארץ זוכרת עד היום.')], ['star', tx('With a wish that comes true', 'במשאלה שמתגשמת'), tx('They made one wish together, and it came true.', 'הם הביעו יחד משאלה אחת, והיא התגשמה.')], ['book', tx('With a new secret', 'בסוד חדש'), tx('They opened the last page, and a new secret was waiting there…', 'הם פתחו את העמוד האחרון, ושם חיכה להם סוד חדש…')]]],
};
export function maker({ teacher: T, def, onDone, onQuit }) {
  const keys = Object.keys(PICK), C = {}; let k = 0, pg = 0, pages = null, view = { bg: 'village', act: [['book', 320, 268, 1.5]] };
  const pic = picture(() => view), S = stage(def, 'cp-story', onQuit, pic.stop), low = h('div', { class: 'lb-low' }), head = h('b', { class: 'lb-title' }, L(tx('A blank page is waiting for you', 'עמוד ריק מחכה לך')));
  setPanelBody(h('div', { class: 'lb-book' }, head, pic.cv, low));
  const look = () => ({ bg: C.place?.[0] || 'village', act: [C.hero && [C.hero[0], 200, 326, 1.15], C.thing && !C.end && [C.thing[0], 330, 300, 0.95], C.pal && [C.pal[0], 460, 326, 1.05], C.end && [C.end[0], 330, 326, 0.95]].filter(Boolean) });
  function choose() {
    const [say, list] = PICK[keys[k]]; const opts = list.filter((o) => !(keys[k] === 'pal' && o[0] === C.hero[0]) && !(keys[k] === 'end' && o[0] === C.thing[0]));
    low.replaceChildren(says(T, say, tx('Every choice changes the picture', 'כל בחירה משנה את הציור')), dots(keys.length, k), h('div', { class: 'lb-ans two' }, opts.map((o) => h('button', { class: 'lb-a', onclick: () => { C[keys[k]] = o; pop(); view = look(); if (!view.act.length) view.act = [['book', 320, 268, 1.5]]; pic.restart(); ++k < keys.length ? choose() : write(); } }, L(o[1])))));
  }
  function write() {
    const n = st().profile.charName, H = C.hero, P = C.place, O = C.thing, F = C.pal, Z = C.end, hero = [H[0], 210, 326, 1.2];
    const name = tx(`The secret of ${H[2].en}`, `הסוד של ${H[2].he}`);
    pages = [[{ bg: P[0], act: [['' + H[0], 320, 326, 1.3]] }, tx(`Once upon a time, in ${P[2].en}, there lived ${H[1].en.toLowerCase()}.`, `פעם אחת, ${P[2].he}, חי לו ${H[1].he}.`)],
      [{ bg: P[0], act: [hero, [O[0], 420, 306, 1.15]] }, tx(`One morning something shone on the path: ${O[1].en.toLowerCase()}!`, `בוקר אחד משהו נצנץ על השביל: ${O[1].he}!`)],
      [{ bg: 'cave', act: [hero, [O[0], 330, 296, 0.8], [F[0], 460, 318, 1.1]] }, tx(`It led to a dark cave. ${F[1].en} came to help, and together they were not afraid.`, `הדרך הובילה למערה חשוכה. ${F[1].he} הגיע לעזור, וביחד הם לא פחדו.`)],
      [{ bg: 'night', act: [hero, [Z[0], 330, 322, 1], [F[0], 460, 322, 1.1]] }, tx(`${Z[2].en} The end.`, `${Z[2].he} סוף.`)]];
    head.textContent = `${L(name)} · ${L(tx('by', 'מאת'))} ${n}`; S.title = name; read();
  }
  function read() {
    view = pages[pg][0]; pic.restart(); [523, 659].forEach((f, j) => tone(f, 0.4, 'sine', 0.07, j * 0.12)); const last = pg === pages.length - 1;
    low.replaceChildren(says(T, pages[pg][1]), dots(pages.length, pg), h('div', { class: 'lb-nav' }, btn(last ? tx('Put my book on the shelf', 'להניח את הספר שלי על המדף') : tx('Next page', 'לעמוד הבא'), () => { if (!last) { pg++; return read(); } view = pages[0][0]; const img = pic.shot(); S.finish(() => onDone(1, { title: S.title, tale: { title: S.title, img, text: pages.map((p) => p[1]) } })); })));
  }
  choose();
}

// ---------- quiz against two other visitors
const Q = [
  ['How many legs does a spider have?', 'כמה רגליים יש לעכביש?', '8', '6', '10'], ['Which planet is known as the Red Planet?', 'איזה כוכב לכת מכונה הכוכב האדום?', ['Mars', 'מאדים'], ['Venus', 'נוגה'], ['Saturn', 'שבתאי']],
  ['What is the largest ocean?', 'מהו האוקיינוס הגדול ביותר?', ['Pacific', 'האוקיינוס השקט'], ['Atlantic', 'האטלנטי'], ['Indian', 'ההודי']], ['Which animal is the tallest?', 'איזו חיה היא הגבוהה ביותר?', ['Giraffe', 'ג׳ירפה'], ['Elephant', 'פיל'], ['Camel', 'גמל']],
  ['How many colours are usually counted in a rainbow?', 'כמה צבעים נהוג לספור בקשת בענן?', '7', '5', '9'], ['Who wrote "The Little Prince"?', 'מי כתב את "הנסיך הקטן"?', ['Antoine de Saint-Exupéry', 'אנטואן דה סנט־אכזופרי'], ['Roald Dahl', 'רואלד דאל'], ['Hans Christian Andersen', 'הנס כריסטיאן אנדרסן']],
  ['What do caterpillars turn into?', 'למה הופך זחל?', ['A butterfly', 'לפרפר'], ['A bee', 'לדבורה'], ['A snail', 'לחילזון']], ['What is 9 × 6?', 'כמה זה 9 × 6?', '54', '56', '45'],
  ['Which gas do plants take in?', 'איזה גז הצמחים קולטים?', ['Carbon dioxide', 'פחמן דו־חמצני'], ['Helium', 'הליום'], ['Neon', 'ניאון']], ['How many strings does a violin have?', 'כמה מיתרים יש בכינור?', '4', '6', '5'],
  ['What is frozen water called?', 'איך קוראים למים קפואים?', ['Ice', 'קרח'], ['Steam', 'אדים'], ['Dew', 'טל']], ['In which country are the pyramids of Giza?', 'באיזו מדינה נמצאות הפירמידות של גיזה?', ['Egypt', 'מצרים'], ['Mexico', 'מקסיקו'], ['Italy', 'איטליה']],
  ['Which bird cannot fly?', 'איזה עוף לא יודע לעוף?', ['Penguin', 'פינגווין'], ['Eagle', 'נשר'], ['Swallow', 'סנונית']], ['How many hours are there in two days?', 'כמה שעות יש ביומיים?', '48', '36', '24'],
  ['What does an author do?', 'מה עושה סופר?', ['Writes books', 'כותב ספרים'], ['Builds houses', 'בונה בתים'], ['Flies planes', 'מטיס מטוסים']], ['Which is the fastest land animal?', 'מהי חיית היבשה המהירה ביותר?', ['Cheetah', 'ברדלס'], ['Horse', 'סוס'], ['Rabbit', 'ארנב']],
  ['How many sides does a hexagon have?', 'כמה צלעות יש למשושה?', '6', '8', '5'], ['What do pandas mostly eat?', 'מה דובי פנדה אוכלים בעיקר?', ['Bamboo', 'במבוק'], ['Fish', 'דגים'], ['Honey', 'דבש']],
];
const word = (a) => (Array.isArray(a) ? L(tx(a[0], a[1])) : a);
export function trivia({ teacher: T, def, onDone, onQuit }) {
  const list = shuffle(Q).slice(0, 8), P = [{ n: st().profile.charName, s: 0, me: true }, { n: L(tx('Noam', 'נועם')), s: 0, k: 0.62 }, { n: L(tx('Lia', 'ליה')), s: 0, k: 0.5 }]; let i = 0, right = 0, raf = 0, left = 1;
  const S = stage(def, 'cp-quiz', onQuit, () => cancelAnimationFrame(raf)), box = h('div', { class: 'cp-cookbox' }); setPanelBody(box);
  function ask() {
    const [en, he, ...a] = list[i]; let done = false, last = performance.now(); left = 1; const fill = h('i');
    const board = () => h('div', { class: 'lb-score' }, [...P].sort((x, y) => y.s - x.s).map((p) => h('div', { class: p.me ? 'me' : '' }, h('b', {}, p.n), h('span', {}, String(p.s)))));
    const pick = (o, el) => {
      if (done) return; done = true; cancelAnimationFrame(raf); const ok = o === a[0]; if (ok) { right++; P[0].s += 100 + Math.round(left * 50); good(); } else bad();
      el?.classList.add(ok ? 'ok' : 'no'); box.querySelector('[data-ok="1"]').classList.add('ok'); for (const p of P) if (!p.me && Math.random() < p.k) p.s += 100 + Math.round(Math.random() * 40); box.querySelector('.lb-score').replaceWith(board());
      setTimeout(() => { if (S.over || !box.isConnected) return; ++i < list.length ? ask() : S.finish(() => onDone(right / list.length + 0.05, { title: def.name, place: 1 + P.filter((p) => p.s > P[0].s).length })); }, 1150);
    };
    box.replaceChildren(says(T, tx(en, he)), dots(list.length, i), h('div', { class: 'cb-time' }, fill), h('div', { class: 'lb-ans' }, shuffle(a).map((o) => h('button', { class: 'lb-a', 'data-ok': o === a[0] ? '1' : '0', onclick: (e) => pick(o, e.currentTarget) }, word(o)))), board());
    const loop = (now) => { left -= Math.min(0.1, (now - last) / 1000) / 14; last = now; fill.style.width = `${Math.max(0, left) * 100}%`; if (left <= 0) return pick(null); raf = requestAnimationFrame(loop); }; raf = requestAnimationFrame(loop);
  }
  ask();
}

// ---------- memory tournament: you and another visitor take turns
const PICS = [['crown', '#ffb800'], ['tree', '#3fae5a'], ['paw', '#ff7a3d'], ['music', '#ff5c8a'], ['sun', '#ff9f1a'], ['pizza', '#e63946'], ['duck', '#2f86d8'], ['trophy', '#8f5bd6']];
export function memory({ teacher: T, def, onDone, onQuit }) {
  const deck = shuffle([...PICS, ...PICS]), up = [], won = new Map(), seen = new Map(); let turn = 'me', lock = false, me = 0, foe = 0; const timers = new Set();
  const later = (f, ms) => { const t = setTimeout(() => { timers.delete(t); f(); }, ms); timers.add(t); };
  const S = stage(def, 'cp-memory', onQuit, () => timers.forEach(clearTimeout)), top = h('div', { class: 'cp-mtop' }), foeName = tx('Noam', 'נועם');
  const cards = deck.map((c, i) => h('button', { class: 'lb-card', 'data-k': c[0], 'aria-label': `${i + 1}`, onclick: () => { if (turn === 'me' && !lock) flip(i); } }, h('span', { class: 'lb-in' }, h('i', { class: 'lb-back' }, icon('book')), h('i', { class: 'lb-front', style: { color: c[1] } }, icon(c[0])))));
  const head = (say) => top.replaceChildren(says(T, say), h('div', { class: 'lb-score' }, h('div', { class: turn === 'me' ? 'me' : '' }, h('b', {}, st().profile.charName), h('span', {}, String(me))), h('div', { class: turn === 'foe' ? 'me' : '' }, h('b', {}, L(foeName)), h('span', {}, String(foe)))));
  const say = () => head(turn === 'me' ? tx('Your turn: turn over two cards', 'תורך: הופכים שני קלפים') : tx('Noam is choosing…', 'נועם בוחר…'));
  function flip(i) {
    if (up.includes(i) || won.has(i)) return; up.push(i); seen.set(i, deck[i][0]); cards[i].classList.add('up'); pop(); if (up.length < 2) return;
    lock = true; const [a, b] = up, ok = deck[a][0] === deck[b][0];
    later(() => {
      if (ok) { good(); for (const k of [a, b]) { won.set(k, turn); cards[k].classList.add(turn === 'me' ? 'mine' : 'his'); } turn === 'me' ? me++ : foe++; } else { cards[a].classList.remove('up'); cards[b].classList.remove('up'); turn = turn === 'me' ? 'foe' : 'me'; }
      up.length = 0; lock = false; say();
      if (me + foe === PICS.length) return later(() => S.finish(() => onDone(me > foe ? 1 : me === foe ? 0.8 : 0.5, { title: def.name, place: me >= foe ? 1 : 2 })), 700);
      if (turn === 'foe') later(foeMove, 800);
    }, ok ? 450 : 950);
  }
  function foeMove() {
    const free = deck.map((_, i) => i).filter((i) => !won.has(i)), known = free.filter((i) => seen.has(i) && Math.random() < 0.55); let a = null, b = null;
    for (const i of known) { const j = known.find((q) => q !== i && seen.get(q) === seen.get(i)); if (j != null) { a = i; b = j; break; } }
    if (a == null) { [a, b] = shuffle(free); } flip(a); later(() => flip(b), 750);
  }
  setPanelBody(h('div', { class: 'cp-cookbox' }, top, h('div', { class: 'lb-cards' }, cards))); say();
}

// ---------- the volcano: measure, colour, pour, and stand back
export function lab({ teacher: T, def, onDone, onQuit }) {
  const cv = h('canvas', { width: 960, height: 540, class: 'lb-pic' }), x = cv.getContext('2d'), low = h('div', { class: 'lb-low' }); let raf = 0, last = performance.now(), t = 0, i = 0, level = 0, hold = false, drops = 0, boom = 0, scores = [], parts = [], ended = false;
  const STEPS = [
    { say: tx('Hold the button and pour baking soda up to the green line', 'לוחצים לחיצה ארוכה ושופכים סודה לשתייה עד הקו הירוק'), color: '#ffffff', name: tx('Baking soda', 'סודה לשתייה') },
    { say: tx('Add exactly 5 drops of red colour', 'מוסיפים בדיוק 5 טיפות של צבע אדום'), color: '#e63946', name: tx('Red colour', 'צבע אדום'), drops: 5 },
    { say: tx('Now the vinegar! Pour up to the line and watch…', 'ועכשיו החומץ! שופכים עד הקו ומסתכלים…'), color: '#d8f2a0', name: tx('Vinegar', 'חומץ') }];
  const S = stage(def, 'cp-lab', onQuit, () => { cancelAnimationFrame(raf); removeEventListener('pointerup', off); });
  const off = () => { if (!hold) return; hold = false; if (level > 0.04) settle(); }; addEventListener('pointerup', off);
  function settle() { const d = Math.abs(level - 0.75); scores.push(d < 0.07 ? 1 : d < 0.16 ? 0.75 : 0.45); (d < 0.16 ? good : bad)(); next(); }
  function next() { level = 0; if (++i < STEPS.length) return ui(); boom = 0.01; [70, 58, 46].forEach((f, k) => tone(f, 1.2, 'sawtooth', 0.12, k * 0.3)); ui(); }
  function ui() {
    if (boom) return low.replaceChildren(says(T, tx('It erupts! The vinegar and the soda make a gas, and it pushes the foam up.', 'מתפרץ! החומץ והסודה יוצרים גז, והוא דוחף את הקצף למעלה.'), tx('The gas is called carbon dioxide, the same bubbles as in soda water', 'לגז קוראים פחמן דו־חמצני, אותן בועות כמו בסודה')), h('div', { class: 'lb-nav' }, h('button', { class: 'btn primary lb-end', disabled: !ended, onclick: () => S.finish(() => onDone(scores.reduce((a, b) => a + b, 0) / scores.length, { title: def.name })) }, L(tx('What an experiment!', 'איזה ניסוי!')))));
    const s = STEPS[i]; low.replaceChildren(says(T, s.say), dots(3, i), h('div', { class: 'lb-nav' }, s.drops
      ? [h('button', { class: 'btn primary lb-drop', onclick: () => { if (drops < 9) { drops++; pop(); ui(); } } }, `${L(tx('Add a drop', 'להוסיף טיפה'))} · ${drops}`), h('button', { class: 'btn lb-ok', disabled: !drops, onclick: () => { scores.push(drops === 5 ? 1 : Math.abs(drops - 5) === 1 ? 0.7 : 0.4); (drops === 5 ? good : bad)(); next(); } }, L(tx('That is enough', 'זה מספיק')))]
      : h('button', { class: 'btn primary lb-pour', onpointerdown: (e) => { e.preventDefault(); hold = true; } }, `${L(tx('Hold to pour', 'לחיצה ארוכה לשפיכה'))} · ${L(s.name)}`)));
  }
  const mountain = () => {
    const g = x.createLinearGradient(0, 0, 0, 540); g.addColorStop(0, '#c9b8ff'); g.addColorStop(1, '#fff0e0'); x.fillStyle = g; x.fillRect(0, 0, 960, 540); x.fillStyle = '#c08a5a'; x.fillRect(0, 450, 960, 90); x.fillStyle = '#a97445'; x.fillRect(0, 450, 960, 9);
    const m = x.createLinearGradient(260, 0, 700, 0); m.addColorStop(0, '#8d6a55'); m.addColorStop(0.5, '#b08a6e'); m.addColorStop(1, '#6e5040'); x.fillStyle = m; x.beginPath(); x.moveTo(210, 462); x.quadraticCurveTo(360, 380, 420, 190); x.quadraticCurveTo(480, 206, 540, 190); x.quadraticCurveTo(600, 380, 750, 462); x.closePath(); x.fill();
    x.fillStyle = '#5fae62'; for (const [a, b, r] of [[262, 452, 26], [310, 458, 20], [690, 454, 28], [640, 460, 18]]) { x.beginPath(); x.arc(a, b, r, Math.PI, 0); x.fill(); } x.fillStyle = '#3c2a22'; x.beginPath(); x.ellipse(480, 194, 60, 15, 0, 0, 7); x.fill(); x.fillStyle = ['#3c2a22', '#f6f2ff', '#ff9aa5', '#ff5c5c'][Math.min(3, boom ? 3 : i + (level > 0.05 ? 1 : 0))]; x.beginPath(); x.ellipse(480, 197, 50, 10, 0, 0, 7); x.fill();
  };
  const jar = () => { if (boom) return; const s = STEPS[i]; if (s.drops) { for (let k = 0; k < drops; k++) { x.fillStyle = '#e63946'; x.beginPath(); x.arc(790 + (k % 3) * 34, 250 + Math.floor(k / 3) * 40, 12, 0, 7); x.fill(); } return; }
    x.fillStyle = '#ffffffaa'; x.beginPath(); x.roundRect(780, 170, 100, 260, 16); x.fill(); x.fillStyle = s.color; x.beginPath(); x.roundRect(788, 422 - level * 240, 84, level * 240, 10); x.fill(); x.strokeStyle = '#6b5fa8'; x.lineWidth = 5; x.beginPath(); x.roundRect(780, 170, 100, 260, 16); x.stroke(); x.strokeStyle = '#2ecc71'; x.lineWidth = 7; x.beginPath(); x.moveTo(766, 422 - 180); x.lineTo(894, 422 - 180); x.stroke();
    if (hold) { x.strokeStyle = s.color; x.lineWidth = 15; x.lineCap = 'round'; x.beginPath(); x.moveTo(600, 70); x.quadraticCurveTo(490, 80, 480, 190); x.stroke(); } };
  const loop = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt; if (hold) { level += dt * 0.42; if (level >= 1) { level = 1; off(); } }
    x.save(); if (boom && boom < 3) x.translate(Math.sin(t * 60) * 4, Math.cos(t * 53) * 3); mountain();
    if (boom) { boom += dt; if (boom < 5) for (let k = 0; k < 5; k++) parts.push({ a: 480 + (Math.random() - 0.5) * 70, b: 192, vx: (Math.random() - 0.5) * 210, vy: -240 - Math.random() * 230, r: 10 + Math.random() * 18, c: ['#ff5c5c', '#ff8a5c', '#ffb0a0', '#fff'][Math.floor(Math.random() * 4)] });
      const L1 = Math.min(1, boom / 2.5); x.lineCap = 'round'; for (const [dx, w] of [[-120, 40], [-30, 52], [70, 46], [150, 34]]) { x.strokeStyle = '#ff7466'; x.lineWidth = w; x.beginPath(); x.moveTo(480 + dx * 0.25, 198); x.quadraticCurveTo(480 + dx * 0.5, 280, 480 + dx * (0.25 + L1 * 0.95), 198 + L1 * 240); x.stroke(); }
      if (boom > 2.4 && !ended) { ended = true; good(); ui(); } }
    parts = parts.filter((p) => p.b < 560); for (const p of parts) { p.vy += 520 * dt; p.a += p.vx * dt; p.b += p.vy * dt; x.globalAlpha = 0.9; x.fillStyle = p.c; x.beginPath(); x.arc(p.a, p.b, p.r, 0, 7); x.fill(); } x.globalAlpha = 1; x.restore(); jar(); raf = requestAnimationFrame(loop);
  };
  setPanelBody(h('div', { class: 'lb-book' }, cv, low)); ui(); raf = requestAnimationFrame(loop);
}
