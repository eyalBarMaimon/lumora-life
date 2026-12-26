// The housing board: every home of the seven neighborhoods, who lives there, and a way to go and see it.
import { h, openPanel, closePanel, icon } from './dom.js';
import { L } from '../core/i18n.js';
import { HOODS, homesIn, placeById } from '../world/data.js';
import { ownerOf, isMine, isFree } from '../game/homes.js';

export function openHomeBoard(show, first = 0) {
  let k = first;
  const body = h('div', { class: 'hb' });
  const draw = () => {
    const hd = HOODS[k]; body.innerHTML = '';
    body.append(
      h('div', { class: 'hb-tabs' }, HOODS.map((q, i) => { const n = homesIn(q.id).filter(isFree).length; return h('button', { class: `hb-tab ${i === k ? 'on' : ''}`, style: { '--c': q.color }, onclick: () => { k = i; draw(); } }, icon(q.ic), h('b', {}, L(q.name)), h('small', {}, n ? L({ en: `${n} free`, he: `${n} פנויים` }) : L({ en: 'full', he: 'מלא' }))); })),
      h('p', { class: 'hb-about' }, L(hd.desc)),
      h('div', { class: 'hb-list' }, homesIn(hd.id).map((id) => { const p = placeById[id], mine = isMine(id), free = isFree(id);
        return h('div', { class: `hb-home ${mine ? 'mine' : free ? 'free' : ''}`, style: { '--c': '#' + p.color.toString(16).padStart(6, '0') } }, h('i', {}, icon('home')), h('b', {}, L(p.name)),
          h('span', {}, mine ? L({ en: 'Your home', he: 'הבית שלך' }) : free ? L({ en: 'Free to move in', he: 'פנוי למגורים' }) : L({ en: `${ownerOf(id)} lives here`, he: `כאן גר/ה ${ownerOf(id)}` })),
          h('button', { class: 'btn small', onclick: () => { closePanel(); show(p); } }, L({ en: 'Show me', he: 'קחו אותי לשם' }))); })));
  };
  draw();
  openPanel({ title: L({ en: 'Homes in the neighborhoods', he: 'הבתים בשכונות' }), icon: 'home', wide: true, body });
}
