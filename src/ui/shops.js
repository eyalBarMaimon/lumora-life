// Store catalogs: restaurants & groceries, clothing shops (with live try-on), Turbo Motors and the pet shop.
// Every product card shows a photo; tapping it opens a detail sheet before buying.
import { h, openPanel, toast, setPanelBody, icon, swatch, hex } from './dom.js';
import { catalog } from './catalog.js';
import { dutyOf, shareOf, lineKey, LINE_BRAND } from '../world/storelines.js';
import { photo } from './thumbs.js';
import { createPreview } from './preview.js';
import { t, L } from '../core/i18n.js';
import { st, pay, priceNow, addXP, changeNeeds, addItem, markDirty } from '../core/state.js';
import { clock } from '../core/time.js';
import { bus } from '../core/events.js';
import {
  FOOD_MENUS, menuOf, groceriesOf, clothesOf, DUTY, CLOTHES, SLOTS, VEHICLES, VEHICLE_CLASSES, VEHICLE_COLORS, VEHICLE_FINISHES, PETS, petById, RARITY, EGGS, PET_ITEMS, PET_WEAR, PET_SLOTS, PET_HOME, PET_HOME_CATS, vehSpeed,
} from '../world/data.js';
import { addEgg, MAX_EGGS, MAX_PETS } from '../game/eggs.js';

const kmh = (v) => L({ en: `${Math.round(vehSpeed(v) * 3.6)} km/h`, he: `${Math.round(vehSpeed(v) * 3.6)} קמ״ש` });
const RANK = { common: 0, uncommon: 1, rare: 2, epic: 3, legendary: 4 };
const week = () => Math.floor((clock().day - 1) / 7);
const tagBadge = (x) => (x.tag === 'new' ? [t('badge_new'), 'new'] : x.tag === 'hot' ? [t('badge_hot'), 'hot'] : null);
const needsText = (it) => [it.hunger ? `🍽️+${it.hunger}` : '', it.energy ? `⚡+${it.energy}` : '', it.fun ? `🎉+${it.fun}` : ''].filter(Boolean).join(' ');
const noMoney = () => { toast(t('no_money'), 'bad'); return false; };

export const BRANDS = {
  cafe: ['#c08552', '#ffb4a2', 'coffee'], burger: ['#ff6b35', '#ffd166', 'burger'], pizza: ['#e63946', '#ffbe0b', 'pizza'], gelato: ['#ff8fb4', '#7fd8ff', 'icecream'], fair: ['#9b5de5', '#ff5c8a', 'tent'],
  market: ['#21b573', '#a7f3d0', 'cart'], mall: ['#8b5cf6', '#ec4899', 'store'], street: ['#1f2937', '#3b82f6', 'cap'], boutique: ['#9c7a1e', '#f5d77a', 'gem'], surf: ['#06b6d4', '#fbbf24', 'surf'],
  island: ['#0fb5ba', '#ffd166', 'island'], metro: ['#5b3df5', '#ff4fd8', 'city'], volcano: ['#e5432f', '#ffb020', 'fire'], orient: ['#b4233c', '#f5c65d', 'flower'], sakura: ['#d9528a', '#7fe3ff', 'flower'], air: ['#2b7fff', '#9be7ff', 'compass'], ship: ['#14508c', '#7fd8ff', 'pier'], snow: ['#5aa9e6', '#e6f6ff', 'cloud'], woods: ['#5b8c3a', '#d8f3a0', 'leaf'],
  dealer: ['#1d3557', '#e63946', 'car'], petshop: ['#ff8a3d', '#ffd166', 'paw'],
};
const brand = (id, title, tagline, right) => ({ title, tagline, icon: BRANDS[id]?.[2], colors: BRANDS[id], right });

// ---------- food ----------
export function buyFood(it, placeId) {
  if (!pay(it.price, L(it.name))) return noMoney();
  changeNeeds(it); addXP(3);
  bus.emit('ate', { id: it.id, place: placeId });
  toast(`${it.icon} ${t('yum')}`, 'good');
}
export function foodCatalog(place, menuId, extraBottom, only) {
  let menu = (place && menuOf(place, menuId)) || FOOD_MENUS[menuId]; if (only) menu = menu.filter((it) => only.includes(it.id));
  const s = st();
  const deal = menu[(clock().day + menuId.length) % menu.length];
  const items = menu.map((it) => ({
    key: it.id, name: L(it.name), price: it === deal ? Math.max(1, it.price - 1) : it.price, oldPrice: it === deal ? it.price : null, sub: needsText(it), photo: { kind: 'food', id: it.id, icon: it.icon, bg: `linear-gradient(135deg, ${BRANDS[menuId][1]}55, #fff)` },
    badges: [it === deal ? [t('deal_today'), 'hot'] : null].filter(Boolean), desc: t('food_desc'), buyLabel: t('eat_now'),
    onBuy: () => buyFood({ ...it, price: it === deal ? Math.max(1, it.price - 1) : it.price }, place?.id || menuId),
    extra: () => h('button', { class: 'btn small', onclick: () => { if (!pay(it.price, L(it.name))) return noMoney(); addItem(it.id); toast(t('takeaway_ok'), 'good'); } }, icon('takeaway'), `${t('takeaway')} · ${priceNow(it.price)}`),
  }));
  void s;
  return catalog({ brand: brand(menuId, place ? L(place.name) : t('fair_food'), t('menu')), items, search: false, sort: menu.length > 5, footer: extraBottom });
}
// duty free departments: everything goes to the bag, sweets can be eaten on the spot
export function dutyCatalog(place) {
  const D = { beauty: ['#e056b8', '#ff9ad2', 'sparkle'], sweets: ['#8a4b2a', '#d98a4a', 'gift'], toys: ['#f0642a', '#ffa03d', 'gift'], gifts: ['#0b8f9a', '#2bc4b6', 'gift'], tech: ['#3a5bff', '#6e9bff', 'camera'] }[place.dept];
  const items = dutyOf(place, DUTY).map((it) => ({ key: it.id, name: L(it.name), price: it.price, sub: needsText(it), photo: { kind: 'icon', icon: it.icon, bg: it.tint ? `linear-gradient(135deg, ${it.tint}, #fff)` : `linear-gradient(135deg, ${D[1]}66, #fff)` }, desc: L({ en: 'It goes to your bag: use it whenever you like.', he: 'נכנס לתיק: אפשר להשתמש בזה מתי שרוצים.' }), buyLabel: t('add_to_bag'),
    onBuy: () => { if (!pay(it.price, L(it.name))) return noMoney(); addItem(it.id); toast(`${it.icon} ${t('added_bag')}`, 'good'); return false; } }));
  return catalog({ brand: { title: L(place.name), tagline: 'DUTY FREE', icon: D[2], colors: D }, items, search: false, sort: true });
}
export function groceryCatalog(place, footer) {
  const items = groceriesOf(place).map((it) => ({
    key: it.id, name: L(it.name), price: it.price, sub: it.pet ? t('for_pets') : needsText(it), chip: it.pet ? 'pet' : it.energy && !it.hunger ? 'drink' : 'food',
    photo: { kind: 'food', id: it.id, icon: it.icon, bg: 'linear-gradient(135deg, #d1fae5, #fff)' }, desc: t('grocery_hint'), buyLabel: t('add_to_bag'),
    onBuy: () => { if (!pay(it.price, L(it.name))) return noMoney(); addItem(it.id); toast(`${it.icon} ${t('added_bag')}`, 'good'); return false; },
  }));
  return catalog({ brand: brand('market', L(place.name), t('grocery_hint')), items, chips: [['food', t('cat_food')], ['drink', t('cat_drinks')], ['pet', t('for_pets')]], footer });
}

// ---------- clothing ----------
export function openClothingShop(place, ctx, { online = false, footer = null } = {}) {
  const s = st();
  const items = clothesOf(place), own = LINE_BRAND[lineKey(place)];   // every shop has a list of its own
  const trend = items[week() % items.length];
  const view = h('div', { class: 'shop-preview' });
  let prev = null;
  const priceOf = (c) => (c === trend ? Math.round(c.price * 0.8) : c.price) + (online ? Math.ceil(c.price * 0.1) : 0);
  const cards = items.map((c) => ({
    key: c.id, name: L(c.name), price: priceOf(c), oldPrice: c === trend ? c.price : null, chip: c.slot, rank: c.rare ? 2 : 0,
    photo: { kind: 'cloth', id: c.id }, owned: s.wardrobe.includes(c.id), ownedLabel: t('owned'),
    sub: t('slot_' + c.slot), desc: online ? t('online_delivery_d') : t('try_on_hint'),
    badges: [c.rare ? ['💎 ' + t('rare'), 'r-epic'] : null, c === trend ? ['🔥 −20%', 'hot'] : null, tagBadge(c)].filter(Boolean),
    onSelect: () => prev?.setLook({ ...s.look, [c.slot]: c.id }),
    onBuy: () => {
      if (!pay(priceOf(c), L(c.name))) return noMoney();
      s.wardrobe.push(c.id); s.look[c.slot] = c.id; ctx.refreshLook(); prev?.setLook(s.look); markDirty(); addXP(8);
      toast(online ? t('delivered_wearing') : t('bought_wearing'), 'good'); setTimeout(() => openClothingShop(place, ctx, { online }), 10);
    },
  }));
  const usedSlots = SLOTS.filter((sl) => items.some((c) => c.slot === sl));
  const cat = catalog({
    brand: { ...brand(place.catalog, L(place.name), `🔥 ${t('trend_week')}: ${L(trend.name)} −20%`), ...(own ? { colors: own, icon: own[2] } : {}) }, items: cards, chips: usedSlots.map((sl) => [sl, t('slot_' + sl)]),
    onHover: (it) => prev?.setLook({ ...s.look, [clothFrom(it.key).slot]: it.key }), footer,
  });
  const body = h('div', { class: 'shop2' }, h('div', { class: 'shop2-side' }, view, h('button', { class: 'btn small ghost', onclick: () => prev?.setLook(s.look) }, icon('refresh'), t('reset_try_on'))), cat);
  openPanel({ title: L(place.name), icon: place.icon, wide: true, cls: 'shop-panel', body, onClose: () => prev?.dispose() });
  prev = createPreview(view, s.look, { w: 230, h: 300 });
}
const clothFrom = (id) => CLOTHES.find((c) => c.id === id);

// ---------- Turbo Motors ----------
export function openDealer(place, ctx, { online = false } = {}) {
  const s = st();
  const sel = { color: VEHICLE_COLORS[0], finish: 'gloss' };
  const finishPrice = () => VEHICLE_FINISHES.find((f) => f[0] === sel.finish)[2];
  const garage = () => {
    if (!s.vehicles.length) return null;
    return h('div', { class: 'garage' }, h('h4', {}, icon('car'), ' ', t('garage')), h('div', { class: 'garage-row' }, s.vehicles.map((own) => {
      const v = VEHICLES.find((d) => d.id === own.id); if (!v) return null;
      const on = s.activeVehicle === own.id;
      return h('div', { class: `garage-car ${on ? 'on' : ''}` }, photo({ kind: 'vehicle', id: v.id, color: own.color, finish: own.finish || 'gloss' }), h('small', {}, L(v.name)),
        h('div', { class: 'row' }, on ? h('span', { class: 'badge new' }, t('active_vehicle')) : h('button', { class: 'btn small', onclick: () => { s.activeVehicle = own.id; markDirty(); ctx.vehiclesChanged(); toast(t('vehicle_selected'), 'good'); render(); } }, t('set_active')),
          online ? null : h('button', { class: 'btn small ghost', onclick: () => { if (!pay(40 + finishPrice(), t('repaint'))) return noMoney(); own.color = sel.color; own.finish = sel.finish; markDirty(); ctx.vehiclesChanged(); toast(t('repainted'), 'good'); render(); } }, icon('palette'), ` ${40 + finishPrice()}`)));
    })), online ? null : h('p', { class: 'hint' }, t('repaint_d')));
  };
  const picker = (redo) => h('div', { class: 'veh-opts' },
    h('div', { class: 'opt-row' }, h('label', {}, t('paint')), h('div', { class: 'opt-items' }, VEHICLE_COLORS.map((c) => swatch(c, c === sel.color, () => { sel.color = c; redo(); })))),
    h('div', { class: 'opt-row' }, h('label', {}, t('finish')), h('div', { class: 'opt-items' }, VEHICLE_FINISHES.map(([id, name, price]) => h('button', { class: `pill ${sel.finish === id ? 'on' : ''}`, onclick: () => { sel.finish = id; redo(); } }, `${L(name)}${price ? ' +' + price : ''}`)))));
  let cat = null;
  const items = shareOf(VEHICLES, place, [2, 1, 1]).map((v) => ({
    key: v.id, name: L(v.name), chip: v.cls, rank: v.price, sub: kmh(v), desc: L(v.desc),
    get price() { return v.price + finishPrice(); },
    get owned() { return !!s.vehicles.find((x) => x.id === v.id && !x.rent); },
    get photo() { return { kind: 'vehicle', id: v.id, color: sel.color, finish: sel.finish }; },
    get stats() { return [[t('top_speed'), kmh(v)], [t('paint'), h('span', { class: 'sw-dot', style: { background: hex(sel.color) } })], [t('finish'), L(VEHICLE_FINISHES.find((f) => f[0] === sel.finish)[1])]]; },
    badges: [v.rare ? ['💎 ' + t('rare'), 'r-legendary'] : null, tagBadge(v)].filter(Boolean),
    extra: (reopen) => picker(() => { cat.redraw(); drawBar(); reopen(); }),
    buyLabel: online ? t('order_pickup') : t('buy'),
    onBuy: () => {
      if (!pay(v.price + finishPrice(), L(v.name))) return noMoney();
      s.vehicles = s.vehicles.filter((x) => x.id !== v.id); s.vehicles.push({ id: v.id, color: sel.color, finish: sel.finish }); s.activeVehicle = v.id; markDirty(); addXP(30);
      toast(`${v.icon} ${t('vehicle_bought')}`, 'good', 4000); ctx.vehiclesChanged(); cat.redraw(); drawGarage();
    },
  }));
  const garageBox = h('div', {}), bar = h('div', { class: 'veh-bar' });
  const drawGarage = () => { garageBox.innerHTML = ''; garageBox.append(garage()); };
  const drawBar = () => { bar.innerHTML = ''; bar.append(picker(() => { cat.redraw(); drawBar(); })); };
  const render = drawGarage, more = place.line ? null : h('p', { class: 'hint' }, L({ en: 'More models wait in the showrooms of Lumora Mall and Metro Mega Mall.', he: 'דגמים נוספים מחכים באולמות התצוגה בקניון לומורה ובמגה קניון מטרו.' }));
  drawGarage(); drawBar();
  cat = catalog({ brand: brand('dealer', L(place.name), t('dealer_text')), items, chips: VEHICLE_CLASSES.slice(1).map(([id, n]) => [id, L(n)]), top: h('div', {}, garageBox, bar, more) });
  openPanel({ title: L(place.name), icon: place.icon, wide: true, cls: 'dealer-panel', body: cat });
}

// ---------- Paw Palace ----------
// three pet shops, each with animals and eggs of its own: the city, Lumora Mall and Metro Mega Mall
const PET_SHARE = [
  { eggs: ['egg_meadow', 'egg_forest', 'egg_ocean', 'egg_love'], adopt: { dog: 0, cat: 0, rabbit: 0, hamster: 0, turtle: 0 } },
  { eggs: ['egg_jungle', 'egg_mystic'], adopt: { redpanda: 300, owl: 260, koala: 280 } },
  { eggs: ['egg_cosmic'], adopt: { panda: 520, penguin: 460, parrot: 380 } },
];
const mallOf = (place) => (/^met_mall/.test(place.line || '') ? 2 : /^mall/.test(place.line || '') ? 1 : 0);
export function openPetShop(place, ctx, tab = 'eggs', { online = false } = {}) {
  const s = st(); s.eggs = s.eggs || []; s.petWear = s.petWear || []; s.petHome = s.petHome || { owned: [] };
  const go = (x) => openPetShop(place, ctx, x, { online });
  const tabs = [['eggs', t('tab_eggs'), 'egg'], ['adopt', t('tab_adopt'), 'paw'], ['wear', t('tab_wear'), 'hanger'], ['home', t('tab_home'), 'sofa'], ['supplies', t('tab_supplies'), 'bone']];
  if (online) tabs.splice(1, 1);
  const pr = (r) => [L(RARITY[r]), 'r-' + r];
  let items = [], chips = null, top = null;
  if (tab === 'eggs') {
    top = h('div', { class: 'egg-explain' }, icon('egg'), h('p', {}, t('eggs_explain')));
    items = EGGS.filter((e) => PET_SHARE[mallOf(place)].eggs.includes(e.id)).map((e) => ({
      key: e.id, name: L(e.name), price: e.price, rank: RANK[e.rarity] * 10, chip: e.rarity, photo: { kind: 'egg', id: e.id }, sub: t('egg_hours', { n: e.hours }), desc: L(e.desc), accent: RARITY[e.rarity].color,
      badges: [pr(e.rarity), tagBadge(e)].filter(Boolean),
      extra: () => h('div', {}, h('h4', {}, t('egg_can_hatch')), h('div', { class: 'pool-row' }, e.pool.map(([sp, w]) => h('div', { class: 'pool-pet' }, photo({ kind: 'pet', type: sp }, 'mini'), h('small', {}, w ? L(petById[sp].name) : t('mystery')), h('i', { style: { background: RARITY[petById[sp].rarity].color } })))), h('p', { class: 'hint' }, t('egg_care_tip'))),
      buyLabel: t('buy_egg'),
      onBuy: () => {
        if (s.eggs.length >= MAX_EGGS) { toast(t('too_many_eggs', { n: MAX_EGGS }), 'bad'); return false; }
        if (!pay(e.price, L(e.name))) return noMoney();
        addEgg(e.id); addXP(10); toast(`🐣 ${t('egg_bought')}`, 'good', 4000);
      },
    }));
    chips = Object.keys(RARITY).filter((r) => EGGS.some((e) => e.rarity === r)).map((r) => [r, L(RARITY[r])]);
  } else if (tab === 'adopt') {
    const nameIn = h('input', { placeholder: t('pet_name'), maxlength: 12 });
    top = h('div', { class: 'adopt-name' }, icon('pencil'), nameIn);
    items = PETS.filter((p) => p.id in PET_SHARE[mallOf(place)].adopt).map((q) => ({ ...q, price: PET_SHARE[mallOf(place)].adopt[q.id] || q.price })).map((p) => ({
      key: p.id, name: L(p.name), price: p.price, photo: { kind: 'pet', type: p.id }, desc: L(p.desc), badges: [pr(p.rarity)], buyLabel: t('adopt'),
      onBuy: () => {
        if (s.pets.length >= MAX_PETS) { toast(t('too_many_pets', { n: MAX_PETS }), 'bad'); return false; }
        if (!pay(p.price, L(p.name))) return noMoney();
        const nm = nameIn.value.trim() || L(p.name);
        const pet = { id: 'p' + Date.now(), type: p.id, name: nm.slice(0, 12), born: s.time.minutes, friendship: 10, hunger: 80, tricks: [], wear: {}, personality: ['playful', 'calm', 'curious', 'brave'][Math.floor(Math.random() * 4)] };
        s.pets.push(pet); s.activePet = pet.id; markDirty(); addXP(20);
        bus.emit('petsChanged'); toast(`${p.icon} ${t('adopted', { n: pet.name })}`, 'good');
      },
    }));
    top.append(h('p', { class: 'hint' }, t('adopt_more_eggs')));
  } else if (tab === 'wear') {
    const model = s.pets.find((p) => p.id === s.activePet) || s.pets[0];
    items = shareOf(PET_WEAR, place, [3, 2, 2]).map((w) => ({
      key: w.id, name: L(w.name), price: w.price, chip: w.slot, rank: w.rare ? 2 : 0, owned: s.petWear.includes(w.id), photo: { kind: 'wear', id: w.id, on: model?.type || 'cat' },
      sub: L(PET_SLOTS.find((x) => x[0] === w.slot)[1]), desc: model ? t('wear_preview_on', { n: model.name }) : t('wear_preview'),
      badges: [w.rare ? ['💎 ' + t('rare'), 'r-epic'] : null, tagBadge(w)].filter(Boolean),
      onBuy: () => {
        if (!pay(w.price, L(w.name))) return noMoney();
        s.petWear.push(w.id);
        if (model) { model.wear = model.wear || {}; model.wear[w.slot] = w.id; bus.emit('petsChanged'); }
        markDirty(); addXP(5); toast(model ? t('wear_bought_on', { n: model.name }) : t('wear_bought'), 'good'); setTimeout(() => go('wear'), 10);
      },
    }));
    chips = PET_SLOTS.map(([id, n]) => [id, L(n)]);
  } else if (tab === 'home') {
    items = shareOf(PET_HOME, place, [3, 2, 2]).map((f) => ({
      key: f.id, name: L(f.name), price: f.price, chip: f.cat, rank: f.price, owned: s.petHome.owned.includes(f.id), photo: { kind: 'furniture', id: f.id }, desc: L(f.desc),
      badges: [f.rare ? ['💎 ' + t('rare'), 'r-epic'] : null, tagBadge(f)].filter(Boolean),
      onBuy: () => { if (!pay(f.price, L(f.name))) return noMoney(); s.petHome.owned.push(f.id); markDirty(); addXP(6); ctx.rebuildHome?.(); toast(t('furniture_bought'), 'good'); setTimeout(() => go('home'), 10); },
    }));
    chips = PET_HOME_CATS.map(([id, n]) => [id, L(n)]);
  } else {
    items = shareOf(PET_ITEMS, place, [2, 1, 1]).map((it) => ({
      key: it.id, name: L(it.name), price: it.price, chip: it.cat, photo: { kind: 'food', id: it.id, icon: it.icon, bg: 'linear-gradient(135deg,#ffe8cc,#fff)' }, desc: L(it.desc), sub: s.inventory[it.id] ? `${t('in_bag')}: ${s.inventory[it.id]}` : null,
      buyLabel: t('add_to_bag'), onBuy: () => { if (!pay(it.price, L(it.name))) return noMoney(); addItem(it.id); toast(`${it.icon} ${t('added_bag')}`, 'good'); return false; },
    }));
    chips = [['food', t('cat_food')], ['toy', t('cat_toys')], ['care', t('cat_care')]];
  }
  const cat = catalog({ brand: brand('petshop', L(place.name), online ? t('online_delivery_d') : L(place.desc)), tabs, tab, onTab: go, items, chips, top });
  if (document.querySelector('.petshop-panel')) setPanelBody(cat);
  else openPanel({ title: L(place.name), icon: place.icon, wide: true, cls: 'petshop-panel', body: cat });
}
