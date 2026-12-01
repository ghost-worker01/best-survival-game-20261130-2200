// Emberfall Vale — keyboard and mouse input. Keys are read each frame into a
// plain movement vector plus one-shot actions; the mouse is used for the HUD
// craft buttons and for clicking a nearby node or wolf.

import { BUTTONS } from './config.js';

export function createInput(canvas) {
  const keys = new Set();
  const state = {
    mouseX: 0, mouseY: 0,
    clickedButton: null, // id of a HUD button clicked this frame, or null
    clickedWorld: null, // world-space point clicked this frame, or null
    swingPressed: false,
  };

  const KEY_ACTIONS = {
    KeyE: 'gather',
    Space: 'swing',
    KeyQ: 'eat',
    Digit1: 'campfire',
    Digit2: 'shelter',
    Digit3: 'torch',
    KeyP: 'pause',
    KeyM: 'mute',
    KeyR: 'restart',
  };

  /** One-shot actions pressed since the last frame was read. */
  const pressed = new Set();

  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (!event.repeat) {
      keys.add(event.code);
      const action = KEY_ACTIONS[event.code];
      if (action) pressed.add(action);
    }
  });
  window.addEventListener('keyup', (event) => keys.delete(event.code));
  window.addEventListener('blur', () => keys.clear());

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 720,
    };
  }

  canvas.addEventListener('pointerdown', (event) => {
    const point = canvasPoint(event);
    state.mouseX = point.x;
    state.mouseY = point.y;
    const button = BUTTONS.find((b) => point.x >= b.x && point.x <= b.x + b.w
      && point.y >= b.y && point.y <= b.y + b.h);
    if (button) state.clickedButton = button.id;
    else state.clickedWorld = point;
  });
  canvas.addEventListener('pointermove', (event) => {
    const point = canvasPoint(event);
    state.mouseX = point.x;
    state.mouseY = point.y;
  });

  /** Read the current frame's input and clear the one-shot presses. */
  state.read = function read(camera) {
    let mx = 0;
    let my = 0;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) mx -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) mx += 1;
    if (keys.has('KeyW') || keys.has('ArrowUp')) my -= 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) my += 1;
    const frame = {
      mx, my,
      gather: keys.has('KeyE') || state.clickedWorld !== null,
      swing: pressed.has('swing'),
      eat: pressed.has('eat'),
      build: pressed.has('campfire') ? 'campfire'
        : pressed.has('shelter') ? 'shelter'
        : pressed.has('torch') ? 'torch' : null,
      pause: pressed.has('pause'),
      mute: pressed.has('mute'),
      restart: pressed.has('restart'),
      button: state.clickedButton,
      clickWorld: state.clickedWorld && camera
        ? { x: state.clickedWorld.x + camera.x, y: state.clickedWorld.y + camera.y }
        : null,
    };
    pressed.clear();
    state.clickedButton = null;
    state.clickedWorld = null;
    return frame;
  };

  return state;
}
