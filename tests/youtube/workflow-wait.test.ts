import test from 'node:test';
import assert from 'node:assert/strict';
import { waitForCollection } from '../../scripts/youtube-workflow-wait';

test('collection keeps waiting through transient status errors and queued/running states', async () => {
  let calls = 0;
  await waitForCollection(async () => {
    calls++;
    if (calls === 1 || calls === 3) throw new Error('temporary GitHub error');
    return { status: calls === 2 ? 'queued' : calls === 4 ? 'in_progress' : 'completed', conclusion: calls === 5 ? 'success' : null };
  }, async () => {});
  assert.equal(calls, 5);
});

test('collection distinguishes a failed workflow from a temporary status error', async () => {
  await assert.rejects(waitForCollection(async () => ({ status: 'completed', conclusion: 'failure' })), /ended with failure/);
});

test('collection stops after repeated status failures or the waiting deadline', async () => {
  let calls = 0;
  await assert.rejects(waitForCollection(async () => { calls++; throw new Error('unavailable'); }, async () => {}), /five attempts/);
  assert.equal(calls, 5);
  let time = 0;
  await assert.rejects(waitForCollection(async () => ({ status: 'in_progress', conclusion: null }), async () => { time += 10; }, () => time, 20), /timed out/);
});
