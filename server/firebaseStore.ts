import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  limit,
  query,
  runTransaction,
  serverTimestamp,
  updateDoc,
  where,
  type Firestore,
} from 'firebase/firestore/lite';

export interface ServerSiteMetricSnapshot {
  totalVisits: number;
  uniqueVisitors: number;
  updatedAtMs: number;
}

export interface ServerActiveSessionRecord {
  sessionId: string;
  active: boolean;
  currentSection: string;
  deviceType: 'desktop' | 'mobile';
  startedAtMs: number;
  lastSeenAtMs: number;
}

interface FirebaseAppletConfig {
  projectId?: string;
  appId?: string;
  apiKey?: string;
  authDomain?: string;
  firestoreDatabaseId?: string;
  storageBucket?: string;
  messagingSenderId?: string;
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let cachedDb: Firestore | null | undefined;

// Fallback in-memory metrics when Firebase config is absent (e.g., offline preview)
const fallbackMetrics: ServerSiteMetricSnapshot = {
  totalVisits: 0,
  uniqueVisitors: 0,
  updatedAtMs: 0,
};
const fallbackSessions = new Map<string, ServerActiveSessionRecord>();

const FIREBASE_WEB_API_KEY_RE = /^AIza[0-9A-Za-z_-]{35}$/;

export function resolveServerFirebaseApiKey(
  envApiKey: string | undefined,
  fileApiKey: string | undefined
): string | null {
  const trimmedEnv = typeof envApiKey === 'string' ? envApiKey.trim() : '';
  if (FIREBASE_WEB_API_KEY_RE.test(trimmedEnv)) {
    return trimmedEnv;
  }
  const trimmedFile = typeof fileApiKey === 'string' ? fileApiKey.trim() : '';
  return trimmedFile.length > 0 ? trimmedFile : null;
}

function loadServerFirebaseConfig(): FirebaseAppletConfig | null {
  const configPath = path.resolve(__dirname, '../firebase-applet-config.json');
  let fileConfig: FirebaseAppletConfig = {};

  if (fs.existsSync(configPath)) {
    try {
      const raw = JSON.parse(fs.readFileSync(configPath, 'utf8')) as FirebaseAppletConfig;
      if (raw && typeof raw === 'object') {
        fileConfig = raw;
      }
    } catch {
      fileConfig = {};
    }
  }

  // Only allow server-side env override if it is a valid Firebase Web API key (AIza...)
  const apiKey = resolveServerFirebaseApiKey(process.env.FIREBASE_API_KEY, fileConfig.apiKey);
  const projectId = process.env.FIREBASE_PROJECT_ID?.trim() || fileConfig.projectId?.trim();
  const appId = process.env.FIREBASE_APP_ID?.trim() || fileConfig.appId?.trim();

  if (!apiKey || !projectId || !appId) {
    return null;
  }

  return {
    apiKey,
    projectId,
    appId,
    authDomain: process.env.FIREBASE_AUTH_DOMAIN?.trim() || fileConfig.authDomain,
    storageBucket: process.env.FIREBASE_STORAGE_BUCKET?.trim() || fileConfig.storageBucket,
    messagingSenderId:
      process.env.FIREBASE_MESSAGING_SENDER_ID?.trim() || fileConfig.messagingSenderId,
    firestoreDatabaseId:
      process.env.FIREBASE_FIRESTORE_DATABASE_ID?.trim() || fileConfig.firestoreDatabaseId,
  };
}

function getServerDb(): Firestore | null {
  if (cachedDb !== undefined) return cachedDb;

  const config = loadServerFirebaseConfig();
  if (!config) {
    cachedDb = null;
    return null;
  }

  try {
    const app = getApps().length > 0 ? getApp() : initializeApp(config);
    cachedDb = config.firestoreDatabaseId
      ? getFirestore(app, config.firestoreDatabaseId)
      : getFirestore(app);
    return cachedDb;
  } catch {
    cachedDb = null;
    return null;
  }
}

function readTimestampMs(value: unknown): number {
  if (value instanceof Timestamp) return value.toMillis();
  if (
    value &&
    typeof value === 'object' &&
    'toMillis' in value &&
    typeof (value as { toMillis: () => number }).toMillis === 'function'
  ) {
    return (value as { toMillis: () => number }).toMillis();
  }
  return 0;
}

export function isValidServerSessionId(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length >= 8 &&
    value.length <= 64 &&
    /^[a-zA-Z0-9_-]+$/.test(value)
  );
}

export function sanitizeServerSection(raw: unknown): string {
  const str = typeof raw === 'string' ? raw : 'home';
  const cleaned = str
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  return cleaned || 'home';
}

export function normalizeServerDeviceType(raw: unknown): 'desktop' | 'mobile' {
  return raw === 'mobile' ? 'mobile' : 'desktop';
}

export async function recordServerVisit(isFirstTimeBrowser: boolean): Promise<void> {
  const db = getServerDb();
  if (!db) {
    fallbackMetrics.totalVisits += 1;
    if (isFirstTimeBrowser) fallbackMetrics.uniqueVisitors += 1;
    fallbackMetrics.updatedAtMs = Date.now();
    return;
  }

  const metricRef = doc(db, 'site_metrics', 'global');
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(metricRef);
    if (!snap.exists()) {
      tx.set(metricRef, {
        totalVisits: 1,
        uniqueVisitors: isFirstTimeBrowser ? 1 : 0,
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
}

export async function upsertServerSession(params: {
  sessionId: string;
  currentSection: string;
  deviceType: 'desktop' | 'mobile';
  active: boolean;
}): Promise<void> {
  const { sessionId, currentSection, deviceType, active } = params;
  const db = getServerDb();
  const nowMs = Date.now();

  if (!db) {
    const existing = fallbackSessions.get(sessionId);
    fallbackSessions.set(sessionId, {
      sessionId,
      active,
      currentSection,
      deviceType: existing?.deviceType ?? deviceType,
      startedAtMs: existing?.startedAtMs ?? nowMs,
      lastSeenAtMs: nowMs,
    });
    return;
  }

  const sessionRef = doc(db, 'active_sessions', sessionId);
  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(sessionRef);
      if (!snap.exists()) {
        if (!active) return;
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
          active,
          currentSection,
          lastSeenAt: serverTimestamp(),
        });
      }
    });
  } catch {
    // Fallback direct update if transaction conflicted
    try {
      await updateDoc(sessionRef, {
        active,
        currentSection,
        lastSeenAt: serverTimestamp(),
      });
    } catch {
      // Non-fatal for storefront browsing
    }
  }
}

export async function removeServerSession(sessionId: string): Promise<void> {
  const db = getServerDb();
  if (!db) {
    fallbackSessions.delete(sessionId);
    return;
  }

  const sessionRef = doc(db, 'active_sessions', sessionId);
  try {
    await deleteDoc(sessionRef);
  } catch {
    // Ignore cleanup errors on page exit
  }
}

export async function fetchControlRoomMetrics(): Promise<{
  metric: ServerSiteMetricSnapshot;
  sessions: ServerActiveSessionRecord[];
}> {
  const db = getServerDb();
  if (!db) {
    return {
      metric: { ...fallbackMetrics },
      sessions: Array.from(fallbackSessions.values()).filter((s) => s.active),
    };
  }

  const [metricSnap, sessionsSnap] = await Promise.all([
    getDoc(doc(db, 'site_metrics', 'global')),
    getDocs(query(collection(db, 'active_sessions'), where('active', '==', true), limit(200))),
  ]);

  const metric: ServerSiteMetricSnapshot = metricSnap.exists()
    ? {
        totalVisits:
          typeof metricSnap.data().totalVisits === 'number' ? metricSnap.data().totalVisits : 0,
        uniqueVisitors:
          typeof metricSnap.data().uniqueVisitors === 'number'
            ? metricSnap.data().uniqueVisitors
            : 0,
        updatedAtMs: readTimestampMs(metricSnap.data().updatedAt),
      }
    : { totalVisits: 0, uniqueVisitors: 0, updatedAtMs: 0 };

  const sessions: ServerActiveSessionRecord[] = sessionsSnap.docs.map((docSnap) => {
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

  return { metric, sessions };
}
