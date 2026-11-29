// TUMBLEWORKS — the physics engine: verlet particles joined by beams,
// ropes and wheels, colliding with static ground. Small and deterministic:
// a fixed step, a fixed number of constraint passes, and no randomness
// inside the step, so the same build plays out the same way every run.

import { WORLD } from './config.js';

// A point of mass in the world. Pinned points never move (cliff anchors).
export function makePoint(x, y, options = {}) {
  return {
    x, y, ox: x, oy: y,
    mass: options.mass ?? 1,
    pin: options.pin ?? false,
    r: options.r ?? 3,
    id: options.id ?? 0,
  };
}

// A beam holds two points at a rest length. It strains, glows, and snaps.
export function makeBeam(a, b, options = {}) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  return {
    a, b,
    rest: Math.hypot(dx, dy),
    kind: options.kind ?? 'wood',
    breakStrain: options.breakStrain ?? WORLD.woodBreakStrain,
    broken: false,
    strain: 0,
  };
}

// A rope only pulls: it goes slack instead of pushing its points apart.
export function makeRope(a, b, options = {}) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  return {
    a, b,
    rest: Math.hypot(dx, dy),
    breakStrain: options.breakStrain ?? WORLD.ropeBreakStrain,
    broken: false,
    strain: 0,
  };
}

// A rolling circle: a point with a radius that collides as a disc.
// A motor circle drives itself forward while it touches the ground.
export function makeWheel(x, y, options = {}) {
  return {
    point: makePoint(x, y, { mass: options.mass ?? 2, r: options.radius ?? 16 }),
    radius: options.radius ?? 16,
    motor: options.motor ?? false,
    power: options.power ?? 0,
    grounded: false,
  };
}

// A heavy ball that falls, rolls and smashes what it hits.
export function makeBall(x, y, options = {}) {
  return {
    point: makePoint(x, y, { mass: options.mass ?? 3, r: options.radius ?? 18 }),
    radius: options.radius ?? 18,
  };
}

export class PhysicsWorld {
  constructor() {
    this.points = [];
    this.beams = [];
    this.ropes = [];
    this.wheels = [];
    this.balls = [];
    this.ground = [];
    this.balloons = [];
    this.breaks = [];
    this.time = 0;
  }

  addGround(x1, y1, x2, y2) {
    this.ground.push({ x1, y1, x2, y2 });
  }

  addPoint(point) {
    this.points.push(point);
    return point;
  }

  addBeam(beam) {
    this.beams.push(beam);
    return beam;
  }

  addRope(rope) {
    this.ropes.push(rope);
    return rope;
  }

  addWheel(wheel) {
    this.wheels.push(wheel);
    this.points.push(wheel.point);
    return wheel;
  }

  addBall(ball) {
    this.balls.push(ball);
    this.points.push(ball.point);
    return ball;
  }

  // A balloon lifts one point upward while it is attached.
  addBalloon(point) {
    this.balloons.push({ point, lift: 0.42 });
  }

  // One fixed step of the simulation.
  step() {
    this.time += 1;
    this.breaks.length = 0;
    this.integrate();
    this.relax();
    this.collide();
    this.checkBreaks();
  }

  integrate() {
    const g = WORLD.gravity;
    for (const p of this.points) {
      if (p.pin) continue;
      const vx = (p.x - p.ox) * WORLD.damping;
      const vy = (p.y - p.oy) * WORLD.damping;
      p.ox = p.x;
      p.oy = p.y;
      p.x += vx;
      p.y += vy + g * p.mass * 0.28;
    }
    for (const b of this.balloons) {
      if (b.point.pin) continue;
      b.point.y -= b.lift;
    }
    for (const w of this.wheels) {
      if (!w.motor) continue;
      const p = w.point;
      if (p.pin) continue;
      if (w.grounded) {
        // Drive forward, but never past a cruising speed.
        const vx = p.x - p.ox;
        if (vx < 1.6) p.x += w.power;
      }
    }
  }

  relax() {
    for (let pass = 0; pass < WORLD.constraintPasses; pass++) {
      for (const beam of this.beams) {
        if (beam.broken) continue;
        this.solveBeam(beam, 1);
      }
      for (const rope of this.ropes) {
        if (rope.broken) continue;
        this.solveRope(rope);
      }
    }
  }

  solveBeam(beam, stiffness) {
    const a = beam.a;
    const b = beam.b;
    let dx = b.x - a.x;
    let dy = b.y - a.y;
    const dist = Math.hypot(dx, dy) || 0.0001;
    const diff = (dist - beam.rest) / dist;
    beam.strain = Math.abs(diff);
    const wa = a.pin ? 0 : 1 / a.mass;
    const wb = b.pin ? 0 : 1 / b.mass;
    const sum = wa + wb;
    if (sum === 0) return;
    const k = diff * stiffness;
    dx *= k;
    dy *= k;
    a.x += dx * (wa / sum);
    a.y += dy * (wa / sum);
    b.x -= dx * (wb / sum);
    b.y -= dy * (wb / sum);
  }

  solveRope(rope) {
    const a = rope.a;
    const b = rope.b;
    let dx = b.x - a.x;
    let dy = b.y - a.y;
    const dist = Math.hypot(dx, dy) || 0.0001;
    if (dist <= rope.rest) {
      rope.strain = 0;
      return;
    }
    const diff = (dist - rope.rest) / dist;
    rope.strain = diff;
    const wa = a.pin ? 0 : 1 / a.mass;
    const wb = b.pin ? 0 : 1 / b.mass;
    const sum = wa + wb;
    if (sum === 0) return;
    dx *= diff;
    dy *= diff;
    a.x += dx * (wa / sum);
    a.y += dy * (wa / sum);
    b.x -= dx * (wb / sum);
    b.y -= dy * (wb / sum);
  }

  collide() {
    for (const p of this.points) {
      if (p.pin) continue;
      this.collidePointGround(p);
    }
    for (const w of this.wheels) {
      w.grounded = false;
      this.collideCircleGround(w.point, w.radius, (hit) => { if (hit) w.grounded = true; });
      this.collideCircleBeams(w.point, w.radius, (hit) => { if (hit) w.grounded = true; });
    }
    for (const ball of this.balls) {
      this.collideCircleGround(ball.point, ball.radius, null);
      this.collideCircleBeams(ball.point, ball.radius, null);
    }
    this.collideCircles();
  }

  // A wheel or ball rolls on the beams, not just the ground: push it out
  // of every unbroken beam as if the beam were a thick segment.
  collideCircleBeams(point, radius, onHit) {
    for (const beam of this.beams) {
      if (beam.broken) continue;
      const seg = { x1: beam.a.x, y1: beam.a.y, x2: beam.b.x, y2: beam.b.y };
      const hit = this.pushOutOfSegment(point, radius + 4, seg);
      if (hit && onHit) onHit(true);
    }
  }

  collidePointGround(p) {
    for (const seg of this.ground) {
      const hit = this.pushOutOfSegment(p, p.r, seg);
      if (hit) {
        p.oy = p.y;
      }
    }
  }

  collideCircleGround(point, radius, onHit) {
    for (const seg of this.ground) {
      const hit = this.pushOutOfSegment(point, radius, seg);
      if (hit && onHit) onHit(true);
    }
  }

  // Pushes a disc out of a ground segment; returns true when it touches
  // or penetrates (a disc resting exactly on the ground counts as
  // touching, so a motor wheel knows it can drive).
  pushOutOfSegment(point, radius, seg) {
    const dx = seg.x2 - seg.x1;
    const dy = seg.y2 - seg.y1;
    const len2 = dx * dx + dy * dy || 0.0001;
    let t = ((point.x - seg.x1) * dx + (point.y - seg.y1) * dy) / len2;
    t = Math.max(0, Math.min(1, t));
    const cx = seg.x1 + dx * t;
    const cy = seg.y1 + dy * t;
    let px = point.x - cx;
    let py = point.y - cy;
    const dist = Math.hypot(px, py) || 0.0001;
    if (dist >= radius + 1) return false;
    if (dist < radius) {
      px /= dist;
      py /= dist;
      point.x = cx + px * radius;
      point.y = cy + py * radius;
    }
    return true;
  }

  collideCircles() {
    const discs = [];
    for (const w of this.wheels) discs.push({ p: w.point, r: w.radius });
    for (const b of this.balls) discs.push({ p: b.point, r: b.radius });
    for (let i = 0; i < discs.length; i++) {
      for (let j = i + 1; j < discs.length; j++) {
        const a = discs[i];
        const b = discs[j];
        let dx = b.p.x - a.p.x;
        let dy = b.p.y - a.p.y;
        const dist = Math.hypot(dx, dy) || 0.0001;
        const min = a.r + b.r;
        if (dist >= min) continue;
        dx /= dist;
        dy /= dist;
        const overlap = (min - dist) / 2;
        if (!a.p.pin) { a.p.x -= dx * overlap; a.p.y -= dy * overlap; }
        if (!b.p.pin) { b.p.x += dx * overlap; b.p.y += dy * overlap; }
      }
    }
  }

  checkBreaks() {
    for (const beam of this.beams) {
      if (beam.broken) continue;
      if (beam.strain > beam.breakStrain) {
        beam.broken = true;
        this.breaks.push({ x: (beam.a.x + beam.b.x) / 2, y: (beam.a.y + beam.b.y) / 2, kind: beam.kind });
      }
    }
    for (const rope of this.ropes) {
      if (rope.broken) continue;
      if (rope.strain > rope.breakStrain) {
        rope.broken = true;
        this.breaks.push({ x: (rope.a.x + rope.b.x) / 2, y: (rope.a.y + rope.b.y) / 2, kind: 'rope' });
      }
    }
  }

  // How far a point has moved this step (for impact sounds and particles).
  pointSpeed(p) {
    return Math.hypot(p.x - p.ox, p.y - p.oy);
  }
}
