// BELLHOLLOW — design constants.
// The hollow under the bell tower re-rings itself: every bell toll swings
// the bronze gates, so a corridor you trusted may be shut when you return.
// Twelve labyrinths, five kinds of warden, forty-eight moon-relics, one
// brass key per labyrinth, and a map that only fills where your feet went.

export const VIEW_W = 1280;
export const VIEW_H = 800;

// Maze playfield inside the canvas; the right rail holds HUD + minimap.
export const FIELD = { x: 28, y: 92, w: 876, h: 676 };
export const RAIL = { x: 928, y: 92, w: 324, h: 676 };

export const DIFFICULTIES = [
  { id: 'wanderer', name: 'Wanderer', wardenSpeed: 1.55, bellEvery: 26, hearts: 4, timeMul: 1.35, blurb: 'Slow wardens, long bells' },
  { id: 'runner', name: 'Bell-Runner', wardenSpeed: 2.15, bellEvery: 20, hearts: 3, timeMul: 1.0, blurb: 'The intended toll' },
  { id: 'nightmare', name: 'Nightmare Toll', wardenSpeed: 2.8, bellEvery: 15, hearts: 3, timeMul: 0.8, blurb: 'Fast wardens, short bells' },
];

// Twelve named labyrinths. Sizes are odd so the carver's cells align.
// relics across all twelve sum to 48; wardens lists the kinds on patrol.
export const LEVELS = [
  { name: 'The Narthex', sub: 'First stones, first toll', w: 15, h: 11, relics: 2, gates: 2, wardens: ['sleeper'], par: 55 },
  { name: 'Candle Run', sub: 'Wax on every corner', w: 17, h: 11, relics: 3, gates: 3, wardens: ['sleeper'], par: 70 },
  { name: 'The Vestry Loop', sub: 'Robes, dust, one key', w: 19, h: 13, relics: 3, gates: 3, wardens: ['patroller'], par: 85 },
  { name: 'Ropewalk', sub: 'Where the bell-ropes hang', w: 21, h: 13, relics: 3, gates: 4, wardens: ['patroller', 'sleeper'], par: 95 },
  { name: 'The Gloaming Stair', sub: 'Down is also a direction', w: 21, h: 15, relics: 4, gates: 4, wardens: ['hunter'], par: 110 },
  { name: 'Psalter Vault', sub: 'Every page a dead end', w: 23, h: 15, relics: 4, gates: 5, wardens: ['hunter', 'patroller'], par: 120 },
  { name: 'The Flooded Aisle', sub: 'Water remembers the way', w: 25, h: 15, relics: 4, gates: 5, wardens: ['hunter', 'sleeper'], par: 130 },
  { name: 'Choir of Gates', sub: 'Bronze answers bronze', w: 25, h: 17, relics: 4, gates: 6, wardens: ['hunter', 'patroller'], par: 145 },
  { name: 'The Sexton\u2019s Garden', sub: 'He buries shortcuts', w: 27, h: 17, relics: 5, gates: 6, wardens: ['stalker', 'patroller'], par: 160 },
  { name: 'Widow\u2019s Gallery', sub: 'She watches from above', w: 29, h: 17, relics: 5, gates: 7, wardens: ['stalker', 'hunter'], par: 175 },
  { name: 'The Undercroft', sub: 'The bell is louder here', w: 29, h: 19, relics: 5, gates: 7, wardens: ['stalker', 'hunter', 'patroller'], par: 190 },
  { name: 'Bellhollow Heart', sub: 'Ring it, then run', w: 31, h: 19, relics: 6, gates: 8, wardens: ['stalker', 'hunter', 'patroller', 'sleeper'], par: 215 },
];

// Five warden kinds. Each reads differently on the minimap and in the maze:
// sleeper wakes when you pass close, patroller walks a fixed beat, hunter
// chases by scent (BFS), stalker only moves while unobserved, and the
// bell-keeper (final labyrinth, second stalker slot re-skinned) guards keys.
export const WARDEN_KINDS = {
  sleeper: { name: 'Sleeper', colour: '#8d7fb8', eye: '#d9c8ff', speedMul: 0.85, sense: 3.2 },
  patroller: { name: 'Patroller', colour: '#5f8f7b', eye: '#c8ffe2', speedMul: 0.95, sense: 4.5 },
  hunter: { name: 'Hunter', colour: '#b8574d', eye: '#ffd2c8', speedMul: 1.0, sense: 7.5 },
  stalker: { name: 'Stalker', colour: '#4d5fb8', eye: '#c8d6ff', speedMul: 1.12, sense: 9 },
  keeper: { name: 'Bell-Keeper', colour: '#c9a13b', eye: '#fff0c8', speedMul: 1.05, sense: 6 },
};

export const COLOURS = {
  ink: '#0b0e1a', panel: '#141a2e', panelEdge: '#2c3760',
  stone: '#131a30', stoneTop: '#2a3760', stoneDark: '#0a0f20',
  floor: '#3d4c82', floorAlt: '#46568f', trail: '#5b6fae',
  gold: '#f2c14e', brass: '#d99a35', moon: '#bfe3ff',
  text: '#eef1ff', dim: '#9aa6cf', faint: '#66739f',
  exit: '#57e6a3', danger: '#ff7a6b', gate: '#e08a3c',
};

export const SCORE = { relic: 150, key: 100, heartKept: 200, parSecond: 12, stepSaved: 2 };
export const PLAYER_SPEED = 5.4; // tiles per second
export const STORE_KEY = 'bellhollow-v1';
