// Developer interface: a bot is a JavaScript function that receives the
// visible state of one order and returns an integer bid, or null to pass.
// It never sees the opponent's bid or the opponent's remaining capacity.
export function defineBot({ id, name, tagline, color, bid }) {
  if (typeof bid !== 'function') throw new Error(`bot ${id}: bid must be a function`);
  return Object.freeze({ id, name, tagline, color, bid });
}

export function visibleStateFor({ seed, playing, seat, order, ordersLeft, capacityLeft, scoreSoFar, ordersWon }) {
  return Object.freeze({
    seed,
    playing, // 1 or 2 (the sequence is played twice, seats swapped)
    seat, // 0 = Seat 1 (wins ties), 1 = Seat 2
    orderIndex: order.index,
    ordersLeft, // including this order
    orderSize: order.size,
    priceCeiling: order.ceiling,
    cost: order.cost, // 3 points per capacity unit
    capacityLeft, // own remaining capacity only
    scoreSoFar,
    ordersWon,
  });
}

export function exportDuelLogJson(duel) {
  return JSON.stringify(
    {
      format: 'botarena-duel-log/v1',
      seed: duel.seed,
      botA: duel.botA.id,
      botB: duel.botB.id,
      hash: duel.hash,
      totals: duel.totals,
      winner: duel.winner,
      playings: duel.playings,
    },
    null,
    2,
  );
}

export function importDuelLogJson(text) {
  const data = JSON.parse(text);
  if (data.format !== 'botarena-duel-log/v1') throw new Error('not a botarena-duel-log/v1 file');
  if (!Array.isArray(data.playings) || data.playings.length !== 2) throw new Error('log must hold exactly 2 playings');
  for (const playing of data.playings) {
    if (!Array.isArray(playing.orders) || playing.orders.length !== 30) {
      throw new Error('each playing must hold exactly 30 orders');
    }
  }
  return data;
}
