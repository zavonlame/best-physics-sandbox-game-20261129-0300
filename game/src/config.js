// TUMBLEWORKS — configuration: world size, physics constants, part costs,
// challenge definitions and the palette. One place for every number the
// rest of the game reads, so a tweak here is a tweak everywhere.

export const WORLD = {
  width: 1280,
  height: 720,
  gravity: 0.55,
  damping: 0.995,
  constraintPasses: 10,
  // A beam snaps when its strain passes this fraction of its rest length.
  woodBreakStrain: 0.055,
  steelBreakStrain: 0.035,
  ropeBreakStrain: 0.16,
  // Stress at which a beam starts to glow red (fraction of break strain).
  stressGlow: 0.45,
};

export const PARTS = {
  wood:   { name: 'Wood beam',  cost: 10,  color: '#b07a3e', dark: '#7d5426', kind: 'beam',   breakStrain: WORLD.woodBreakStrain },
  steel:  { name: 'Steel beam', cost: 30,  color: '#8fa3b8', dark: '#5d6f82', kind: 'beam',   breakStrain: WORLD.steelBreakStrain },
  rope:   { name: 'Rope',       cost: 6,   color: '#c9a86a', dark: '#9a7d46', kind: 'rope',   breakStrain: WORLD.ropeBreakStrain },
  wheel:  { name: 'Wheel',      cost: 25,  color: '#3d3d4d', dark: '#23232e', kind: 'wheel',  radius: 16 },
  motor:  { name: 'Motor wheel',cost: 60,  color: '#c94f3d', dark: '#8f2f22', kind: 'motor',  radius: 16, power: 0.35 },
  balloon:{ name: 'Balloon',    cost: 40,  color: '#e25b7a', dark: '#a8324f', kind: 'balloon', lift: 0.42 },
  ball:   { name: 'Wrecking ball', cost: 20, color: '#4d4d5c', dark: '#2c2c38', kind: 'ball', radius: 18 },
  erase:  { name: 'Eraser',     cost: 0,   color: '#888888', dark: '#555555', kind: 'erase' },
};

export const PALETTE = {
  skyTop: '#7ec8e3',
  skyBottom: '#dcefb5',
  cliff: '#8a6f4d',
  cliffTop: '#6fa05a',
  ground: '#5c4632',
  hud: '#1d2733',
  hudText: '#f2ead8',
  accent: '#ffb03a',
  danger: '#e23b2e',
  ok: '#3fae5a',
};

// Four challenges: three with a goal, one open sandbox.
export const LEVELS = [
  {
    id: 'span',
    name: 'First Span',
    goal: 'Bridge the gap — get the cart to the far cliff.',
    budget: 220,
    gap: { left: 300, right: 700, floorY: 560 },
    cart: { x: 170, y: 470 },
    target: { x: 760, y: 520 },
    par: 14,
    hint: 'Wood beams are cheap. Triangles hold a bridge up.',
  },
  {
    id: 'haul',
    name: 'Heavy Haul',
    goal: 'A loaded cart crosses a wider gap. Steel holds more.',
    budget: 420,
    gap: { left: 260, right: 820, floorY: 560 },
    cart: { x: 130, y: 470, heavy: true },
    target: { x: 880, y: 520 },
    par: 22,
    hint: 'Steel snaps later than wood but costs more. Mix them.',
  },
  {
    id: 'tower',
    name: 'High Tower',
    goal: 'Build a tower 300px tall that stands for 10 seconds.',
    budget: 380,
    gap: { left: 0, right: 1280, floorY: 640 },
    tower: { baseY: 640, needHeight: 300, holdSeconds: 10 },
    par: 20,
    hint: 'A wide base and cross-bracing beat a tall thin stick.',
  },
  {
    id: 'free',
    name: 'Free Play',
    goal: 'No goal — build, break, and wreck whatever you like.',
    budget: 9999,
    gap: { left: 240, right: 1040, floorY: 600 },
    cart: { x: 120, y: 510 },
    target: { x: 1100, y: 560 },
    par: 0,
    hint: 'Drop wrecking balls with the Ball tool. Space tests.',
  },
];

export const TOOLBAR = ['wood', 'steel', 'rope', 'wheel', 'motor', 'balloon', 'ball', 'erase'];
