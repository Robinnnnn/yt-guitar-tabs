import {formatTime, stageTimes, totalTime} from './generation-time.js';
import {formatClock} from './transport.js';
import {grantExpiry, remainingCredit, observeConnection} from './connection.js';

const byId = id => document.getElementById(id);
// Illustrative USD rates. Calibrate these from your deployment's receipts.
const lowRate = .00009;
const highRate = .00090;
const durations = new Map();
const dollars = value => '$' + value.toFixed(2);
function secondsFor(input) {
  if (Number.isFinite(input.segmentSeconds) && input.segmentSeconds > 0) return input.segmentSeconds;
  const duration = durations.get(input.videoId);
  return input.mode === 'preview' ? Math.min(15, duration ? Math.max(0,duration-input.startSeconds) : 15) : duration;
}

function projection(seconds, input) {
  return input.primaryReviewEnabled === false ? {low:0,high:0} : roundedRange(lowRate * seconds, highRate * seconds);
}

function roundedRange(low, high) {
  function boundary(value, round) {
    const scale = value > 0 && value < 0.01 ? 1000 : 100;
    return round(Number((value * scale).toFixed(8))) / scale;
  }
  return {low:boundary(low, Math.floor), high:boundary(high, Math.ceil)};
}

function priceRange({low,high}, unit = '', precision) {
  if (low === 0 && high === 0) return '$0.00';
  const format = value => value.toFixed(precision ?? (Math.round(value * 1000) % 10 ? 3 : 2));
  const from = format(low), to = format(high);
  return '$' + (from === to ? from : from + '–$' + to) + unit;
}

export function allowanceFor(input) {
  const seconds = secondsFor(input);
  let projected;
  if (input.resumeReviews) {
    const {reviewed, total} = input.reviewCoverage || {};
    const primaryLeft = Number.isInteger(reviewed) && total > 0 ? Math.max(0, 1 - reviewed / total) : 1;
    projected = (seconds ?? 60) * highRate * primaryLeft;
  } else {
    projected = seconds ? projection(seconds,input).high : null;
  }
  return {projected, requested:Math.max(.25, Math.ceil((projected || 0) * 4) / 4)};
}

export function previewPastEnd(input) {
  return input.mode === 'preview' && input.startSeconds >= (durations.get(input.videoId) ?? Infinity);
}

export function mountEstimate(signal, readInput, selectedMode, songs = []) {
  for (const song of songs) {
    if (Number.isFinite(song.durationSeconds) && song.durationSeconds > 0) durations.set(song.id, song.durationSeconds);
  }
  let connected = false;
  let timer;
  let pending;
  let lookupId;
  function paint() {
    let full;
    let preview;
    try { full = readInput('full'); } catch { /* Wait for a complete video link. */ }
    if (full) {
      try { preview = readInput('preview'); } catch { /* A malformed timestamp affects only the preview. */ }
    }
    const seconds = durations.get(full?.videoId);
    const fullCost = full && projection(seconds || 60, full);
    const unit = seconds ? '' : '/min';
    const length = preview ? (seconds ? Math.min(15, Math.max(0, seconds - preview.startSeconds)) : 15) : 0;
    const previewCost = length > 0 && projection(length, preview);
    const fullEstimate = fullCost ? priceRange(fullCost, unit) : '';
    const previewEstimate = previewCost ? priceRange(previewCost,'',3) : '';
    const localCost = full && projection(seconds || 60, {...full, primaryReviewEnabled:true});
    const costs = localCost ? {videoId:full.videoId, gemini:priceRange(localCost,unit),
      period:seconds ? 'Full track' : 'Per minute'} : {};
    document.dispatchEvent(new CustomEvent('tab-estimates', {detail:costs}));
    byId('local-estimate').textContent = costs.gemini ? 'Est. ' + costs.gemini : '';
    byId('remote-estimate').textContent = fullEstimate ? 'Est. ' + fullEstimate : '';
    // The step rows show what the user could add. The two buttons sum only
    // the selected steps, so their difference remains visible after a toggle.
    for (const [mode, input, lengthSeconds] of [['preview', preview, length], ['full', full, seconds]]) {
      const primaryOn = byId('plan-primary').checked;
      const priced = input && {...input, primaryReviewEnabled:true};
      const perMinute = mode === 'full' && !lengthSeconds;
      const bill = priced && (lengthSeconds > 0 || perMinute) ? projection(lengthSeconds || 60, priced) : null;
      const catalog = songs.some(song => song.id === input?.videoId);
      if (mode === 'full') byId('download-timing-note').hidden = !input || catalog || !lengthSeconds;
      const times = bill && lengthSeconds > 0 ? stageTimes({
        seconds:lengthSeconds, preview:mode === 'preview', catalog,
      }) : null;
      for (const step of ['prepare','detect','gemini']) {
        const value = times?.[step];
        byId(step + '-' + mode + '-time').textContent = value ? formatTime(value)
          : perMinute && bill ? 'Length unknown' : '—';
        byId(step + '-' + mode + '-cost').textContent = !bill ? '' : step === 'gemini'
          ? priceRange(bill, perMinute ? '/min' : '') : '$0';
      }
      byId('total-' + mode + '-time').textContent = times
        ? formatTime(totalTime(times, primaryOn)) : '';
    }
    const renewal = [];
    for (const [id,input,estimate] of [['preview',preview,previewEstimate], ['full',full,fullEstimate]]) {
      byId('estimate-' + id).textContent = estimate || '—';
      if (connected && estimate && input.primaryReviewEnabled !== false && !grantDecision(input,remainingCredit() ?? Infinity).fits) {
        renewal.push(id === 'full' ? 'full track' : 'preview');
      }
    }
    const notice = byId('remote-limit-note');
    notice.hidden = !renewal.length;
    notice.textContent = renewal.length ? 'OpenRouter will offer a new spending limit for ' + renewal.join(' and ') + '.' : '';
    if (preview && previewPastEnd(preview)) byId('estimate-preview').textContent = 'Past video end';

    const isFull = selectedMode() === 'full';
    const estimate = isFull ? fullEstimate : previewEstimate;
    byId('signin-estimate-label').textContent = isFull ? 'Full track estimate' : 'Preview estimate';
    const span = isFull
      ? (seconds ? '0:00–' + formatClock(seconds) : 'From 0:00')
      : (preview ? formatClock(preview.startSeconds) + '–' + formatClock(preview.startSeconds + length) : '');
    byId('signin-span').textContent = span;
    byId('signin-estimate-amount').textContent = estimate || '';
    byId('signin-estimate').hidden = !estimate;
    return full?.videoId;
  }
  observeConnection(value => { connected = value; paint(); },signal);
  signal.addEventListener('abort', () => {
    clearTimeout(timer);
    pending?.abort();
  }, {once:true});
  return () => {
    const id = paint();
    if (id === lookupId) return;
    clearTimeout(timer);
    pending?.abort();
    lookupId = id;
    if (!id || durations.has(id)) return;
    timer = setTimeout(async () => {
      const controller = new AbortController();
      pending = controller;
      try {
        const response = await fetch('/api/video-duration?' + new URLSearchParams({id}), {signal:controller.signal});
        if (!response.ok) return;
        const {durationSeconds} = await response.json();
        if (Number.isFinite(durationSeconds) && durationSeconds > 0) {
          durations.set(id, durationSeconds);
          if (!controller.signal.aborted && !signal.aborted && id === lookupId) paint();
        }
      } catch { /* The per-minute estimate also works when duration is unavailable. */ }
    }, 300);
  };
}

function grantDecision(input, remaining) {
  const {projected, requested} = allowanceFor(input);
  const renewal = typeof remaining === 'number';
  const full = input.mode === 'full';
  const expiration = full ? '1-day' : '1-hour';
  const validity = full ? '24 hours' : 'one hour';
  // Include serial visual calls and primary detection in the lifetime check.
  const seconds = secondsFor(input) ?? 60;
  const needed = full ? Math.min(23 * 3600, Math.max(900, 2 * seconds)) : 180;
  const until = grantExpiry();
  const short = Number.isFinite(until) && until - Date.now() < needed * 1000;
  return {renewal, short, requested, expiration, validity, fits:renewal && remaining >= (projected ?? requested) && !short};
}

export async function chooseGrant(input, remaining, signal, returnTo) {
  const {renewal,short,requested,expiration,validity,fits} = grantDecision(input,remaining);
  if (fits) return 'existing';
  const title = byId('signin-title');
  const previousTitle = title.textContent;
  if (renewal) title.textContent = 'OpenRouter allowance';
  const detail = byId('signin-grant');
  detail.hidden = false;
  const usage = 'Gemini Decisions 1 checks the video against the mapped fingerings.';
  detail.textContent = renewal
    ? (Number.isFinite(remaining) ? dollars(remaining) + ' remaining. ' : '') + (short ? 'The current grant may expire mid-track. ' : '') + 'Continue with it or approve ' + dollars(requested) + ' for ' + validity + ' on OpenRouter. ' + usage
    : 'You’ll approve a ' + dollars(requested) + ' spending limit for ' + validity + ' on OpenRouter. ' + usage;
  const existing = byId('signin-existing');
  existing.hidden = !renewal || remaining <= 0;
  const dialog = byId('signin-dialog');
  const description = byId('signin-description');
  const saved = description.textContent;
  if (renewal) description.textContent = 'If your allowance runs out, your score and completed reviews are saved.';
  let answer;
  try {
    await confirmOpenRouter(signal);
    answer = dialog.returnValue;
  } finally {
    title.textContent = previousTitle;
    description.textContent = saved;
    detail.hidden = true;
    existing.hidden = true;
  }
  if (signal.aborted) return 'cancel';
  if (answer === 'continue') {
    location.assign('/auth/openrouter/start?' + new URLSearchParams({returnTo, limit:requested.toFixed(2), expiration}));
    return 'redirect';
  }
  return answer;
}

export function confirmOpenRouter(signal) {
  if (signal.aborted) return Promise.resolve(false);
  const dialog = byId('signin-dialog');
  dialog.returnValue = 'cancel';
  return new Promise(resolve => {
    const cancel = () => dialog.close('cancel');
    dialog.addEventListener('close', () => {
      signal.removeEventListener('abort', cancel);
      resolve(!signal.aborted && dialog.returnValue === 'continue');
    }, {once:true});
    signal.addEventListener('abort', cancel, {once:true});
    dialog.showModal();
  });
}

export async function signInForLibrary(returnTo, signal = new AbortController().signal, audioOnly = false) {
  const dialog = byId('signin-dialog');
  if (dialog.open) return;
  const description = byId('signin-description');
  const oldText = description.textContent;
  const estimate = byId('signin-estimate');
  const hidden = estimate.hidden;
  description.textContent = audioOnly ? 'Sign in to save this transcription to your library. Your selected steps make no paid model calls.' : 'You’ll be redirected to OpenRouter to open the tabs saved to your account.';
  estimate.hidden = true;
  byId('accuracy-note').hidden = true;
  const confirmed = await confirmOpenRouter(signal);
  description.textContent = oldText;
  estimate.hidden = hidden;
  byId('accuracy-note').hidden = false;
  if (confirmed) location.assign('/auth/openrouter/start?' + new URLSearchParams({returnTo}));
  return confirmed;
}
