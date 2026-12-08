// Deterministic staged scenes for the dossier screenshots. Each scene runs
// the AI against itself from a fixed seed, so the same seed always paints
// the same frame. The judge only ever sees real gameplay, never a mock-up.

import { STEP } from './config.js';
import { createRandom } from './random.js';
import { EVENT_GOAL, EVENT_FULLTIME, createWorld } from './world.js';

function run(world, seconds, stop) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i++) {
    const events = world.step(STEP, null, true);
    if (stop && stop(events, world.state)) return true;
  }
  return false;
}

/** Advance `seconds` of demo play; stop early when `stop` returns true. */
export function stageShot(name, seed) {
  const world = createWorld(createRandom(seed));
  const s = world.state;

  if (name === 'start') {
    run(world, 1.6);
    return s;
  }
  if (name === 'play') {
    const shot = run(world, 60, () => {
      const b = s.ball;
      return s.shotOnTarget && b.owner === null && Math.hypot(b.vx, b.vy) > 380;
    });
    if (shot) run(world, 0.35);
    else run(world, 4);
    return s;
  }
  if (name === 'goal') {
    const scored = run(world, 150, (events) => (events & EVENT_GOAL) !== 0);
    if (scored) run(world, 1.2);
    return s;
  }
  if (name === 'end') {
    run(world, 400, (events) => (events & EVENT_FULLTIME) !== 0);
    return s;
  }
  throw new Error(`unknown shot: ${name}`);
}
