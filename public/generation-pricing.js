import {reviewBlocks} from './generation-time.js';

// Observed USD per second of performance. The low end is the 139.826 s library
// performance with $0.0124462 in video checks. The high end is a 15 s preview
// with $0.0135727 in three-frame checks. These are empirical estimates.
const lowRate = 0.0124462 / 139.826;
export const highRate = 0.0135727 / 15;
// Planning range for both high-effort requests per 15 s. Two fresh-input
// Chopin passes at the lowest observed single-pass rate would be $0.57.
// Boyer cost $0.768848 for two actual passes. Round up ~1.5× for variability.
export const blockPrice = {low:.55, high:1.20};

export function projection(seconds, input) {
  if (input.primaryReviewEnabled === false) return {low:0,high:0};
  if (input.reviewEngine === 'astra') {
    const blocks = reviewBlocks(seconds);
    return roundedRange(blockPrice.low * blocks, blockPrice.high * blocks);
  }
  return roundedRange(lowRate * seconds, highRate * seconds);
}

function roundedRange(low, high) {
  function boundary(value, round) {
    const scale = value > 0 && value < 0.01 ? 1000 : 100;
    return round(Number((value * scale).toFixed(8))) / scale;
  }
  return {low:boundary(low, Math.floor), high:boundary(high, Math.ceil)};
}

export function priceRange({low,high}, unit = '', precision) {
  if (low === 0 && high === 0) return '$0';
  const format = value => value.toFixed(precision ?? (Math.round(value * 1000) % 10 ? 3 : 2));
  const from = format(low), to = format(high);
  return '$' + (from === to ? from : from + '–$' + to) + unit;
}
