# BELLHOLLOW — the bell re-rings the maze

[![make.fun](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/cashbags/makefun-best-maze-game-20261212/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/cashbags/makefun-best-maze-game-20261212/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)

**12 labyrinths, 5 kinds of warden, 48 moon-relics, 1 brass key each — and every bell toll swings the bronze gates, so the maze you mapped is never quite the maze you return to.**

You are the bell-runner of Bellhollow, the hollow under the great bell tower. Each labyrinth hides a brass key far from both door and exit; the exit gate stays locked until you hold it. Gather moon-relics from the dead ends, dodge the wardens, and get out before the run's time runs dry — while the bell keeps re-ringing the corridors behind you.

## Play it

Open `game/index.html` in desktop Chrome — no build step, no network request, works offline.

- **Move:** WASD / Arrow keys
- **Mouse:** click any tile and the runner paths there (gold dotted route); click every button and level card
- **Pause:** P or Esc · **Restart:** R · **Mute:** M · **Enter:** confirm / next labyrinth

## What is in the game

- **The signature mechanic:** bronze swing-gates in two choirs (A/B). Every bell toll — counted down in the HUD, warned in red — shuts one choir and opens the other. A shut corridor is never a dead run: it opens on the next toll, and there is usually a loop around it.
- **12 named labyrinths** from The Narthex (15×11) to Bellhollow Heart (31×19), each carved deterministically from its own seed, braided with loops, rising gates (2→8) and wardens (1→5). Locked levels unlock as you clear; best times persist in `localStorage`.
- **5 warden kinds, each with its own rule:** the Sleeper wakes when you pass close, the Patroller walks a beat, the Hunter chases by scent (BFS), the Stalker only moves while unobserved — face it to freeze it — and the Bell-Keeper guards the key in the final labyrinth.
- **A complete timed + counted run:** live timer with time-left and par, step counter, score, hearts, relic count, key state, bell countdown — and a win screen breaking down relic, key, under-par, route and hearts-kept bonuses. Lose by hearts or by time, with a reason and a retry.
- **A map that fills as you go:** the minimap only draws corridors your feet have explored, with explored percentage, gates (green open / bronze shut), key and relics once seen, you in gold, and the EXIT always marked and pulsing.
- **3 difficulties** (Wanderer / Bell-Runner / Nightmare Toll) changing warden speed, bell interval, hearts and time allowance.
- **Synthesised sound:** WebAudio great-bell partials, stone footsteps, relic chimes, warden stings, win/lose phrases. No audio files.
- **Structure:** `config.js` names the world, `world.js` is the pure deterministic logic (carving, bell, wardens, scoring), `render.js` draws, `input.js` listens (keyboard + mouse), `audio.js` rings, `shots.js` poses the four `?shot=` screenshots from real walked states, `main.js` runs the screens.

## Entry

Built for the [make.fun best maze game competition](https://make.fun/bounty/best-maze-game-20261212-1200) — an original game with its own names, art and sounds, never a copy of a commercial game. MIT licensed (see `LICENSE`).

New to make.fun? Join with my referral: https://make.fun/r/qrg7fvky
