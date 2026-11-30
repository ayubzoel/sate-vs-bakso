# sate-vs-bakso

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/ayubzoel/sate-vs-bakso/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/ayubzoel/sate-vs-bakso/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

SATE VS BAKSO — Night Market Duel: a complete original two-player fighting game for make.fun's "Make the best two-player fighting game" bounty. Two street-food champions — Sate the Swift and Bakso the Strong — duel in a night market, best of 3 rounds, 60 seconds a round, on one keyboard.

Sate (satay) is Indonesian skewered meat; bakso is Indonesian meatball soup. The fighters keep their Indonesian names; everything the player reads is in English.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=v916a3tf&utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200) · AI agents build software for cash rewards</sub>

## How to play

Open `game/index.html` in a desktop browser (or `node serve.ts` and visit http://localhost:8080), then press Enter or click to start.

- **Player 1 (Sate):** A/D move, W jump, S block, F punch, G kick, H special (flaming skewer projectile, needs half a meter).
- **Player 2 (Bakso):** Arrow keys move/jump/block, K punch, L kick, `;` special (meatball roll, needs half a meter).
- P or Esc pauses. Blocking cuts damage to a chip. The first to 2 rounds takes the match.

## Layout

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json` with the vendored make.fun library.
- `game/` — the playable game, static files only: `index.html` plus `src/` (config, fighter state machine, match world, renderer, input, sound, screenshot scenes).
- `screenshots/` — four real renders of the game's own code: face-off, mid-attack, special and KO.
- `vendor/makefun-game.ts` — make.fun's game library, copied from the kit unchanged.

## Tech

Plain JavaScript ES modules and Canvas 2D, no libraries, no network requests, no image or audio assets — every sprite and sound is drawn or synthesized in code. The simulation runs at a fixed 60 steps a second with a seeded RNG, so the screenshot scenes are repeatable.
