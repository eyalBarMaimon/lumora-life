// The character's phone: CityGo, Map, Social, Camera, News, Events, Bank, Contacts, Settings.
import { endVisit } from '../core/visit.js';
import { openInvite } from './hangout.js';
import { setMusic, setMusicVolume } from '../core/music.js';
import { h, openPanel, closePanel, toast, setPanelBody, money, tabs, icon as svg } from './dom.js';
import { t, L, setLang, getLang } from '../core/i18n.js';
import { st, markDirty, saveNow, pay } from '../core/state.js';
import { clock, fmtTime, weatherFor, temperature, SEASONS, WEEKDAYS } from '../core/time.js';
import { api } from '../core/api.js';
import { bus } from '../core/events.js';
import { BUS_STOPS, BUS_LINES, BUS_FARE, placeById } from '../world/data.js';
import { BRANDS, openClothingShop, openPetShop, openDealer, groceryCatalog } from './shops.js';
import { openBank, upcomingEvents } from './places.js';
import { inboxView, renderMessage, unreadCount } from './jobs.js';

import { stopById, linesAt } from '../world/transit.js';
import { avatarEl } from './social.js';
import { openResident } from './social.js';
export { linesAt };
// minutes until the next bus of a line reaches a stop (live, from the real buses)
export function nextArrival(line, stopId, ctx) { const tr = ctx?.transit || window.__lumora?.transit; return tr ? tr.eta(line.id, stopId).min : 5; }

const APPS = [
  ['citygo', 'bus', 'CityGo', '#2b7fff'], ['map', 'map', 'app_map', '#21b573'], ['social', 'heart', 'app_social', '#ff4d8d'], ['camera', 'camera', 'app_camera', '#444b5a'],
  ['news', 'news', 'app_news', '#ff8a3d'], ['events', 'tent', 'app_events', '#a855f7'], ['bank', 'card', 'app_bank', '#0ea5a4'], ['contacts', 'users', 'app_contacts', '#f59e0b'], ['mail', 'mail', 'app_mail', '#22c55e'],
  ['shop', 'cart', 'app_shop', '#ff4fa3'], ['pets', 'paw', 'pets', '#ff8a3d'], ['passport', 'globe', 'app_passport', '#4b2fc4'], ['online', 'users', 'app_online', '#2fbf7a'], ['settings', 'gear', 'app_settings', '#6b7280'],
];

export function openPhone(ctx, app = null, arg = null) {
  bus.emit('phoneOpened');
  const s = st();
  const screen = h('div', { class: 'phone-screen' });
  const frame = h('div', { class: 'phone' }, h('div', { class: 'phone-notch' }), screen, h('button', { class: 'phone-home', onclick: () => home() }));
  openPanel({ title: t('phone'), icon: 'phone', body: frame, cls: 'phone-panel' });

  function statusBar() {
    const c = clock();
    return h('div', { class: 'status' }, h('span', {}, fmtTime(c)), h('span', {}, svg(wIconName(weatherFor(c.day))), ` ${temperature(c)}°C`), h('span', {}, money(s.money)));
  }
  function show(title, ...content) {
    screen.innerHTML = '';
    screen.append(statusBar(), h('div', { class: 'app-head' }, h('button', { class: 'back', onclick: home }, getLang() === 'he' ? '›' : '‹'), h('b', {}, title)), h('div', { class: 'app-body' }, ...content));
  }
  function home() {
    screen.innerHTML = '';
    const c = clock();
    screen.append(statusBar(),
      h('div', { class: 'phone-clock' }, h('b', {}, fmtTime(c)), h('small', {}, `${t('wd_' + WEEKDAYS[c.weekday])} · ${t('day')} ${c.day} · ${t('season_' + SEASONS[c.season])}`)),
      h('div', { class: 'app-grid' }, APPS.map(([id, icon, label, color]) => h('button', { class: 'app', onclick: () => openApp(id) }, h('span', { class: 'app-icon', style: { background: color } }, svg(icon), id === 'mail' && unreadCount() ? h('i', { class: 'app-badge' }, String(unreadCount())) : null), h('small', {}, label === 'CityGo' ? 'CityGo' : t(label))))));
  }
  function openApp(id, a) {
    if (id === 'map') { closePanel(); ctx.openMap(); return; }
    if (id === 'bank') { closePanel(); openBank(false, t('app_bank')); return; }
    if (id === 'online') { closePanel(); ctx.online.open(); return; }
    if (id === 'passport') { closePanel(); import('../game/tickets.js').then((m) => m.openPassport()); return; }
    if (id === 'pets') { closePanel(); ctx.openPets(); return; }
    ({ citygo, social, camera, news, events, contacts, settings, shop, mail })[id](a);
  }

  // ---------- Messages: job offers and replies ----------
  function mail(m) {
    const open = (x) => show(L({ en: 'Messages', he: 'הודעות' }), renderMessage(x, ctx, () => mail()));
    if (m) return open(m);
    show(L({ en: 'Messages', he: 'הודעות' }), inboxView(ctx, open));
  }
  // ---------- CityGo (live) ----------
  function citygo(dest) {
    const tr = ctx.transit;
    const here = ctx.atStop();
    s.favStops = s.favStops || [];
    let tb = here ? 'board' : 'map';
    let timer = null;
    const rerender = () => { if (!document.body.contains(screen)) { clearInterval(timer); return; } show('CityGo', render()); };
    const badge = (line) => h('span', { class: 'line-badge', style: { background: line.color } }, line.id);
    const render = () => {
      const body = h('div', {});
      body.append(h('div', { class: 'transit-card' }, svg('card'), ' ', t('transit_card'), ': ', h('b', {}, money(s.bank.transit)), h('small', {}, ` · ${t('fare')} ${BUS_FARE}`)));
      body.append(tabs([['board', t('at_stop')], ['map', t('lines_map')], ['lines', t('lines')], ['plan', t('plan_route')]], tb, (x) => { tb = x; rerender(); }));
      if (tb === 'board') {
        if (!here) body.append(h('p', { class: 'hint' }, t('go_to_stop')), h('button', { class: 'btn small primary', onclick: () => { closePanel(); ctx.navigateToNearestStop(); } }, svg('compass'), t('nearest_stop')));
        else {
          body.append(h('h4', {}, svg('stop'), ' ', L(here.name)));
          const w = tr.state.waiting;
          for (const a of tr.arrivals(here.id)) {
            const line = a.line;
            const card = h('div', { class: 'arr-card' }, h('div', { class: 'line-row' }, badge(line), h('b', {}, L(line.dest)), h('span', { class: `eta ${a.min <= 0 ? 'now' : ''}` }, a.min <= 0 ? t('bus_here') : `${a.min} ${t('min')}`)));
            const others = line.stops.filter((x) => x !== here.id);
            card.append(h('div', { class: 'dest-list' }, others.map((sid) => h('button', { class: `pill ${dest === sid || w?.dest === sid ? 'on' : ''}`, onclick: () => { closePanel(); ctx.waitForBus(here.id, line.id, sid); } }, `${s.favStops.includes(sid) ? '⭐ ' : ''}${L(stopById[sid].name)}`))));
            card.append(h('button', { class: 'btn small primary', onclick: () => { closePanel(); ctx.waitForBus(here.id, line.id, null); } }, svg('bus'), t('wait_board')));
            body.append(card);
          }
          body.append(h('p', { class: 'hint' }, t('board_hint')));
        }
      } else if (tb === 'map') {
        body.append(lineMap(tr, here?.id, (sid) => { const st2 = stopById[sid]; closePanel(); ctx.navigate({ x: st2.pos[0], z: st2.pos[1], name: L(st2.name) }, 'walk'); }));
        body.append(h('div', { class: 'legend' }, BUS_LINES.map((l) => h('span', {}, badge(l), ' ', L(l.dest)))));
      } else if (tb === 'lines') {
        for (const line of BUS_LINES) {
          body.append(h('div', { class: 'line-map' }, h('div', { class: 'line-title' }, badge(line), h('b', {}, L(line.dest)), h('small', {}, `${tr.buses().filter((v) => v.line.id === line.id).length} ${t('buses_on_line')}`)),
            h('div', { class: 'line-stops', style: { '--c': line.color } }, line.stops.map((sid) => { const e = tr.eta(line.id, sid).min; return h('div', { class: 'ls' }, h('i'), h('span', {}, L(stopById[sid].name)), h('small', {}, e <= 0 ? t('bus_here') : `${e} ${t('min')}`),
              h('button', { class: 'fav', onclick: () => { const i = s.favStops.indexOf(sid); if (i >= 0) s.favStops.splice(i, 1); else s.favStops.push(sid); markDirty(); rerender(); } }, s.favStops.includes(sid) ? '⭐' : svg('star'))); }))));
        }
      } else {
        const sel = (v) => h('select', {}, BUS_STOPS.map((st2) => h('option', { value: st2.id, selected: st2.id === v ? true : null }, L(st2.name))));
        const from = sel(here?.id || ctx.nearestStopId()), to = sel(dest || 'st_beach');
        const out = h('div', {});
        body.append(h('label', {}, t('from')), from, h('label', {}, t('to')), to, h('button', { class: 'btn small primary', onclick: () => {
          out.innerHTML = '';
          const a = from.value, b = to.value;
          if (a === b) { out.append(h('p', {}, t('same_stop'))); return; }
          const direct = BUS_LINES.filter((l) => l.stops.includes(a) && l.stops.includes(b));
          if (direct.length) for (const line of direct) { const e = tr.eta(line.id, a).min; out.append(h('p', {}, badge(line), ` ${t('direct_line')} · ${t('next_bus')}: ${e <= 0 ? t('bus_here') : e + ' ' + t('min')}`)); }
          else {
            const l1 = BUS_LINES.find((l) => l.stops.includes(a)), l2 = BUS_LINES.find((l) => l.stops.includes(b));
            const hub = l1 && l2 && l1.stops.find((x) => l2.stops.includes(x));
            out.append(h('p', {}, hub ? t('change_at', { s: L(stopById[hub].name), a: l1.id, b: l2.id }) : t('change_at_plaza')));
          }
          out.append(h('button', { class: 'btn small', onclick: () => { const st2 = stopById[a]; closePanel(); ctx.navigate({ x: st2.pos[0], z: st2.pos[1], name: L(st2.name) }, 'walk'); } }, svg('compass'), t('walk_to_stop')));
        } }, t('search')), out);
      }
      return body;
    };
    show('CityGo', render());
    timer = setInterval(() => { if (tb === 'board' || tb === 'map' || tb === 'lines') rerender(); }, 2000);
  }

  // ---------- Social (Lumigram) ----------
  async function social(attachPhoto) {
    show(t('app_social'), h('p', { class: 'hint' }, t('loading')));
    let posts = [];
    try { posts = await api.posts(); } catch { /* offline */ }
    const R = ctx.residents;
    const botPosts = (s.social?.feed || []).map((p) => ({ ...p, bot: R?.byId[p.bot] }));
    const caption = h('textarea', { maxlength: 280, placeholder: t('post_ph') });
    let photo = attachPhoto || null;
    const thumb = h('div', { class: 'attach' }, photo ? h('img', { src: photo }) : null);
    const pickPhoto = () => {
      if (!s.photos.length) return toast(t('no_photos'), 'bad');
      const pick = h('div', { class: 'gallery' }, s.photos.map((p) => h('img', { src: p, onclick: () => { photo = p; thumb.innerHTML = ''; thumb.append(h('img', { src: p })); pick.remove(); } })));
      thumb.after(pick);
    };
    const feed = h('div', { class: 'feed' });
    const items = [...posts.map((p) => ({ kind: 'user', p, time: new Date(p.time).getTime() })), ...botPosts.filter((p) => p.bot).map((p) => ({ kind: 'bot', p, time: Date.now() - (s.time.minutes - p.t) * 60000 }))].sort((a, b) => b.time - a.time);
    for (const it of items) {
      const p = it.p;
      if (it.kind === 'bot') {
        feed.append(h('div', { class: 'post' },
          h('div', { class: 'post-head', onclick: () => { closePanel(); openResident(ctx, R, p.bot, 'profile'); } }, avatarEl(p.bot.id, 'pav', R), h('b', {}, p.bot.username), h('small', {}, `${t('day')} ${clock(p.t).day} · ${fmtTime(clock(p.t))}`)),
          h('p', {}, L(p.text)), h('div', { class: `post-scene scene-${p.place}` }, svg(SCENE_ICON[p.place] || 'image')),
          h('div', { class: 'post-actions' }, h('button', { class: p.liked ? 'liked' : '', onclick: () => { p.liked = !p.liked; const src = s.social.feed.find((x) => x.id === p.id); if (src) { src.liked = p.liked; src.likes += p.liked ? 1 : -1; markDirty(); } social(); } }, svg('heart'), ` ${p.likes + (p.liked && !s.social.feed.find((x) => x.id === p.id)?.liked ? 1 : 0)}`))));
        continue;
      }
      const mine = p.author === api.session.username;
      feed.append(h('div', { class: 'post' },
        h('div', { class: 'post-head' }, avatarEl(p.avatar, 'pav'), h('b', {}, p.author), h('small', {}, new Date(p.time).toLocaleDateString())),
        p.text ? h('p', {}, p.text) : null, p.image ? h('img', { src: p.image }) : null,
        h('div', { class: 'post-actions' },
          h('button', { class: p.liked ? 'liked' : '', onclick: async () => { await api.like(p.id).catch(() => {}); social(); } }, svg('heart'), ` ${p.likes}`),
          !mine ? h('button', { onclick: async () => { await api.report(p.id).catch(() => {}); toast(t('reported'), 'good'); social(); } }, svg('flag'), t('report')) : null,
          !mine ? h('button', { onclick: async () => { await api.block(p.author).catch(() => {}); toast(t('blocked'), 'good'); social(); } }, svg('ban'), t('block')) : null)));
    }
    if (!items.length) feed.append(h('p', { class: 'hint' }, t('no_posts')));
    show(t('app_social'),
      h('div', { class: 'profile-mini' }, avatarEl(s.profile.avatar, 'pav big'), h('div', {}, h('b', {}, s.profile.charName), h('small', {}, `@${s.profile.username} · ${t('level')} ${s.level}`))),
      h('div', { class: 'composer' }, caption, thumb, h('div', { class: 'row' }, h('button', { class: 'btn small', onclick: pickPhoto }, svg('image'), t('add_photo')),
        h('button', { class: 'btn small primary', onclick: async () => {
          if (!caption.value.trim() && !photo) return;
          try { await api.post(caption.value.trim(), photo); toast(t('posted'), 'good'); bus.emit('posted'); social(); } catch { toast(t('err_network'), 'bad'); }
        } }, t('post')))),
      h('p', { class: 'privacy small' }, svg('lock'), ' ', t('social_privacy')), feed);
  }

  // ---------- Camera ----------
  function camera() { closePanel(); ctx.openCamera(); }   // a real viewfinder over the whole screen (camview.js)

  // ---------- News / Events ----------
  function news() {
    const c = clock();
    const today = { icon: wIcon(weatherFor(c.day)), title: { en: `Weather today: ${weatherFor(c.day)}, ${temperature(c)}°C`, he: `מזג האוויר היום: ${t('w_' + weatherFor(c.day))}, ${temperature(c)}°C` } };
    show(t('app_news'), h('div', { class: 'board-list' }, [today, ...s.news].map((n) => h('div', { class: 'news-item' }, h('b', {}, `${n.icon} ${L(n.title)}`), n.body ? h('p', {}, L(n.body)) : null, n.t != null ? h('small', {}, `${t('day')} ${clock(n.t).day} · ${fmtTime(clock(n.t))}`) : null))));
  }
  function events() {
    const here = ctx.regions?.events; if (here?.has()) return show(t('app_events'), h('div', {}, h('p', { class: 'hint' }, L({ en: `You are in ${L(ctx.regions.current.def.name)}. This is what is on here:`, he: `אתם ב${L(ctx.regions.current.def.name)}. אלה האירועים כאן:` })), here.cards()));
    show(t('app_events'), h('div', { class: 'board-list' }, upcomingEvents().map((e) => h('div', { class: 'news-item' }, h('b', {}, `${e.icon} ${L(e.title)}`), h('p', {}, L(e.body)), h('small', {}, `📅 ${e.when}`)))));
  }

  // ---------- Contacts (players + residents) ----------
  function contacts() {
    const R = ctx.residents;
    const inp = h('input', { placeholder: t('friend_username'), maxlength: 16 });
    const list = h('div', {});
    for (const f of s.friends) {
      const b = f.bot && R?.byId[f.bot];
      list.append(h('div', { class: 'friend' }, avatarEl(f.bot || f.avatar, 'pav', R), h('div', { class: 'f-info' }, h('b', {}, f.username), h('small', {}, b ? L(R.locationOf(b)) : `${t('level')} ${f.level || 1}`)),
        b ? h('button', { class: 'btn small', onclick: () => { closePanel(); openResident(ctx, R, b, 'chat'); } }, svg('chat')) : null,
        b ? h('button', { class: 'btn small primary', title: t('invite'), onclick: () => { closePanel(); openInvite(ctx, [b.id]); } }, svg('send')) : null,
        b ? h('button', { class: 'btn small', title: t('find_on_map'), onclick: () => { closePanel(); ctx.navigate({ x: b.pos.x, z: b.pos.z, name: b.username }, 'walk'); } }, svg('pin')) : null,
        h('button', { class: 'btn small ghost', onclick: () => { s.friends = s.friends.filter((x) => x !== f); markDirty(); contacts(); } }, t('remove')),
        !b ? h('button', { class: 'btn small ghost', onclick: async () => { await api.block(f.username).catch(() => {}); s.friends = s.friends.filter((x) => x !== f); markDirty(); toast(t('blocked'), 'good'); contacts(); } }, svg('ban')) : null));
    }
    if (!s.friends.length) list.append(h('p', { class: 'hint' }, t('no_friends')));
    // residents you have met
    const met = R ? R.list.filter((b) => R.rel(b).met && !s.friends.some((f) => f.bot === b.id)) : [];
    const metList = h('div', {}, met.map((b) => h('div', { class: 'friend' }, avatarEl(b.id, 'pav', R), h('div', { class: 'f-info' }, h('b', {}, b.username), h('small', {}, L(R.locationOf(b)))),
      h('button', { class: 'btn small primary', onclick: () => { s.friends.push({ username: b.username, bot: b.id, level: b.lvl }); markDirty(); toast(t('friend_added'), 'good'); bus.emit('friendAdded'); contacts(); } }, svg('addUser')))));
    show(t('app_contacts'), R ? h('button', { class: 'btn primary wide-invite', onclick: () => { closePanel(); openInvite(ctx); } }, svg('party'), L({ en: 'Invite friends', he: 'להזמין חברים הביתה, למסיבה או לבלות' })) : null, h('p', { class: 'hint' }, t('friends_hint')), h('div', { class: 'row nowrap' }, inp, h('button', { class: 'btn small primary', onclick: async () => {
      const name = inp.value.trim();
      if (!name || name.toLowerCase() === s.profile.username.toLowerCase()) return;
      if (s.friends.some((f) => f.username.toLowerCase() === name.toLowerCase())) return toast(t('already_friend'));
      const bot = R?.list.find((b) => b.username.toLowerCase() === name.toLowerCase());
      if (bot) { s.friends.push({ username: bot.username, bot: bot.id, level: bot.lvl }); markDirty(); toast(t('friend_added'), 'good'); contacts(); return; }
      const u = await api.user(name);
      if (!u) return toast(t('user_not_found'), 'bad');
      s.friends.push({ username: u.username, avatar: u.avatar, level: u.level }); markDirty(); toast(t('friend_added'), 'good'); contacts();
    } }, svg('addUser'))), list, met.length ? h('h4', {}, t('people_you_met')) : null, metList, h('p', { class: 'privacy small' }, svg('lock'), ' ', t('friends_privacy')));
  }

  // ---------- Settings ----------
  function settings() {
    show(t('app_settings'),
      h('h4', {}, svg('globe'), ' ', t('language')),
      h('div', { class: 'row' }, ['he', 'en'].map((l) => h('button', { class: `pill ${getLang() === l ? 'on' : ''}`, onclick: () => { setLang(l); s.settings.lang = l; markDirty(); settings(); } }, l === 'he' ? 'עברית' : 'English'))),
      h('h4', {}, svg('monitor'), ' ', t('graphics')),
      h('div', { class: 'row' }, ['high', 'medium', 'low'].map((q) => h('button', { class: `pill ${s.settings.quality === q ? 'on' : ''}`, onclick: () => { if (s.settings.quality === q) return; s.settings.quality = q; markDirty(); toast(t('quality_reload')); setTimeout(() => ctx.applyQuality(), 600); } }, t('q_' + q)))),
      h('p', { class: 'hint' }, t('quality_hint')),
      h('h4', {}, svg('music'), ' ', t('music')),
      h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: s.settings.music !== false ? true : null, onchange: (e) => { s.settings.music = e.target.checked; markDirty(); setMusic(e.target.checked); } }), t('music_on')),
      h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: s.settings.sound !== false ? true : null, onchange: (e) => { s.settings.sound = e.target.checked; markDirty(); } }), ' ', L({ en: 'Engine sound', he: 'צליל מנוע בנסיעה' })),
      h('div', { class: 'row vol' }, svg('volume'), h('input', { type: 'range', min: 0, max: 1, step: 0.05, value: s.settings.musicVol ?? 0.5, oninput: (e) => { s.settings.musicVol = +e.target.value; markDirty(); setMusicVolume(+e.target.value); } })),
      h('h4', {}, svg('help'), ' ', t('help')),
      h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: s.settings.help ? true : null, onchange: (e) => { s.settings.help = e.target.checked; markDirty(); ctx.applyHelp(); } }), t('show_help_marks')),
      h('div', { class: 'row' }, h('button', { class: 'btn small', onclick: () => { closePanel(); ctx.openGuide(); } }, svg('book'), t('guides'))),
      h('h4', {}, svg('cloud'), ' ', t('account')),
      h('p', { class: 'hint' }, `@${s.profile.username} · ${api.mode === 'cloud' ? t('mode_cloud') : t('mode_local')}`),
      h('div', { class: 'row' },
        h('button', { class: 'btn small', onclick: async () => { const ok = await saveNow('manual'); toast(ok ? t('saved') : t('save_failed'), ok ? 'good' : 'bad'); } }, svg('save'), t('save_now')),
        h('button', { class: 'btn small ghost', onclick: async () => { await saveNow('logout'); endVisit(); await api.logout(); location.reload(); } }, svg('logout'), t('logout'))));
  }

  // ---------- LumiShop: every store catalog, with photos, from the phone ----------
  function shop() {
    const stores = [['mall', 'clothing'], ['street', 'clothing'], ['boutique', 'clothing'], ['surf', 'clothing'], ['petshop', 'pets'], ['dealer', 'dealer'], ['market', 'grocery']];
    show(t('app_shop'), h('p', { class: 'hint' }, t('shop_app_hint')),
      h('div', { class: 'store-list' }, stores.map(([pid, kind]) => {
        const p = placeById[pid]; const [c1, c2, ic] = BRANDS[pid];
        return h('button', { class: 'store-card', style: { '--b1': c1, '--b2': c2 }, onclick: () => {
          closePanel();
          if (kind === 'clothing') openClothingShop(p, ctx, { online: true });
          else if (kind === 'pets') openPetShop(p, ctx, 'eggs', { online: true });
          else if (kind === 'dealer') openDealer(p, ctx, { online: true });
          else openPanel({ title: L(p.name), icon: p.icon, wide: true, body: groceryCatalog(p) });
        } }, h('span', { class: 'store-ic' }, svg(ic)), h('span', {}, h('b', {}, L(p.name)), h('small', {}, t('store_kind_' + kind))), svg(getLang() === 'he' ? 'arrowLeft' : 'arrowRight'));
      })));
  }

  if (app) openApp(app, arg); else home();
  void pay;
}

export const wIconName = (w) => ({ sunny: 'sun', cloudy: 'cloudsun', rain: 'rain', storm: 'storm', snow: 'snow' }[w] || 'sun');
export const wIcon = (w) => ({ sunny: '☀️', cloudy: '⛅', rain: '🌧️', storm: '⛈️', snow: '❄️' }[w] || '☀️');
const SCENE_ICON = { beach: 'wave', pool: 'swim', coffee: 'cafe', shop: 'store', plaza: 'city', park: 'tree', dance: 'music', fair: 'tent', bowling: 'bowling', movie: 'film', lake: 'duck', sunbathe: 'sun', fountain: 'wave', pizza: 'pizza', gelato: 'icecream', stroll: 'walk', library: 'book', burger: 'burger' };

// schematic line map: stops on a grid of the city with every line drawn in its color and live buses
function lineMap(tr, hereId, onStop) {
  const W = 320, H = 300, pad = 22;
  const xs = BUS_STOPS.map((b) => b.pos[0]), zs = BUS_STOPS.map((b) => b.pos[1]);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minZ = Math.min(...zs), maxZ = Math.max(...zs);
  const P = (x, z) => [pad + ((x - minX) / (maxX - minX)) * (W - pad * 2), pad + ((z - minZ) / (maxZ - minZ)) * (H - pad * 2)];
  const c = h('canvas', { class: 'line-canvas', width: W * 2, height: H * 2 });
  const g = c.getContext('2d'); g.scale(2, 2);
  g.fillStyle = '#f6f3ff'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#cdeefc'; const [, sy] = P(0, 200); g.fillRect(0, sy + 8, W, H);
  BUS_LINES.forEach((line, li) => {
    const off = (li - 1.5) * 2.4;
    g.strokeStyle = line.color; g.lineWidth = 4; g.lineJoin = 'round'; g.lineCap = 'round'; g.beginPath();
    line.stops.forEach((sid, i) => { const st2 = stopById[sid]; const [x, y] = P(st2.pos[0], st2.pos[1]); if (i) g.lineTo(x + off, y + off); else g.moveTo(x + off, y + off); });
    g.closePath(); g.stroke();
  });
  for (const v of tr.buses()) { const [x, y] = P(Math.max(minX, Math.min(maxX, v.pos.x)), Math.max(minZ, Math.min(maxZ, v.pos.z))); g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); g.fillStyle = v.line.color; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); }
  g.font = '600 10px Rubik, Arial'; g.textAlign = 'center';
  for (const b of BUS_STOPS) {
    const [x, y] = P(b.pos[0], b.pos[1]);
    g.fillStyle = '#fff'; g.strokeStyle = b.id === hereId ? '#ff4d6d' : '#2b2350'; g.lineWidth = b.id === hereId ? 3.5 : 2; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); g.stroke();
    const nm = L(b.name); g.direction = /[\u0590-\u05FF]/.test(nm) ? 'rtl' : 'ltr'; g.fillStyle = '#2b2350'; g.fillText(nm, x, y - 10, 90);
  }
  c.addEventListener('click', (e) => { const r = c.getBoundingClientRect(); const mx = ((e.clientX - r.left) / r.width) * W, my = ((e.clientY - r.top) / r.height) * H; let best = null, bd = 18; for (const b of BUS_STOPS) { const [x, y] = P(b.pos[0], b.pos[1]); const d = Math.hypot(x - mx, y - my); if (d < bd) { bd = d; best = b; } } if (best) onStop(best.id); });
  return h('div', { class: 'line-map-wrap' }, c, h('small', { class: 'hint' }, t('tap_stop_nav')));
}
