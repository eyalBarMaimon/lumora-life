// Special areas inside the city (see game/embeds.js). at = the middle of the area on the city map; everything in the files is local to it.
// An area is a circle (radius) or a rectangle (half = half its width and depth).
import { HOODS_AT } from '../data.js';
const tx = (en, he) => ({ en, he });
export const AREAS = {
  forest: { id: 'forest', at: [-85, -360], radius: 89, size: 200, view: 230, live: 40, icon: 'wand', name: tx('Magic Forest', 'היער הקסום'), load: () => import('./forest.js') },
  lights: { id: 'lights', at: [-247, -104], half: [37.5, 45], radius: 59, size: 100, view: 260, live: 90, icon: 'bulb', name: tx('Square of Lights', 'כיכר האורות'), load: () => import('./lightpark.js') },
  hoods: { id: 'hoods', at: HOODS_AT, half: [208, 208], radius: 294, size: 416, view: 240, live: 60, icon: 'home', name: tx('Lumora Neighborhoods', 'שכונות לומורה'), load: () => import('./hoods.js') },
  clouds: { id: 'clouds', at: [90, -268], radius: 27, size: 60, view: 380, live: 130, icon: 'balloon', name: tx('Cloud Climb', 'מסלול העננים'), load: () => import('./clouds.js') },
};
// how far a point is from the edge of an area (0 inside it)
export const areaGap = (a, x, z) => (a.half ? Math.hypot(Math.max(0, Math.abs(x - a.at[0]) - a.half[0]), Math.max(0, Math.abs(z - a.at[1]) - a.half[1])) : Math.max(0, Math.hypot(x - a.at[0], z - a.at[1]) - a.radius));
export const inArea = (a, x, z, m = 0) => (a.half ? Math.abs(x - a.at[0]) < a.half[0] + m && Math.abs(z - a.at[1]) < a.half[1] + m : Math.hypot(x - a.at[0], z - a.at[1]) < a.radius + m);
