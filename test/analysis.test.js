import assert from 'node:assert/strict';
import test from 'node:test';
import {meteredEstimate} from '../public/analysis.js';
import {projection, priceRange} from '../public/generation-pricing.js';

test('analysis scales a two-pass trial once per started block', () => {
  assert.deepEqual(meteredEstimate(31, .75),
    {blocks:3, estimate:'$2.25', range:'$1.65–$3.60'});
});

test('checkout and the analysis modal price each started block only once', () => {
  for (const seconds of [15, 15.01, 60, 300.25]) {
    assert.equal(meteredEstimate(seconds, .75).range,priceRange(projection(seconds,{reviewEngine:'astra'})));
  }
  assert.equal(priceRange(projection(15,{reviewEngine:'astra'})), '$0.55–$1.20');
  assert.equal(priceRange(projection(15.01,{reviewEngine:'astra'})), '$1.10–$2.40');
  assert.equal(priceRange(projection(15,{primaryReviewEnabled:false})), '$0');
  assert.equal(priceRange(projection(15,{reviewEngine:'gemini'})), '$0.001–$0.02');
});
