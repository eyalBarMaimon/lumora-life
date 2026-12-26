// Classes of the community center: who teaches, when, where and what is taught.
const tx = (en, he) => ({ en, he });
export const CLASS_LEN = 120, JOIN_EARLY = 10, JOIN_LATE = 90, COURSE = 4;     // game minutes / meetings in a course

const look = (o) => ({ skin: 0xf1c7a5, hair: 'short', hairColor: 0x3b2516, face: 'smile', lips: 'smile', top: 'top_tee_white', bottom: 'bot_leggings', shoes: 'shoes_white', ...o });
export const TEACHERS = {
  neta: { name: tx('Dr. Neta Gal', 'ד״ר נטע גל'), look: look({ skin: 0xc98d62, hair: 'bun', hairColor: 0x7a2f1a, top: 'top_shirt_white', bottom: 'bot_jeans', glasses: 'glasses_square' }) },
  gil: { name: tx('Gil Hidon', 'גיל חידון'), look: look({ skin: 0xe0ac7e, hairColor: 0xd9a441, top: 'top_shirt_plaid', bottom: 'bot_chinos' }) },
  noa: { name: tx('Noa Ritam', 'נועה ריתם'), look: look({ hair: 'pony', hairColor: 0x6b2f1a, top: 'top_crop_pink', bottom: 'bot_joggers', shoes: 'shoes_high' }) },
  maya: { name: tx('Maya Shalev', 'מאיה שלו'), look: look({ skin: 0xc98d62, hair: 'bun', hairColor: 0x24150f, top: 'top_tank_mint', bottom: 'bot_leggings' }) },
  kenji: { name: tx('Sensei Kenji', 'סנסיי קנג׳י'), look: look({ skin: 0xe9bd94, hairColor: 0x15151c, top: 'top_shirt_white', bottom: 'bot_jeans_white', hat: 'hat_headband' }) },
  tamar: { name: tx('Tamar Tzivoni', 'תמר צבעוני'), look: look({ hair: 'bob', hairColor: 0xc0503a, top: 'top_tee_stripe', bottom: 'bot_jeans', hat: 'hat_beret', glasses: 'glasses_round' }) },
  marco: { name: tx('Chef Marco', 'שף מרקו'), look: look({ skin: 0xe0ac7e, hairColor: 0x2b1a10, top: 'top_shirt_white', bottom: 'bot_pants_black', shoes: 'shoes_black', necklace: null }) },
  adam: { name: tx('Adam Meitar', 'אדם מיתר'), look: look({ skin: 0x8d5a3b, hairColor: 0x15151c, top: 'top_shirt_plaid', bottom: 'bot_jeans', glasses: 'glasses_square' }) },
  rotem: { name: tx('Rotem Sippur', 'רותם סיפור'), look: look({ hair: 'bob', hairColor: 0x3b2516, top: 'top_sweater_cream', bottom: 'bot_chinos', glasses: 'glasses_round' }) },
};

// one free activity in the library every day of the week, on the little stage between the shelves
const lib = (id, kind, day, teacher, icon, color, name, desc, o = {}) => ({ id, kind, event: true, room: 'stage', teacher, icon, color, days: [day], hour: 16, price: 0, need: { fun: 22, energy: -2 }, name, desc, ...o });
export const LIBRARY = [
  lib('lib_story', 'story', 0, 'rotem', 'bookOpen', '#ff8a2b', tx('Story hour', 'שעת סיפור'), tx('A new picture story every week, told page by page, with questions at the end.', 'בכל שבוע סיפור מצויר חדש, עמוד אחר עמוד, ושאלות בסוף.')),
  lib('lib_hunt', 'hunt', 1, 'rotem', 'search', '#2aa198', tx('Great book hunt', 'מצוד הספרים הגדול'), tx('Solve riddles and find the hidden glowing books all over the library.', 'פותרים חידות ומוצאים את הספרים הזוהרים שהוחבאו בכל הספרייה.'), { need: { fun: 25, energy: -5 } }),
  lib('lib_mark', 'paint', 2, 'tamar', 'palette', '#ff5c8a', tx('Bookmark workshop', 'סדנת סימניות'), tx('Paint a bookmark of your own.', 'מציירים סימנייה אישית.'), { theme: 'bookmark' }),
  lib('lib_lab', 'lab', 3, 'neta', 'flask', '#3f9bff', tx('Science hour: volcano', 'שעת מדע: הר געש'), tx('Measure, pour and make a volcano erupt.', 'מודדים, שופכים וגורמים להר געש להתפרץ.')),
  lib('lib_memory', 'memory', 4, 'rotem', 'grid', '#7c5cff', tx('Memory tournament', 'טורניר זיכרון'), tx('Find more pairs than your opponent.', 'מוצאים יותר זוגות מהיריב.')),
  lib('lib_quiz', 'trivia', 5, 'gil', 'trophy', '#f2a900', tx('Friday quiz', 'חידון יום שישי'), tx('Eight fast questions against two other readers.', 'שמונה שאלות מהירות מול שני קוראים אחרים.')),
  lib('lib_write', 'maker', 6, 'rotem', 'book', '#3fae5a', tx('Write your own story', 'כותבים סיפור'), tx('Choose a hero, a place and an ending, and get a picture book of your own.', 'בוחרים גיבור, מקום וסוף, ומקבלים ספר מצויר משלכם.')),
];

export const CLASSES = [
  ...LIBRARY,
  { id: 'dance', kind: 'moves', room: 'studio', teacher: 'noa', icon: 'music', color: '#ff5c8a', days: [0, 2, 4], hour: 17, price: 8, need: { fun: 25, energy: -6 }, beat: 2.5,
    name: tx('Hip-hop dance', 'ריקוד היפ־הופ'), desc: tx('Learn the moves, then dance the whole routine with the group.', 'לומדים את הצעדים ורוקדים עם הקבוצה כוריאוגרפיה שלמה.') },
  { id: 'yoga', kind: 'moves', room: 'studio', teacher: 'maya', icon: 'leaf', color: '#2fbf8a', days: [1, 3, 5], hour: 9, price: 6, need: { fun: 12, energy: 18 }, beat: 3.6,
    name: tx('Morning yoga', 'יוגה של בוקר'), desc: tx('Slow breathing and calm poses. You leave with more energy.', 'נשימות איטיות ותנוחות רגועות. יוצאים עם יותר אנרגיה.') },
  { id: 'karate', kind: 'moves', room: 'studio', teacher: 'kenji', icon: 'bolt', color: '#ff8a2b', days: [1, 3, 6], hour: 17, price: 8, need: { fun: 20, energy: -8 }, beat: 2.7,
    name: tx('Karate', 'קראטה'), desc: tx('Bow, blocks, punches and kicks, taught step by step.', 'קידה, חסימות, אגרופים ובעיטות, צעד אחר צעד.') },
  { id: 'art', kind: 'paint', room: 'art', teacher: 'tamar', icon: 'palette', color: '#3f9bff', days: [0, 2, 5], hour: 11, price: 7, need: { fun: 28, energy: -2 },
    name: tx('Painting', 'ציור'), desc: tx('Paint a real picture on a canvas. It is hung in your gallery on the wall.', 'מציירים תמונה אמיתית על קנבס. היא נתלית בגלריה שלך על הקיר.') },
  { id: 'cooking', kind: 'cook', room: 'kitchen', teacher: 'marco', icon: 'food', color: '#ff7043', days: [1, 4, 6], hour: 12, price: 10, need: { fun: 20, energy: -4 },
    name: tx('Cooking', 'בישול'), desc: tx('Mix, knead, chop and bake with the chef. Take the food home.', 'מערבבים, לשים, חותכים ואופים עם השף. את האוכל לוקחים הביתה.') },
  { id: 'piano', kind: 'music', room: 'music', teacher: 'adam', icon: 'mic', color: '#7c5cff', days: [0, 3, 4], hour: 14, price: 8, need: { fun: 24, energy: -2 },
    name: tx('Piano', 'פסנתר'), desc: tx('Repeat the teacher\'s notes and play a full song in a small recital.', 'חוזרים אחרי המורה ומנגנים שיר שלם בקונצרט קטן.') },
  { id: 'cover', kind: 'paint', room: 'library', teacher: 'rotem', icon: 'book', color: '#7a4b2a', days: [], hour: 0, price: 5, soloPrice: 5, need: { fun: 25, energy: -2 }, theme: 'cover',
    name: tx('Book-cover workshop', 'סדנת עיצוב כריכות'), desc: tx('Design and paint a cover for your own book.', 'מעצבים ומציירים כריכה לספר משלכם.') },
];
export const libraryDay = (wd) => LIBRARY.find((d) => d.days.includes(wd));
export const classById = Object.fromEntries(CLASSES.map((c) => [c.id, c]));
export const soloPrice = (c) => c.soloPrice ?? c.price * 2;
export const LEVELS = [[0, tx('Beginner', 'מתחילים')], [4, tx('Intermediate', 'ממשיכים')], [10, tx('Advanced', 'מתקדמים')], [20, tx('Master', 'מאסטר')]];
export const levelOf = (n) => LEVELS.reduce((r, x) => (n >= x[0] ? x : r), LEVELS[0]);

// limb angles: [thighL, thighR, kneeL, kneeR, armL, armR, elbowL, elbowR, armSideL, armSideR]
const P = (s, o = {}) => ({ s, ...o });
export const MOVES = {
  dance: [
    { id: 'up', name: tx('Hands up', 'ידיים למעלה'), pose: P([-0.1, -0.1, 0.25, 0.25, -2.9, -2.9, -0.2, -0.2, 0.2, 0.2], { bob: 0.14 }) },
    { id: 'wide', name: tx('Open wide', 'פתיחה לצדדים'), pose: P([0, 0, 0.1, 0.1, 0, 0, -0.1, -0.1, 1.5, 1.5], { ls: [0.32, 0.32], bob: 0.12, y: -0.03 }) },
    { id: 'star', name: tx('Disco point', 'דיסקו'), pose: P([0, -0.15, 0.1, 0.4, 0, 0, -0.1, -0.3, 0.6, 2.5], { sz: 0.18, bob: 0.1 }) },
    { id: 'kick', name: tx('Kick', 'בעיטת קצב'), pose: P([0.05, -1.2, 0.15, 0.1, -1.3, 0.7, -0.4, -0.3, 0.2, 0.2], { sx: -0.1 }) },
    { id: 'low', name: tx('Get low', 'לרדת למטה'), pose: P([-1.1, -1.1, 1.7, 1.7, -1.4, -1.4, -0.4, -0.4, 0.3, 0.3], { y: -0.24, sx: 0.2, bob: 0.08 }) },
    { id: 'spin', name: tx('Spin', 'סיבוב'), spin: true, pose: P([0, -0.6, 0.1, 1.3, -0.6, -0.6, -1.6, -1.6, 0.9, 0.9]) },
  ],
  yoga: [
    { id: 'mountain', name: tx('Mountain', 'תנוחת ההר'), pose: P([0, 0, 0, 0, -3.0, -3.0, 0, 0, 0.02, 0.02], { hx: -0.2 }) },
    { id: 'tree', name: tx('Tree', 'תנוחת העץ'), pose: P([0, -0.75, 0, 2.2, -2.95, -2.95, -0.35, -0.35, 0.12, 0.12], { ls: [0, 0.75] }) },
    { id: 'warrior', name: tx('Warrior', 'תנוחת הלוחם'), pose: P([-1.05, 0.65, 1.05, 0.1, 0, 0, 0, 0, 1.5, 1.5], { y: -0.2 }) },
    { id: 'chair', name: tx('Chair', 'תנוחת הכיסא'), pose: P([-1.25, -1.25, 1.45, 1.45, -2.6, -2.6, 0, 0, 0.1, 0.1], { y: -0.26, sx: 0.3 }) },
    { id: 'fold', name: tx('Forward fold', 'כפיפה קדימה'), pose: P([0, 0, 0.12, 0.12, -1.5, -1.5, -0.1, -0.1, 0.05, 0.05], { sx: 1.35, hx: 0.3 }) },
    { id: 'lotus', name: tx('Lotus', 'תנוחת הלוטוס'), pose: P([-1.35, -1.35, 2.3, 2.3, -0.75, -0.75, -0.7, -0.7, 0.35, 0.35], { ls: [0.75, 0.75], y: -0.5 }) },
  ],
  karate: [
    { id: 'bow', name: tx('Bow', 'קידה'), pose: P([0, 0, 0, 0, 0.1, 0.1, -0.1, -0.1, 0, 0], { sx: 0.75, hx: 0.2 }) },
    { id: 'horse', name: tx('Horse stance', 'עמידת סוס'), pose: P([-0.55, -0.55, 0.9, 0.9, 0.5, 0.5, -1.9, -1.9, 0.15, 0.15], { ls: [0.45, 0.45], y: -0.17 }) },
    { id: 'punch', name: tx('Punch', 'אגרוף'), pose: P([-0.6, 0.4, 0.7, 0.1, 0.5, -1.55, -1.9, 0, 0.1, 0], { y: -0.08, sy: 0.3 }) },
    { id: 'high', name: tx('High block', 'חסימה גבוהה'), pose: P([-0.4, 0.3, 0.5, 0.1, -2.5, 0.5, -1.3, -1.9, 0.1, 0.1], { y: -0.05 }) },
    { id: 'lowb', name: tx('Low block', 'חסימה נמוכה'), pose: P([-0.6, 0.4, 0.7, 0.1, -0.55, 0.5, 0, -1.9, 0.4, 0.1], { y: -0.08, sx: 0.1 }) },
    { id: 'front', name: tx('Front kick', 'בעיטה קדמית'), pose: P([0.05, -1.55, 0.2, 0.05, -0.7, -0.7, -1.8, -1.8, 0.15, 0.15], { sx: -0.18 }) },
  ],
};
