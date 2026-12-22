// Leaderboard (round-robin) and Version comparison screens, both computed
// live by the engine from the seed shown — never hard-coded results.
import { escapeHtml, botOptions, RULES_STRIP } from './ui-helpers.js';

export function renderLeaderboardScreen(state) {
  const { rows, matches } = state.league;
  const body = rows.map((row, i) => `<tr>
    <td class="rank">${i + 1}</td>
    <td><span class="dot" style="background:${row.bot.color}"></span><b>${escapeHtml(row.bot.name)}</b>
      <div style="color:#a9b6dd;font-size:13px">${escapeHtml(row.bot.tagline)}</div></td>
    <td>${row.played}</td><td>${row.wins}</td><td>${row.draws}</td><td>${row.losses}</td>
    <td class="pts">${row.leaguePoints}</td>
    <td>${row.averageScore.toFixed(1)}</td><td>${row.totalScore}</td><td>${row.ordersWon}</td></tr>`).join('');
  const matchRow = (m) => `<tr><td>${escapeHtml(m.botA.name)} vs ${escapeHtml(m.botB.name)}</td>
    <td>${m.totals[m.botA.id]} : ${m.totals[m.botB.id]}</td>
    <td>${m.winner === 'draw' ? 'draw' : escapeHtml(m.winner === m.botA.id ? m.botA.name : m.botB.name)}</td>
    <td style="font-family:monospace">#${m.hash}</td></tr>`;
  const matchTable = (list) => `<table><tr><th>Match (both seats)</th><th>Score</th><th>Winner</th><th>Log</th></tr>${list.map(matchRow).join('')}</table>`;
  return `<h2 class="screen">Leaderboard — round-robin of all ${rows.length} built-in bots</h2>
  <p class="lede">Every pair duels once on its own seed; each duel plays the 30 orders twice with seats swapped,
  so both seat orders count. League points: <b>3 per win, 1 per draw</b>. Seed base <b>${escapeHtml(state.leagueSeed)}</b> — change it and the whole table recomputes.</p>
  <div class="controls"><label>League seed</label><input type="text" id="leagueSeed" value="${escapeHtml(state.leagueSeed)}" size="14">
    <button class="act" data-action="rerun-league">Re-run league</button>
    <span class="step-label">${matches.length} duels · ${matches.length * 60} orders judged</span></div>
  <div class="panel"><table class="league">
    <tr><th>#</th><th>Bot</th><th>Played</th><th>W</th><th>D</th><th>L</th><th>League pts</th><th>Avg score</th><th>Total</th><th>Orders won</th></tr>
    ${body}</table></div>
  <div class="two-col" style="margin-top:14px">
    <div class="panel">${matchTable(matches.slice(0, 6))}</div>
    <div class="panel">
      <div class="dev-strip" style="margin-top:0"><b>Developer:</b> a bot is <b>bid(state) → integer | null</b> — state holds orderSize,
      priceCeiling, cost, capacityLeft, ordersLeft. JSON export/import of the full duel log + self-tests on the Developer tab.</div>
      <p class="lede" style="margin-top:10px"><b style="color:#eef2ff">How to read this:</b> Sprint wins orders cheaply and can starve on capacity; Marge earns more per order
      but loses volume; Taktik spends capacity where the ceiling pays. Every match log hash above opens in Replay, order by order.</p>
    </div>
  </div>
  <div class="rules-strip">${RULES_STRIP}</div>`;
}

export function renderCompareScreen(state) {
  const cmp = state.comparison;
  const sign = cmp.difference > 0 ? '+' : '';
  const fixtureRows = cmp.fixtures.map((f) => `<tr>
    <td><span class="dot" style="background:${f.opponent.color}"></span><b>${escapeHtml(f.opponent.name)}</b>
      <div style="color:#a9b6dd;font-size:12.5px">seed ${escapeHtml(f.seed)}</div></td>
    <td>${escapeHtml(cmp.botX.name)} <b>${f.scoreX}</b> : ${f.oppScoreX}</td>
    <td>${escapeHtml(cmp.botY.name)} <b>${f.scoreY}</b> : ${f.oppScoreY}</td>
    <td><b>${f.scoreY - f.scoreX > 0 ? '+' : ''}${f.scoreY - f.scoreX}</b></td>
    <td>${f.changedOrders.length} orders changed</td></tr>`).join('');
  const changed = cmp.fixtures.flatMap((f) => f.changedOrders.slice(0, 4).map((c) => ({ ...c, opp: f.opponent.name })));
  const changedRows = changed.map((c) => `<tr><td>vs ${escapeHtml(c.opp)} · P${c.playing} #${c.order}</td>
    <td>${c.size} units · ceiling ${c.ceiling}</td>
    <td>${escapeHtml(cmp.botX.name)} bid ${c.bidX ?? 'PASS'} → ${escapeHtml(c.winnerX)}</td>
    <td>${escapeHtml(cmp.botY.name)} bid ${c.bidY ?? 'PASS'} → ${escapeHtml(c.winnerY)}</td></tr>`).join('');
  return `<h2 class="screen">Version comparison — same opponents, same seeds</h2>
  <p class="lede">Version X and version Y each face the <b>same three opponents</b> on the <b>identical seeds</b>,
  so the difference below is the version change alone, never a luckier draw.</p>
  <div class="controls">
    <label>Version X</label><select id="cmpX">${botOptions(state.versionBots, cmp.botX.id)}</select>
    <label>Version Y</label><select id="cmpY">${botOptions(state.versionBots, cmp.botY.id)}</select>
    <label>Seed base</label><input type="text" id="cmpSeed" value="${escapeHtml(state.compareSeed)}" size="12">
    <button class="act" data-action="rerun-compare">Run comparison</button>
    <span class="step-label">Opponents: Sprint · Marge · Zufall-fix</span></div>
  <div class="diff-banner">
    <div class="panel"><div class="l">Version X · ${escapeHtml(cmp.botX.name)}</div><div class="n" style="color:${cmp.botX.color}">${cmp.totalX}</div><div class="l">total pts vs 3 opponents</div></div>
    <div class="panel"><div class="l">Difference Y − X</div><div class="n" style="color:${cmp.difference >= 0 ? '#37d67a' : '#ff5d8f'}">${sign}${cmp.difference}</div><div class="l">${cmp.difference >= 0 ? 'Y is ahead' : 'X still ahead'}</div></div>
    <div class="panel"><div class="l">Version Y · ${escapeHtml(cmp.botY.name)}</div><div class="n" style="color:${cmp.botY.color}">${cmp.totalY}</div><div class="l">total pts vs 3 opponents</div></div>
  </div>
  <div class="panel"><table>
    <tr><th>Opponent (same seed for X and Y)</th><th>X duel</th><th>Y duel</th><th>Δ score</th><th>Changed</th></tr>
    ${fixtureRows}</table></div>
  <h2 class="screen" style="font-size:22px">Orders where the result changed</h2>
  <div class="panel changed"><table>
    <tr><th>Fixture · order</th><th>Order</th><th>With version X</th><th>With version Y</th></tr>
    ${changedRows || '<tr><td colspan="4">No order changed — the versions bid identically on these seeds.</td></tr>'}
  </table></div>
  <div class="rules-strip">${RULES_STRIP}</div>`;
}
