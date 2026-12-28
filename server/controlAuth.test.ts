import test from 'node:test';
import assert from 'node:assert/strict';
import { createControlAuthService } from './controlAuth.ts';

test('first-run setup claims passcode once via scrypt, rejects weak keys, and locks re-setup', () => {
  let envKey: string | undefined = undefined;
  const auth = createControlAuthService({
    getEnvAccessKey: () => envKey,
  });

  assert.deepEqual(auth.getStatus(), { configured: false, source: 'unconfigured' });

  const tooShort = auth.setupInitialPasscode('short');
  assert.equal(tooShort.ok, false);
  if (!tooShort.ok) assert.equal(tooShort.status, 400);

  const unlockBeforeSetup = auth.verifyAndIssueToken('MyStrongKey123', '127.0.0.1');
  assert.equal(unlockBeforeSetup.ok, false);
  if (!unlockBeforeSetup.ok) assert.equal(unlockBeforeSetup.status, 409);

  const setup = auth.setupInitialPasscode('MyStrongKey123');
  assert.equal(setup.ok, true);
  if (setup.ok) {
    assert.equal(setup.source, 'claimed');
    const verified = auth.verifyBearerHeader(`Bearer ${setup.token}`);
    assert.equal(verified.valid, true);
  }

  assert.deepEqual(auth.getStatus(), { configured: true, source: 'claimed' });

  // Second setup attempt must be locked
  const secondSetup = auth.setupInitialPasscode('AnotherStrongKey999');
  assert.equal(secondSetup.ok, false);
  if (!secondSetup.ok) assert.equal(secondSetup.status, 409);

  // Unlock works with claimed key and fails with wrong key
  const goodUnlock = auth.verifyAndIssueToken('MyStrongKey123', '127.0.0.1');
  assert.equal(goodUnlock.ok, true);

  const badUnlock = auth.verifyAndIssueToken('WrongKey999', '127.0.0.1');
  assert.equal(badUnlock.ok, false);
  if (!badUnlock.ok) assert.equal(badUnlock.status, 401);

  // Configured env secret always overrides claimed fallback
  envKey = 'EnvOverrideSecret!2026';
  assert.deepEqual(auth.getStatus(), { configured: true, source: 'env' });

  const oldClaimedRejected = auth.verifyAndIssueToken('MyStrongKey123', '127.0.0.1');
  assert.equal(oldClaimedRejected.ok, false);
  if (!oldClaimedRejected.ok) assert.equal(oldClaimedRejected.status, 401);

  const envAccepted = auth.verifyAndIssueToken('EnvOverrideSecret!2026', '127.0.0.1');
  assert.equal(envAccepted.ok, true);
  if (envAccepted.ok) assert.equal(envAccepted.source, 'env');
});

test('verifyBearerHeader rejects tampered, expired, and revoked tokens', () => {
  let currentMs = 1_700_000_000_000;
  const auth = createControlAuthService({
    getEnvAccessKey: () => 'ServerSecretKey!42',
    now: () => currentMs,
    tokenTtlMs: 60_000,
  });

  const login = auth.verifyAndIssueToken('ServerSecretKey!42', '10.0.0.1');
  assert.equal(login.ok, true);
  if (!login.ok) return;

  assert.equal(auth.verifyBearerHeader(undefined).valid, false);
  assert.equal(auth.verifyBearerHeader('Bearer invalid').valid, false);
  assert.equal(auth.verifyBearerHeader(`Bearer ${login.token}tampered`).valid, false);
  assert.equal(auth.verifyBearerHeader(`Bearer ${login.token}`).valid, true);

  // Revocation invalidates immediately
  assert.equal(auth.revokeBearerHeader(`Bearer ${login.token}`), true);
  assert.equal(auth.verifyBearerHeader(`Bearer ${login.token}`).valid, false);

  // Expiry check
  const fresh = auth.verifyAndIssueToken('ServerSecretKey!42', '10.0.0.1');
  assert.equal(fresh.ok, true);
  if (!fresh.ok) return;
  currentMs += 61_000;
  assert.equal(auth.verifyBearerHeader(`Bearer ${fresh.token}`).valid, false);
});

test('rate limiter blocks brute-force guesses after maxAttempts', () => {
  let currentMs = 1_700_000_000_000;
  const auth = createControlAuthService({
    getEnvAccessKey: () => 'TopSecretPasscode99',
    now: () => currentMs,
    maxAttempts: 3,
    windowMs: 60_000,
  });

  for (let i = 0; i < 3; i += 1) {
    const res = auth.verifyAndIssueToken(`guess-${i}`, '203.0.113.5');
    assert.equal(res.ok, false);
    if (!res.ok) assert.equal(res.status, 401);
  }

  const blocked = auth.verifyAndIssueToken('TopSecretPasscode99', '203.0.113.5');
  assert.equal(blocked.ok, false);
  if (!blocked.ok) {
    assert.equal(blocked.status, 429);
    assert.ok((blocked.retryAfterSec ?? 0) > 0);
  }

  // Different IP is unaffected
  const otherClient = auth.verifyAndIssueToken('TopSecretPasscode99', '203.0.113.99');
  assert.equal(otherClient.ok, true);

  // After window expires, blocked IP can authenticate again
  currentMs += 61_000;
  const recovered = auth.verifyAndIssueToken('TopSecretPasscode99', '203.0.113.5');
  assert.equal(recovered.ok, true);
});
