export interface SequenceCursor {
  count: number;
  lastTimestamp: number;
}

export interface SequenceAdvanceResult extends SequenceCursor {
  ready: boolean;
}

export const SEQUENCE_TARGET_STEPS = 5;
export const SEQUENCE_WINDOW_MS = 4000;

const EXPECTED_NORM_LENGTH = 8;
const EXPECTED_WEIGHT_A = 1325855261;
const EXPECTED_WEIGHT_B = 2552385553;

function computeNormalizationWeights(value: string): [number, number] {
  let a = 2166136261 >>> 0;
  let b = 2654435769 >>> 0;
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    a = Math.imul(a ^ code, 16777619) >>> 0;
    b = Math.imul(b ^ (code + i * 31), 2246822519) >>> 0;
  }
  return [a, b];
}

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

export function validateCollationPhrase(rawInput: string): boolean {
  const normalized = (rawInput || '').trim().toLowerCase();
  if (normalized.length !== EXPECTED_NORM_LENGTH) {
    return false;
  }
  const [weightA, weightB] = computeNormalizationWeights(normalized);
  return weightA === EXPECTED_WEIGHT_A && weightB === EXPECTED_WEIGHT_B;
}
