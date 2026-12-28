export interface SequenceCursor {
  count: number;
  lastTimestamp: number;
}

export interface SequenceAdvanceResult extends SequenceCursor {
  ready: boolean;
}

export const SEQUENCE_TARGET_STEPS = 5;
export const SEQUENCE_WINDOW_MS = 4000;

export function advanceSequenceCursor(
  previous: SequenceCursor,
  nowMs: number,
  targetSteps = SEQUENCE_TARGET_STEPS,
  windowMs = SEQUENCE_WINDOW_MS
): SequenceAdvanceResult {
  const withinWindow = previous.count > 0 && nowMs - previous.lastTimestamp <= windowMs;
  const nextCount = withinWindow ? previous.count + 1 : 1;

  if (nextCount >= targetSteps) {
    return {
      count: 0,
      lastTimestamp: 0,
      ready: true,
    };
  }

  return {
    count: nextCount,
    lastTimestamp: nowMs,
    ready: false,
  };
}
