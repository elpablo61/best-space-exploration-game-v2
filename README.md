# ASTRA SALVAGE

[![best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/elpablo61/best-space-exploration-game-v2/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/elpablo61/best-space-exploration-game-v2/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

An original 2D space exploration game for the [make.fun](https://make.fun/bounty/best-space-exploration-game-20261204-1200) best-space-exploration-game bounty. No libraries, no network, no build step — plain static files that open in a desktop browser and play offline.

## The game

You pilot the salvage ship **Kestrel** across the **Veyra system**: one burning star, six bodies worth reaching, and a dozen sites hiding in the dark. Fuel burns on every thrust, so every route is a decision.

- **Explore** — fly to Ember (molten world), Glace (ice moon), the derelict station Hollow Lantern, the Tumble Belt asteroid field, and the ringed gas giant Jovian-9 with its moons.
- **Scan** — press `SPACE` or click to send out a ping. Unscanned sites show as pulsing `?` signals; a ping reveals what they are and what they are worth.
- **Mine** — hold `E` near a scanned ore vein to pull ore out of it until it runs dry.
- **Trade** — dock at Harborlight station (slow down close to it) to sell ore for credits, buy fuel, and buy upgrades: an extended fuel tank and a long-range scanner.
- **Win** — bank **500 credits** to complete the contract. **Lose** — hull at zero, or out of fuel and adrift for 15 seconds.

Discoveries change the next move: a cryo vault pays credits at once, a fuel cache tops the tank up, the outer bodies are richer than the inner ones — the map rewards going further.

## Controls

| Key | Action |
| --- | --- |
| `WASD` / arrows | Thrust (fuel burns while thrusting) |
| `SPACE` or mouse click | Scan ping — reveals nearby sites |
| `E` (hold) | Mine a scanned site in range |
| `R` (docked) | Sell ore + refuel at Harborlight |
| `S` (docked) | Sell ore |
| `1` / `2` (docked) | Buy tank / scanner upgrade |
| `Enter` | Launch / play again |

The HUD always shows **FUEL / ORE / CREDITS / HULL** and how many sites you have charted; the right-hand panel is a timestamped **discovery log** of everything found, and the minimap shows the whole system with `?` markers on uncharted bodies.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

Deterministic screenshot states: `?shot=start|play|scan|end&seed=7`.

## Structure

Each source file has one clear job, named for what it does:

- `game/index.html` — the page, canvas, module entry
- `game/src/config.js` — every tuning number
- `game/src/world.js` — seeded star-system generation (bodies, sites, starfield)
- `game/src/physics.js` — thrust, drift, gravity, collisions, hull damage
- `game/src/input.js` — keyboard + mouse
- `game/src/scan.js` — scan pings, mining, fuel caches, find payouts
- `game/src/log.js` — discovery log + banner
- `game/src/render.js` — all canvas drawing: system, ship, HUD, log, minimap
- `game/src/shots.js` — deterministic `?shot=` states for screenshots
- `game/src/main.js` — game loop, phases, docking, trading, win/lose
- `main.ts` — hands the game in (copies `game/` + `screenshots/`, writes `dossier.json`)
- `vendor/makefun-game.ts` — the kit's dossier library, copied unchanged

## License

MIT — see [LICENSE](LICENSE).
