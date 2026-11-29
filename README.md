# TUMBLEWORKS — a physics sandbox game

[![make.fun · best-physics-sandbox-game-20261129-0300](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/zavonlame/best-physics-sandbox-game-20261129-0300/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/zavonlame/best-physics-sandbox-game-20261129-0300/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)

A 2D physics sandbox game built for make.fun's "Make the best physics sandbox game" bounty. Build bridges, towers and vehicles from wood beams, steel beams, ropes, wheels, motor wheels, balloons and wrecking balls — then test them: a cart drives across your bridge, a tower must stand, and anything can snap.

## How it plays

- **Build** — pick a part from the toolbar and drag to place it. Beams snap to joints and cliff anchors. Every part costs from your level budget.
- **Test** — press TEST (or Space). The cart drives off, the tower stands or falls, and beams glow red as they strain before they snap.
- **Challenges** — First Span, Heavy Haul, High Tower and Free Play. Finish under par with no breaks for 3 stars.

## The physics

A custom verlet engine written for this game: particles joined by beams and ropes, rolling wheels, motor drive, balloons, ground collision and breakable joints. No library, no network — the whole game is static files under `game/` and runs offline in a desktop browser.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```
