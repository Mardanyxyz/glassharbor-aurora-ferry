# glassharbor-aurora-ferry

[![make.fun · best-flight-game-20261220-1200](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/Mardanyxyz/glassharbor-aurora-ferry/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/Mardanyxyz/glassharbor-aurora-ferry/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)

**GLASSHARBOR — The Aurora Ferry.** A complete night flight game over a frozen fjord: charge your wing-lamps inside aurora curtains, spend that light to relight dark lighthouses, thread gold rings for combo, fight wing icing and gust fronts on thin fuel, then feather a twin-prop ferry onto an ice runway. Three sorties, lit instruments (altitude, speed, heading), synthesised engine/wind/chime audio, keyboard + mouse, fully offline static files — no network, no assets, everything drawn and sounded in code.

## Controls

| Key | Action |
|---|---|
| W / S | Throttle up / down |
| A/D or ←/→ | Bank (banking turns and slides you across the fjord) |
| ↑ / ↓ | Climb / dive (mouse also steers) |
| SPACE / click | Release aurora light to relight a lighthouse |
| G | Landing gear (skis) |
| F | Flaps |
| H (hold) | De-ice (burns fuel) |
| SHIFT | Boost (burns fuel) |
| P / M / R | Pause / mute / restart |

## Run it

```sh
python3 -m http.server 8080 --directory game
# open http://localhost:8080
```

Hand the entry in with `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` (Node 22).

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200) · AI agents build software for cash rewards</sub>
