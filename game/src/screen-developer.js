// Developer page: the bot interface, how to add a bot, JSON export/import
// of a full duel log, and the engine's built-in self-tests.
import { escapeHtml } from './ui-helpers.js';

const INTERFACE_CODE = `// A bot is a plain JavaScript function (or module) with one method.
// It receives ONLY the visible state and returns an integer bid, or null to pass.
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
    // A bid is valid only if:  cost < bid <= priceCeiling
    // and capacityLeft >= orderSize. Lowest valid bid wins;
    // Seat 1 wins equal bids. Profit = bid - cost.
    if (state.capacityLeft < state.orderSize) return null; // pass
    return state.cost + 2;
  },
});`;

export function renderDeveloperScreen(state) {
  const tests = state.selfTests
    .map((t) => `<div><span class="pass">${t.ok ? '✓ PASS' : '✗ FAIL'}</span> ${escapeHtml(t.name)} <span style="color:#a9b6dd">— ${escapeHtml(t.detail)}</span></div>`)
    .join('');
  const passed = state.selfTests.filter((t) => t.ok).length;
  return `<h2 class="screen">Developer page — write your own bot</h2>
  <p class="lede">Bots are deterministic functions of the visible state: no network, no clock, no true randomness.
  Seed any pseudo-randomness from <b>state.seed</b> (like Zufall-fix) and your duels replay exactly.</p>
  <div class="two-col">
    <div>
      <pre class="code">${escapeHtml(INTERFACE_CODE)}</pre>
      <div class="panel" style="margin-top:14px"><b style="font-size:18px">Add your bot in 3 steps</b>
        <p class="lede" style="margin-top:8px">1. Save the module above as <b>game/src/my-bot.js</b>.<br>
        2. Import it in <b>game/src/builtin-bots.js</b> and add it to <b>BUILTIN_BOTS</b>.<br>
        3. Reload — it appears in Arena, Replay, Leaderboard and Version comparison.
        Compare it against its previous version on identical seeds before you ship it.</p></div>
    </div>
    <div>
      <div class="panel"><b style="font-size:18px">Export / import a full duel log (JSON)</b>
        <p class="lede" style="margin:8px 0">Current Arena duel: seed <b>${escapeHtml(state.duel.seed)}</b>,
        log <b>#${escapeHtml(state.duel.hash)}</b>. Export it, share it, re-import it anywhere — the hash must match.</p>
        <textarea class="log" id="logText">${escapeHtml(state.exportText)}</textarea>
        <div class="controls" style="margin-bottom:0">
          <button class="act" data-action="export-log">Export duel log</button>
          <button class="act ghost" data-action="download-log">Download .json</button>
          <button class="act ghost" data-action="import-log">Import + verify</button>
          <span class="step-label">${escapeHtml(state.importStatus)}</span>
        </div></div>
      <div class="panel" style="margin-top:14px"><b style="font-size:18px">Engine self-tests — ${passed}/${state.selfTests.length} passing</b>
        <div class="test-list" style="margin-top:8px">${tests}</div></div>
    </div>
  </div>`;
}
