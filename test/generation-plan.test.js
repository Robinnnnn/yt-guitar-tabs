import test from 'node:test';
import assert from 'node:assert/strict';
import {plannedInput, reviewSelection} from '../public/generation-plan.js';

const source = {videoId:'janKkHWiP38', startSeconds:0, mode:'full'};
const both = {primary:true,secondary:true,mode:'full',cap:''};
const build = (choices, draft = {}) => plannedInput(source, choices, draft, () => 1.25);

test('each optional stage contributes only its selected terms', () => {
  assert.deepEqual(build(both), {...source,primaryReviewEnabled:true,secondaryReviewMode:'full',secondaryBudgetUsd:1.25});
  assert.equal(build({...both,secondary:false}).secondaryBudgetUsd,0);
  assert.deepEqual(build({...both,primary:false}), {...source,primaryReviewEnabled:false,secondaryReviewMode:'full',secondaryBudgetUsd:0});
  assert.equal(build({...both,mode:'sampled',cap:'0.08'}).secondaryBudgetUsd,.08);
});

test('OAuth, repricing and retry preserve the original exact request signature', () => {
  const sent = {...source,primaryReviewEnabled:true,secondaryReviewMode:'full',secondaryBudgetUsd:1.7};
  const draft = {signature:JSON.stringify(sent),signatureSelection:both};
  assert.equal(JSON.stringify(build(both,draft)),draft.signature);
  assert.notEqual(JSON.stringify(build({...both,secondary:false},draft)),draft.signature);
  assert.equal(build({...both,cap:'0.08'},draft).secondaryBudgetUsd,.08);
});

test('old stored choices, including requests predating both review controls, replay unchanged', () => {
  for (const legacy of [source, {...source,secondaryReviewMode:'sampled',secondaryBudgetUsd:.015}, {...source,secondaryReviewMode:'full',secondaryBudgetUsd:0}]) {
    const signature=JSON.stringify(legacy);
    assert.equal(JSON.stringify(build(reviewSelection(legacy),{signature})),signature);
  }
});
