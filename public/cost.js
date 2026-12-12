const byId = id => document.getElementById(id);
const known = value => Number.isFinite(value) && value >= 0;
const usd = value => known(value) ? '$' + value.toLocaleString('en-US', {
  minimumFractionDigits: 2, maximumFractionDigits: 9,
}) : 'Unknown';
const footerUsd = new Intl.NumberFormat('en-US', {
  style:'currency', currency:'USD', minimumFractionDigits:2, maximumFractionDigits:4,
});
const count = value => value.toLocaleString('en-US');

function line(list, label, value, detail) {
  const term = document.createElement('dt');
  const amount = document.createElement('dd');
  term.textContent = label;
  if (detail) {
    const sub = document.createElement('small');
    sub.className = 'cost-detail';
    sub.textContent = detail;
    term.append(sub);
  }
  amount.textContent = value;
  list.append(term, amount);
  return amount;
}

const stages = {
  mediaPreparation: 'Media preparation',
  noteDetection: 'Note detection',
  visualReview: 'Fingering checks',
  disputeReview: 'Disputed fingerings',
  export: 'Score export',
};

function showTiming(timing) {
  const list = byId('cost-stages');
  list.replaceChildren();
  const seconds = value => count(Math.round(value * 100) / 100) + ' s';
  for (const [key, label] of Object.entries(stages)) {
    const duration = timing?.stageSeconds?.[key];
    if (known(duration)) line(list, label, seconds(duration));
  }
  if (known(timing?.totalRecordedSeconds)) {
    line(list, timing.coverage === 'complete' ? 'Total processing time' : 'Recorded time (partial)', seconds(timing.totalRecordedSeconds));
  }
  byId('cost-timing').hidden = list.childElementCount === 0;
}

function reviewLines(list, cost, reviewModel, provider) {
  if (cost?.providerAccounting?.attempts === 0 && provider === 0) {
    line(list, 'Model requests', '0');
    return;
  }
  const groups = cost?.providerBreakdown ?? [];
  if (groups.length) {
    for (const group of groups) {
      const input = {'video':'video', 'three-frames':'three frames'}[group.inputType] || group.inputType;
      const reviewLabel = {
        'fretboard-crops':'Disputed fingerings · cropped frames',
        'astra-full':'Astra · First pass',
        'astra-recheck':'Astra · Targeted recheck',
      }[group.inputType];
      const label = reviewLabel || (input ? 'Fingering checks · ' + input : 'Fingering checks');
      const coverage = group.reportedRequests < group.receipts
        ? ' · ' + count(group.reportedRequests) + '/' + count(group.receipts) + ' priced' : '';
      line(list, label, usd(group.knownUsd), (group.model || reviewModel || 'Model unrecorded') + coverage);
    }
    return;
  }

  const model = cost?.reviewModel || reviewModel || 'Model unrecorded';
  const historical = cost?.historicalChecks ?? [];
  const extra = cost?.billedRequests - cost?.requests;
  if (!(extra > 0 && known(cost.publishedUsd) && known(provider) && provider >= cost.publishedUsd)) {
    line(list, 'Fingering checks', usd(provider), model);
    return;
  }

  const values = line(list, cost.libraryRevision ? 'Earlier fingering checks' : 'Fingering checks', '', model);
  values.className = 'cost-lines';
  const detail = document.createElement('dl');
  line(detail, count(cost.requests) + (cost.libraryRevision ? ' in the prior tab' : ' published'), usd(cost.publishedUsd));
  if (historical.length) {
    for (const row of historical) {
      const label = row.purpose === 'spotChecks' ? 'initial spot checks' : 'superseded';
      line(detail, count(row.requests) + ' ' + label, usd(row.usd), row.model !== model ? row.model : null);
    }
  } else {
    line(detail, count(extra) + ' superseded', usd(provider - cost.publishedUsd));
  }
  values.append(detail);
}

export function mountCost() {
  const dialog = byId('cost-dialog');
  const trigger = byId('cost-trigger');
  trigger.addEventListener('click', () => dialog.showModal());
  byId('cost-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
  });
  dialog.addEventListener('close', () => trigger.focus({preventScroll: true}));

  return (cost, events, decisions, reviewModel, transcriptionAgent, passCoverage) => {
    if (cost?.syntheticDemo) { byId('generation-cost').hidden = true; return; }
    const accounting = cost?.providerAccounting;
    const billed = accounting ? (accounting.coverage === 'complete' ? accounting.totalUsd : null) : cost?.usd;
    const provider = known(billed) ? billed : cost?.knownSubtotalUsd;
    const subscriptionOnly = cost?.libraryRevision?.billing === 'subscription'
      && cost.requests === 0 && cost.billedRequests === 0 && provider === 0;
    const complete = known(cost?.allInUsd);
    const amount = complete ? cost.allInUsd : provider;
    const notes = events.reduce((sum, event) => sum + event.notes.length, 0);
    const items = byId('cost-items');
    items.replaceChildren();
    byId('cost-label').textContent = subscriptionOnly ? 'OpenRouter charges' : 'Generation cost';
    let displayAmount = 'Details';
    if (known(amount)) displayAmount = amount > 0 && amount < .0001 ? '<$0.0001' : footerUsd.format(amount);
    byId('cost').textContent = displayAmount;
    byId('generation-cost').hidden = false;
    byId('cost-kind').textContent = complete ? 'All-in total' : 'Recorded charges';
    byId('cost-amount').textContent = usd(amount);
    byId('cost-average').textContent = usd(known(amount) && notes ? amount / notes : null);
    const reviewed = decisions && !passCoverage && !subscriptionOnly ? events.filter(event => decisions.has(event.id)).length : null;
    let coverage = '';
    if (Number.isInteger(passCoverage?.reviewed) && passCoverage.total > 0) {
      coverage = ' · ' + count(passCoverage.reviewed) + '/' + count(passCoverage.total) + ' Astra passes';
    } else if (reviewed !== null) {
      coverage = ' · ' + count(reviewed) + '/' + count(events.length) + ' note groups checked';
    }
    byId('cost-coverage').textContent = count(notes) + ' notes' + coverage;

    const remote = cost?.execution?.runtime === 'cloudflare-container';
    const detector = cost?.execution?.detector;
    const detectorLabel = detector && detector !== 'Basic Pitch' ? detector
      : ['Spotify Basic Pitch', cost?.execution?.basicPitchVersion].filter(Boolean).join(' ');
    line(items, 'Note detection', remote ? 'Cloudflare' : 'Local', detectorLabel).className = 'cost-status';
    if (cost?.libraryRevision) {
      const {model, effort} = cost.libraryRevision;
      const label = model === 'gpt-6.3-astra' ? 'GPT-6.3 Astra' : model;
      const detail = [label, effort && effort[0].toUpperCase() + effort.slice(1)].filter(Boolean).join(' · ');
      line(items, 'Full tab review', 'Subscription', detail).className = 'cost-status';
    } else if (transcriptionAgent) {
      line(items, 'Transcription guidance', 'Cost unrecorded', transcriptionAgent).className = 'cost-status';
    }
    if (!subscriptionOnly) reviewLines(items, cost, reviewModel, provider);
    if (cost?.secondReview?.eligible) {
      const review = cost.secondReview;
      byId('cost-coverage').textContent += ' · ' + count(review.reviewed) + '/' + count(review.eligible) + (review.policy === 'sampled' ? ' passage samples' : ' second reviews');
      if (review.invalidOutputs > 0) byId('cost-coverage').textContent += ' · ' + count(review.invalidOutputs)
        + (review.invalidOutputs === 1 ? ' unusable model response' : ' unusable model responses');
      if (Number.isInteger(review.disputed)) byId('cost-coverage').textContent += ' · ' + count(review.disputed) + ' disputed groups in total';
    }
    for (const group of cost?.unreceiptedBreakdown || []) {
      const attempts = count(group.attempts) + (group.attempts === 1 ? ' attempt' : ' attempts');
      line(items, attempts + ' without a receipt', usd(group.reportedUsd), group.model);
    }
    if (known(accounting?.unreceiptedReportedUsd) && !cost?.unreceiptedBreakdown?.length) {
      line(items, 'Reported without a receipt', usd(accounting.unreceiptedReportedUsd), 'Excluded from recorded charges');
    }
    let note = '';
    if (subscriptionOnly) note = cost.basis || 'The subscription covered the full tab review. No OpenRouter charges were incurred.';
    else if (cost?.libraryRevision) note = 'Recorded charges are from the original Gemini checks. This Astra revision used no OpenRouter credits.';
    if (!known(provider)) note = 'Provider charges are unavailable for this run.';
    else if (!known(billed)) note = 'Only priced provider receipts are included.';
    const missing = accounting?.unreceiptedAttempts ?? accounting?.recordedUnreceiptedAttempts;
    if (missing > 0) {
      const prefix = known(accounting.unreceiptedAttempts) ? ' ' : ' At least ';
      note += prefix + count(missing) + (missing === 1 ? ' attempt has' : ' attempts have') + ' no receipt.';
    }
    const verified = accounting?.waveReconciledReceipts;
    if (verified > 0) note += ' ' + count(verified) + ' charges verified together in OpenRouter activity.';
    byId('cost-note').textContent = note.trim();
    byId('cost-note').hidden = !note;
    showTiming(cost?.timing);
  };
}
