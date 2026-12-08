// Monsoon Derby — everything the eye sees: a night harbour stadium in the
// rain, floodlights, a wet pitch, a crowd with umbrellas, and the match.
// Visual-only randomness (crowd, rain, puddles) is seeded once here, so the
// same sim time always paints the same frame.

import { FIELD, FONT, GOAL, PALETTE, PITCH, PLAYER, TEAMS } from './config.js';
import { createRandom } from './random.js';

const rnd = createRandom(20261208);

const CROWD_COLORS = ['#f87171', '#fbbf24', '#34d399', '#60a5fa', '#f472b6', '#e2e8f0', '#a78bfa'];
const CONFETTI_COLORS = ['#fbbf24', '#14b8a6', '#f59e0b', '#e2e8f0', '#60a5fa'];

function makeCrowd(y0, y1, count) {
  const out = [];
  for (let i = 0; i < count; i++) {
    out.push({
      x: 60 + rnd.next() * (FIELD.width - 120),
      y: y0 + rnd.next() * (y1 - y0),
      c: rnd.pick(CROWD_COLORS),
      ph: rnd.next() * Math.PI * 2,
      umb: rnd.next() < 0.28,
    });
  }
  return out;
}

const crowdTop = makeCrowd(34, 80, 230);
const crowdBottom = makeCrowd(640, 694, 230);
const rainDrops = Array.from({ length: 120 }, () => ({
  x: rnd.next() * FIELD.width,
  y: rnd.next() * FIELD.height,
  len: 10 + rnd.next() * 14,
  spd: 420 + rnd.next() * 260,
}));
const puddles = Array.from({ length: 8 }, () => ({
  x: PITCH.x + 80 + rnd.next() * (PITCH.width - 160),
  y: PITCH.y + 60 + rnd.next() * (PITCH.height - 120),
  rx: 26 + rnd.next() * 42,
  ry: 7 + rnd.next() * 9,
}));
const splashes = Array.from({ length: 26 }, () => ({
  x: PITCH.x + rnd.next() * PITCH.width,
  y: PITCH.y + rnd.next() * PITCH.height,
  ph: rnd.next() * Math.PI * 2,
}));

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSky(ctx, t) {
  const g = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  g.addColorStop(0, PALETTE.skyTop);
  g.addColorStop(1, PALETTE.skyBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  // Harbour lights along the top edge.
  for (let i = 0; i < 46; i++) {
    const x = 14 + i * 28 + ((i * 37) % 13);
    const tw = 0.5 + 0.5 * Math.sin(t * 1.4 + i * 1.7);
    ctx.fillStyle = `rgba(251,191,36,${0.25 + tw * 0.55})`;
    ctx.fillRect(x, 10 + ((i * 11) % 6), 3, 3);
  }
  // A crane silhouette on the right.
  ctx.strokeStyle = 'rgba(15,23,42,0.9)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(1210, 30);
  ctx.lineTo(1210, 4);
  ctx.lineTo(1262, 4);
  ctx.moveTo(1210, 12);
  ctx.lineTo(1244, 30);
  ctx.stroke();
}

function drawFloodlight(ctx, x, y, tx, ty) {
  const g = ctx.createRadialGradient(x, y, 4, x, y, 130);
  g.addColorStop(0, 'rgba(255,244,214,0.85)');
  g.addColorStop(1, 'rgba(255,244,214,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, 130, 0, Math.PI * 2);
  ctx.fill();
  const cone = ctx.createLinearGradient(x, y, tx, ty);
  cone.addColorStop(0, 'rgba(255,244,214,0.20)');
  cone.addColorStop(1, 'rgba(255,244,214,0.02)');
  ctx.fillStyle = cone;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(tx - 90, ty);
  ctx.lineTo(tx + 90, ty);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(x, y + 8);
  ctx.lineTo(x, y + 34);
  ctx.stroke();
  ctx.fillStyle = '#fef3c7';
  ctx.beginPath();
  ctx.arc(x, y, 7, 0, Math.PI * 2);
  ctx.fill();
}

function drawStands(ctx, t, wave) {
  ctx.fillStyle = PALETTE.stand;
  ctx.fillRect(40, 30, FIELD.width - 80, 56);
  ctx.fillRect(40, 636, FIELD.width - 80, 60);
  ctx.fillStyle = PALETTE.standDark;
  ctx.fillRect(40, 30, FIELD.width - 80, 8);
  ctx.fillRect(40, 636, FIELD.width - 80, 8);
  const amp = wave ? 4.5 : 1.6;
  for (const crowd of [crowdTop, crowdBottom]) {
    for (const fan of crowd) {
      const bob = Math.sin(t * 2.2 + fan.ph) * amp;
      ctx.fillStyle = fan.c;
      ctx.beginPath();
      ctx.arc(fan.x, fan.y + bob, 3.4, 0, Math.PI * 2);
      ctx.fill();
      if (fan.umb) {
        ctx.strokeStyle = 'rgba(226,232,240,0.75)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(fan.x, fan.y + bob - 4, 5.5, Math.PI, 0);
        ctx.stroke();
      }
    }
  }
}

function drawBoards(ctx) {
  const segments = [
    { text: 'RAINPORT FC', bg: PALETTE.boardA, fg: '#082f49' },
    { text: 'MONSOON CUP', bg: PALETTE.boardB, fg: '#451a03' },
    { text: 'BEACON ATHLETIC', bg: PALETTE.boardC, fg: '#0f172a' },
    { text: 'MAKE.FUN', bg: '#7c3aed', fg: '#f5f3ff' },
  ];
  ctx.font = `bold 11px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let row = 0; row < 2; row++) {
    const y = row === 0 ? 88 : 622;
    for (let i = 0; i < 4; i++) {
      const seg = segments[(i + row * 2) % 4];
      const x = 40 + i * 300;
      ctx.fillStyle = seg.bg;
      ctx.fillRect(x, y, 300, 12);
      ctx.fillStyle = seg.fg;
      ctx.fillText(seg.text, x + 150, y + 6.5);
    }
  }
}

function drawPitch(ctx, t) {
  const bands = 8;
  for (let i = 0; i < bands; i++) {
    ctx.fillStyle = i % 2 === 0 ? PALETTE.pitchA : PALETTE.pitchB;
    ctx.fillRect(PITCH.x + (i * PITCH.width) / bands, PITCH.y, PITCH.width / bands, PITCH.height);
  }
  // Wet sheen.
  const sheen = ctx.createLinearGradient(PITCH.x, PITCH.y, PITCH.x + PITCH.width, PITCH.y + PITCH.height);
  sheen.addColorStop(0, 'rgba(255,255,255,0.10)');
  sheen.addColorStop(0.5, 'rgba(255,255,255,0.02)');
  sheen.addColorStop(1, 'rgba(255,255,255,0.09)');
  ctx.fillStyle = sheen;
  ctx.fillRect(PITCH.x, PITCH.y, PITCH.width, PITCH.height);
  // Puddles mirror the floodlights.
  for (const p of puddles) {
    ctx.fillStyle = 'rgba(186,220,255,0.16)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, p.rx * 0.7, p.ry * 0.7, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Rain splash rings.
  ctx.strokeStyle = 'rgba(255,255,255,0.30)';
  ctx.lineWidth = 1;
  for (const s of splashes) {
    const ph = (t * 1.6 + s.ph) % (Math.PI * 2);
    const r = 2 + (ph / (Math.PI * 2)) * 7;
    ctx.globalAlpha = 0.35 * (1 - ph / (Math.PI * 2));
    ctx.beginPath();
    ctx.ellipse(s.x, s.y, r, r * 0.4, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // Lines.
  ctx.strokeStyle = PALETTE.pitchLine;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.width, PITCH.height);
  ctx.beginPath();
  ctx.moveTo(PITCH.x + PITCH.width / 2, PITCH.y);
  ctx.lineTo(PITCH.x + PITCH.width / 2, PITCH.y + PITCH.height);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH.x + PITCH.width / 2, PITCH.y + PITCH.height / 2, 74, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = PALETTE.pitchLine;
  ctx.beginPath();
  ctx.arc(PITCH.x + PITCH.width / 2, PITCH.y + PITCH.height / 2, 3.5, 0, Math.PI * 2);
  ctx.fill();
  for (const side of [0, 1]) {
    const x0 = side === 0 ? PITCH.x : PITCH.x + PITCH.width;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(Math.min(x0, x0 + dir * 110), PITCH.y + 110, 110, PITCH.height - 220);
    ctx.strokeRect(Math.min(x0, x0 + dir * 55), PITCH.y + 170, 55, PITCH.height - 340);
    ctx.beginPath();
    ctx.arc(x0 + dir * 78, PITCH.y + PITCH.height / 2, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Centre badge.
  ctx.font = `bold 15px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.fillText('MONSOON DERBY', PITCH.x + PITCH.width / 2, PITCH.y + PITCH.height / 2 + 96);
}

function drawGoal(ctx, side) {
  const x = side === 'home' ? PITCH.x : PITCH.x + PITCH.width;
  const dir = side === 'home' ? -1 : 1;
  ctx.fillStyle = 'rgba(226,232,240,0.16)';
  ctx.fillRect(Math.min(x, x + dir * GOAL.depth), GOAL.mouthTop, GOAL.depth, GOAL.mouthBottom - GOAL.mouthTop);
  ctx.strokeStyle = 'rgba(226,232,240,0.35)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(x + dir * ((GOAL.depth * i) / 4), GOAL.mouthTop);
    ctx.lineTo(x + dir * ((GOAL.depth * i) / 4), GOAL.mouthBottom);
    ctx.stroke();
  }
  for (let i = 1; i < 6; i++) {
    const y = GOAL.mouthTop + ((GOAL.mouthBottom - GOAL.mouthTop) * i) / 6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + dir * GOAL.depth, y);
    ctx.stroke();
  }
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x, GOAL.mouthTop);
  ctx.lineTo(x, GOAL.mouthBottom);
  ctx.stroke();
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.arc(x, GOAL.mouthTop, 4, 0, Math.PI * 2);
  ctx.arc(x, GOAL.mouthBottom, 4, 0, Math.PI * 2);
  ctx.fill();
}

function drawPlayer(ctx, p, controlled, t) {
  const team = TEAMS[p.side];
  const kit = p.role === 'GK' ? team.keeperKit : team.kit;
  const dark = p.role === 'GK' ? '#7f1d1d' : team.kitDark;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(p.x + 2, p.y + 11, 12, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  if (controlled) {
    ctx.strokeStyle = 'rgba(255,255,255,0.95)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 18, 0, Math.PI * 2);
    ctx.stroke();
    // Stamina arc.
    ctx.strokeStyle = p.stamina > 40 ? '#4ade80' : '#f87171';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 22, -Math.PI / 2, -Math.PI / 2 + (p.stamina / 100) * Math.PI * 2);
    ctx.stroke();
    // Arrow + name.
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - 34);
    ctx.lineTo(p.x - 6, p.y - 26);
    ctx.lineTo(p.x + 6, p.y - 26);
    ctx.closePath();
    ctx.fill();
    ctx.font = `bold 11px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.fillText(p.name, p.x, p.y + 28);
  }
  // Body.
  ctx.fillStyle = kit;
  ctx.beginPath();
  ctx.arc(p.x, p.y, PLAYER.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = dark;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(p.x, p.y, PLAYER.radius, 0, Math.PI * 2);
  ctx.stroke();
  // Facing tick.
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
  ctx.lineTo(p.x + p.fx * 15, p.y + p.fy * 15);
  ctx.stroke();
  // Number.
  ctx.font = `bold 12px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = p.role === 'GK' ? '#1c1917' : team.trim;
  ctx.fillText(String(p.number), p.x, p.y + 0.5);
}

function drawBall(ctx, b, last, dt) {
  const speed = Math.hypot(b.vx, b.vy);
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath();
  ctx.ellipse(b.x + 2, b.y + 8, 8, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();
  if (speed > 300 && last.x !== null) {
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(last.x, last.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.arc(b.x, b.y, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(b.x, b.y, 8, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(b.x - 2, b.y - 1, 2.2, 0, Math.PI * 2);
  ctx.arc(b.x + 3.5, b.y + 3, 1.7, 0, Math.PI * 2);
  ctx.fill();
}

function drawRain(ctx, t, dt) {
  ctx.strokeStyle = PALETTE.rain;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  for (const d of rainDrops) {
    d.y += d.spd * dt;
    d.x += d.spd * 0.28 * dt;
    if (d.y > FIELD.height + 20) { d.y = -20; d.x = rnd.next() * FIELD.width; }
    if (d.x > FIELD.width + 20) d.x = -20;
    ctx.moveTo(d.x, d.y);
    ctx.lineTo(d.x - d.len * 0.28, d.y - d.len);
  }
  ctx.stroke();
}

function drawHud(ctx, s, t) {
  const mm = String(Math.floor(s.clock / 60)).padStart(2, '0');
  const ss = String(Math.floor(s.clock % 60)).padStart(2, '0');
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, FIELD.width / 2 - 190, 6, 380, 52, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 1;
  roundRect(ctx, FIELD.width / 2 - 190, 6, 380, 52, 10);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `bold 20px ${FONT}`;
  ctx.fillStyle = '#f1f5f9';
  ctx.fillText(`${TEAMS.home.short}  ${s.score.home} : ${s.score.away}  ${TEAMS.away.short}`, FIELD.width / 2, 24);
  ctx.font = `12px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(`${mm}:${ss}  ·  MONSOON DERBY`, FIELD.width / 2, 44);
  // Ticker.
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(0, FIELD.height - 22, FIELD.width, 22);
  ctx.font = `13px ${FONT}`;
  ctx.fillStyle = '#e2e8f0';
  ctx.textAlign = 'left';
  ctx.fillText(s.ticker, 14, FIELD.height - 11);
}

function drawBanner(ctx, s, t) {
  if (s.phase === 'goal') {
    const last = s.scorers[s.scorers.length - 1];
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `bold 64px ${FONT}`;
    ctx.fillStyle = PALETTE.gold;
    ctx.shadowColor = 'rgba(0,0,0,0.6)';
    ctx.shadowBlur = 18;
    ctx.fillText('GOAL!', FIELD.width / 2, FIELD.height / 2 - 30);
    ctx.shadowBlur = 0;
    ctx.font = `bold 24px ${FONT}`;
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(last ? (last.ownGoal ? `Own goal — ${last.name}` : `${last.name} — ${TEAMS[last.side].name}`) : '', FIELD.width / 2, FIELD.height / 2 + 18);
    ctx.font = `16px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(`${TEAMS.home.short} ${s.score.home} : ${s.score.away} ${TEAMS.away.short}`, FIELD.width / 2, FIELD.height / 2 + 48);
  } else if (s.phase === 'kickoff') {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `bold 26px ${FONT}`;
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.fillText('KICK-OFF', FIELD.width / 2, FIELD.height / 2 - 120);
  }
}

function drawTitle(ctx, s) {
  ctx.fillStyle = 'rgba(5,8,20,0.62)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `bold 74px ${FONT}`;
  ctx.fillStyle = '#f8fafc';
  ctx.fillText('MONSOON DERBY', FIELD.width / 2, 210);
  ctx.font = `bold 22px ${FONT}`;
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText('Rainport Rovers  vs  Beacon Athletic', FIELD.width / 2, 268);
  ctx.font = `16px ${FONT}`;
  ctx.fillStyle = '#cbd5e1';
  ctx.fillText('Harbour Stadium · night rain · 5-a-side · 3 minutes', FIELD.width / 2, 300);
  ctx.font = `bold 24px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText('Press SPACE or click to kick off', FIELD.width / 2, 380);
  ctx.font = `15px ${FONT}`;
  ctx.fillStyle = '#94a3b8';
  ctx.fillText('Move  WASD / Arrows      Pass  X      Shoot  Space      Sprint  Shift      Pause  P', FIELD.width / 2, 424);
  ctx.fillText('You control the home player nearest the ball — the ring shows who.', FIELD.width / 2, 452);
}

function drawFullTime(ctx, s) {
  ctx.fillStyle = 'rgba(5,8,20,0.72)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  const home = s.score.home;
  const away = s.score.away;
  const result = home > away ? 'Rainport Rovers win it in the rain!' : away > home ? 'Beacon Athletic take the derby!' : 'Honours even in the Monsoon Derby.';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `bold 52px ${FONT}`;
  ctx.fillStyle = '#f8fafc';
  ctx.fillText('FULL TIME', FIELD.width / 2, 180);
  ctx.font = `bold 34px ${FONT}`;
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText(`${TEAMS.home.name} ${home} : ${away} ${TEAMS.away.name}`, FIELD.width / 2, 240);
  ctx.font = `20px ${FONT}`;
  ctx.fillStyle = '#e2e8f0';
  ctx.fillText(result, FIELD.width / 2, 284);
  ctx.font = `16px ${FONT}`;
  ctx.fillStyle = '#cbd5e1';
  if (s.scorers.length === 0) {
    ctx.fillText('No goals — a goalless draw under the floodlights.', FIELD.width / 2, 330);
  } else {
    ctx.fillText('Scorers', FIELD.width / 2, 326);
    s.scorers.forEach((sc, i) => {
      ctx.fillText(`${sc.time}  ${sc.name}  (${TEAMS[sc.side].short})${sc.ownGoal ? ' — own goal' : ''}`, FIELD.width / 2, 356 + i * 24);
    });
  }
  ctx.font = `bold 20px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText('Press SPACE to play again', FIELD.width / 2, 356 + s.scorers.length * 24 + 30);
}

export function createRenderer() {
  const confetti = [];
  let lastGoalTotal = 0;
  let lastT = 0;
  const lastBall = { x: null, y: null };

  function spawnConfetti(s) {
    const side = s.scorers.length > 0 ? s.scorers[s.scorers.length - 1].side : 'home';
    const gx = side === 'home' ? PITCH.x + PITCH.width - 20 : PITCH.x + 20;
    for (let i = 0; i < 160; i++) {
      confetti.push({
        x: gx + (rnd.next() - 0.5) * 120,
        y: GOAL.mouthTop + rnd.next() * (GOAL.mouthBottom - GOAL.mouthTop),
        vx: (rnd.next() - 0.5) * 260,
        vy: -40 - rnd.next() * 180,
        c: rnd.pick(CONFETTI_COLORS),
        life: 1.6 + rnd.next() * 0.8,
      });
    }
  }

  function draw(ctx, s, mode, t) {
    const dt = Math.max(0, Math.min(0.1, t - lastT));
    lastT = t;
    const total = s.score.home + s.score.away;
    if (total > lastGoalTotal) {
      lastGoalTotal = total;
      spawnConfetti(s);
    }
    drawSky(ctx, t);
    drawFloodlight(ctx, 66, 44, 360, 300);
    drawFloodlight(ctx, FIELD.width - 66, 44, FIELD.width - 360, 300);
    drawFloodlight(ctx, 66, FIELD.height - 62, 360, 420);
    drawFloodlight(ctx, FIELD.width - 66, FIELD.height - 62, FIELD.width - 360, 420);
    drawStands(ctx, t, s.phase === 'goal');
    drawBoards(ctx);
    drawPitch(ctx, t);
    drawGoal(ctx, 'home');
    drawGoal(ctx, 'away');
    // Confetti falls behind the players.
    for (let i = confetti.length - 1; i >= 0; i--) {
      const c = confetti[i];
      c.life -= dt;
      if (c.life <= 0) { confetti.splice(i, 1); continue; }
      c.vy += 320 * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      ctx.fillStyle = c.c;
      ctx.fillRect(c.x, c.y, 4, 6);
    }
    for (const p of s.players) drawPlayer(ctx, p, mode === 'playing' && s.controlled === p, t);
    drawBall(ctx, s.ball, lastBall, dt);
    lastBall.x = s.ball.x;
    lastBall.y = s.ball.y;
    drawRain(ctx, t, dt);
    // Lightning flash.
    if (s.flashT > 0) {
      ctx.fillStyle = `rgba(226,232,240,${(s.flashT / 0.12) * 0.22})`;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    }
    drawHud(ctx, s, t);
    drawBanner(ctx, s, t);
    if (mode === 'title') drawTitle(ctx, s);
    if (mode === 'paused') {
      ctx.fillStyle = 'rgba(5,8,20,0.55)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `bold 44px ${FONT}`;
      ctx.fillStyle = '#f8fafc';
      ctx.fillText('PAUSED', FIELD.width / 2, FIELD.height / 2);
      ctx.font = `18px ${FONT}`;
      ctx.fillStyle = '#cbd5e1';
      ctx.fillText('Press P to resume', FIELD.width / 2, FIELD.height / 2 + 44);
    }
    if (s.phase === 'fulltime') drawFullTime(ctx, s);
  }

  return { draw };
}
