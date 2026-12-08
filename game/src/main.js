// Monsoon Derby — entry point. Two modes, picked by the URL:
//   ?shot=start|play|goal|end&seed=N  — stage one deterministic scene, paint
//     it twice, and set window.__shotReady for the screenshot harness.
//   anything else                     — the live game (title → play → full time).
// Live play runs on a fixed 1/60 s simulation step with an accumulator, so
// the match feels the same at any display rate.

import { BEST_KEY, FIELD, STEP } from './config.js';
import { createInput } from './input.js';
import { createRandom } from './random.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';
import { createWorld } from './world.js';

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') || '', 10);
const seed = Number.isFinite(seedParam) ? seedParam : 20261208;

const canvas = document.getElementById('game');
canvas.width = FIELD.width;
canvas.height = FIELD.height;
const ctx = canvas.getContext('2d');

const renderer = createRenderer();
const input = createInput();
input.attach();

function liveSeed() {
  // A fresh match every visit; staged scenes always use the URL seed.
  return (Date.now() % 1000000) + 7;
}

if (shotName) {
  const state = stageShot(shotName, seed);
  const mode = shotName === 'start' ? 'title' : shotName === 'end' ? 'playing' : 'playing';
  renderer.draw(ctx, state, mode, state.time);
  renderer.draw(ctx, state, mode, state.time);
  window.__shotReady = true;
} else {
  let world = createWorld(createRandom(liveSeed()));
  let mode = 'title';
  let acc = 0;
  let last = performance.now();

  function restart() {
    world = createWorld(createRandom(liveSeed()));
    mode = 'playing';
  }

  canvas.addEventListener('click', () => {
    if (mode === 'title') mode = 'playing';
    else if (world.state.phase === 'fulltime') restart();
  });

  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    const sample = input.sample();
    if (sample.pause && mode !== 'title') {
      mode = mode === 'paused' ? 'playing' : 'paused';
    }
    if (mode === 'title') {
      if (sample.confirm) mode = 'playing';
      // The demo match plays behind the title.
      world.step(STEP, null, true);
      renderer.draw(ctx, world.state, 'title', world.state.time);
    } else if (mode === 'paused') {
      renderer.draw(ctx, world.state, 'paused', world.state.time);
    } else {
      if (sample.confirm && world.state.phase === 'fulltime') restart();
      acc += dt;
      while (acc >= STEP) {
        world.step(STEP, sample, false);
        acc -= STEP;
      }
      if (world.state.phase === 'fulltime' && !world.state.saved) {
        world.state.saved = true;
        try {
          const prev = JSON.parse(localStorage.getItem(BEST_KEY) || 'null');
          const cur = { home: world.state.score.home, away: world.state.score.away, at: new Date().toISOString() };
          if (!prev || cur.home > prev.home || (cur.home === prev.home && cur.away < prev.away)) {
            localStorage.setItem(BEST_KEY, JSON.stringify(cur));
          }
        } catch (err) {
          // Storage unavailable — the match still ends fine.
        }
      }
      renderer.draw(ctx, world.state, 'playing', world.state.time);
    }
    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
}
