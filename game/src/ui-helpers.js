// Small rendering helpers shared by every BotArena screen.
export function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

export function seedHashBanner(seed, hash, note) {
  return `<div class="seed-banner">
    <div class="big">SEED <b>${escapeHtml(seed)}</b></div>
    <div class="big">LOG #<b>${escapeHtml(hash)}</b></div>
    <div class="note">${escapeHtml(note)}</div>
  </div>`;
}

export function botOptions(bots, selectedId) {
  return bots
    .map((b) => `<option value="${b.id}"${b.id === selectedId ? ' selected' : ''}>${escapeHtml(b.name)}</option>`)
    .join('');
}

export function capacityBar(capacityLeft, color) {
  const pct = Math.max(0, Math.min(100, (capacityLeft / 24) * 100));
  return `<div class="capbar"><i style="width:${pct}%;background:${color}"></i></div>
    <div class="cap-label">Capacity left: ${capacityLeft} / 24 units</div>`;
}

export function bidLabel(seat) {
  if (seat.bid === null) return 'PASS';
  return seat.valid ? String(seat.bid) : `${seat.bid} ✗`;
}

export const RULES_STRIP =
  '30 orders · each bot starts 24 capacity · cost 3 pts/unit · lowest VALID bid wins (above cost, ≤ ceiling) · ' +
  'Seat 1 wins ties · sequence played twice, seats swapped · higher total wins';
