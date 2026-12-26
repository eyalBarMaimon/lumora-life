// What happens in every place outside the city, and when. One list for all: the events app, the card you get when you arrive and the show itself
// (game/regionevents.js) read from here. kind: dance, parade, fireworks, or a show of the world itself (robot, sumo, kaiju). at = where it stands.
const tx = (en, he) => ({ en, he });
const e = (id, kind, from, to, name, text, icon, o = {}) => ({ id, kind, h: [from, to], name, text, icon, ...o });
export const EVENTS = {
  sakura: [
    e('sumo', 'sumo', 10, 12, tx('Sumo tournament', 'טורניר סומו'), tx('A victory over Big Dai pays double!', 'ניצחון על דאי הגדול שווה כפול!'), 'trophy', { at: [-68, 25] }),
    e('kaiju', 'kaiju', 13, 15, tx('Kaijiro’s bubble show', 'מופע הבועות של קאיג׳ירו'), tx('The giant of the bay jumps, dances and blows bubbles.', 'הענק מהמפרץ קופץ, רוקד ומפריח בועות.'), 'fish', { at: [118, 14] }),
    e('robot', 'robot', 16, 18, tx('Tetsu the robot dances', 'טטסו הרובוט רוקד'), tx('A robot as tall as a tower, music and beams of light.', 'רובוט בגובה מגדל, מוזיקה וקרני אור.'), 'gamepad', { at: [30, -12] }),
    e('bon', 'dance', 18, 20, tx('Lantern dance', 'ריקוד הפנסים'), tx('Dancers and drums on the festival square. Everybody joins in!', 'רקדנים ותופים בכיכר הפסטיבל. כולם מצטרפים!'), 'confetti', { at: [-56, 89] }),
    e('hanabi', 'fireworks', 20, 23, tx('Hanabi: the great fireworks', 'הנאבי: הזיקוקים הגדולים'), tx('The whole sky of Sakura turns into flowers of light.', 'כל השמיים של סאקורה הופכים לפרחים של אור.'), 'sparkle', { at: [108, -14] }),
    e('cosplay', 'parade', 11, 16, tx('Costume parade', 'מצעד התחפושות'), tx('Heroes, cats and robots march at the great crossing.', 'גיבורים, חתולים ורובוטים צועדים בצומת הגדול.'), 'users', { at: [0, 66], days: [5, 6] }),
  ],
  orienta: [
    e('tea', 'dance', 10, 13, tx('Fan dance', 'ריקוד המניפות'), tx('A morning of dance in front of the palace.', 'בוקר של ריקוד מול הארמון.'), 'flower', { at: [0, 34] }),
    e('dragon', 'parade', 15, 18, tx('Dragon parade', 'תהלוכת הדרקון'), tx('Drums, masks and a very long dragon.', 'תופים, מסכות ודרקון ארוך במיוחד.'), 'castle', { at: [16, 40] }),
    e('lanterns', 'fireworks', 19, 22, tx('Night of a thousand lanterns', 'ליל אלף הפנסים'), tx('Lights over the wishing pond and the palace.', 'אורות מעל אגם המשאלות והארמון.'), 'moonItem', { at: [-60, 60] }),
  ],
  paradise: [
    e('hula', 'dance', 11, 14, tx('Hula on the beach', 'הולה על החוף'), tx('Flower necklaces, drums and warm sand.', 'שרשראות פרחים, תופים וחול חם.'), 'surf', { at: [4, 86] }),
    e('carnival', 'parade', 15, 18, tx('Island carnival', 'קרנבל האי'), tx('Feathers, music and dancing between the palms.', 'נוצות, מוזיקה וריקודים בין הדקלים.'), 'confetti', { at: [30, 80] }),
    e('sunset', 'fireworks', 19, 22, tx('Fireworks over the sea', 'זיקוקים מעל הים'), tx('The best seat is a sun lounger.', 'המקום הכי טוב הוא מיטת שיזוף.'), 'sparkle', { at: [-10, 88] }),
  ],
  metropolis: [
    e('street', 'dance', 11, 14, tx('Street dance battle', 'קרב ריקודי רחוב'), tx('The best crews of Metropolis meet on Neon Square.', 'הלהקות הכי טובות של מטרופולין נפגשות בכיכר הניאון.'), 'headphones', { at: [42, 26] }),
    e('fashion', 'parade', 15, 18, tx('Fashion parade', 'מצעד אופנה'), tx('A runway in the middle of the street.', 'מסלול תצוגה באמצע הרחוב.'), 'hanger', { at: [42, 20] }),
    e('skyline', 'fireworks', 20, 23, tx('Skyline light show', 'מופע האורות של קו הרקיע'), tx('Fireworks between the skyscrapers.', 'זיקוקים בין גורדי השחקים.'), 'city', { at: [30, 26] }),
  ],
  volcania: [
    e('fire', 'dance', 11, 14, tx('Fire dance', 'ריקוד האש'), tx('Hot rhythms at the foot of the volcano.', 'מקצבים חמים למרגלות הר הגעש.'), 'fire', { at: [0, 62] }),
    e('dino', 'parade', 15, 18, tx('Dinosaur parade', 'מצעד הדינוזאורים'), tx('Everybody dresses up and roars.', 'כולם מתחפשים ושואגים.'), 'paw', { at: [14, 66] }),
    e('eruption', 'fireworks', 19, 22, tx('Eruption of colours', 'התפרצות הצבעים'), tx('Tonight the volcano throws colours and not lava.', 'הלילה הר הגעש יורק צבעים במקום לבה.'), 'sparkle', { at: [-12, 62] }),
  ],
  snow: [e('skate', 'dance', 11, 15, tx('Ice party', 'מסיבת הקרח'), tx('Dancing keeps you warm!', 'כשרוקדים לא קר!'), 'snow'), e('flare', 'fireworks', 18, 22, tx('Lights over the snow', 'אורות מעל השלג'), tx('Fireworks above the white mountain.', 'זיקוקים מעל ההר הלבן.'), 'sparkle')],
  desert: [e('drums', 'dance', 11, 15, tx('Desert drums', 'תופי המדבר'), tx('A circle of dancers at the oasis.', 'מעגל רוקדים ליד נווה המדבר.'), 'sun'), e('stars', 'fireworks', 19, 23, tx('Night of the golden stars', 'ליל כוכבי הזהב'), tx('A shining sky above the dunes.', 'שמיים זוהרים מעל הדיונות.'), 'sparkle')],
  skyisle: [e('cloud', 'dance', 11, 15, tx('Cloud ball', 'נשף העננים'), tx('The softest dance floor in the world.', 'רחבת הריקודים הכי רכה בעולם.'), 'cloud'), e('rainbow', 'fireworks', 18, 22, tx('Rainbow sparks', 'ניצוצות הקשת'), tx('Colours burst between the islands.', 'צבעים מתפוצצים בין האיים.'), 'sparkle')],
  crystal: [e('shine', 'dance', 11, 15, tx('Crystal dance', 'ריקוד הקריסטלים'), tx('Every step makes the bay shine.', 'כל צעד מאיר את המפרץ.'), 'gem'), e('glow', 'fireworks', 18, 22, tx('Glowing bay night', 'ליל המפרץ הזוהר'), tx('Fireworks that look like crystals.', 'זיקוקים שנראים כמו קריסטלים.'), 'sparkle')],
  pirate: [e('jig', 'dance', 11, 15, tx('Pirate party', 'מסיבת פיראטים'), tx('Yo-ho-ho! Everybody dances on the beach.', 'יו־הו־הו! כולם רוקדים על החוף.'), 'flag'), e('cannons', 'fireworks', 18, 22, tx('Cannon fireworks', 'זיקוקי התותחים'), tx('The pirates shoot colours only.', 'הפיראטים יורים רק צבעים.'), 'sparkle')],
  whale: [e('song', 'dance', 11, 15, tx('Whale song dance', 'ריקוד שירת הלווייתן'), tx('Dance slowly, he is singing.', 'לרקוד לאט, הוא שר.'), 'fish'), e('tide', 'fireworks', 18, 22, tx('Lighthouse lights', 'אורות המגדלור'), tx('The lighthouse opens a night of fireworks.', 'המגדלור פותח ערב זיקוקים.'), 'sparkle')],
  shadow: [e('shades', 'dance', 11, 22, tx('Shadow ball', 'נשף הצללים'), tx('Even the shadows dance tonight.', 'הערב אפילו הצללים רוקדים.'), 'moon')],
};
// the events of a place on a day (0 = Sunday), sorted by time
export const eventsOn = (id, weekday) => (EVENTS[id] || []).filter((q) => !q.days || q.days.includes(weekday)).sort((a, b) => a.h[0] - b.h[0]);
