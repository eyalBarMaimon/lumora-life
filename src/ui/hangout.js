// Inviting friends: choose who, choose where, and (at home, the sea, the pool or the park) whether it is a party.
import { h, openPanel, closePanel, toast, setPanelBody, icon } from './dom.js';
import { L } from '../core/i18n.js';
import { st } from '../core/state.js';
import { homePlace, placeById } from '../world/data.js';
import { clock } from '../core/time.js';
import { SPOTS, PACKS, MAX_GUESTS, spotName } from '../game/hangout.js';

const tx = (en, he) => L({ en, he });
export function openInvite(ctx, first = []) {
  const R = ctx.residents, H = ctx.hangout, s = st(), sel = new Set(first); let where = null, pack = -1;
  const friends = R.list.filter((b) => s.friends.some((f) => f.bot === b.id)), met = R.list.filter((b) => !friends.includes(b) && (R.rel(b).met || sel.has(b.id))), others = R.list.filter((b) => !friends.includes(b) && !met.includes(b));
  const people = [...friends, ...met, ...others], people2 = s.friends.some((f) => !f.bot), here = new Set(H.guests.map((g) => g.b.id)), room = MAX_GUESTS - here.size; let all = friends.length + met.length > 3 ? false : true;
  const keep = (f) => () => { const box = document.querySelector('.inv')?.closest('.panel-body') || document.querySelector('.inv')?.parentElement, y = box?.scrollTop || 0; f(); setPanelBody(render()); if (box) box.scrollTop = y; };
  const toggle = (id) => { if (here.has(id)) return; if (sel.has(id)) sel.delete(id); else if (sel.size < room) sel.add(id); else toast(tx(`Up to ${MAX_GUESTS} friends at a time`, `אפשר עד ${MAX_GUESTS} חברים בבת אחת`)); };
  function send() {
    if (!sel.size) return toast(tx('Choose at least one friend', 'צריך לבחור לפחות חבר או חברה אחת'), 'bad'); if (!where) return toast(tx('Choose a place', 'צריך לבחור מקום'), 'bad');
    if (where === 'home' && !homePlace(s.profile.home)) return toast(tx('You need a home first. Walk up to a free house to choose one', 'קודם צריך בית. אפשר לגשת לבית פנוי ולבחור אותו'), 'bad', 5000);
    if (pack >= 0 && H.party) return toast(tx('A party is already on', 'כבר יש מסיבה עכשיו'), 'bad'); if (pack >= 0 && !H.canPay(pack)) return toast(tx('Not enough money for this party', 'אין מספיק כסף למסיבה הזאת'), 'bad');
    if (!H.invite([...sel], where, pack)) return; closePanel(); ctx.wave(); toast(sel.size > 1 ? tx('Invitations sent! They arrive in 5 seconds', 'ההזמנות נשלחו! מגיעים בעוד 5 שניות') : tx('Invitation sent! Arriving in 5 seconds', 'ההזמנה נשלחה! ההגעה בעוד 5 שניות'), 'good');
  }
  const render = () => {
    const spot = SPOTS.find((q) => q.id === where), shown = all ? people : [...friends, ...met];
    return h('div', { class: 'inv' },
      h('h4', {}, h('span', { class: 'inv-n' }, '1'), tx('Who is coming?', 'מי בא?'), sel.size ? h('small', {}, tx(`${sel.size} chosen`, `נבחרו ${sel.size}`)) : null),
      h('div', { class: 'inv-people' }, shown.map((b) => h('button', { class: `inv-p${sel.has(b.id) ? ' on' : ''}${here.has(b.id) ? ' here' : ''}`, 'data-id': b.id, onclick: keep(() => toggle(b.id)) }, h('img', { src: R.portraitOf(b), alt: '' }), h('b', {}, L(b.name)), here.has(b.id) ? h('small', {}, tx('with you', 'כבר איתך')) : friends.includes(b) ? icon('heart', 'ic-s') : null, sel.has(b.id) ? h('i', { class: 'inv-ok' }, icon('check')) : null)),
        !all && others.length ? h('button', { class: 'inv-p more', onclick: keep(() => { all = true; }) }, icon('plus'), h('b', {}, tx('More people', 'עוד אנשים'))) : null),
      people2 ? h('p', { class: 'hint' }, tx('Friends who are other players cannot be invited yet, only residents of Lumora.', 'חברים שהם שחקנים אחרים עדיין אי אפשר להזמין, רק תושבים של לומורה.')) : null,
      h('h4', {}, h('span', { class: 'inv-n' }, '2'), tx('Where to?', 'לאן?')),
      h('div', { class: 'inv-spots' }, SPOTS.filter((q) => { const n = placeById[q.id]?.season; return n == null || n === clock().season; }).map((q) => h('button', { class: `inv-s${where === q.id ? ' on' : ''}`, 'data-spot': q.id, onclick: keep(() => { where = q.id; if (!q.party) pack = -1; }) }, icon(q.icon), h('span', {}, spotName(q))))),
      spot?.party ? h('div', {}, h('h4', {}, h('span', { class: 'inv-n' }, '3'), tx('Is it a party?', 'זאת מסיבה?')), h('div', { class: 'inv-packs' }, [{ icon: 'smile', name: { en: 'Just hanging out', he: 'סתם להיות ביחד' }, text: { en: 'A relaxed visit', he: 'ביקור רגוע' }, price: 0 }, ...PACKS].map((p, i) => h('button', { class: `inv-k${pack === i - 1 ? ' on' : ''}`, 'data-pack': i - 1, onclick: keep(() => { pack = i - 1; }) }, icon(p.icon), h('div', {}, h('b', {}, L(p.name)), h('small', {}, L(p.text))), h('em', {}, p.price ? `${p.price} ₪` : tx('Free', 'חינם')))))) : null,
      h('div', { class: 'inv-send' }, h('button', { class: 'btn primary', onclick: send }, icon('send'), pack >= 0 ? tx('Send party invitations', 'לשלוח הזמנות למסיבה') : tx('Send invitation', 'לשלוח הזמנה'))));
  };
  openPanel({ title: tx('Invite friends', 'להזמין חברים'), icon: 'users', body: render(), cls: 'invite-panel' });
}
