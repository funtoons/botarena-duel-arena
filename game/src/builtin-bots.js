// Six deterministic built-in bots. Every bid is a pure function of the
// visible state, so a duel replays identically from its seed forever.
import { defineBot } from './bot-interface.js';
import { seededInt } from './prng-seeded.js';

function clampBid(state, wanted) {
  if (state.capacityLeft < state.orderSize) return null;
  const bid = Math.round(wanted);
  if (bid <= state.cost || bid > state.priceCeiling) return null;
  return bid;
}

// Sprint: bids the lowest legal price to win volume, whatever the margin.
export const sprintBot = defineBot({
  id: 'sprint',
  name: 'Sprint',
  tagline: 'Lowest legal bid — wins volume, earns 1 pt a time',
  color: '#ffb020',
  bid: (s) => clampBid(s, s.cost + 1),
});

// Marge: holds out for margin, near the ceiling, and lets cheap orders go.
export const margeBot = defineBot({
  id: 'marge',
  name: 'Marge',
  tagline: 'Bids for margin — near the ceiling or not at all',
  color: '#ff5d8f',
  bid: (s) => {
    if (s.priceCeiling - s.cost < 3) return null;
    return clampBid(s, Math.min(s.priceCeiling, s.cost + 3 * s.orderSize + 2));
  },
});

// Taktik: adapts to remaining capacity versus orders left. Plenty of
// capacity means bid to win; scarce capacity is saved for rich orders,
// and leftover capacity is spent down as the sequence runs out.
export function makeTaktikBot(id, name, aggression) {
  return defineBot({
    id,
    name,
    tagline: 'Adapts to capacity left vs orders left',
    color: '#37d67a',
    bid: (s) => {
      if (s.capacityLeft < s.orderSize) return null;
      const headroom = s.priceCeiling - s.cost;
      if (headroom < 1) return null;
      const capacityPerOrder = s.capacityLeft / Math.max(1, s.ordersLeft);
      const endgame = s.ordersLeft <= 6;
      if (!endgame && capacityPerOrder < 0.9 && headroom < 6) return null; // save scarce capacity
      const share = endgame ? 0.15 : capacityPerOrder > 1.6 ? 0.25 : 0.55;
      return clampBid(s, s.cost + Math.max(1, Math.round(headroom * share * aggression)));
    },
  });
}
export const taktikBot = makeTaktikBot('taktik', 'Taktik', 1.0);
// Taktik v2 bids a larger share of the headroom: it concedes cheap early
// orders, then harvests rich ceilings once rivals are capacity-starved.
// The Version comparison screen measures exactly this change.
export const taktikV2Bot = makeTaktikBot('taktik-v2', 'Taktik v2', 1.45);

// Zufall-fix: seeded pseudo-random bids — wild, but perfectly replayable.
export const zufallFixBot = defineBot({
  id: 'zufall-fix',
  name: 'Zufall-fix',
  tagline: 'Seeded random bids — wild, yet replayable',
  color: '#9b7bff',
  bid: (s) => {
    if (s.capacityLeft < s.orderSize || s.priceCeiling <= s.cost) return null;
    const roll = seededInt(s.seed, `zufall|${s.playing}|${s.seat}|${s.orderIndex}`, 0, 99);
    if (roll < 12) return null; // sometimes sits an order out
    return clampBid(s, seededInt(s.seed, `zufall-bid|${s.playing}|${s.seat}|${s.orderIndex}`, s.cost + 1, s.priceCeiling));
  },
});

// Sparsam: a hoarder — only small orders or rich ceilings are worth capacity.
export const sparsamBot = defineBot({
  id: 'sparsam',
  name: 'Sparsam',
  tagline: 'Hoards capacity for small or rich orders',
  color: '#38bdf8',
  bid: (s) => {
    const rich = s.priceCeiling - s.cost >= 8;
    if (s.orderSize > 2 && !rich && s.ordersLeft > 8) return null;
    return clampBid(s, s.cost + 2);
  },
});

// Waage: always bids a fixed share of the ceiling, balanced and steady.
export const waageBot = defineBot({
  id: 'waage',
  name: 'Waage',
  tagline: 'Bids 62% of the ceiling, every time',
  color: '#f472b6',
  bid: (s) => clampBid(s, Math.max(s.cost + 1, Math.round(s.priceCeiling * 0.62))),
});

export const BUILTIN_BOTS = [sprintBot, margeBot, taktikBot, zufallFixBot, sparsamBot, waageBot];
export const VERSION_BOTS = [taktikBot, taktikV2Bot, sprintBot, margeBot, sparsamBot, waageBot];

export function botById(id) {
  return [...BUILTIN_BOTS, taktikV2Bot].find((b) => b.id === id) || sprintBot;
}
