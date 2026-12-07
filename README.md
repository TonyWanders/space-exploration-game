# The Cartographer's Drift

[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/TonyWanders/space-exploration-game/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/TonyWanders/space-exploration-game/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

An original space exploration game for the make.fun bounty
[Make the best space exploration game](https://make.fun/bounty/best-space-exploration-game-20261204-1200).

Seven uncharted worlds wait in the Veyra Reach: volcanic Emberfall, ocean
Sereine, ringed Vesperine, garden Thistledown, desert Kargath Minor, ice
world The Widow and storm world Aurora Prime. Fly the survey ship Meridian
Lark across the star map, scan and land on each world, read what you found
in the discovery log, scoop fuel from a comet, a derelict station and a
gas nebula, dodge the asteroid belt, and bring the finished chart home to
the beacon. Fuel, hull, science and worlds charted are always on screen.

## How to play

- **W A S D / arrow keys** thrust, **Shift** boosts (burns fuel), **Space** brakes.
- **Click the map** to set a course; the ship flies there on its own.
- **E** (or the SCAN / LAND button) scans a world or site in range and
  writes the discovery into the log.
- **SCOOP FUEL** gathers trace gas anywhere, and far more at sites.
- **M** mutes the synthesized sound, **R** restarts the survey.
- Chart all 7 worlds, then return to the Home Beacon to finish.

## Layout

- `game/index.html` — page, HUD resource cards, discovery log (static, offline)
- `game/src/main.js` — the whole game: star map, ship, worlds, painting, sound
- `main.ts` — hands `game/` and `screenshots/` in with a dossier
- `vendor/makefun-game.ts` — the kit library, copied unchanged
- `screenshots/` — four real renders of the game (`?shot=1` to `?shot=4`)

Serve it with `node serve.ts`, then open the local address it prints.
