// Monsoon Derby — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** A match lasts 3 minutes of playing time (the clock only runs while the ball is live). */
export const MATCH_SECONDS = 180;

/** The pitch rectangle, inside the stands and advertising boards. */
export const PITCH = { x: 90, y: 100, width: 1100, height: 520 };
export const GOAL = { mouthTop: 285, mouthBottom: 435, depth: 26 };

export const PLAYER = {
  radius: 13,
  speed: 168,
  sprintSpeed: 228,
  keeperSpeed: 205,
  staminaMax: 100,
  sprintDrain: 22,
  staminaRegen: 14,
  tackleRange: 15,
  possessRange: 18,
  dribbleOffset: 19,
  shootCooldown: 5,
};

export const BALL = {
  radius: 8,
  maxShotSpeed: 640,
  passSpeed: 390,
  dribbleSpeed: 300,
  /** Exponential damping per second while rolling on the wet turf. */
  damping: 0.55,
  looseSpeed: 60,
};

export const AI = {
  /** How far from its anchor a supporting player drifts toward the ball. */
  supportPull: 0.38,
  /** Distance at which a carrier counts as pressed and looks to pass or dodge. */
  pressRange: 34,
  /** Shoot when closer than this to the goal mouth centre and roughly facing it. */
  shootRange: 250,
  shootAngleDeg: 38,
  /** Chance a tackle wins the ball, rolled once per tackle window. */
  tackleWin: 0.5,
  tackleWindow: 0.3,
  /** Seconds a carrier is pinned before the presser forces a decision. */
  pressDecide: 0.55,
};

export const PHASE = {
  kickoff: 0.8,
  celebrate: 2.2,
  deadBall: 0.6,
};

export const TEAMS = {
  home: {
    name: 'Rainport Rovers',
    short: 'RAI',
    kit: '#14b8a6',
    kitDark: '#0f766e',
    trim: '#f8fafc',
    keeperKit: '#facc15',
    players: [
      { number: 1, name: 'M. Osei', role: 'GK' },
      { number: 2, name: 'D. Kovac', role: 'DF' },
      { number: 4, name: 'T. Walsh', role: 'DF' },
      { number: 7, name: 'R. Duarte', role: 'FW' },
      { number: 9, name: 'S. Lindt', role: 'FW' },
    ],
  },
  away: {
    name: 'Beacon Athletic',
    short: 'BEA',
    kit: '#f59e0b',
    kitDark: '#b45309',
    trim: '#1c1917',
    keeperKit: '#ef4444',
    players: [
      { number: 1, name: 'P. Novak', role: 'GK' },
      { number: 3, name: 'A. Ferrer', role: 'DF' },
      { number: 5, name: 'C. Doyle', role: 'DF' },
      { number: 8, name: 'N. Haddad', role: 'FW' },
      { number: 10, name: 'E. Sorensen', role: 'FW' },
    ],
  },
};

/** Kickoff formation anchors, as fractions of the pitch (home attacks right). */
export const FORMATION = {
  GK: { x: 0.04, y: 0.5 },
  DF: [{ x: 0.24, y: 0.3 }, { x: 0.26, y: 0.7 }],
  FW: [{ x: 0.42, y: 0.38 }, { x: 0.44, y: 0.62 }],
};

export const PALETTE = {
  skyTop: '#0b1026',
  skyBottom: '#1e2a4a',
  stand: '#232a3d',
  standDark: '#161c2c',
  boardA: '#0ea5e9',
  boardB: '#f59e0b',
  boardC: '#e2e8f0',
  pitchA: '#2f7d32',
  pitchB: '#2a6e2d',
  pitchLine: 'rgba(255,255,255,0.85)',
  text: '#f1f5f9',
  muted: '#94a3b8',
  panel: 'rgba(10,14,28,0.82)',
  gold: '#fbbf24',
  rain: 'rgba(174,194,224,0.45)',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best result is kept between visits (this browser only). */
export const BEST_KEY = 'monsoon-derby.best';
