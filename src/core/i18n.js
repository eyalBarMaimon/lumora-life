// Hebrew / English with RTL / LTR switching.
import { STRINGS } from './strings.js';
import { store } from './storage.js';
import { bus } from './events.js';

let lang = store.getItem('lumora.lang') || 'he';
export const getLang = () => lang;

export function setLang(l) {
  lang = l === 'en' ? 'en' : 'he';
  store.setItem('lumora.lang', lang);
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'he' ? 'rtl' : 'ltr';
  bus.emit('lang', lang);
}

// t('key', {n: 3}) -> translated string with {n} placeholders filled
export function t(key, vars) {
  const entry = STRINGS[key];
  let s = entry ? (entry[lang] ?? entry.en) : key;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, v);
  return s;
}
// L({en, he}) -> text in the current language (strings pass through)
export const L = (obj) => (obj == null ? '' : typeof obj === 'string' || typeof obj === 'number' ? String(obj) : obj[lang] ?? obj.en);

setLang(lang);
