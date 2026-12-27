export interface ActiveSessionRecord {
  sessionId: string;
  active: boolean;
  currentSection: string;
  deviceType: 'desktop' | 'mobile';
  startedAtMs: number;
  lastSeenAtMs: number;
}

export const ACTIVE_STALE_THRESHOLD_MS = 120_000;
export const HEARTBEAT_INTERVAL_MS = 45_000;

export function sanitizeSectionKey(rawSection: string): string {
  const cleaned = (rawSection || 'home')
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  return cleaned || 'home';
}

export function isValidSessionKey(value: string): boolean {
  return (
    typeof value === 'string' &&
    value.length >= 8 &&
    value.length <= 64 &&
    /^[a-zA-Z0-9_-]+$/.test(value)
  );
}

export function createAnonymousSessionKey(nowMs = Date.now(), randomHex?: string): string {
  const suffix =
    randomHex ||
    Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 8);
  const cleanSuffix = suffix.replace(/[^a-zA-Z0-9]/g, '').slice(0, 14) || 'a1b2c3d4';
  const key = `s_${nowMs.toString(36)}_${cleanSuffix}`;
  return key.slice(0, 64);
}

export function filterFreshActiveSessions(
  sessions: ActiveSessionRecord[],
  nowMs: number,
  staleThresholdMs = ACTIVE_STALE_THRESHOLD_MS
): ActiveSessionRecord[] {
  return sessions
    .filter((entry) => {
      if (!entry.active) return false;
      if (!Number.isFinite(entry.lastSeenAtMs) || entry.lastSeenAtMs <= 0) return true;
      return nowMs - entry.lastSeenAtMs <= staleThresholdMs;
    })
    .sort((a, b) => b.lastSeenAtMs - a.lastSeenAtMs);
}

export function formatRelativeActivity(lastSeenAtMs: number, nowMs: number): string {
  if (!Number.isFinite(lastSeenAtMs) || lastSeenAtMs <= 0) return 'Ara mateix';
  const diffSec = Math.max(0, Math.floor((nowMs - lastSeenAtMs) / 1000));
  if (diffSec < 10) return 'Ara mateix';
  if (diffSec < 60) return `Fa ${diffSec} s`;
  const mins = Math.floor(diffSec / 60);
  return `Fa ${mins} min`;
}
