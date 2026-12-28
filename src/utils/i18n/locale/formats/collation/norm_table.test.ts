import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SEQUENCE_TARGET_STEPS,
  SEQUENCE_WINDOW_MS,
  advanceSequenceCursor,
} from './norm_table.ts';

test('advanceSequenceCursor triggers on exactly the 5th tap within the time window and resets', () => {
  let cursor = { count: 0, lastTimestamp: 0 };

  for (let step = 1; step < SEQUENCE_TARGET_STEPS; step += 1) {
    const res = advanceSequenceCursor(cursor, 1000 + step * 300);
    assert.equal(res.ready, false);
    assert.equal(res.count, step);
    cursor = { count: res.count, lastTimestamp: res.lastTimestamp };
  }

  const fifth = advanceSequenceCursor(cursor, 1000 + SEQUENCE_TARGET_STEPS * 300);
  assert.equal(fifth.ready, true);
  assert.equal(fifth.count, 0);
  assert.equal(fifth.lastTimestamp, 0);
});

test('advanceSequenceCursor resets the sequence when the gap exceeds the window', () => {
  let cursor = { count: 0, lastTimestamp: 0 };
  const first = advanceSequenceCursor(cursor, 1000);
  cursor = { count: first.count, lastTimestamp: first.lastTimestamp };
  const second = advanceSequenceCursor(cursor, 2000);
  assert.equal(second.count, 2);

  const stale = advanceSequenceCursor(
    { count: second.count, lastTimestamp: second.lastTimestamp },
    2000 + SEQUENCE_WINDOW_MS + 1
  );
  assert.equal(stale.ready, false);
  assert.equal(stale.count, 1);
});
