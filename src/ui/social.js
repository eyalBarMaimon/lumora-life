// Resident profile + chat card (talk, ask, invite, befriend). The profile states openly that the resident is an AI.
import { h, openPanel, closePanel, toast, setPanelBody, icon } from './dom.js';
import { t, L } from '../core/i18n.js';
import { st, markDirty, changeNeeds, addXP } from '../core/state.js';
import { bus } from '../core/events.js';
import { HOBBIES, PERSONAS, bioOf } from '../game/residents.js';
import { openInvite } from './hangout.js';
import { DISTRICTS } from '../world/data.js';

// avatar element from a stored value: data-URL portrait, a resident id, or an old emoji avatar
export function avatarEl(value, cls = 'pav', residents) {
  const el = h('span', { class: cls });
  if (typeof value === 'string' && value.startsWith('data:')) el.append(h('img', { src: value, alt: '' }));
  else if (residents && value && residents.byId[value]) el.append(h('img', { src: residents.portraitOf(residents.byId[value]), alt: '' }));
  else el.append(icon('user'));
  return el;
}

export function openResident(ctx, R, b, tab = 'chat') {
  const s = st();
  const rel = R.rel(b);
  const log = [];
  const isFriend = () => s.friends.some((f) => f.bot === b.id);
  const hoodName = () => (DISTRICTS[b.home] ? L(DISTRICTS[b.home].name) : b.home);
  const add = (who, text) => { log.push({ who, text }); };
  add('bot', L({ en: `Hi! I'm ${b.name.en}.`, he: `היי! אני ${b.name.he}.` }));

  const render = () => {
    const head = h('div', { class: 'res-head' },
      h('img', { class: 'res-portrait', src: R.portraitOf(b), alt: '' }),
      h('div', { class: 'res-id' }, h('b', {}, b.username), h('small', {}, `${L(b.name)} · ${t('level')} ${b.lvl}`),
        h('div', { class: 'res-rel' }, icon('heart', 'ic-s'), h('div', { class: 'nbar' }, h('i', { style: { width: `${rel.rel}%` } })))),
      h('button', { class: `btn small ${isFriend() ? 'ghost' : 'primary'}`, onclick: () => toggleFriend() }, icon(isFriend() ? 'check' : 'addUser'), isFriend() ? t('friends_already') : t('add_friend')));
    const tabsEl = h('div', { class: 'seg' }, [['chat', 'chat', t('chat')], ['invite', 'send', t('invite')], ['profile', 'user', t('profile')]].map(([id, ic, lab]) => h('button', { class: tab === id ? 'on' : '', onclick: () => { tab = id; setPanelBody(render()); } }, icon(ic), lab)));
    let body;
    if (tab === 'chat') {
      const msgs = h('div', { class: 'chat-log' }, log.map((m) => h('div', { class: `msg ${m.who}` }, m.text)));
      const topics = h('div', { class: 'chat-topics' }, ['how', 'doing', 'hobby', 'tip'].map((k) => h('button', { class: 'pill', onclick: () => { add('me', L(R.CHAT[k].q)); add('bot', L(R.answer(b, k))); R.say(b, R.answer(b, k), 5); rel.rel = Math.min(100, rel.rel + 1); markDirty(); changeNeeds({ fun: 2 }); setPanelBody(render()); requestAnimationFrame(() => { const l = document.querySelector('.chat-log'); if (l) l.scrollTop = l.scrollHeight; }); } }, L(R.CHAT[k].q))),
        h('button', { class: 'pill', onclick: () => { ctx.wave(); b.c.wave = 1.2; add('me', '👋'); add('bot', '👋'); setPanelBody(render()); } }, icon('hand'), t('wave')),
        h('button', { class: 'pill', onclick: () => { closePanel(); ctx.dance(); b.danceT = 8; R.say(b, { en: 'Let\'s dance!', he: 'בוא/י נרקוד!' }); changeNeeds({ fun: 6 }); bus.emit('danced'); } }, icon('dance'), t('dance_together')));
      body = h('div', {}, msgs, topics);
    } else if (tab === 'invite') {
      body = h('div', { class: 'res-invite' }, h('p', { class: 'hint' }, t('invite_hint', { n: b.username })),
        h('button', { class: 'btn primary', onclick: () => openInvite(ctx, [b.id]) }, icon('send'), L({ en: 'Choose a place and invite', he: 'לבחור מקום ולהזמין' })));
    } else {
      body = h('div', { class: 'res-profile' },
        h('p', {}, L(bioOf(b))),
        h('div', { class: 'kv' }, h('span', {}, t('personality')), h('b', {}, L(PERSONAS[b.persona]))),
        h('div', { class: 'kv' }, h('span', {}, t('lives_in')), h('b', {}, hoodName())),
        h('div', { class: 'kv' }, h('span', {}, t('right_now')), h('b', {}, L(R.locationOf(b)))),
        h('div', { class: 'chips' }, b.hobbies.map((x) => h('span', { class: 'chip on' }, L(HOBBIES[x])))),
        h('div', { class: 'ai-note' }, icon('info'), h('span', {}, t('ai_disclosure'))));
    }
    return h('div', { class: 'resident' }, head, tabsEl, body);
  };
  function toggleFriend() {
    if (isFriend()) s.friends = s.friends.filter((f) => f.bot !== b.id);
    else { s.friends.push({ username: b.username, bot: b.id, level: b.lvl }); rel.friend = true; addXP(5); toast(t('friend_added'), 'good'); bus.emit('friendAdded'); }
    markDirty(); setPanelBody(render());
  }
  openPanel({ title: b.username, icon: 'user', body: render(), cls: 'resident-panel' });
}
