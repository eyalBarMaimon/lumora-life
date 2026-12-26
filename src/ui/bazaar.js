// A stall in a market abroad: the goods, and bargaining over the price with the seller.
import { h, icon, toast, openPanel, closePanel } from './dom.js';
import { pay, addItem, addXP, markDirty, st, changeNeeds } from '../core/state.js';
import { L } from '../core/i18n.js';
import { svgIcon, iconFor } from './icons.js';

const T = (en, he) => L({ en, he }), hex = (c) => '#' + c.toString(16).padStart(6, '0');
// the seller asks for more than the thing is worth; whoever bargains well pays less
export const askOf = (it) => Math.round(it.price * 1.6 * 1.25);
const LINES = {
  hello: [['Fresh from this morning! Take a look.', 'הכול טרי מהבוקר! בואו לראות.'], ['For you, a special price.', 'בשבילך, מחיר מיוחד.'], ['Nobody in the whole market has this!', 'אין כזה דבר בכל השוק!']],
  low: [['So little? My donkey would laugh!', 'כל כך מעט? החמור שלי צוחק!'], ['Oh, you are breaking my heart!', 'אוי, שברת לי את הלב!'], ['I paid more than that myself!', 'אני בעצמי שילמתי יותר!']],
  yes: [['Deal! You bargain like a pro.', 'עשינו עסק! יודעים כאן להתמקח.'], ['Fine, fine, take it. You have a good smile.', 'טוב טוב, קחו. יש לך חיוך יפה.']],
  last: [['That is my last price, my friend.', 'זה המחיר האחרון שלי, חבר יקר.']],
};
const say = (k) => { const [en, he] = LINES[k][Math.floor(Math.random() * LINES[k].length)]; return T(en, he); };
const good = (it) => [it.hunger && T(`Food +${it.hunger}`, `שובע +${it.hunger}`), it.energy && T(`Energy +${it.energy}`, `אנרגיה +${it.energy}`), it.fun && T(`Fun +${it.fun}`, `כיף +${it.fun}`)].filter(Boolean).join(' · ');

export function openBazaar(stall, market) {
  const deals = {};   // the price each thing came down to during this visit
  const pic = (it, big) => h('div', { class: 'bz-pic' + (big ? ' big' : ''), style: { '--c': hex(stall.c) } }, svgIcon(iconFor(it.icon, true) || 'gift'));
  const buy = (it, price) => {
    if (!pay(price, L(it.name))) { toast(T('Not enough money', 'אין מספיק כסף'), 'bad'); return false; }
    addItem(it.id); addXP(4); toast(T(`${L(it.name)} is in your bag`, `${L(it.name)} נכנס לתיק`), 'good'); return true;
  };
  const list = () => openPanel({ title: L(stall.name), icon: 'store', wide: true, cls: 'bz', body: h('div', { class: 'bz-body', style: { '--c': hex(stall.c) } },
    h('div', { class: 'bz-head' }, h('b', {}, L(market.name)), h('p', {}, `${L(stall.who)}: "${say('hello')}"`)),
    h('div', { class: 'bz-grid' }, stall.items.map((it) => { const p = deals[it.id] || askOf(it); return h('div', { class: 'bz-card', 'data-item': it.id }, pic(it), h('b', {}, L(it.name)), h('small', {}, good(it)), h('div', { class: 'bz-price' }, deals[it.id] ? h('s', {}, `${askOf(it)}`) : null, h('span', {}, `${p} ₪`)),
      h('div', { class: 'bz-acts' }, h('button', { class: 'btn small primary', 'data-buy': it.id, onclick: () => buy(it, deals[it.id] || askOf(it)) && list() }, T('Buy', 'לקנות')), deals[it.id] ? null : h('button', { class: 'btn small', 'data-haggle': it.id, onclick: () => haggle(it) }, T('Bargain', 'להתמקח')))); }))) });
  function haggle(it) {
    const ask0 = askOf(it), floor = ask0 * (0.58 + Math.random() * 0.24); let ask = ask0, left = 3, line = say('hello'), over = false;
    const mood = () => (left >= 3 ? 'smile' : left === 2 ? 'meh' : 'clock');
    const draw = () => {
      const offers = [0.55, 0.7, 0.85].map((k) => Math.round(ask0 * k)).filter((o) => o < ask);
      const offer = (o) => {
        if (o >= floor) { deals[it.id] = o; line = say('yes'); over = true; ask = o; addXP(6); changeNeeds({ fun: 5 }); return draw(); }
        left--; ask = Math.max(Math.ceil(floor), Math.round(ask - (ask - floor) * 0.45)); line = say(left > 0 ? 'low' : 'last'); if (left <= 0) { over = true; deals[it.id] = ask; } draw();
      };
      openPanel({ title: T('Bargaining', 'מתמקחים'), icon: 'chat', cls: 'bz', body: h('div', { class: 'bz-body', style: { '--c': hex(stall.c) } },
        h('div', { class: 'bz-deal' }, pic(it, true), h('div', {}, h('b', {}, L(it.name)), h('small', {}, good(it)), h('div', { class: 'bz-price' }, ask < ask0 ? h('s', {}, `${ask0}`) : null, h('span', { 'data-ask': ask }, `${ask} ₪`)))),
        h('div', { class: 'bz-line' }, h('i', {}, icon(mood())), h('p', {}, `${L(stall.who)}: "${line}"`)),
        over ? null : h('div', { class: 'bz-pat' }, T('Patience', 'סבלנות'), ...[0, 1, 2].map((i) => h('i', { class: i < left ? 'on' : '' }))),
        h('div', { class: 'bz-offers' }, over ? null : offers.map((o) => h('button', { class: 'btn', 'data-offer': o, onclick: () => offer(o) }, T(`Offer ${o} ₪`, `להציע ${o} ₪`))),
          h('button', { class: 'btn primary', 'data-take': 1, onclick: () => { if (buy(it, ask)) list(); } }, T(`Take it for ${ask} ₪`, `לקחת ב־${ask} ₪`)), h('button', { class: 'btn ghost', onclick: () => { markDirty(); list(); } }, T('Back to the stall', 'חזרה לדוכן')))) });
    };
    draw();
  }
  void closePanel; void st; list();
}
