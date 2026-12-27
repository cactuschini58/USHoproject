import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ACTIVE_STALE_THRESHOLD_MS,
  createAnonymousSessionKey,
  filterFreshActiveSessions,
  formatRelativeActivity,
  isValidSessionKey,
  sanitizeSectionKey,
  type ActiveSessionRecord,
} from './presence_rules';

test('sanitizeSectionKey produces schema-compliant lowercase keys', () => {
  assert.equal(sanitizeSectionKey('Bottoms & Denim'), 'bottoms-denim');
  assert.equal(sanitizeSectionKey(''), 'home');
  assert.equal(sanitizeSectionKey('outerwear'), 'outerwear');
  assert.ok(sanitizeSectionKey('a'.repeat(80)).length <= 40);
});

test('createAnonymousSessionKey creates valid session keys matching Firestore regex', () => {
  const key = createAnonymousSessionKey(1700000000000, 'abc123def456');
  assert.equal(isValidSessionKey(key), true);
  assert.equal(isValidSessionKey('short'), false);
  assert.equal(isValidSessionKey('invalid space key'), false);
});

test('filterFreshActiveSessions keeps only active non-stale sessions sorted newest first', () => {
  const now = 1_700_000_200_000;
  const rows: ActiveSessionRecord[] = [
    {
      sessionId: 's_old_111111',
      active: true,
      currentSection: 'home',
      deviceType: 'desktop',
      startedAtMs: now - 300_000,
      lastSeenAtMs: now - ACTIVE_STALE_THRESHOLD_MS - 5000,
    },
    {
      sessionId: 's_closed_2222',
      active: false,
      currentSection: 'outerwear',
      deviceType: 'mobile',
      startedAtMs: now - 20_000,
      lastSeenAtMs: now - 5_000,
    },
    {
      sessionId: 's_live_333333',
      active: true,
      currentSection: 'accessories',
      deviceType: 'mobile',
      startedAtMs: now - 40_000,
      lastSeenAtMs: now - 15_000,
    },
    {
      sessionId: 's_live_444444',
      active: true,
      currentSection: 'home',
      deviceType: 'desktop',
      startedAtMs: now - 10_000,
      lastSeenAtMs: now - 2_000,
    },
  ];

  const fresh = filterFreshActiveSessions(rows, now);
  assert.equal(fresh.length, 2);
  assert.equal(fresh[0].sessionId, 's_live_444444');
  assert.equal(fresh[1].sessionId, 's_live_333333');
});

test('formatRelativeActivity formats seconds and minutes cleanly', () => {
  const now = 1_700_000_000_000;
  assert.equal(formatRelativeActivity(now - 3000, now), 'Ara mateix');
  assert.equal(formatRelativeActivity(now - 24000, now), 'Fa 24 s');
  assert.equal(formatRelativeActivity(now - 90000, now), 'Fa 1 min');
});
