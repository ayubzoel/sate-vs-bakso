// Keyboard and mouse input for two players on one keyboard, plus the menu keys.
// Each player's input is read as held keys plus edge presses (attacks, jump, confirm).

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

const P1_KEYS = {
  left: ['KeyA'],
  right: ['KeyD'],
  jump: ['KeyW'],
  block: ['KeyS'],
  punch: ['KeyF'],
  kick: ['KeyG'],
  special: ['KeyH'],
};

const P2_KEYS = {
  left: ['ArrowLeft'],
  right: ['ArrowRight'],
  jump: ['ArrowUp'],
  block: ['ArrowDown'],
  punch: ['KeyK', 'Numpad1'],
  kick: ['KeyL', 'Numpad2'],
  special: ['Semicolon', 'Numpad3'],
};

const HELD = ['left', 'right', 'jump', 'block'];
const EDGES = ['punch', 'kick', 'special', 'jump'];

function emptyInput() {
  return { left: false, right: false, jump: false, block: false, punch: false, kick: false, special: false };
}

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  let actions = 0;
  let mouseClicked = false;

  function onKeyDown(event) {
    const code = event.code;
    if (code === 'ArrowLeft' || code === 'ArrowRight' || code === 'ArrowUp' || code === 'ArrowDown' || code === 'Space') {
      event.preventDefault();
    }
    if (event.repeat) return;
    held.add(code);
    pressed.add(code);
    if (code === 'Enter' || code === 'Space') actions |= ACTION_CONFIRM;
    if (code === 'KeyP' || code === 'Escape') actions |= ACTION_PAUSE;
  }

  function onKeyUp(event) {
    held.delete(event.code);
  }

  function onBlur() {
    held.clear();
  }

  function onMouseDown() {
    mouseClicked = true;
    actions |= ACTION_CONFIRM;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('mousedown', onMouseDown);

  function read(mapping) {
    const input = emptyInput();
    for (const name of HELD) {
      input[name] = mapping[name].some((code) => held.has(code));
    }
    for (const name of EDGES) {
      input[name] = mapping[name].some((code) => pressed.has(code));
    }
    return input;
  }

  return {
    /** This frame's inputs for both players; edges are consumed by the read. */
    readPlayers() {
      const p1 = read(P1_KEYS);
      const p2 = read(P2_KEYS);
      pressed.clear();
      return [p1, p2];
    },
    /** Menu actions pressed since the last read (confirm / pause / click). */
    takeActions() {
      const taken = actions | (mouseClicked ? ACTION_CONFIRM : 0);
      actions = 0;
      mouseClicked = false;
      return taken;
    },
  };
}
