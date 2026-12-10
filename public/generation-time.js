// Wall time in seconds. The calibration set contains three hosted 15-second
// previews and three hosted 96–275-second tracks. Queueing before a job and
// uncached full-track downloads were not measured.
export function stageTimes({seconds, preview, catalog, budget, sampled, disputedGroups}) {
  const previewScale = Math.min(1, seconds / 15);
  // Uncached previews took 20–26 s. For a new full track the low end
  // allows for fixed startup, the high end scales that observed rate.
  const prepare = preview ? [2, 30] : catalog ? [1, 3] : [20, Math.max(30, 26 * seconds / 15)];
  const detect = preview ? [15, 30] : [Math.max(15, seconds * .12), 30 + seconds * .17];
  const gemini = preview ? [Math.max(2, 45 * previewScale), Math.max(5, 75 * previewScale)]
    : [Math.max(2, 1.2 * seconds), Math.max(5, 2.6 * seconds)];

  // Estimate funded reviews, not every note in the piece. In preview, 15–22
  // usable reviews took 10–48 minutes. On full tracks each took 65–83 seconds
  // of stage wall time, including retries, and all three hit their allowance.
  const capacity = cost => Math.max(1, 1 + Math.floor((budget - .02) / cost));
  const lowCount = sampled ? 1 : Math.ceil(seconds);
  const highCount = sampled ? Math.ceil(seconds / 8) : disputedGroups ?? Math.ceil(seconds * (preview ? 1.47 : 2.05));
  const glm = budget >= .02
    ? [Math.min(capacity(.0082), lowCount, highCount) * (preview ? 40 : 65),
       Math.min(capacity(.006), highCount) * (preview ? 130 : 90)]
    : [0, 0];
  return {prepare, detect, gemini, glm};
}

export function totalTime(stages, primary, secondary) {
  const included = [stages.prepare, stages.detect];
  if (primary) included.push(stages.gemini);
  if (primary && secondary) included.push(stages.glm);
  return included.reduce(([low, high], stage) => [low + stage[0], high + stage[1]], [0, 0]);
}

export function formatTime([low, high]) {
  if (high <= 0) return '0 sec';
  const [divisor, unit, increment] = high >= 7200 ? [3600, 'hr', .5]
    : high >= 120 ? [60, 'min', 1] : [1, 'sec', 1];
  if (low < divisor && divisor > 1) {
    const short = formatTime([low, low]);
    return short + '–' + Math.ceil(high / divisor / increment) * increment + ' ' + unit;
  }
  const start = Math.floor(low / divisor / increment) * increment;
  const end = Math.ceil(high / divisor / increment) * increment;
  return (start !== end ? start + '–' : '') + end + ' ' + unit;
}
