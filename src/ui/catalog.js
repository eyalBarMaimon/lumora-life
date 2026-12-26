// Reusable store catalog: brand banner, tabs, category chips, search, sort, product grid with photos and a product
// detail sheet (big photo, description, options, buy). Every product shows its photo before buying.
import { h, icon } from './dom.js';
import { photo } from './thumbs.js';
import { t, L } from '../core/i18n.js';
import { staffOff, saleNow, priceNow } from '../core/state.js';

// opts: { brand: { title, tagline, icon, colors: [a, b] }, tabs, tab, onTab, chips: [[id, label]], chipOf(item),
//         items: [...], search: true, sort: true, empty, footer, onHover(item) }
// item: { key, name, price, oldPrice, photo: spec, badges: [[text, kind]], owned, sub, desc, onBuy, buyLabel, disabled,
//         ownedLabel, extra: () => Node (detail options), onSelect }
export function catalog(opts) {
  const st = { chip: 'all', q: '', sort: 'featured' };
  const root = h('div', { class: 'catalog' });
  const grid = h('div', { class: 'cat-grid' });
  const brand = opts.brand;
  if (brand) root.append(h('div', { class: 'cat-brand', style: { '--b1': brand.colors?.[0] || '#7c5cff', '--b2': brand.colors?.[1] || '#ff5c8a' } },
    h('div', { class: 'cat-brand-ic' }, icon(brand.icon || 'store')), h('div', {}, h('b', {}, brand.title), brand.tagline ? h('small', {}, brand.tagline) : null),
    brand.right || null));
  if (opts.tabs) root.append(h('div', { class: 'cat-tabs' }, opts.tabs.map(([id, label, ic]) => h('button', { class: `cat-tab ${id === opts.tab ? 'on' : ''}`, onclick: () => opts.onTab(id) }, ic ? icon(ic) : null, label))));
  if (staffOff()) root.append(h('div', { class: 'staff-off big' }, icon('gift'), ' ', L({ en: 'Staff discount: 20% off everything', he: 'הנחת עובדים: 20% על הכול' })));
  else if (saleNow()) root.append(h('div', { class: 'staff-off big' }, icon('gift'), ' ', L({ en: 'City sale: 15% off everything', he: 'מבצע עירוני: 15% הנחה על הכול' })));
  if (opts.top) root.append(opts.top);
  const tools = h('div', { class: 'cat-tools' });
  if (opts.chips) opts.chips = opts.chips.filter(([id]) => opts.items.some((it) => (opts.chipOf ? opts.chipOf(it) : it.chip) === id));   // only the kinds this shop really has
  if (opts.chips?.length > 1) {
    const chips = h('div', { class: 'cat-chips' });
    const drawChips = () => { chips.innerHTML = ''; chips.append(...[['all', t('all')], ...opts.chips].map(([id, label]) => h('button', { class: `chip ${st.chip === id ? 'on' : ''}`, onclick: () => { st.chip = id; drawChips(); draw(); } }, label))); };
    drawChips(); tools.append(chips);
  }
  const row = h('div', { class: 'cat-row' });
  if (opts.search !== false) { const q = h('input', { class: 'cat-search', placeholder: t('search'), type: 'search' }); q.addEventListener('input', () => { st.q = q.value.trim().toLowerCase(); draw(); }); row.append(h('label', { class: 'cat-search-wrap' }, icon('search'), q)); }
  if (opts.sort !== false) {
    const sel = h('select', { class: 'cat-sort' }, [['featured', t('sort_featured')], ['low', t('sort_low')], ['high', t('sort_high')], ['rare', t('sort_rare')]].map(([v, l]) => h('option', { value: v }, l)));
    sel.addEventListener('change', () => { st.sort = sel.value; draw(); }); row.append(sel);
  }
  if (row.children.length) tools.append(row);
  root.append(tools, grid);
  if (opts.footer) root.append(opts.footer);

  function draw() {
    grid.innerHTML = '';
    let list = opts.items.filter((it) => (st.chip === 'all' || (opts.chipOf ? opts.chipOf(it) : it.chip) === st.chip) && (!st.q || it.name.toLowerCase().includes(st.q)));
    if (st.sort === 'low') list = [...list].sort((a, b) => (a.price || 0) - (b.price || 0));
    if (st.sort === 'high') list = [...list].sort((a, b) => (b.price || 0) - (a.price || 0));
    if (st.sort === 'rare') list = [...list].sort((a, b) => (b.rank || 0) - (a.rank || 0));
    if (!list.length) grid.append(h('p', { class: 'hint cat-empty' }, opts.empty || t('nothing_yet')));
    for (const it of list) grid.append(card(it));
  }
  function card(it) {
    const el = h('button', { class: `pcard ${it.owned ? 'owned' : ''} ${it.locked ? 'locked' : ''}`, style: it.accent ? { '--acc': it.accent } : null, onclick: () => openDetail(it) },
      h('div', { class: 'pcard-photo' }, photo(it.photo), it.badges?.length ? h('div', { class: 'badges' }, it.badges.map(([txt, kind]) => h('span', { class: `badge ${kind || ''}` }, txt))) : null,
        it.owned ? h('span', { class: 'owned-mark' }, icon('check')) : null),
      h('div', { class: 'pcard-info' }, h('div', { class: 'pcard-name' }, it.name), it.sub ? h('div', { class: 'pcard-sub' }, it.sub) : null,
        h('div', { class: 'pcard-price' }, it.owned ? h('span', { class: 'owned-txt' }, it.ownedLabel || t('owned')) : priceTag(it))));
    if (opts.onHover) el.addEventListener('mouseenter', () => opts.onHover(it));
    return el;
  }
  function openDetail(it) {
    opts.onHover?.(it); it.onSelect?.();
    if (opts.quickBuy && !it.owned && !it.disabled) { /* clothing shops: tap = try on, detail still opens */ }
    const sheet = h('div', { class: 'pdetail', onclick: (e) => { if (e.target === sheet) close(); } });
    const close = () => sheet.remove();
    const box = h('div', { class: 'pdetail-box' },
      h('button', { class: 'pdetail-x', onclick: close }, icon('close')),
      h('div', { class: 'pdetail-photo' }, photo(it.bigPhoto || it.photo, 'big'), it.badges?.length ? h('div', { class: 'badges' }, it.badges.map(([txt, kind]) => h('span', { class: `badge ${kind || ''}` }, txt))) : null),
      h('div', { class: 'pdetail-info' },
        h('h3', {}, it.name), it.sub ? h('div', { class: 'pcard-sub' }, it.sub) : null,
        it.desc ? h('p', {}, it.desc) : null,
        it.stats ? h('div', { class: 'pstats' }, it.stats.map(([label, val]) => h('div', {}, h('small', {}, label), h('b', {}, val)))) : null,
        it.extra ? it.extra(() => { close(); openDetail(it.refresh ? it.refresh() : it); }) : null,
        h('div', { class: 'pdetail-buy' }, priceTag(it, true),
          it.owned && !it.rebuy ? h('span', { class: 'owned-txt' }, it.ownedLabel || t('owned'))
            : h('button', { class: 'btn primary', disabled: it.disabled, onclick: () => { const ok = it.onBuy?.(); if (ok !== false) close(); } }, it.buyLabel || t('buy')))));
    sheet.append(box);
    root.append(sheet);
  }
  draw();
  root.redraw = draw;
  return root;
}
function priceTag(it, big = false) {
  if (it.price == null) return h('span', {});
  if ((staffOff() || saleNow()) && it.price > 0) it = { oldPrice: it.oldPrice || it.price, price: priceNow(it.price) };
  return h('span', { class: `price ${big ? 'big' : ''}` }, it.oldPrice ? h('s', {}, it.oldPrice.toLocaleString()) : null, icon('coin'), (it.price || 0) === 0 ? t('free') : it.price.toLocaleString());
}
export const rarityBadge = (r, RARITY) => [L(RARITY[r]), 'r-' + r];
