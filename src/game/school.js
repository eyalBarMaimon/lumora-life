// Lumora school: a weekly timetable, a teacher for every subject, pupils at their desks and a real blackboard.
// A lesson: the bell, a short explanation on the board, five questions, the bell again and a grade for the report card.
import * as THREE from 'three';
import { h, openPanel, closePanel, setPanelBody, toast, icon, tabs, panelOpen } from '../ui/dom.js';
import { t, L } from '../core/i18n.js';
import { st, earn, addXP, changeNeeds, markDirty, addNews } from '../core/state.js';
import { clock, WEEKDAYS } from '../core/time.js';
import { bus } from '../core/events.js';
import { buildCharacter, randomLook, portrait, normalizeLook } from '../world/character.js';
import { disposeTree } from '../world/mats.js';
import { TEACHERS } from './classdata.js';
import { tone } from './work.js';
import { input } from './player.js';

const tx = (en, he) => ({ en, he }), ltr = (x) => `\u2066${x}\u2069`, hh = (n) => ltr(`${String(n).padStart(2, '0')}:00`), PI = Math.PI;
const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1)), mix = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = R(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const Lk = (o) => ({ skin: 0xf0c39c, hair: 'short', hairColor: 0x3b2516, top: 'top_shirt_white', bottom: 'bot_chinos', shoes: 'shoes_black', ...o });

// ---------- questions: [question, right answer, wrong answers]
const num = (q, a, near = 3) => { const w = new Set(); while (w.size < 3) { const x = a + R(-near, near) * (Math.random() < 0.3 ? 2 : 1); if (x !== a && x >= 0) w.add(x); } return [tx(q, q), String(a), [...w].map(String)]; };
const PUP = ['נועה', 'עידו', 'מיה', 'יונתן', 'שירה', 'איתי'], PUE = ['Noa', 'Ido', 'Mia', 'Yoni', 'Shira', 'Itay'];
const MATH = [
  () => { const a = R(3, 9), b = R(3, 9); return num(`${a} × ${b} = ?`, a * b, 6); }, () => { const a = R(14, 68), b = R(12, 30); return num(`${a} + ${b} = ?`, a + b, 10); }, () => { const a = R(40, 90), b = R(11, 36); return num(`${a} − ${b} = ?`, a - b, 10); },
  () => { const b = R(3, 9), c = R(3, 9); return num(`${b * c} ÷ ${b} = ?`, c); }, () => { const i = R(0, 5), a = R(4, 9), b = R(2, 5); const q = num('', a * b, 5); q[0] = tx(`${PUE[i]} has ${b} boxes with ${a} pencils in each. How many pencils?`, `ל${PUP[i]} יש ${b} קופסאות, ובכל אחת ${a} עפרונות. כמה עפרונות יש?`); return q; },
  () => { const s = R(2, 5), a = R(1, 6); const q = num('', a + s * 4, 3); q[0] = tx(`What comes next? ${[0, 1, 2, 3].map((k) => a + s * k).join(', ')}, …`, `מה המספר הבא? ${ltr([0, 1, 2, 3].map((k) => a + s * k).join(', ') + ', …')}`); return q; },
];
const Q = (en, he, a, ...w) => [tx(en, he), a, w];
export const SUBJECTS = {
  math: { name: tx('Maths', 'חשבון'), icon: 'ruler', color: '#3f9bff', teacher: { name: tx('Mr. Ron Heshbon', 'המורה רון חשבון'), look: Lk({ glasses: 'glasses_square', top: 'top_shirt_plaid' }) }, tip: [tx('To multiply by 9: multiply by 10, then take the number away once. 9 × 7 = 70 − 7 = 63.', 'טריק לכפל ב־9: כופלים ב־10 ומחסירים את המספר פעם אחת. 9 × 7 = 70 − 7 = 63.'), tx('Adding big numbers? Add the tens first and then the ones.', 'מחברים מספרים גדולים? קודם את העשרות, ואחר כך את היחידות.')], make: () => mix(MATH).slice(0, 5).map((f) => f()) },
  language: { name: tx('Language', 'לשון'), icon: 'book', color: '#ff5c9d', teacher: TEACHERS.rotem, tip: [tx('Opposites are pairs of words with contrary meanings: hot and cold.', 'הפכים הם זוג מילים שהמשמעות שלהן מנוגדת: חם וקר.'), tx('A verb is a word of action: run, sing, write.', 'פועל הוא מילה שמתארת פעולה: לרוץ, לשיר, לכתוב.')], bank: [
    Q('What is the opposite of “early”?', 'מה ההפך של "מוקדם"?', tx('Late', 'מאוחר'), tx('Fast', 'מהר'), tx('Near', 'קרוב'), tx('Quiet', 'שקט')), Q('Which word is a verb?', 'איזו מילה היא פועל?', tx('Jumped', 'קפצה'), tx('Table', 'שולחן'), tx('Green', 'ירוק'), tx('Garden', 'גינה')), Q('Which word means the same as “happy”?', 'איזו מילה דומה במשמעות ל"שמח"?', tx('Joyful', 'עליז'), tx('Tired', 'עייף'), tx('Tall', 'גבוה'), tx('Cold', 'קר')),
    Q('Which sign ends a question?', 'איזה סימן בא בסוף שאלה?', '?', '!', '.', ','), Q('What is the opposite of “full”?', 'מה ההפך של "מלא"?', tx('Empty', 'ריק'), tx('Heavy', 'כבד'), tx('New', 'חדש'), tx('Round', 'עגול')), Q('Which word is an adjective?', 'איזו מילה היא שם תואר?', tx('Beautiful', 'יפה'), tx('Runs', 'רץ'), tx('Chair', 'כיסא'), tx('Yesterday', 'אתמול')), Q('A person who writes books is…', 'אדם שכותב ספרים הוא…', tx('An author', 'סופר'), tx('A pilot', 'טייס'), tx('A baker', 'אופה'), tx('A painter', 'צייר')), Q('Which word does not belong?', 'איזו מילה לא שייכת?', tx('Carrot', 'גזר'), tx('Pencil', 'עיפרון'), tx('Eraser', 'מחק'), tx('Notebook', 'מחברת'))] },
  science: { name: tx('Science', 'מדעים'), icon: 'flask', color: '#2fbf8a', teacher: TEACHERS.neta, tip: [tx('Plants make their own food from sunlight, water and air.', 'צמחים מייצרים לעצמם מזון מאור השמש, ממים ומאוויר.'), tx('Water can be ice, liquid or steam: three states of the same thing.', 'מים יכולים להיות קרח, נוזל או אדים: שלושה מצבים של אותו חומר.')], bank: [
    Q('What do plants need to grow?', 'מה צמחים צריכים כדי לגדול?', tx('Light and water', 'אור ומים'), tx('Chocolate', 'שוקולד'), tx('Darkness', 'חושך'), tx('Sand only', 'רק חול')), Q('At what temperature does water freeze?', 'באיזו טמפרטורה המים קופאים?', ltr('0°C'), ltr('25°C'), ltr('50°C'), ltr('100°C')), Q('Which planet is closest to the Sun?', 'איזה כוכב לכת הכי קרוב לשמש?', tx('Mercury', 'כוכב חמה'), tx('Mars', 'מאדים'), tx('Saturn', 'שבתאי'), tx('Earth', 'כדור הארץ')), Q('Which animal is a mammal?', 'איזו חיה היא יונק?', tx('Dolphin', 'דולפין'), tx('Shark', 'כריש'), tx('Eagle', 'נשר'), tx('Frog', 'צפרדע')),
    Q('What does a magnet pull?', 'מה מגנט מושך?', tx('Iron', 'ברזל'), tx('Wood', 'עץ'), tx('Glass', 'זכוכית'), tx('Paper', 'נייר')), Q('How many legs does a spider have?', 'כמה רגליים יש לעכביש?', '8', '6', '4', '10'), Q('Which part of the body pumps blood?', 'איזה איבר מזרים את הדם בגוף?', tx('The heart', 'הלב'), tx('The lungs', 'הריאות'), tx('The stomach', 'הקיבה'), tx('The ear', 'האוזן')), Q('What do we breathe in to live?', 'איזה גז אנחנו צריכים לנשום?', tx('Oxygen', 'חמצן'), tx('Helium', 'הליום'), tx('Steam', 'אדים'), tx('Smoke', 'עשן'))] },
  geography: { name: tx('Geography', 'גאוגרפיה'), icon: 'globe', color: '#ff9a2e', teacher: { name: tx('Ms. Yael Olam', 'המורה יעל עולם'), look: Lk({ hair: 'pony', hairColor: 0x6b2f1a, top: 'top_sweater_cream', bottom: 'bot_jeans' }) }, tip: [tx('A compass has four main directions: north, east, south and west.', 'במצפן יש ארבעה כיוונים: צפון, מזרח, דרום ומערב.'), tx('Most of the Earth is covered by water.', 'רוב כדור הארץ מכוסה במים.')], bank: [
    Q('Where does the Sun rise?', 'מאיזה כיוון זורחת השמש?', tx('East', 'מזרח'), tx('West', 'מערב'), tx('North', 'צפון'), tx('South', 'דרום')), Q('What is the capital of France?', 'מהי בירת צרפת?', tx('Paris', 'פריז'), tx('Rome', 'רומא'), tx('Madrid', 'מדריד'), tx('London', 'לונדון')), Q('What is the largest ocean?', 'מהו האוקיינוס הגדול ביותר?', tx('Pacific', 'האוקיינוס השקט'), tx('Atlantic', 'האוקיינוס האטלנטי'), tx('Indian', 'האוקיינוס ההודי'), tx('Arctic', 'אוקיינוס הקרח הצפוני')), Q('Land with water all around it is…', 'יבשה שמוקפת מים מכל הצדדים היא…', tx('An island', 'אי'), tx('A valley', 'עמק'), tx('A desert', 'מדבר'), tx('A forest', 'יער')),
    Q('On which continent is Egypt?', 'באיזו יבשת נמצאת מצרים?', tx('Africa', 'אפריקה'), tx('Europe', 'אירופה'), tx('Australia', 'אוסטרליה'), tx('South America', 'דרום אמריקה')), Q('Where do penguins live in the wild?', 'איפה חיים פינגווינים בטבע?', tx('Antarctica', 'אנטארקטיקה'), tx('The Sahara', 'סהרה'), tx('Paris', 'פריז'), tx('The North Pole', 'הקוטב הצפוני')), Q('What is the longest river in Africa?', 'מהו הנהר הארוך באפריקה?', tx('The Nile', 'הנילוס'), tx('The Amazon', 'האמזונס'), tx('The Danube', 'הדנובה'), tx('The Jordan', 'הירדן'))] },
  music: { name: tx('Music', 'מוזיקה'), icon: 'music', color: '#7c5cff', teacher: TEACHERS.adam, tip: [tx('The seven notes are Do, Re, Mi, Fa, Sol, La, Si.', 'שבעת הצלילים הם דו, רה, מי, פה, סול, לה, סי.'), tx('Instruments come in families: strings, wind, keys and percussion.', 'לכלי נגינה יש משפחות: מיתר, נשיפה, מקלדת והקשה.')], bank: [
    Q('Which note comes after Mi?', 'איזה צליל בא אחרי מי?', tx('Fa', 'פה'), tx('Do', 'דו'), tx('La', 'לה'), tx('Re', 'רה')), Q('Which one is a string instrument?', 'איזה כלי הוא כלי מיתר?', tx('Violin', 'כינור'), tx('Trumpet', 'חצוצרה'), tx('Drum', 'תוף'), tx('Flute', 'חליל')), Q('How many strings does a classical guitar have?', 'כמה מיתרים יש לגיטרה קלאסית?', '6', '3', '10', '88'), Q('Who leads an orchestra?', 'מי מוביל תזמורת?', tx('The conductor', 'המנצח'), tx('The driver', 'הנהג'), tx('The singer', 'הזמר'), tx('The dancer', 'הרקדן')),
    Q('Which instrument has black and white keys?', 'לאיזה כלי יש קלידים שחורים ולבנים?', tx('Piano', 'פסנתר'), tx('Harp', 'נבל'), tx('Saxophone', 'סקסופון'), tx('Triangle', 'משולש')), Q('Playing very softly is called…', 'נגינה חרישית מאוד נקראת…', tx('Piano', 'פיאנו'), tx('Forte', 'פורטה'), tx('Solo', 'סולו'), tx('Chorus', 'פזמון'))] },
  computers: { name: tx('Computers', 'מחשבים'), icon: 'code', color: '#17b3c9', teacher: { name: tx('Omer Byte', 'עומר בייט'), look: Lk({ skin: 0xc98d62, hairColor: 0x15151c, top: 'top_tee_stripe', bottom: 'bot_jeans' }) }, tip: [tx('A loop repeats an action, so you write it only once.', 'לולאה חוזרת על פעולה, כך שכותבים אותה רק פעם אחת.'), tx('Never share a password, not even with a friend.', 'לא משתפים סיסמה עם אף אחד, גם לא עם חברים.')], bank: [
    Q('What repeats an action in code?', 'מה חוזר על פעולה בקוד?', tx('A loop', 'לולאה'), tx('A mouse', 'עכבר'), tx('A screen', 'מסך'), tx('A cable', 'כבל')), Q('Which password is the strongest?', 'איזו סיסמה הכי חזקה?', ltr('Sun!42_Kite'), ltr('123456'), ltr('password'), ltr('aaaa')), Q('A mistake in a program is called…', 'טעות בתוכנה נקראת…', tx('A bug', 'באג'), tx('A cookie', 'עוגייה'), tx('A cloud', 'ענן'), tx('A link', 'קישור')), Q('A stranger online asks for your address. You…', 'מישהו זר ברשת מבקש את הכתובת שלך. מה עושים?', tx('Do not answer and tell an adult', 'לא עונים ומספרים למבוגר'), tx('Send it', 'שולחים'), tx('Send a photo', 'שולחים תמונה'), tx('Ask for theirs', 'מבקשים את שלו')),
    Q('Which part shows the picture?', 'איזה חלק מציג את התמונה?', tx('The screen', 'המסך'), tx('The keyboard', 'המקלדת'), tx('The speaker', 'הרמקול'), tx('The printer', 'המדפסת')), Q('What does “save” do?', 'מה עושה "שמירה"?', tx('Keeps your work', 'שומרת את העבודה'), tx('Deletes it', 'מוחקת'), tx('Prints it', 'מדפיסה'), tx('Closes the computer', 'מכבה את המחשב'))] },
};
// the bell rings on the hour; 11:00 is the long break
export const PERIODS = [8, 9, 10, 12, 13, 14, 15], BREAK = 11;
const WEEK = [['math', 'language', 'science', 'music', 'geography', 'computers', 'math'], ['language', 'math', 'geography', 'computers', 'science', 'music', 'language'], ['science', 'math', 'language', 'geography', 'computers', 'math', 'music'], ['math', 'geography', 'music', 'science', 'language', 'computers', 'science'], ['computers', 'language', 'math', 'music', 'math', 'geography', 'science'], ['music', 'math', 'language', 'science', 'geography', 'math', 'computers'], ['geography', 'science', 'math', 'language', 'music', 'computers', 'language']];
export const subjectAt = (wd, hour) => { const i = PERIODS.indexOf(hour); return i < 0 ? null : WEEK[wd][i]; };
const school = () => { const s = st().study; s.grades = s.grades || {}; s.today = s.today || {}; return s; };
const pics = {}; const pic = (id) => (pics[id] ??= (() => { try { return portrait(normalizeLook(SUBJECTS[id].teacher.look), SUBJECTS[id].color, 160); } catch { return ''; } })());

// where things stand in the classroom (rooms.js builds the furniture in the same places)
export const ROOM = { board: [-5.4, 1.95, -9.68, 6.2, 2.05], teacher: [-7.6, -8.1, 0.25], me: [-5.4, -4.35], cols: [-10.8, -8.1, -5.4, -2.7, 0], rows: [-4.95, -2.95, -0.95], zone: [-5.4, 0.35] };

export function createSchool({ scene, player, cam, getInterior, getPlace, isWorking }) {
  let room = null, cur = null; const bar = h('div', { class: 'class-bar sch-bar hidden' }); document.body.append(bar);
  const bell = () => [988, 784, 988, 784, 1175].forEach((f, i) => { tone(f, 0.35, 'sine', 0.13, i * 0.22); tone(f * 2, 0.2, 'triangle', 0.04, i * 0.22); });

  // ---------- the blackboard
  function chalk(title, text, foot = '', mark = '') {
    if (!room) return; const x = room.x, W = 1240, H = 410, rtl = L(tx('e', 'h')) === 'h'; x.direction = rtl ? 'rtl' : 'ltr'; x.fillStyle = '#23594a'; x.fillRect(0, 0, W, H); for (let i = 0; i < 26; i++) { x.fillStyle = `rgba(255,255,255,${0.012 + (i % 4) * 0.007})`; x.fillRect((i * 173) % W, (i * 67) % H, 260, 10); }
    x.textAlign = 'center'; x.fillStyle = '#ffe27a'; x.font = '700 50px Rubik, Arial'; x.fillText(title, W / 2, 66); x.strokeStyle = '#ffe27a99'; x.lineWidth = 4; x.beginPath(); x.moveTo(W / 2 - 210, 86); x.quadraticCurveTo(W / 2, 98, W / 2 + 210, 86); x.stroke();
    x.fillStyle = '#ffffff'; let size = 60, lines; do { x.font = `700 ${size}px Rubik, Arial`; lines = ['']; for (const w of text.split(' ')) { const c = lines.at(-1) ? lines.at(-1) + ' ' + w : w; if (x.measureText(c).width > W - 130) lines.push(w); else lines[lines.length - 1] = c; } size -= 5; } while (lines.length > 3 && size > 28);
    lines.forEach((l, i) => x.fillText(l, W / 2, 218 + (i - (lines.length - 1) / 2) * (size + 16))); if (foot) { x.fillStyle = '#a9f0d0'; x.font = '700 40px Rubik, Arial'; x.fillText(foot, W / 2, H - 34); }
    if (mark) { x.strokeStyle = mark === 'ok' ? '#7dffb0' : '#ff9a9a'; x.lineWidth = 16; x.lineCap = 'round'; x.beginPath(); if (mark === 'ok') { x.moveTo(60, 200); x.lineTo(100, 245); x.lineTo(180, 140); } else { x.moveTo(70, 150); x.lineTo(160, 240); x.moveTo(160, 150); x.lineTo(70, 240); } x.stroke(); }
    room.tex.needsUpdate = true;
  }
  const idle = () => { const c = clock(), id = subjectAt(c.weekday, c.hour); if (id) return chalk(L(SUBJECTS[id].name), L(tx('Good morning! Please sit down', 'בוקר טוב! נא לשבת')), L(SUBJECTS[id].teacher.name)); const n = PERIODS.find((p) => p > c.hour); chalk(L(c.hour === BREAK ? tx('Break time!', 'הפסקה!') : tx('Lumora School', 'בית ספר לומורה')), n && c.hour >= 7 ? L(tx(`Next lesson: ${SUBJECTS[subjectAt(c.weekday, n)].name.en}`, `השיעור הבא: ${SUBJECTS[subjectAt(c.weekday, n)].name.he}`)) : L(tx('See you tomorrow', 'נתראה מחר')), n && c.hour >= 7 ? hh(n) : ''); };

  // ---------- people in the room
  const person = (look, x, z, rot, seat) => { const c = buildCharacter(look); c.root.position.set(room.it.IX + x, 0, room.it.IZ + z); c.root.rotation.y = rot; scene.add(c.root); const p = { c, rot, seat, hand: 2 + Math.random() * 6 }; room.people.push(p); return p; };
  const clear = () => { for (const p of room.people) { scene.remove(p.c.root); disposeTree(p.c.root); } room.people = []; room.teacher = null; };
  function fill(id) {
    clear(); room.subject = id; if (id) { const [x, z, r] = ROOM.teacher; room.teacher = person(normalizeLook(SUBJECTS[id].teacher.look), x, z, r, false); ROOM.rows.forEach((rz, i) => ROOM.cols.forEach((cx, k) => { if ((i === 0 && k === 2) || (i * 3 + k * 2) % 5 === 3) return; const p = person(randomLook(), cx, rz + 0.6, PI, true); p.c.root.scale.multiplyScalar(0.94); })); } idle(); zone();
  }
  function zone() {
    const z = room.it.zones, i = z.indexOf(room.zone); if (i >= 0) z.splice(i, 1); room.zone = null; if (cur || !room.subject) return; const n = SUBJECTS[room.subject].name;
    room.zone = { kind: 'class', x: room.it.IX + ROOM.zone[0], z: room.it.IZ + ROOM.zone[1], r: 2.8, label: L(tx(`Sit down for the lesson: ${n.en}`, `להתיישב לשיעור ${n.he}`)), act: () => start() }; z.push(room.zone);
  }

  // ---------- a lesson
  function start() {
    if (cur || !room) return; if (panelOpen()) closePanel(); if (isWorking()) return toast(L(tx('Finish your shift first', 'קודם מסיימים את המשמרת')), 'bad');
    const c = clock(), id = room.subject; if (!id) return toast(L(tx('There is no lesson right now', 'אין שיעור עכשיו')), 'info'); const key = `${c.day}-${c.hour}`; if (school().today[key] != null) return toast(L(tx('You have already done this lesson. The next one starts on the hour', 'כבר למדת בשיעור הזה. השיעור הבא מתחיל בשעה העגולה')), 'info', 5000);
    const S = SUBJECTS[id]; cur = { id, key, i: -1, right: 0, qs: S.make ? S.make() : mix(S.bank).slice(0, 5), tip: S.tip[R(0, S.tip.length - 1)] }; zone();
    const [x, z] = ROOM.me; player.teleport(room.it.IX + x, room.it.IZ + z, PI); player.sitAt({ x: room.it.IX + x, z: room.it.IZ + z, rot: PI, y: 0, seatY: 0.47, lock: true }); cam.yaw = 0; cam.pitch = 0.2; cam.targetDist = 3.4; cam.snap(player.pos); document.body.classList.add('in-class'); input.enabled = false; bar.classList.remove('hidden');
    bell(); room.teacher.c.wave = 1.5; bus.emit('classStart', { id }); addEventListener('keydown', onKey); intro();
  }
  const onKey = (e) => { const n = /^(?:Digit|Numpad)([1-4])$/.exec(e.code); if (n && !e.repeat) bar.querySelectorAll('.sch-a')[+n[1] - 1]?.click(); else if (e.code === 'Escape') quit(); };
  const top = (say) => h('div', { class: 'cb-top' }, h('img', { src: pic(cur.id), alt: '' }), h('div', { class: 'cb-say' }, h('b', {}, L(SUBJECTS[cur.id].teacher.name)), h('span', {}, say)), h('span', { class: 'cb-n' }, ltr(`${Math.max(0, cur.i) + 1}/5`)), h('button', { class: 'x', 'aria-label': L(tx('Leave the lesson', 'יציאה מהשיעור')), onclick: quit }, icon('close')));
  function intro() { const S = SUBJECTS[cur.id]; chalk(L(S.name), L(cur.tip)); bar.replaceChildren(top(L(tx('Good morning, class! Look at the board. Today we learn something new.', 'בוקר טוב, כיתה! מסתכלים על הלוח. היום לומדים משהו חדש.'))), h('p', { class: 'sch-tip' }, icon('bulb'), ' ', L(cur.tip)), h('button', { class: 'btn primary sch-go', onclick: next }, L(tx('I am ready for the questions', 'אפשר לעבור לשאלות')))); }
  function next() {
    if (!cur) return; if (++cur.i >= 5) return finish(); const [q, a, w] = cur.qs[cur.i], opts = mix([a, ...w]), S = SUBJECTS[cur.id], show = (o) => (typeof o === 'string' ? ltr(o) : L(o)); chalk(`${L(S.name)} · ${L(tx(`Question ${cur.i + 1}`, `שאלה ${cur.i + 1}`))}`, L(q)); let done = false;
    const say = h('span', {}, L(q)); bar.replaceChildren(top(say), h('div', { class: 'sch-as' }, opts.map((o, k) => h('button', { class: 'sch-a', onclick: (e) => {
      if (done || !cur) return; done = true; const ok = o === a; if (ok) cur.right++; e.currentTarget.classList.add(ok ? 'ok' : 'no'); bar.querySelectorAll('.sch-a')[opts.indexOf(a)].classList.add('ok'); ok ? [880, 1320].forEach((f, i) => tone(f, 0.16, 'triangle', 0.13, i * 0.1)) : tone(240, 0.22, 'sine', 0.1);
      say.textContent = L(ok ? [tx('Exactly right!', 'נכון מאוד!'), tx('Well done!', 'כל הכבוד!'), tx('Excellent!', 'מצוין!')][R(0, 2)] : tx(`Good try. The answer is: ${typeof a === 'string' ? a : a.en}`, `ניסיון יפה. התשובה היא: ${typeof a === 'string' ? ltr(a) : a.he}`)); chalk(L(S.name), show(a), '', ok ? 'ok' : 'no'); if (ok && room.teacher) room.teacher.c.wave = 0.9; const mine = cur; setTimeout(() => { if (cur === mine) next(); }, ok ? 1200 : 2300); } }, h('i', {}, ltr(String(k + 1))), show(o)))));
  }
  function stop() { removeEventListener('keydown', onKey); cur = null; bar.classList.add('hidden'); document.body.classList.remove('in-class'); if (player.seat) player.seat = null; input.enabled = !panelOpen(); if (room) { idle(); zone(); } }
  function quit() { if (!cur) return; stop(); toast(L(tx('You left the lesson early', 'יצאת מהשיעור באמצע')), 'info'); }
  function finish() {
    const { id, key, right } = cur, S = SUBJECTS[id], s = school(), grade = right * 20, g = (s.grades[id] = s.grades[id] || []); stop(); bell();
    g.push(grade); if (g.length > 8) g.shift(); const day = key.split('-')[0]; for (const k of Object.keys(s.today)) if (!k.startsWith(day + '-')) delete s.today[k]; s.today[key] = grade; s.lessons++; s.points += right * 2; addXP(10 + right * 6); if (right) earn(right * 2, 'lesson'); changeNeeds({ energy: -6, fun: right >= 3 ? 6 : 2 });
    let dip = false; if (!s.diploma && Object.keys(SUBJECTS).every((k) => (s.grades[k] || []).length >= 2)) { dip = true; s.diploma = clock().day; earn(100, L(tx('School certificate prize', 'פרס תעודת בית הספר'))); addNews({ key: 'school-dip', icon: '🎓', title: tx(`${st().profile.charName} finished a full school programme`, `${st().profile.charName} סיים/ה תוכנית לימודים מלאה`) }); }
    markDirty(); bus.emit('lesson'); bus.emit('classDone', { id, stars: right >= 5 ? 3 : right >= 3 ? 2 : 1 }); if (right >= 3) player.char.wave = 1.3;
    openPanel({ title: L(tx('End of the lesson', 'סוף השיעור')), icon: S.icon, body: h('div', { class: 'cl-end' }, h('img', { class: 'cl-face', src: pic(id), alt: '' }), h('b', {}, L(S.teacher.name)), h('p', {}, L(right === 5 ? tx('A perfect score! I am proud of you.', 'ציון מושלם! כל הכבוד לך.') : right >= 3 ? tx('Lovely work. See you in the next lesson!', 'עבודה יפה. נתראה בשיעור הבא!') : tx('Every lesson makes you stronger. Try again!', 'כל שיעור מחזק. בפעם הבאה ילך יותר טוב!'))),
      h('div', { class: 'sch-grade', style: { '--c': S.color } }, ltr(String(grade))), h('p', { class: 'good' }, ltr(`+${10 + right * 6} XP`), ' · ', L(tx(`${right * 2} study points`, `${right * 2} נקודות לימוד`))), dip ? h('p', { class: 'cl-dip' }, icon('trophy'), ' ', L(tx('You studied every subject and earned the school certificate, and 100 ₪!', 'למדת את כל המקצועות וזכית בתעודת בית הספר וב־100 ₪!'))) : null,
      h('div', { class: 'row' }, h('button', { class: 'btn', onclick: () => openDesk('report') }, icon('star'), L(tx('My report card', 'התעודה שלי'))), h('button', { class: 'btn primary', onclick: () => closePanel() }, L(tx('Thank you!', 'תודה רבה!'))))) });
  }

  // ---------- the school office: today, the whole week, the report card
  function openDesk(tab = 'today') {
    const render = (tb) => {
      const c = clock(), s = school(), box = h('div', { class: 'sch' });
      if (tb === 'today') { const id = subjectAt(c.weekday, c.hour); box.append(h('p', {}, L(tx('Lessons start on the hour. Sit at your desk in the front row, listen, and answer five questions.', 'כל שעה עגולה מתחיל שיעור. יושבים בשולחן שלכם בשורה הראשונה, מקשיבים ועונים על חמש שאלות.'))));
        const list = h('div', { class: 'sch-day' }); for (const p of [...PERIODS.slice(0, 3), BREAK, ...PERIODS.slice(3)]) { if (p === BREAK) { list.append(h('div', { class: 'sch-row brk' }, h('small', {}, hh(p)), icon('food'), h('b', {}, L(tx('Long break', 'הפסקה גדולה'))))); continue; } const k = subjectAt(c.weekday, p), S = SUBJECTS[k], g = s.today[`${c.day}-${p}`], now = p === c.hour; list.append(h('div', { class: `sch-row ${now ? 'now' : p < c.hour ? 'past' : ''}`, style: { '--c': S.color } }, h('small', {}, hh(p)), h('span', { class: 'sch-ic' }, icon(S.icon)), h('b', {}, L(S.name)), h('small', { class: 'sch-t' }, L(S.teacher.name)), g != null ? h('em', {}, ltr(String(g))) : now ? h('em', {}, L(tx('Now', 'עכשיו'))) : null)); }
        box.append(list, h('button', { class: 'btn primary sch-join', disabled: !id || s.today[`${c.day}-${c.hour}`] != null, onclick: () => { closePanel(); start(); } }, icon('school'), L(id ? tx(`Go into the ${SUBJECTS[id].name.en} lesson`, `להיכנס לשיעור ${SUBJECTS[id].name.he}`) : c.hour === BREAK ? tx('It is break time', 'עכשיו הפסקה') : tx('No lessons now (8:00–16:00)', 'אין שיעורים עכשיו (8:00–16:00)')))); }
      else if (tb === 'week') box.append(h('div', { class: 'sch-scroll' }, h('table', { class: 'sch-week' }, h('tr', {}, h('th'), WEEKDAYS.map((w, i) => h('th', { class: i === c.weekday ? 'on' : '' }, t('wd_' + w).replace(/^יום /, '')))), PERIODS.map((p) => h('tr', {}, h('th', {}, hh(p)), WEEKDAYS.map((_, i) => { const S = SUBJECTS[subjectAt(i, p)]; return h('td', { class: i === c.weekday ? 'on' : '', style: { '--c': S.color } }, h('span', {}, icon(S.icon), L(S.name))); }))))));
      else { box.append(h('p', {}, L(tx(`${s.points} study points · ${s.lessons} lessons`, `${s.points} נקודות לימוד · ${s.lessons} שיעורים`))), h('div', { class: 'sch-rep' }, Object.entries(SUBJECTS).map(([k, S]) => { const g = s.grades[k] || [], avg = g.length ? Math.round(g.reduce((a, b) => a + b, 0) / g.length) : null; return h('div', { class: 'sch-line', style: { '--c': S.color } }, h('span', { class: 'sch-ic' }, icon(S.icon)), h('b', {}, L(S.name)), h('div', { class: 'sch-bar2' }, h('i', { style: { width: `${avg || 0}%` } })), h('em', {}, avg == null ? '–' : ltr(String(avg)))); })), h('p', { class: 'hint' }, L(s.diploma ? tx('You have the school certificate!', 'יש לך תעודת בית הספר!') : tx('Finish two lessons in every subject to earn the school certificate and 100 ₪.', 'מסיימים שני שיעורים בכל מקצוע ומקבלים את תעודת בית הספר ו־100 ₪.')))); }
      return h('div', {}, tabs([['today', L(tx('Today', 'היום'))], ['week', L(tx('Weekly timetable', 'מערכת שבועית'))], ['report', L(tx('Report card', 'תעודה'))]], tb, (x) => setPanelBody(render(x))), box);
    };
    openPanel({ title: L(tx('Bright Minds Academy', 'אקדמיית ניצוצות')), icon: 'school', wide: true, body: render(tab) });
  }

  function update(dt) {
    const it = getInterior(), here = it && getPlace()?.id === 'school' ? it : null;
    if (room && room.it !== here) { if (cur) stop(); clear(); room.mesh.parent?.remove(room.mesh); room.tex.dispose(); room.mesh.geometry.dispose(); room.mesh.material.dispose(); room = null; }
    if (!here) return;
    if (!room) { const cv = document.createElement('canvas'); cv.width = 1240; cv.height = 410; const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; const [x, y, z, w, hgt] = ROOM.board, mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, hgt), new THREE.MeshBasicMaterial({ map: tex })); mesh.position.set(x, y, z); it.group.add(mesh); room = { it, x: cv.getContext('2d'), tex, mesh, people: [], hour: -1 }; }
    const c = clock(); if (c.hour !== room.hour && !cur) { const first = room.hour < 0; room.hour = c.hour; const id = subjectAt(c.weekday, c.hour); if (!first && (id || room.subject)) { bell(); toast(L(id ? tx(`The bell rings: ${SUBJECTS[id].name.en}`, `צלצול! מתחיל שיעור ${SUBJECTS[id].name.he}`) : tx('The bell rings: break time', 'צלצול! הפסקה')), 'info'); } fill(id); }
    for (const p of room.people) { p.c.root.rotation.y = p.rot; if (p.seat && (p.hand -= dt) < 0) { p.hand = 5 + Math.random() * 12; if (cur) p.c.wave = 0.9; } p.c.animate(dt, 0, p.seat ? 'sit' : 'ground', { seatY: 0.47, hold: p.seat }); }
  }
  return { update, openDesk, start, quit, get active() { return cur; }, get room() { return room; } };
}
