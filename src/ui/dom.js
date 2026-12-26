// Small DOM helpers: element builder (emojis -> vector icons), toasts, modal panels.
import { t } from '../core/i18n.js';
import { input } from '../game/player.js';
import { getShop, setShop } from '../core/state.js';
import { EMOJI_RE, iconFor, svgIcon, icon } from './icons.js';

// Native append() turns null into the text "null"; UI code uses `cond ? el : null`, so skip empty children.
const nativeAppend = Element.prototype.append;
Element.prototype.append = function (...nodes) { nativeAppend.apply(this, nodes.flat().filter((n) => n != null && n !== false)); };

// Turns a string into text + SVG icon nodes. Emojis never reach the screen.
export function richText(str, item = false) {
  str = String(str);
  EMOJI_RE.lastIndex = 0;
  if (!EMOJI_RE.test(str)) return [document.createTextNode(str)];
  EMOJI_RE.lastIndex = 0;
  const out = []; let last = 0;
  for (const m of str.matchAll(EMOJI_RE)) {
    if (m.index > last) out.push(document.createTextNode(str.slice(last, m.index)));
    const name = iconFor(m[0], item);
    if (name) out.push(svgIcon(name, item ? 'item' : ''));
    last = m.index + m[0].length;
  }
  if (last < str.length) out.push(document.createTextNode(str.slice(last).replace(/^\s+(?=\s)/, '')));
  return out;
}
export const stripEmoji = (s) => String(s).replace(EMOJI_RE, '').replace(/\s{2,}/g, ' ').trim();

export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  const item = !!(attrs && attrs.class && /item-icon|item\b|mg-item|bubble|scene|pet-icon|ci\b/.test(attrs.class));
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'style' && typeof v === 'object') { for (const [sk, sv] of Object.entries(v)) { if (sk.startsWith('--')) el.style.setProperty(sk, sv); else el.style[sk] = sv; } }
    else if (k.startsWith('on')) el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'html') el.innerHTML = v;
    else if (k === 'title' || k === 'placeholder' || k === 'aria-label') el.setAttribute(k, stripEmoji(v));
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat(Infinity)) {
    if (c == null || c === false) continue;
    if (c instanceof Node) el.append(c); else el.append(...richText(c, item));
  }
  return el;
}
// sets an element's text, converting emojis
export function setText(el, str) { el.textContent = ''; el.append(...richText(str)); }
export { icon };
export const ui = () => document.getElementById('ui');

let toastBox;
export function toast(text, kind = 'info', ms = 2800) {
  if (!toastBox) { toastBox = h('div', { class: 'toasts' }); ui().append(toastBox); }
  const el = h('div', { class: `toast ${kind}` }, text);
  toastBox.append(el);
  while (toastBox.children.length > 4) toastBox.firstChild.remove();
  setTimeout(() => el.classList.add('out'), ms);
  setTimeout(() => el.remove(), ms + 400);
}

// Modal panel stack. Only one open at a time; while open, movement keys are paused.
let current = null;
export function openPanel({ title, icon: ic = '', body, wide = false, onClose, cls = '' }) {
  const shop = getShop(); closePanel(); setShop(shop);   // moving between pages of the same shop
  const close = () => closePanel();
  const panel = h('div', { class: `panel ${wide ? 'wide' : ''} ${cls}` },
    h('div', { class: 'panel-head' }, h('div', { class: 'panel-title' }, ic ? h('span', { class: 'pi' }, typeof ic === 'string' ? icon(ic) : ic) : null, h('span', {}, title)),
      h('button', { class: 'x', onclick: close, 'aria-label': t('close') }, icon('close'))),
    h('div', { class: 'panel-body' }, body));
  const back = h('div', { class: 'backdrop', onclick: (e) => { if (e.target === back) close(); } }, panel);
  ui().append(back);
  input.enabled = false; input.keys.clear();
  current = { back, onClose, panel };
  return panel;
}
export function closePanel() {
  if (!current) return;
  const c = current; current = null; setShop(null);
  c.back.remove();
  input.enabled = true;
  c.onClose?.();
}
export const panelOpen = () => !!current;
export function setPanelBody(body) { if (!current) return; const b = current.panel.querySelector('.panel-body'); b.innerHTML = ''; b.append(body); }

export function tabs(list, active, onPick) {
  return h('div', { class: 'tabs' }, list.map(([id, label]) => h('button', { class: `tab ${id === active ? 'on' : ''}`, onclick: () => onPick(id) }, label)));
}
export const money = (n) => `💰 ${Math.round(n).toLocaleString()}`;
export const hex = (c) => '#' + (c >>> 0).toString(16).padStart(6, '0');
export function swatch(color, on, onclick) {
  return h('button', { class: `sw ${on ? 'on' : ''}`, style: { background: hex(color) }, onclick });
}
