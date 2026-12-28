import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDocFromServer,
  getFirestore,
  limit,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../../../../../../firebase-applet-config.json';
import {
  HEARTBEAT_INTERVAL_MS,
  createAnonymousSessionKey,
  sanitizeSectionKey,
  type ActiveSessionRecord,
} from './presence_rules';

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

export interface SiteMetricSnapshot {
  totalVisits: number;
  uniqueVisitors: number;
  updatedAtMs: number;
}

const SESSION_COUNTED_KEY = 'ushop_session_counted_v1';
const UNIQUE_VISITOR_KEY = 'ushop_unique_visitor_v1';
const ACTIVE_SESSION_STORAGE_KEY = 'ushop_active_sid_v1';

function readTimestampMs(value: unknown): number {
  if (value instanceof Timestamp) return value.toMillis();
  if (value && typeof value === 'object' && 'toMillis' in value && typeof (value as { toMillis: () => number }).toMillis === 'function') {
    return (value as { toMillis: () => number }).toMillis();
  }
  return 0;
}

function getOrCreateTabSessionId(): string {
  try {
    const existing = window.sessionStorage.getItem(ACTIVE_SESSION_STORAGE_KEY);
    if (existing && existing.length >= 8 && existing.length <= 64 && /^[a-zA-Z0-9_-]+$/.test(existing)) {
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

  const metricPath = 'site_metrics/global';
  const metricRef = doc(db, 'site_metrics', 'global');

  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(metricRef);
      if (!snap.exists()) {
        tx.set(metricRef, {
          totalVisits: 1,
          uniqueVisitors: 1,
          updatedAt: serverTimestamp(),
        });
      } else {
        const data = snap.data();
        const prevTotal = typeof data.totalVisits === 'number' ? data.totalVisits : 0;
        const prevUnique = typeof data.uniqueVisitors === 'number' ? data.uniqueVisitors : 0;
        tx.update(metricRef, {
          totalVisits: prevTotal + 1,
          uniqueVisitors: prevUnique + (isFirstTimeBrowser ? 1 : 0),
          updatedAt: serverTimestamp(),
        });
      }
    });

    try {
      window.sessionStorage.setItem(SESSION_COUNTED_KEY, '1');
      if (isFirstTimeBrowser) {
        window.localStorage.setItem(UNIQUE_VISITOR_KEY, '1');
      }
    } catch {
      // Ignore storage write errors in restricted frames
    }
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.WRITE, metricPath);
    } catch {
      // Non-fatal for storefront browsing
    }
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
  let initialized = false;
  let stopped = false;
  let registerInFlight: Promise<void> | null = null;

  const sessionPath = `active_sessions/${sessionId}`;
  const sessionRef = doc(db, 'active_sessions', sessionId);

  const registerSession = async () => {
    if (stopped) return;
    if (registerInFlight) return registerInFlight;

    registerInFlight = (async () => {
      try {
        await runTransaction(db, async (tx) => {
          const snap = await tx.get(sessionRef);
          if (!snap.exists()) {
            tx.set(sessionRef, {
              sessionId,
              active: true,
              currentSection,
              deviceType,
              startedAt: serverTimestamp(),
              lastSeenAt: serverTimestamp(),
            });
          } else {
            tx.update(sessionRef, {
              active: true,
              currentSection,
              lastSeenAt: serverTimestamp(),
            });
          }
        });
        initialized = true;
      } catch (error) {
        try {
          handleFirestoreError(error, OperationType.WRITE, sessionPath);
        } catch {
          // Non-fatal for storefront browsing
        }
      } finally {
        registerInFlight = null;
      }
    })();

    return registerInFlight;
  };

  const sendHeartbeat = async (activeState = true) => {
    if (stopped && activeState) return;
    if (!initialized) {
      if (activeState) await registerSession();
      return;
    }
    try {
      await updateDoc(sessionRef, {
        active: activeState,
        currentSection,
        lastSeenAt: serverTimestamp(),
      });
    } catch {
      // Re-create or re-sync session doc if it was removed
      if (activeState && !stopped) {
        initialized = false;
        await registerSession();
      }
    }
  };

  void recordSiteVisitOnce();
  void registerSession();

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
    void deleteDoc(sessionRef).catch(() => {
      // Ignore network cancellation on unload
    });
  };

  document.addEventListener('visibilitychange', handleVisibilityChange);
  window.addEventListener('pagehide', handlePageExit);

  return {
    sessionId,
    updateSection: (nextSection: string) => {
      const normalized = sanitizeSectionKey(nextSection);
      if (normalized === currentSection) return;
      currentSection = normalized;
      if (initialized && !stopped) {
        void sendHeartbeat(true);
      }
    },
    stop: () => {
      stopped = true;
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', handlePageExit);
      void deleteDoc(sessionRef).catch(() => {});
    },
  };
}

export function subscribeControlRoomMetrics(callbacks: {
  onMetric: (metric: SiteMetricSnapshot) => void;
  onSessions: (sessions: ActiveSessionRecord[]) => void;
  onError: (message: string) => void;
}): () => void {
  const metricPath = 'site_metrics/global';
  const sessionsPath = 'active_sessions';

  const unsubMetric = onSnapshot(
    doc(db, 'site_metrics', 'global'),
    (snap) => {
      if (!snap.exists()) {
        callbacks.onMetric({ totalVisits: 0, uniqueVisitors: 0, updatedAtMs: 0 });
        return;
      }
      const data = snap.data();
      callbacks.onMetric({
        totalVisits: typeof data.totalVisits === 'number' ? data.totalVisits : 0,
        uniqueVisitors: typeof data.uniqueVisitors === 'number' ? data.uniqueVisitors : 0,
        updatedAtMs: readTimestampMs(data.updatedAt),
      });
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, metricPath);
      } catch (err) {
        callbacks.onError(err instanceof Error ? err.message : 'Error carregant visites.');
      }
    }
  );

  const activeQuery = query(
    collection(db, sessionsPath),
    where('active', '==', true),
    limit(200)
  );

  const unsubSessions = onSnapshot(
    activeQuery,
    (snapshot) => {
      const rows: ActiveSessionRecord[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          sessionId: typeof d.sessionId === 'string' ? d.sessionId : docSnap.id,
          active: Boolean(d.active),
          currentSection: typeof d.currentSection === 'string' ? d.currentSection : 'home',
          deviceType: d.deviceType === 'mobile' ? 'mobile' : 'desktop',
          startedAtMs: readTimestampMs(d.startedAt),
          lastSeenAtMs: readTimestampMs(d.lastSeenAt),
        };
      });
      callbacks.onSessions(rows);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, sessionsPath);
      } catch (err) {
        callbacks.onError(err instanceof Error ? err.message : 'Error carregant sessions actives.');
      }
    }
  );

  return () => {
    unsubMetric();
    unsubSessions();
  };
}
