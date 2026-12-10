import assert from 'node:assert/strict';
import test from 'node:test';
import {canRetryJob, generationRequestSignal, reviewProgress, stepStates} from '../public/generation-steps.js';

test('offers job retries only for explicitly zero secondary allowance', () => {
  assert.equal(canRetryJob({retryable:true,secondaryBudgetUsd:0}),true);
  assert.equal(canRetryJob({retryable:false,secondaryBudgetUsd:0}),false);
  for (const budget of [undefined,null,0.02,1,'0']) {
    assert.equal(canRetryJob({retryable:true,secondaryBudgetUsd:budget}),false);
  }
});

test('shows reported progress without marking optional or interrupted reviews complete', () => {
  const done = new Set();
  const states = (status, stage) => stepStates({status, stage}, done);
  assert.deepEqual(states('queued'), Array(4).fill('unconfirmed'));
  assert.equal(states('processing','Preparing the performance video')[0], 'current');
  assert.equal(states('processing','Detecting guitar notes with Basic Pitch')[1], 'current');
  assert.deepEqual(states('processing','Gemini Decisions 1 · 13 of 479 note groups'),
    ['complete','complete','current','unconfirmed']);
  assert.deepEqual(states('failed'), ['complete','complete','unconfirmed','unconfirmed']);
  assert.deepEqual(states('processing','Preparing the score and downloads'),
    ['complete','complete','unconfirmed','current']);
});

test('retains counts for legacy reviews under fingerings with four steps', () => {
  const done = new Set();
  const stage = 'GLM 5.3 Flash · 2 of 8 second reviews';
  assert.deepEqual(reviewProgress(stage), {phase:'Finishing previous review', label:'Previous review',
    count:'2 of 8 reviews', done:2, total:8, metered:true});
  stepStates({status:'processing',stage:'Gemini Decisions 1 · 6 of 6 note groups'},done);
  assert.deepEqual(stepStates({status:'processing',stage},done), ['complete','complete','current','unconfirmed']);
  assert.equal(stepStates({status:'failed'},done)[2],'unconfirmed');
  stepStates({status:'processing',stage:'GLM 5.3 Flash · 8 of 8 second reviews'},done);
  assert.deepEqual(stepStates({status:'ready'},done), ['complete','complete','complete','current']);
});

test('shows only the single disabled review from admission through export', () => {
  for (const status of ['queued','processing','ready','failed']) {
    const job = {status,stage:'Preparing the score and downloads',secondaryBudgetUsd:0};
    const states = stepStates({...job,primaryReviewEnabled:false},new Set());
    assert.equal(states.length,4);
    assert.equal(states[2],'skipped');
    assert.equal(stepStates(job,new Set())[2],'unconfirmed');
  }
});

test('private job reads stop on navigation or deadline, including a pending body', async () => {
  const controller = new AbortController();
  const navigation = generationRequestSignal(controller.signal);
  controller.abort();
  assert.equal(navigation.aborted,true);
  const deadline = generationRequestSignal(undefined, 5);
  await new Promise(resolve => setTimeout(resolve, 20));
  assert.equal(deadline.reason.name,'TimeoutError');
});
