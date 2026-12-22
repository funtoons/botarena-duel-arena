// Version comparison: bot X and bot Y face the same three opponents on the
// same seeds, so every difference is the version change, never the draw.
import { runDuel } from './duel-engine.js';

export function compareBotVersions(botX, botY, opponents, seedBase) {
  const fixtures = opponents.map((opponent) => {
    const seed = `${seedBase}-vs-${opponent.id}`;
    const duelX = runDuel(seed, botX, opponent);
    const duelY = runDuel(seed, botY, opponent);
    const changedOrders = [];
    for (let p = 0; p < 2; p++) {
      for (let o = 0; o < 30; o++) {
        const ex = duelX.playings[p].orders[o];
        const ey = duelY.playings[p].orders[o];
        const winnerX = ex.winnerSeat === null ? 'nobody' : duelX.playings[p].seatBotIds[ex.winnerSeat];
        const winnerY = ey.winnerSeat === null ? 'nobody' : duelY.playings[p].seatBotIds[ey.winnerSeat];
        const normX = winnerX === botX.id ? 'version' : winnerX;
        const normY = winnerY === botY.id ? 'version' : winnerY;
        const bidX = ex.seats[duelX.playings[p].seatBotIds.indexOf(botX.id)].bid;
        const bidY = ey.seats[duelY.playings[p].seatBotIds.indexOf(botY.id)].bid;
        if (normX !== normY || bidX !== bidY) {
          changedOrders.push({
            playing: p + 1,
            order: o + 1,
            size: ex.size,
            ceiling: ex.ceiling,
            bidX,
            bidY,
            winnerX: normX === 'version' ? botX.name : normX === 'nobody' ? 'nobody' : opponent.name,
            winnerY: normY === 'version' ? botY.name : normY === 'nobody' ? 'nobody' : opponent.name,
          });
        }
      }
    }
    return {
      opponent,
      seed,
      duelX,
      duelY,
      scoreX: duelX.totals[botX.id],
      scoreY: duelY.totals[botY.id],
      oppScoreX: duelX.totals[opponent.id],
      oppScoreY: duelY.totals[opponent.id],
      changedOrders,
    };
  });
  const totalX = fixtures.reduce((s, f) => s + f.scoreX, 0);
  const totalY = fixtures.reduce((s, f) => s + f.scoreY, 0);
  return { botX, botY, fixtures, totalX, totalY, difference: totalY - totalX };
}
