// The sealed-bid duel engine. One order sequence, played twice with the
// seats swapped. Lowest valid bid wins; Seat 1 wins equal bids; a bid is
// valid only above cost, at or below the ceiling, with capacity to spare.
import { generateOrderSequence, START_CAPACITY } from './order-sequence.js';
import { visibleStateFor } from './bot-interface.js';
import { hashDuelLog, shortHashOfDuelLog } from './duel-log-hash.js';

export function judgeBid(bid, order, capacityLeft) {
  if (bid === null || bid === undefined) return { valid: false, reason: 'passed' };
  if (!Number.isInteger(bid)) return { valid: false, reason: 'bid is not an integer' };
  if (capacityLeft < order.size) return { valid: false, reason: `only ${capacityLeft} capacity left, order needs ${order.size}` };
  if (bid <= order.cost) return { valid: false, reason: `bid ${bid} is not above cost ${order.cost}` };
  if (bid > order.ceiling) return { valid: false, reason: `bid ${bid} is above ceiling ${order.ceiling}` };
  return { valid: true, reason: 'valid bid' };
}

export function explainOrder(entry, seatNames) {
  const [a, b] = entry.seats;
  if (entry.winnerSeat === null) {
    const impossible = entry.ceiling <= entry.cost;
    return `Nobody takes order ${entry.index + 1}: ${seatNames[0]} ${a.reason}, ${seatNames[1]} ${b.reason}. ` +
      (impossible
        ? `Ceiling ${entry.ceiling} is not above cost ${entry.cost}, so no legal bid exists on this ${entry.size}-unit order.`
        : `A legal bid (${entry.cost + 1}–${entry.ceiling}) existed, but neither bot made one — capacity and strategy both say pass.`);
  }
  const winner = entry.seats[entry.winnerSeat];
  const loser = entry.seats[1 - entry.winnerSeat];
  const winnerName = seatNames[entry.winnerSeat];
  const loserName = seatNames[1 - entry.winnerSeat];
  let why;
  if (!loser.valid) why = `${loserName} ${loser.reason}, so ${winnerName}'s valid bid of ${winner.bid} stands alone`;
  else if (winner.bid === loser.bid) why = `both bid ${winner.bid}, and fixed seat priority gives the tie to Seat 1 (${winnerName})`;
  else why = `${winnerName} bid ${winner.bid} against ${loser.bid} — the lowest valid bid wins`;
  return `${winnerName} wins order ${entry.index + 1}: ${why}. ` +
    `Profit ${winner.bid} − cost ${entry.cost} = ${winner.profit} pts, capacity spent ${entry.size}.`;
}

function runPlaying(seed, orders, seatBots, playingNumber) {
  const capacity = [START_CAPACITY, START_CAPACITY];
  const score = [0, 0];
  const won = [0, 0];
  const entries = [];
  for (const order of orders) {
    const seats = seatBots.map((bot, seat) => {
      const state = visibleStateFor({
        seed,
        playing: playingNumber,
        seat,
        order,
        ordersLeft: orders.length - order.index,
        capacityLeft: capacity[seat],
        scoreSoFar: score[seat],
        ordersWon: won[seat],
      });
      let bid = null;
      try {
        bid = bot.bid(state);
      } catch {
        bid = null;
      }
      const verdict = judgeBid(bid, order, capacity[seat]);
      return {
        botId: bot.id,
        bid: bid ?? null,
        valid: verdict.valid,
        reason: verdict.reason,
        capacityBefore: capacity[seat],
        profit: 0,
      };
    });
    let winnerSeat = null;
    if (seats[0].valid && seats[1].valid) winnerSeat = seats[0].bid <= seats[1].bid ? 0 : 1; // Seat 1 wins ties
    else if (seats[0].valid) winnerSeat = 0;
    else if (seats[1].valid) winnerSeat = 1;
    if (winnerSeat !== null) {
      seats[winnerSeat].profit = seats[winnerSeat].bid - order.cost;
      capacity[winnerSeat] -= order.size;
      score[winnerSeat] += seats[winnerSeat].profit;
      won[winnerSeat] += 1;
    }
    entries.push({
      index: order.index,
      size: order.size,
      ceiling: order.ceiling,
      cost: order.cost,
      seats,
      winnerSeat,
      capacityAfter: [...capacity],
      scoreAfter: [...score],
    });
  }
  return {
    playing: playingNumber,
    seatBotIds: seatBots.map((b) => b.id),
    orders: entries,
    score: [...score],
    capacityLeft: [...capacity],
    ordersWon: [...won],
  };
}

export function runDuel(seed, botA, botB) {
  const orders = generateOrderSequence(seed);
  // Playing 1: A in Seat 1, B in Seat 2. Playing 2: seats swapped, fresh 24 each.
  const playings = [
    runPlaying(seed, orders, [botA, botB], 1),
    runPlaying(seed, orders, [botB, botA], 2),
  ];
  const totals = {
    [botA.id]: playings[0].score[0] + playings[1].score[1],
    [botB.id]: playings[0].score[1] + playings[1].score[0],
  };
  const winner = totals[botA.id] === totals[botB.id] ? 'draw' : totals[botA.id] > totals[botB.id] ? botA.id : botB.id;
  const duel = { seed: String(seed), botA, botB, orders, playings, totals, winner };
  duel.hash = shortHashOfDuelLog({
    seed: duel.seed,
    botA: botA.id,
    botB: botB.id,
    playings,
    totals,
    winner,
  });
  duel.fullHash = hashDuelLog({ seed: duel.seed, botA: botA.id, botB: botB.id, playings, totals, winner });
  return duel;
}

// Flatten both playings into one 60-step timeline for Arena and Replay.
export function duelTimeline(duel) {
  const steps = [];
  for (const playing of duel.playings) {
    for (const entry of playing.orders) steps.push({ playing: playing.playing, entry, seatBotIds: playing.seatBotIds });
  }
  return steps;
}

export function runningTotalsAt(duel, stepCount) {
  const totals = { [duel.botA.id]: 0, [duel.botB.id]: 0 };
  const capacity = { [duel.botA.id]: START_CAPACITY, [duel.botB.id]: START_CAPACITY };
  const steps = duelTimeline(duel);
  for (let i = 0; i < Math.min(stepCount, steps.length); i++) {
    const { entry, seatBotIds } = steps[i];
    entry.seats.forEach((seat, s) => {
      totals[seatBotIds[s]] += seat.profit;
    });
    if (i === 29 || i === stepCount - 1) {
      // capacity shown is the current playing's remaining capacity
      capacity[seatBotIds[0]] = entry.capacityAfter[0];
      capacity[seatBotIds[1]] = entry.capacityAfter[1];
    }
  }
  if (stepCount === 30) {
    capacity[duel.botA.id] = START_CAPACITY;
    capacity[duel.botB.id] = START_CAPACITY;
  }
  return { totals, capacity };
}
