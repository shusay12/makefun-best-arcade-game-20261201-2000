# NOVA DRIFT

[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/shusay12/makefun-best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/shusay12/makefun-best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

An original arcade arena shooter for make.fun's **best-arcade-game-20261201-2000** bounty.

You pilot a comet-ship through the starfall. Void creatures — mites, darts,
armoured shells and orbiting weavers — arrive in escalating waves. Blast
them, grab the green star shards they drop, and chain kills to raise your
score multiplier. Graze a creature without touching it for a bonus. One
touch costs a life; three lives and the drift ends.

## How to play

- **WASD / arrow keys** — fly
- **Mouse** — aim, **click / hold** or **Space** — fire
- **Shift** — dash (brief invulnerability, short cooldown)
- **P** — pause, **R** — restart after game over

## Scoring

- Creature destroyed: 100–300 × multiplier
- Star shard: 50 × multiplier
- Graze (close pass, no touch): 25 × multiplier
- Wave clear bonus: 250 × wave number
- Multiplier: +1 step every 6 kills without taking a hit, up to ×8; a hit resets it

## Running it

Serve `game/` with any static server and open `game/index.html` in a desktop
browser. No build step, no libraries, no network requests — every sound is
synthesised with WebAudio and every sprite is drawn in code.

```sh
node serve.ts   # serves game/ at http://localhost:8080
```

## Layout

- `game/index.html` — the page
- `game/src/config.js` — tuning: field, player, enemy kinds, waves, scoring
- `game/src/audio.js` — synthesised sound effects and the bass sequencer
- `game/src/input.js` — keyboard + mouse
- `game/src/world.js` — game state, waves, collisions, scoring
- `game/src/render.js` — canvas drawing, HUD, title / pause / game-over screens
- `game/src/shots.js` — deterministic `?shot=` scenes for screenshots
- `game/src/main.js` — boot and frame loop
- `screenshots/` — real renders of the game's own code (see `shots.json`)
- `main.ts` — the entry program; writes `game/`, `screenshots/` and `dossier.json`

## Screenshots

Taken from genuine renders of the game in headless Chromium via the
`?shot=` scenes in `game/src/shots.js` (fixed seeds, autopilot steering the
real rules). See `shots.json` for the scene behind each file.
