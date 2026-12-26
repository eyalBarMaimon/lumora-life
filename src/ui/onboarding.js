// Welcome, accounts (register / login / recovery) and first-time setup wizard.
import { h, ui, toast, icon } from './dom.js';
import { t, L, setLang, getLang } from '../core/i18n.js';
import { api } from '../core/api.js';
import { st, loadInto, newState, saveNow } from '../core/state.js';
import { NEIGHBORHOODS, DISTRICTS, placeById } from '../world/data.js';
import { portrait } from '../world/character.js';
import { mountCreator } from './creator.js';


let root;
function screen(...children) {
  root?.remove();
  root = h('div', { class: 'onboard' }, h('div', { class: 'ob-bg' }), h('div', { class: 'ob-card' }, ...children));
  ui().append(root);
  return root;
}
const langToggle = (rerender) => h('div', { class: 'lang-toggle' },
  ['he', 'en'].map((l) => h('button', { class: getLang() === l ? 'on' : '', onclick: () => { setLang(l); rerender(); } }, l === 'he' ? 'עברית' : 'English')));
const errText = (e) => { const k = 'err_' + (e.message || 'network'); const s = t(k); return s === k ? t('err_network') : s; };

// returns a promise that resolves once the player is logged in and set up
export function runOnboarding() {
  return new Promise((resolve) => {
    const finish = () => { root?.remove(); resolve(); };

    async function afterLogin() {
      const save = await api.load().catch(() => null);
      if (save?.profile?.charName) { loadInto(save); setLang(st().settings.lang || getLang()); finish(); }
      else { loadInto(newState()); st().profile.username = api.session.username; st().settings.lang = getLang(); setup(0); }
    }

    function welcome() {
      screen(
        langToggle(welcome),
        h('div', { class: 'logo big' }, 'Lumora', h('span', {}, 'Life')),
        h('p', { class: 'tagline' }, t('tagline')),
        h('div', { class: 'ob-actions' },
          h('button', { class: 'btn primary', onclick: register }, t('create_account')),
          h('button', { class: 'btn', onclick: login }, t('login'))),
        h('p', { class: 'mode-note' }, api.mode === 'cloud' ? '☁️ ' + t('mode_cloud') : '💾 ' + t('mode_local')),
      );
    }

    function register() {
      const u = h('input', { placeholder: t('username'), maxlength: 16, autocomplete: 'username' });
      const p = h('input', { type: 'password', placeholder: t('password'), autocomplete: 'new-password' });
      const p2 = h('input', { type: 'password', placeholder: t('password_again'), autocomplete: 'new-password' });
      const err = h('div', { class: 'err' });
      const go = async () => {
        err.textContent = '';
        if (p.value !== p2.value) { err.textContent = t('err_mismatch'); return; }
        try {
          const d = await api.register(u.value.trim(), p.value, '');
          showRecovery(d.recoveryCode);
        } catch (e) { err.textContent = errText(e); }
      };
      screen(langToggle(register), h('h2', {}, t('create_account')), h('p', { class: 'hint' }, t('username_rules')), u, p, p2, err,
        h('div', { class: 'ob-actions' }, h('button', { class: 'btn primary', onclick: go }, t('continue')), h('button', { class: 'btn ghost', onclick: welcome }, t('back'))),
        h('p', { class: 'privacy' }, '🔒 ' + t('privacy_note')));
      u.focus();
    }

    function showRecovery(code) {
      screen(h('h2', {}, '🔑 ' + t('recovery_title')), h('p', {}, t('recovery_text')), h('div', { class: 'code' }, code),
        h('button', { class: 'btn', onclick: () => { navigator.clipboard?.writeText(code); toast(t('copied')); } }, t('copy')),
        h('div', { class: 'ob-actions' }, h('button', { class: 'btn primary', onclick: afterLogin }, t('saved_it'))));
    }

    function login() {
      const u = h('input', { placeholder: t('username'), autocomplete: 'username' });
      const p = h('input', { type: 'password', placeholder: t('password'), autocomplete: 'current-password' });
      const err = h('div', { class: 'err' });
      const go = async () => { err.textContent = ''; try { await api.login(u.value.trim(), p.value); await afterLogin(); } catch (e) { err.textContent = errText(e); } };
      p.addEventListener('keydown', (e) => e.key === 'Enter' && go());
      screen(langToggle(login), h('h2', {}, t('login')), u, p, err,
        h('div', { class: 'ob-actions' }, h('button', { class: 'btn primary', onclick: go }, t('login')), h('button', { class: 'btn ghost', onclick: welcome }, t('back'))),
        h('button', { class: 'link', onclick: recover }, t('forgot')));
      u.focus();
    }

    function recover() {
      const u = h('input', { placeholder: t('username') });
      const c = h('input', { placeholder: t('recovery_code') });
      const p = h('input', { type: 'password', placeholder: t('new_password') });
      const err = h('div', { class: 'err' });
      const go = async () => { err.textContent = ''; try { await api.recover(u.value.trim(), c.value, p.value); toast(t('password_reset')); await afterLogin(); } catch (e) { err.textContent = errText(e); } };
      screen(h('h2', {}, t('forgot')), h('p', { class: 'hint' }, t('recover_hint')), u, c, p, err,
        h('div', { class: 'ob-actions' }, h('button', { class: 'btn primary', onclick: go }, t('reset_password')), h('button', { class: 'btn ghost', onclick: login }, t('back'))));
    }

    // ---- setup wizard: language, name, neighborhood, character ----
    const STEPS = 4;
    let creator = null;
    function setup(step) {
      creator?.dispose(); creator = null;
      const s = st();
      const dots = h('div', { class: 'steps' }, Array.from({ length: STEPS }, (_, i) => h('i', { class: i <= step ? 'on' : '' })));
      const nav = (canNext = () => true) => h('div', { class: 'ob-actions' },
        step > 0 ? h('button', { class: 'btn ghost', onclick: () => setup(step - 1) }, t('back')) : null,
        h('button', { class: 'btn primary', onclick: () => { if (canNext()) step + 1 < STEPS ? setup(step + 1) : done(); } }, step + 1 < STEPS ? t('continue') : t('start_playing')));
      if (step === 0) {
        screen(dots, h('h2', {}, icon('globe'), ' ', t('choose_language')),
          h('div', { class: 'choice-row' }, ['he', 'en'].map((l) => h('button', { class: `choice ${getLang() === l ? 'on' : ''}`, onclick: () => { setLang(l); s.settings.lang = l; setup(0); } }, h('div', { class: 'ci lang-badge' }, l === 'he' ? 'א' : 'A'), l === 'he' ? 'עברית' : 'English'))),
          nav());
      } else if (step === 1) {
        const inp = h('input', { value: s.profile.charName, placeholder: t('char_name'), maxlength: 16 });
        const err = h('div', { class: 'err' });
        screen(dots, h('h2', {}, icon('pencil'), ' ', t('choose_char_name')), h('p', { class: 'hint' }, t('char_name_hint')), inp, err,
          nav(() => { const v = inp.value.trim(); if (v.length < 2) { err.textContent = t('err_name'); return false; } s.profile.charName = v.slice(0, 16); return true; }));
        inp.focus();
      } else if (step === 2) {
        screen(dots, h('h2', {}, icon('home'), ' ', t('choose_neighborhood')),
          h('div', { class: 'hood-grid' }, NEIGHBORHOODS.map((n) => h('button', { class: `hood ${s.profile.neighborhood === n.id ? 'on' : ''}`, style: { '--c': DISTRICTS[n.id].color }, onclick: () => { s.profile.neighborhood = n.id; s.profile.home = n.home; setup(2); } },
            h('div', { class: 'ci' }, n.icon), h('b', {}, L(DISTRICTS[n.id].name)), h('small', {}, L(n.desc)), h('small', { class: 'home-name' }, '🔑 ' + L(placeById[n.home].name))))),
          nav());
      } else if (step === 3) {
        const host = h('div', {});
        const card = screen(dots, h('h2', {}, icon('palette'), ' ', t('create_character')), host, nav());
        card.querySelector('.ob-card').classList.add('wide');
        creator = mountCreator(host, s.look, { mode: 'setup', onChange: (lk) => { s.look = lk; } });
        s.look = creator.look;
      }
    }
    async function done() {
      const s = st();
      if (creator) s.look = creator.look;
      creator?.dispose(); creator = null;
      try { s.profile.avatar = portrait(s.look, '#d9ccff', 72); } catch { /* ignore */ }
      s.profile.username = api.session.username;
      await saveNow('setup');
      finish();
    }

    if (api.session) afterLogin().catch(() => { api.setSession(null); welcome(); });
    else welcome();
  });
}
