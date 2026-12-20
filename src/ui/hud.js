// Main HUD: status, clock, money, action buttons with help marks, joystick, nav banner, tutorial card, side panels.
import { h, ui, openPanel, closePanel, toast, panelOpen, setPanelBody, tabs } from './dom.js';
import { t, L } from '../core/i18n.js';
import { st, xpForLevel, markDirty, changeNeeds, addItem, addXP } from '../core/state.js';
import { clock, fmtTime, weatherFor, temperature, SEASONS, WEEKDAYS } from '../core/time.js';
import { bus } from '../core/events.js';
import { input } from '../game/player.js';
import { FOOD_MENUS, GROCERIES, PETS, PET_TRICKS, FAIR_PRIZES, placeById } from '../world/data.js';
import { TUTORIAL, DAILY_POOL, CITY_TASKS, SECRET_STEPS, ACHIEVEMENTS } from '../game/quests.js';
import { progress, openWardrobe } from './places.js';
import { wIcon } from './phone.js';

const ALL_FOOD = [...Object.values(FOOD_MENUS).flat(), ...GROCERIES];

export function createHUD(ctx) {
  const root = h('div', { class: 'hud' });
  ui().append(root);
  const touch = matchMedia('(pointer: coarse)').matches;

  // --- status (profile, level, needs) ---
  const status = h('div', { class: 'hud-status' });
  const clockEl = h('div', { class: 'hud-clock' });
  const moneyEl = h('div', { class: 'hud-money' });
  root.append(status, clockEl, moneyEl);

  // --- action buttons ---
  const btns = h('div', { class: 'hud-buttons' });
  const defs = [
    ['btnMap', '🗺️', 'map', 'M', () => ctx.openMap()],
    ['btnPhone', '📱', 'phone', 'P', () => ctx.openPhone()],
    ['btnBag', '🎒', 'bag', 'B', () => openBag()],
    ['btnPets', '🐾', 'pets', 'K', () => openPets()],
    ['btnHome', '🏠', 'home', 'H', () => ctx.goHome()],
    ['btnQuests', '🎯', 'quests', 'J', () => openQuests()],
    ['btnFriends', '👥', 'friends', 'F', () => ctx.openPhone('contacts')],
    ['btnVehicle', '🚲', 'vehicle', 'V', () => ctx.toggleVehicle()],
  ];
  const btnEls = {};
  for (const [id, icon, key, hot, fn] of defs) {
    const b = h('button', { class: 'hud-btn', id, onclick: fn, title: `${t(key)} (${hot})` }, h('span', { class: 'bi' }, icon), h('small', { class: 'bl' }, t(key)));
    const q = h('button', { class: 'help-q', onclick: (e) => { e.stopPropagation(); helpPop(key, q); } }, '?');
    const wrap = h('div', { class: 'hud-btn-wrap' }, b, q);
    btnEls[id] = { wrap, b, key };
    btns.append(wrap);
  }
  root.append(btns);
  window.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
    if (e.code === 'Escape') { if (panelOpen()) closePanel(); return; }
    if (panelOpen()) return;
    const k = { KeyM: 0, KeyP: 1, KeyB: 2, KeyK: 3, KeyH: 4, KeyJ: 5, KeyF: 6, KeyV: 7 }[e.code];
    if (k !== undefined) { if (k === 7 && !st().vehicles.length) return; defs[k][4](); }
    if (e.code === 'KeyE' && !e.shiftKey) ctx.interact();
    if (e.code === 'KeyC') ctx.openPhone('camera');
  });

  // --- interact prompt / button ---
  const prompt = h('button', { class: 'interact hidden', onclick: () => ctx.interact() });
  root.append(prompt);

  // --- nav banner ---
  const navBar = h('div', { class: 'nav-banner hidden' });
  root.append(navBar);

  // --- tutorial card ---
  const tut = h('div', { class: 'tut-card hidden' });
  root.append(tut);

  // --- touch controls ---
  if (touch) {
    const knob = h('div', { class: 'knob' });
    const joy = h('div', { class: 'joystick', id: 'joystick' }, knob);
    let id = null, cx = 0, cy = 0;
    joy.addEventListener('pointerdown', (e) => { id = e.pointerId; const r = joy.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2; joy.setPointerCapture(id); move(e); });
    const move = (e) => { if (e.pointerId !== id) return; let dx = e.clientX - cx, dy = e.clientY - cy; const d = Math.hypot(dx, dy), max = 50; if (d > max) { dx = (dx / d) * max; dy = (dy / d) * max; } knob.style.transform = `translate(${dx}px, ${dy}px)`; input.joy.x = dx / max; input.joy.y = dy / max; };
    joy.addEventListener('pointermove', move);
    const end = () => { id = null; knob.style.transform = ''; input.joy.x = input.joy.y = 0; };
    joy.addEventListener('pointerup', end); joy.addEventListener('pointercancel', end);
    const run = h('button', { class: 'run-btn', onclick: () => { input.run = !input.run; run.classList.toggle('on', input.run); } }, '🏃');
    root.append(joy, run);
  } else {
    root.append(h('div', { class: 'keys-hint' }, t('keys_hint')));
  }

  function helpPop(key, anchor) {
    document.querySelectorAll('.help-pop').forEach((x) => x.remove());
    const r = anchor.getBoundingClientRect();
    const pop = h('div', { class: 'help-pop' }, h('b', {}, t(key)), h('p', {}, t('help_' + key)), h('button', { class: 'btn small', onclick: () => pop.remove() }, t('got_it')));
    pop.style.top = Math.min(innerHeight - 180, r.top) + 'px';
    ui().append(pop);
    const side = document.documentElement.dir === 'rtl' ? 'left' : 'right';
    pop.style[side] = (side === 'right' ? innerWidth - r.left + 8 : r.right + 8) + 'px';
  }

  // --- bag ---
  function openBag() {
    const s = st();
    const render = () => {
      const inv = Object.entries(s.inventory).filter(([, n]) => n > 0);
      const body = h('div', {}, h('div', { class: 'row' }, h('button', { class: 'btn', onclick: () => { closePanel(); openWardrobe(ctx, t('wardrobe')); } }, '👗 ' + t('change_clothes'))));
      if (!inv.length) body.append(h('p', { class: 'hint' }, t('bag_empty')));
      body.append(h('div', { class: 'items' }, inv.map(([id, n]) => {
        const food = ALL_FOOD.find((f) => f.id === id && !f.pet);
        const prize = id.startsWith('prize_') ? FAIR_PRIZES[+id.slice(6)] : null;
        const other = { balloon: ['🎈', { en: 'Balloon', he: 'בלון' }], bracelet: ['📿', { en: 'Friendship bracelet', he: 'צמיד חברות' }], toy: ['🪀', { en: 'Yo-yo', he: 'יו-יו' }], craft: ['🎨', { en: 'Craft kit', he: 'ערכת יצירה' }], petfood: ['🦴', { en: 'Pet food', he: 'אוכל לחיות' }], pettoy: ['🎾', { en: 'Squeaky ball', he: 'כדור מצפצף' }] }[id];
        const icon = food?.icon || prize?.icon || other?.[0] || '📦';
        const name = food ? L(food.name) : prize ? L(prize.name) : other ? L(other[1]) : id;
        return h('div', { class: 'item' }, h('div', { class: 'item-icon' }, icon), h('div', { class: 'item-name' }, `${name} ×${n}`),
          food ? h('button', { class: 'btn small primary', onclick: () => { addItem(id, -1); changeNeeds(food); bus.emit('ate', { id }); toast(`${icon} ${t('yum')}`, 'good'); setPanelBody(render()); } }, t('use')) : null,
          id === 'toy' || id === 'balloon' ? h('button', { class: 'btn small', onclick: () => { changeNeeds({ fun: 6 }); ctx.wave(); } }, t('play')) : null);
      })));
      return body;
    };
    openPanel({ title: t('bag'), icon: '🎒', body: render() });
  }

  // --- pets ---
  function openPets() {
    const s = st();
    const render = () => {
      const body = h('div', {});
      if (!s.pets.length) { body.append(h('p', {}, t('no_pets')), h('button', { class: 'btn primary', onclick: () => { closePanel(); ctx.navigateToPlace('petshop'); } }, '🧭 ' + L(placeById.petshop.name))); return body; }
      for (const p of s.pets) {
        const def = PETS.find((x) => x.id === p.type);
        const ageDays = Math.floor((s.time.minutes - p.born) / 1440);
        p.stage = ageDays >= 6 ? 'adult' : ageDays >= 2 ? 'young' : 'baby';
        const active = s.activePet === p.id;
        const tricks = PET_TRICKS.filter((tr) => p.friendship >= tr.at);
        body.append(h('div', { class: `pet-card ${active ? 'on' : ''}` },
          h('div', { class: 'pet-icon' }, def.icon),
          h('div', { class: 'pet-info' }, h('b', {}, p.name), h('small', {}, `${t('stage_' + p.stage)} · ${ageDays} ${t('days')} · ${t('pers_' + (p.personality || 'playful'))}`),
            h('div', { class: 'mini-bars' }, h('span', {}, '❤️'), progress(Math.round(p.friendship), 100), h('span', {}, '🍖'), progress(Math.round(p.hunger), 100))),
          h('div', { class: 'pet-actions' },
            active ? h('button', { class: 'btn small', onclick: () => { s.activePet = null; markDirty(); bus.emit('petsChanged'); setPanelBody(render()); } }, t('stay_home')) : h('button', { class: 'btn small primary', onclick: () => { s.activePet = p.id; markDirty(); bus.emit('petsChanged'); setPanelBody(render()); } }, t('take_along')),
            h('button', { class: 'btn small', onclick: () => { if (!s.inventory.petfood) return toast(t('need_petfood'), 'bad'); addItem('petfood', -1); p.hunger = Math.min(100, p.hunger + 40); p.friendship = Math.min(100, p.friendship + 3); markDirty(); toast('🦴 ' + t('pet_fed'), 'good'); setPanelBody(render()); } }, '🦴 ' + t('feed')),
            h('button', { class: 'btn small', onclick: () => {
              const now = s.time.minutes; if (p.lastPlay && now - p.lastPlay < 60 && !s.inventory.pettoy) return toast(t('pet_tired'), 'bad');
              p.lastPlay = now; p.friendship = Math.min(100, p.friendship + (s.inventory.pettoy ? 8 : 5)); changeNeeds({ fun: 10 }); addXP(5); markDirty(); bus.emit('petPlay'); ctx.petTrick('spin'); toast('🎾 ' + t('pet_played'), 'good'); setPanelBody(render());
            } }, '🎾 ' + t('play')),
            ...tricks.map((tr) => h('button', { class: 'btn small ghost', onclick: () => { if (!active) return toast(t('take_along_first')); ctx.petTrick(tr.id); } }, '✨ ' + L(tr.name))))));
      }
      body.append(h('p', { class: 'hint' }, t('pet_hint')));
      return body;
    };
    openPanel({ title: t('pets'), icon: '🐾', body: render() });
  }

  // --- quests ---
  function openQuests() {
    bus.emit('questsOpened');
    const s = st();
    const render = (tb) => {
      const c = h('div', {});
      if (tb === 'quests') {
        if (!s.tutorialDone) {
          const step = TUTORIAL[s.quests.tutorial];
          c.append(h('div', { class: 'quest tut' }, h('b', {}, `🧭 ${t('tutorial')} ${s.quests.tutorial + 1}/${TUTORIAL.length}`), h('p', {}, t('tut_' + step.id)),
            h('div', { class: 'row' }, h('button', { class: 'btn small ghost', onclick: () => { s.quests.tutorialPaused = !s.quests.tutorialPaused; markDirty(); updateTut(); setPanelBody(render(tb)); } }, s.quests.tutorialPaused ? t('resume') : t('pause')),
              h('button', { class: 'btn small ghost', onclick: () => { s.tutorialDone = true; markDirty(); updateTut(); setPanelBody(render(tb)); } }, t('skip_tutorial')))));
        }
        c.append(h('h4', {}, '📅 ' + t('daily_quests')));
        for (const q of s.quests.daily?.list || []) {
          const def = DAILY_POOL.find((x) => x.id === q.id);
          c.append(h('div', { class: `quest ${q.done ? 'done' : ''}` }, h('b', {}, (q.done ? '✅ ' : '') + t('dq_' + q.id, { n: def.goal })), progress(Math.floor(q.progress), def.goal), h('small', {}, `🎁 ${def.reward} 💰 + 30 XP`)));
        }
        c.append(h('h4', {}, '🏛️ ' + t('city_tasks')));
        if (s.quests.city && !s.quests.city.done) { const def = CITY_TASKS.find((x) => x.id === s.quests.city.id); c.append(h('div', { class: 'quest' }, h('b', {}, t('city_' + def.id)), h('p', {}, t('city_' + def.id + '_d')), progress(s.quests.city.progress, def.goal))); }
        else c.append(h('p', { class: 'hint' }, t('get_city_task')), h('button', { class: 'btn small', onclick: () => { closePanel(); ctx.navigateToPlace('cityhall'); } }, '🧭 ' + L(placeById.cityhall.name)));
        c.append(h('h4', {}, '🔮 ' + t('mysteries')));
        const sec = s.quests.secret || 0;
        c.append(h('div', { class: `quest ${s.quests.secretDone ? 'done' : ''}` }, h('b', {}, (s.quests.secretDone ? '✅ ' : '') + t('secret_title')), h('p', {}, s.quests.secretDone ? t('secret_done') : t('secret_' + SECRET_STEPS[sec]))));
      } else if (tb === 'achievements') {
        c.append(h('div', { class: 'items' }, ACHIEVEMENTS.map((a) => { const got = (s.achievements || []).includes(a.id); return h('div', { class: `item ach ${got ? 'owned' : 'locked'}` }, h('div', { class: 'item-icon' }, got ? a.icon : '🔒'), h('div', { class: 'item-name' }, t('ach_' + a.id)), h('div', { class: 'item-sub' }, t('ach_' + a.id + '_d'))); })));
      } else {
        c.append(h('div', { class: 'stats-grid' },
          stat('⭐', t('level'), s.level), stat('💼', t('shifts_done'), s.stats.shifts), stat('🛍️', t('purchases'), s.stats.bought), stat('🚌', t('bus_rides'), s.stats.bus),
          stat('📸', t('photos'), s.stats.photos), stat('💬', t('talks'), s.stats.talks), stat('🚶', t('walked'), `${Math.round(s.stats.walked)} ${t('meters')}`), stat('🧭', t('discovered'), Object.keys(s.discovered).length)));
      }
      return h('div', {}, tabs([['quests', '🎯 ' + t('quests')], ['achievements', '🏆 ' + t('achievements')], ['stats', '📊 ' + t('stats')]], tb, (x) => setPanelBody(render(x))), c);
    };
    openPanel({ title: t('quests'), icon: '🎯', body: render('quests') });
  }
  const stat = (i, l, v) => h('div', { class: 'stat' }, h('span', {}, i), h('b', {}, v), h('small', {}, l));

  // --- tutorial card ---
  function updateTut() {
    const s = st();
    document.querySelectorAll('.tut-glow').forEach((x) => x.classList.remove('tut-glow'));
    if (s.tutorialDone || s.quests.tutorialPaused) { tut.classList.add('hidden'); return; }
    const step = TUTORIAL[s.quests.tutorial];
    if (!step) { tut.classList.add('hidden'); return; }
    tut.classList.remove('hidden');
    tut.innerHTML = '';
    tut.append(h('div', { class: 'tut-step' }, `🧭 ${t('tutorial')} ${s.quests.tutorial + 1}/${TUTORIAL.length}`), h('p', {}, t('tut_' + step.id)),
      h('div', { class: 'row' }, h('button', { class: 'link', onclick: () => { s.quests.tutorialPaused = true; markDirty(); updateTut(); toast(t('tut_paused_hint')); } }, t('pause')),
        h('button', { class: 'link', onclick: () => { s.tutorialDone = true; markDirty(); updateTut(); } }, t('skip_tutorial'))));
    if (step.hint && btnEls[step.hint]) btnEls[step.hint].b.classList.add('tut-glow');
    if (step.hint === 'joystick') document.getElementById('joystick')?.classList.add('tut-glow');
  }
  bus.on('questsChanged', updateTut);

  // --- per-frame refresh (throttled) ---
  let acc = 0;
  function update(dt, info) {
    acc += dt;
    if (acc < 0.2) return;
    acc = 0;
    const s = st(); const c = clock();
    const w = weatherFor(c.day);
    status.innerHTML = '';
    status.append(h('div', { class: 'pav' }, s.profile.avatar), h('div', { class: 'st-info' }, h('b', {}, s.profile.charName), h('div', { class: 'lvl' }, h('span', {}, `⭐ ${s.level}`), h('div', { class: 'xpbar' }, h('i', { style: { width: `${(s.xp / xpForLevel(s.level)) * 100}%` } })))),
      h('div', { class: 'needs' }, need('🍽️', s.needs.hunger, t('hunger')), need('⚡', s.needs.energy, t('energy')), need('🎉', s.needs.fun, t('fun'))));
    clockEl.innerHTML = '';
    clockEl.append(h('b', {}, fmtTime(c)), h('small', {}, `${t('wd_' + WEEKDAYS[c.weekday])} · ${t('day')} ${c.day} · ${t('season_' + SEASONS[c.season])}`), h('small', {}, `${c.hour >= 20 || c.hour < 6 ? (w === 'sunny' ? '🌙' : wIcon(w)) : wIcon(w)} ${t('w_' + w)} · ${temperature(c)}°C`));
    moneyEl.innerHTML = '';
    moneyEl.append(h('div', {}, `💰 ${Math.round(s.money).toLocaleString()}`), h('small', {}, `💳 ${Math.round(s.bank.checking).toLocaleString()}`));
    btnEls.btnVehicle.wrap.style.display = s.vehicles.length ? '' : 'none';
    btnEls.btnVehicle.b.classList.toggle('on', !!info.riding);
    // interact prompt
    if (info.prompt) { prompt.classList.remove('hidden'); prompt.textContent = `${touch ? '👆' : 'E'} · ${info.prompt}`; } else prompt.classList.add('hidden');
    // nav banner
    const nav = info.nav;
    if (nav.active && !info.indoor) {
      navBar.classList.remove('hidden');
      const np = nav.nextPoint || nav.target;
      const ang = Math.atan2(np.x - info.pos.x, np.z - info.pos.z);
      const rel = ang - info.camYaw - Math.PI;
      navBar.innerHTML = '';
      const label = nav.phase === 'toStop' ? `🚏 ${L(nav.target.stop.name)}` : nav.phase === 'atStop' ? `🚌 ${t('board_bus_to', { s: L(nav.target.toStop.name) })}` : nav.final.name;
      navBar.append(h('div', { class: 'nav-arrow', style: { transform: `rotate(${-rel}rad)` } }, '⬆'),
        h('div', { class: 'nav-text' }, h('b', {}, label), h('small', {}, nav.phase === 'atStop' ? t('open_citygo') : `${Math.round(nav.remaining)} ${t('meters')} · ≈ ${nav.etaMinutes()} ${t('min')} · ${t('mode_' + (nav.mode === 'car' ? 'vehicle' : nav.mode))}`)),
        nav.phase === 'atStop' ? h('button', { class: 'btn small primary', onclick: () => ctx.openPhone('citygo', nav.target.toStop.id) }, 'CityGo') : null,
        h('button', { class: 'nav-x', onclick: () => ctx.cancelNav(), title: t('cancel_nav') }, '✕'));
    } else navBar.classList.add('hidden');
  }
  const need = (icon, v, label) => h('div', { class: `need ${v < 25 ? 'low' : ''}`, title: label }, h('span', {}, icon), h('div', { class: 'nbar' }, h('i', { style: { width: `${v}%` } })));

  function applyHelp() { root.classList.toggle('no-help', !st().settings.help); }
  function relabel() { for (const { b, key } of Object.values(btnEls)) b.querySelector('.bl').textContent = t(key); updateTut(); }
  bus.on('lang', relabel);
  applyHelp(); updateTut();

  return { update, applyHelp, openQuests, openBag, openPets, updateTut, root };
}

// Guides for each system (reachable from settings / help)
export function openGuide() {
  const topics = ['move', 'map', 'phone', 'shops', 'money', 'transport', 'quests', 'jobs', 'pets', 'time', 'home', 'city'];
  const render = (sel) => h('div', { class: 'guide' }, h('div', { class: 'guide-list' }, topics.map((k) => h('button', { class: `pill ${sel === k ? 'on' : ''}`, onclick: () => setPanelBody(render(k)) }, t('g_' + k)))),
    h('div', { class: 'guide-text' }, h('h3', {}, t('g_' + sel)), h('p', {}, t('gt_' + sel))),
    h('button', { class: 'btn small', onclick: () => { const s = st(); s.tutorialDone = false; s.quests.tutorial = 0; s.quests.tutorialPaused = false; markDirty(); bus.emit('questsChanged'); closePanel(); toast(t('tut_restarted'), 'good'); } }, '🔁 ' + t('restart_tutorial')));
  openPanel({ title: t('guides'), icon: '📘', body: render('move') });
}
