// TUMBLEWORKS — parts and levels: placing beams, wheels, balloons and
// balls, erasing them, and building each challenge's ground, anchors and
// test cart. Every build action charges the level's budget.

import { PARTS, WORLD } from './config.js';
import { makePoint, makeBeam, makeRope, makeWheel, makeBall } from './physics.js';

const SNAP = 22;
let nextId = 1;

export function resetIds() {
  nextId = 1;
}

export function nearestJoint(world, x, y, maxDist = SNAP) {
  let best = null;
  let bestDist = maxDist;
  for (const p of world.points) {
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestDist) {
      bestDist = d;
      best = p;
    }
  }
  return best;
}

export function nearestBeam(world, x, y, maxDist = 12) {
  let best = null;
  let bestDist = maxDist;
  for (const beam of world.beams) {
    if (beam.broken) continue;
    const d = distanceToSegment(x, y, beam.a, beam.b);
    if (d < bestDist) {
      bestDist = d;
      best = beam;
    }
  }
  return best;
}

export function distanceToSegment(x, y, a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len2 = dx * dx + dy * dy || 0.0001;
  let t = ((x - a.x) * dx + (y - a.y) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(x - (a.x + dx * t), y - (a.y + dy * t));
}

// A joint is a free point a beam can end on. Anchors are pinned joints.
export function addJoint(world, x, y, pinned = false) {
  const point = makePoint(x, y, { pin: pinned, id: nextId++ });
  world.addPoint(point);
  return point;
}

// A beam between two joints (snapping to nearby joints, making new ones
// where the drag ends in empty space). Returns the beam or null.
export function placeBeam(world, x1, y1, x2, y2, kind) {
  const def = PARTS[kind];
  if (!def) return null;
  let a = nearestJoint(world, x1, y1);
  let b = nearestJoint(world, x2, y2);
  if (!a) a = addJoint(world, x1, y1);
  if (!b) b = addJoint(world, x2, y2);
  if (a === b) return null;
  const length = Math.hypot(b.x - a.x, b.y - a.y);
  if (length < 12 || length > 420) return null;
  for (const beam of world.beams) {
    if (beam.broken) continue;
    if ((beam.a === a && beam.b === b) || (beam.a === b && beam.b === a)) return null;
  }
  if (kind === 'rope') {
    const rope = makeRope(a, b, { breakStrain: def.breakStrain });
    world.addRope(rope);
    return rope;
  }
  const beam = makeBeam(a, b, { kind, breakStrain: def.breakStrain });
  world.addBeam(beam);
  return beam;
}

export function placeWheel(world, x, y, motor) {
  const def = motor ? PARTS.motor : PARTS.wheel;
  const wheel = makeWheel(x, y, { radius: def.radius, motor, power: def.power ?? 0 });
  world.addWheel(wheel);
  return wheel;
}

export function placeBall(world, x, y) {
  const ball = makeBall(x, y, { radius: PARTS.ball.radius });
  world.addBall(ball);
  return ball;
}

export function placeBalloon(world, x, y) {
  const joint = nearestJoint(world, x, y, 30);
  if (!joint) return null;
  world.addBalloon(joint);
  return joint;
}

// Remove whatever is under the cursor: a wheel, a ball, a beam, a joint.
export function eraseAt(world, x, y) {
  for (let i = world.wheels.length - 1; i >= 0; i--) {
    const w = world.wheels[i];
    if (Math.hypot(w.point.x - x, w.point.y - y) < w.radius + 6) {
      world.points.splice(world.points.indexOf(w.point), 1);
      world.wheels.splice(i, 1);
      return 'wheel';
    }
  }
  for (let i = world.balls.length - 1; i >= 0; i--) {
    const b = world.balls[i];
    if (Math.hypot(b.point.x - x, b.point.y - y) < b.radius + 6) {
      world.points.splice(world.points.indexOf(b.point), 1);
      world.balls.splice(i, 1);
      return 'ball';
    }
  }
  const beam = nearestBeam(world, x, y, 14);
  if (beam) {
    beam.broken = true;
    world.beams.splice(world.beams.indexOf(beam), 1);
    return 'beam';
  }
  const joint = nearestJoint(world, x, y, 16);
  if (joint && !joint.pin) {
    for (let i = world.beams.length - 1; i >= 0; i--) {
      if (world.beams[i].a === joint || world.beams[i].b === joint) world.beams.splice(i, 1);
    }
    for (let i = world.ropes.length - 1; i >= 0; i--) {
      if (world.ropes[i].a === joint || world.ropes[i].b === joint) world.ropes.splice(i, 1);
    }
    world.points.splice(world.points.indexOf(joint), 1);
    return 'joint';
  }
  return null;
}

// The test cart: two motor wheels joined by a body beam, with a load box
// on top. It drives right while its wheels touch the ground.
export function spawnCart(world, x, y, heavy = false) {
  const rear = makeWheel(x, y, { radius: 15, motor: true, power: 0.35, mass: 2 });
  const front = makeWheel(x + 64, y, { radius: 15, motor: true, power: 0.35, mass: 2 });
  world.addWheel(rear);
  world.addWheel(front);
  const bodyA = makePoint(x + 8, y - 26, { mass: heavy ? 3 : 2 });
  const bodyB = makePoint(x + 56, y - 26, { mass: heavy ? 3 : 2 });
  world.addPoint(bodyA);
  world.addPoint(bodyB);
  world.addBeam(makeBeam(rear.point, bodyA, { kind: 'steel', breakStrain: 0.09 }));
  world.addBeam(makeBeam(front.point, bodyB, { kind: 'steel', breakStrain: 0.09 }));
  world.addBeam(makeBeam(bodyA, bodyB, { kind: 'steel', breakStrain: 0.09 }));
  world.addBeam(makeBeam(rear.point, bodyB, { kind: 'steel', breakStrain: 0.09 }));
  world.addBeam(makeBeam(front.point, bodyA, { kind: 'steel', breakStrain: 0.09 }));
  return { rear, front, bodyA, bodyB, heavy };
}

// Build one challenge's ground, cliff anchors and cart spawn.
export function buildLevel(world, level) {
  resetIds();
  const gap = level.gap;
  const floorY = gap.floorY;
  const groundY = WORLD.height - 40;
  if (level.id === 'tower') {
    world.addGround(0, floorY, WORLD.width, floorY);
  } else {
    // Left cliff top, right cliff top, and the pit floor far below.
    world.addGround(0, floorY, gap.left, floorY);
    world.addGround(gap.right, floorY, WORLD.width, floorY);
    world.addGround(0, groundY, WORLD.width, groundY);
    // Cliff faces down into the pit.
    world.addGround(gap.left, floorY, gap.left, groundY);
    world.addGround(gap.right, floorY, gap.right, groundY);
  }
  // Anchor joints along the cliff edges for beams to hang from.
  const anchors = [];
  if (level.id === 'tower') {
    for (let i = 0; i < 5; i++) {
      anchors.push(addJoint(world, 420 + i * 110, floorY, true));
    }
  } else {
    anchors.push(addJoint(world, gap.left - 6, floorY, true));
    anchors.push(addJoint(world, gap.left - 6, floorY - 60, true));
    anchors.push(addJoint(world, gap.right + 6, floorY, true));
    anchors.push(addJoint(world, gap.right + 6, floorY - 60, true));
    anchors.push(addJoint(world, gap.left - 70, floorY, true));
    anchors.push(addJoint(world, gap.right + 70, floorY, true));
  }
  return anchors;
}

// A few wooden beams already placed, so a fresh scene is never empty.
export function starterBridge(world, level) {
  if (level.id === 'tower') return;
  const gap = level.gap;
  const mid = (gap.left + gap.right) / 2;
  const y = gap.floorY - 40;
  placeBeam(world, gap.left - 6, gap.floorY, mid, y, 'wood');
  placeBeam(world, mid, y, gap.right + 6, gap.floorY, 'wood');
  placeBeam(world, gap.left - 6, gap.floorY, gap.right + 6, gap.floorY, 'wood');
}
