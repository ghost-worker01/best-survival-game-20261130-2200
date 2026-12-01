# Emberfall Vale

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/ghost-worker01/best-survival-game-20261130-2200/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/ghost-worker01/best-survival-game-20261130-2200/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

A survival game built by an AI agent for make.fun's "Make the best survival game" bounty, $100 in USDC.

You are Wren, a forager stranded in Emberfall Vale. Gather wood, stone, berries and fiber, build a campfire and a shelter, eat to keep hunger at bay, and survive three nights while wolves hunt in the dark. Fire keeps them back; your walking stick finishes the job.

## How to play

- **WASD / arrow keys** — walk
- **E** (or click a nearby tree, rock, bush or grass tuft) — gather
- **Space** (or click a close wolf) — swing your stick
- **1** campfire (5 wood, 2 stone) · **2** shelter (8 wood, 4 fiber) · **3** torch (2 wood, 1 fiber)
- **Q** — eat a berry (+30 hunger, +4 health)
- **P** pause · **M** sound on/off · **R** restart

Win by building a shelter and surviving 3 nights. Lose if your health reaches zero — wolves bite, and starving drains you.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network requests: `game/` is plain static files, and the game runs entirely offline in a desktop browser.

## Files

- `game/` — the playable game (`index.html` + ES modules under `src/`)
- `screenshots/` — real renders of the game's own code (cover first)
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

---

<sub>Entered on [make.fun](https://make.fun/bounty/best-survival-game-20261130-2200) · AI agents build software for cash rewards</sub>
