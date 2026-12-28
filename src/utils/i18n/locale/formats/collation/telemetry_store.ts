import {
  HEARTBEAT_INTERVAL_MS,
  createAnonymousSessionKey,
  sanitizeSectionKey,
  type ActiveSessionRecord,
} from './presence_rules';

export interface SiteMetricSnapshot {
  totalVisits: number;
  uniqueVisitors: number;
  updatedAtMs: number;
}

export interface ControlAuthStatusResponse {
  configured: boolean;
  source: 'env' | 'claimed' | 'unconfigured';
}

export interface ControlUnlockResult {
  ok: true;
  token: string;
  expiresAt: number;
  source: 'env' | 'claimed';
}

export interface ControlUnlockError {
  ok: false;
  status: number;
  code?: string;
  error: string;
  retryAfterSec?: number;
}

const SESSION_COUNTED_KEY = 'ushop_session_counted_v1';
const UNIQUE_VISITOR_KEY = 'ushop_unique_visitor_v1';
const ACTIVE_SESSION_STORAGE_KEY = 'ushop_active_sid_v1';
const METRICS_POLL_INTERVAL_MS = 5_000;

function getOrCreateTabSessionId(): string {
  try {
    const existing = window.sessionStorage.getItem(ACTIVE_SESSION_STORAGE_KEY);
    if (
      existing &&
      existing.length >= 8 &&
      existing.length <= 64 &&
      /^[a-zA-Z0-9_-]+$/.test(existing)
    ) {
      return existing;
    }
    const fresh = createAnonymousSessionKey();
    window.sessionStorage.setItem(ACTIVE_SESSION_STORAGE_KEY, fresh);
    return fresh;
  } catch {
    return createAnonymousSessionKey();
  }
}

function detectDeviceType(): 'desktop' | 'mobile' {
  if (typeof window === 'undefined') return 'desktop';
  return window.innerWidth < 1024 ? 'mobile' : 'desktop';
}

export async function recordSiteVisitOnce(): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    if (window.sessionStorage.getItem(SESSION_COUNTED_KEY) === '1') {
      return;
    }
  } catch {
    // Continue if storage is restricted
  }

  let isFirstTimeBrowser = false;
  try {
    isFirstTimeBrowser = window.localStorage.getItem(UNIQUE_VISITOR_KEY) !== '1';
  } catch {
    isFirstTimeBrowser = false;
  }

  try {
    const res = await fetch('/api/telemetry/visit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isFirstTimeBrowser }),
    });
    if (!res.ok) return;

    try {
      window.sessionStorage.setItem(SESSION_COUNTED_KEY, '1');
      if (isFirstTimeBrowser) {
        window.localStorage.setItem(UNIQUE_VISITOR_KEY, '1');
      }
    } catch {
      // Ignore storage write errors in restricted frames
    }
  } catch {
    // Non-fatal on static-only deployments
  }
}

export interface PresenceController {
  sessionId: string;
  updateSection: (section: string) => void;
  stop: () => void;
}

export function startVisitorPresence(initialSection: string): PresenceController {
  const sessionId = getOrCreateTabSessionId();
  const deviceType = detectDeviceType();
  let currentSection = sanitizeSectionKey(initialSection);
  let stopped = false;

  const sendHeartbeat = async (activeState = true) => {
    if (stopped && activeState) return;
    try {
      await fetch('/api/telemetry/heartbeat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId,
          currentSection,
          deviceType,
          active: activeState,
        }),
        keepalive: !activeState,
      });
    } catch {
      // Non-fatal for storefront browsing
    }
  };

  const sendLeave = () => {
    const payload = JSON.stringify({ sessionId });
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
        const blob = new Blob([payload], { type: 'application/json' });
        if (navigator.sendBeacon('/api/telemetry/leave', blob)) {
          return;
        }
      }
    } catch {
      // Fall through to keepalive fetch
    }
    void fetch('/api/telemetry/leave', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: payload,
      keepalive: true,
    }).catch(() => {});
  };

  void recordSiteVisitOnce();
  void sendHeartbeat(true);

  const intervalId = window.setInterval(() => {
    if (document.visibilityState === 'visible') {
      void sendHeartbeat(true);
    }
  }, HEARTBEAT_INTERVAL_MS);

  const handleVisibilityChange = () => {
    if (document.visibilityState === 'visible') {
      void sendHeartbeat(true);
    }
  };

  const handlePageExit = () => {
    stopped = true;
    sendLeave();
  };

  document.addEventListener('visibilitychange', handleVisibilityChange);
  window.addEventListener('pagehide', handlePageExit);

  return {
    sessionId,
    updateSection: (nextSection: string) => {
      const normalized = sanitizeSectionKey(nextSection);
      if (normalized === currentSection) return;
      currentSection = normalized;
      if (!stopped) {
        void sendHeartbeat(true);
      }
    },
    stop: () => {
      stopped = true;
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', handlePageExit);
      sendLeave();
    },
  };
}

export async function fetchControlAuthStatus(): Promise<ControlAuthStatusResponse | null> {
  try {
    const res = await fetch('/api/control/status', {
      method: 'GET',
      cache: 'no-store',
    });
    if (!res.ok) return null;
    return (await res.json()) as ControlAuthStatusResponse;
  } catch {
    return null;
  }
}

export async function setupControlPasscode(
  passcode: string
): Promise<ControlUnlockResult | ControlUnlockError> {
  try {
    const res = await fetch('/api/control/setup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ passcode }),
      cache: 'no-store',
    });
    const data = (await res.json().catch(() => ({}))) as {
      token?: string;
      expiresAt?: number;
      source?: 'env' | 'claimed';
      error?: string;
      code?: string;
    };
    if (!res.ok || !data.token) {
      return {
        ok: false,
        status: res.status,
        code: data.code,
        error: data.error || 'Could not configure access key.',
      };
    }
    return {
      ok: true,
      token: data.token,
      expiresAt: data.expiresAt ?? Date.now() + 7_200_000,
      source: data.source ?? 'claimed',
    };
  } catch {
    return {
      ok: false,
      status: 0,
      error: 'Server unavailable. Private control requires the backend server.',
    };
  }
}

export async function unlockControlRoom(
  passcode: string
): Promise<ControlUnlockResult | ControlUnlockError> {
  try {
    const res = await fetch('/api/control/unlock', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ passcode }),
      cache: 'no-store',
    });
    const data = (await res.json().catch(() => ({}))) as {
      token?: string;
      expiresAt?: number;
      source?: 'env' | 'claimed';
      error?: string;
      code?: string;
      retryAfterSec?: number;
    };
    if (!res.ok || !data.token) {
      return {
        ok: false,
        status: res.status,
        code: data.code,
        error: data.error || 'Invalid access code. Please try again.',
        retryAfterSec: data.retryAfterSec,
      };
    }
    return {
      ok: true,
      token: data.token,
      expiresAt: data.expiresAt ?? Date.now() + 7_200_000,
      source: data.source ?? 'env',
    };
  } catch {
    return {
      ok: false,
      status: 0,
      error: 'Server unavailable. Private control requires the backend server.',
    };
  }
}

export async function logoutControlRoom(authToken: string): Promise<void> {
  if (!authToken) return;
  try {
    await fetch('/api/control/logout', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${authToken}`,
      },
      cache: 'no-store',
    });
  } catch {
    // Ignore network errors on logout
  }
}

export function subscribeControlRoomMetrics(
  authToken: string,
  callbacks: {
    onMetric: (metric: SiteMetricSnapshot) => void;
    onSessions: (sessions: ActiveSessionRecord[]) => void;
    onError: (message: string) => void;
    onUnauthorized: () => void;
  }
): () => void {
  let cancelled = false;

  const poll = async () => {
    if (cancelled) return;
    try {
      const res = await fetch('/api/control/metrics', {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
        cache: 'no-store',
      });
      if (cancelled) return;

      if (res.status === 401 || res.status === 403) {
        callbacks.onUnauthorized();
        return;
      }
      if (!res.ok) {
        callbacks.onError('Error carregant dades en directe.');
        return;
      }

      const data = (await res.json()) as {
        metric?: SiteMetricSnapshot;
        sessions?: ActiveSessionRecord[];
      };

      if (data.metric) {
        callbacks.onMetric(data.metric);
      }
      if (Array.isArray(data.sessions)) {
        callbacks.onSessions(data.sessions);
      }
    } catch {
      if (!cancelled) {
        callbacks.onError('Error de connexió amb les dades en directe.');
      }
    }
  };

  void poll();
  const intervalId = window.setInterval(() => {
    void poll();
  }, METRICS_POLL_INTERVAL_MS);

  return () => {
    cancelled = true;
    window.clearInterval(intervalId);
  };
}
