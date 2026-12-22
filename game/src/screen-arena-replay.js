// Arena (live duel) and Replay screens: both step through the real engine's
// 60-step timeline (30 orders x 2 playings, seats swapped).
import { duelTimeline, explainOrder, runningTotalsAt } from './duel-engine.js';
import { botById } from './builtin-bots.js';
import { escapeHtml, seedHashBanner, botOptions, capacityBar, bidLabel, RULES_STRIP } from './ui-helpers.js';

function stageHtml(duel, step) {
  const steps = duelTimeline(duel);
  const shown = Math.max(1, Math.min(step, 60));
  const { playing, entry, seatBotIds } = steps[shown - 1];
  const { totals } = runningTotalsAt(duel, shown);
  const seatBots = seatBotIds.map(botById);
  const cards = seatBots.map((bot, seat) => {
    const s = entry.seats[seat];
    const isWinner = entry.winnerSeat === seat;
    return `<div class="bot-card${isWinner ? ' winner' : ''}">
      <span class="seat-chip">SEAT ${seat + 1}${seat === 0 ? ' · WINS TIES' : ''}</span>
      <div class="bot-name" style="color:${bot.color}">${escapeHtml(bot.name)}</div>
      <div class="bot-tag">${escapeHtml(bot.tagline)}</div>
      <div class="score-row">
        <div class="score">${totals[bot.id]}<small> pts total</small></div>
        <div class="bid"><div class="l">Sealed bid</div><div class="n">${bidLabel(s)}</div>
        <div class="l">${s.valid ? (isWinner ? `won · +${s.profit} profit` : 'valid, outbid') : escapeHtml(s.reason)}</div></div>
      </div>
      ${capacityBar(entry.capacityAfter[seat], bot.color)}
    </div>`;
  });
  const winnerBot = entry.winnerSeat === null ? null : seatBots[entry.winnerSeat];
  const verdict = winnerBot
    ? `${escapeHtml(winnerBot.name)} wins · profit ${entry.seats[entry.winnerSeat].bid} − ${entry.cost} = +${entry.seats[entry.winnerSeat].profit} pts`
    : 'Nobody wins this order — no valid bid';
  const boxes = '▦'.repeat(entry.size) + '▢'.repeat(5 - entry.size);
  return `<div class="stage">${cards[0]}
    <div class="order-card">
      <div class="kicker">PLAYING ${playing} / 2 · ORDER ${entry.index + 1} / 30</div>
      <div class="order-size">${boxes}</div>
      <div class="order-nums">
        <div><div class="n">${entry.size}</div><div class="l">capacity</div></div>
        <div><div class="n">${entry.ceiling}</div><div class="l">ceiling pts</div></div>
        <div><div class="n">${entry.cost}</div><div class="l">cost 3/unit</div></div>
      </div>
      <div class="verdict${winnerBot ? '' : ' none'}">${verdict}</div>
    </div>${cards[1]}</div>`;
}

function stripHtml(duel, step) {
  const steps = duelTimeline(duel);
  const cell = (i) => {
    const { entry, seatBotIds } = steps[i];
    const color = entry.winnerSeat === null ? '#3a3f55' : botById(seatBotIds[entry.winnerSeat]).color;
    const shown = i < step;
    return `<i class="${i === step - 1 ? 'current' : ''}" title="Order ${entry.index + 1}" style="background:${shown ? color : '#26356e'}"></i>`;
  };
  const row = (from) => `<div class="strip">${Array.from({ length: 30 }, (_, k) => cell(from + k)).join('')}</div>`;
  return `<div class="strip-label">PLAYING 1 — ${escapeHtml(duel.botA.name)} in Seat 1</div>${row(0)}
    <div class="strip-label">PLAYING 2 — seats swapped, ${escapeHtml(duel.botB.name)} in Seat 1 · fresh 24 capacity each</div>${row(30)}`;
}

function recentTableHtml(duel, step) {
  const steps = duelTimeline(duel);
  const from = Math.max(0, step - 5);
  const rows = steps.slice(from, step).map(({ playing, entry, seatBotIds }, k) => {
    const names = seatBotIds.map((id) => botById(id).name);
    const winner = entry.winnerSeat === null ? '— nobody —' : names[entry.winnerSeat];
    return `<tr class="${from + k === step - 1 ? 'current' : ''}"><td>P${playing} · #${entry.index + 1}</td>
      <td>${entry.size} units</td><td>ceiling ${entry.ceiling}</td><td>cost ${entry.cost}</td>
      <td>${escapeHtml(names[0])} bid ${bidLabel(entry.seats[0])}</td>
      <td>${escapeHtml(names[1])} bid ${bidLabel(entry.seats[1])}</td>
      <td><b>${escapeHtml(winner)}</b></td>
      <td>score ${entry.scoreAfter[0]} : ${entry.scoreAfter[1]}</td></tr>`;
  }).join('');
  return `<div class="panel" style="margin-top:12px"><table>
    <tr><th>Order</th><th>Size</th><th>Ceiling</th><th>Cost</th><th>Seat 1</th><th>Seat 2</th><th>Winner</th><th>Playing score</th></tr>
    ${rows}</table></div>`;
}

export function renderArenaScreen(state) {
  const duel = state.duel;
  const step = state.step;
  const finalNote = step >= 60
    ? (duel.winner === 'draw'
      ? `Duel drawn ${duel.totals[duel.botA.id]} : ${duel.totals[duel.botB.id]}`
      : `${botById(duel.winner).name} wins the duel ${Math.max(duel.totals[duel.botA.id], duel.totals[duel.botB.id])} : ${Math.min(duel.totals[duel.botA.id], duel.totals[duel.botB.id])}`)
    : 'Same seed + same bots always replay this exact duel.';
  return `${seedHashBanner(duel.seed, duel.hash, finalNote)}
  <div class="controls">
    <label>Bot A</label><select id="botA">${botOptions(state.bots, duel.botA.id)}</select>
    <label>Bot B</label><select id="botB">${botOptions(state.bots, duel.botB.id)}</select>
    <label>Seed</label><input type="text" id="seed" value="${escapeHtml(duel.seed)}" size="10">
    <button class="act" data-action="new-duel">New duel</button>
    <button class="act ghost" data-action="step-back">◀ Step</button>
    <button class="act" data-action="play-pause">${state.playing ? '❚❚ Pause' : '▶ Play'}</button>
    <button class="act ghost" data-action="step-fwd">Step ▶</button>
    <input type="range" id="stepRange" min="1" max="60" value="${step}">
    <span class="step-label">Step ${step} / 60</span>
  </div>
  ${stageHtml(duel, step)}
  ${stripHtml(duel, step)}
  ${recentTableHtml(duel, step)}
  <div class="rules-strip">${RULES_STRIP}</div>`;
}

export function renderReplayScreen(state) {
  const duel = state.replayDuel;
  const step = state.replayStep;
  const steps = duelTimeline(duel);
  const { playing, entry, seatBotIds } = steps[Math.max(1, Math.min(step, 60)) - 1];
  const seatNames = seatBotIds.map((id) => botById(id).name);
  const explanation = explainOrder(entry, seatNames);
  const playingOrders = duel.playings[playing - 1].orders;
  const col = (list) => `<table><tr><th>#</th><th>Size</th><th>Ceil</th><th>${escapeHtml(seatNames[0])}</th><th>${escapeHtml(seatNames[1])}</th><th>Winner</th></tr>${
    list.map((e) => `<tr class="${e.index === entry.index ? 'current' : ''}"><td>${e.index + 1}</td><td>${e.size}</td><td>${e.ceiling}</td>
      <td>${bidLabel(e.seats[0])}</td><td>${bidLabel(e.seats[1])}</td>
      <td>${e.winnerSeat === null ? '—' : escapeHtml(seatNames[e.winnerSeat])}</td></tr>`).join('')}</table>`;
  return `${seedHashBanner(duel.seed, duel.hash, 'Replay is rebuilt from the seed alone — the hash proves it is the same duel.')}
  <div class="controls">
    <label>Bot A</label><select id="replayBotA">${botOptions(state.bots, duel.botA.id)}</select>
    <label>Bot B</label><select id="replayBotB">${botOptions(state.bots, duel.botB.id)}</select>
    <label>Seed</label><input type="text" id="replaySeed" value="${escapeHtml(duel.seed)}" size="10">
    <button class="act" data-action="load-replay">Open replay</button>
    <button class="act ghost" data-action="replay-back">◀ Prev</button>
    <button class="act ghost" data-action="replay-fwd">Next ▶</button>
    <input type="range" id="replayRange" min="1" max="60" value="${step}">
    <span class="step-label">Playing ${playing} · Order ${entry.index + 1} / 30</span>
  </div>
  <div class="explain"><b>Why:</b> ${escapeHtml(explanation)}</div>
  ${stageHtml(duel, step)}
  <div class="two-col">
    <div class="panel">${col(playingOrders.slice(0, 15))}</div>
    <div class="panel">${col(playingOrders.slice(15, 30))}</div>
  </div>
  <div class="rules-strip">${RULES_STRIP}</div>`;
}
