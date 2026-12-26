// Main HUD: profile card, corner clock/weather card, money, minimap, icon dock, joystick (left) + action buttons (right),
// interaction prompt, navigation banner, bus ride / waiting cards, invitation cards, tutorial card and side panels.
import { miniPins } from '../game/eventmarks.js';
import { h, ui, openPanel, closePanel, toast, panelOpen, setPanelBody, tabs, icon, setText } from './dom.js';
import { t, L } from '../core/i18n.js';
import { st, xpForLevel, markDirty, changeNeeds, addItem, addXP } from '../core/state.js';
import { clock, fmtTime, weatherFor, temperature, SEASONS, WEEKDAYS } from '../core/time.js';
import { bus } from '../core/events.js';
import { input } from '../game/player.js';
import { openPets as openPetsUI } from './pets.js';
import { FOOD_MENUS, GROCERIES, DUTY, PET_ITEMS, PET_TRICKS, FAIR_PRIZES, placeById, homePlace, homeSpot, ROAD_LINES, BLOCKS, BLOCK_HALF, DISTRICTS, DISTRICT_GRID } from '../world/data.js';
import { TUTORIAL, DAILY_POOL, CITY_TASKS, SECRET_STEPS, ACHIEVEMENTS } from '../game/quests.js';
import { progress, openWardrobe } from './places.js';
import { stopById } from '../world/transit.js';
import { portrait } from '../world/character.js';
import { LAKE, POOLS } from '../world/terrain.js';
import { drawIcon } from './icons.js';

const ALL_FOOD = [...Object.values(FOOD_MENUS).flat(), ...GROCERIES, ...Object.values(DUTY).flat()];
export const weatherIcon = (w, night) => (night && (w === 'sunny' || w === 'cloudy') ? 'moon' : { sunny: 'sun', cloudy: 'cloudsun', rain: 'rain', storm: 'storm', snow: 'snow' }[w] || 'sun');

export function createHUD(ctx) {
  const root = h('div', { class: 'hud' });
  ui().append(root);
  const touch = matchMedia('(pointer: coarse)').matches;
  const s0 = st();

  // ---------- profile (top / start): big round avatar over a purple name plate ----------
  const avatarImg = h('img', { class: 'pav-img', alt: '' });
  const refreshAvatar = () => { try { avatarImg.src = portrait(st().look, '#e9dcff', 128); } catch { /* no webgl */ } };
  refreshAvatar(); bus.on('look', refreshAvatar);
  const nameEl = h('b', {}), lvlEl = h('span', { class: 'lvl-n' }), xpFill = h('i');
  const needEls = {};
  const needRow = h('div', { class: 'needs' }, [['hunger', 'food'], ['energy', 'bolt'], ['fun', 'smile']].map(([k, ic]) => { const fill = h('i'); const el = h('div', { class: 'need', title: t(k) }, icon(ic), h('div', { class: 'nbar' }, fill)); needEls[k] = { el, fill }; return el; }));
  const profile = h('button', { class: 'hud-profile', onclick: () => openQuests('stats') },
    h('span', { class: 'pav' }, avatarImg),
    h('div', { class: 'st-info' }, h('div', { class: 'pname' }, nameEl, icon('heart', 'ic-heart')), h('div', { class: 'lvl' }, icon('hStar'), h('span', {}, t('level')), lvlEl, h('div', { class: 'xpbar' }, xpFill)), needRow));
  const gear = h('button', { class: 'hud-round hud-gear', onclick: () => ctx.openPhone('settings'), title: t('app_settings'), 'aria-label': t('app_settings') }, icon('gear'));
  root.append(h('div', { class: 'hud-topstart' }, profile, gear));

  // ---------- top / end: clock pill, bank (gem) pill, cash (coin) pill, friends ----------
  const timeEl = h('b', { class: 'time' }), dayEl = h('small', {}), wIc = h('span', { class: 'w-ic' }), tempEl = h('span', { class: 'temp' });
  const clockCard = h('div', { class: 'hud-pill hud-clock', title: t('app_events') }, h('div', { class: 'clock-main' }, wIc, timeEl, tempEl), dayEl);
  clockCard.addEventListener('click', () => ctx.openPhone('events'));
  const moneyEl = h('span', { class: 'amt' }), bankEl = h('span', { class: 'amt' });
  const plus = () => h('span', { class: 'plus' }, icon('plus'));
  const bankCard = h('button', { class: 'hud-pill hud-cur hud-bank', onclick: () => ctx.openPhone('bank'), title: t('app_bank') }, icon('hGem', 'cur-ic'), bankEl, plus());
  const moneyCard = h('button', { class: 'hud-pill hud-cur hud-money', onclick: () => ctx.openPhone('bank'), title: t('app_bank') }, icon('hCoin', 'cur-ic'), moneyEl, plus());
  const topEnd = h('div', { class: 'hud-topend' }, bankCard, moneyCard);
  // ---------- tiles (end side, under the top bar): glossy icon tiles with labels ----------
  const tiles = h('div', { class: 'hud-tiles' });
  const mini = h('canvas', { class: 'minimap', width: 240, height: 240 });
  const miniWrap = h('button', { class: 'minimap-wrap', onclick: () => ctx.openMap(), title: t('map') }, mini, h('span', { class: 'mm-n' }, 'N'));
  const corner = h('div', { class: 'hud-corner' }, topEnd, h('div', { class: 'hud-under' }, miniWrap, tiles));
  root.append(corner);

  const btnEls = {};
  const mk = (id, ic, key, hot, fn, kind, label) => {
    const b = h('button', { class: kind === 'tile' ? 'tile-btn dock-btn' : 'hud-round dock-btn', id, onclick: fn, title: `${label || t(key)}${touch || !hot ? '' : ` (${hot})`}`, 'aria-label': label || t(key) }, icon(ic), h('small', { class: 'bl' }, label || t(key)));
    const q = h('button', { class: 'help-q', onclick: (e) => { e.stopPropagation(); helpPop(key, q); } }, '?');
    const wrap = h('div', { class: 'dock-wrap' }, b, q);
    if (id) btnEls[id] = { wrap, b, key, label };
    return wrap;
  };
  const friendsBtn = mk('btnFriends', 'users', 'friends', 'F', () => ctx.openPhone('contacts'), 'round');
  topEnd.append(friendsBtn, clockCard);   // the clock stays in the very corner
  tiles.append(
    mk('btnEvents', 'hGift', 'hud_events', '', () => ctx.openPhone('events'), 'tile'),
    mk('btnQuests', 'hQuest', 'quests', 'J', () => openQuests(), 'tile'),
    mk('btnRank', 'hTrophy', 'hud_ranking', '', () => openQuests('achievements'), 'tile'),
    mk('btnPhone', 'phone', 'phone', 'P', () => ctx.openPhone(), 'tile'),
    mk('btnLook', 'hanger', 'wardrobe', 'L', () => openWardrobe(ctx, t('wardrobe')), 'tile'),
    mk('btnPets', 'paw', 'pets', 'K', () => openPets(), 'tile'),
    mk('btnVehicle', 'bike', 'vehicle', 'V', () => ctx.toggleVehicle(), 'tile'));
  // ---------- bottom / start: bag, home, map ----------
  const dock = h('div', { class: 'hud-dock' },
    mk('btnBag', 'backpack', 'bag', 'B', () => openBag(), 'round'),
    mk('btnHome', 'home', 'home', 'H', () => (ctx.inOwnHome?.() ? ctx.openHomeDesign() : ctx.goHome()), 'round'),
    mk('btnMap', 'pin', 'map', 'M', () => ctx.openMap(), 'round'));
  root.append(dock);
  const hot = { KeyM: () => ctx.openMap(), KeyP: () => ctx.openPhone(), KeyB: () => openBag(), KeyL: () => openWardrobe(ctx, t('wardrobe')), KeyK: () => openPets(), KeyH: () => (ctx.inOwnHome?.() ? ctx.openHomeDesign() : ctx.goHome()), KeyJ: () => openQuests(), KeyF: () => ctx.openPhone('contacts'), KeyV: () => st().vehicles.length && ctx.toggleVehicle() };
  window.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
    if (e.code === 'Escape') { if (panelOpen()) closePanel(); return; }
    if (panelOpen()) return;
    hot[e.code]?.();
    if (e.code === 'KeyE' && !e.shiftKey) ctx.interact();
    if (e.code === 'KeyR') ctx.openPhone('camera');
    if (e.code === 'KeyG') ctx.dance();
    if (e.code === 'KeyX' && invite) invite.accept();
  });

  // ---------- interaction prompt (desktop: bottom, touch: above the action buttons) ----------
  const promptText = h('span', {});
  const prompt = h('button', { class: 'interact hidden', onclick: () => ctx.interact() }, h('span', { class: 'key' }, touch ? icon('tap') : 'E'), promptText);
  root.append(prompt);

  // ---------- nav banner ----------
  const navBar = h('div', { class: 'nav-banner hidden' });
  root.append(navBar);
  // ---------- tutorial card ----------
  const tut = h('div', { class: 'tut-card hidden' });
  root.append(tut);
  // ---------- bus ride / waiting card ----------
  const rideCard = h('div', { class: 'ride-panel hidden' });
  root.append(rideCard);
  // ---------- invitation card ----------
  const inviteBox = h('div', { class: 'invite-card hidden' });
  root.append(inviteBox);
  let invite = null;
  function showInvite(b, inv, onAccept, onDecline) {
    const close = () => { inviteBox.classList.add('hidden'); invite = null; };
    invite = { accept: () => { close(); onAccept(); }, decline: () => { close(); onDecline(); }, until: performance.now() + 20000 };
    inviteBox.innerHTML = '';
    inviteBox.append(h('img', { class: 'inv-pic', src: ctx.residents.portraitOf(b), alt: '' }),
      h('div', { class: 'inv-body' }, h('b', {}, b.username), h('p', {}, L(inv.text)),
        h('div', { class: 'row' }, h('button', { class: 'btn small primary', onclick: () => invite?.accept() }, icon('check'), t('accept_invite'), touch ? null : h('kbd', {}, 'X')),
          h('button', { class: 'btn small ghost', onclick: () => invite?.decline() }, t('maybe_later')))));
    inviteBox.classList.remove('hidden');
  }

  // ---------- controls: joystick (left, touch), round action buttons (right, every device) ----------
  const actions = h('div', { class: 'hud-actions' });
  let jumpBtn, runBtn, diveBtn, actBtn, danceBtn, chatBtn;
  const hold = (el, on, off) => { el.addEventListener('pointerdown', (e) => { e.preventDefault(); on(); el.classList.add('on'); }); const up = () => { off?.(); if (off) el.classList.remove('on'); }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('pointerleave', up); };
  if (touch) {
    const knob = h('div', { class: 'knob' });
    const joy = h('div', { class: 'joystick', id: 'joystick' }, h('i', { class: 'jarrows' }), knob);
    let id = null, cx = 0, cy = 0;
    const zone = h('div', { class: 'joy-zone' }, joy);
    zone.addEventListener('pointerdown', (e) => {
      id = e.pointerId; zone.setPointerCapture(id);
      const zr = zone.getBoundingClientRect();
      cx = e.clientX; cy = e.clientY;
      joy.style.left = `${cx - zr.left - 60}px`; joy.style.top = `${cy - zr.top - 60}px`; joy.classList.add('active');
      move(e);
    });
    const move = (e) => { if (e.pointerId !== id) return; let dx = e.clientX - cx, dy = e.clientY - cy; const d = Math.hypot(dx, dy), max = 52; if (d > max) { dx = (dx / d) * max; dy = (dy / d) * max; } knob.style.transform = `translate(${dx}px, ${dy}px)`; input.joy.x = dx / max; input.joy.y = dy / max; input.run = input.runLock || d > max * 1.6; };
    zone.addEventListener('pointermove', move);
    const end = (e) => { if (e.pointerId !== id) return; id = null; knob.style.transform = ''; input.joy.x = input.joy.y = 0; joy.classList.remove('active'); joy.style.left = ''; joy.style.top = ''; input.run = !!input.runLock; };
    zone.addEventListener('pointerup', end); zone.addEventListener('pointercancel', end);
    root.insertBefore(zone, root.firstChild);
  }
  actBtn = h('button', { class: 'act act-main hidden', 'aria-label': t('interact') }, icon('tap'));
  actBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); ctx.interact(); });
  jumpBtn = h('button', { class: 'act act-jump', 'aria-label': t('jump') }, icon('jump'));
  hold(jumpBtn, () => { input.jump = true; input.keys.add('Space'); }, () => input.keys.delete('Space'));
  runBtn = h('button', { class: 'act act-run', 'aria-label': t('run'), title: t('run') }, icon('run'));
  runBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); input.runLock = !input.runLock; input.run = input.runLock; runBtn.classList.toggle('on', input.runLock); });
  diveBtn = h('button', { class: 'act act-dive hidden', 'aria-label': t('dive') }, icon('dive'));
  hold(diveBtn, () => (input.dive = true), () => (input.dive = false));
  danceBtn = h('button', { class: 'act act-dance', 'aria-label': t('dance'), title: t('dance') }, icon('dance'));
  danceBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); ctx.dance(); });
  chatBtn = h('button', { class: 'act act-chat', 'aria-label': t('hud_chat'), title: t('hud_chat') }, icon('chat'));
  chatBtn.addEventListener('click', () => ctx.openPhone('social'));
  actions.append(actBtn, jumpBtn, runBtn, diveBtn, danceBtn, chatBtn);
  root.append(actions);

  function helpPop(key, anchor) {
    document.querySelectorAll('.help-pop').forEach((x) => x.remove());
    const r = anchor.getBoundingClientRect();
    const pop = h('div', { class: 'help-pop' }, h('b', {}, t(key)), h('p', {}, t('help_' + key)), h('button', { class: 'btn small', onclick: () => pop.remove() }, t('got_it')));
    ui().append(pop);
    const pw = 260, ph = pop.offsetHeight || 150;
    let x = r.left + r.width / 2 - pw / 2, y = r.top - ph - 10;
    if (y < 8) y = r.bottom + 10;
    x = Math.max(8, Math.min(innerWidth - pw - 8, x));
    pop.style.left = x + 'px'; pop.style.top = y + 'px';
  }

  // ---------- bag ----------
  function openBag() {
    const s = st();
    const render = () => {
      const inv = Object.entries(s.inventory).filter(([, n]) => n > 0);
      const body = h('div', {}, h('div', { class: 'row' }, h('button', { class: 'btn', onclick: () => { closePanel(); openWardrobe(ctx, t('wardrobe')); } }, icon('hanger'), t('change_clothes'))));
      if (!inv.length) body.append(h('p', { class: 'hint' }, t('bag_empty')));
      body.append(h('div', { class: 'items' }, inv.map(([id, n]) => {
        const food = ALL_FOOD.find((f) => f.id === id && !f.pet);
        const prize = id.startsWith('prize_') ? FAIR_PRIZES[+id.slice(6)] : null;
        const other = { balloon: ['🎈', { en: 'Balloon', he: 'בלון' }], bracelet: ['📿', { en: 'Friendship bracelet', he: 'צמיד חברות' }], toy: ['🪀', { en: 'Yo-yo', he: 'יו-יו' }], craft: ['🎨', { en: 'Craft kit', he: 'ערכת יצירה' }], petfood: ['🦴', { en: 'Pet food', he: 'אוכל לחיות' }], pettoy: ['🎾', { en: 'Squeaky ball', he: 'כדור מצפצף' }] }[id];
        const petIt = PET_ITEMS.find((x) => x.id === id);
        const ic = food?.icon || prize?.icon || petIt?.icon || other?.[0] || '📦';
        const name = food ? L(food.name) : prize ? L(prize.name) : petIt ? L(petIt.name) : other ? L(other[1]) : id;
        return h('div', { class: 'item' }, h('div', { class: 'item-icon' }, ic), h('div', { class: 'item-name' }, `${name} ×${n}`),
          food ? h('button', { class: 'btn small primary', onclick: () => { addItem(id, -1); changeNeeds(food); if (food.use) { ctx.wave(); toast(`${ic} ${food.use === 'smell' ? L({ en: 'Smells wonderful!', he: 'איזה ריח נהדר!' }) : L({ en: 'So much fun!', he: 'איזה כיף!' })}`, 'good'); } else { bus.emit('ate', { id }); toast(`${ic} ${t('yum')}`, 'good'); } setPanelBody(render()); } }, food.use === 'play' ? t('play') : t('use')) : null,
          id === 'toy' || id === 'balloon' ? h('button', { class: 'btn small', onclick: () => { changeNeeds({ fun: 6 }); ctx.wave(); } }, t('play')) : null);
      })));
      return body;
    };
    openPanel({ title: t('bag'), icon: 'backpack', body: render() });
  }

  // ---------- pets ----------
  function openPets(tab) { openPetsUI(ctx, tab); }

  // ---------- quests ----------
  function openQuests(first = 'quests') {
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
          stat('📸', t('photos'), s.stats.photos), stat('💬', t('talks'), s.stats.talks), stat('🚶', t('walked'), `${Math.round(s.stats.walked)} ${t('meters')}`), stat('🏊', t('swum'), `${Math.round(s.stats.swum || 0)} ${t('meters')}`),
          stat('🧭', t('discovered'), Object.keys(s.discovered).length), stat('👥', t('friends'), s.friends.length)));
      }
      return h('div', {}, tabs([['quests', '🎯 ' + t('quests')], ['achievements', '🏆 ' + t('achievements')], ['stats', '📊 ' + t('stats')]], tb, (x) => setPanelBody(render(x))), c);
    };
    openPanel({ title: t('quests'), icon: 'target', body: render(first) });
  }
  const stat = (i, l, v) => h('div', { class: 'stat' }, h('span', {}, i), h('b', {}, v), h('small', {}, l));

  // ---------- tutorial card ----------
  function updateTut() {
    const s = st();
    document.querySelectorAll('.tut-glow').forEach((x) => x.classList.remove('tut-glow'));
    if (s.tutorialDone || s.quests.tutorialPaused) { tut.classList.add('hidden'); return; }
    const step = TUTORIAL[s.quests.tutorial];
    if (!step) { tut.classList.add('hidden'); return; }
    tut.classList.remove('hidden');
    tut.innerHTML = '';
    // big, clear step card: only "got it / next" or "skip the tutorial"
    const n = s.quests.tutorial, last = n === TUTORIAL.length - 1;
    const TIC = { move: 'walk', home: 'home', map: 'map', nav: 'pin', board: 'clipboard', phone: 'phone', shop: 'food', bank: 'bank', bus: 'bus', quests: 'target', city: 'cityhall' };
    const next = () => { s.quests.tutProgress = 0; s.quests.tutorial++; if (s.quests.tutorial >= TUTORIAL.length) s.tutorialDone = true; markDirty(); updateTut(); };
    tut.append(h('div', { class: 'tut-box' },
      h('div', { class: 'tut-art' }, icon(TIC[step.id] || 'compass')),
      h('div', { class: 'tut-step' }, `${t('tutorial')} · ${t('step_of', { a: n + 1, b: TUTORIAL.length })}`),
      h('h3', {}, t('tutt_' + step.id)), h('p', {}, t('tut_' + step.id)),
      h('div', { class: 'bi-dots' }, TUTORIAL.map((_, k) => h('i', { class: k === n ? 'on' : '' }))),
      h('div', { class: 'row tut-actions' },
        h('button', { class: 'btn primary big', onclick: next }, last ? t('bank_start') : t('tut_got_it')),
        h('button', { class: 'btn ghost', onclick: () => { s.tutorialDone = true; markDirty(); updateTut(); } }, t('skip_tutorial')))));
    if (step.hint && btnEls[step.hint]) btnEls[step.hint].b.classList.add('tut-glow');
    if (step.hint === 'joystick') document.getElementById('joystick')?.classList.add('tut-glow');
  }
  bus.on('questsChanged', updateTut);

  // ---------- minimap (heading-up, around the player) ----------
  const MM = { scale: 1.15 };
  function drawMini(info) {
    const g = mini.getContext('2d'), W = 240, R = 120;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, W);
    g.save(); g.beginPath(); g.arc(R, R, R - 2, 0, 7); g.clip();
    g.fillStyle = '#a7dd90'; g.fillRect(0, 0, W, W);
    const p = info.pos; const k = MM.scale;
    g.translate(R, R); g.rotate(info.camYaw); g.scale(k, k); g.translate(-p.x, -p.z);
    if (ctx.regions?.current) { ctx.regions.drawMini(g); g.restore(); } else {
    // sea, sand, lake, blocks
    g.fillStyle = '#f3dea0'; g.fillRect(-400, 200, 680, 36);
    g.fillStyle = '#5cc8ea'; g.fillRect(-400, 232, 1500, 300); g.fillRect(276, 200, 900, 40); g.fillRect(690, -600, 500, 840);
    g.beginPath(); g.arc(LAKE.x, LAKE.z, LAKE.r, 0, 7); g.fill();
    BLOCKS.forEach((bz, r) => BLOCKS.forEach((bx, c) => { g.fillStyle = DISTRICTS[DISTRICT_GRID[r][c]].color; g.fillRect(bx - BLOCK_HALF, bz - BLOCK_HALF, BLOCK_HALF * 2, BLOCK_HALF * 2); }));
    g.fillStyle = '#f7e9c4'; g.beginPath(); g.arc(0, 0, 30, 0, 7); g.fill();
    g.fillStyle = '#6fd0f0'; for (const pl of POOLS) g.fillRect(pl.x - pl.w / 2, pl.z - pl.d / 2, pl.w, pl.d);
    g.beginPath(); g.arc(0, 0, 6.4, 0, 7); g.fill();
    if (ctx.embeds) ctx.embeds.draw(g, ctx.regions.mapImage);
    g.fillStyle = '#6b6f80';
    for (const v of ROAD_LINES) { g.fillRect(v - 6, -206, 12, 412); g.fillRect(-206, v - 6, 412, 12); } g.fillRect(206, 54, 61, 12); g.fillRect(206, -6, 61, 12);
    // nav path
    if (info.nav.active && info.nav.path.length > 1) { g.strokeStyle = '#7c5cff'; g.lineWidth = 5; g.lineJoin = 'round'; g.beginPath(); g.moveTo(p.x, p.z); for (const q of info.nav.path.slice(1)) g.lineTo(q.x, q.z); g.stroke(); }
    // buses
    for (const v of ctx.transit.buses()) { g.fillStyle = v.line.color; g.beginPath(); g.arc(v.pos.x, v.pos.z, 4.2, 0, 7); g.fill(); }
    // residents
    g.fillStyle = '#ffffff';
    for (const b of ctx.residents.list) if (!b.hidden && Math.abs(b.pos.x - p.x) < 120 && Math.abs(b.pos.z - p.z) < 120) { g.beginPath(); g.arc(b.pos.x, b.pos.z, 2.2, 0, 7); g.fill(); }
    // home + target
    const hm = ctx.regions?.current ? homePlace(st().profile.home) : homeSpot(st().profile.home); if (hm) { g.save(); g.translate(hm.pos[0], hm.pos[1]); g.rotate(-info.camYaw); g.scale(1 / k, 1 / k); g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, 12, 0, 7); g.fill(); drawIcon(g, 'home', 0, 0, 16, '#7c5cff', 2.4); g.restore(); }
    if (info.nav.active && info.nav.target) { const tg = info.nav.target; g.save(); g.translate(tg.x, tg.z); g.rotate(-info.camYaw); g.scale(1 / k, 1 / k); g.fillStyle = '#ff4d6d'; g.beginPath(); g.arc(0, 0, 11, 0, 7); g.fill(); drawIcon(g, 'flag', 0, 0, 14, '#fff', 2.4); g.restore(); }
    g.restore(); if (ctx.marks) miniPins(g, ctx.marks.list, p, info.camYaw, k, R, drawIcon); }
    arrow();
    // player arrow (always pointing where the character faces, relative to camera)
    function arrow() {
    g.save(); g.translate(R, R); g.rotate(Math.PI - (info.rot - info.camYaw));
    g.fillStyle = '#ff4d6d'; g.strokeStyle = '#fff'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(0, -13); g.lineTo(10, 10); g.lineTo(0, 5); g.lineTo(-10, 10); g.closePath(); g.fill(); g.stroke(); g.restore();
    g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 5; g.beginPath(); g.arc(R, R, R - 3, 0, 7); g.stroke();
    }
    // north marker position
    const nx = R + Math.sin(info.camYaw) * (R - 16), ny = R - Math.cos(info.camYaw) * (R - 16);
    const cw = miniWrap.clientWidth || 118; // translate in px: % would be relative to the marker itself
    miniWrap.querySelector('.mm-n').style.transform = `translate(${((nx / W) - 0.5) * cw}px, ${((ny / W) - 0.5) * cw}px)`;
  }

  // ---------- per-frame refresh (throttled) ----------
  let acc = 0, mmAcc = 0, lastRide = '';
  let homeMode = null;
  function update(dt, info) {
    acc += dt; mmAcc += dt;
    { // inside your own home the home button becomes the home-design button
      const m = ctx.inOwnHome?.() ? 1 : ctx.abroad?.() ? 2 : 0;
      if (m !== homeMode) {
        homeMode = m; const e = btnEls.btnHome, lbl = m === 1 ? L({ en: 'Design', he: 'עיצוב הבית' }) : m ? L({ en: 'My room', he: 'החדר שלי' }) : t('home');
        e.b.replaceChildren(icon(m === 1 ? 'sofa' : m ? 'bed' : 'home'), h('small', { class: 'bl' }, lbl));
        e.b.title = lbl; e.b.setAttribute('aria-label', lbl); e.b.classList.toggle('home-design', m === 1);
      }
    }
    if (mmAcc > 0.1 && !info.indoor) { mmAcc = 0; drawMini(info); }
    miniWrap.classList.toggle('hidden', !!info.indoor);
    // touch buttons react every frame
    {
      actBtn.classList.toggle('hidden', !touch || (!info.prompt && !info.ride));
      const swim = info.mode === 'swim' || info.mode === 'dive';
      diveBtn.classList.toggle('hidden', !swim);
      danceBtn.classList.toggle('hidden', swim || !!info.ride || info.indoor);
      jumpBtn.querySelector('svg')?.replaceWith(icon(swim ? 'arrowUp' : 'jump'));
    }
    root.classList.toggle('riding-bus', !!info.ride);
    if (invite && performance.now() > invite.until) invite.decline();
    if (acc < 0.2) return;
    acc = 0;
    const s = st(); const c = clock();
    const w = weatherFor(c.day); const night = c.hour >= 20 || c.hour < 6;
    nameEl.textContent = s.profile.charName; lvlEl.textContent = s.level; xpFill.style.width = `${Math.min(100, (s.xp / xpForLevel(s.level)) * 100)}%`;
    for (const k of ['hunger', 'energy', 'fun']) { const v = s.needs[k]; needEls[k].fill.style.width = `${v}%`; needEls[k].el.classList.toggle('low', v < 25); }
    timeEl.textContent = fmtTime(c);
    dayEl.textContent = `${t('wd_' + WEEKDAYS[c.weekday])} · ${t('day')} ${c.day} · ${t('season_' + SEASONS[c.season])}`;
    const wi = weatherIcon(w, night); if (wIc.dataset.n !== wi) { wIc.dataset.n = wi; wIc.innerHTML = ''; wIc.append(icon(wi)); wIc.title = t('w_' + w); }
    tempEl.textContent = `${temperature(c)}°C`;
    moneyEl.textContent = Math.round(s.money).toLocaleString(); bankEl.textContent = Math.round(s.bank.checking).toLocaleString();
    btnEls.btnVehicle.wrap.style.display = s.vehicles.length ? '' : 'none';
    btnEls.btnVehicle.b.classList.toggle('on', !!info.riding);
    // interact prompt
    if (info.prompt && (!info.ride || String(info.zoneKind).startsWith('bus'))) { prompt.classList.remove('hidden'); setText(promptText, info.prompt); } else prompt.classList.add('hidden');
    // ride / waiting card
    if (info.ride) {
      const r = info.ride, v = r.v, key = `${v.id}|${r.next}|${r.alight}|${r.atStop}|${s.settings.lang}`;
      rideCard.classList.remove('hidden');
      if (key !== lastRide) {
        lastRide = key; rideCard.innerHTML = '';
        const stops = v.route.stops.map((x) => x.id); const curI = stops.indexOf(r.next);
        const order = [...stops.slice(curI), ...stops.slice(0, curI)];
        rideCard.append(h('div', { class: 'ride-head' }, h('span', { class: 'line-badge', style: { background: v.line.color } }, v.line.id), h('div', {}, h('b', {}, L(v.line.dest)), h('small', {}, r.atStop ? `${t('at_stop')}: ${L(stopById[r.atStop].name)}` : `${t('next_stop')}: ${L(stopById[r.next].name)}`))),
          h('div', { class: 'ride-stops' }, order.map((sid, i) => h('button', { class: `rs ${sid === r.alight ? 'on' : ''}`, onclick: () => { ctx.setAlight(sid); lastRide = ''; } }, h('i', { style: { borderColor: v.line.color } }), h('span', {}, L(stopById[sid].name)), h('small', {}, i === 0 ? t('next') : `${ctx.transit.etaBus(v, sid)}'`)))),
          r.atStop ? h('button', { class: 'btn small primary', onclick: () => { ctx.exitBus(); lastRide = ''; } }, icon('door'), t('exit_bus'))
            : h('button', { class: 'btn small primary', onclick: () => { ctx.requestStop(); lastRide = ''; } }, icon('bell'), t('request_stop')));
      }
    } else if (info.waiting) {
      const wv = info.waiting, e = ctx.transit.eta(wv.line, wv.stop); const key = `w|${wv.line}|${e.min}`;
      rideCard.classList.remove('hidden');
      if (key !== lastRide) {
        lastRide = key; rideCard.innerHTML = '';
        const ln = ctx.transit.vehicles.find((x) => x.line?.id === wv.line)?.line;
        rideCard.append(h('div', { class: 'ride-head' }, h('span', { class: 'line-badge', style: { background: ln?.color } }, wv.line), h('div', {}, h('b', {}, t('waiting_for_line', { l: wv.line })), h('small', {}, e.min <= 0 ? t('bus_here') : t('bus_arrives_in', { n: e.min })))),
          h('button', { class: 'btn small ghost', onclick: () => { ctx.transit.state.waiting = null; } }, t('cancel')));
      }
    } else { rideCard.classList.add('hidden'); lastRide = ''; }
    // nav banner
    const nav = info.nav;
    if (nav.active && !info.indoor && !info.ride) {
      navBar.classList.remove('hidden');
      const np = nav.nextPoint || nav.target;
      const ang = Math.atan2(np.x - info.pos.x, np.z - info.pos.z);
      const rel = ang - info.camYaw - Math.PI;
      navBar.innerHTML = '';
      const label = nav.phase === 'toStop' ? `${L(nav.target.stop.name)}` : nav.phase === 'atStop' ? `${t('board_bus_to', { s: L(nav.target.toStop.name) })}` : nav.final.name;
      navBar.append(h('div', { class: 'nav-arrow', style: { transform: `rotate(${-rel}rad)` } }, icon('navArrow')),
        h('div', { class: 'nav-text' }, h('b', {}, label), h('small', {}, nav.phase === 'atStop' ? t('open_citygo') : `${Math.round(nav.remaining)} ${t('meters')} · ≈ ${nav.etaMinutes()} ${t('min')}`)),
        nav.phase === 'atStop' ? h('button', { class: 'btn small primary', onclick: () => ctx.openPhone('citygo', nav.target.toStop.id) }, icon('bus')) : null,
        h('button', { class: 'nav-x', onclick: () => ctx.cancelNav(), title: t('cancel_nav') }, icon('close')));
    } else navBar.classList.add('hidden');
  }

  function applyHelp() { root.classList.toggle('no-help', !st().settings.help); }
  function relabel() { for (const { b, key } of Object.values(btnEls)) b.querySelector('.bl').textContent = t(key); updateTut(); lastRide = ''; }
  bus.on('lang', relabel);
  applyHelp(); updateTut();
  void s0;
  return { update, applyHelp, openQuests, openBag, openPets, updateTut, root, showInvite };
}

// Guides for each system (reachable from settings / help)
export function openGuide() {
  const topics = ['move', 'swim', 'map', 'phone', 'shops', 'money', 'transport', 'friends', 'quests', 'jobs', 'pets', 'time', 'home', 'city'];
  const render = (sel) => h('div', { class: 'guide' }, h('div', { class: 'guide-list' }, topics.map((k) => h('button', { class: `pill ${sel === k ? 'on' : ''}`, onclick: () => setPanelBody(render(k)) }, t('g_' + k)))),
    h('div', { class: 'guide-text' }, h('h3', {}, t('g_' + sel)), h('p', {}, t('gt_' + sel))),
    h('button', { class: 'btn small', onclick: () => { const s = st(); s.tutorialDone = false; s.quests.tutorial = 0; s.quests.tutorialPaused = false; markDirty(); bus.emit('questsChanged'); closePanel(); toast(t('tut_restarted'), 'good'); } }, icon('refresh'), t('restart_tutorial')));
  openPanel({ title: t('guides'), icon: 'book', body: render('move') });
}
