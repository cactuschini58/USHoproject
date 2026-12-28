import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveServerFirebaseApiKey } from './firebaseStore.ts';

test('resolveServerFirebaseApiKey ignores invalid/placeholder env values and falls back to file key', () => {
  const validFileKey = 'AIza' + 'a'.repeat(35);
  const validEnvKey = 'AIza' + 'b'.repeat(35);

  assert.equal(resolveServerFirebaseApiKey(undefined, validFileKey), validFileKey);
  assert.equal(resolveServerFirebaseApiKey('', validFileKey), validFileKey);
  assert.equal(
    resolveServerFirebaseApiKey('placeholder-non-firebase-value-of-length-53-123456789', validFileKey),
    validFileKey
  );
  assert.equal(resolveServerFirebaseApiKey(validEnvKey, validFileKey), validEnvKey);
  assert.equal(resolveServerFirebaseApiKey('invalid', undefined), null);
});
