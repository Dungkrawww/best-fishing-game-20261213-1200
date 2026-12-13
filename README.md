[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/Dungkrawww/best-fishing-game-20261213-1200/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/Dungkrawww/best-fishing-game-20261213-1200/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

# Dawn Ledger — read the water, bank the day

**Reel only while the fish rests; every surge you fight snaps the day.**

A complete fishing game in static files: cast into four spots across four
lights, answer the bite, then read the fish — it surges and rests, and
reeling through a surge races the tension bar to the snap. Every catch is
counted in the day's ledger, orders pay on top, and the tackle shop turns
coins into a longer cast, a wider green and a stronger line.

## What is in the water

- **12 species**, each painted as itself: Ledger Minnow, Copper Perch,
  Falls Trout, Mud Catfish, Reed Pike, Ember Koi, Lantern Eel, Bell Bass,
  Old Sturgeon, Glass Marlin, Moon Moth Fish and the Dawn King.
- **4 spots** (Old Dock, Reed Maze, Falls Pool, The Deep Bell) and
  **4 hours** (dawn, noon, dusk, night) — who is awake changes with both.
- **3 lures** (worm, copper spoon, lantern fly) and **9 gear upgrades**
  (rod, line, reel) that change the cast and the fight.
- **3 orders**, a catch log with a species checklist, and a ledger panel
  that always shows what the day was worth.

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` statically).
No network, no build step.

- Hold **SPACE** or the mouse to charge a cast, release to throw.
- Tap on the **BITE!** bell before the window closes.
- Hold to reel while the fish **rests**; release through the **surge**.
  Keep the tension needle in the green — red means the line snaps.
- Keys **1–4** pick a spot, **Q/W/E** a lure, **B** the shop, **L** the log.
  Everything is clickable too. The light moves every few casts.

## Structure

- `game/src/species.js` — the twelve fish, spots, hours, lures
- `game/src/fish-art.js` — paints each species as itself
- `game/src/world.js` — the day: clock, gear, orders, ledger
- `game/src/fight.js` — surge/rest tension, the heart of the game
- `game/src/render.js` — sky, water, line, HUD, ledger panel
- `game/src/audio.js` — WebAudio plips, bells and the snap
- `game/src/main.js` — loop, input, screenshot staging
- `main.ts` — hand-in program; writes `dossier.json` via `vendor/`

MIT licensed. Original art, names and code.

Playtested headless end to end: charge a cast, answer the bite, reel the
rests and release the surges until the catch is banked in the ledger.
Screenshots are real renders of the game's own seeded states
(`?shot=cover|bite|shop|night`), never edited or composited.
