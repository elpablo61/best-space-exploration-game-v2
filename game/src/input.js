// ASTRA SALVAGE — input.js
// Keyboard + mouse, in one place. The game reads this each frame; nothing
// else touches the DOM events. Keys: WASD / arrows thrust, Space or click
// scans, E mines, R refuels, 1/2 buy upgrades, Enter starts, M mutes.
export function makeInput() {
  return {
    keys: new Set(), // currently held key codes
    pressed: new Set(), // keys pressed since the last frame was consumed
    mouse: { x: 0, y: 0, down: false, clicked: false, worldX: 0, worldY: 0 },
  };
}

export function attachInput(input, canvas) {
  const down = (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    if (!e.repeat) input.pressed.add(e.code);
    input.keys.add(e.code);
  };
  const up = (e) => input.keys.delete(e.code);
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  window.addEventListener('blur', () => input.keys.clear());

  const track = (e) => {
    const rect = canvas.getBoundingClientRect();
    input.mouse.x = e.clientX - rect.left;
    input.mouse.y = e.clientY - rect.top;
  };
  canvas.addEventListener('mousemove', track);
  canvas.addEventListener('mousedown', (e) => {
    track(e);
    input.mouse.down = true;
    input.mouse.clicked = true;
  });
  window.addEventListener('mouseup', () => {
    input.mouse.down = false;
  });
  return () => {
    window.removeEventListener('keydown', down);
    window.removeEventListener('keyup', up);
  };
}

// Thrust vector from the held keys, normalised to [-1, 1] per axis.
export function thrustVector(input) {
  const k = input.keys;
  let x = 0;
  let y = 0;
  if (k.has('KeyA') || k.has('ArrowLeft')) x -= 1;
  if (k.has('KeyD') || k.has('ArrowRight')) x += 1;
  if (k.has('KeyW') || k.has('ArrowUp')) y -= 1;
  if (k.has('KeyS') || k.has('ArrowDown')) y += 1;
  return { x, y };
}

// True once for a key pressed since the last frame; call once per frame.
export function wasPressed(input, code) {
  return input.pressed.has(code);
}

// Clear the per-frame "pressed" set after the game has read it.
export function endFrame(input) {
  input.pressed.clear();
  input.mouse.clicked = false;
}
