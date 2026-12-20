// Interaction panels for every enterable place, the city board, fair stalls.
import { h, openPanel, closePanel, toast, tabs, money, swatch, setPanelBody } from './dom.js';
import { t, L } from '../core/i18n.js';
import { st, pay, earn, addXP, changeNeeds, addItem, markDirty, addNews, canAfford } from '../core/state.js';
import { clock, isOpen, fmtTime } from '../core/time.js';
import { bus } from '../core/events.js';
import {
  FOOD_MENUS, GROCERIES, CLOTHES, clothById, SLOTS, VEHICLES, VEHICLE_COLORS, PETS, PET_ITEMS, JOBS, JOB_RANKS, BOOKS, MOVIES, PROJECTS, FAIR_THEMES, FAIR_PRIZES, placeById,
} from '../world/data.js';
import { createPreview } from './preview.js';
import { jobShift, bowling, arcade, ringToss, lesson, movie } from './minigames.js';
import { CITY_TASKS, advanceSecret } from '../game/quests.js';

export const rankOf = (jobId) => { const n = st().jobs.shifts[jobId] || 0; let r = JOB_RANKS[0]; for (const x of JOB_RANKS) if (n >= x.at) r = x; return r; };
const week = () => Math.floor((clock().day - 1) / 7);

function itemCard({ icon, name, price, sub, onBuy, owned, btn, disabled, tag }) {
  return h('div', { class: `item ${owned ? 'owned' : ''}` }, tag ? h('span', { class: 'tag' }, tag) : null,
    h('div', { class: 'item-icon' }, icon), h('div', { class: 'item-name' }, name), sub ? h('div', { class: 'item-sub' }, sub) : null,
    h('button', { class: 'btn small primary', disabled: disabled || owned, onclick: onBuy }, owned ? t('owned') : btn || (price ? `💰 ${price}` : t('free'))));
}
const needsText = (it) => [it.hunger ? `🍽️+${it.hunger}` : '', it.energy ? `⚡+${it.energy}` : '', it.fun ? `🎉+${it.fun}` : ''].filter(Boolean).join(' ');
function buyFood(it, placeId) {
  if (!pay(it.price, L(it.name))) return toast(t('no_money'), 'bad');
  changeNeeds(it); addXP(3);
  bus.emit('ate', { id: it.id, place: placeId });
  toast(`${it.icon} ${t('yum')}`, 'good');
}

function jobSection(place, ctx) {
  const jobId = place.job; if (!jobId) return null;
  const job = JOBS[jobId]; const s = st();
  const mine = s.jobs.current === jobId;
  const r = rankOf(jobId);
  const c = clock();
  const inHours = c.hour >= job.hours[0] && c.hour < job.hours[1];
  const box = h('div', { class: 'job-box' }, h('h4', {}, `💼 ${t('job')}: ${L(job.name)}`),
    h('p', { class: 'hint' }, `${t('base_pay')}: ${job.pay} · ${t('rank')}: ${L(r.name)} (x${r.mult}) · ${t('shifts_done')}: ${s.jobs.shifts[jobId] || 0}`));
  if (!mine) {
    box.append(h('button', { class: 'btn', onclick: () => { const prev = s.jobs.current; s.jobs.current = jobId; markDirty(); toast(prev ? t('job_changed', { j: L(job.name) }) : t('hired', { j: L(job.name) }), 'good'); addNews({ key: 'hire' + jobId + c.day, icon: '💼', title: { en: `${s.profile.charName} joined the team at ${place.name.en}`, he: `${s.profile.charName} הצטרף/ה לצוות ב${place.name.he}` } }); openPlacePanel(place, 'main', ctx); } }, s.jobs.current ? t('switch_job') : t('apply_job')));
  } else {
    const next = JOB_RANKS.find((x) => x.at > (s.jobs.shifts[jobId] || 0));
    if (next) box.append(h('p', { class: 'hint' }, t('next_rank', { r: L(next.name), n: next.at - (s.jobs.shifts[jobId] || 0) })));
    const tired = s.needs.energy < 20;
    box.append(h('button', {
      class: 'btn primary', disabled: !inHours || tired, onclick: () => {
        jobShift(job, r.mult, ({ pay: salary, tips }) => {
          const before = rankOf(jobId);
          s.jobs.shifts[jobId] = (s.jobs.shifts[jobId] || 0) + 1; s.stats.shifts++;
          earn(salary, 'salary', true); earn(tips, 'tips');
          changeNeeds({ energy: -20, hunger: -10 }); addXP(25);
          bus.emit('shift', { job: jobId });
          const after = rankOf(jobId);
          if (after !== before) { toast(`🎉 ${t('promoted', { r: L(after.name) })}`, 'good', 4000); addNews({ key: 'promo' + jobId + after.at, icon: '🎉', title: { en: `${s.profile.charName} was promoted to ${after.name.en}!`, he: `${s.profile.charName} קודם/ה לתפקיד ${after.name.he}!` } }); }
        });
      },
    }, '▶ ' + t('work_shift')));
    if (!inHours) box.append(h('small', { class: 'hint' }, t('job_hours', { a: job.hours[0], b: job.hours[1] % 24 })));
    if (tired) box.append(h('small', { class: 'hint' }, t('too_tired')));
    if (r.at >= 25) box.append(h('p', { class: 'hint' }, '🏪 ' + t('manager_note')));
  }
  return box;
}

export function openPlacePanel(place, tab = 'main', ctx) {
  const s = st();
  const title = L(place.name);
  const T = place.type;

  if (T === 'food') {
    openPanel({ title, icon: place.icon, body: h('div', {},
      h('h4', {}, '🍽️ ' + t('menu')),
      h('div', { class: 'items' }, FOOD_MENUS[place.menu].map((it) => itemCard({ icon: it.icon, name: L(it.name), price: it.price, sub: needsText(it), btn: `💰 ${it.price}`, onBuy: () => buyFood(it, place.id) }))),
      h('div', { class: 'row' }, h('button', { class: 'btn small', onclick: () => { const it = FOOD_MENUS[place.menu][0]; if (pay(it.price, L(it.name))) { addItem(it.id); toast(t('takeaway_ok'), 'good'); } else toast(t('no_money'), 'bad'); } }, '🥡 ' + t('takeaway'))),
      jobSection(place, ctx)) });
    return;
  }

  if (T === 'grocery') {
    openPanel({ title, icon: place.icon, body: h('div', {},
      h('p', { class: 'hint' }, t('grocery_hint')),
      h('div', { class: 'items' }, GROCERIES.map((it) => itemCard({ icon: it.icon, name: L(it.name), price: it.price, sub: it.pet ? t('for_pets') : needsText(it), btn: `💰 ${it.price}`, onBuy: () => { if (!pay(it.price, L(it.name))) return toast(t('no_money'), 'bad'); addItem(it.id); toast(`${it.icon} ${t('added_bag')}`, 'good'); } }))),
      jobSection(place, ctx)) });
    return;
  }

  if (T === 'clothing') {
    if (tab === 'mirror') return openWardrobe(ctx, title);
    const items = CLOTHES.filter((c) => c.shop === place.catalog);
    const trend = items[week() % items.length];
    const view = h('div', { class: 'shop-preview' });
    const body = h('div', { class: 'shop' }, view, h('div', {},
      h('p', { class: 'trend' }, `🔥 ${t('trend_week')}: ${L(trend.name)} −20%`),
      h('div', { class: 'items' }, items.map((c) => {
        const price = c === trend ? Math.round(c.price * 0.8) : c.price;
        const owned = s.wardrobe.includes(c.id);
        const card = itemCard({ icon: h('span', { class: 'cloth-dot', style: { background: '#' + c.color.toString(16).padStart(6, '0') } }, slotIcon(c.slot)), name: L(c.name), price, owned, tag: c.rare ? '💎 ' + t('rare') : c === trend ? '🔥' : null,
          onBuy: () => { if (!pay(price, L(c.name))) return toast(t('no_money'), 'bad'); s.wardrobe.push(c.id); s.look[c.slot] = c.id; ctx.refreshLook(); prev.setLook(s.look); markDirty(); addXP(8); toast(t('bought_wearing'), 'good'); openPlacePanel(place, 'main', ctx); } });
        card.addEventListener('mouseenter', () => prev.setLook({ ...s.look, [c.slot]: c.id }));
        card.addEventListener('click', () => prev.setLook({ ...s.look, [c.slot]: c.id }));
        return card;
      })),
      h('p', { class: 'hint' }, t('try_on_hint'))));
    openPanel({ title, icon: place.icon, wide: true, body, onClose: () => prev.dispose() });
    const prev = createPreview(view, s.look, { w: 220, h: 280 });
    return;
  }

  if (T === 'bank') return openBank(tab === 'atm', title, place);

  if (T === 'cityhall') {
    const render = (tb) => {
      const content = h('div', {});
      if (tb === 'tasks') {
        const ct = s.quests.city;
        if (ct && !ct.done) {
          const def = CITY_TASKS.find((x) => x.id === ct.id);
          content.append(h('div', { class: 'quest' }, h('b', {}, t('city_' + def.id)), h('p', {}, t('city_' + def.id + '_d')), progress(ct.progress, def.goal),
            h('button', { class: 'btn small ghost', onclick: () => { s.quests.city = null; ctx.cityTaskChanged(); markDirty(); setPanelBody(render('tasks')); } }, t('abandon'))));
        } else {
          if (ct?.done) content.append(h('p', { class: 'good' }, '✅ ' + t('task_done_pick')));
          for (const def of CITY_TASKS) content.append(h('div', { class: 'quest' }, h('b', {}, t('city_' + def.id)), h('p', {}, t('city_' + def.id + '_d')), h('small', {}, `🎁 ${def.reward} 💰 + 50 XP`),
            h('button', { class: 'btn small primary', onclick: () => { s.quests.city = { id: def.id, progress: 0, done: false }; ctx.cityTaskChanged(); markDirty(); toast(t('task_accepted'), 'good'); setPanelBody(render('tasks')); } }, t('accept'))));
        }
      } else if (tb === 'mayor') {
        content.append(h('div', { class: 'mayor' }, h('div', { class: 'big' }, '🎩'), h('p', {}, t('mayor_hello', { n: s.profile.charName }))));
        const decisions = mayorDecisions();
        content.append(h('h4', {}, '📜 ' + t('mayor_decisions')), ...decisions.map((d) => h('div', { class: 'news-item' }, h('b', {}, d.icon + ' ' + L(d.title)), h('p', {}, L(d.body)))));
      } else if (tb === 'suggest') {
        const ta = h('textarea', { maxlength: 200, placeholder: t('suggest_ph') });
        content.append(h('p', {}, t('suggest_text')), ta, h('button', { class: 'btn primary', onclick: () => {
          if (ta.value.trim().length < 5) return toast(t('suggest_short'), 'bad');
          s.city.suggestions++; s.city.lastSuggestion = ta.value.trim().slice(0, 200); markDirty(); addXP(10);
          toast(t('suggest_thanks'), 'good'); ta.value = '';
          if (s.city.suggestions % 3 === 0) addNews({ key: 'sugg' + s.city.suggestions, icon: '💡', title: { en: 'The Mayor reviewed new residents’ ideas', he: 'ראש העיר עבר על רעיונות חדשים של תושבים' }, body: { en: 'Thank you for helping Lumora grow! Ideas are reviewed every week.', he: 'תודה שאתם עוזרים ללומורה לצמוח! הרעיונות נבדקים בכל שבוע.' } });
        } }, '📮 ' + t('send')), h('small', { class: 'hint' }, t('suggest_count', { n: s.city.suggestions })));
      } else if (tb === 'projects') {
        content.append(h('p', {}, t('projects_text')));
        for (const p of PROJECTS) {
          const val = s.city.projects[p.id];
          const done = val === true; const amt = done ? p.goal : val || 0;
          content.append(h('div', { class: 'quest' }, h('b', {}, `${p.icon} ${L(p.name)}`), h('p', {}, L(p.desc)), progress(amt, p.goal),
            done ? h('p', { class: 'good' }, '✅ ' + t('project_built')) : h('div', { class: 'row' }, [10, 50, 100].map((n) => h('button', { class: 'btn small', onclick: () => {
              const give = Math.min(n, p.goal - amt);
              if (!pay(give, L(p.name))) return toast(t('no_money'), 'bad');
              const nv = amt + give; addXP(Math.ceil(give / 5));
              if (nv >= p.goal) {
                s.city.projects[p.id] = true;
                addNews({ key: 'proj' + p.id, icon: p.icon, title: { en: `New in Lumora: ${p.name.en} is open!`, he: `חדש בלומורה: ${p.name.he} נפתח!` }, body: p.desc, mayor: true });
                toast(`🏗️ ${t('project_built')}: ${L(p.name)}`, 'good', 4000);
                ctx.projectsChanged();
              } else s.city.projects[p.id] = nv;
              markDirty(); setPanelBody(render('projects'));
            } }, `+${n}`)))));
        }
      }
      return h('div', {}, tabs([['tasks', '📋 ' + t('city_tasks')], ['mayor', '🎩 ' + t('mayor_office')], ['projects', '🏗️ ' + t('city_projects')], ['suggest', '💡 ' + t('suggestions')]], tb, (x) => setPanelBody(render(x))), content);
    };
    openPanel({ title, icon: place.icon, body: render(tab === 'main' ? 'tasks' : tab) });
    return;
  }

  if (T === 'library') {
    const render = (tb) => {
      const c = h('div', {});
      if (tb === 'books') {
        for (const b of BOOKS) {
          const read = s.study.booksRead.includes(b.id);
          c.append(h('div', { class: 'quest' }, h('b', {}, `${b.icon} ${L(b.name)}`), h('button', { class: 'btn small', onclick: () => {
            setPanelBody(h('div', { class: 'book' }, h('h3', {}, `${b.icon} ${L(b.name)}`), h('p', {}, L(b.text)), h('button', { class: 'btn', onclick: () => setPanelBody(render('books')) }, t('back'))));
            if (!read) { s.study.booksRead.push(b.id); addXP(15); s.study.points += 2; markDirty(); }
            changeNeeds({ fun: 5 });
            bus.emit('read', { id: b.id });
            if (b.hint) advanceSecret('readBook');
          } }, read ? '📖 ' + t('read_again') : '📖 ' + t('read'))));
        }
      } else if (tb === 'computer') {
        c.append(h('h4', {}, '🖥️ ' + t('city_stats')),
          h('ul', { class: 'stats' }, h('li', {}, `👥 ${t('residents')}: 1,${(200 + clock().day * 7) % 1000}`), h('li', {}, `🏗️ ${t('projects_done')}: ${Object.values(s.city.projects).filter((v) => v === true).length}/${PROJECTS.length}`),
            h('li', {}, `💡 ${t('suggestions')}: ${s.city.suggestions}`), h('li', {}, `🎓 ${t('study_points')}: ${s.study.points}`)));
        c.append(h('h4', {}, '📰 ' + t('news')), ...s.news.slice(0, 5).map((n) => h('div', { class: 'news-item' }, h('b', {}, `${n.icon} ${L(n.title)}`))));
      } else {
        const c2 = clock(); const ok = c2.hour >= 10 && c2.hour < 18;
        c.append(h('p', {}, t('library_main')), h('div', { class: 'quest' }, h('b', {}, '🎨 ' + t('workshop')), h('p', {}, t('workshop_d')),
          h('button', { class: 'btn small primary', disabled: !ok, onclick: () => { if (!pay(5, t('workshop'))) return toast(t('no_money'), 'bad'); changeNeeds({ fun: 25 }); addXP(20); s.study.points += 3; markDirty(); toast(t('workshop_done'), 'good'); } }, '💰 5'),
          ok ? null : h('small', { class: 'hint' }, t('workshop_hours'))));
      }
      return h('div', {}, tabs([['main', '📚 ' + t('library')], ['books', '📖 ' + t('books')], ['computer', '🖥️ ' + t('computers')]], tb, (x) => setPanelBody(render(x))), c);
    };
    openPanel({ title, icon: place.icon, body: render(tab) });
    return;
  }

  if (T === 'hospital') {
    openPanel({ title, icon: place.icon, body: h('div', {},
      h('div', { class: 'quest' }, h('b', {}, '🩺 ' + t('checkup')), h('p', {}, t('checkup_d')),
        h('button', { class: 'btn small primary', onclick: () => { if (!pay(10, t('checkup'))) return toast(t('no_money'), 'bad'); changeNeeds({ energy: 60, hunger: 10 }); toast(t('feel_better'), 'good'); } }, '💰 10')),
      jobSection(place, ctx)) });
    return;
  }

  if (T === 'pets') {
    const nameIn = h('input', { placeholder: t('pet_name'), maxlength: 12 });
    openPanel({ title, icon: place.icon, body: h('div', {},
      h('h4', {}, '🏠 ' + t('adopt')), nameIn,
      h('div', { class: 'items' }, PETS.filter((p) => !p.secret).map((p) => itemCard({ icon: p.icon, name: L(p.name), price: p.price, btn: `💰 ${p.price}`, onBuy: () => {
        const nm = nameIn.value.trim() || L(p.name);
        if (s.pets.length >= 4) return toast(t('too_many_pets'), 'bad');
        if (!pay(p.price, L(p.name))) return toast(t('no_money'), 'bad');
        const pet = { id: 'p' + Date.now(), type: p.id, name: nm.slice(0, 12), born: s.time.minutes, friendship: 10, hunger: 80, tricks: [], personality: ['playful', 'calm', 'curious', 'brave'][Math.floor(Math.random() * 4)] };
        s.pets.push(pet); s.activePet = pet.id; markDirty(); addXP(20);
        bus.emit('petsChanged'); toast(`${p.icon} ${t('adopted', { n: pet.name })}`, 'good'); closePanel();
      } }))),
      h('h4', {}, '🛒 ' + t('pet_supplies')),
      h('div', { class: 'items' }, PET_ITEMS.map((it) => itemCard({ icon: it.icon, name: L(it.name), price: it.price, btn: `💰 ${it.price}`, onBuy: () => { if (!pay(it.price, L(it.name))) return toast(t('no_money'), 'bad'); addItem(it.id); toast(t('added_bag'), 'good'); } })))) });
    return;
  }

  if (T === 'school') {
    const c = clock(); const ok = c.hour >= 8 && c.hour < 16;
    openPanel({ title, icon: place.icon, body: h('div', {},
      h('p', {}, t('school_text')), h('p', { class: 'hint' }, `🎓 ${t('study_points')}: ${s.study.points} · 📝 ${t('lessons_done')}: ${s.study.lessons}`),
      h('button', { class: 'btn primary', disabled: !ok, onclick: () => lesson((right) => { s.study.lessons++; s.study.points += right * 2; addXP(10 + right * 10); earn(right * 3, 'lesson'); changeNeeds({ energy: -8 }); markDirty(); bus.emit('lesson'); }) }, '📝 ' + t('join_lesson')),
      ok ? null : h('small', { class: 'hint' }, t('school_hours')),
      h('p', { class: 'hint' }, t('study_unlock'))) });
    return;
  }

  if (T === 'cinema') {
    openPanel({ title, icon: place.icon, body: h('div', {}, h('p', {}, t('cinema_text')),
      h('div', { class: 'items' }, MOVIES.map((m) => itemCard({ icon: m.icon, name: L(m.name), price: 8, btn: '🎟️ 8', onBuy: () => { if (!pay(8, L(m.name))) return toast(t('no_money'), 'bad'); movie(m, () => { changeNeeds({ fun: 40 }); addXP(15); }); } })))) });
    return;
  }

  if (T === 'bowling') {
    const render = (tb) => h('div', {}, tabs([['bowl', '🎳 ' + t('bowling')], ['arcade', '🕹️ ' + t('arcade')]], tb, (x) => setPanelBody(render(x))),
      tb === 'arcade'
        ? h('div', {}, h('p', {}, t('arcade_text')), h('button', { class: 'btn primary', onclick: () => { if (!pay(2, t('arcade'))) return toast(t('no_money'), 'bad'); arcade((hits) => { const win = Math.floor(hits / 3); if (win) earn(win, 'arcade'); changeNeeds({ fun: 15 }); addXP(8); }); } }, '🪙 2'))
        : h('div', {}, h('p', {}, t('bowling_text')), h('button', { class: 'btn primary', onclick: () => { if (!pay(6, t('bowling'))) return toast(t('no_money'), 'bad'); bowling((score) => { if (score >= 35) earn(15, 'bowling_prize'); changeNeeds({ fun: 30 }); addXP(12); }); } }, '🎳 6')));
    openPanel({ title, icon: place.icon, body: render(tab === 'arcade' ? 'arcade' : 'bowl') });
    return;
  }

  if (T === 'hotel') {
    openPanel({ title, icon: place.icon, body: h('div', {},
      h('div', { class: 'quest' }, h('b', {}, '🛋️ ' + t('lobby_rest')), h('p', {}, t('lobby_rest_d')),
        h('button', { class: 'btn small primary', onclick: () => { if (!pay(15, t('lobby_rest'))) return toast(t('no_money'), 'bad'); closePanel(); ctx.rest(120, 45); } }, '💰 15')),
      jobSection(place, ctx)) });
    return;
  }

  if (T === 'dealer') {
    let color = VEHICLE_COLORS[0];
    const render = () => h('div', {},
      h('p', {}, t('dealer_text')),
      h('div', { class: 'opt-row' }, h('label', {}, t('paint')), h('div', { class: 'opt-items' }, VEHICLE_COLORS.map((c) => swatch(c, c === color, () => { color = c; setPanelBody(render()); })))),
      h('div', { class: 'items' }, VEHICLES.map((v) => {
        const own = s.vehicles.find((x) => x.id === v.id);
        return itemCard({ icon: v.icon, name: L(v.name), price: v.price, sub: `⚡ x${v.speed}`, owned: !!own, btn: `💰 ${v.price.toLocaleString()}`, onBuy: () => {
          if (!pay(v.price, L(v.name))) return toast(t('no_money'), 'bad');
          s.vehicles.push({ id: v.id, color }); s.activeVehicle = v.id; markDirty(); addXP(30);
          toast(`${v.icon} ${t('vehicle_bought')}`, 'good', 4000); ctx.vehiclesChanged(); setPanelBody(render());
        } });
      })),
      s.vehicles.length ? h('div', {}, h('h4', {}, '🎨 ' + t('repaint')), h('p', { class: 'hint' }, t('repaint_d')),
        h('div', { class: 'row' }, s.vehicles.map((own) => h('button', { class: 'btn small', onclick: () => { if (!pay(40, t('repaint'))) return toast(t('no_money'), 'bad'); own.color = color; markDirty(); ctx.vehiclesChanged(); toast(t('repainted'), 'good'); } }, `${VEHICLES.find((v) => v.id === own.id).icon} 💰 40`)))) : null);
    openPanel({ title, icon: place.icon, body: render() });
    return;
  }

  if (T === 'home') {
    if (tab === 'wardrobe') return openWardrobe(ctx, t('wardrobe'));
    if (tab === 'decor') return openDecor(ctx);
    openPanel({ title, icon: place.icon, body: h('div', {},
      h('div', { class: 'quest' }, h('b', {}, '😴 ' + t('sleep')), h('p', {}, t('sleep_d')), h('button', { class: 'btn small primary', onclick: () => { closePanel(); ctx.sleep(); } }, t('go_to_sleep'))),
      h('div', { class: 'quest' }, h('b', {}, '🛋️ ' + t('nap')), h('p', {}, t('nap_d')), h('button', { class: 'btn small', onclick: () => { closePanel(); ctx.rest(60, 25); } }, t('take_nap')))) });
  }
}

function slotIcon(slot) { return { top: '👕', bottom: '👖', shoes: '👟', hat: '🧢', glasses: '🕶️', bag: '🎒', necklace: '📿' }[slot]; }
export function progress(v, goal) { return h('div', { class: 'progress' }, h('i', { style: { width: `${Math.min(100, (v / goal) * 100)}%` } }), h('span', {}, `${v}/${goal}`)); }

export function openWardrobe(ctx, title) {
  const s = st();
  const view = h('div', { class: 'shop-preview' });
  const side = h('div', {});
  const render = () => {
    side.innerHTML = '';
    for (const slot of SLOTS) {
      const owned = s.wardrobe.map((id) => clothById[id]).filter((c) => c && c.slot === slot);
      const optional = !['top', 'bottom', 'shoes'].includes(slot);
      if (!owned.length && !optional) continue;
      side.append(h('div', { class: 'opt-row' }, h('label', {}, `${slotIcon(slot)} ${t('slot_' + slot)}`), h('div', { class: 'opt-items' },
        optional ? h('button', { class: `pill ${!s.look[slot] ? 'on' : ''}`, onclick: () => { s.look[slot] = null; apply(); } }, t('none')) : null,
        owned.map((c) => h('button', { class: `pill ${s.look[slot] === c.id ? 'on' : ''}`, title: L(c.name), onclick: () => { s.look[slot] = c.id; apply(); } }, h('span', { class: 'dot', style: { background: '#' + c.color.toString(16).padStart(6, '0') } }), L(c.name))))));
    }
    side.append(h('h4', {}, '💾 ' + t('saved_looks')));
    side.append(h('div', { class: 'row' }, [0, 1, 2].map((i) => {
      const o = s.outfits[i];
      return h('div', { class: 'look-slot' }, h('b', {}, `${t('look')} ${i + 1}`),
        h('button', { class: 'btn small', onclick: () => { s.outfits[i] = Object.fromEntries(SLOTS.map((k) => [k, s.look[k]])); markDirty(); toast(t('look_saved'), 'good'); render(); } }, t('save')),
        o ? h('button', { class: 'btn small primary', onclick: () => { Object.assign(s.look, o); apply(); } }, t('wear')) : null);
    })));
  };
  const apply = () => { ctx.refreshLook(); prev.setLook(s.look); markDirty(); render(); };
  openPanel({ title, icon: '👗', wide: true, body: h('div', { class: 'shop' }, view, side), onClose: () => prev.dispose() });
  const prev = createPreview(view, s.look, { w: 220, h: 280 });
  render();
}

const DECOR_STYLES = [
  { id: 'beige', name: 'Beige Luxury', wall: 0xf3e9dc, floor: 0xd9c4a5, accent: 0xc8b6a6, rug: 0xe6d5b8, price: 80 },
  { id: 'pastel', name: 'Pastel', wall: 0xfde2f3, floor: 0xe7f6f2, accent: 0xb8c0ff, rug: 0xffd6a5, price: 60 },
  { id: 'modern', name: 'Modern', wall: 0xf1f3f5, floor: 0x495057, accent: 0x212529, rug: 0x74c0fc, price: 70 },
  { id: 'boho', name: 'Boho', wall: 0xfff3e0, floor: 0xc08552, accent: 0xb5651d, rug: 0xe07a5f, price: 60 },
];
function openDecor(ctx) {
  const s = st(); s.homeDecor = s.homeDecor || {};
  const body = h('div', {}, h('p', {}, t('decor_text')), h('div', { class: 'items' }, DECOR_STYLES.map((d) => itemCard({
    icon: h('span', { class: 'decor-sw' }, [d.wall, d.floor, d.accent, d.rug].map((c) => h('i', { style: { background: '#' + c.toString(16).padStart(6, '0') } }))),
    name: d.name, price: d.price, owned: s.homeDecor.style === d.id, btn: `💰 ${d.price}`,
    onBuy: () => { if (!pay(d.price, d.name)) return toast(t('no_money'), 'bad'); s.homeDecor = { style: d.id, wall: d.wall, floor: d.floor, accent: d.accent, rug: d.rug }; markDirty(); addXP(15); closePanel(); ctx.rebuildHome(); toast(t('decor_done'), 'good'); },
  }))), h('p', { class: 'hint' }, t('decor_more')));
  openPanel({ title: t('home_design'), icon: '🛋️', body });
}

function openBank(atmOnly, title) {
  const s = st();
  const render = () => {
    const b = s.bank;
    const amounts = [10, 50, 100];
    const c = h('div', {},
      h('div', { class: 'bank-cards' },
        h('div', { class: 'card-visual cash' }, h('small', {}, t('wallet')), h('b', {}, money(s.money))),
        h('div', { class: `card-visual ${b.vip ? 'vip' : ''}` }, h('small', {}, (b.vip ? '👑 VIP · ' : '') + t('checking')), h('b', {}, money(b.checking)), h('small', {}, '•••• ' + (1000 + (s.profile.username.length * 731) % 9000))),
        !atmOnly ? h('div', { class: 'card-visual save' }, h('small', {}, t('savings') + ' (+2%/' + t('day') + ')'), h('b', {}, money(b.savings))) : null,
        !atmOnly ? h('div', { class: 'card-visual transit' }, h('small', {}, '🚌 ' + t('transit_card')), h('b', {}, money(b.transit))) : null),
      h('h4', {}, t('deposit') + ' / ' + t('withdraw')),
      h('div', { class: 'row' }, amounts.map((n) => h('button', { class: 'btn small', onclick: () => move('money', 'checking', n) }, `⬆ ${n}`)), h('button', { class: 'btn small', onclick: () => move('money', 'checking', s.money) }, `⬆ ${t('all')}`)),
      h('div', { class: 'row' }, amounts.map((n) => h('button', { class: 'btn small', onclick: () => move('checking', 'money', n) }, `⬇ ${n}`))),
    );
    if (!atmOnly) {
      c.append(h('h4', {}, '🐷 ' + t('savings')),
        h('div', { class: 'row' }, amounts.map((n) => h('button', { class: 'btn small', onclick: () => move('checking', 'savings', n) }, `→ ${n}`)), amounts.map((n) => h('button', { class: 'btn small ghost', onclick: () => move('savings', 'checking', n) }, `← ${n}`))),
        h('h4', {}, '🚌 ' + t('top_up_transit')),
        h('div', { class: 'row' }, [10, 20, 50].map((n) => h('button', { class: 'btn small', onclick: () => move('checking', 'transit', n) }, `+${n}`))),
        h('h4', {}, '👑 ' + t('vip_card')),
        b.vip ? h('p', { class: 'good' }, t('vip_active')) : h('div', {}, h('p', { class: 'hint' }, t('vip_d')), h('button', { class: 'btn small primary', onclick: () => { if (b.checking < 500) return toast(t('no_money'), 'bad'); b.checking -= 500; b.vip = true; b.history.unshift({ t: s.time.minutes, a: -500, label: 'VIP', acc: 'card' }); markDirty(); toast('👑 ' + t('vip_active'), 'good'); setPanelBody(render()); } }, '💳 500')));
    }
    c.append(h('h4', {}, '🧾 ' + t('history')), h('div', { class: 'history' }, b.history.slice(0, 12).map((x) => h('div', { class: 'hrow' }, h('span', {}, x.label in HIST ? t(HIST[x.label]) : x.label), h('span', { class: x.a >= 0 ? 'good' : 'bad' }, (x.a >= 0 ? '+' : '') + x.a)))));
    return c;
  };
  const move = (from, to, n) => {
    const get = (k) => (k === 'money' ? s.money : s.bank[k]);
    const set = (k, v) => { if (k === 'money') s.money = v; else s.bank[k] = v; };
    n = Math.min(n, get(from));
    if (n <= 0) return toast(t('no_money'), 'bad');
    set(from, get(from) - n); set(to, get(to) + n); markDirty(); bus.emit('money', { amount: 0 });
    setPanelBody(render());
  };
  bus.emit('bankOpened');
  openPanel({ title, icon: atmOnly ? '🏧' : '🏦', body: render() });
}
const HIST = { salary: 'h_salary', tips: 'h_tips', quest: 'h_quest', daily_quest: 'h_quest', city_task: 'h_quest', level_up: 'h_level', lesson: 'h_lesson', secret: 'h_quest', interest: 'h_interest', arcade: 'h_prize', bowling_prize: 'h_prize', fair_prize: 'h_prize', VIP: 'vip_card' };
export { openBank };

export function mayorDecisions() {
  const s = st();
  const list = s.news.filter((n) => n.mayor).slice(0, 4);
  if (!list.length) list.push({ icon: '📢', title: { en: 'Welcome to Lumora!', he: 'ברוכים הבאים ללומורה!' }, body: { en: 'Help fund our city projects at City Hall: a Ferris wheel, a pier and plaza gardens.', he: 'עזרו לממן את הפרויקטים העירוניים בעירייה: גלגל ענק, מזח וגינות בכיכר.' } });
  return list;
}

// ----- City Board in the plaza -----
export function openBoard() {
  bus.emit('board');
  const s = st(); const c = clock();
  const render = (tb) => {
    const content = h('div', { class: 'board-list' });
    let items = [];
    if (tb === 'news') items = s.news.slice(0, 10);
    if (tb === 'events') items = upcomingEvents();
    if (tb === 'jobs') items = Object.entries(JOBS).map(([id, j]) => ({ icon: '💼', title: { en: `${j.name.en} wanted at ${placeById[j.place].name.en}`, he: `דרוש/ה ${j.name.he} ב${placeById[j.place].name.he}` }, body: { en: `Pay from ${j.pay}/shift. Hours ${j.hours[0]}:00–${j.hours[1] % 24}:00. Apply at the counter.`, he: `שכר מ-${j.pay} למשמרת. שעות ${j.hours[0]}:00–${j.hours[1] % 24}:00. מגישים מועמדות בדלפק.` }, place: j.place }));
    if (tb === 'mayor') items = mayorDecisions();
    if (!items.length) content.append(h('p', { class: 'hint' }, t('nothing_yet')));
    for (const it of items) {
      const el = h('button', { class: 'board-note', onclick: () => {
        setPanelBody(h('div', {}, h('h3', {}, `${it.icon} ${L(it.title)}`), it.body ? h('p', {}, L(it.body)) : null, it.when ? h('p', { class: 'hint' }, it.when) : null,
          h('button', { class: 'btn', onclick: () => setPanelBody(render(tb)) }, t('back'))));
      } }, h('span', { class: 'ni' }, it.icon), h('span', {}, L(it.title)));
      content.append(el);
    }
    return h('div', {}, tabs([['news', '📰 ' + t('news')], ['events', '🎪 ' + t('events')], ['jobs', '💼 ' + t('jobs')], ['mayor', '🎩 ' + t('mayor')]], tb, (x) => setPanelBody(render(x))), content);
  };
  openPanel({ title: t('city_board'), icon: '📋', body: render('news') });
  void c;
}

export function upcomingEvents() {
  const c = clock();
  const daysTo = (wd) => (wd - c.weekday + 7) % 7;
  const theme = FAIR_THEMES[Math.floor((c.day + daysTo(6) - 1) / 7) % FAIR_THEMES.length];
  const list = [
    { icon: '🎪', title: { en: `Saturday Fair – "${theme.en}"`, he: `יריד שבת – "${theme.he}"` }, body: { en: 'Food stalls, prize games and gifts in the Central Plaza, 10:00–20:00. Limited prizes every week!', he: 'דוכני אוכל, משחקי פרסים ומתנות בכיכר המרכזית, 10:00–20:00. פרסים מוגבלים בכל שבוע!' }, when: daysTo(6) === 0 ? t('today') : t('in_days', { n: daysTo(6) }), d: daysTo(6) },
    { icon: '🎤', title: { en: 'Friday Night Concert', he: 'הופעת שישי בערב' }, body: { en: 'Live music on the plaza stage, 19:00–22:00. Come and dance!', he: 'מוזיקה חיה על במת הכיכר, 19:00–22:00. בואו לרקוד!' }, when: daysTo(5) === 0 ? t('today') : t('in_days', { n: daysTo(5) }), d: daysTo(5) },
    { icon: '📚', title: { en: 'Library workshops', he: 'סדנאות בספרייה' }, body: { en: 'Creative workshops every day 10:00–18:00.', he: 'סדנאות יצירה בכל יום 10:00–18:00.' }, when: t('daily'), d: 0.5 },
  ];
  const seasonFest = [
    { icon: '🌸', title: { en: 'Spring Blossom Festival', he: 'פסטיבל פריחת האביב' } }, { icon: '🏖️', title: { en: 'Summer Beach Party', he: 'מסיבת חוף קיצית' } },
    { icon: '🍂', title: { en: 'Autumn Harvest Market', he: 'שוק הקציר הסתווי' } }, { icon: '❄️', title: { en: 'Winter Lights', he: 'אורות החורף' } },
  ][c.season];
  list.push({ ...seasonFest, body: { en: 'This season’s festival: the plaza fair gets a special seasonal theme and decorations.', he: 'הפסטיבל העונתי: יריד הכיכר מקבל נושא ועיצוב עונתי מיוחד.' }, when: t('this_season'), d: 6.5 });
  return list.sort((a, b) => a.d - b.d);
}

// ----- Saturday fair stalls -----
export function openStall(kind) {
  const s = st(); const c = clock();
  const theme = FAIR_THEMES[Math.floor((c.day - 1) / 7) % FAIR_THEMES.length];
  if (kind === 'fair_food') {
    openPanel({ title: t('fair_food'), icon: '🍿', body: h('div', {}, h('p', { class: 'trend' }, `🎪 ${L(theme)}`),
      h('div', { class: 'items' }, FOOD_MENUS.fair.map((it) => itemCard({ icon: it.icon, name: L(it.name), price: it.price, sub: needsText(it), btn: `💰 ${it.price}`, onBuy: () => buyFood(it, 'fair') })))) });
  } else if (kind === 'fair_game') {
    const prizeIdx = Math.floor((c.day - 1) / 7) % FAIR_PRIZES.length;
    const prize = FAIR_PRIZES[prizeIdx];
    openPanel({ title: t('ring_toss'), icon: '🎯', body: h('div', {}, h('p', {}, t('toss_text')), h('p', { class: 'trend' }, `🎁 ${t('weekly_prize')}: ${prize.icon} ${L(prize.name)}`),
      h('button', { class: 'btn primary', onclick: () => {
        if (!pay(3, t('ring_toss'))) return toast(t('no_money'), 'bad');
        ringToss((hits) => {
          changeNeeds({ fun: 15 }); addXP(8);
          if (hits >= 2) {
            if (prize.cloth && !s.wardrobe.includes(prize.cloth)) { s.wardrobe.push(prize.cloth); toast(`${prize.icon} ${t('won_cloth')}`, 'good', 4000); }
            else { s.fair.prizes.push(prize.icon); addItem('prize_' + prizeIdx); toast(`${prize.icon} ${t('won_prize')}`, 'good'); }
            markDirty();
          } else if (hits === 1) earn(3, 'fair_prize');
        });
      } }, '🎯 3')) });
  } else {
    const gifts = [
      { id: 'balloon', icon: '🎈', price: 2, name: { en: 'Balloon', he: 'בלון' } }, { id: 'bracelet', icon: '📿', price: 6, name: { en: 'Friendship bracelet', he: 'צמיד חברות' } },
      { id: 'toy', icon: '🪀', price: 4, name: { en: 'Yo-yo', he: 'יו-יו' } }, { id: 'craft', icon: '🎨', price: 5, name: { en: 'Craft kit', he: 'ערכת יצירה' } },
    ];
    openPanel({ title: t('fair_gifts'), icon: '🎁', body: h('div', {}, h('p', { class: 'trend' }, `🎪 ${L(theme)}`),
      h('div', { class: 'items' }, gifts.map((it) => itemCard({ icon: it.icon, name: L(it.name), price: it.price, btn: `💰 ${it.price}`, onBuy: () => { if (!pay(it.price, L(it.name))) return toast(t('no_money'), 'bad'); addItem(it.id); if (it.id === 'craft') changeNeeds({ fun: 20 }); toast(t('added_bag'), 'good'); } })))) });
  }
  void canAfford; void fmtTime; void isOpen;
}
