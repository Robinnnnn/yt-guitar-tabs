import {priceRange, projection} from './generation-pricing.js';
import {reviewBlocks} from './generation-time.js';
import {formatClock} from './transport.js';

const byId = id => document.getElementById(id);
const dollars = value => '$' + value.toFixed(2);

export function meteredEstimate(seconds, trialUsd) {
  const blocks = reviewBlocks(seconds);
  return {
    blocks,
    estimate: dollars(blocks * trialUsd),
    range: priceRange(projection(seconds, {reviewEngine:'astra'})),
  };
}

export function mountAnalysis() {
  const dialog = byId('analysis-dialog');
  const trigger = byId('analysis-trigger');
  trigger.addEventListener('click', () => {
    dialog.showModal();
    dialog.scrollTop = 0;
  });
  byId('analysis-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const {left, right, top, bottom} = dialog.getBoundingClientRect();
    if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) dialog.close();
  });

  return async (song, score, costFile, signal) => {
    const {example, compareAt, trial} = song.analysis;
    const notes = score.events.reduce((total, event) => total + event.notes.length, 0);
    byId('analysis-summary').textContent = [song.title, formatClock(Math.round(score.duration)),
      notes.toLocaleString('en-US') + ' notes'].join(' · ');
    byId('analysis-example').textContent = example;
    byId('analysis-compare').href = '/gaps/?' + new URLSearchParams({song:song.id, tab:'published', t:compareAt});

    const {blocks, estimate, range} = meteredEstimate(score.duration, trial.usd);
    byId('analysis-estimate').textContent = '≈ ' + estimate;
    const study = document.createElement('a');
    study.href = trial.url;
    study.textContent = '15-second test';
    byId('analysis-basis').replaceChildren('Our ', study, ' on this song cost ' + dollars(trial.usd) +
      ' for both passes at High effort. We applied that rate to all ' + blocks + ' segments.');
    byId('analysis-range').textContent = 'Checkout estimates ' + range + ' for the full song. Actual charges depend on usage.';
    const charge = byId('analysis-charge');
    charge.textContent = '…';
    const cost = await costFile;
    if (signal.aborted) return;
    const billed = cost?.libraryRevision?.openRouterUsd;
    charge.textContent = Number.isFinite(billed) ? dollars(billed) : 'Unavailable';
  };
}
