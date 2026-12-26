// The banner at the top of the screen when a message arrives: who it is from, what it says, and a tap opens it.
import { h, icon, ui } from './dom.js';
import { L } from '../core/i18n.js';
import { st } from '../core/state.js';
import { bus } from '../core/events.js';
import { kindIcon, kindTitle } from './jobs.js';

const tx = (en, he) => ({ en, he }), queue = []; let box = null, shown = null, timer = 0, chime = null;
// {from, text, img | icon, onOpen, ms}
export function notifyMessage(n) { queue.push(n); while (queue.length > 5) queue.shift(); if (!shown) next(); }
function next() {
  const n = queue.shift(); shown = n || null; if (!n) return;
  if (!box) { box = h('div', { class: 'ntf-box', role: 'status', 'aria-live': 'polite' }); ui().append(box); }
  const el = h('button', { class: 'ntf', onclick: () => { leave(el); n.onOpen?.(); } },
    h('span', { class: 'ntf-pic' }, n.img ? h('img', { src: n.img, alt: '' }) : icon(n.icon || 'mail'), h('i', {}, icon('chat'))),
    h('span', { class: 'ntf-txt' }, h('small', {}, L(tx('New message from', 'הודעה חדשה מאת'))), h('b', {}, typeof n.from === 'string' ? n.from : L(n.from)), h('span', {}, L(n.text))),
    n.onOpen ? h('em', {}, L(tx('Open', 'פתיחה'))) : null);
  box.replaceChildren(el); chime?.(); clearTimeout(timer); timer = setTimeout(() => leave(el), n.ms || 5500);
}
function leave(el) { clearTimeout(timer); if (el.classList.contains('out')) return; el.classList.add('out'); setTimeout(() => { el.remove(); next(); }, 320); }

// every new letter in the phone's Messages app gets a banner
export function watchInbox({ open, sound }) {
  chime = sound; const known = new Set((st().inbox || []).map((m) => m.id));
  bus.on('inbox', () => { for (const m of [...(st().inbox || [])].reverse()) { if (known.has(m.id)) continue; known.add(m.id); if (!m.read) notifyMessage({ from: m.from, text: kindTitle(m), icon: kindIcon(m), onOpen: () => open(m) }); } });
}

