// Pets panel: my pets (feed, play, groom, dress up, tricks), the egg nursery (care until it hatches) and the pet corner.
import { h, openPanel, closePanel, toast, setPanelBody, icon } from './dom.js';
import { photo } from './thumbs.js';
import { openCare } from './petplay.js';
import { t, L } from '../core/i18n.js';
import { st, markDirty, addItem, addXP, changeNeeds } from '../core/state.js';
import { bus } from '../core/events.js';
import { petById, PET_TRICKS, PET_ITEMS, PET_WEAR, PET_SLOTS, PET_HOME, eggById, EGG_CARE, RARITY, placeById } from '../world/data.js';
import { careEgg, careStage, careScore, rollHatch, hatchEgg, tickEggs, useEggItem, MAX_EGGS } from '../game/eggs.js';

const bar = (v, cls, ic) => h('div', { class: `sbar ${cls}` }, icon(ic), h('div', { class: 'sbar-track' }, h('i', { style: { width: `${Math.max(0, Math.min(100, v))}%` } })), h('b', {}, Math.round(v)));
export const petStage = (p, s = st()) => { const d = (s.time.minutes - p.born) / 1440; return d >= 6 ? 'adult' : d >= 2 ? 'young' : 'baby'; };
export const petPhoto = (p) => ({ kind: 'pet', type: p.type, shiny: !!p.shiny, wear: p.wear && Object.values(p.wear).some(Boolean) ? p.wear : undefined });

export function openPets(ctx, tab) {
  const s = st(); s.eggs = s.eggs || []; s.petWear = s.petWear || []; s.petHome = s.petHome || { owned: [] };
  let cur = tab || (s.eggs.length && !s.pets.length ? 'eggs' : 'pets');
  let timer = null;
  const render = () => {
    tickEggs();
    const body = h('div', { class: 'pets-ui' });
    const ready = s.eggs.filter((e) => e.progress >= 100).length;
    body.append(h('div', { class: 'cat-tabs' }, [['pets', t('my_pets'), 'paw', s.pets.length], ['eggs', t('egg_nursery'), 'egg', s.eggs.length], ['home', t('pet_corner'), 'home', s.petHome.owned.length]].map(([id, label, ic, n]) =>
      h('button', { class: `cat-tab ${cur === id ? 'on' : ''}`, onclick: () => { cur = id; setPanelBody(render()); } }, icon(ic), label, n ? h('span', { class: `count ${id === 'eggs' && ready ? 'hot' : ''}` }, n) : null))));
    if (cur === 'pets') body.append(petsTab());
    else if (cur === 'eggs') body.append(eggsTab());
    else body.append(homeTab());
    return body;
  };
  const rerender = () => setPanelBody(render());

  function petsTab() {
    const box = h('div', {});
    if (!s.pets.length) { box.append(emptyState('paw', t('no_pets_eggs'), () => { closePanel(); ctx.navigateToPlace('petshop'); })); return box; }
    for (const p of s.pets) {
      const def = petById[p.type] || petById.dog;
      p.stage = petStage(p); p.wear = p.wear || {};
      const active = s.activePet === p.id;
      const tricks = PET_TRICKS.filter((tr) => p.friendship >= tr.at);
      const foods = PET_ITEMS.filter((it) => it.feed && s.inventory[it.id]);
      const toys = PET_ITEMS.filter((it) => it.toy && s.inventory[it.id]);
      box.append(h('div', { class: `pet-card2 ${active ? 'on' : ''}`, style: { '--rc': RARITY[def.rarity].color } },
        h('div', { class: 'pet-photo' }, photo(petPhoto(p)), p.shiny ? h('span', { class: 'badge shiny' }, '✨ ' + t('shiny')) : null),
        h('div', { class: 'pet-main' },
          h('div', { class: 'pet-title' }, h('b', {}, p.name), h('span', { class: `badge r-${def.rarity}` }, L(RARITY[def.rarity]))),
          h('small', { class: 'hint' }, `${L(def.name)} · ${t('stage_' + p.stage)} · ${t('pers_' + (p.personality || 'playful'))}`),
          bar(p.friendship, 'love', 'heart'), bar(p.hunger, 'food', 'food'),
          h('div', { class: 'pet-actions' },
            active ? h('button', { class: 'btn small', onclick: () => { s.activePet = null; markDirty(); bus.emit('petsChanged'); rerender(); } }, icon('home'), t('stay_home'))
              : h('button', { class: 'btn small primary', onclick: () => { s.activePet = p.id; markDirty(); bus.emit('petsChanged'); rerender(); } }, icon('walk'), t('take_along')),
            h('button', { class: 'btn small', onclick: () => feed(p, foods[0]) }, icon('food'), t('feed')),
            h('button', { class: 'btn small', onclick: () => play(p, toys[0]) }, icon('tennis'), t('play')),
            s.inventory.petbrush ? h('button', { class: 'btn small', onclick: () => openCare('groom', p, null, (k) => { if (k < 0.3) return rerender(); p.friendship = Math.min(100, p.friendship + 6); addXP(3); markDirty(); toast('🧴 ' + t('pet_groomed'), 'good'); rerender(); }) }, icon('brush'), t('groom')) : null,
            h('button', { class: 'btn small', onclick: () => dressUp(p) }, icon('hanger'), t('dress_up'))),
          foods.length > 1 ? h('div', { class: 'mini-row' }, foods.map((f) => h('button', { class: 'pill', onclick: () => feed(p, f) }, `${f.icon} ${L(f.name)} ×${s.inventory[f.id]}`))) : null,
          tricks.length ? h('div', { class: 'mini-row' }, tricks.map((tr) => h('button', { class: 'pill', onclick: () => { if (!active) return toast(t('take_along_first')); ctx.petTrick(tr.id); } }, '✨ ' + L(tr.name)))) : null)));
    }
    box.append(h('p', { class: 'hint' }, t('pet_hint')));
    return box;
  }
  function feed(p, f) {
    if (!f) return toast(t('need_petfood'), 'bad');
    addItem(f.id, -1); p.hunger = Math.min(100, p.hunger + f.feed); p.friendship = Math.min(100, p.friendship + (f.bond || 3)); markDirty();
    openCare('feed', p, f, () => { toast(`${f.icon} ${t('pet_fed')}`, 'good'); rerender(); });
  }
  function play(p, toy) {
    const now = s.time.minutes; if (p.lastPlay && now - p.lastPlay < 60 && !toy) return toast(t('pet_tired'), 'bad');
    p.lastPlay = now; p.friendship = Math.min(100, p.friendship + (toy?.bond || (toy ? 8 : 5))); changeNeeds({ fun: 10 }); addXP(5); markDirty();
    bus.emit('petPlay'); openCare('play', p, toy, () => { ctx.petTrick('spin'); toast('🎾 ' + t('pet_played'), 'good'); rerender(); });
  }
  function dressUp(p) {
    const draw = () => {
      const c = h('div', { class: 'dress-up' },
        h('div', { class: 'dress-photo' }, photo(petPhoto(p), 'big')),
        h('div', {}, h('h4', {}, `${p.name} – ${t('dress_up')}`),
          ...PET_SLOTS.map(([slot, label]) => {
            const owned = PET_WEAR.filter((w) => w.slot === slot && s.petWear.includes(w.id));
            return h('div', { class: 'opt-row' }, h('label', {}, L(label)), h('div', { class: 'wear-row' },
              h('button', { class: `wear-opt ${!p.wear[slot] ? 'on' : ''}`, onclick: () => { p.wear[slot] = null; changed(); } }, icon('ban')),
              owned.map((w) => h('button', { class: `wear-opt ${p.wear[slot] === w.id ? 'on' : ''}`, title: L(w.name), onclick: () => { p.wear[slot] = w.id; changed(); } }, photo({ kind: 'wear', id: w.id }, 'mini'))),
              owned.length ? null : h('small', { class: 'hint' }, t('buy_pet_wear'))));
          }),
          h('button', { class: 'btn', onclick: rerender }, t('back'))));
      setPanelBody(c);
    };
    const changed = () => { markDirty(); bus.emit('petsChanged'); draw(); };
    draw();
  }

  function eggsTab() {
    const box = h('div', {});
    if (!s.eggs.length) { box.append(emptyState('egg', t('no_eggs'), () => { closePanel(); ctx.navigateToPlace('petshop'); })); return box; }
    box.append(h('p', { class: 'hint' }, t('egg_hint', { n: MAX_EGGS })));
    for (const e of s.eggs) {
      const def = eggById[e.type]; const stage = careStage(e);
      const blanket = s.inventory.eggblanket, vit = s.inventory.eggvitamins;
      const card = h('div', { class: `egg-card stage-${stage}`, style: { '--rc': RARITY[def.rarity].color } },
        h('div', { class: 'egg-stage' }, h('div', { class: 'egg-photo' }, photo({ kind: 'egg', id: def.id, cracks: stage === 'ready' ? 1 : stage === 'wiggle' ? 0.5 : 0 }, 'big')), h('div', { class: 'hearts' })),
        h('div', { class: 'egg-main' },
          h('div', { class: 'pet-title' }, h('b', {}, L(def.name)), h('span', { class: `badge r-${def.rarity}` }, L(RARITY[def.rarity]))),
          h('div', { class: 'hatch-bar' }, h('i', { style: { width: e.progress + '%' } }), h('span', {}, stage === 'ready' ? t('egg_ready') : `${t('hatching')} ${Math.floor(e.progress)}%`)),
          bar(e.warmth, 'warm', 'fire'), bar(e.clean, 'clean', 'sparkle'), bar(e.love, 'love', 'heart'),
          h('div', { class: 'care-score' }, h('small', {}, t('egg_care_score') + ':'), h('span', { class: 'stars' }, [0, 1, 2, 3, 4].map((i) => h('span', { class: i <= Math.round(careScore(e) * 4) ? 'on' : '' }, icon('star')))), h('small', {}, ' · ' + t('egg_mood_' + mood(e)))),
          stage === 'ready'
            ? h('button', { class: 'btn primary hatch-btn', onclick: () => hatchScene(e) }, icon('sparkle'), t('hatch_now'))
            : h('div', { class: 'care-row' }, EGG_CARE.map((a) => {
              const left = (e.cds[a.id] || 0) + a.cd - s.time.minutes;
              return h('button', { class: `care-btn ${left > 0 ? 'cd' : ''}`, title: L(a.tip), onclick: (ev) => {
                const r = careEgg(e, a.id);
                if (!r.ok) return toast(t(r.msg, { n: r.n }), 'bad');
                burst(ev.currentTarget.closest('.egg-card'), a.ic); setTimeout(rerender, 450);
              } }, h('span', { class: `care-ic ci-${a.id}` }, icon(a.ic)), h('span', {}, L(a.name)), left > 0 ? h('small', {}, `${Math.ceil(left)}′`) : null);
            })),
          stage !== 'ready' && (blanket || vit) ? h('div', { class: 'mini-row' },
            blanket ? h('button', { class: 'pill', onclick: () => { addItem('eggblanket', -1); useEggItem(e, PET_ITEMS.find((x) => x.id === 'eggblanket')); rerender(); } }, `🧺 ${t('use')} ×${blanket}`) : null,
            vit ? h('button', { class: 'pill', onclick: () => { addItem('eggvitamins', -1); useEggItem(e, PET_ITEMS.find((x) => x.id === 'eggvitamins')); rerender(); } }, `💊 ${t('use')} ×${vit}`) : null) : null,
          h('details', { class: 'egg-pool' }, h('summary', {}, t('egg_can_hatch')), h('div', { class: 'pool-row' }, def.pool.map(([sp, w]) => h('div', { class: 'pool-pet' }, photo({ kind: 'pet', type: sp }, 'mini'), h('small', {}, w ? L(petById[sp].name) : '???'), h('i', { style: { background: RARITY[petById[sp].rarity].color } })))))));
      box.append(card);
    }
    return box;
  }
  const mood = (e) => { const m = Math.min(e.warmth, e.clean, e.love); return m < 15 ? 'sad' : m < 45 ? 'ok' : 'happy'; };
  function burst(card, ic) {
    if (!card) return;
    const layer = card.querySelector('.hearts');
    for (let i = 0; i < 6; i++) { const b = h('span', { class: `burst ci-${ic}`, style: { left: 30 + Math.random() * 40 + '%', animationDelay: i * 50 + 'ms' } }, icon(ic)); layer.append(b); setTimeout(() => b.remove(), 1200); }
    card.querySelector('.egg-photo')?.classList.add('bounce'); setTimeout(() => card.querySelector('.egg-photo')?.classList.remove('bounce'), 500);
  }
  function hatchScene(e) {
    const roll = rollHatch(e); const def = petById[roll.type]; const egg = eggById[e.type];
    const stageEl = h('div', { class: 'hatch-scene shaking' }, photo({ kind: 'egg', id: egg.id, cracks: 1 }, 'big'));
    const wrap = h('div', { class: 'hatch-wrap' }, h('h3', {}, t('hatching_title')), stageEl);
    setPanelBody(wrap);
    setTimeout(() => {
      stageEl.className = 'hatch-scene reveal';
      stageEl.innerHTML = ''; stageEl.append(h('div', { class: 'flash' }), photo({ kind: 'pet', type: roll.type, shiny: roll.shiny }, 'big'));
      const nameIn = h('input', { placeholder: t('pet_name'), maxlength: 12, value: L(def.name) });
      wrap.append(h('div', { class: 'hatch-info', style: { '--rc': RARITY[def.rarity].color } },
        h('div', {}, h('span', { class: `badge r-${def.rarity}` }, L(RARITY[def.rarity])), roll.shiny ? h('span', { class: 'badge shiny' }, '✨ ' + t('shiny')) : null),
        h('h2', {}, t('its_a', { n: L(def.name) })), h('p', {}, L(def.desc)),
        h('p', { class: 'hint' }, t('hatch_bond', { n: roll.bond })), nameIn,
        h('button', { class: 'btn primary', onclick: () => { const p = hatchEgg(e, roll, nameIn.value.trim()); toast(`🐣 ${t('adopted', { n: p.name })}`, 'good', 4000); cur = 'pets'; rerender(); } }, t('welcome_pet'))));
    }, 2200);
  }

  function homeTab() {
    const box = h('div', {});
    const own = PET_HOME.filter((f) => s.petHome.owned.includes(f.id));
    box.append(h('p', { class: 'hint' }, t('pet_corner_hint')));
    if (!own.length) box.append(emptyState('sofa', t('no_pet_furniture'), () => { closePanel(); ctx.navigateToPlace('petshop'); }));
    else box.append(h('div', { class: 'cat-grid' }, own.map((f) => h('div', { class: 'pcard owned' }, h('div', { class: 'pcard-photo' }, photo({ kind: 'furniture', id: f.id })), h('div', { class: 'pcard-info' }, h('div', { class: 'pcard-name' }, L(f.name)), h('div', { class: 'pcard-sub' }, L(f.desc)))))));
    return box;
  }
  function emptyState(ic, text, go) {
    return h('div', { class: 'empty-state' }, h('div', { class: 'empty-ic' }, icon(ic)), h('p', {}, text), h('button', { class: 'btn primary', onclick: go }, icon('compass'), L(placeById.petshop.name)));
  }

  openPanel({ title: t('pets'), icon: 'paw', wide: true, body: render(), onClose: () => clearInterval(timer) });
  // live refresh of egg bars while the nursery is open
  timer = setInterval(() => { if (cur === 'eggs' && document.querySelector('.pets-ui') && !document.querySelector('.hatch-wrap') && !document.querySelector('.dress-up')) rerender(); }, 5000);
}
