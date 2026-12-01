[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/taufik52/voidlantern/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/taufik52/voidlantern/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

# VOIDLANTERN — Neon Arcade Shooter

You are the last lantern-ship. The void sends its shapes in from the right —
darting motes, weaving diamonds, armored bulwarks, and every fourth round the
Void Maw itself. Burn them down, catch the light shards they drop, and do not
let the dark touch your hull.

An entry for the [make.fun best-arcade-game bounty](https://make.fun/bounty/best-arcade-game-20261201-2000):
a complete arcade game in one screen, offline, no network requests, plain
Canvas 2D + synthesized WebAudio sound. No libraries vendored.

## How to play

| Control | Action |
|---|---|
| Arrows / WASD or mouse | Fly the lantern-ship |
| Space / Z or click-hold | Fire |
| Enter / click | Start |
| R | Fly again after game over |
| P or Esc | Pause |
| M | Mute |
| C | Insert coin (credits are flavor, the game never blocks you) |

- **Score** is top-left, **lives** under it, **round** top-right, **best** score
  bottom-left, **credits** bottom-right.
- Kills drop **light shards** (+25) and sometimes a power-up: **S** spread shot,
  **R** rapid fire, **H** shield.
- Every round cleared pays a **+250 bonus**. Every 4th round is a boss round.
- Three lives. A hit costs one life and a short blink of invulnerability.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Screenshot scenes (deterministic, used for `screenshots/`):

```sh
http://localhost:8080/?shot=start&seed=1   # title
http://localhost:8080/?shot=play&seed=1    # mid-action, round 2
http://localhost:8080/?shot=boss&seed=1    # boss round
http://localhost:8080/?shot=over&seed=1    # game over + final score
```

## Layout

- `main.ts` — entrypoint: copies `game/` + `screenshots/` to `/output` and
  writes `/output/dossier.json` with the vendored `vendor/makefun-game.ts`.
- `game/index.html` — the page (1280×480 canvas, no external references).
- `game/src/config.js` — tuning and layout constants.
- `game/src/random.js` — seeded RNG for the screenshot scenes.
- `game/src/input.js` — keyboard + mouse.
- `game/src/audio.js` — synthesized sound effects (WebAudio, no files).
- `game/src/world.js` — state, spawning, rounds, collisions, scoring.
- `game/src/render.js` — all canvas drawing: starfield, sprites, HUD, overlays.
- `game/src/shots.js` — the four deterministic screenshot scenes.
- `game/src/main.js` — bootstrap, game loop, state machine.
- `screenshots/` — four real renders of this game (first by name is the cover).
