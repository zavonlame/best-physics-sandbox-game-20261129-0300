// TUMBLEWORKS — the game itself: build mode, test mode, the toolbar,
// the budget, the challenges and the loop. The staged screenshots run
// through this same file with ?shot=, so what you see in a screenshot
// is what a player sees.

import { LEVELS, PARTS, TOOLBAR, WORLD } from './config.js';
import { PhysicsWorld } from './physics.js';
import { makeRenderer } from './render.js';
import { makeInput } from './input.js';
import { makeAudio } from './audio.js';
import { buildLevel, placeBeam, placeWheel, placeBall, placeBalloon, eraseAt, spawnCart, starterBridge } from './parts.js';
import { makeChallenge, charge, refund, checkChallenge } from './levels.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = WORLD.width;
canvas.height = WORLD.height;

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const shotSeed = Number(params.get('seed') || '7');

const renderer = makeRenderer(canvas);
const input = makeInput(canvas);
const audio = makeAudio();

let levelIndex = 0;
let world = new PhysicsWorld();
let challenge = makeChallenge(LEVELS[levelIndex]);
let cart = null;
let particles = [];
let ghost = null;
let banner = null;

const el = (id) => document.getElementById(id);
const hud = {
  level: el('level-name'),
  goal: el('level-goal'),
  budget: el('budget'),
  budgetBar: el('budget-bar'),
  message: el('message'),
  stars: el('stars'),
  testBtn: el('btn-test'),
  resetBtn: el('btn-reset'),
  clearBtn: el('btn-clear'),
  soundBtn: el('btn-sound'),
  banner: el('banner'),
  bannerTitle: el('banner-title'),
  bannerSub: el('banner-sub'),
  toolbar: el('toolbar'),
};

function loadLevel(index) {
  levelIndex = index;
  world = new PhysicsWorld();
  challenge = makeChallenge(LEVELS[levelIndex]);
  cart = null;
  particles = [];
  ghost = null;
  banner = null;
  buildLevel(world, LEVELS[levelIndex]);
  starterBridge(world, LEVELS[levelIndex]);
  updateHud();
  hideBanner();
}

function updateHud() {
  const level = LEVELS[levelIndex];
  hud.level.textContent = `${levelIndex + 1}. ${level.name}`;
  hud.goal.textContent = level.goal;
  const remaining = level.budget - challenge.spent;
  hud.budget.textContent = `Budget: $${remaining} / $${level.budget}`;
  hud.budgetBar.style.width = `${Math.max(0, (remaining / level.budget) * 100)}%`;
  hud.message.textContent = challenge.message;
  hud.stars.textContent = challenge.stars > 0 ? '★'.repeat(challenge.stars) + '☆'.repeat(3 - challenge.stars) : '☆☆☆';
  hud.testBtn.textContent = challenge.state === 'testing' ? 'STOP' : '▶ TEST';
  document.querySelectorAll('#toolbar .tool').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tool === input.tool);
  });
  document.querySelectorAll('#levels .lvl').forEach((btn) => {
    btn.classList.toggle('active', Number(btn.dataset.level) === levelIndex);
  });
}

function showBanner(title, sub, stars) {
  hud.bannerTitle.textContent = title;
  hud.bannerSub.textContent = sub;
  hud.banner.classList.remove('hidden');
}

function hideBanner() {
  hud.banner.classList.add('hidden');
}

function burst(x, y, color, count) {
  for (let i = 0; i < count; i++) {
    particles.push({
      x, y,
      vx: (Math.random() - 0.5) * 3,
      vy: Math.random() * -2.5,
      size: 2 + Math.random() * 3,
      color,
      life: 40,
      maxLife: 40,
    });
  }
}

function startTest() {
  if (challenge.state === 'testing') {
    loadLevel(levelIndex);
    return;
  }
  const level = LEVELS[levelIndex];
  challenge.state = 'testing';
  challenge.testTime = 0;
  challenge.towerHold = 0;
  if (level.cart) {
    cart = spawnCart(world, level.cart.x, level.cart.y, level.cart.heavy ?? false);
  }
  challenge.message = 'Testing — watch it hold… or break.';
  audio.click();
  updateHud();
}

function resetLevel() {
  loadLevel(levelIndex);
  audio.click();
}

function clearBuild() {
  const level = LEVELS[levelIndex];
  world = new PhysicsWorld();
  challenge.spent = 0;
  challenge.breaks = 0;
  challenge.state = 'build';
  cart = null;
  particles = [];
  buildLevel(world, level);
  challenge.message = 'Cleared. Build something new.';
  updateHud();
  audio.click();
}

// One build action from a drag (beam/rope) or a click (wheel, ball, balloon, erase).
function applyTool(start, end) {
  const tool = input.tool;
  const def = PARTS[tool];
  if (!def) return;
  if (tool === 'erase') {
    const removed = eraseAt(world, end.x, end.y);
    if (removed) {
      challenge.message = 'Removed.';
      audio.click();
    }
    updateHud();
    return;
  }
  if (tool === 'wood' || tool === 'steel' || tool === 'rope') {
    if (!start || !end) return;
    const length = Math.hypot(end.x - start.x, end.y - start.y);
    if (length < 12) return;
    if (!charge(challenge, def.cost)) {
      challenge.message = 'Over budget — erase something or pick a cheaper part.';
      audio.lose();
      updateHud();
      return;
    }
    const placed = placeBeam(world, start.x, start.y, end.x, end.y, tool);
    if (!placed) {
      refund(challenge, def.cost);
      challenge.message = 'Too short, too long, or already there.';
    } else {
      challenge.message = `${def.name} placed — $${def.cost}.`;
      audio.place();
    }
    updateHud();
    return;
  }
  if (tool === 'wheel' || tool === 'motor') {
    if (!charge(challenge, def.cost)) {
      challenge.message = 'Over budget.';
      updateHud();
      return;
    }
    placeWheel(world, end.x, end.y, tool === 'motor');
    challenge.message = `${def.name} placed — $${def.cost}.`;
    audio.place();
    updateHud();
    return;
  }
  if (tool === 'ball') {
    if (!charge(challenge, def.cost)) {
      challenge.message = 'Over budget.';
      updateHud();
      return;
    }
    placeBall(world, end.x, end.y);
    challenge.message = 'Wrecking ball dropped.';
    audio.place();
    updateHud();
    return;
  }
  if (tool === 'balloon') {
    if (!charge(challenge, def.cost)) {
      challenge.message = 'Over budget.';
      updateHud();
      return;
    }
    const joint = placeBalloon(world, end.x, end.y);
    if (!joint) {
      refund(challenge, def.cost);
      challenge.message = 'A balloon needs a joint to lift — click a beam end.';
    } else {
      challenge.message = 'Balloon attached — it lifts that joint.';
      audio.place();
    }
    updateHud();
  }
}

function buildToolbar() {
  hud.toolbar.innerHTML = '';
  for (const key of TOOLBAR) {
    const def = PARTS[key];
    const btn = document.createElement('button');
    btn.className = 'tool';
    btn.dataset.tool = key;
    btn.innerHTML = `<span class="swatch" style="background:${def.color}"></span>${def.name}<span class="cost">$${def.cost}</span>`;
    btn.addEventListener('click', () => {
      input.tool = key;
      audio.click();
      updateHud();
    });
    hud.toolbar.appendChild(btn);
  }
}

function buildLevelButtons() {
  const wrap = document.getElementById('levels');
  wrap.innerHTML = '';
  LEVELS.forEach((level, i) => {
    const btn = document.createElement('button');
    btn.className = 'lvl';
    btn.dataset.level = String(i);
    btn.textContent = `${i + 1}. ${level.name}`;
    btn.addEventListener('click', () => {
      loadLevel(i);
      audio.click();
    });
    wrap.appendChild(btn);
  });
}

function stepGame() {
  const pressed = input.consume();
  if (pressed.test) startTest();
  if (pressed.reset) resetLevel();
  if (pressed.clear) clearBuild();
  if (pressed.level !== null && pressed.level >= 1 && pressed.level <= LEVELS.length) {
    loadLevel(pressed.level - 1);
  }

  // Ghost preview while dragging a beam.
  if (input.down && input.dragStart && (input.tool === 'wood' || input.tool === 'steel' || input.tool === 'rope')) {
    const tool = input.tool;
    const length = Math.hypot(input.dragCurrent.x - input.dragStart.x, input.dragCurrent.y - input.dragStart.y);
    ghost = {
      x1: input.dragStart.x,
      y1: input.dragStart.y,
      x2: input.dragCurrent.x,
      y2: input.dragCurrent.y,
      valid: length >= 12 && length <= 420,
      label: `${PARTS[tool].name} — $${PARTS[tool].cost}`,
    };
  } else {
    ghost = null;
  }

  world.step();

  for (const br of world.breaks) {
    challenge.breaks += 1;
    burst(br.x, br.y, br.kind === 'steel' ? '#8fa3b8' : '#b07a3e', 10);
    audio.snap();
  }
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.12;
    p.life -= 1;
    if (p.life <= 0) particles.splice(i, 1);
  }

  if (challenge.state === 'testing') {
    const result = checkChallenge(challenge, world, cart);
    if (result === 'won') {
      audio.win();
      showBanner('CHALLENGE COMPLETE!', challenge.message, challenge.stars);
    } else if (result === 'lost') {
      audio.lose();
      showBanner('IT FELL APART', challenge.message, 0);
    }
    updateHud();
  }

  const target = LEVELS[levelIndex].target ?? null;
  renderer.draw(world, particles, ghost, target);
  requestAnimationFrame(stepGame);
}

// Pointer up finishes a drag (beam/rope) or places a part (wheel, ball, balloon, erase).
canvas.addEventListener('pointerup', (e) => {
  if (shotName) return;
  const rect = canvas.getBoundingClientRect();
  const x = (e.clientX - rect.left) * (canvas.width / rect.width);
  const y = (e.clientY - rect.top) * (canvas.height / rect.height);
  const tool = input.tool;
  if (tool === 'wood' || tool === 'steel' || tool === 'rope') {
    const drag = input.endDrag();
    if (drag.start && drag.end) applyTool(drag.start, drag.end);
  } else {
    input.endDrag();
    applyTool(null, { x, y });
  }
});

hud.testBtn.addEventListener('click', startTest);
hud.resetBtn.addEventListener('click', resetLevel);
hud.clearBtn.addEventListener('click', clearBuild);
hud.soundBtn.addEventListener('click', () => {
  const on = audio.toggle();
  hud.soundBtn.textContent = on ? '🔊 Sound' : '🔇 Muted';
});

buildToolbar();
buildLevelButtons();

if (shotName) {
  // A staged screenshot: a fresh world, the staged scene, its fixed steps,
  // one draw. The toolbar stays visible — the brief wants it in the shot.
  const level = LEVELS[levelIndex];
  updateHud();
  const staging = stageShot(world, level, shotName, shotSeed);
  cart = staging.cart;
  particles = staging.particles;
  ghost = staging.ghost;
  if (staging.banner) {
    showBanner(staging.banner.title, staging.banner.sub, staging.banner.stars);
    hud.stars.textContent = '★'.repeat(staging.banner.stars) + '☆'.repeat(3 - staging.banner.stars);
    challenge.message = 'The cart made it across — challenge complete!';
    updateHud();
  }
  const target = level.target ?? null;
  renderer.draw(world, particles, ghost, target);
  document.title = `TUMBLEWORKS — shot ${shotName}`;
} else {
  loadLevel(0);
  requestAnimationFrame(stepGame);
}
