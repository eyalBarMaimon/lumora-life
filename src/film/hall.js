// measurements of the cinema hall, shared by the room and the show
export const SEATS = 10, SCREEN = { w: 9.25, h: 3.7, y: 2.2, z: -9.6 };
export const seatAt = (i) => { const r = Math.floor(i / SEATS), c = i % SEATS; return { r, c, x: -6.75 + c * 1.5, y: r * 0.25, z: -4.3 + r * 1.55 }; };
