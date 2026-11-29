// TUMBLEWORKS — shot staging: each screenshot is a deterministic scene.
// The page reads ?shot=<name>&seed=<n>, builds the same world, runs the
// same number of physics steps, and freezes — so the screenshots are
// real renders of the game's own code, reproducible shot after shot.

import { makeRandom, range } from './random.js';
import { buildLevel, placeBeam, placeBall, placeWheel, spawnCart, starterBridge } from './parts.js';
import { WORLD } from './config.js';

// A truss bridge across the gap: a clear deck the cart drives on, with
// the support truss hanging below it so nothing blocks the wheels.
// The deck is the driving surface; the diagonals underneath carry it.
export function buildTrussBridge(world, level) {
  const gap = level.gap;
  const y = gap.floorY;
  const span = gap.right - gap.left;
  const n = 6;
  const step = span / n;
  const lowY = y + 70;
  for (let i = 0; i < n; i++) {
    const x1 = gap.left + i * step;
    const x2 = gap.left + (i + 1) * step;
    // The deck: one beam per panel, a clear road for the cart.
    placeBeam(world, x1, y, x2, y, 'wood');
    // A steel spine under the deck for the heavy cart.
    placeBeam(world, x1, y + 5, x2, y + 5, 'steel');
    // The lower chord and the diagonals that hold the deck up.
    placeBeam(world, x1, lowY, x2, lowY, 'wood');
    placeBeam(world, x1, y, x2, lowY, 'wood');
    placeBeam(world, x2, y, x1, lowY, 'wood');
  }
  for (let i = 0; i <= n; i++) {
    const x = gap.left + i * step;
    placeBeam(world, x, y, x, lowY, 'wood');
  }
}

// A tall wood tower, braced, leaning just enough to be doomed. It is
// built at the given centre so the caller can put it clear of the
// cliff anchors: nothing pins it, it stands only while its beams hold.
export function buildDoomedTower(world, level, cx) {
  const baseY = level.gap.floorY;
  const floors = 7;
  const half = 55;
  for (let f = 0; f < floors; f++) {
    const y0 = baseY - f * 52;
    const y1 = baseY - (f + 1) * 52;
    const lean = f * 4;
    placeBeam(world, cx - half + lean, y0, cx + half + lean, y0, 'wood');
    placeBeam(world, cx - half + lean, y1, cx + half + lean, y1, 'wood');
    placeBeam(world, cx - half + lean, y0, cx - half + lean, y1, 'wood');
    placeBeam(world, cx + half + lean, y0, cx + half + lean, y1, 'wood');
    placeBeam(world, cx - half + lean, y0, cx + half + lean, y1, 'wood');
    placeBeam(world, cx + half + lean, y0, cx - half + lean, y1, 'wood');
  }
  // One weak joint near the base: it snaps first and starts the fall.
  const weak = world.beams.find((b) => Math.abs(b.a.y - (baseY - 52)) < 4 && b.a.x < cx);
  if (weak) weak.breakStrain = 0.012;
  return { x: cx, y: baseY - floors * 52 };
}

export function stageShot(world, level, shot, seed) {
  const random = makeRandom(seed);
  const staging = { cart: null, particles: [], ghost: null, banner: null, steps: 0 };
  buildLevel(world, level);

  if (shot === 'cover') {
    buildTrussBridge(world, level);
    const gap = level.gap;
    staging.cart = spawnCart(world, gap.left - 60, gap.floorY - 16, false);
    staging.steps = 170;
    staging.banner = null;
  } else if (shot === 'collapse') {
    // The tower stands on the left cliff (solid ground), clear of the
    // anchors. Its right-side base beams are cut so it topples, its
    // middle is cut so the top comes away, and a wrecking ball drops
    // on it to hurry the whole thing over.
    const tower = buildDoomedTower(world, level, 150);
    const baseY = level.gap.floorY;
    for (const beam of world.beams) {
      const my = (beam.a.y + beam.b.y) / 2;
      const mx = (beam.a.x + beam.b.x) / 2;
      if (my > baseY - 64 && mx >= 145) beam.broken = true;
      if (Math.abs(my - (baseY - 4 * 52)) < 10) beam.broken = true;
    }
    for (const p of world.points) {
      if (!p.pin && p.y < baseY - 4 * 52) {
        p.x += 26;
        p.ox = p.x - 2;
      }
    }
    const ball = placeBall(world, 150, 80);
    if (ball) {
      ball.point.ox = ball.point.x - 2;
      ball.point.oy = ball.point.y - 3;
    }
    staging.steps = 80;
    staging.banner = null;
  } else if (shot === 'toolbar') {
    starterBridge(world, level);
    // A half-built extension with a ghost beam the player is dragging.
    const gap = level.gap;
    placeBeam(world, gap.left - 6, gap.floorY, gap.left + 90, gap.floorY - 40, 'wood');
    staging.ghost = {
      x1: gap.left + 90,
      y1: gap.floorY - 40,
      x2: gap.left + 190,
      y2: gap.floorY - 70,
      valid: true,
      label: 'Wood beam — $10',
    };
    staging.steps = 30;
    staging.banner = null;
  } else if (shot === 'result') {
    buildTrussBridge(world, level);
    const gap = level.gap;
    staging.cart = spawnCart(world, gap.right - 30, gap.floorY - 16, false);
    staging.steps = 120;
    staging.banner = { title: 'CHALLENGE COMPLETE!', sub: 'First Span — 3 stars', stars: 3 };
  } else {
    // Default: a lively sandbox scene.
    starterBridge(world, level);
    const gap = level.gap;
    placeWheel(world, gap.left + 120, gap.floorY - 60, false);
    placeBall(world, gap.right - 80, gap.floorY - 140);
    staging.steps = 120;
  }

  // Debris for beams the staging itself cut (the step loop only bursts
  // beams that snap while it runs).
  for (const beam of world.beams) {
    if (!beam.broken) continue;
    const bx = (beam.a.x + beam.b.x) / 2;
    const by = (beam.a.y + beam.b.y) / 2;
    for (let j = 0; j < 8; j++) {
      staging.particles.push({
        x: bx + range(random, -8, 8),
        y: by + range(random, -8, 8),
        vx: range(random, -1.5, 1.5),
        vy: range(random, -2, 0.5),
        size: range(random, 2, 5),
        color: beam.kind === 'steel' ? '#8fa3b8' : '#b07a3e',
        life: 40,
        maxLife: 40,
      });
    }
  }

  for (let i = 0; i < staging.steps; i++) {
    world.step();
    for (const br of world.breaks) {
      for (let j = 0; j < 8; j++) {
        staging.particles.push({
          x: br.x + range(random, -8, 8),
          y: br.y + range(random, -8, 8),
          vx: range(random, -1.5, 1.5),
          vy: range(random, -2, 0.5),
          size: range(random, 2, 5),
          color: br.kind === 'steel' ? '#8fa3b8' : '#b07a3e',
          life: 40,
          maxLife: 40,
        });
      }
    }
  }
  // Settle the particles one frame so they read as debris, not a burst.
  for (const p of staging.particles) {
    p.x += p.vx * 6;
    p.y += p.vy * 6;
    p.life = 28;
    p.maxLife = 40;
  }
  return staging;
}
