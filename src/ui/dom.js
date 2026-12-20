// Small DOM helpers: element builder, toasts, modal panels.
import { t } from '../core/i18n.js';
import { input } from '../game/player.js';

// Native append() turns null into the text "null"; UI code uses `cond ? el : null`, so skip empty children.
const nativeAppend = Element.prototype.append;
Element.prototype.append = function (...nodes) { nativeAppend.apply(this, nodes.flat().filter((n) => n != null && n !== false)); };

export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k.startsWith('on')) el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'html') el.innerHTML = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat(Infinity)) if (c != null && c !== false) el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  return el;
}
export const ui = () => document.getElementById('ui');

let toastBox;
export function toast(text, kind = 'info', ms = 2800) {
  if (!toastBox) { toastBox = h('div', { class: 'toasts' }); ui().append(toastBox); }
  const el = h('div', { class: `toast ${kind}` }, text);
  toastBox.append(el);
  setTimeout(() => el.classList.add('out'), ms);
  setTimeout(() => el.remove(), ms + 400);
}

// Modal panel stack. Only one open at a time; while open, movement keys are paused.
let current = null;
export function openPanel({ title, icon = '', body, wide = false, onClose, cls = '' }) {
  closePanel();
  const close = () => closePanel();
  const panel = h('div', { class: `panel ${wide ? 'wide' : ''} ${cls}` },
    h('div', { class: 'panel-head' }, h('div', { class: 'panel-title' }, icon ? h('span', { class: 'pi' }, icon) : null, title),
      h('button', { class: 'x', onclick: close, 'aria-label': t('close') }, '✕')),
    h('div', { class: 'panel-body' }, body));
  const back = h('div', { class: 'backdrop', onclick: (e) => { if (e.target === back) close(); } }, panel);
  ui().append(back);
  input.enabled = false; input.keys.clear();
  current = { back, onClose, panel };
  return panel;
}
export function closePanel() {
  if (!current) return;
  const c = current; current = null;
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
export function swatch(color, on, onclick) {
  return h('button', { class: `sw ${on ? 'on' : ''}`, style: { background: '#' + color.toString(16).padStart(6, '0') }, onclick });
}
