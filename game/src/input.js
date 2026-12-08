// Keyboard + mouse for Monsoon Derby. WASD or arrows move, X passes,
// Space shoots, Shift sprints, P or Esc pauses. The game also starts and
// restarts on a click, so a mouse-only player can get into a match.

export function createInput() {
  const keys = new Set();
  const pressed = new Set();

  function onKeyDown(event) {
    const k = event.key.toLowerCase();
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) event.preventDefault();
    if (!keys.has(k)) pressed.add(k);
    keys.add(k);
  }

  function onKeyUp(event) {
    keys.delete(event.key.toLowerCase());
  }

  function attach() {
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
  }

  function detach() {
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
  }

  /** Direction + edge-triggered actions for this frame; edges are consumed here. */
  function sample() {
    const x = (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0);
    const y = (keys.has('s') || keys.has('arrowdown') ? 1 : 0) - (keys.has('w') || keys.has('arrowup') ? 1 : 0);
    const out = {
      x,
      y,
      pass: pressed.has('x'),
      shoot: pressed.has(' ') || pressed.has('enter'),
      sprint: keys.has('shift'),
      pause: pressed.has('p') || pressed.has('escape'),
      confirm: pressed.has(' ') || pressed.has('enter'),
    };
    pressed.clear();
    return out;
  }

  return { attach, detach, sample };
}
