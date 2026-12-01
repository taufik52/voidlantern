// VOIDLANTERN — keyboard and mouse input, kept in one place so the
// world update never touches the DOM directly.

export function createInput(canvas) {
  const keys = new Set();
  const state = {
    keys,
    mouseX: 0,
    mouseY: 0,
    mouseDown: false,
    mouseSeen: false,
    // Edge-triggered actions, consumed by the loop each frame.
    pressed: new Set(),
  };

  const down = (e) => {
    if (e.repeat) return;
    keys.add(e.code);
    state.pressed.add(e.code);
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
  };
  const up = (e) => keys.delete(e.code);

  const pos = (e) => {
    const r = canvas.getBoundingClientRect();
    state.mouseX = ((e.clientX - r.left) / r.width) * canvas.width;
    state.mouseY = ((e.clientY - r.top) / r.height) * canvas.height;
    state.mouseSeen = true;
  };

  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  canvas.addEventListener('pointermove', pos);
  canvas.addEventListener('pointerdown', (e) => {
    pos(e);
    state.mouseDown = true;
    state.pressed.add('Pointer');
  });
  window.addEventListener('pointerup', () => {
    state.mouseDown = false;
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  state.axis = () => {
    let x = 0;
    let y = 0;
    if (keys.has('ArrowLeft') || keys.has('KeyA')) x -= 1;
    if (keys.has('ArrowRight') || keys.has('KeyD')) x += 1;
    if (keys.has('ArrowUp') || keys.has('KeyW')) y -= 1;
    if (keys.has('ArrowDown') || keys.has('KeyS')) y += 1;
    if (x !== 0 && y !== 0) {
      const inv = 1 / Math.hypot(x, y);
      x *= inv;
      y *= inv;
    }
    return { x, y };
  };

  state.firing = () => keys.has('Space') || keys.has('KeyZ') || state.mouseDown;

  state.consume = (code) => {
    if (state.pressed.has(code)) {
      state.pressed.delete(code);
      return true;
    }
    return false;
  };

  // Call once per frame: clears the edge-triggered set.
  state.endFrame = () => state.pressed.clear();

  return state;
}
