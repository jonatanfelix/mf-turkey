// Keyboard and pointer input. Held keys read as jump/duck every frame; one-shot presses (start or
// restart, pause, mute, jump) are queued as bit flags and taken once per frame, so a press between
// two frames is never lost and never counted twice.
export const ACTION = { CONFIRM: 1, PAUSE: 2, MUTE: 4, JUMP: 8 };

const JUMP = new Set(['Space', 'ArrowUp', 'KeyW']);
const DUCK = new Set(['ArrowDown', 'KeyS']);
const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const MUTE = new Set(['KeyM']);

export function createInput(target) {
  let jumpHeld = false;
  let duckHeld = false;
  let pending = 0;

  window.addEventListener('keydown', (event) => {
    const code = event.code;
    let handled = true;
    if (JUMP.has(code)) {
      jumpHeld = true;
      if (!event.repeat) pending |= ACTION.JUMP;
    } else if (DUCK.has(code)) {
      duckHeld = true;
    } else if (PAUSE.has(code)) {
      if (!event.repeat) pending |= ACTION.PAUSE;
    } else if (MUTE.has(code)) {
      if (!event.repeat) pending |= ACTION.MUTE;
    } else {
      handled = false;
    }
    // Space both jumps in play and confirms on the title and end screens.
    if (CONFIRM.has(code)) {
      if (!event.repeat) pending |= ACTION.CONFIRM;
      handled = true;
    }
    if (!handled) return;
    event.preventDefault();
  });

  window.addEventListener('keyup', (event) => {
    if (JUMP.has(event.code)) jumpHeld = false;
    else if (DUCK.has(event.code)) duckHeld = false;
  });

  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    jumpHeld = false;
    duckHeld = false;
  });

  target.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    pending |= ACTION.CONFIRM | ACTION.JUMP;
  });

  return {
    /** Everything since the last call: queued actions and the held controls. */
    take() {
      const actions = pending;
      pending = 0;
      return {
        actions,
        jumpPressed: (actions & ACTION.JUMP) !== 0,
        jump: jumpHeld,
        duck: duckHeld,
      };
    },
    /** Drops queued presses, for a restart that must not inherit the start key. */
    reset() {
      pending = 0;
      jumpHeld = false;
      duckHeld = false;
    },
  };
}
