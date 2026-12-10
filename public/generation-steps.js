// Advance optional review stages only when the runner confirms their progress.
export function generationStep(job) {
  const stage = String(job.stage || '');
  if (job.status === 'ready') return {index:4};
  if (job.status !== 'processing') return {};
  if (stage.includes('score and downloads')) return {index:4};
  const review = /^(Gemini Decisions? 1|GLM[ -]5\.3 Flash) · (\d+) of (\d+) (?:note groups|second reviews)$/.exec(stage);
  if (review) return {index:review[1].startsWith('Gemini') ? 2 : 3, complete:+review[3] > 0 && +review[2] === +review[3]};
  if (stage.startsWith('Detecting guitar notes')) return {index:1};
  if (stage.includes('performance video')) return {index:0};
  return {};
}

export function stepStates(job, completed) {
  const {index, complete} = generationStep(job);
  // Media preparation and note detection are prerequisites for review and export.
  if (index >= 1) completed.add(0);
  if (index >= 2) completed.add(1);
  if (index === 3) completed.add(2); // The runner starts second opinions only after primary review succeeds.
  if (complete) completed.add(index);
  return Array.from({length:5}, (_, i) => {
    if (i === 2 && job.primaryReviewEnabled === false) return 'skipped';
    if (i === 3 && (job.primaryReviewEnabled === false || job.secondaryBudgetUsd === 0)) return 'skipped';
    return i === index ? 'current' : completed.has(i) ? 'complete' : 'unconfirmed';
  });
}

// The same deadline covers response headers and body consumption.
export function generationRequestSignal(signal, timeoutMs = 15000) {
  const deadline = AbortSignal.timeout(timeoutMs);
  return signal ? AbortSignal.any([signal, deadline]) : deadline;
}
