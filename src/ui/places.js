// Interaction panels for every enterable place, the city board, fair stalls.
import { ceremonyOn, ceremonyName, filmDay } from '../game/citydays.js';
import { openTickets } from '../game/cinema.js';
import { filmById } from '../film/films.js';
import { h, openPanel, closePanel, toast, tabs, money, swatch, setPanelBody, icon } from './dom.js';
import { mountCreator } from './creator.js';
import { t, L } from '../core/i18n.js';
import { st, pay, priceNow, setShop, earn, addXP, changeNeeds, addItem, markDirty, addNews, canAfford } from '../core/state.js';
import { clock, isOpen, fmtTime } from '../core/time.js';
import { bus } from '../core/events.js';
import {
  FOOD_MENUS, GROCERIES, CLOTHES, clothById, SLOTS, SLOT_ICON, VEHICLES, VEHICLE_COLORS, PETS, PET_ITEMS, JOBS, JOB_RANKS, BOOKS, PROJECTS, FAIR_THEMES, FAIR_PRIZES, placeById,
} from '../world/data.js';
import { foodCatalog, groceryCatalog, dutyCatalog, openClothingShop, openDealer, openPetShop, buyFood } from './shops.js';
import { jobShift, bowling, arcade, arcadeCards } from './minigames.js';
import { CITY_TASKS, advanceSecret } from '../game/quests.js';
import { openApplication, shiftWindow, shiftPlan } from './jobs.js';
import { festWeek } from './festplay.js';
import { libraryDay } from '../game/classdata.js';
import { jobsAt, isHiring } from '../world/data.js';

export const rankOf = (jobId) => { const n = st().jobs.shifts[jobId] || 0; let r = JOB_RANKS[0]; for (const x of JOB_RANKS) if (n >= x.at) r = x; return r; };
const week = () => Math.floor((clock().day - 1) / 7);

function itemCard({ icon, name, price, sub, onBuy, owned, btn, disabled, tag }) {
  return h('div', { class: `item ${owned ? 'owned' : ''}` }, tag ? h('span', { class: 'tag' }, tag) : null,
    h('div', { class: 'item-icon' }, icon), h('div', { class: 'item-name' }, name), sub ? h('div', { class: 'item-sub' }, sub) : null,
    h('button', { class: 'btn small primary', disabled: disabled || owned, onclick: onBuy }, owned ? t('owned') : btn || (price ? `💰 ${price}` : t('free'))));
}
const needsText = (it) => [it.hunger ? `🍽️+${it.hunger}` : '', it.energy ? `⚡+${it.energy}` : '', it.fun ? `🎉+${it.fun}` : ''].filter(Boolean).join(' ');

const ROLE_TXT = {
  waiter: { en: 'Serve tables: hand out menus, take orders, bring the dishes and collect the bill.', he: 'מגישים לשולחנות: נותנים תפריט, לוקחים הזמנה, מביאים מנות וגובים חשבון.' },
  cook: { en: 'Work in the kitchen: build each dish from the ticket and ring the bell when it is ready.', he: 'עובדים במטבח: מרכיבים כל מנה לפי ההזמנה ומצלצלים בפעמון כשהיא מוכנה.' },
  seller: { en: 'Advise customers, find the right item and do the checkout with change.', he: 'מייעצים ללקוחות, מוצאים את הפריט המתאים ועושים חשבון ועודף בקופה.' },
  cashier: { en: 'Scan the shopping, add up the total and give the right change.', he: 'סורקים את הקניות, מחשבים את הסכום ונותנים עודף נכון.' },
};
export const SHIFT_HOURS = 2;
function jobSection(place, ctx) {
  const ids = jobsAt(place.id); if (!ids.length) return null;
  const s = st(), c = clock();
  const wrap = h('div', { class: 'job-wrap' });
  for (const jobId of ids) {
    const job = JOBS[jobId], mine = s.jobs.current === jobId, r = rankOf(jobId);
    const box = h('div', { class: `job-box ${mine ? 'mine' : ''}` }, h('h4', {}, icon('briefcase'), ' ', `${t('job')}: ${L(job.name)}`),
      job.role ? h('p', { class: 'hint' }, L(ROLE_TXT[job.role])) : null,
      h('p', { class: 'hint' }, `${t('base_pay')}: ${job.pay} · ${t('rank')}: ${L(r.name)} (x${r.mult}) · ${t('shifts_done')}: ${s.jobs.shifts[jobId] || 0}`),
      h('p', { class: 'staff-off' }, icon('gift'), ' ', L({ en: 'Staff get 20% off everything here', he: 'העובדים כאן מקבלים 20% הנחה על הכול' })));
    if (!mine) {
      const st0 = (s.jobs.applied || {})[jobId]?.status;
      if (s.jobs.current) {   // one job at a time: resign first
        const cur = JOBS[s.jobs.current];
        box.append(h('p', { class: 'job-closed' }, icon('briefcase'), ' ', L({ en: `You already work as ${cur.name.en} at ${placeById[cur.place].name.en}. To apply here, resign from that job first.`, he: `את/ה כבר עובד/ת כ${cur.name.he} ב${placeById[cur.place].name.he}. כדי להגיש כאן מועמדות צריך קודם להתפטר משם.` })));
        wrap.append(box); continue;
      }
      if (!isHiring(jobId, week()) && st0 !== 'offered') {
        box.append(h('p', { class: 'job-closed' }, icon('clock'), ' ', L({ en: 'No open position right now. Check again next week!', he: 'אין משרה פנויה כרגע. כדאי לבדוק שוב בשבוע הבא!' })));
        wrap.append(box); continue;
      }
      box.append(h('span', { class: 'job-open' }, L({ en: 'Now hiring', he: 'דרושים עכשיו' })));
      box.append(h('button', { class: 'btn primary', onclick: () => { closePanel(); openApplication({ ...place, job: jobId }, ctx); } }, icon('briefcase'), ' ', t('apply_job')));
      box.append(h('small', { class: 'hint' }, st0 === 'pending' ? L({ en: 'Your application is being reviewed…', he: 'המועמדות שלך בבדיקה…' }) : st0 === 'offered' ? L({ en: 'You have a job offer — open Messages on your phone', he: 'יש לך הצעת עבודה – פתחו את ההודעות בטלפון' }) : L({ en: 'Answer a short questionnaire; the reply arrives on your phone.', he: 'עונים על שאלון קצר, והתשובה מגיעה לטלפון.' })));
    } else {
      const win = shiftWindow(jobId, c), next = JOB_RANKS.find((x) => x.at > (s.jobs.shifts[jobId] || 0));
      if (next) box.append(h('p', { class: 'hint' }, t('next_rank', { r: L(next.name), n: next.at - (s.jobs.shifts[jobId] || 0) })));
      const tired = s.needs.energy < 20;
      box.append(h('button', { class: 'btn primary', disabled: !win.ok || tired || ctx.working?.(), onclick: () => { closePanel(); ctx.startShift(jobId); } },
        icon('clock'), ' ', L({ en: `Start a shift (${SHIFT_HOURS} hours)`, he: `התחלת משמרת (${SHIFT_HOURS} שעות)` })));
      box.append(h('small', { class: 'hint' }, (win.notStarted ? L({ en: 'Your job starts tomorrow. ', he: 'העבודה מתחילה מחר. ' }) : '') + win.text));
      if (tired) box.append(h('small', { class: 'hint' }, t('too_tired')));
      box.append(shiftPlan(jobId));
      if (r.at >= 25) box.append(h('p', { class: 'hint' }, t('manager_note')));
      // resign (two taps, so it never happens by mistake)
      let armed = false;
      const rb = h('button', { class: 'btn ghost small job-resign', onclick: () => {
        if (!armed) { armed = true; rb.textContent = L({ en: 'Tap again to resign', he: 'לחצו שוב כדי להתפטר' }); rb.classList.add('armed'); setTimeout(() => { if (rb.isConnected) { armed = false; rb.textContent = L({ en: 'Resign', he: 'התפטרות' }); rb.classList.remove('armed'); } }, 4000); return; }
        ctx.endShift?.(true);
        s.jobs.current = null; delete s.jobs.late; if (s.jobs.schedule) delete s.jobs.schedule[jobId]; if (s.jobs.applied?.[jobId]) s.jobs.applied[jobId].status = 'resigned';
        markDirty(); ctx.refreshAccess?.(); closePanel();
        toast(L({ en: `You resigned from ${job.name.en}. Good luck in your next job!`, he: `התפטרת מהתפקיד ${job.name.he}. בהצלחה בעבודה הבאה!` }), 'info', 5000);
        addNews({ key: 'quit' + jobId + c.day, icon: '👋', title: { en: `${s.profile.charName} left the team at ${place.name.en}`, he: `${s.profile.charName} עזב/ה את הצוות ב${place.name.he}` } });
      } }, L({ en: 'Resign', he: 'התפטרות' }));
      box.append(rb);
    }
    wrap.append(box);
  }
  return wrap;
}

export function openPlacePanel(place, tab = 'main', ctx) {
  const s = st();
  const title = L(place.name);
  const T = place.type;
  closePanel(); if (T !== 'cityhall') setShop(place.id);

  if (T === 'food') { openPanel({ title, icon: place.icon, wide: true, body: foodCatalog(place, place.menu, jobSection(place, ctx)) }); return; }
  if (T === 'duty') { openPanel({ title, icon: place.icon, wide: true, body: dutyCatalog(place) }); return; }
  if (T === 'grocery') { openPanel({ title, icon: place.icon, wide: true, body: groceryCatalog(place, jobSection(place, ctx)) }); return; }
  if (T === 'clothing') { if (tab === 'mirror') return openWardrobe(ctx, title); return openClothingShop(place, ctx, { footer: jobSection(place, ctx) }); }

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
        content.append(h('button', { class: 'btn primary', onclick: () => ctx.mayor.open() }, '🤝 ' + L({ en: 'Meet the mayor', he: 'פגישה עם ראש העיר' })));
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

  if (T === 'community') return ctx.classes.openDesk(tab);

  if (T === 'library') {
    const render = (tb) => {
      const c = h('div', {});
      if (tb === 'books') {
        const tales = s.classes?.tales || [];
        if (tales.length) c.append(h('h4', {}, L({ en: 'Books I wrote', he: 'ספרים שכתבתי' })), h('div', { class: 'cl-gallery' }, tales.map((b) => h('figure', { role: 'button', tabindex: '0', onclick: () => setPanelBody(h('div', { class: 'book' }, h('h3', {}, L(b.title)), h('img', { class: 'cl-art', src: b.img, alt: '' }), ...b.text.map((x) => h('p', {}, L(x))), h('button', { class: 'btn', onclick: () => setPanelBody(render('books')) }, t('back')))) }, h('img', { src: b.img, alt: '' }), h('figcaption', {}, L(b.title))))));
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
        c.append(ctx.classes.libraryWeek(() => setPanelBody(render('main'))), h('div', { class: 'quest' }, h('b', {}, '🎨 ' + t('workshop')), h('p', {}, t('workshop_d')),
          h('button', { class: 'btn small primary', disabled: !ok, onclick: () => ctx.classes.hire('cover') }, '💰 5'),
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
        h('button', { class: 'btn small primary', onclick: () => { if (!pay(10, t('checkup'))) return toast(t('no_money'), 'bad'); closePanel(); if (!ctx.clinic.start()) { changeNeeds({ energy: 60, hunger: 10 }); toast(t('feel_better'), 'good'); } } }, `💰 ${priceNow(10)}`)),
      jobSection(place, ctx)) });
    return;
  }

  if (T === 'pets') return tab === 'eggs' ? openPetShop(place, ctx, 'eggs') : openPetShop(place, ctx);

  if (T === 'school') return ctx.school.openDesk(tab === 'week' ? 'week' : 'today');

  if (T === 'cinema') {
    openPanel({ title, icon: 'film', wide: true, body: openTickets(tab === 'snacks' ? 'snacks' : 'films') });
    return;
  }

  if (T === 'bowling') {
    const render = (tb) => h('div', {}, tabs([['bowl', '🎳 ' + t('bowling')], ['arcade', '🕹️ ' + t('arcade')]], tb, (x) => setPanelBody(render(x))),
      tb === 'arcade'
        ? h('div', {}, h('p', {}, t('arcade_text')), arcadeCards(2, (id) => { if (!pay(2, t('arcade'))) return toast(t('no_money'), 'bad'); closePanel(); arcade((n) => { changeNeeds({ fun: n === null ? 5 : 15 }); if (n === null) return 0; const win = id === 'claw' ? 0 : Math.floor(n / 3); if (win) earn(win, 'arcade'); addXP(8); return win; }, id); }))
        : h('div', {}, h('p', {}, t('bowling_text')), h('button', { class: 'btn primary', onclick: () => { if (!pay(6, t('bowling'))) return toast(t('no_money'), 'bad'); closePanel(); bowling((score, prize) => { if (score === null) return changeNeeds({ fun: 8 }); if (prize) earn(prize, 'bowling_prize'); changeNeeds({ fun: 30 }); addXP(12 + Math.round(score / 10)); }); } }, '🎳 6')));
    openPanel({ title, icon: place.icon, body: render(tab === 'arcade' ? 'arcade' : 'bowl') });
    return;
  }

  if (T === 'hotel') {
    openPanel({ title, icon: place.icon, wide: true, body: h('div', {}, tab === 'rest' ? null : ctx.hotel.desk(),
      h('div', { class: 'quest' }, h('b', {}, '🛋️ ' + t('lobby_rest')), h('p', {}, t('lobby_rest_d')),
        h('button', { class: 'btn small primary', onclick: () => { if (!pay(15, t('lobby_rest'))) return toast(t('no_money'), 'bad'); closePanel(); ctx.rest(120, 45); } }, `💰 ${priceNow(15)}`)),
      jobSection(place, ctx)) });
    return;
  }

  if (T === 'dealer') return openDealer(place, ctx);

  if (T === 'home') {
    if (tab === 'wardrobe') return openWardrobe(ctx, t('wardrobe'));
    if (tab === 'decor') return openDecor(ctx);
    if (tab === 'pets') return ctx.openPets('eggs');
    openPanel({ title, icon: place.icon, body: h('div', {},
      h('div', { class: 'quest' }, h('b', {}, '😴 ' + t('sleep')), h('p', {}, t('sleep_d')), h('button', { class: 'btn small primary', onclick: () => { closePanel(); ctx.sleep(); } }, t('go_to_sleep'))),
      h('div', { class: 'quest' }, h('b', {}, '🛋️ ' + t('nap')), h('p', {}, t('nap_d')), h('button', { class: 'btn small', onclick: () => { closePanel(); ctx.rest(60, 25); } }, t('take_nap')))) });
  }
}

function slotIcon(slot) { return icon(SLOT_ICON[slot] || 'shirt'); }
export function progress(v, goal) { return h('div', { class: 'progress' }, h('i', { style: { width: `${Math.min(100, (v / goal) * 100)}%` } }), h('span', {}, `${v}/${goal}`)); }

export function openWardrobe(ctx, title) {
  const s = st();
  const host = h('div', { class: 'wardrobe' });
  let cr = null;
  openPanel({ title: title || t('wardrobe'), icon: 'hanger', wide: true, cls: 'creator-panel', body: host, onClose: () => { cr?.dispose(); ctx.refreshLook(); markDirty(); } });
  cr = mountCreator(host, s.look, { mode: 'game', onChange: (lk) => { s.look = lk; ctx.refreshLook(); markDirty(); } });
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
    onBuy: () => { if (!pay(d.price, d.name)) return toast(t('no_money'), 'bad'); s.homeDecor = { ...(s.homeDecor || {}), style: d.id, wall: d.wall, wallPattern: 'plain', floor: d.floor, floorKind: undefined, accent: d.accent, rug: d.rug }; markDirty(); addXP(15); closePanel(); ctx.rebuildHome(); toast(t('decor_done'), 'good'); },
  }))), h('p', { class: 'hint' }, t('decor_more')));
  openPanel({ title: t('home_design'), icon: '🛋️', body });
}

// first visit: a short illustrated walkthrough of what the bank does (cash, card, deposit/withdraw, savings + interest,
// transit card, VIP, history). Re-open any time with the "?" button in the bank.
const BANK_STEPS = [
  ['bank', 'bank_i1_t', 'bank_i1'], ['card', 'bank_i2_t', 'bank_i2'], ['arrowUp', 'bank_i3_t', 'bank_i3'],
  ['piggy', 'bank_i4_t', 'bank_i4'], ['bus', 'bank_i5_t', 'bank_i5'], ['crown', 'bank_i6_t', 'bank_i6'], ['receipt', 'bank_i7_t', 'bank_i7'],
];
function bankIntro(done) {
  let i = 0;
  const draw = () => {
    const [ic, tt, tx] = BANK_STEPS[i], last = i === BANK_STEPS.length - 1;
    return h('div', { class: 'bank-intro' },
      h('div', { class: 'bi-art' }, h('span', { class: 'bi-ic' }, icon(ic))),
      h('div', { class: 'bi-step' }, t('step_of', { a: i + 1, b: BANK_STEPS.length })),
      h('h3', {}, t(tt)), h('p', {}, t(tx)),
      i === 3 ? h('div', { class: 'bi-example' }, [0, 1, 7, 30].map((d) => h('div', {}, h('small', {}, t('bank_day_n', { n: d })), h('b', {}, money(Math.round(100 * Math.pow(1.02, d))))))) : null,
      h('div', { class: 'bi-dots' }, BANK_STEPS.map((_, k) => h('i', { class: k === i ? 'on' : '' }))),
      h('div', { class: 'row bi-nav' },
        i ? h('button', { class: 'btn ghost', onclick: () => { i--; setPanelBody(draw()); } }, t('back')) : h('button', { class: 'btn ghost', onclick: done }, t('skip')),
        h('button', { class: 'btn primary', onclick: () => { if (last) done(); else { i++; setPanelBody(draw()); } } }, last ? t('bank_start') : t('next'))));
  };
  openPanel({ title: t('bank_welcome'), icon: '🏦', body: draw() });
}
function openBank(atmOnly, title) {
  const s = st();
  if (!s.bankIntroSeen && !atmOnly) { s.bankIntroSeen = true; markDirty(); return bankIntro(() => openBank(atmOnly, title)); }
  const render = () => {
    const b = s.bank;
    const amounts = [10, 50, 100];
    const c = h('div', {},
      !atmOnly ? h('div', { class: 'row bank-help' }, h('button', { class: 'btn small ghost', onclick: () => bankIntro(() => openBank(atmOnly, title)) }, icon('help'), t('bank_how'))) : null,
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
const HIST = { salary: 'h_salary', tips: 'h_tips', quest: 'h_quest', daily_quest: 'h_quest', city_task: 'h_quest', level_up: 'h_level', lesson: 'h_lesson', secret: 'h_quest', interest: 'h_interest', arcade: 'h_prize', bowling_prize: 'h_prize', fair_prize: 'h_prize', gift: 'h_gift', party: 'h_party', VIP: 'vip_card' };
export { openBank };

export function mayorDecisions() {
  const s = st();
  const list = s.news.filter((n) => n.mayor).slice(0, 4);
  if (!list.length) list.push({ icon: '📢', title: { en: 'Welcome to Lumora!', he: 'ברוכים הבאים ללומורה!' }, body: { en: 'Help fund our city projects at City Hall: a Ferris wheel, a pier and plaza gardens.', he: 'עזרו לממן את הפרויקטים העירוניים בעירייה: גלגל ענק, מזח וגינות בכיכר.' } });
  return list;
}

// ----- City Board in the plaza -----
export function openBoard(ctx) {
  bus.emit('board');
  const s = st(); const c = clock();
  const render = (tb) => {
    const content = h('div', { class: 'board-list' });
    let items = [];
    if (tb === 'news') items = s.news.slice(0, 10);
    if (tb === 'events') items = upcomingEvents();
    if (tb === 'jobs') items = Object.entries(JOBS).filter(([id]) => isHiring(id, week())).map(([id, j]) => ({ icon: '💼', title: { en: `${j.name.en} wanted at ${placeById[j.place].name.en}`, he: `דרוש/ה ${j.name.he} ב${placeById[j.place].name.he}` }, body: { en: `Pay from ${j.pay}/shift. Hours ${j.hours[0]}:00–${j.hours[1] % 24}:00. Apply at the counter.`, he: `שכר מ-${j.pay} למשמרת. שעות ${j.hours[0]}:00–${j.hours[1] % 24}:00. מגישים מועמדות בדלפק.` }, place: j.place }));
    if (tb === 'mayor') { items = mayorDecisions(); content.append(h('button', { class: 'btn primary', onclick: () => ctx.mayor.open() }, '🤝 ' + L({ en: 'Meet the mayor', he: 'פגישה עם ראש העיר' }))); }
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
  const list = festWeek().map((e) => ({ icon: e.icon, title: { en: e.name, he: e.name }, body: { en: e.body, he: e.body }, when: e.d === 0 ? t('today') : t('in_days', { n: e.d }), d: e.d }));
  const lib = libraryDay(c.weekday);
  list.push({ icon: '📚', title: { en: `Library today: ${lib.name.en}`, he: `היום בספרייה: ${lib.name.he}` }, body: { en: 'A free activity on the library stage every day at 16:00.', he: 'פעילות חינם על במת הספרייה בכל יום ב־16:00.' }, when: t('daily'), d: 0.5 });
  for (const i of [0, 1, 2, 3]) { const e = filmDay(c.day + i); if (!e || (i > 1 && e.kind === 'shoot') || (!i && c.hour >= (e.kind === 'shoot' ? 17 : 23))) continue; const f = filmById(e.id), sh = e.kind === 'shoot'; list.push({ icon: '🎬', title: sh ? { en: `Filming day: ${f.name.en}`, he: `יום צילום: ${f.name.he}` } : { en: `Gala premiere: ${f.name.en}`, he: `בכורה חגיגית: ${f.name.he}` }, body: sh ? { en: 'From 10:00 to 17:00 a film crew works in the city. Talk to the director and play the lead!', he: 'בין 10:00 ל־17:00 צוות צילום עובד בעיר. מדברים עם הבמאית ומקבלים את התפקיד הראשי!' } : { en: 'At 19:00 next to Galaxy Cinema: red carpet, photographers and the first screening. Evening dress; the invitation is in your messages.', he: 'ב־19:00 ליד קולנוע גלקסי: שטיח אדום, צלמים והקרנה ראשונה. לבוש ערב, וההזמנה מחכה בהודעות.' }, when: i ? t('in_days', { n: i }) : t('today'), d: i }); }
  { const next = [0, 1].map((i) => ceremonyOn(c.day + i)).find((e) => e && !e.done); if (next) list.push({ icon: '🎀', title: ceremonyName(next), body: { en: 'At 15:00 the mayor holds a ceremony. Look for the gift on the map and help cut the ribbon.', he: 'ב־15:00 ראש העיר עורך טקס. מחפשים את סימן המתנה במפה ועוזרים לגזור את הסרט.' }, when: next.day === c.day ? t('today') : t('in_days', { n: 1 }), d: next.day - c.day }); }
  const seasonFest = [
    { icon: '🌸', title: { en: 'Spring Blossom Festival', he: 'פסטיבל פריחת האביב' } }, { icon: '🏖️', title: { en: 'Summer Beach Party', he: 'מסיבת חוף קיצית' } },
    { icon: '🍂', title: { en: 'Autumn Harvest Market', he: 'שוק הקציר הסתווי' } }, { icon: '❄️', title: { en: 'Winter Lights', he: 'אורות החורף' } },
  ][c.season];
  list.push({ ...seasonFest, body: { en: 'This season’s festival: the plaza fair gets a special seasonal theme and decorations.', he: 'הפסטיבל העונתי: יריד הכיכר מקבל נושא ועיצוב עונתי מיוחד.' }, when: t('this_season'), d: 6.5 });
  return list.sort((a, b) => a.d - b.d);
}
