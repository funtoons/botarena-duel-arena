// The 30 delivery orders of a duel, generated only from the seed.
import { createSeededPrng } from './prng-seeded.js';

export const ORDERS_PER_DUEL = 30;
export const START_CAPACITY = 24;
export const COST_PER_UNIT = 3;
export const SEAT_PRIORITY = 'Seat 1 (left) wins equal bids';

export function orderCost(order) {
  return order.size * COST_PER_UNIT;
}

export function generateOrderSequence(seed) {
  const rand = createSeededPrng(`orders|${seed}`);
  const orders = [];
  for (let i = 0; i < ORDERS_PER_DUEL; i++) {
    const size = 1 + Math.floor(rand() * 5); // 1..5 capacity units
    const cost = size * COST_PER_UNIT;
    // Ceiling pays at most 8..28 points. It is centred a little above cost,
    // so some large orders have a ceiling at or below cost and nobody can
    // legally bid on them at all.
    const spread = Math.floor(rand() * 18) - 4; // -4..13 above cost
    const ceiling = Math.min(28, Math.max(8, cost + spread));
    orders.push({ index: i, size, ceiling, cost });
  }
  return orders;
}
