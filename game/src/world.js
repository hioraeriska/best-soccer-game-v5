// Monsoon Derby — the match itself: 5-a-side, 3 minutes, rain.
// One fixed-step simulation. Every random choice comes from the seeded
// generator, so a fixed seed always replays the same match. The human
// controls the home player nearest the ball; everyone else is AI.
// In demo mode (title screen and screenshot scenes) the AI runs both sides.

import { AI, BALL, FORMATION, GOAL, MATCH_SECONDS, PHASE, PITCH, PLAYER, STEP, TEAMS } from './config.js';

export const EVENT_GOAL = 1;
export const EVENT_FULLTIME = 2;
export const EVENT_SAVE = 4;

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);

function anchorFor(side, role, index) {
  const f = FORMATION[role];
  const spot = Array.isArray(f) ? f[index] : f;
  const px = PITCH.x + spot.x * PITCH.width;
  const py = PITCH.y + spot.y * PITCH.height;
  if (side === 'home') return { x: px, y: py };
  return { x: PITCH.x + PITCH.width - (px - PITCH.x), y: py };
}

function goalCentre(side) {
  const y = (GOAL.mouthTop + GOAL.mouthBottom) / 2;
  return side === 'home'
    ? { x: PITCH.x + PITCH.width, y }
    : { x: PITCH.x, y };
}

function ownGoalCentre(side) {
  return goalCentre(side === 'home' ? 'away' : 'home');
}

export function createWorld(random) {
  const state = {
    clock: 0,
    phase: 'kickoff',
    phaseT: PHASE.kickoff,
    score: { home: 0, away: 0 },
    players: [],
    ball: { x: 0, y: 0, vx: 0, vy: 0, owner: null, lastTouch: 'home', lastTouchPlayer: null },
    scorers: [],
    ticker: 'Monsoon Derby — Rainport Rovers vs Beacon Athletic. Kick-off in the rain.',
    flashT: 0,
    nextFlash: 24 + random.next() * 18,
    time: 0,
    controlled: null,
    shotOnTarget: false,
  };

  function makePlayers() {
    const list = [];
    for (const side of ['home', 'away']) {
      const defs = TEAMS[side].players;
      let df = 0;
      let fw = 0;
      defs.forEach((def, i) => {
        const slot = def.role === 'GK' ? 0 : def.role === 'DF' ? df++ : fw++;
        const anchor = anchorFor(side, def.role, slot);
        list.push({
          side, index: i, number: def.number, name: def.name, role: def.role,
          x: anchor.x, y: anchor.y, anchorX: anchor.x, anchorY: anchor.y,
          vx: 0, vy: 0, fx: side === 'home' ? 1 : -1, fy: 0,
          stamina: PLAYER.staminaMax, tackleT: 0, decideT: 0,
          shootCd: 0, diving: 0, hasBall: false,
        });
      });
    }
    return list;
  }

  function resetPositions(kickoffSide) {
    for (const p of state.players) {
      const a = anchorFor(p.side, p.role, p.role === 'GK' ? 0 : p.role === 'DF' ? state.players.filter((q) => q.side === p.side && q.role === 'DF').indexOf(p) : state.players.filter((q) => q.side === p.side && q.role === 'FW').indexOf(p));
      p.x = a.x; p.y = a.y; p.vx = 0; p.vy = 0;
      p.fx = p.side === 'home' ? 1 : -1; p.fy = 0;
      p.stamina = PLAYER.staminaMax; p.tackleT = 0; p.decideT = 0; p.shootCd = 0; p.diving = 0; p.hasBall = false;
    }
    const kick = state.players.find((p) => p.side === kickoffSide && p.role === 'FW');
    state.ball.x = PITCH.x + PITCH.width / 2;
    state.ball.y = PITCH.y + PITCH.height / 2;
    state.ball.vx = 0; state.ball.vy = 0;
    state.ball.owner = kick;
    state.ball.lastTouch = kickoffSide;
    if (kick) kick.hasBall = true;
  }

  function reset() {
    state.clock = 0;
    state.phase = 'kickoff';
    state.phaseT = PHASE.kickoff;
    state.score = { home: 0, away: 0 };
    state.scorers = [];
    state.players = makePlayers();
    state.ticker = 'Monsoon Derby — Rainport Rovers vs Beacon Athletic. Kick-off in the rain.';
    state.flashT = 0;
    state.time = 0;
    state.controlled = null;
    resetPositions('home');
  }

  function nearestPlayerTo(x, y, side) {
    let best = null;
    let bestD = Infinity;
    for (const p of state.players) {
      if (side && p.side !== side) continue;
      const d = dist(p.x, p.y, x, y);
      if (d < bestD) { bestD = d; best = p; }
    }
    return best;
  }

  function giveBall(player) {
    if (state.ball.owner) state.ball.owner.hasBall = false;
    state.ball.owner = player;
    state.ball.lastTouch = player.side;
    state.ball.lastTouchPlayer = player;
    player.hasBall = true;
    player.decideT = 0;
  }

  function looseBall(vx, vy) {
    if (state.ball.owner) state.ball.owner.hasBall = false;
    state.ball.owner = null;
    state.ball.vx = vx;
    state.ball.vy = vy;
  }

  function bestPassTarget(carrier) {
    let best = null;
    let bestScore = -Infinity;
    const goal = goalCentre(carrier.side);
    const toward = carrier.side === 'home' ? 1 : -1;
    for (const mate of state.players) {
      if (mate.side !== carrier.side || mate === carrier) continue;
      const forward = (mate.x - carrier.x) * toward;
      let openness = Infinity;
      for (const opp of state.players) {
        if (opp.side === carrier.side) continue;
        openness = Math.min(openness, dist(mate.x, mate.y, opp.x, opp.y));
      }
      const d = dist(carrier.x, carrier.y, mate.x, mate.y);
      const score = forward * 1.0 + openness * 0.9 - d * 0.15;
      if (score > bestScore) { bestScore = score; best = mate; }
    }
    return best;
  }

  function passBall(carrier) {
    const target = bestPassTarget(carrier);
    if (!target) return;
    const leadX = target.x + target.vx * 0.25;
    const leadY = target.y + target.vy * 0.25;
    const d = Math.max(1, dist(carrier.x, carrier.y, leadX, leadY));
    const speed = Math.min(BALL.passSpeed, 240 + d * 0.9);
    looseBall(((leadX - carrier.x) / d) * speed, ((leadY - carrier.y) / d) * speed);
    state.ticker = `${carrier.name} slips it to ${target.name}.`;
  }

  function shootBall(carrier) {
    const goal = goalCentre(carrier.side);
    const keeper = state.players.find((p) => p.side !== carrier.side && p.role === 'GK');
    const farPost = keeper && keeper.y > (GOAL.mouthTop + GOAL.mouthBottom) / 2 ? GOAL.mouthTop + 14 : GOAL.mouthBottom - 14;
    const tx = goal.x + (carrier.side === 'home' ? 8 : -8);
    const ty = farPost + random.range(-8, 8);
    const d = Math.max(1, dist(carrier.x, carrier.y, tx, ty));
    const speed = Math.min(BALL.maxShotSpeed, 430 + d * 0.9);
    looseBall(((tx - carrier.x) / d) * speed, ((ty - carrier.y) / d) * speed);
    carrier.shootCd = PLAYER.shootCooldown;
    state.shotOnTarget = true;
    state.ticker = `${carrier.name} shoots!`;
  }

  function moveToward(p, tx, ty, speed, dt) {
    const d = Math.max(0.001, dist(p.x, p.y, tx, ty));
    const want = Math.min(speed, d / dt);
    p.vx = ((tx - p.x) / d) * want;
    p.vy = ((ty - p.y) / d) * want;
    if (d > 4) { p.fx = (tx - p.x) / d; p.fy = (ty - p.y) / d; }
  }

  function carrierBrain(p, dt) {
    const goal = goalCentre(p.side);
    const dGoal = dist(p.x, p.y, goal.x, goal.y);
    const angle = Math.abs(Math.atan2(goal.y - p.y, (goal.x - p.x) * (p.side === 'home' ? 1 : -1)));
    let pressed = false;
    for (const opp of state.players) {
      if (opp.side !== p.side && dist(opp.x, opp.y, p.x, p.y) < AI.pressRange) { pressed = true; break; }
    }
    if (p.shootCd <= 0 && dGoal < AI.shootRange && angle < (AI.shootAngleDeg * Math.PI) / 180) {
      shootBall(p);
      return;
    }
    if (pressed) {
      p.decideT += dt;
      if (p.decideT >= AI.pressDecide) {
        if (random.next() < 0.45) passBall(p);
        else {
          // Dodge past the presser: sidestep toward the open flank.
          const open = p.y < PITCH.y + PITCH.height / 2 ? 1 : -1;
          moveToward(p, p.x + (p.side === 'home' ? 60 : -60), p.y + open * 90, PLAYER.speed, dt);
        }
        p.decideT = 0;
      }
      return;
    }
    p.decideT = 0;
    moveToward(p, goal.x, goal.y + random.range(-30, 30), PLAYER.speed, dt);
  }

  function keeperBrain(p, dt) {
    const b = state.ball;
    const gx = p.side === 'home' ? PITCH.x + 14 : PITCH.x + PITCH.width - 14;
    const movingAtGoal = (p.side === 'home' && b.vx < -160) || (p.side === 'away' && b.vx > 160);
    const nearGoal = dist(b.x, b.y, gx, (GOAL.mouthTop + GOAL.mouthBottom) / 2) < 280;
    if (movingAtGoal && nearGoal && b.owner === null) {
      // Dive at the ball's line.
      const t = clamp((gx - b.x) / (b.vx || 1), 0, 0.6);
      const iy = clamp(b.y + b.vy * t, GOAL.mouthTop - 30, GOAL.mouthBottom + 30);
      moveToward(p, gx, iy, PLAYER.keeperSpeed + 110, dt);
      p.diving = Math.max(p.diving, 0.25);
      return;
    }
    const guardY = clamp(b.y, GOAL.mouthTop - 46, GOAL.mouthBottom + 46);
    moveToward(p, gx, guardY, PLAYER.keeperSpeed, dt);
  }

  function aiMove(p, dt) {
    if (p.hasBall) { carrierBrain(p, dt); return; }
    if (p.role === 'GK') { keeperBrain(p, dt); return; }
    const b = state.ball;
    const carrier = b.owner;
    if (carrier && carrier.side !== p.side) {
      // Nearest outfield player presses; the rest cover.
      const presser = nearestPlayerTo(b.x, b.y, p.side);
      if (presser === p) {
        const ix = b.x + b.vx * 0.12;
        const iy = b.y + b.vy * 0.12;
        moveToward(p, ix, iy, PLAYER.speed, dt);
        return;
      }
    }
    if (carrier && carrier.side === p.side) {
      // Support run: push upfield of the carrier, staying onside of the shape.
      const toward = p.side === 'home' ? 1 : -1;
      const tx = clamp(p.anchorX + (b.x - p.anchorX) * AI.supportPull + toward * 70, PITCH.x + 20, PITCH.x + PITCH.width - 20);
      const ty = clamp(p.anchorY + (b.y - p.anchorY) * AI.supportPull, PITCH.y + 20, PITCH.y + PITCH.height - 20);
      moveToward(p, tx, ty, PLAYER.speed * 0.9, dt);
      return;
    }
    // Loose ball: nearest chases, the rest hold shape.
    const chaser = nearestPlayerTo(b.x, b.y, p.side);
    if (chaser === p) {
      moveToward(p, b.x + b.vx * 0.1, b.y + b.vy * 0.1, PLAYER.speed, dt);
    } else {
      moveToward(p, p.anchorX, p.anchorY, PLAYER.speed * 0.8, dt);
    }
  }

  function integrate(p, dt) {
    p.x = clamp(p.x + p.vx * dt, PITCH.x - 30, PITCH.x + PITCH.width + 30);
    p.y = clamp(p.y + p.vy * dt, PITCH.y - 30, PITCH.y + PITCH.height + 30);
    if (p.diving > 0) p.diving -= dt;
    if (p.shootCd > 0) p.shootCd -= dt;
  }

  function collectLooseBall() {
    const b = state.ball;
    if (b.owner || Math.hypot(b.vx, b.vy) > BALL.looseSpeed + 200) return;
    // Nearest player wins the loose ball — never loop order.
    const p = nearestPlayerTo(b.x, b.y, null);
    if (p && dist(p.x, p.y, b.x, b.y) < PLAYER.possessRange) giveBall(p);
  }

  function tackleCheck(dt) {
    const carrier = state.ball.owner;
    if (!carrier) return;
    for (const opp of state.players) {
      if (opp.side === carrier.side) continue;
      if (dist(opp.x, opp.y, carrier.x, carrier.y) < PLAYER.tackleRange) {
        opp.tackleT += dt;
        if (opp.tackleT >= AI.tackleWindow) {
          opp.tackleT = 0;
          if (random.next() < AI.tackleWin) {
            const dirx = carrier.x - opp.x;
            const diry = carrier.y - opp.y;
            const d = Math.max(1, Math.hypot(dirx, diry));
            looseBall((dirx / d) * 120, (diry / d) * 120);
            state.ticker = `${opp.name} wins it back!`;
            return;
          }
        }
      } else {
        opp.tackleT = 0;
      }
    }
  }

  function goalScored(side) {
    const toucher = state.ball.lastTouchPlayer;
    const ownGoal = !!toucher && toucher.side !== side;
    const name = toucher ? toucher.name : 'Unknown';
    const minute = Math.floor(state.clock / 60);
    const second = Math.floor(state.clock % 60);
    state.score[side] += 1;
    state.scorers.push({ name, side, ownGoal, time: `${String(minute).padStart(2, '0')}:${String(second).padStart(2, '0')}` });
    state.ticker = ownGoal
      ? `Own goal! ${name} turns it into his own net.`
      : `GOAL! ${name} scores for ${TEAMS[side].name}!`;
    state.phase = 'goal';
    state.phaseT = PHASE.celebrate;
    if (state.ball.owner) state.ball.owner.hasBall = false;
    state.ball.owner = null;
    state.ball.vx = 0; state.ball.vy = 0;
  }

  function deadBall() {
    const b = state.ball;
    const spotX = clamp(b.x, PITCH.x + 24, PITCH.x + PITCH.width - 24);
    const spotY = clamp(b.y, PITCH.y + 24, PITCH.y + PITCH.height - 24);
    const side = b.lastTouch === 'home' ? 'away' : 'home';
    const taker = nearestPlayerTo(spotX, spotY, side);
    state.ball.x = spotX; state.ball.y = spotY;
    state.ball.vx = 0; state.ball.vy = 0;
    if (taker) giveBall(taker);
    state.phase = 'dead';
    state.phaseT = PHASE.deadBall;
    state.ticker = `${TEAMS[side].name} restart from the touchline.`;
  }

  function stepBall(dt) {
    const b = state.ball;
    if (b.owner) {
      const o = b.owner;
      b.x = o.x + o.fx * PLAYER.dribbleOffset;
      b.y = o.y + o.fy * PLAYER.dribbleOffset;
      b.vx = 0; b.vy = 0;
      return;
    }
    const damp = Math.pow(BALL.damping, dt);
    b.vx *= damp; b.vy *= damp;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (Math.hypot(b.vx, b.vy) < 240) state.shotOnTarget = false;
    // Keeper save: a diving keeper within reach kills a shot's pace.
    for (const p of state.players) {
      if (p.role !== 'GK') continue;
      if (state.shotOnTarget && dist(p.x, p.y, b.x, b.y) < 26 && Math.hypot(b.vx, b.vy) > 240) {
        b.vx *= 0.25; b.vy *= 0.25;
        b.vx += (p.side === 'home' ? 1 : -1) * 120;
        state.shotOnTarget = false;
        state.ticker = `What a save by ${p.name}!`;
      }
    }
    // Top / bottom touchlines.
    if (b.y < PITCH.y || b.y > PITCH.y + PITCH.height) {
      deadBall();
      return;
    }
    // Behind the goal line.
    if (b.x < PITCH.x || b.x > PITCH.x + PITCH.width) {
      const inMouth = b.y > GOAL.mouthTop && b.y < GOAL.mouthBottom;
      if (inMouth) goalScored(b.x < PITCH.x ? 'away' : 'home');
      else deadBall();
    }
  }

  function updateControlled() {
    const b = state.ball;
    state.controlled = nearestPlayerTo(b.x, b.y, 'home');
    if (state.controlled && state.controlled.role === 'GK' && b.owner && b.owner.side === 'home') {
      // Never hand the human the keeper while a teammate has the ball.
      const mates = state.players.filter((p) => p.side === 'home' && p.role !== 'GK');
      state.controlled = mates.reduce((best, p) => (dist(p.x, p.y, b.x, b.y) < dist(best.x, best.y, b.x, b.y) ? p : best), mates[0]);
    }
  }

  function humanMove(p, input, dt) {
    const mag = Math.hypot(input.x, input.y);
    const sprinting = input.sprint && p.stamina > 1;
    const speed = sprinting ? PLAYER.sprintSpeed : PLAYER.speed;
    if (mag > 0.01) {
      p.vx = (input.x / Math.max(1, mag)) * speed;
      p.vy = (input.y / Math.max(1, mag)) * speed;
      p.fx = input.x / Math.max(1, mag);
      p.fy = input.y / Math.max(1, mag);
    } else {
      p.vx = 0; p.vy = 0;
    }
    if (sprinting && mag > 0.01) p.stamina = Math.max(0, p.stamina - PLAYER.sprintDrain * dt);
    else p.stamina = Math.min(PLAYER.staminaMax, p.stamina + PLAYER.staminaRegen * dt);
    if (input.pass && p.hasBall) passBall(p);
    else if (input.shoot && p.hasBall) shootBall(p);
  }

  function step(dt, input, demo) {
    let events = 0;
    state.time += dt;
    if (state.flashT > 0) state.flashT -= dt;
    else if (state.time > state.nextFlash) {
      state.flashT = 0.12;
      state.nextFlash = state.time + 24 + random.next() * 18;
    }
    if (state.phase === 'kickoff' || state.phase === 'dead') {
      state.phaseT -= dt;
      if (state.phaseT <= 0) state.phase = 'play';
      return events;
    }
    if (state.phase === 'goal') {
      state.phaseT -= dt;
      if (state.phaseT <= 0) {
        const conceding = state.scorers.length > 0 && state.scorers[state.scorers.length - 1].side === 'home' ? 'away' : 'home';
        resetPositions(conceding);
        state.phase = 'kickoff';
        state.phaseT = PHASE.kickoff;
        state.ticker = `${TEAMS[conceding].name} kick off again.`;
      }
      return events;
    }
    if (state.phase === 'fulltime') return events;

    // Play phase.
    state.clock += dt;
    if (state.clock >= MATCH_SECONDS) {
      state.clock = MATCH_SECONDS;
      state.phase = 'fulltime';
      state.ticker = `Full time — ${TEAMS.home.name} ${state.score.home}, ${TEAMS.away.name} ${state.score.away}.`;
      return events | EVENT_FULLTIME;
    }
    updateControlled();
    for (const p of state.players) {
      if (!demo && p === state.controlled && p.side === 'home' && input) humanMove(p, input, dt);
      else aiMove(p, dt);
    }
    for (const p of state.players) integrate(p, dt);
    stepBall(dt);
    collectLooseBall();
    tackleCheck(dt);
    if (state.phase === 'goal') events |= EVENT_GOAL;
    return events;
  }

  reset();

  return { state, reset, step };
}
