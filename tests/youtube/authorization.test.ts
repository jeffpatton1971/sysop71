import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { makeAuthorization, callbackCode, scopes, redirectUri, submitGrant } from '../../scripts/authorize-youtube';

const client = '123-example.apps.googleusercontent.com';
test('authorization requests exact read-only scopes, offline access, and a bound PKCE challenge', () => {
  const result = makeAuthorization(client);
  const url = new URL(result.url);
  assert.equal(url.origin, 'https://accounts.google.com');
  assert.equal(url.searchParams.get('scope'), scopes.join(' '));
  assert.equal(url.searchParams.get('include_granted_scopes'), 'false');
  assert.equal(url.searchParams.get('access_type'), 'offline');
  assert.equal(url.searchParams.get('redirect_uri'), redirectUri);
  assert.equal(url.searchParams.get('code_challenge'), createHash('sha256').update(result.verifier).digest('base64url'));
  assert.notEqual(result.state, makeAuthorization(client).state);
  assert.ok(!result.url.includes(result.verifier));
});

for (const ref of [undefined, 'review-branch']) test(`authorization dispatches on ${ref || 'main'} and cleans up after completion`, async () => {
  const calls: string[][] = [];
  await submitGrant(client, 'test-code', 'test-verifier', ref, async args => {
    calls.push(args);
    if (args[0] === 'workflow') return { status: 0, output: 'https://github.com/jeffpatton1971/sysop71/actions/runs/123' };
    if (args[0] === 'run') return { status: 0, output: JSON.stringify({ status: 'completed', conclusion: 'success' }) };
    return { status: 0, output: '' };
  });
  const dispatch = calls.find(args => args[0] === 'workflow')!;
  assert.equal(dispatch[dispatch.indexOf('--ref') + 1], ref || 'main');
  assert.deepEqual(calls.at(-1)?.slice(0, 3), ['secret', 'delete', 'YT_OAUTH_GRANT']);
});

test('authorization preserves the temporary grant when dispatch completion cannot be confirmed', async () => {
  const calls: string[][] = [];
  await assert.rejects(submitGrant(client, 'test-code', 'test-verifier', 'main', async args => {
    calls.push(args); return { status: 0, output: '' };
  }), /run ID was not returned/);
  assert.ok(!calls.some(args => args[0] === 'secret' && args[1] === 'delete'));
});

test('authorization removes a spent temporary grant after a terminal workflow failure', async () => {
  const calls: string[][] = [];
  await assert.rejects(submitGrant(client, 'test-code', 'test-verifier', 'main', async args => {
    calls.push(args);
    if (args[0] === 'workflow') return { status: 0, output: 'https://github.com/jeffpatton1971/sysop71/actions/runs/123' };
    if (args[0] === 'run') return { status: 0, output: JSON.stringify({ status: 'completed', conclusion: 'failure' }) };
    return { status: 0, output: '' };
  }), /ended with failure/);
  assert.deepEqual(calls.at(-1)?.slice(0, 3), ['secret', 'delete', 'YT_OAUTH_GRANT']);
});
test('only a callback bound to this sign-in can supply the code', () => {
  const { state } = makeAuthorization(client);
  assert.equal(callbackCode(new URL(`http://localhost/?state=${state}&code=example`), state), 'example');
  assert.throws(() => callbackCode(new URL('http://localhost/?state=other&code=example'), state));
  assert.throws(() => callbackCode(new URL(`http://localhost/?state=${state}&error=access_denied`), state));
  assert.throws(() => callbackCode(new URL(`http://localhost/?state=${state}&code=a&code=b`), state));
  assert.throws(() => callbackCode(new URL(`http://localhost/?state=${state}`), state));
});
