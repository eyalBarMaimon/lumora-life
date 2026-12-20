// The character's phone: CityGo, Map, Social, Camera, News, Events, Bank, Contacts, Settings.
import { h, openPanel, closePanel, toast, setPanelBody, money, tabs } from './dom.js';
import { t, L, setLang, getLang } from '../core/i18n.js';
import { st, markDirty, saveNow, pay } from '../core/state.js';
import { clock, fmtTime, weatherFor, temperature, SEASONS, WEEKDAYS } from '../core/time.js';
import { api } from '../core/api.js';
import { bus } from '../core/events.js';
import { BUS_STOPS, BUS_LINES, BUS_FARE } from '../world/data.js';
import { openBank, upcomingEvents } from './places.js';

const stopById = Object.fromEntries(BUS_STOPS.map((s) => [s.id, s]));
export function nextArrival(line, stopId, total = clock().total) {
  const idx = line.stops.indexOf(stopId);
  const offset = (line.offset + idx * 3) % line.every;
  const m = Math.floor(total);
  return (offset - (m % line.every) + line.every) % line.every || line.every;
}
export const linesAt = (stopId) => BUS_LINES.filter((l) => l.stops.includes(stopId));

const APPS = [
  ['citygo', '🚌', 'CityGo', '#2b7fff'], ['map', '🗺️', 'app_map', '#21b573'], ['social', '💬', 'app_social', '#ff4d8d'], ['camera', '📷', 'app_camera', '#444b5a'],
  ['news', '📰', 'app_news', '#ff8a3d'], ['events', '🎪', 'app_events', '#a855f7'], ['bank', '💳', 'app_bank', '#0ea5a4'], ['contacts', '👥', 'app_contacts', '#f59e0b'],
  ['settings', '⚙️', 'app_settings', '#6b7280'],
];

export function openPhone(ctx, app = null, arg = null) {
  bus.emit('phoneOpened');
  const s = st();
  const screen = h('div', { class: 'phone-screen' });
  const frame = h('div', { class: 'phone' }, h('div', { class: 'phone-notch' }), screen, h('button', { class: 'phone-home', onclick: () => home() }));
  openPanel({ title: t('phone'), icon: '📱', body: frame, cls: 'phone-panel' });

  function statusBar() {
    const c = clock();
    return h('div', { class: 'status' }, h('span', {}, fmtTime(c)), h('span', {}, `${wIcon(weatherFor(c.day))} ${temperature(c)}°C`), h('span', {}, money(s.money)));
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
      h('div', { class: 'app-grid' }, APPS.map(([id, icon, label, color]) => h('button', { class: 'app', onclick: () => openApp(id) }, h('span', { class: 'app-icon', style: { background: color } }, icon), h('small', {}, label === 'CityGo' ? 'CityGo' : t(label))))));
  }
  function openApp(id, a) {
    if (id === 'map') { closePanel(); ctx.openMap(); return; }
    if (id === 'bank') { closePanel(); openBank(false, t('app_bank')); return; }
    ({ citygo, social, camera, news, events, contacts, settings })[id](a);
  }

  // ---------- CityGo ----------
  function citygo(dest) {
    const here = ctx.atStop();
    s.favStops = s.favStops || [];
    let tb = here ? 'board' : 'lines';
    const render = () => {
      const body = h('div', {});
      body.append(h('div', { class: 'transit-card' }, '🚌 ' + t('transit_card') + ': ', h('b', {}, money(s.bank.transit)), h('small', {}, ` · ${t('fare')} ${BUS_FARE}`)));
      body.append(tabs([['board', '🚏 ' + t('at_stop')], ['lines', '🛣️ ' + t('lines')], ['plan', '🧭 ' + t('plan_route')]], tb, (x) => { tb = x; show('CityGo', render()); }));
      if (tb === 'board') {
        if (!here) body.append(h('p', { class: 'hint' }, t('go_to_stop')), h('button', { class: 'btn small primary', onclick: () => { closePanel(); ctx.navigateToNearestStop(); } }, '🧭 ' + t('nearest_stop')));
        else {
          body.append(h('h4', {}, `🚏 ${L(here.name)}`));
          for (const line of linesAt(here.id)) {
            const n = nextArrival(line, here.id);
            body.append(h('div', { class: 'line-row' }, h('span', { class: 'line-badge', style: { background: line.color } }, line.id), h('span', {}, `${t('next_bus')}: ${n} ${t('min')}`)));
            for (const sid of line.stops) {
              if (sid === here.id) continue;
              const stp = stopById[sid];
              const hops = Math.abs(line.stops.indexOf(sid) - line.stops.indexOf(here.id));
              body.append(h('div', { class: `dest-row ${dest === sid ? 'suggested' : ''}` }, h('span', {}, `${s.favStops.includes(sid) ? '⭐ ' : ''}${L(stp.name)}`), h('small', {}, `≈ ${n + hops * 4} ${t('min')}`),
                h('button', { class: 'btn small primary', onclick: () => {
                  if (s.bank.transit < BUS_FARE) { toast(t('transit_low'), 'bad'); return; }
                  s.bank.transit -= BUS_FARE; s.bank.history.unshift({ t: s.time.minutes, a: -BUS_FARE, label: 'CityGo', acc: 'transit' }); markDirty();
                  closePanel(); ctx.rideBus(here, stp, line, n, hops);
                } }, t('board_bus'))));
            }
          }
        }
      } else if (tb === 'lines') {
        for (const line of BUS_LINES) {
          body.append(h('div', { class: 'line-map' }, h('div', { class: 'line-title' }, h('span', { class: 'line-badge', style: { background: line.color } }, line.id), `${t('every')} ${line.every} ${t('min')}`),
            h('div', { class: 'line-stops', style: { '--c': line.color } }, line.stops.map((sid) => h('div', { class: 'ls' }, h('i'), h('span', {}, L(stopById[sid].name)), h('small', {}, `${nextArrival(line, sid)} ${t('min')}`),
              h('button', { class: 'fav', onclick: () => { const i = s.favStops.indexOf(sid); if (i >= 0) s.favStops.splice(i, 1); else s.favStops.push(sid); markDirty(); show('CityGo', render()); } }, s.favStops.includes(sid) ? '⭐' : '☆'))))));
        }
      } else {
        const sel = (v) => h('select', {}, BUS_STOPS.map((st2) => h('option', { value: st2.id, selected: st2.id === v ? true : null }, L(st2.name))));
        const from = sel(here?.id || ctx.nearestStopId()), to = sel(dest || 'st_beach');
        const out = h('div', {});
        body.append(h('label', {}, t('from')), from, h('label', {}, t('to')), to, h('button', { class: 'btn small primary', onclick: () => {
          out.innerHTML = '';
          const a = from.value, b = to.value;
          const line = BUS_LINES.find((l) => l.stops.includes(a) && l.stops.includes(b));
          if (a === b) out.append(h('p', {}, t('same_stop')));
          else if (line) { const hops = Math.abs(line.stops.indexOf(a) - line.stops.indexOf(b)); out.append(h('p', {}, h('span', { class: 'line-badge', style: { background: line.color } }, line.id), ` ${t('direct_line')} · ≈ ${nextArrival(line, a) + hops * 4} ${t('min')}`)); }
          else out.append(h('p', {}, t('change_at_plaza')));
        } }, t('search')), out);
      }
      return body;
    };
    show('CityGo', render());
  }

  // ---------- Social ----------
  async function social(attachPhoto) {
    show(t('app_social'), h('p', { class: 'hint' }, t('loading')));
    let posts = [];
    try { posts = await api.posts(); } catch { /* offline */ }
    const caption = h('textarea', { maxlength: 280, placeholder: t('post_ph') });
    let photo = attachPhoto || null;
    const thumb = h('div', { class: 'attach' }, photo ? h('img', { src: photo }) : null);
    const pickPhoto = () => {
      if (!s.photos.length) return toast(t('no_photos'), 'bad');
      const pick = h('div', { class: 'gallery' }, s.photos.map((p) => h('img', { src: p, onclick: () => { photo = p; thumb.innerHTML = ''; thumb.append(h('img', { src: p })); pick.remove(); } })));
      thumb.after(pick);
    };
    const feed = h('div', { class: 'feed' });
    for (const p of posts) {
      const mine = p.author === api.session.username;
      feed.append(h('div', { class: 'post' },
        h('div', { class: 'post-head' }, h('span', { class: 'pav' }, p.avatar || '🙂'), h('b', {}, p.author), h('small', {}, new Date(p.time).toLocaleDateString())),
        p.text ? h('p', {}, p.text) : null, p.image ? h('img', { src: p.image }) : null,
        h('div', { class: 'post-actions' },
          h('button', { class: p.liked ? 'liked' : '', onclick: async () => { await api.like(p.id).catch(() => {}); social(); } }, `❤️ ${p.likes}`),
          !mine ? h('button', { onclick: async () => { await api.report(p.id).catch(() => {}); toast(t('reported'), 'good'); social(); } }, '🚩 ' + t('report')) : null,
          !mine ? h('button', { onclick: async () => { await api.block(p.author).catch(() => {}); toast(t('blocked'), 'good'); social(); } }, '🚫 ' + t('block')) : null)));
    }
    if (!posts.length) feed.append(h('p', { class: 'hint' }, t('no_posts')));
    show(t('app_social'),
      h('div', { class: 'profile-mini' }, h('span', { class: 'pav big' }, s.profile.avatar), h('div', {}, h('b', {}, s.profile.charName), h('small', {}, `@${s.profile.username} · ${t('level')} ${s.level}`))),
      h('div', { class: 'composer' }, caption, thumb, h('div', { class: 'row' }, h('button', { class: 'btn small', onclick: pickPhoto }, '🖼️ ' + t('add_photo')),
        h('button', { class: 'btn small primary', onclick: async () => {
          if (!caption.value.trim() && !photo) return;
          try { await api.post(caption.value.trim(), photo); toast(t('posted'), 'good'); social(); } catch { toast(t('err_network'), 'bad'); }
        } }, t('post')))),
      h('p', { class: 'privacy small' }, '🔒 ' + t('social_privacy')), feed);
  }

  // ---------- Camera ----------
  function camera() {
    const filters = [['none', t('f_none')], ['warm', t('f_warm')], ['bw', t('f_bw')], ['dream', t('f_dream')], ['retro', t('f_retro')]];
    const stickers = ['', '⭐', '❤️', '🌈', '😎', '🎉', '🦊'];
    let filter = 'none', sticker = '', selfie = false, shot = null;
    const render = () => {
      const body = h('div', {});
      body.append(h('div', { class: 'opt-row' }, h('label', {}, t('filter')), h('div', { class: 'opt-items' }, filters.map(([id, lab]) => h('button', { class: `pill ${filter === id ? 'on' : ''}`, onclick: () => { filter = id; show(t('app_camera'), render()); } }, lab)))));
      body.append(h('div', { class: 'opt-row' }, h('label', {}, t('sticker')), h('div', { class: 'opt-items' }, stickers.map((st2) => h('button', { class: `pill ${sticker === st2 ? 'on' : ''}`, onclick: () => { sticker = st2; show(t('app_camera'), render()); } }, st2 || t('none'))))));
      body.append(h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: selfie ? true : null, onchange: (e) => (selfie = e.target.checked) }), t('selfie_mode')));
      body.append(h('button', { class: 'btn primary', onclick: () => { shot = ctx.takePhoto({ filter, sticker, selfie }); s.stats.photos++; bus.emit('photo'); show(t('app_camera'), render()); } }, '📸 ' + t('take_photo')));
      if (shot) body.append(h('img', { class: 'shot', src: shot }), h('div', { class: 'row' },
        h('button', { class: 'btn small', onclick: () => { s.photos.unshift(shot); s.photos.length = Math.min(s.photos.length, 12); markDirty(); toast(t('photo_saved'), 'good'); } }, '💾 ' + t('save')),
        h('button', { class: 'btn small primary', onclick: () => social(shot) }, '💬 ' + t('share'))));
      if (s.photos.length) body.append(h('h4', {}, '🖼️ ' + t('gallery')), h('div', { class: 'gallery' }, s.photos.map((p) => h('img', { src: p, onclick: () => { shot = p; show(t('app_camera'), render()); } }))));
      return body;
    };
    show(t('app_camera'), render());
  }

  // ---------- News / Events ----------
  function news() {
    const c = clock();
    const today = { icon: wIcon(weatherFor(c.day)), title: { en: `Weather today: ${weatherFor(c.day)}, ${temperature(c)}°C`, he: `מזג האוויר היום: ${t('w_' + weatherFor(c.day))}, ${temperature(c)}°C` } };
    show(t('app_news'), h('div', { class: 'board-list' }, [today, ...s.news].map((n) => h('div', { class: 'news-item' }, h('b', {}, `${n.icon} ${L(n.title)}`), n.body ? h('p', {}, L(n.body)) : null, n.t != null ? h('small', {}, `${t('day')} ${clock(n.t).day} · ${fmtTime(clock(n.t))}`) : null))));
  }
  function events() {
    show(t('app_events'), h('div', { class: 'board-list' }, upcomingEvents().map((e) => h('div', { class: 'news-item' }, h('b', {}, `${e.icon} ${L(e.title)}`), h('p', {}, L(e.body)), h('small', {}, `📅 ${e.when}`)))));
  }

  // ---------- Contacts ----------
  function contacts() {
    const inp = h('input', { placeholder: t('friend_username'), maxlength: 16 });
    const list = h('div', {});
    for (const f of s.friends) list.append(h('div', { class: 'friend' }, h('span', { class: 'pav' }, f.avatar), h('div', {}, h('b', {}, f.username), h('small', {}, `${t('level')} ${f.level || 1}`)),
      h('button', { class: 'btn small ghost', onclick: () => { s.friends = s.friends.filter((x) => x !== f); markDirty(); contacts(); } }, t('remove')),
      h('button', { class: 'btn small ghost', onclick: async () => { await api.block(f.username).catch(() => {}); s.friends = s.friends.filter((x) => x !== f); markDirty(); toast(t('blocked'), 'good'); contacts(); } }, '🚫')));
    if (!s.friends.length) list.append(h('p', { class: 'hint' }, t('no_friends')));
    show(t('app_contacts'), h('p', { class: 'hint' }, t('friends_hint')), inp, h('button', { class: 'btn small primary', onclick: async () => {
      const name = inp.value.trim();
      if (!name || name.toLowerCase() === s.profile.username.toLowerCase()) return;
      if (s.friends.some((f) => f.username.toLowerCase() === name.toLowerCase())) return toast(t('already_friend'));
      const u = await api.user(name);
      if (!u) return toast(t('user_not_found'), 'bad');
      s.friends.push({ username: u.username, avatar: u.avatar, level: u.level }); markDirty(); toast(t('friend_added'), 'good'); contacts();
    } }, '➕ ' + t('add_friend')), list, h('p', { class: 'privacy small' }, '🔒 ' + t('friends_privacy')));
  }

  // ---------- Settings ----------
  function settings() {
    show(t('app_settings'),
      h('h4', {}, '🌐 ' + t('language')),
      h('div', { class: 'row' }, ['he', 'en'].map((l) => h('button', { class: `pill ${getLang() === l ? 'on' : ''}`, onclick: () => { setLang(l); s.settings.lang = l; markDirty(); settings(); } }, l === 'he' ? 'עברית' : 'English'))),
      h('h4', {}, '🎨 ' + t('graphics')),
      h('div', { class: 'row' }, ['high', 'low'].map((q) => h('button', { class: `pill ${s.settings.quality === q ? 'on' : ''}`, onclick: () => { s.settings.quality = q; markDirty(); ctx.applyQuality(); settings(); } }, t('q_' + q)))),
      h('h4', {}, '❓ ' + t('help')),
      h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: s.settings.help ? true : null, onchange: (e) => { s.settings.help = e.target.checked; markDirty(); ctx.applyHelp(); } }), t('show_help_marks')),
      h('div', { class: 'row' }, h('button', { class: 'btn small', onclick: () => { closePanel(); ctx.openGuide(); } }, '📘 ' + t('guides'))),
      h('h4', {}, '☁️ ' + t('account')),
      h('p', { class: 'hint' }, `@${s.profile.username} · ${api.mode === 'cloud' ? t('mode_cloud') : t('mode_local')}`),
      h('div', { class: 'row' },
        h('button', { class: 'btn small', onclick: async () => { const ok = await saveNow('manual'); toast(ok ? t('saved') : t('save_failed'), ok ? 'good' : 'bad'); } }, '💾 ' + t('save_now')),
        h('button', { class: 'btn small ghost', onclick: async () => { await saveNow('logout'); await api.logout(); location.reload(); } }, '🚪 ' + t('logout'))));
  }

  if (app) openApp(app, arg); else home();
  void pay;
}

export const wIcon = (w) => ({ sunny: '☀️', cloudy: '⛅', rain: '🌧️', storm: '⛈️', snow: '❄️' }[w] || '☀️');
