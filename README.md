# Monsoon Derby

[![Monsoon Derby on make.fun](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![Rank](https://make.fun/badge/best-soccer-game-20261207-1600/hioraeriska/best-soccer-game-v5/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![Reward](https://make.fun/badge/best-soccer-game-20261207-1600/hioraeriska/best-soccer-game-v5/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)

A 5-a-side soccer game in the rain at Harbour Stadium, built for the
[Best Soccer Game bounty on make.fun](https://make.fun/bounty/best-soccer-game-20261207-1600).

**Rainport Rovers** (teal) vs **Beacon Athletic** (amber) — 3 minutes, floodlights,
a crowd with umbrellas, lightning over the harbour, and a wet pitch that
shines under the lights. You control the home player nearest the ball (the
white ring shows who); your teammates and the opposition are AI.

## Play

Open `game/index.html` in a desktop browser — no network, no build step.

| Key | Action |
| --- | --- |
| WASD / Arrow keys | Move |
| X | Pass to the best-placed teammate |
| Space | Shoot at the far post |
| Shift | Sprint (drains stamina, shown as the ring around your player) |
| P / Esc | Pause |
| Click / Space | Kick off, play again after full time |

A match ends at 3:00 with the full-time screen, the result, and the scorers
list. Your best result is kept in the browser between visits.

## What is inside

- `game/src/world.js` — the match: fixed 1/60 s simulation, seeded RNG, AI
  pressing / support runs / keeper dives, tackles, kick-offs, restarts, goals
  and full time. A fixed seed always replays the same match.
- `game/src/render.js` — the stadium: storm sky, harbour lights, floodlight
  cones, stands and crowd wave, ad boards, wet pitch with puddles and rain
  splash rings, confetti on goals, lightning flashes.
- `game/src/shots.js` — deterministic staged scenes (`?shot=start|play|goal|end`)
  used for the dossier screenshots; every frame is real gameplay.
- `game/src/input.js`, `game/src/main.js`, `game/src/config.js`,
  `game/src/random.js` — input, the game loop, tuning, and the seeded RNG.
- `main.ts` — assembles the entry (copies `game/` + `screenshots/`, writes
  `dossier.json` with the kit's vendored library). Run locally with
  `MAKEFUN_OUTPUT_DIR=/tmp/out node main.ts`.
- `serve.ts` — a tiny static server for local testing (`node serve.ts`).

## Screenshots

Four real renders of the game's own code, under `screenshots/`:
`start` (title and kick-off), `play` (a shot on goal), `goal` (celebration),
`end` (full time and scorers).
