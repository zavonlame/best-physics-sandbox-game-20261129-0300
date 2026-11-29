// TUMBLEWORKS — input: mouse placement and dragging, keyboard shortcuts.
// The game reads this, never the DOM directly, so the staged screenshots
// can drive the same actions without a real mouse.

export function makeInput(canvas) {
  const input = {
    mouseX: 0,
    mouseY: 0,
    down: false,
    dragStart: null,
    dragCurrent: null,
    keys: {},
    // Set by the game when a toolbar button is clicked.
    tool: 'wood',
    // One-shot actions the loop consumes each frame.
    pressed: { test: false, reset: false, clear: false, level: null },
  };

  function toGame(e) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  }

  canvas.addEventListener('pointerdown', (e) => {
    const p = toGame(e);
    input.mouseX = p.x;
    input.mouseY = p.y;
    input.down = true;
    input.dragStart = p;
    input.dragCurrent = p;
    canvas.setPointerCapture(e.pointerId);
  });

  canvas.addEventListener('pointermove', (e) => {
    const p = toGame(e);
    input.mouseX = p.x;
    input.mouseY = p.y;
    if (input.down) input.dragCurrent = p;
  });

  canvas.addEventListener('pointerup', (e) => {
    const p = toGame(e);
    input.mouseX = p.x;
    input.mouseY = p.y;
    input.down = false;
    input.dragCurrent = p;
  });

  canvas.addEventListener('pointerleave', () => {
    input.down = false;
    input.dragStart = null;
  });

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    input.keys[e.key.toLowerCase()] = true;
    if (e.key === ' ') {
      input.pressed.test = true;
      e.preventDefault();
    }
    if (e.key.toLowerCase() === 'r') input.pressed.reset = true;
    if (e.key.toLowerCase() === 'c') input.pressed.clear = true;
    if (e.key >= '1' && e.key <= '8') input.pressed.level = Number(e.key);
  });

  window.addEventListener('keyup', (e) => {
    input.keys[e.key.toLowerCase()] = false;
  });

  input.consume = function consume() {
    const out = { ...input.pressed };
    input.pressed.test = false;
    input.pressed.reset = false;
    input.pressed.clear = false;
    input.pressed.level = null;
    return out;
  };

  input.endDrag = function endDrag() {
    const start = input.dragStart;
    const end = input.dragCurrent;
    input.dragStart = null;
    input.dragCurrent = null;
    return { start, end };
  };

  return input;
}
