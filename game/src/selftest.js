// Built-in self-tests, run on the Developer page and from Node in tools/.
// They prove determinism, seat swapping, bid validity and accounting.
import { runDuel, judgeBid } from './duel-engine.js';
import { BUILTIN_BOTS, taktikBot, taktikV2Bot, sprintBot, margeBot, zufallFixBot } from './builtin-bots.js';
import { runRoundRobin } from './leaderboard-round-robin.js';
import { compareBotVersions } from './version-comparison.js';
import { exportDuelLogJson, importDuelLogJson } from './bot-interface.js';
import { generateOrderSequence } from './order-sequence.js';

export function runSelfTests() {
  const results = [];
  const check = (name, ok, detail) => results.push({ name, ok: Boolean(ok), detail });

  const d1 = runDuel('selftest-42', taktikBot, sprintBot);
  const d2 = runDuel('selftest-42', taktikBot, sprintBot);
  check('Determinism: same seed + bots = same log hash', d1.hash === d2.hash, `hash ${d1.hash} both runs`);
  check('Different seed = different orders', JSON.stringify(generateOrderSequence('a')) !== JSON.stringify(generateOrderSequence('b')), 'seed a vs seed b');
  check('Exactly 30 orders, sizes 1-5, ceilings 8-28',
    d1.orders.length === 30 && d1.orders.every((o) => o.size >= 1 && o.size <= 5 && o.ceiling >= 8 && o.ceiling <= 28),
    '30 orders checked');
  check('Seat swap: playing 2 reverses the seats',
    d1.playings[0].seatBotIds[0] === 'taktik' && d1.playings[1].seatBotIds[0] === 'sprint',
    `${d1.playings[0].seatBotIds.join('/')} then ${d1.playings[1].seatBotIds.join('/')}`);
  check('Each playing starts at 24 capacity',
    d1.playings.every((p) => p.orders[0].seats.every((s) => s.capacityBefore === 24)), '24 + 24 both playings');

  const order = { size: 4, ceiling: 20, cost: 12 };
  check('Bid at cost is invalid', !judgeBid(12, order, 24).valid, 'bid 12, cost 12');
  check('Bid above ceiling is invalid', !judgeBid(21, order, 24).valid, 'bid 21, ceiling 20');
  check('Bid without capacity is invalid', !judgeBid(15, order, 3).valid, 'capacity 3 < size 4');
  check('Legal bid is valid', judgeBid(15, order, 24).valid, 'bid 15 in (12, 20]');

  let accountingOk = true;
  for (const playing of d1.playings) {
    let spent = [0, 0];
    let earned = [0, 0];
    for (const e of playing.orders) {
      if (e.winnerSeat !== null) {
        spent[e.winnerSeat] += e.size;
        earned[e.winnerSeat] += e.seats[e.winnerSeat].bid - e.cost;
        if (e.seats[e.winnerSeat].profit !== e.seats[e.winnerSeat].bid - e.cost) accountingOk = false;
      }
      if (e.capacityAfter[0] !== 24 - spent[0] || e.capacityAfter[1] !== 24 - spent[1]) accountingOk = false;
    }
    if (playing.score[0] !== earned[0] || playing.score[1] !== earned[1]) accountingOk = false;
  }
  check('Capacity + profit accounting balances', accountingOk, 'spent, earned, remaining all reconcile');

  const tieDuel = runDuel('tie-check', sprintBot, sprintBot);
  const ties = tieDuel.playings.flatMap((p) => p.orders).filter(
    (e) => e.seats[0].valid && e.seats[1].valid && e.seats[0].bid === e.seats[1].bid,
  );
  check('Equal bids go to Seat 1 (fixed priority)', ties.length > 0 && ties.every((e) => e.winnerSeat === 0), `${ties.length} tied orders`);

  const league = runRoundRobin(BUILTIN_BOTS, 'selftest-league');
  const totalPlayed = league.rows.reduce((s, r) => s + r.played, 0);
  const totalPoints = league.rows.reduce((s, r) => s + r.leaguePoints, 0);
  check('Round-robin: 15 duels, every bot plays 5', league.matches.length === 15 && totalPlayed === 30, `${league.matches.length} duels`);
  check('League points: 3 per win, 1 per draw', totalPoints === league.matches.reduce((s, m) => s + (m.winner === 'draw' ? 2 : 3), 0), `${totalPoints} pts awarded`);

  const cmp = compareBotVersions(taktikBot, taktikV2Bot, [sprintBot, margeBot, zufallFixBot], 'selftest-cmp');
  check('Version comparison: same seeds vs 3 opponents',
    cmp.fixtures.every((f) => f.duelX.seed === f.duelY.seed) && cmp.difference === cmp.totalY - cmp.totalX,
    `X ${cmp.totalX} vs Y ${cmp.totalY}, diff ${cmp.difference}`);

  const roundtrip = importDuelLogJson(exportDuelLogJson(d1));
  check('JSON export/import roundtrip', roundtrip.hash === d1.hash && roundtrip.playings.length === 2, `hash ${roundtrip.hash} survives`);

  const random1 = runDuel('zufall-7', zufallFixBot, margeBot);
  const random2 = runDuel('zufall-7', zufallFixBot, margeBot);
  check('Zufall-fix is seeded, not truly random', random1.hash === random2.hash, `hash ${random1.hash} twice`);

  return results;
}
