import assert from 'node:assert/strict';
import test from 'node:test';
import {generationRequestSignal, stepStates} from '../public/generation-steps.js';

test('shows reported progress without marking optional or interrupted reviews complete', () => {
  const done = new Set();
  const states = (status, stage) => stepStates({status, stage}, done);
  assert.deepEqual(states('queued'), Array(5).fill('unconfirmed'));
  assert.equal(states('processing','Preparing the performance video')[0], 'current');
  assert.equal(states('processing','Detecting guitar notes with Basic Pitch')[1], 'current');
  assert.deepEqual(states('processing','Gemini Decisions 1 · 13 of 479 note groups'),
    ['complete','complete','current','unconfirmed','unconfirmed']);
  assert.deepEqual(states('failed'), ['complete','complete','unconfirmed','unconfirmed','unconfirmed']);
  assert.deepEqual(states('processing','Preparing the score and downloads'),
    ['complete','complete','unconfirmed','unconfirmed','current']);
});

test('remembers a completed review and leaves an unconfirmed second review open', () => {
  const done = new Set();
  stepStates({status:'processing',stage:'Gemini Decisions 1 · 6 of 6 note groups'}, done);
  assert.deepEqual(stepStates({status:'processing',stage:'GLM 5.3 Flash · 2 of 8 second reviews'}, done),
    ['complete','complete','complete','current','unconfirmed']);
  assert.deepEqual(stepStates({status:'ready'}, done),
    ['complete','complete','complete','unconfirmed','current']);
});

test('marks explicitly disabled reviews skipped from admission through export', () => {
  for (const status of ['queued','processing','ready','failed']) {
    const job = {status,stage:'Preparing the score and downloads'};
    assert.deepEqual(stepStates({...job,primaryReviewEnabled:false}, new Set()).slice(2,4), ['skipped','skipped']);
    assert.deepEqual(stepStates({...job,secondaryBudgetUsd:0}, new Set()).slice(2,4), ['unconfirmed','skipped']);
  }
});

test('a fresh visit during second review confirms the primary pass', () => {
  assert.deepEqual(stepStates({status:'processing',stage:'GLM 5.3 Flash · 0 of 5 second reviews'}, new Set()),
    ['complete','complete','complete','current','unconfirmed']);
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
