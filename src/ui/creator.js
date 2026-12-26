// Full character creator, used in onboarding and in-game (wardrobe / mirror).
// Body & face, dozens of hairstyles with a color wheel + highlights + ombre, makeup, freckles, face marks,
// clothing in every slot (with recoloring), ready-made sets and saved looks. Every choice is stored in the look.
import { photo } from './thumbs.js';
import { h, icon, toast, hex } from './dom.js';
import { t, L } from '../core/i18n.js';
import { st, markDirty } from '../core/state.js';
import { CLOTHES, clothById, SLOTS, OPTIONAL_SLOTS, SLOT_ICON, OUTFIT_SETS, DRESSES } from '../world/data.js';
import { SKINS, NAIL_COLORS, HAIR_COLORS, EYE_COLORS, LIP_COLORS, MAKEUP_COLORS, BLUSH_COLORS, OPTIONS, OPTION_NAMES, HAIRSTYLES, HAIR_CATS, normalizeLook, randomLook } from '../world/character.js';
import { createPreview } from './preview.js';

// ---------- color wheel (hue/saturation disc + brightness slider + swatches) ----------
export function colorWheel(value, onPick, presets = []) {
  const S = 168;
  const cv = h('canvas', { class: 'cw-disc', width: S * 2, height: S * 2 });
  const knob = h('i', { class: 'cw-knob' });
  const disc = h('div', { class: 'cw-wrap' }, cv, knob);
  const light = h('input', { type: 'range', min: 8, max: 100, class: 'cw-light' });
  const prev = h('span', { class: 'cw-prev' });
  const hexIn = h('input', { class: 'cw-hex', maxlength: 7, spellcheck: 'false' });
  let [hh, ss, vv] = rgb2hsv(value ?? 0x888888);
  const g = cv.getContext('2d');
  function drawDisc() {
    const img = g.createImageData(S * 2, S * 2);
    for (let y = 0; y < S * 2; y++) for (let x = 0; x < S * 2; x++) {
      const dx = x - S, dy = y - S, d = Math.hypot(dx, dy) / S; const i = (y * S * 2 + x) * 4;
      if (d > 1) { img.data[i + 3] = 0; continue; }
      const [r, gg, b] = hsv2rgb(((Math.atan2(dy, dx) / (Math.PI * 2)) + 1) % 1, d, vv);
      img.data[i] = r; img.data[i + 1] = gg; img.data[i + 2] = b; img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
  }
  const color = () => { const [r, gg, b] = hsv2rgb(hh, ss, vv); return (r << 16) | (gg << 8) | b; };
  function sync(emit = true) {
    const a = hh * Math.PI * 2; knob.style.left = `${50 + Math.cos(a) * ss * 50}%`; knob.style.top = `${50 + Math.sin(a) * ss * 50}%`;
    const c = color(); prev.style.background = hex(c); knob.style.background = hex(c); if (document.activeElement !== hexIn) hexIn.value = hex(c);
    light.value = Math.round(vv * 100); light.style.setProperty('--hue', `hsl(${hh * 360} ${ss * 100}% 50%)`);
    if (emit) onPick(c);
  }
  const pick = (e) => { const r = cv.getBoundingClientRect(); const dx = (e.clientX - r.left) / r.width * 2 - 1, dy = (e.clientY - r.top) / r.height * 2 - 1; hh = ((Math.atan2(dy, dx) / (Math.PI * 2)) + 1) % 1; ss = Math.min(1, Math.hypot(dx, dy)); sync(); };
  let down = false;
  disc.addEventListener('pointerdown', (e) => { down = true; disc.setPointerCapture(e.pointerId); pick(e); });
  disc.addEventListener('pointermove', (e) => down && pick(e));
  disc.addEventListener('pointerup', () => (down = false));
  disc.style.touchAction = 'none';
  light.addEventListener('input', () => { vv = light.value / 100; drawDisc(); sync(); });
  hexIn.addEventListener('change', () => { const m = /^#?([0-9a-f]{6})$/i.exec(hexIn.value.trim()); if (m) { [hh, ss, vv] = rgb2hsv(parseInt(m[1], 16)); drawDisc(); sync(); } });
  const sw = h('div', { class: 'cw-swatches' }, presets.map((c) => h('button', { class: 'sw', style: { background: hex(c) }, onclick: () => { [hh, ss, vv] = rgb2hsv(c); drawDisc(); sync(); } })));
  drawDisc(); sync(false);
  return h('div', { class: 'cw' }, h('div', { class: 'cw-top' }, disc, h('div', { class: 'cw-side' }, prev, hexIn, h('label', { class: 'cw-l' }, icon('sun', 'ic-s'), light))), sw);
}
function hsv2rgb(hh, s, v) { const i = Math.floor(hh * 6), f = hh * 6 - i, p = v * (1 - s), q = v * (1 - f * s), tt = v * (1 - (1 - f) * s); const [r, g, b] = [[v, tt, p], [q, v, p], [p, v, tt], [p, q, v], [tt, p, v], [v, p, q]][i % 6]; return [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)]; }
function rgb2hsv(c) { const r = ((c >> 16) & 255) / 255, g = ((c >> 8) & 255) / 255, b = (c & 255) / 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; let hh = 0; if (d) { if (mx === r) hh = ((g - b) / d + 6) % 6; else if (mx === g) hh = (b - r) / d + 2; else hh = (r - g) / d + 4; hh /= 6; } return [hh, mx ? d / mx : 0, mx]; }

// ---------- creator ----------
// mode 'setup': all starter clothes; mode 'game': owned clothes (wardrobe). onChange(look) after every change.
export function mountCreator(container, look, { mode = 'setup', onChange } = {}) {
  const s = st();
  let lk = normalizeLook(look);
  const view = h('div', { class: 'creator-view' });
  const side = h('div', { class: 'creator-side' });
  container.append(h('div', { class: 'creator' }, view, side));
  const prev = createPreview(view, lk, { fill: true });
  const owned = () => (mode === 'setup' ? CLOTHES.filter((c) => c.starter).map((c) => c.id) : s.wardrobe);
  let tab = 'hair', hairCat = 'all', slot = 'top', colorFor = null;
  // little photos of this very character trying each option on; they follow every change of colour, hair and clothes
  let shots = [], shotT = 0;
  const DRESS = DRESSES;
  const me = (change, frame) => {
    const make = () => {
      const c = typeof change === 'function' ? change() : change, l = { ...lk, ...c, tint: { ...lk.tint } };
      for (const k of Object.keys(c)) if (SLOTS.includes(k) && c[k] !== lk[k]) delete l.tint[k];
      if (['hair', 'face', 'eyes', 'mouth'].includes(frame)) l.hat = null; if (['eyes', 'mouth'].includes(frame)) l.glasses = null;
      if (['top', 'necklace', 'bottom'].includes(frame)) l.coat = null; if (frame === 'necklace' && l.acc && clothById[l.acc]?.style === 'scarf') l.acc = null;
      if ((frame === 'bottom' || frame === 'socks') && DRESS.includes(clothById[l.top]?.style)) l.top = 'top_tee_white';
      if (frame === 'socks' && !['skirt', 'pleated', 'mini', 'shorts', 'tutu'].includes(clothById[l.bottom]?.style)) l.bottom = 'bot_skirt_pink';   // socks are seen best under something short
      if (frame === 'body') l.coat = l.bag = null;
      const cl = clothById[c[frame]]; return photo({ kind: 'me', look: normalizeLook(l), frame: frame === 'body' ? 'full' : cl?.style === 'cape' ? 'cape' : ['backpack', 'bearpack', 'wings'].includes(cl?.style) ? 'back' : cl?.style === 'handbag' ? 'hands' : frame === 'acc' && cl?.style === 'watch' ? 'watch' : frame === 'top' && DRESS.includes(cl?.style) ? 'full' : frame }, 'me');
    };
    const box = h('span', { class: 'me-shot' }, make()); shots.push({ box, make }); return box;
  };
  const refreshShots = () => { clearTimeout(shotT); shotT = setTimeout(() => shots.forEach((q) => { if (q.box.isConnected) q.box.replaceChildren(q.make()); }), 350); };
  const commit = () => { prev.setLook(lk); onChange?.(lk); refreshShots(); };
  const set = (k, v, rerender = true) => { lk[k] = v; commit(); if (rerender) render(); };

  const TABS = [['body', 'user', t('cr_body')], ['face', 'face', t('tab_face')], ['hair', 'scissors', t('tab_hair')], ['outfit', 'shirt', t('tab_outfit')], ['sets', 'layers', t('cr_sets')]];
  const optRow = (label, ...items) => h('div', { class: 'opt-row' }, h('label', {}, label), h('div', { class: 'opt-items' }, items));
  const pills = (key, list, nameFn = (x) => L(OPTION_NAMES[x])) => list.map((x) => h('button', { class: `pill ${lk[key] === x ? 'on' : ''}`, onclick: () => set(key, x) }, nameFn(x)));
  const swatches = (key, list, extra) => [...list.map((c) => h('button', { class: `sw ${lk[key] === c ? 'on' : ''}`, style: { background: hex(c) }, onclick: () => set(key, c) })), extra || null];
  const wheelBtn = (key, presets) => h('button', { class: `sw wheel ${colorFor === key ? 'on' : ''}`, title: t('cr_custom'), onclick: () => { colorFor = colorFor === key ? null : key; render(); } }, icon('palette'));
  const wheelFor = (key, presets) => (colorFor === key ? colorWheel(lk[key] ?? presets[0], (c) => { lk[key] = c; commit(); side.querySelectorAll(`[data-k="${key}"] .sw.on`).forEach((x) => x.classList.remove('on')); }, presets) : null);
  const colorRow = (label, key, presets) => h('div', { class: 'opt-row', 'data-k': key }, h('label', {}, label), h('div', { class: 'opt-items' }, swatches(key, presets, wheelBtn(key, presets))), wheelFor(key, presets));

  // a colour that can also be off
  const offRow = (label, key, presets) => { const r = colorRow(label, key, presets); r.querySelector('.opt-items').prepend(h('button', { class: `pill ${lk[key] == null ? 'on' : ''}`, onclick: () => set(key, null) }, t('none'))); return r; };
  const picks = (key, list, frame, nameFn = (x) => L(OPTION_NAMES[x])) => h('div', { class: 'me-grid' }, list.map((x) => h('button', { class: `me-opt ${lk[key] === x ? 'on' : ''}`, 'aria-pressed': String(lk[key] === x), onclick: () => set(key, x) }, me({ [key]: x }, frame), h('small', {}, nameFn(x)))));
  const pickRow = (label, ...a) => h('div', { class: 'opt-row col' }, h('label', {}, label), picks(...a));

  function render() {
    clearTimeout(shotT); shots = []; const keepScroll = side.querySelector('.cr-body')?.scrollTop || 0, was = side.dataset.at; side.dataset.at = `${tab}|${slot}|${hairCat}`;
    side.innerHTML = '';
    side.append(h('div', { class: 'seg cr-tabs' }, TABS.map(([id, ic, lab]) => h('button', { class: tab === id ? 'on' : '', onclick: () => { tab = id; colorFor = null; prev.focusFace(id === 'face' ? 1 : id === 'hair' ? 0.7 : 0); render(); } }, icon(ic), h('span', {}, lab)))));
    const body = h('div', { class: 'cr-body' });
    side.append(body);
    if (tab === 'body') {
      body.append(colorRow(t('skin'), 'skin', SKINS));
      body.append(pickRow(t('cr_build'), 'build', OPTIONS.build, 'body'));
      body.append(pickRow(t('cr_height'), 'height', OPTIONS.height, 'body'));
      body.append(pickRow(t('cr_face_shape'), 'faceShape', OPTIONS.faceShape, 'face'));
      body.append(offRow(t('cr_nails'), 'nailColor', NAIL_COLORS));
      body.append(h('button', { class: 'btn small', onclick: () => { const keep = { top: lk.top, bottom: lk.bottom, shoes: lk.shoes, coat: lk.coat, hat: lk.hat, glasses: lk.glasses, bag: lk.bag, necklace: lk.necklace, earrings: lk.earrings, acc: lk.acc, socks: lk.socks, hands: lk.hands, build: lk.build, height: lk.height, tint: lk.tint }; lk = normalizeLook({ ...randomLook(Math.random, { free: true }), ...keep }); commit(); render(); } }, icon('refresh'), t('cr_random_face')));
      body.append(h('button', { class: 'btn small', onclick: () => { const has = new Set(owned()), n = randomLook(Math.random, { free: true, wild: true }); for (const sl of SLOTS) if (n[sl] && !has.has(n[sl])) { const c = owned().filter((id) => clothById[id]?.slot === sl); n[sl] = c.length ? c[Math.floor(Math.random() * c.length)] : null; } lk = normalizeLook(n); commit(); render(); } }, icon('sparkle'), t('cr_random_all')));
    } else if (tab === 'face') {
      body.append(pickRow(t('cr_eye_shape'), 'eyeShape', OPTIONS.eyeShape, 'eyes'));
      body.append(colorRow(t('eyes'), 'eyeColor', EYE_COLORS));
      if (lk.eyeColor2 != null) body.append(colorRow(t('cr_eye2_color'), 'eyeColor2', EYE_COLORS));
      body.append(h('div', { class: 'opt-row' }, h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: lk.eyeColor2 != null ? true : null, onchange: (e) => set('eyeColor2', e.target.checked ? EYE_COLORS.find((c) => c !== lk.eyeColor && c === 0x5aa9e6) ?? EYE_COLORS[4] : null) }), t('cr_eye2'))));
      body.append(pickRow(t('cr_pupil'), 'pupil', OPTIONS.pupil, 'eyes'));
      body.append(pickRow(t('cr_lashes'), 'lashes', OPTIONS.lashes, 'eyes'));
      body.append(pickRow(t('cr_brows'), 'brows', OPTIONS.brows, 'eyes'));
      body.append(colorRow(t('cr_brow_color'), 'browColor', [lk.hairColor, ...HAIR_COLORS.slice(0, 6)]));
      body.append(pickRow(t('cr_nose'), 'nose', OPTIONS.nose, 'mouth'));
      body.append(pickRow(t('cr_lips'), 'lips', OPTIONS.lips, 'mouth'));
      body.append(colorRow(t('cr_lip_color'), 'lipColor', LIP_COLORS));
      body.append(pickRow(t('cr_beard'), 'beard', OPTIONS.beard, 'face'));
      if (lk.beard !== 'none') body.append(h('p', { class: 'hint' }, t('cr_beard_hint')));
      body.append(pickRow(t('cr_makeup'), 'makeup', OPTIONS.makeup, 'eyes'));
      if (lk.makeup !== 'none') body.append(colorRow(t('cr_makeup_color'), 'makeupColor', MAKEUP_COLORS));
      const blush = h('input', { type: 'range', min: 0, max: 100, value: Math.round((lk.blush ?? 0.5) * 100), oninput: (e) => set('blush', e.target.value / 100, false) });
      body.append(h('div', { class: 'opt-row' }, h('label', {}, t('cr_blush')), blush));
      body.append(colorRow(t('cr_blush_color'), 'blushColor', BLUSH_COLORS));
      body.append(pickRow(t('cr_freckles'), 'freckles', [0, 1, 2], 'face', (f) => L(OPTION_NAMES['f' + f])));
      body.append(pickRow(t('cr_marks'), 'mark', OPTIONS.mark, 'face'));
      if (lk.makeup === 'none' && ['paint', 'butterfly', 'flower', 'gems', 'stars'].includes(lk.mark)) body.append(colorRow(t('cr_mark_color'), 'makeupColor', MAKEUP_COLORS));
    } else if (tab === 'hair') {
      body.append(h('div', { class: 'chips' }, [['all', { en: 'All', he: 'הכול' }], ...HAIR_CATS].map(([id, nm]) => h('button', { class: `chip ${hairCat === id ? 'on' : ''}`, onclick: () => { hairCat = id; render(); } }, L(nm)))));
      body.append(h('div', { class: 'hair-grid' }, HAIRSTYLES.filter((x) => hairCat === 'all' || x.cat === hairCat).map((x) => h('button', { class: `hair-opt ${lk.hair === x.id ? 'on' : ''}`, onclick: () => set('hair', x.id) }, me({ hair: x.id }, 'hair'), h('span', {}, L(x.name))))));
      body.append(colorRow(t('hair_color'), 'hairColor', HAIR_COLORS));
      body.append(h('div', { class: 'opt-row' }, h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: lk.hairHi != null ? true : null, onchange: (e) => { set('hairHi', e.target.checked ? 0xf1dca0 : null); } }), t('cr_highlights'))));
      if (lk.hairHi != null) body.append(colorRow(t('cr_highlight_color'), 'hairHi', [0xf1dca0, 0xd8b26a, 0xff7eb6, 0x9b7bff, 0x3fb6ff, 0xffffff, 0xb8432a]));
      body.append(h('div', { class: 'opt-row' }, h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: lk.hairTip != null ? true : null, onchange: (e) => { set('hairTip', e.target.checked ? 0xff7eb6 : null); } }), t('cr_ombre'))));
      if (lk.hairTip != null) body.append(colorRow(t('cr_ombre_color'), 'hairTip', [0xff7eb6, 0x9b7bff, 0x3fb6ff, 0x2ec4b6, 0xf1dca0, 0xe36b2c, 0xd9d9e0]));
    } else if (tab === 'outfit') {
      body.append(h('div', { class: 'chips slot-chips' }, SLOTS.map((sl) => h('button', { class: `chip ${slot === sl ? 'on' : ''}`, onclick: () => { slot = sl; colorFor = null; render(); } }, icon(SLOT_ICON[sl]), t('slot_' + sl)))));
      const mine = owned().map((id) => clothById[id]).filter((c) => c && c.slot === slot);
      const grid = h('div', { class: 'cloth-grid' });
      if (OPTIONAL_SLOTS.includes(slot)) grid.append(h('button', { class: `cloth ${!lk[slot] ? 'on' : ''}`, onclick: () => set(slot, null) }, me({ [slot]: null }, slot), h('small', {}, t('none'))));
      for (const c of mine) grid.append(h('button', { class: `cloth ${lk[slot] === c.id ? 'on' : ''}`, title: L(c.name), onclick: () => { lk.tint = { ...lk.tint }; delete lk.tint[slot]; set(slot, c.id); } },
        me({ [slot]: c.id }, slot), h('small', {}, L(c.name))));
      body.append(grid);
      if (!mine.length) body.append(h('p', { class: 'hint' }, t('cr_none_owned')));
      if (lk[slot]) {
        const base = clothById[lk[slot]]?.color ?? 0xffffff;
        body.append(h('div', { class: 'opt-row' }, h('label', {}, t('cr_recolor')), h('div', { class: 'opt-items' },
          h('button', { class: `pill ${lk.tint?.[slot] == null ? 'on' : ''}`, onclick: () => { lk.tint = { ...lk.tint }; delete lk.tint[slot]; commit(); render(); } }, t('cr_original')),
          h('button', { class: `pill ${colorFor === 'tint' ? 'on' : ''}`, onclick: () => { colorFor = colorFor === 'tint' ? null : 'tint'; render(); } }, icon('palette'), t('cr_custom')))),
        colorFor === 'tint' ? colorWheel(lk.tint?.[slot] ?? base, (c) => { lk.tint = { ...lk.tint, [slot]: c }; commit(); }, [base, 0xffffff, 0x26262e, 0xff7f6e, 0x6ec6ff, 0x8fe3c4, 0xffd34e, 0xc3b1ff, 0xff5c8a]) : null);
      }
      body.append(h('p', { class: 'hint' }, mode === 'setup' ? t('more_clothes_hint') : t('cr_shop_hint')));
    } else {
      const have = new Set(owned());
      body.append(h('h4', {}, t('cr_sets')));
      body.append(h('div', { class: 'set-grid' }, OUTFIT_SETS.map((set) => {
        const missing = Object.values(set.look).filter((id) => id && !have.has(id)).length;
        return h('button', { class: 'set-opt', onclick: () => {
          const add = {}; let skipped = 0; for (const [k, id] of Object.entries(set.look)) { if (!id || have.has(id)) add[k] = id; else skipped++; }
          Object.assign(lk, { socks: null, hands: null }, add); lk.tint = {}; commit(); render(); if (skipped) toast(t('cr_set_partial', { n: skipped }));
        } }, me(() => ({ hat: null, coat: null, socks: null, hands: null, ...set.look }), 'full'), h('b', {}, L(set.name)), missing ? h('small', {}, t('cr_missing', { n: missing })) : null);
      })));
      // saved looks (6 slots, the full appearance)
      s.outfits = s.outfits || [];
      body.append(h('h4', {}, t('saved_looks')));
      body.append(h('div', { class: 'look-grid' }, [0, 1, 2, 3, 4, 5].map((i) => {
        const o = s.outfits[i];
        return h('div', { class: `look-slot ${o ? 'full' : ''}` }, h('span', { class: 'me-shot' }, o ? photo({ kind: 'me', look: normalizeLook(o), frame: 'full' }, 'me') : h('span', { class: 'me-empty' }, icon('camera'))), h('b', {}, `${t('look')} ${i + 1}`),
          h('div', { class: 'row' },
            h('button', { class: 'btn small', onclick: () => { s.outfits[i] = JSON.parse(JSON.stringify(lk)); markDirty(); toast(t('look_saved'), 'good'); render(); } }, icon('save')),
            o ? h('button', { class: 'btn small primary', onclick: () => { const n = normalizeLook(o); for (const sl of SLOTS) if (n[sl] && !have.has(n[sl])) n[sl] = lk[sl]; lk = n; commit(); render(); } }, t('wear')) : null));
      })));
    }
    if (was === side.dataset.at) body.scrollTop = keepScroll;   // picking something does not throw you back to the top
  }
  render();
  prev.focusFace(tab === 'face' ? 1 : tab === 'hair' ? 0.7 : 0);
  return { dispose: () => { clearTimeout(shotT); shots = []; prev.dispose(); }, get look() { return lk; }, setLook(l) { lk = normalizeLook(l); commit(); render(); } };
}
