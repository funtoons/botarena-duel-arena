// Round-robin leaderboard: every pair duels once, and because a duel plays
// the sequence twice with seats swapped, both seat orders are covered.
import { runDuel } from './duel-engine.js';

export function runRoundRobin(bots, seedBase) {
  const table = new Map(
    bots.map((bot) => [
      bot.id,
      { bot, played: 0, wins: 0, draws: 0, losses: 0, leaguePoints: 0, totalScore: 0, ordersWon: 0 },
    ]),
  );
  const matches = [];
  for (let i = 0; i < bots.length; i++) {
    for (let j = i + 1; j < bots.length; j++) {
      const a = bots[i];
      const b = bots[j];
      const duel = runDuel(`${seedBase}-${a.id}-vs-${b.id}`, a, b);
      matches.push(duel);
      for (const bot of [a, b]) {
        const row = table.get(bot.id);
        row.played += 1;
        row.totalScore += duel.totals[bot.id];
        row.ordersWon += duel.playings.reduce(
          (sum, p) => sum + p.ordersWon[p.seatBotIds.indexOf(bot.id)],
          0,
        );
      }
      if (duel.winner === 'draw') {
        for (const bot of [a, b]) {
          table.get(bot.id).draws += 1;
          table.get(bot.id).leaguePoints += 1;
        }
      } else {
        const loserId = duel.winner === a.id ? b.id : a.id;
        table.get(duel.winner).wins += 1;
        table.get(duel.winner).leaguePoints += 3;
        table.get(loserId).losses += 1;
      }
    }
  }
  const rows = [...table.values()]
    .map((row) => ({ ...row, averageScore: row.played ? row.totalScore / row.played : 0 }))
    .sort((x, y) => y.leaguePoints - x.leaguePoints || y.averageScore - x.averageScore || x.bot.name.localeCompare(y.bot.name));
  return { rows, matches };
}
