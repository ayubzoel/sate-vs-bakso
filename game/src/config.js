// SATE VS BAKSO — Night Market Duel. Every tuning number and colour in one place.
// The playfield is a fixed 1280x480 logical area; the canvas is exactly that size,
// so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 480, groundY: 400, leftBound: 56, rightBound: 1224 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const GRAVITY = 2300;
export const JUMP_VELOCITY = 760;

/** A round lasts this long; the higher health wins when it runs out. */
export const ROUND_SECONDS = 60;
/** Rounds to win the match. */
export const ROUNDS_TO_WIN = 2;

export const FIGHTERS = {
  sate: {
    id: 'sate',
    name: 'SATE',
    fullName: 'Sate the Swift',
    tagline: 'Lightning skewers from the satay cart',
    width: 58,
    height: 148,
    walkSpeed: 275,
    punch: { startup: 4, active: 3, recovery: 8, reach: 82, damage: 5, push: 70, meter: 7 },
    kick: { startup: 8, active: 4, recovery: 14, reach: 122, damage: 9, push: 120, meter: 11 },
    special: { startup: 12, recovery: 18, cost: 50, damage: 12, speed: 560 },
    skin: '#e8703a',
    cloth: '#c22f2f',
    clothDark: '#8e1f1f',
    headband: '#ffd23e',
    accent: '#ff9d2e',
  },
  bakso: {
    id: 'bakso',
    name: 'BAKSO',
    fullName: 'Bakso the Strong',
    tagline: 'Unstoppable punches from the meatball bowl',
    width: 78,
    height: 138,
    walkSpeed: 205,
    punch: { startup: 6, active: 3, recovery: 10, reach: 86, damage: 7, push: 90, meter: 8 },
    kick: { startup: 10, active: 4, recovery: 16, reach: 112, damage: 12, push: 140, meter: 13 },
    special: { startup: 14, recovery: 20, cost: 50, damage: 14, speed: 430 },
    skin: '#a9714b',
    cloth: '#3f6fb5',
    clothDark: '#2a4d82',
    headband: '#f2ead8',
    accent: '#7fb3e8',
  },
};

export const PALETTE = {
  skyTop: '#2b1b4d',
  skyMid: '#7a2d5e',
  skyLow: '#e8703a',
  moon: '#ffe9a8',
  farSkyline: '#3a2358',
  nearSkyline: '#2a1745',
  stallRed: '#b03030',
  stallCream: '#f2e3c6',
  stallGreen: '#2f7d4f',
  ground: '#4a2c1c',
  groundTop: '#6b4226',
  plank: '#5a3a22',
  crowd: '#1d1030',
  lantern: '#ff5340',
  lanternGlow: '#ffb03a',
  bulb: '#ffe9a8',
  text: '#fff6e0',
  muted: '#d8c8b8',
  hudBack: '#1d1030',
  hudFrame: '#fff6e0',
  healthHigh: '#58d158',
  healthMid: '#ffd23e',
  healthLow: '#ff5340',
  meter: '#ffb03a',
  meterFull: '#ffe95e',
  banner: '#ff5340',
  bannerText: '#fff6e0',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
