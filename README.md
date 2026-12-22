# BotArena — a replayable duel arena for autonomous bots

[![make.fun](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b.svg)](https://make.fun/c/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b)
[![rank](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/funtoons/botarena-duel-arena/rank.svg)](https://make.fun/c/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b)
[![reward](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/funtoons/botarena-duel-arena/reward.svg)](https://make.fun/c/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b)

Two bot strategies bid on delivery orders in sealed-bid duels. Watch a duel
live, replay a loss order by order from its seed, run a round-robin league,
and compare two versions of your bot on identical tasks. No network, no
build step, no dependencies.

## Open the app

Serve the `game/` folder with any static HTTP server and open it in desktop
Chrome (ES modules do not load from a double-clicked file):

```sh
python3 -m http.server 8080 --directory game
# then open http://localhost:8080
```

Screenshot deep-links: `?shot=arena&seed=arena-42&step=48`,
`?shot=replay&seed=arena-42&step=18`, `?shot=leaderboard`, `?shot=compare`.

## The duel rules (exactly as implemented)

- A duel has exactly **30 delivery orders**. Each needs **1–5 capacity
  units** and pays at most **8–28 points** (its price ceiling).
- Each bot starts each playing with **24 capacity units**.
- On every order both bots see the order size, the price ceiling and their
  own remaining capacity. Each submits one hidden integer bid, or passes.
- A bid is valid only if it is **above the bot's cost (3 points per capacity
  unit)**, **not above the ceiling**, and the bot has enough capacity left.
- The **lowest valid bid wins**; on equal bids **Seat 1 has fixed priority**
  (shown on every screen). An order with no valid bid goes to nobody.
- The winner spends the capacity and earns **bid − cost**.
- The sequence is played **twice with the seats swapped** (fresh 24 capacity
  each playing). The higher total wins; equal totals are a draw.

## Screens

1. **Arena / live duel** — choose bot A, bot B and a seed; play, pause, step
   forward/back through all 60 orders (30 × 2 playings) with both sealed
   bids, the winner, capacity left and running score visible.
2. **Replay** — open any finished duel from its seed and step through every
   order, with a plain-language explanation of why each order was won or
   lost, plus the seed and short duel-log hash in large type.
3. **Leaderboard** — round-robin of all six built-in bots (each pair, both
   seat orders): wins/draws/losses, league points (3 per win, 1 per draw),
   average score, total and orders won, with every match's log hash.
4. **Version comparison** — version X vs version Y (default Taktik vs
   Taktik v2) against the same three opponents on the same seeds: total
   difference, per-opponent scores, and the orders where the result changed.
5. **Developer page** — the bot interface, how to add a bot, JSON
   export/import of a full duel log with hash verification, and the
   engine's built-in self-tests.

Built-in bots (all deterministic): **Sprint** (lowest legal bid, volume),
**Marge** (bids for margin near the ceiling), **Taktik** (adapts to
remaining capacity vs orders left), **Zufall-fix** (seeded pseudo-random),
plus **Sparsam** (capacity hoarder) and **Waage** (fixed 62% of ceiling).

## Determinism

The same seed and the same two bots always produce exactly the same duel
log. The seed and a short hash of the log are shown in large type on the
Arena and Replay screens; re-importing an exported log re-runs the duel
from the seed and verifies the hash.

## Bot interface

A bot is a JavaScript function/module that receives the visible state and
returns an integer bid, or `null` to pass. It never sees the opponent's bid
or remaining capacity.

```js
import { defineBot } from './src/bot-interface.js';

export const myBot = defineBot({
  id: 'my-bot',
  name: 'MyBot',
  tagline: 'What my strategy does',
  color: '#ffb020',
  bid(state) {
    // state: { seed, playing, seat, orderIndex, ordersLeft,
    //          orderSize, priceCeiling, cost, capacityLeft,
    //          scoreSoFar, ordersWon }
    if (state.capacityLeft < state.orderSize) return null; // pass
    return state.cost + 2; // valid only if cost < bid <= priceCeiling
  },
});
```

Seed any pseudo-randomness from `state.seed` (as Zufall-fix does) so duels
stay replayable.

## Add a bot

1. Save your module as `game/src/my-bot.js` using the interface above.
2. Import it in `game/src/builtin-bots.js` and add it to `BUILTIN_BOTS`.
3. Reload — it appears in Arena, Replay, Leaderboard and Version
   comparison. Compare it against its previous version on identical seeds
   before shipping.

## Layout

- `game/` — the static app (`index.html` at its root, ES modules in
  `game/src/`: duel engine, order sequence, seeded PRNG, log hash, bots,
  round-robin, version comparison, the five screens, self-tests).
- `main.ts` — Node 22 entry program: writes `game/`, `screenshots/` and
  `dossier.json` to `/output` (locally: `MAKEFUN_OUTPUT_DIR=out node main.ts`).
- `tools/run-selftests.mjs` — `node tools/run-selftests.mjs` (16 checks:
  determinism, seat swap, bid validity, accounting, league points,
  version comparison, JSON roundtrip).
- `tools/take-screenshots.sh` — retakes the four screenshots from the
  running app in headless Chrome at 1280×800.
- `vendor/makefun-game.ts` — make.fun's dossier library, unchanged.

MIT licensed — see `LICENSE`. No real money, tokens, wallets, payments,
sign-in, tracking, external fonts or network requests anywhere in the app.
