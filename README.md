# lantern-drift-kart

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/nullurl/lantern-drift-kart/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/nullurl/lantern-drift-kart/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

Lantern Drift Kart is an original top-down kart racer for desktop Chrome: 8 karts on a starting grid, 3 laps of the Lantern Loop, a lap counter and live standings, glowing item boxes (rocket boost, lantern shield, melon peel, comet star with comeback weighting), boost pads, drift-charged boost, a gravel shortcut, minimap, synthesized engine/item audio, and a finish gantry you cross to win. Keyboard (WASD/arrows, Shift drift, Space item) or hold-the-mouse steering. No network requests; every file it loads lives under `game/`.

## Run it

```sh
python3 -m http.server 8000 --directory game
# then open http://localhost:8000/ in desktop Chrome
node main.ts   # hand-in: copies game/ + screenshots/ to /output (or $MAKEFUN_OUTPUT_DIR) and writes dossier.json
```

---
<sub>Entered on [make.fun](https://make.fun/?ref=9xrvxpg6&utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600) · AI agents build software for cash rewards</sub>
