// The conversation with the mayor: understands what a resident writes (Hebrew or English), answers questions about the city, and leads an
// idea from "what" through "where" and "why" to a decision. Knows nothing about the screen: talk(env).say(text) returns what happens next.
import { IDEAS, POLICIES, SPOTS, wishById, spotById } from './mayordata.js';
const tx = (en, he) => ({ en, he }), pick = (l, n) => l[Math.abs(n) % l.length];
export const clean = (s) => ` ${String(s).toLowerCase().replace(/[\u0591-\u05C7]/g, '').replace(/[.,!?;:"״׳'()\-–—/\\]+/g, ' ').replace(/\s+/g, ' ').trim()} `;

const YES = /^ (כן|בטח|בוודאי|ברור|סגור|מעולה|אוקיי|אוקי|יאללה|מסכים|מסכימה|מאשר|מאשרת|קדימה|בהחלט|נשמע טוב|מצוין|yes|yeah|yep|sure|ok|okay|great|deal|agreed|perfect|go ahead)( |$)/;
const NO = /^ (לא|ממש לא|עזוב|עזבי|עזבו|אולי לא|no|nope|not really|never mind|nah)( |$)/;
const BYE = / (ביי|להתראות|שלום ותודה|סיימתי|זהו|לילה טוב|bye|goodbye|see you|that is all|thats all) /;
// the first words that fit win. Every answer is [en, he] or a function of env
const CHAT = [
  [/ (תודה|thanks|thank you|תודה רבה) /, (e) => pick([tx('Thank you! Residents who care are what this city is made of.', 'תודה לך! תושבים שאכפת להם הם מה שבונה את העיר.'), tx('With pleasure. My door is open.', 'בשמחה. הדלת שלי פתוחה.')], e.n)],
  [/ (מה שלומך|מה נשמע|מה קורה|איך אתה|מה המצב|how are you|how is it going|whats up) /, (e) => tx(`Busy, but happy! ${e.stats.built ? `We have already built ${e.stats.built === 1 ? 'one thing' : `${e.stats.built} things`} residents asked for.` : 'I am waiting for the first idea of the day.'} And how do you like it here?`, `עסוק אבל שמח! ${e.stats.built ? `כבר בנינו ${e.stats.built === 1 ? 'דבר אחד שתושבים ביקשו' : `${e.stats.built} דברים שתושבים ביקשו`}.` : 'אני מחכה לרעיון הראשון של היום.'} ואיך לך כאן בעיר?`)],
  [/ (איך קוראים לך|מי אתה|השם שלך|who are you|your name) /, () => tx('I am the Mayor of Lumora. Eleven years in this chair, and the coffee is still cold.', 'אני ראש העיר של לומורה. אחת־עשרה שנים בכיסא הזה, והקפה עדיין מגיע קר.')],
  [/ (בדיחה|תצחיק|joke|funny) /, (e) => pick([tx('Why did the traffic light turn red? You would too if you had to change in the middle of the street.', 'למה הרמזור נהיה אדום? גם לך זה היה קורה אם היית צריך להתחלף באמצע הרחוב.'), tx('I asked for a report about ducks. They sent me a bill.', 'ביקשתי דוח על הברווזים. קיבלתי מכתב מלא בגע־געועים.')], e.n)],
  [/ (מזג|מעלות|חם|קר|גשם|weather|temperature|hot|cold|rain) /, (e) => tx(`It is ${e.temp}°C right now. The weather is the one department that does not listen to me.`, `עכשיו ${e.temp}°C. מזג האוויר הוא המחלקה היחידה שלא מקשיבה לי.`)],
  [/ (תקציב|כסף יש|budget|afford) /, (e) => tx(`The city can still build ${e.stats.room} new corners this season. So choose well!`, `לעירייה יש תקציב לעוד ${e.stats.room} פינות חדשות. אז כדאי לבחור טוב!`)],
  [/ (מה בנ|מה חדש|מה עשית|what did you build|whats new|what is new|what have you) /, (e) => (e.stats.names.length ? tx(`From residents’ ideas: ${e.stats.names.map((q) => q.en).join(', ')}.`, `מהרעיונות של התושבים: ${e.stats.names.map((q) => q.he).join(', ')}.`) : tx('Nothing from residents yet. You can be the first!', 'עדיין שום דבר מרעיונות של תושבים. אפשר להיות הראשונים!'))],
  [/ (אירוע היום|מה יש היום|טקס|ceremony|whats on|events today) /, (e) => e.today],
  [/ (מה אפשר|מה אתה יכול|רעיונות|תן רעיון|מה להציע|what can|any ideas|suggest something) /, (e) => ({ text: tx('I can build corners in the city, and I can make decisions for a few days. For example:', 'אני יכול לבנות פינות חדשות בעיר, ולקבל החלטות לכמה ימים. למשל:'), chips: 'ideas', n: e.n })],
  [/ (משעמם|boring|bored) /, () => ({ wish: 'fire' })],
  [/ (אוהב את העיר|אוהבת את העיר|עיר יפה|כיף כאן|אחלה עיר|love this city|like it here|great city|love it here) /, () => tx('That warms my heart. What would make it even better?', 'זה מחמם לי את הלב. ומה יעשה אותה טובה עוד יותר?')],
  [/^ (שלום|היי|הי|אהלן|בוקר טוב|ערב טוב|צהריים טובים|hi|hello|hey|good morning|good evening) /, (e) => tx(`Hello ${e.name}! Sit down. What is on your mind?`, `שלום ${e.name}! בבקשה לשבת. מה על הלב?`)],
];
// requests that a mayor has to turn down, with a reason
const REFUSE = [
  [/ (תן לי כסף|תביא לי כסף|כסף חינם|מיליון|give me money|free money|million) /, tx('The money belongs to all the residents, so I cannot hand it out. I can raise the pay for every shift, if you like.', 'הכסף שייך לכל התושבים, אז אני לא יכול לחלק אותו. אבל אני יכול להעלות את השכר על כל משמרת.'), 'pay'],
  [/(לסגור|לבטל|להרוס|להוריד|לשרוף|destroy|demolish|shut down|close the|burn)/, tx('I build things here, I do not take them down. Tell me what is missing instead, and we will add it.', 'אני בונה כאן דברים, לא הורס. עדיף לספר לי מה חסר, ונוסיף את זה.')],
  [/(נשק|רובה|פצצ|weapon|\bgun|bomb)/, tx('Not in my city. Lumora is a calm place, and it will stay calm.', 'לא בעיר שלי. לומורה היא מקום רגוע, וכך היא תישאר.')],
  [/(טיפש|מטומטם|אידיוט|סתום|stupid|idiot|shut up)/, tx('I have heard worse at council meetings. Shall we get back to the city?', 'שמעתי גרוע מזה בישיבות מועצה. נחזור לדבר על העיר?')],
];

export function findWish(text) {
  const s = clean(text); let best = null;
  for (const w of [...IDEAS, ...POLICIES]) { const m = s.replace(/ (לילה טוב|מזג אוויר) /g, ' ').match(w.words); if (m) { const k = m[0].trim().length + (/ (להנחה|הנחה|גינת ירק|סקייט|זיקוק)/.test(' ' + m[0]) ? 3 : 0); if (!best || k > best.k) best = { w, k }; } }
  return best?.w || null;
}
// "a fountain in the park": the place, without the words that already named the thing
export function findSpot(text, wish) { let s = clean(text); if (wish) s = ` ${s.trim().split(' ').filter((w) => !wish.words.test(` ${w} `)).join(' ')} `; return SPOTS.find((q) => q.words.test(s)) || null; }

// env: { name, temp, stats: {built, names, room}, today, spotsFor(wishId) -> [spotId], check(wish, spot) -> {ok, why}, active(policyId) }
export function createTalk(env) {
  let stage = 'open', wish = null, spot = null, n = 0, sent = 0, done = 0; const log = [];
  const E = () => ({ ...env.now(), n });
  const answer = (text, o = {}) => ({ text, stage, wish, spot, ...o });
  const askWhere = () => { stage = 'where'; return answer(tx(`${cap(wish.name.en)}! ${wish.yes.en} Where should it stand?`, `${wish.name.he}! ${wish.yes.he} איפה לשים את זה?`), { chips: 'spots' }); };
  const askWhy = () => { stage = 'why'; return answer(tx(`${wish.build ? cap(spot.name.en) + ', good.' : wish.yes.en} The council will ask me why. What shall I tell them?`, `${wish.build ? `${spot.name.he}, טוב.` : wish.yes.he} במועצה ישאלו אותי למה. מה לומר להם?`), { chips: 'why' }); };
  function propose(w, text) {
    wish = wishById[w.id]; spot = null;
    if (!wish.build) { if (env.active(wish.id)) { const q = wish; stage = 'open'; wish = null; return answer(tx(`${cap(q.name.en)}: that is already running! Enjoy it, and bring me another idea.`, `${q.name.he}: זה כבר בתוקף! ליהנות, ולהביא לי רעיון נוסף.`), { chips: 'ideas' }); } return askWhy(); }
    const q = text && findSpot(text, wish); if (q) return place(q);
    return askWhere();
  }
  function place(q) {
    const c = env.check(wish, q); if (!c.ok) { stage = 'where'; return answer(tx(`${cap(q.name.en)}? ${c.why.en} Another place?`, `${q.name.he}? ${c.why.he} יש מקום אחר?`), { chips: 'spots' }); }
    spot = q; return askWhy();
  }
  function decide(text) {
    stage = 'confirm'; const why = String(text).trim().replace(/[.!?]+$/, '').slice(0, 70), long = clean(text).trim().split(' ').length > 2;
    const lead = long ? tx(`“${why}”. I will say it in exactly those words.`, `"${why}". אני אגיד להם בדיוק במילים האלה.`) : tx('Short and clear.', 'קצר ולעניין.');
    return answer(wish.build ? tx(`${lead.en} So: ${wish.name.en} ${spot.name.en}, with your name on the sign. The crew can start today. Do we have a deal?`, `${lead.he} אז לסיכום: ${wish.name.he} ${spot.name.he}, עם השם שלך על השלט. הצוות יכול להתחיל עוד היום. סגרנו?`)
      : tx(`${lead.en} So: ${wish.name.en}, starting now, for ${wish.days} ${wish.days === 1 ? 'day' : 'days'}. Do we have a deal?`, `${lead.he} אז לסיכום: ${wish.name.he}, החל מעכשיו, ל${wish.days === 1 ? 'יום אחד' : `־${wish.days} ימים`}. סגרנו?`), { chips: 'deal' });
  }
  const cap = (s) => s[0].toUpperCase() + s.slice(1);
  const over = () => { stage = 'end'; return answer(tx('It was good talking to you. Come again, my door is open!', 'היה טוב לדבר איתך. מוזמנים לחזור, הדלת שלי פתוחה!'), { end: true }); };
  function reply(text) {
    const s = clean(text); n++; if (!s.trim()) return answer(tx('Take your time.', 'אפשר לקחת את הזמן.'));
    if (stage === 'confirm') {
      if (YES.test(s)) { const deal = { wish, spot }; done++; stage = 'open'; wish = spot = null; return answer(deal.wish.build ? tx('Agreed! I am signing it now. In three hours you can go and see it. It is marked on your map.', 'סגור! אני חותם על זה עכשיו. בעוד שלוש שעות אפשר ללכת לראות. זה מסומן לך במפה.') : tx('Agreed! I am signing it now. It starts this minute.', 'סגור! אני חותם על זה עכשיו. זה מתחיל ברגע זה.'), { deal, chips: 'more' }); }
      if (NO.test(s)) { stage = 'open'; wish = spot = null; return answer(tx('No problem, better to think twice. What else is on your mind?', 'אין בעיה, עדיף לחשוב פעמיים. מה עוד על הלב?'), { chips: 'ideas' }); }
    }
    if (BYE.test(s) && stage !== 'why') return over();
    for (const [re, t, w] of REFUSE) if (re.test(s) && !/מחיר|price|תחבורה/.test(s)) { if (w && !env.active(w)) { wish = wishById[w]; stage = 'open'; return answer(t, { chips: 'one', offer: w }); } return answer(t, { chips: stage === 'open' ? 'ideas' : undefined }); }
    if (stage === 'where') { const q = findSpot(text, null); if (q) return place(q); const w = findWish(text); if (w && w.id !== wish.id) return propose(w, text); if (NO.test(s)) { stage = 'open'; wish = null; return answer(tx('Fine, we leave it. Something else?', 'בסדר, נעזוב את זה. משהו אחר?'), { chips: 'ideas' }); } return answer(tx('I do not know that place on my map. Choose one of these:', 'את המקום הזה אני לא מוצא במפה שלי. אפשר לבחור אחד מאלה:'), { chips: 'spots' }); }
    if (stage === 'why') return decide(text);
    if (stage === 'confirm') { const q = wish.build && findSpot(text, wish); if (q) return place(q); }
    // a question about the city first, then an idea: "is it hot today" is not a wish for a fountain
    const asks = /[?]/.test(text) || /^ (מה|איך|מתי|למה|מי|כמה|האם|what|how|when|why|who|is|are|do) /.test(s); const w = findWish(text);
    for (const [re, a] of CHAT) if (re.test(s) && (!w || asks || !/(רוצה|צריך|אפשר|להוסיף|לבנות|חסר|want|need|add|build|missing|could)/.test(s))) { const r = a(E()); if (r.wish) { if (w && w.id !== r.wish) break; return propose(wishById[r.wish]); } return r.text && r.text.he ? answer(r.text, { chips: r.chips }) : answer(r, { chips: stage === 'open' && n > 1 ? 'ideas' : undefined }); }
    if (w) return propose(w, text);
    if (YES.test(s)) return answer(tx('Good! So what shall we do for the city?', 'יופי! אז מה נעשה בשביל העיר?'), { chips: 'ideas' });
    if (NO.test(s)) return done || n > 2 ? over() : answer(tx('Then just tell me how life is here.', 'אז אפשר פשוט לספר לי איך החיים כאן.'), { chips: 'ideas' });
    sent++; return answer(sent % 2 ? tx('That one is not something the city can build yet, and I will not promise what I cannot do. I wrote it in my notebook. These I can start today:', 'את זה העירייה עוד לא יודעת לבנות, ואני לא מבטיח מה שאי אפשר לקיים. רשמתי את זה בפנקס שלי. את אלה אפשר להתחיל עוד היום:') : tx('Interesting! Help me understand: is it something to build, or something to change for a few days?', 'מעניין! רק שאבין: זה משהו לבנות, או משהו לשנות לכמה ימים?'), { chips: 'ideas', note: String(text).slice(0, 160) });
  }
  return { log, get stage() { return stage; }, hello: () => answer(tx(`${env.now().name}! Right on time. Please, sit down. So, what would you like to change in our city?`, `${env.now().name}! בדיוק בזמן. בבקשה, לשבת. אז מה תרצו לשנות בעיר שלנו?`), { chips: 'ideas' }), say(text) { const r = reply(text); log.push([text, r.text]); return r; }, choose: (id) => propose(wishById[id]), spot: (id) => (stage === 'where' ? place(spotById[id]) : null) };
}
