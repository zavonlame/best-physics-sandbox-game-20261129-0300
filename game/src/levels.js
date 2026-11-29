// TUMBLEWORKS — challenge rules: what counts as winning, losing, and
// how many stars a finished build earns. The game state lives here so
// the loop in main.js stays thin.

export function makeChallenge(level) {
  return {
    level,
    spent: 0,
    breaks: 0,
    state: 'build', // build | testing | won | lost
    testTime: 0,
    towerHold: 0,
    message: level.hint,
    stars: 0,
  };
}

export function charge(challenge, cost) {
  if (challenge.spent + cost > challenge.level.budget) return false;
  challenge.spent += cost;
  return true;
}

export function refund(challenge, cost) {
  challenge.spent = Math.max(0, challenge.spent - cost);
}

// Stars: 3 for under par with no breaks, 2 for a clean finish, 1 for any finish.
export function awardStars(challenge) {
  const parts = challenge.spent;
  const par = challenge.level.par;
  if (par > 0 && parts <= par && challenge.breaks === 0) return 3;
  if (challenge.breaks === 0) return 2;
  return 1;
}

// Called every step while testing. Returns 'won', 'lost' or null.
export function checkChallenge(challenge, world, cart) {
  const level = challenge.level;
  challenge.testTime += 1;
  if (level.id === 'tower') {
    const top = towerTop(world);
    const height = level.gap.floorY - top;
    if (height >= level.tower.needHeight) {
      challenge.towerHold += 1;
      if (challenge.towerHold >= level.tower.holdSeconds * 60) {
        challenge.stars = awardStars(challenge);
        challenge.state = 'won';
        challenge.message = `Tower held ${level.tower.holdSeconds}s at ${Math.round(height)}px — challenge complete!`;
        return 'won';
      }
    } else {
      challenge.towerHold = 0;
    }
    if (challenge.testTime > 60 * 45) {
      challenge.state = 'lost';
      challenge.message = 'Time ran out — the tower never reached the height.';
      return 'lost';
    }
    return null;
  }
  if (cart) {
    const cx = (cart.rear.point.x + cart.front.point.x) / 2;
    const cy = (cart.rear.point.y + cart.front.point.y) / 2;
    if (cx >= level.target.x && cy < level.target.y + 60) {
      challenge.stars = awardStars(challenge);
      challenge.state = 'won';
      challenge.message = 'The cart made it across — challenge complete!';
      return 'won';
    }
    if (cy > 700 || cx < -80) {
      challenge.state = 'lost';
      challenge.message = 'The cart fell into the pit. Strengthen the bridge and try again.';
      return 'lost';
    }
  }
  if (challenge.testTime > 60 * 40) {
    challenge.state = 'lost';
    challenge.message = 'Time ran out — the cart never arrived.';
    return 'lost';
  }
  return null;
}

// Highest beam joint in the world (the tower's top).
export function towerTop(world) {
  let top = Infinity;
  for (const beam of world.beams) {
    if (beam.broken) continue;
    top = Math.min(top, beam.a.y, beam.b.y);
  }
  return top === Infinity ? 640 : top;
}
