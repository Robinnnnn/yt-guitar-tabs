export function canRetryJob(job) {
  return job?.retryable === true && job.secondaryBudgetUsd === 0;
}

// Older jobs can finish a review that is no longer offered on new transcriptions.
export function reviewProgress(stage) {
  const match = /^(Gemini Decisions? 1|GLM[ -]5\.3 Flash) · (\d+) of (\d+) (?:note groups|second reviews)$/.exec(stage);
  if (!match) return null;
  const legacy = match[1].startsWith('GLM');
  const done = Number(match[2]), total = Number(match[3]);
  return {phase:legacy ? 'Finishing previous review' : 'Checking fingerings',
    label:legacy ? 'Previous review' : 'Gemini Decisions 1',
    count:done + ' of ' + total + (legacy ? ' reviews' : ' note groups'),
    done, total, metered:total > 0 && done <= total};
}

export function generationStep(job) {
  const stage = String(job.stage || '');
  if (job.status === 'ready') return {index:3};
  if (job.status !== 'processing') return {};
  if (stage.includes('score and downloads')) return {index:3};
  const review = reviewProgress(stage);
  if (review) return {index:2, complete:review.metered && review.done === review.total};
  if (stage.startsWith('Detecting guitar notes')) return {index:1};
  if (stage.includes('performance video')) return {index:0};
  return {};
}

export function stepStates(job, completed) {
  const {index, complete} = generationStep(job);
  if (index >= 1) completed.add(0);
  if (index >= 2) completed.add(1);
  if (index === 2 && !complete) completed.delete(index);
  if (complete) completed.add(index);
  return Array.from({length:4}, (_, i) => {
    if (i === 2 && job.primaryReviewEnabled === false) return 'skipped';
    return i === index ? 'current' : completed.has(i) ? 'complete' : 'unconfirmed';
  });
}

// The same deadline covers response headers and body consumption.
export function generationRequestSignal(signal, timeoutMs = 15000) {
  const deadline = AbortSignal.timeout(timeoutMs);
  return signal ? AbortSignal.any([signal, deadline]) : deadline;
}
