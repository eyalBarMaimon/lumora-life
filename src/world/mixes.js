// Perfumes the player mixes in the duty free: three scents out of eight. Every mix has a name of its own and waits in the bag.
export const SCENTS = [
  ['rose', 'ורד', 'Rose', 0xff6fa8], ['sea', 'ים', 'Sea', 0x3fb8e8], ['vanilla', 'וניל', 'Vanilla', 0xffe3a8], ['forest', 'יער', 'Forest', 0x4caf6d],
  ['citrus', 'הדרים', 'Citrus', 0xffb52e], ['cloud', 'ענן', 'Cloud', 0xe6e0ff], ['berry', 'פירות יער', 'Berries', 0x9b4fd0], ['spark', 'נצנוץ', 'Sparkle', 0xff8a5c],
];
export const mixId = (list) => 'mix_' + [...list].sort((a, b) => a - b).join('');
export const mixColor = (list) => { let r = 0, g = 0, b = 0; for (const i of list) { const c = SCENTS[i][3]; r += c >> 16; g += (c >> 8) & 255; b += c & 255; } const n = Math.max(1, list.length), f = (v) => Math.round(v / n); return (f(r) << 16) | (f(g) << 8) | f(b); };
export const mixGoods = () => { const out = []; for (let a = 0; a < 8; a++) for (let b = a + 1; b < 8; b++) for (let c = b + 1; c < 8; c++) { const q = [a, b, c]; out.push({ id: mixId(q), icon: '🧴', price: 30, fun: 20, energy: 4, use: 'smell', name: { en: `My perfume: ${q.map((i) => SCENTS[i][2].toLowerCase()).join(', ')}`, he: `הבושם שלי: ${q.map((i) => SCENTS[i][1]).join(', ')}` } }); } return out; };
