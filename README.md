# EMBERGARDEN — A Year in Twelve Beds

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/seriwinda24-del/best-gardening-game-20261201-2200/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/seriwinda24-del/best-gardening-game-20261201-2200/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

An entry for [make.fun's **Make the best gardening game**](https://make.fun/bounty/best-gardening-game-20261201-2200) bounty ($100, 50 paid places).

## The game

A complete gardening game in 28 days and four seasons. You own twelve beds
and one watering can.

- **Plant** — pick a seed (keys 1–4 or click a seed card) and click an empty
  bed. Four crops on different schedules: Sunberry (2 days, safe),
  Frostpea (3 days, loves Winter, rots in Summer), Moonmelon (4 days, loves
  Summer, wilts in Winter), Goldpumpkin (5 days, thirsty — needs 2 pours a
  day, pays double in Autumn).
- **Water** — 6 pours a day, and soil moisture carries overnight. Rain waters
  free; drought dries the soil twice as fast. A crop only grows on a day its
  soil held enough water.
- **Harvest** — ripe crops glow. Click them to sell: a season bonus pays +50%
  for the crop the season favours.
- **Pests** — aphids land on a bed some mornings. Click them away before dusk
  or they eat a growth stage.
- **Win** — reach **300 coins by the end of Day 28**. The season calendar
  across the top shows all 28 days, the current season, and a 3-day weather
  forecast so you can plant ahead of the season instead of reacting to it.

Controls: mouse to plant / water / harvest / buy seeds, **Space** ends the
day (with a summary of what grew, wilted, or got eaten), **R** restarts
instantly. Sounds are tiny WebAudio bleeps — no audio files, no network.

## Play it

```sh
node serve.ts        # then open http://localhost:8080
```

Screenshot presets (the game renders them with its own code):
`?shot=start`, `?shot=play`, `?shot=harvest`, `?shot=end`.

## Layout

- `game/index.html` — the page (canvas + module script, nothing else)
- `game/src/config.js` — crops, seasons, weather, economy tuning
- `game/src/rng.js` — seeded weather + aphid rolls
- `game/src/state.js` — the game state shape + next-action priority
- `game/src/logic.js` — plant / water / harvest / buy / day cycle rules
- `game/src/render.js` — all canvas drawing (beds, plants, can, HUD, screens)
- `game/src/input.js` — mouse + keyboard
- `game/src/audio.js` — WebAudio bleeps
- `game/src/shots.js` — deterministic screenshot presets
- `game/src/main.js` — boot + game loop
- `main.ts` — the make.fun program: copies `game/` + `screenshots/` to
  `/output` and writes `dossier.json` via `vendor/makefun-game.ts`
- `screenshots/` — 4 real renders of the game's own code

Original art, names, and code — no commercial game was copied.
