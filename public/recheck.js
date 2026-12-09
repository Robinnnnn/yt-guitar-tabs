import { connectionExpired, observeConnection } from './connection.js';

const errorText = {
  400: 'This attack could not be reviewed.',
  402: 'OpenRouter credits or the key’s spending limit are insufficient.',
  404: 'This attack is unavailable for a new review.',
  429: 'OpenRouter is busy. Try again later.',
  502: 'OpenRouter did not return a usable vote.',
  503: 'The performance frames for this attack are unavailable.',
};
const cents = new Intl.NumberFormat('en-US', {maximumSignificantDigits: 5});

export function mountRecheck(songId, describeGrip, timestamp, seek, signal) {
  const panel = document.getElementById('recheck');
  const button = document.getElementById('recheck-button');
  const result = document.getElementById('recheck-result');
  const time = document.getElementById('recheck-time');
  const vote = document.getElementById('recheck-vote');
  const cost = document.getElementById('recheck-cost');
  let connected = false;
  let selection;
  let pending;
  let resultTime;

  function updateButton() {
    panel.hidden = !connected || !selection;
    button.disabled = Boolean(pending);
    if (selection) button.title = 'Recheck the attack at ' + timestamp(selection.event.time);
  }

  observeConnection(value => {
    connected = value;
    if (!connected) {
      pending = null;
      result.hidden = true;
    }
    updateButton();
  }, signal);

  time.addEventListener('click', () => seek(resultTime), {signal});

  button.addEventListener('click', async () => {
    if (!connected || !selection || pending) return;
    // Playback can advance while OpenRouter is working. Keep the vote tied to the requested attack.
    const target = selection;
    pending = target;
    resultTime = target.event.time;
    time.textContent = 'Recheck at ' + timestamp(resultTime);
    time.title = 'Seek to this reviewed attack';
    vote.textContent = 'Reviewing…';
    cost.textContent = '';
    result.hidden = false;
    updateButton();
    try {
      const response = await fetch('/api/review', {
        method: 'POST', signal,
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({songId, eventId: target.event.id}),
      });
      if (signal.aborted || pending !== target) return;
      if (response.status === 401) {
        connectionExpired();
        return;
      }
      if (!response.ok) {
        vote.textContent = errorText[response.status] ?? 'The review request failed.';
        return;
      }
      const review = await response.json();
      if (signal.aborted || pending !== target) return;
      const share = review.probabilities?.[review.choice];
      if (!Object.hasOwn(target.row.candidates, review.choice) || !Number.isFinite(share) || share < 0 || share > 1) {
        vote.textContent = 'The server returned an unreadable vote.';
        return;
      }
      const percent = Math.round(share * 100) + '%';
      const compact = document.createElement('span');
      compact.setAttribute('aria-hidden', 'true');
      compact.textContent = describeGrip(target.row, review.choice) + ' · ' + percent;
      const spoken = document.createElement('span');
      spoken.className = 'sr-only';
      spoken.textContent = describeGrip(target.row, review.choice, true) + ', ' + percent;
      vote.replaceChildren(compact, spoken);
      const amount = Number.isFinite(review.costUsd) ? cents.format(review.costUsd * 100) + '¢ USD' : 'unreported';
      cost.textContent = review.cached ? 'Saved result · original cost ' + amount : 'Request cost ' + amount;
    } catch {
      if (!signal.aborted && pending === target) vote.textContent = 'Could not confirm the review. Check your connection.';
    } finally {
      if (pending === target) pending = null;
      if (!signal.aborted) updateButton();
    }
  }, {signal});

  return (event, row) => {
    selection = row ? {event, row} : null;
    if (!selection) result.hidden = true;
    updateButton();
  };
}
