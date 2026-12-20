# UPDRAFT LEDGER: dive to charge, climb to spend, land to bank - 24 courses, 312 rings, 96 medals, 18 landmarks, 12 liveries, 4 modes

[![make.fun · best-flight-game-20261220-1200](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/israeladewumi/flight-game-makefun/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/israeladewumi/flight-game-makefun/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)

Entered in the make.fun bounty "Make the best flight game" (best-flight-game-20261220-1200).

Dive to charge, climb to spend, land to bank.

A chase-view mail-plane game over a patchwork valley, turquoise coast,
red mesa canyons and a snowcrown ridge. Descending fills the charge
gauge; climbing and hard turns spend it; charge multiplies ring score
(4,000 x CHARGE x CHAIN x CENTRE, spelled out on the HUD). Thread all
13 rings of a course, then land at Home Strip to bank the unbanked pot.
Stall or crash and the pot halves. Thermals give free lift.
Home Strip is a full aerodrome: sequenced approach lights, PAPI lamps,
hangars, a parked mail plane and a windsock on the crosswind final.

24 courses (4 regions x 6), 312 rings, 96 medals (4 per course:
bronze, silver, gold, thermal ace), 18 named landmarks to log,
12 liveries, and 4 modes: campaign, time trial, landing challenge
and free flight. Every course has a named rival ace whose ghost pace
the HUD races you against, rings count only on a true hoop-plane
crossing (rimming the hoop warns instead of collecting), and a charge
trail draws the dive/climb bargain in the sky behind the aircraft.

## Play

Open `game/index.html` in a desktop browser. No build step, no network.

- Arrow keys / A, D bank; up/down pitch; W/S throttle; hold the mouse
  to steer, scroll for throttle.
- `Space` spends charge on a climb burst, `G` gear, `F` flaps.
- `1`-`4` pick a mode, `C` opens the pilot atlas, `L` swaps livery,
  `N` next course, `R` restart, `P` pause, `M` mute.

## Hand in

`MAKEFUN_OUTPUT_DIR=out node main.ts` copies `game/` and `screenshots/`
to the output directory and writes `dossier.json` with the vendored
make.fun library.

MIT licensed. An entry for the make.fun best-flight-game bounty:
https://make.fun/bounty/best-flight-game-20261220-1200

Repository: israeladewumi/flight-game-makefun, topic `makefun`,
homepage set to the bounty URL above.
