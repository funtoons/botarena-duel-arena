// BotArena app shell: five screens over one deterministic duel engine.
// Screenshot mode: ?shot=arena|replay|leaderboard|compare&seed=...&step=...
import { BUILTIN_BOTS, VERSION_BOTS, botById, taktikBot, taktikV2Bot, sprintBot, margeBot, zufallFixBot } from './builtin-bots.js';
import { runDuel } from './duel-engine.js';
import { runRoundRobin } from './leaderboard-round-robin.js';
import { compareBotVersions } from './version-comparison.js';
import { exportDuelLogJson, importDuelLogJson } from './bot-interface.js';
import { runSelfTests } from './selftest.js';
import { renderArenaScreen, renderReplayScreen } from './screen-arena-replay.js';
import { renderLeaderboardScreen, renderCompareScreen } from './screen-league-compare.js';
import { renderDeveloperScreen } from './screen-developer.js';

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const state = {
  tab: shot || 'arena',
  bots: BUILTIN_BOTS,
  versionBots: VERSION_BOTS,
  duel: runDuel(params.get('seed') || 'arena-42', taktikBot, sprintBot),
  step: Number(params.get('step') || 48),
  playing: false,
  replayDuel: runDuel(params.get('seed') || 'arena-42', taktikBot, sprintBot),
  replayStep: Number(params.get('rstep') || 18),
  leagueSeed: 'league-7',
  league: runRoundRobin(BUILTIN_BOTS, 'league-7'),
  compareSeed: 'version-3',
  comparison: compareBotVersions(taktikBot, taktikV2Bot, [sprintBot, margeBot, zufallFixBot], 'version-3'),
  exportText: '',
  importStatus: '',
  selfTests: runSelfTests(),
};
if (shot === 'replay') state.replayStep = Number(params.get('step') || 18);
state.exportText = exportDuelLogJson(state.duel);

const TABS = [
  ['arena', 'Arena'],
  ['replay', 'Replay'],
  ['leaderboard', 'Leaderboard'],
  ['compare', 'Version comparison'],
  ['developer', 'Developer'],
];

let timer = null;
function render() {
  const screens = {
    arena: renderArenaScreen,
    replay: renderReplayScreen,
    leaderboard: renderLeaderboardScreen,
    compare: renderCompareScreen,
    developer: renderDeveloperScreen,
  };
  document.getElementById('app').innerHTML = `
    <header class="top">
      <div><div class="logo">BOT<span>ARENA</span></div>
      <div class="tagline">Sealed-bid delivery duels for autonomous bots — every duel replayable from its seed</div></div>
      <nav class="tabs">${TABS.map(([id, label]) =>
        `<button data-tab="${id}" class="${state.tab === id ? 'active' : ''}">${label}</button>`).join('')}</nav>
    </header>
    ${screens[state.tab](state)}`;
}

function stopPlaying() {
  state.playing = false;
  if (timer) clearInterval(timer);
  timer = null;
}

document.addEventListener('click', (event) => {
  const tab = event.target.dataset?.tab;
  if (tab) {
    stopPlaying();
    state.tab = tab;
    render();
    return;
  }
  const action = event.target.dataset?.action;
  if (!action) return;
  const val = (id) => document.getElementById(id)?.value;
  if (action === 'new-duel') {
    stopPlaying();
    state.duel = runDuel(val('seed') || 'arena-42', botById(val('botA')), botById(val('botB')));
    state.step = 1;
    state.exportText = exportDuelLogJson(state.duel);
  } else if (action === 'step-fwd') state.step = Math.min(60, state.step + 1);
  else if (action === 'step-back') state.step = Math.max(1, state.step - 1);
  else if (action === 'play-pause') {
    if (state.playing) stopPlaying();
    else {
      if (state.step >= 60) state.step = 1;
      state.playing = true;
      timer = setInterval(() => {
        state.step = Math.min(60, state.step + 1);
        if (state.step >= 60) stopPlaying();
        render();
      }, 650);
    }
  } else if (action === 'load-replay') {
    state.replayDuel = runDuel(val('replaySeed') || 'arena-42', botById(val('replayBotA')), botById(val('replayBotB')));
    state.replayStep = 1;
  } else if (action === 'replay-fwd') state.replayStep = Math.min(60, state.replayStep + 1);
  else if (action === 'replay-back') state.replayStep = Math.max(1, state.replayStep - 1);
  else if (action === 'rerun-league') {
    state.leagueSeed = val('leagueSeed') || 'league-7';
    state.league = runRoundRobin(BUILTIN_BOTS, state.leagueSeed);
  } else if (action === 'rerun-compare') {
    state.compareSeed = val('cmpSeed') || 'version-3';
    state.comparison = compareBotVersions(botById(val('cmpX')), botById(val('cmpY')), [sprintBot, margeBot, zufallFixBot], state.compareSeed);
  } else if (action === 'export-log') {
    state.exportText = exportDuelLogJson(state.duel);
    state.importStatus = `exported #${state.duel.hash}`;
  } else if (action === 'download-log') {
    const blob = new Blob([exportDuelLogJson(state.duel)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `botarena-${state.duel.seed}-${state.duel.hash}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    return;
  } else if (action === 'import-log') {
    try {
      const log = importDuelLogJson(document.getElementById('logText').value);
      const rebuilt = runDuel(log.seed, botById(log.botA), botById(log.botB));
      state.importStatus = rebuilt.hash === log.hash ? `✓ verified #${log.hash}` : `✗ hash mismatch ${rebuilt.hash} ≠ ${log.hash}`;
      if (rebuilt.hash === log.hash) {
        state.replayDuel = rebuilt;
        state.replayStep = 1;
      }
    } catch (err) {
      state.importStatus = `✗ ${err.message}`;
    }
    state.exportText = document.getElementById('logText').value;
  }
  render();
});

document.addEventListener('input', (event) => {
  if (event.target.id === 'stepRange') {
    stopPlaying();
    state.step = Number(event.target.value);
    render();
  }
  if (event.target.id === 'replayRange') {
    state.replayStep = Number(event.target.value);
    render();
  }
});

render();
