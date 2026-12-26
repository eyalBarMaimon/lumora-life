// Job applications: a real candidate questionnaire (general + job-specific questions, availability), a short review,
// then an organised letter in the phone's Messages app: offer (position, workplace, work days per week, which days,
// shift hours, pay per shift, weekly estimate, start day, benefits) with Accept / Decline, or a kind rejection.
// Accepted jobs keep a schedule: shifts can be worked only on your work days and hours.
import { h, openPanel, closePanel, setPanelBody, toast, icon } from './dom.js';
import { t, L } from '../core/i18n.js';
import { st, markDirty, earn, addNews, addXP } from '../core/state.js';
import { clock, WEEKDAYS } from '../core/time.js';
import { JOBS, JOB_RANKS, placeById } from '../world/data.js';
import { bus } from '../core/events.js';

const tx = (en, he) => ({ en, he });
const A = (en, he, p) => [tx(en, he), p];
const GENERAL = [
  { q: tx('Why do you want this job?', 'למה את/ה רוצה את העבודה הזו?'), a: [A('I love working with people', 'אני אוהב/ת לעבוד עם אנשים', 3), A('To learn and grow', 'כדי ללמוד ולהתקדם', 3), A('Just for the money', 'רק בשביל הכסף', 1), A('I don\'t really know', 'אני לא ממש יודע/ת', 0)] },
  { q: tx('A customer is upset. What do you do?', 'לקוח כועס. מה עושים?'), a: [A('Listen calmly and help fix it', 'מקשיבים ברוגע ועוזרים לפתור', 3), A('Call the manager right away', 'קוראים מיד למנהל', 2), A('Ignore them', 'מתעלמים', 0), A('Argue back', 'מתווכחים איתו', 0)] },
  { q: tx('You will be late for your shift. What do you do?', 'את/ה עומד/ת לאחר למשמרת. מה עושים?'), a: [A('Let the team know early', 'מודיעים לצוות מראש', 3), A('Come late and say nothing', 'מגיעים באיחור בלי להגיד', 0), A('Skip the shift', 'מדלגים על המשמרת', 0), A('Ask a friend to cover', 'מבקשים מחבר/ה להחליף', 2)] },
  { q: tx('How do you work in a team?', 'איך את/ה עובד/ת בצוות?'), a: [A('I help everyone and share tasks', 'עוזר/ת לכולם ומתחלק/ת במשימות', 3), A('I do my part well', 'עושה את החלק שלי היטב', 2), A('I prefer to work alone', 'מעדיף/ה לעבוד לבד', 1)] },
];
const SPECIFIC = {
  barista: [{ q: tx('What goes into a cappuccino?', 'ממה מכינים קפוצ\'ינו?'), a: [A('Espresso and foamed milk', 'אספרסו וחלב מוקצף', 3), A('Tea and lemon', 'תה ולימון', 0), A('Orange juice', 'מיץ תפוזים', 0)] },
    { q: tx('The line is long. What first?', 'התור ארוך. מה קודם?'), a: [A('Smile, take orders in turn', 'מחייכים ולוקחים הזמנות לפי הסדר', 3), A('Serve friends first', 'מגישים קודם לחברים', 0), A('Close the café', 'סוגרים את בית הקפה', 0)] }],
  cook: [{ q: tx('Before cooking you…', 'לפני שמבשלים…'), a: [A('Wash hands and clean the station', 'שוטפים ידיים ומנקים את עמדת העבודה', 3), A('Start right away', 'מתחילים מיד', 0), A('Taste with your fingers', 'טועמים עם האצבעות', 0)] },
    { q: tx('A burger order says "no onions". You…', 'בהזמנה של המבורגר כתוב "בלי בצל". מה עושים?'), a: [A('Make it exactly as ordered', 'מכינים בדיוק לפי ההזמנה', 3), A('Add onions anyway', 'מוסיפים בצל בכל זאת', 0), A('Ask the customer to pick them out', 'מבקשים מהלקוח להוציא אותו', 1)] }],
  pizzaiolo: [{ q: tx('What makes a great pizza base?', 'מה עושה בצק פיצה מעולה?'), a: [A('Dough that rested and a hot oven', 'בצק שתפח ותנור חם', 3), A('Frozen bread', 'לחם קפוא', 0), A('Lots of sugar', 'הרבה סוכר', 0)] },
    { q: tx('The oven is full. You…', 'התנור מלא. מה עושים?'), a: [A('Plan the order of pizzas', 'מתכננים את סדר הפיצות', 3), A('Stack pizzas on top of each other', 'שמים פיצות אחת על השנייה', 0), A('Tell customers to leave', 'מבקשים מהלקוחות ללכת', 0)] }],
  scooper: [{ q: tx('A kid can\'t choose a flavour. You…', 'ילד לא מצליח לבחור טעם. מה עושים?'), a: [A('Offer small tastes', 'מציעים טעימות קטנות', 3), A('Choose for them fast', 'בוחרים בשבילו מהר', 1), A('Tell them to hurry', 'אומרים לו למהר', 0)] },
    { q: tx('Ice cream must be kept at…', 'באיזו טמפרטורה שומרים גלידה?'), a: [A('About −18°C in the freezer', 'בערך מינוס 18 מעלות במקפיא', 3), A('Room temperature', 'בטמפרטורת החדר', 0), A('In the sun', 'בשמש', 0)] }],
  cashier: [{ q: tx('A customer pays 50 for something that costs 32. Change?', 'לקוח משלם 50 על מוצר שעולה 32. כמה עודף?'), a: [A('18', '18', 3), A('12', '12', 0), A('28', '28', 0)] },
    { q: tx('You see an item with no price. You…', 'יש מוצר בלי מחיר. מה עושים?'), a: [A('Check the price politely', 'בודקים את המחיר בנימוס', 3), A('Guess a price', 'מנחשים מחיר', 0), A('Give it for free', 'נותנים אותו בחינם', 0)] }],
  nurse: [{ q: tx('A patient feels scared. You…', 'מטופל מפחד. מה עושים?'), a: [A('Explain gently and stay with them', 'מסבירים בעדינות ונשארים לידו', 3), A('Tell them to be brave and leave', 'אומרים לו להיות אמיץ והולכים', 1), A('Laugh', 'צוחקים', 0)] },
    { q: tx('Before helping a patient you…', 'לפני שעוזרים למטופל…'), a: [A('Clean your hands', 'מנקים ידיים', 3), A('Eat a snack', 'אוכלים חטיף', 0), A('Check your phone', 'בודקים את הטלפון', 0)] }],
  receptionist: [{ q: tx('A guest arrives tired at night. You…', 'אורח מגיע עייף בלילה. מה עושים?'), a: [A('Welcome them and check in quickly', 'מקבלים בחום ועושים צ\'ק־אין מהר', 3), A('Ask them to wait till morning', 'מבקשים שיחכה לבוקר', 0), A('Send them to another hotel', 'שולחים למלון אחר', 0)] },
    { q: tx('A guest lost their key. You…', 'אורח איבד את המפתח. מה עושים?'), a: [A('Check their ID and make a new key', 'בודקים תעודה ומכינים מפתח חדש', 3), A('Open any room', 'פותחים להם חדר אחר', 0), A('Tell them it\'s their problem', 'אומרים שזו הבעיה שלהם', 0)] }],
};
SPECIFIC.seller = [{ q: tx('A customer wants a party outfit in pink. You…', 'לקוחה מחפשת בגד למסיבה בוורוד. מה עושים?'), a: [A('Show her pink party items and ask her size', 'מראים לה פריטים ורודים למסיבה ושואלים מה המידה', 3), A('Show the cheapest item', 'מראים את הפריט הכי זול', 1), A('Say we have nothing', 'אומרים שאין כלום', 0)] },
  { q: tx('A shirt costs 35 and the customer pays 50. Change?', 'חולצה עולה 35 והלקוח משלם 50. כמה עודף?'), a: [A('15', '15', 3), A('25', '25', 0), A('5', '5', 0)] }];
SPECIFIC.waiter = [SPECIFIC.barista[1], { q: tx('You bring a dish to the wrong table. You…', 'הבאת מנה לשולחן הלא נכון. מה עושים?'), a: [A('Apologise and take it to the right table', 'מתנצלים ומביאים לשולחן הנכון', 3), A('Leave it there', 'משאירים אותה שם', 0), A('Eat it', 'אוכלים אותה', 0)] }];
const ROLE_Q = { waiter: 'waiter', cook: 'cook', seller: 'seller', cashier: 'cashier' };
const DAYS_OPTS = [3, 4, 5];
const SHIFTS = [['morning', tx('Morning shift', 'משמרת בוקר')], ['evening', tx('Evening shift', 'משמרת ערב')]];
const wdName = (i) => t('wd_' + WEEKDAYS[i]);
// working days spread over the week: 3 → Sun Tue Thu, 4 → Sun Mon Wed Thu, 5 → Sun–Thu
const DAY_SETS = { 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 3, 4] };
export function shiftHours(job, kind) {
  const [a, b] = job.hours, len = 6;
  if (kind === 'morning') { const s = Math.max(a, 8); return [s, Math.min(s + len, b)]; }
  const e = Math.min(b, 22) <= a + len ? b : Math.min(b, 22); return [Math.max(a, e - len), e];
}
const hh = (n) => `${String(n % 24).padStart(2, '0')}:00`;
const ltr = (x) => `\u2066${x}\u2069`;   // keep times and numbers in order inside Hebrew text

const jobsState = () => { const s = st(); s.jobs.applied = s.jobs.applied || {}; s.jobs.schedule = s.jobs.schedule || {}; s.inbox = s.inbox || []; return s; };
export const unreadCount = () => (st().inbox || []).filter((m) => !m.read).length;

// ---------- the questionnaire ----------
export function openApplication(place, ctx) {
  const jobId = place.job, job = JOBS[jobId], s = jobsState(), c = clock();
  if (s.jobs.current && s.jobs.current !== jobId) return toast(L(tx('You already have a job — resign first to apply somewhere else', 'יש לך כבר עבודה – צריך להתפטר קודם כדי להגיש מועמדות למקום אחר')), 'bad');
  const prev = s.jobs.applied[jobId];
  if (prev && prev.status === 'pending') return toast(L(tx('Your application is being reviewed — check Messages on your phone', 'המועמדות שלך בבדיקה – בדקו את ההודעות בטלפון')), 'info');
  if (prev && prev.status === 'rejected' && prev.day === c.day) return toast(L(tx('You can apply here again tomorrow', 'אפשר להגיש כאן שוב מחר')), 'bad');
  const qs = [...GENERAL.slice(0, 3), ...(SPECIFIC[jobId] || SPECIFIC[ROLE_Q[job.role]] || []), GENERAL[3]];
  const answers = []; let days = 4, shift = 'morning';
  const total = qs.length + 1;
  const head = (i) => h('div', { class: 'jq-head' },
    h('div', { class: 'jq-logo' }, icon('briefcase')), h('div', {}, h('b', {}, L(tx(`Application: ${job.name.en}`, `מועמדות: ${job.name.he}`))), h('small', {}, L(place.name))),
    h('div', { class: 'jq-prog' }, h('i', { style: { width: `${(i / total) * 100}%` } })), h('small', { class: 'jq-step' }, `${Math.min(i + 1, total)} / ${total}`));
  const step = (i) => {
    if (i < qs.length) {
      const q = qs[i];
      return h('div', { class: 'jq' }, head(i), h('h3', { class: 'jq-q' }, L(q.q)),
        h('div', { class: 'jq-opts' }, q.a.map(([label, pts], k) => h('button', { class: 'jq-opt', onclick: () => { answers[i] = pts; setPanelBody(step(i + 1)); } }, h('span', { class: 'jq-letter' }, 'ABCD'[k]), L(label)))));
    }
    if (i === qs.length) {
      const body = h('div', { class: 'jq' }, head(i), h('h3', { class: 'jq-q' }, L(tx('Your availability', 'הזמינות שלך'))));
      const dayRow = h('div', { class: 'jq-choice' }), shiftRow = h('div', { class: 'jq-choice' });
      const draw = () => {
        dayRow.replaceChildren(...DAYS_OPTS.map((n) => h('button', { class: `chip ${days === n ? 'on' : ''}`, onclick: () => { days = n; draw(); } }, L(tx(`${n} days a week`, `${n} ימים בשבוע`)))));
        shiftRow.replaceChildren(...SHIFTS.map(([k, n]) => { const [a, b] = shiftHours(job, k); return h('button', { class: `chip ${shift === k ? 'on' : ''}`, onclick: () => { shift = k; draw(); } }, `${L(n)} ${hh(a)}–${hh(b)}`); }));
      };
      draw();
      body.append(h('p', { class: 'hint' }, L(tx('How many days a week can you work?', 'כמה ימים בשבוע את/ה יכול/ה לעבוד?'))), dayRow,
        h('p', { class: 'hint' }, L(tx('Which shift do you prefer?', 'איזו משמרת את/ה מעדיף/ה?'))), shiftRow,
        h('button', { class: 'btn primary big', style: { marginTop: '14px' }, onclick: () => submit() }, icon('send'), ' ', L(tx('Send application', 'שליחת מועמדות'))));
      return body;
    }
    return null;
  };
  function submit() {
    const max = qs.reduce((n, q) => n + Math.max(...q.a.map((x) => x[1])), 0);
    const score = Math.round((answers.reduce((n, x) => n + x, 0) / max) * 100);
    s.jobs.applied[jobId] = { day: clock().day, status: 'pending', score, days, shift, place: place.id };
    markDirty();
    setPanelBody(h('div', { class: 'jq jq-sent' }, h('div', { class: 'jq-spinner' }, icon('briefcase')),
      h('h3', {}, L(tx('Application sent!', 'המועמדות נשלחה!'))),
      h('p', { class: 'hint' }, L(tx(`The team at ${place.name.en} is reading your answers. You will get a message on your phone in a moment.`, `הצוות ב${place.name.he} קורא את התשובות שלך. תוך רגע תגיע אליך הודעה לטלפון.`))),
      h('button', { class: 'btn', onclick: () => closePanel() }, L(tx('Close', 'סגירה')))));
    setTimeout(() => decide(jobId, ctx), 4000);
  }
  openPanel({ title: t('apply_job'), icon: 'briefcase', body: step(0), cls: 'jq-panel' });
}

function decide(jobId, ctx) {
  const s = jobsState(), app = s.jobs.applied[jobId]; if (!app || app.status !== 'pending') return;
  const job = JOBS[jobId], place = placeById[app.place], c = clock();
  const ok = app.score >= 55;
  const start = c.day + 1;
  const [a, b] = shiftHours(job, app.shift);
  const msg = { id: 'm' + Date.now().toString(36), day: c.day, time: c.hour, read: false, from: place.name, job: jobId, place: place.id, kind: ok ? 'offer' : 'reject', score: app.score };
  if (ok) Object.assign(msg, { days: DAY_SETS[app.days], hours: [a, b], pay: job.pay, start, bonus: app.score >= 85 ? Math.round(job.pay * 3) : 0, status: 'open' });
  app.status = ok ? 'offered' : 'rejected';
  s.inbox.unshift(msg); markDirty();
  bus.emit('inbox');
  void ctx;
}

// ---------- the letter ----------
export function renderMessage(m, ctx, back) {
  const s = jobsState(); m.read = true; markDirty(); bus.emit('inbox');
  const job = JOBS[m.job], place = placeById[m.place];
  const name = s.profile.charName || '';
  const row = (k, v, ic) => h('div', { class: 'ml-row' }, h('span', { class: 'ml-k' }, ic ? icon(ic) : null, k), h('b', { class: 'ml-v' }, v));
  const card = h('div', { class: `ml-letter ${m.kind}` },
    h('div', { class: 'ml-top' }, h('div', { class: 'ml-logo' }, icon(kindIcon(m))), h('div', {}, h('b', {}, L(m.from)), h('small', {}, `${t('day')} ${m.day} · ${hh(m.time)}`))),
    h('h3', { class: 'ml-title' }, L(kindTitle(m))));
  if (m.kind === 'offer') {
    const weekly = m.pay * m.days.length;
    card.append(
      h('p', {}, L(tx(`Hi ${name}! Thank you for applying. We loved your answers (score ${m.score}%) and are happy to offer you the job:`, `היי ${name}! תודה שהגשת מועמדות. אהבנו את התשובות שלך (ציון ${m.score}%) ושמחים להציע לך את התפקיד:`))),
      h('div', { class: 'ml-table' },
        row(L(tx('Position', 'תפקיד')), L(job.name), 'briefcase'),
        row(L(tx('Workplace', 'מקום עבודה')), L(place.name), 'pin'),
        row(L(tx('Days per week', 'ימי עבודה בשבוע')), L(tx(`${m.days.length} days`, `${m.days.length} ימים`)), 'calendar'),
        row(L(tx('Work days', 'ימים')), m.days.map(wdName).join(' · '), 'calendar'),
        row(L(tx('Hours', 'שעות')), ltr(`${hh(m.hours[0])}–${hh(m.hours[1])}`), 'clock'),
        row(L(tx('Pay per shift', 'שכר למשמרת')), `${m.pay} + ${L(tx('tips', 'טיפים'))}`, 'coin'),
        row(L(tx('Weekly estimate', 'הערכה שבועית')), ltr(`~${weekly}`), 'coin'),
        row(L(tx('Starting rank', 'דרגת פתיחה')), L(JOB_RANKS[0].name), 'star'),
        row(L(tx('Start', 'תחילת עבודה')), `${t('day')} ${m.start} (${wdName((m.start - 1) % 7)})`, 'flag'),
        m.bonus ? row(L(tx('Signing bonus', 'מענק חתימה')), ltr(`+${m.bonus}`), 'gift') : null),
      h('p', { class: 'hint' }, L(tx('Benefits: free staff meal every shift, promotions every few shifts (higher rank = higher pay).', 'הטבות: ארוחת צוות חינם בכל משמרת, וקידום כל כמה משמרות (דרגה גבוהה יותר = שכר גבוה יותר).'))));
    if (m.status === 'open') card.append(h('div', { class: 'ml-btns' },
      h('button', { class: 'btn primary', onclick: () => { accept(m); back(); } }, icon('check'), ' ', L(tx('Accept the job', 'קבלת ההצעה'))),
      h('button', { class: 'btn ghost', onclick: () => { m.status = 'declined'; const a = s.jobs.applied[m.job]; if (a) a.status = 'declined'; markDirty(); toast(L(tx('Offer declined', 'ההצעה נדחתה')), 'info'); back(); } }, L(tx('Decline', 'דחייה')))));
    else card.append(h('p', { class: 'ml-status' }, L(m.status === 'accepted' ? tx('✔ You accepted this offer', '✔ קיבלת את ההצעה') : tx('You declined this offer', 'דחית את ההצעה'))));
  } else if (m.kind === 'class') {
    card.append(h('p', {}, L(m.text)), h('div', { class: 'ml-btns' }, h('button', { class: 'btn primary', onclick: () => { closePanel(); ctx.navigateToPlace(m.place); } }, icon('pin'), ' ', L(tx('Take me there', 'לנווט לשם')))));
  } else if (m.kind === 'invite') {
    card.append(h('p', {}, L(m.text)), h('div', { class: 'ml-btns' }, h('button', { class: 'btn primary ml-invite', onclick: () => { closePanel(); ctx.filmdays.invite({ ...m.premiere, kind: 'premiere' }); } }, icon('mail'), ' ', L(tx('Open the envelope', 'לפתוח את המעטפה')))));
  } else if (m.kind === 'late') {
    card.append(
      h('p', {}, L(tx(`Hi ${name}, your shift as ${job.name.en} began at ${hh(m.hours[0])} and you have not arrived yet. The team is waiting for you!`, `היי ${name}, המשמרת שלך בתפקיד ${job.name.he} התחילה ב־${ltr(hh(m.hours[0]))} ועוד לא הגעת. הצוות מחכה לך!`))),
      h('div', { class: 'ml-table' },
        row(L(tx('Shift hours', 'שעות המשמרת')), ltr(`${hh(m.hours[0])}–${hh(m.hours[1])}`), 'clock'),
        row(L(tx('Taken off your next salary', 'יורד מהשכר הבא')), ltr(`-${m.fine} ₪`), 'coin')),
      h('p', { class: 'hint' }, L(tx(`You can still come and work today, until ${hh(m.hours[1])}.`, `עדיין אפשר להגיע ולעבוד היום, עד ${ltr(hh(m.hours[1]))}.`))));
  } else {
    card.append(h('p', {}, L(tx(`Hi ${name}, thank you for applying to be a ${job.name.en}. This time we chose another candidate (your score: ${m.score}%).`, `היי ${name}, תודה שהגשת מועמדות לתפקיד ${job.name.he}. הפעם בחרנו במועמד/ת אחר/ת (הציון שלך: ${m.score}%).`))),
      h('p', { class: 'hint' }, L(tx('Tip: think like a great team member — polite, on time and careful. You can apply again tomorrow!', 'טיפ: לחשוב כמו עובד/ת מצוין/ת – אדיב/ה, בזמן וזהיר/ה. אפשר להגיש שוב מחר!'))));
  }
  void ctx;
  return card;
}
function accept(m) {
  const s = jobsState(), job = JOBS[m.job], place = placeById[m.place], prev = s.jobs.current;
  if (prev && prev !== m.job) { toast(L(tx('You already have a job — resign first, then accept', 'יש לך כבר עבודה – קודם מתפטרים ואז מקבלים את ההצעה')), 'bad'); m.status = 'open'; return; }
  m.status = 'accepted';
  s.jobs.current = m.job; s.jobs.schedule[m.job] = { days: m.days, hours: m.hours, start: m.start, from: s.time.minutes }; delete s.jobs.late; delete s.jobs.reminded;
  const a = s.jobs.applied[m.job]; if (a) a.status = 'hired';
  if (m.bonus) earn(m.bonus, 'bonus');
  addXP(20); markDirty();
  toast(prev && prev !== m.job ? t('job_changed', { j: L(job.name) }) : t('hired', { j: L(job.name) }), 'good');
  addNews({ key: 'hire' + m.job + m.day, icon: '💼', title: { en: `${s.profile.charName} joined the team at ${place.name.en}`, he: `${s.profile.charName} הצטרף/ה לצוות ב${place.name.he}` } });
  bus.emit('hired', { job: m.job });
}
// can a shift be worked now? (scheduled days + hours); old saves without a schedule keep the job's open hours
export function shiftWindow(jobId, c = clock()) {
  const s = jobsState(), job = JOBS[jobId], sc = s.jobs.schedule[jobId];
  if (!sc) return { ok: c.hour >= job.hours[0] && c.hour < job.hours[1], text: t('job_hours', { a: job.hours[0], b: job.hours[1] % 24 }) };
  const dayOk = sc.days.includes(c.weekday) && c.day >= (sc.start || 0), hourOk = c.hour >= sc.hours[0] && c.hour < sc.hours[1];
  if (dayOk && offDay(jobId, c.day)) return { ok: false, text: L(tx('You cancelled today\'s shift. See you next time!', 'ביטלת את המשמרת של היום. נתראה בפעם הבאה!')) };
  const text = L(tx(`Your shifts: ${sc.days.map(wdName).join(', ')} · ${hh(sc.hours[0])}–${hh(sc.hours[1])}`, `המשמרות שלך: ${sc.days.map(wdName).join(', ')} · ${ltr(`${hh(sc.hours[0])}–${hh(sc.hours[1])}`)}`));
  return { ok: dayOk && hourOk, text, notStarted: c.day < (sc.start || 0) };
}
// ---------- calling off one shift: the next shifts are listed and one of them can be cancelled, before it starts, without a fine.
// Only one shift can be off at a time; it can be taken back until it begins.
export const offDay = (id, day) => st().jobs.off?.[id] === day;
export function nextShifts(id, n = 3, c = clock()) {
  const s = jobsState(), sc = s.jobs.schedule[id], out = []; if (!sc) return out;
  for (let d = c.day; out.length < n && d < c.day + 22; d++) if (sc.days.includes((c.weekday + d - c.day) % 7) && d >= (sc.start || 0) && !(d === c.day && c.hour >= sc.hours[0])) out.push({ day: d, wd: (c.weekday + d - c.day) % 7, off: offDay(id, d) });
  return out;
}
export function cancelShift(id, day) {
  const s = jobsState(), c = clock(), place = placeById[JOBS[id].place], x = nextShifts(id, 8, c).find((q) => q.day === day); if (!x) { toast(L(tx('This shift has already started', 'המשמרת הזאת כבר התחילה')), 'bad'); return false; }
  s.jobs.off = s.jobs.off || {}; if (s.jobs.off[id] === day) { delete s.jobs.off[id]; markDirty(); toast(L(tx('The shift is back on', 'המשמרת חזרה ללוח')), 'good'); return true; }
  if (s.jobs.off[id] >= c.day) { toast(L(tx('One shift is already cancelled. Bring it back first', 'כבר יש משמרת אחת מבוטלת. קודם מחזירים אותה')), 'bad'); return false; }
  s.jobs.off[id] = day; s.inbox.unshift({ id: 'm' + Date.now().toString(36), day: c.day, time: c.hour, read: false, from: place.name, place: place.id, kind: 'class', title: tx('Your shift is cancelled', 'המשמרת בוטלה'), text: tx(`No problem! Your shift on ${wdName(x.wd)} (day ${day}) is off, just this once. There is no fine, and your job is waiting for you.`, `אין בעיה! המשמרת ביום ${wdName(x.wd).replace(/^יום /, '')} (יום ${day}) בוטלה, באופן חד־פעמי. אין קנס, והעבודה שלך מחכה לך.`) });
  markDirty(); bus.emit('inbox'); toast(L(tx('The shift is cancelled, just this once. No fine', 'המשמרת בוטלה באופן חד־פעמי, בלי קנס')), 'good', 5000); return true;
}
export function shiftPlan(id) {
  const box = h('div', { class: 'sh-plan' }), draw = () => { const l = nextShifts(id), sc = jobsState().jobs.schedule[id]; box.replaceChildren(...(l.length ? [h('b', {}, L(tx('My next shifts', 'המשמרות הבאות שלי'))), ...l.map((x) => { let armed = false; const b = h('button', { class: 'btn small ghost', 'data-off': x.day, onclick: () => { if (!x.off && !armed) { armed = true; b.classList.add('armed'); b.textContent = L(tx('Tap again to cancel', 'לחצו שוב לביטול')); return; } cancelShift(id, x.day); draw(); } }, L(x.off ? tx('Bring back', 'להחזיר') : tx('Cancel this shift', 'לבטל משמרת זו')));
    return h('div', { class: `sh-row ${x.off ? 'off' : ''}` }, h('span', {}, `${wdName(x.wd)} · ${t('day')} ${x.day}`), h('small', {}, x.off ? L(tx('Cancelled', 'בוטלה')) : ltr(`${hh(sc.hours[0])}–${hh(sc.hours[1])}`)), b); })] : [])); };
  draw(); return box;
}
// ---------- being on time: a reminder an hour before the shift; 15 minutes after it began without you, the workplace
// writes to you and LATE_FINE comes off the next salary (at most once per work day, and only one open fine at a time)
export const LATE_FINE = 10, LATE_GRACE = 15;
export function punctuality(c = clock()) {
  const s = jobsState(), id = s.jobs.current, sc = id && s.jobs.schedule[id]; if (!sc) return;
  if (!sc.days.includes(c.weekday) || c.day < (sc.start || 0) || s.jobs.lastShiftDay?.[id] === c.day || offDay(id, c.day)) return;
  const begin = (c.day - 1) * 1440 + sc.hours[0] * 60, now = c.total, job = JOBS[id], place = placeById[job.place];
  if (begin < (sc.from || 0)) return;      // hired after today's shift had already begun
  if (now >= begin - 60 && now < begin && s.jobs.reminded !== c.day) {
    s.jobs.reminded = c.day; markDirty();
    toast(L(tx(`⏰ Your shift at ${place.name.en} starts at ${hh(sc.hours[0])}`, `⏰ המשמרת שלך ב${place.name.he} מתחילה ב־${ltr(hh(sc.hours[0]))}`)), 'info', 6000);
  }
  if (now < begin + LATE_GRACE || s.jobs.lateDay === c.day) return;
  s.jobs.lateDay = c.day; s.jobs.late = { job: id, day: c.day, fine: LATE_FINE };
  s.inbox.unshift({ id: 'm' + Date.now().toString(36), day: c.day, time: c.hour, read: false, from: place.name, job: id, place: place.id, kind: 'late', hours: sc.hours, fine: LATE_FINE });
  markDirty(); bus.emit('inbox');
}
// called when a shift starts / when its salary is paid
export function clockIn(jobId) { punctuality(); const s = jobsState(); s.jobs.lastShiftDay = s.jobs.lastShiftDay || {}; s.jobs.lastShiftDay[jobId] = clock().day; markDirty(); }
export function takeLateFine(jobId, salary) {
  const s = jobsState(), l = s.jobs.late; if (!l || l.job !== jobId || salary <= 0) return 0;
  delete s.jobs.late; markDirty(); return Math.min(l.fine, salary);
}
export const kindIcon = (m) => (m.kind === 'offer' ? 'briefcase' : m.kind === 'late' ? 'clock' : m.kind === 'class' ? 'palette' : m.kind === 'invite' ? 'star' : 'mail');
export const kindTitle = (m) => (m.title ? m.title : m.kind === 'offer' ? tx('Job offer', 'הצעת עבודה') : m.kind === 'late' ? tx('You are late for your shift', 'איחרת למשמרת') : tx('About your application', 'בנוגע למועמדות שלך'));
export function inboxView(ctx, open) {
  const s = jobsState();
  if (!s.inbox.length) return h('p', { class: 'hint' }, L(tx('No messages yet. Apply for a job at a café, restaurant, shop, hospital or hotel!', 'אין עדיין הודעות. הגישו מועמדות לעבודה בבית קפה, מסעדה, חנות, בית חולים או מלון!')));
  return h('div', { class: 'ml-list' }, s.inbox.map((m) => h('button', { class: `ml-item ${m.read ? '' : 'unread'}`, onclick: () => open(m) },
    h('span', { class: `ml-dot ${m.kind}` }, icon(kindIcon(m))),
    h('span', { class: 'ml-txt' }, h('b', {}, L(m.from)), h('small', {}, L(m.kind === 'offer' ? tx(`Job offer · ${JOBS[m.job].name.en}`, `הצעת עבודה · ${JOBS[m.job].name.he}`) : kindTitle(m)))),
    h('small', { class: 'ml-day' }, `${t('day')} ${m.day}`))));
}
