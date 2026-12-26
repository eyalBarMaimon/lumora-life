// The films of Galaxy Cinema: three classics, and the ones that are shot in the city and join after their premiere.
import { FOX } from './fox.js';
import { WHALE } from './whale.js';
import { ROBOT } from './robot.js';
import { AGENT, DUCKS, SUMMER } from './lumora.js';
import { st } from '../core/state.js';
import { withTakes } from './takes.js';
export const CLASSICS = [FOX, WHALE, ROBOT];
export const MADE = [AGENT, DUCKS, SUMMER];
export const FILMS = [...MADE, ...CLASSICS];
export const nowShowing = () => { const out = st().movies?.out || []; return [...MADE.filter((f) => out.includes(f.id)).reverse(), ...CLASSICS]; };
export const filmById = (id) => FILMS.find((f) => f.id === id);
export const filmLength = (f) => withTakes(f).shots.reduce((a, s) => a + s.d, 0);
