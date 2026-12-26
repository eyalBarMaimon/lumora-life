// The mayor's understanding of what residents write, without a browser
import { createTalk, findWish, findSpot } from '../src/game/mayortalk.js';
let f = 0; const ok = (c, t) => { console.log(c ? 'ok  ' : 'FAIL', t); if (!c) f++; };
const on = new Set(), env = (free = true) => ({ now: () => ({ name: 'דנה', temp: 24, stats: { built: 1, names: [{ en: 'The Duck Pond', he: 'בריכת הברווזים' }], room: 9 }, today: { en: 'none', he: 'אין היום טקס' } }), check: () => (free ? { ok: true } : { ok: false, why: { en: 'full', he: 'מלא' } }), active: (id) => on.has(id) });
const W = [['אני רוצה עוד עצים בעיר', 'trees'], ['חסר פה צל', 'trees'], ['אפשר לשתול פרחים?', 'flowers'], ['צריך עוד ספסלים לשבת', 'benches'], ['חשוך מדי בלילה', 'lamps'], ['תבנה מגלשה לילדים', 'play'], ['מזרקה גדולה', 'fountain'], ['מתקני כושר בחוץ', 'gym'], ['סקייטפארק!!', 'skate'], ['מקום לכלבים', 'dogs'], ['אגם עם ברווזים', 'pond'], ['העיר מלוכלכת', 'recycle'], ['גלידה חינם', 'icecream'], ['פסל שלי', 'statue'], ['שער בצבעי הקשת', 'rainbow'], ['גינת ירק קהילתית', 'veg'], ['שהאוטובוסים יהיו בחינם', 'bus'], ['הכול יקר מדי', 'sale'], ['להעלות את השכר', 'pay'], ['מופע זיקוקים', 'fire'], ['a place for dogs', 'dogs'], ['Can we have a fountain?', 'fountain'], ['cheaper shops, lower prices', 'sale'], ['free bus rides', 'bus'], ['a pond with ducks', 'pond'], ['תוריד מחירים בחנויות', 'sale']];
for (const [t, id] of W) { const w = findWish(t); ok(w?.id === id, `${t} -> ${w?.id}`); }
ok(!findWish('מטוס לירח'), 'a rocket is not an idea the city knows');
for (const [t, w, id] of [['מזרקה בפארק', 'מזרקה', 'park'], ['עצים ליד הבית שלי', 'עצים', 'home'], ['ספסלים בחוף הים', 'ספסלים', 'beach'], ['a statue in the forest', 'statue', 'forest'], ['סקייטפארק', 'סקייטפארק', undefined], ['גינת כלבים בשכונות', 'כלבים', 'hoods']]) ok(findSpot(t, findWish(w))?.id === id, `${t} -> ${findSpot(t, findWish(w))?.id}`);
const run = (lines, e = env()) => { const T = createTalk(e); T.hello(); let r; for (const l of lines) r = T.say(l); return { r, T }; };
let q = run(['שלום', 'אני רוצה מזרקה', 'בפארק', 'כי חם מאוד בקיץ', 'סגור!']); ok(q.r.deal?.wish.id === 'fountain' && q.r.deal.spot.id === 'park', 'fountain, park, why, deal');
q = run(['מזרקה בחוף הים בבקשה', 'זה יהיה יפה', 'כן']); ok(q.r.deal?.spot.id === 'beach', 'thing and place in one sentence');
q = run(['שיהיו אוטובוסים חינם', 'אנשים מאחרים לעבודה', 'yes']); ok(q.r.deal?.wish.id === 'bus' && !q.r.deal.spot, 'a decision needs no place');
q = run(['מזרקה', 'בפארק', 'סתם', 'לא']); ok(!q.r.deal && q.T.stage === 'open', 'no means no');
q = run(['מזרקה', 'בפארק', 'סתם', 'אולי ביער']); ok(q.r.stage === 'why' && q.r.spot.id === 'forest', 'changing the place at the last moment');
q = run(['מזרקה', 'בפארק'], env(false)); ok(q.r.stage === 'where' && /מלא/.test(q.r.text.he), 'a full place is refused with the reason');
q = run(['תבנה לי מטוס לירח']); ok(q.r.note && !q.r.deal, 'an impossible idea goes in the notebook'); q = run(['תן לי מיליון שקל']); ok(q.r.offer === 'pay' && !q.r.deal, 'no free money, but better pay'); q = run(['להרוס את הבנק']); ok(!q.r.deal && /בונה/.test(q.r.text.he), 'nothing is torn down');
for (const [t, re] of [['מה שלומך?', /עסוק/], ['כמה מעלות בחוץ?', /24°C/], ['ספר לי בדיחה', /./], ['מה חדש בעיר?', /ברווזים/], ['מה אפשר להציע?', /לבנות/], ['תודה רבה', /תודה|שמחה/], ['איך קוראים לך', /ראש העיר/], ['how are you?', /עסוק/]]) { const a = run([t]).r; ok(re.test(a.text.he) && !a.deal && a.stage === 'open', `${t} -> ${a.text.he.slice(0, 50)}`); }
ok(run(['ביי']).r.end, 'goodbye ends the meeting'); on.add('bus'); ok(/כבר/.test(run(['אוטובוסים חינם']).r.text.he), 'a decision in force is not taken twice');
console.log(f ? `${f} FAILED` : 'ALL PASS'); process.exit(f ? 1 : 0);
