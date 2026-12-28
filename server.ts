import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createControlAuthService } from './server/controlAuth.ts';
import {
  fetchControlRoomMetrics,
  isValidServerSessionId,
  normalizeServerDeviceType,
  recordServerVisit,
  removeServerSession,
  sanitizeServerSection,
  upsertServerSession,
} from './server/firebaseStore.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let cachedCatalogCount: number | null = null;
function loadBaseCatalogCount(): number {
  if (cachedCatalogCount !== null) return cachedCatalogCount;
  const candidatePaths = [
    path.resolve(__dirname, 'public/usfans-catalog.json'),
    path.resolve(__dirname, 'dist/usfans-catalog.json'),
  ];
  for (const filePath of candidatePaths) {
    try {
      if (fs.existsSync(filePath)) {
        const raw = JSON.parse(fs.readFileSync(filePath, 'utf8'));
        cachedCatalogCount = Array.isArray(raw) ? raw.length : 0;
        return cachedCatalogCount;
      }
    } catch (err) {
      console.warn(`Could not preload server catalog index from ${filePath}:`, err);
    }
  }
  return 0;
}

function getClientIpKey(req: Request): string {
  const ip = req.ip || req.socket?.remoteAddress || 'unknown';
  return String(ip).slice(0, 64);
}

// Lightweight per-IP sliding-window rate limiter for public telemetry writes
function createSimpleRateLimiter(maxHits: number, windowMs: number) {
  const buckets = new Map<string, number[]>();
  return (key: string): boolean => {
    const nowMs = Date.now();
    const recent = (buckets.get(key) ?? []).filter((ts) => nowMs - ts < windowMs);
    if (recent.length >= maxHits) {
      buckets.set(key, recent);
      return false;
    }
    recent.push(nowMs);
    buckets.set(key, recent);
    if (buckets.size > 5000) {
      for (const [k, list] of buckets.entries()) {
        if (list.every((ts) => nowMs - ts >= windowMs)) {
          buckets.delete(k);
        }
      }
    }
    return true;
  };
}

async function startServer() {
  const app = express();
  const controlAuth = createControlAuthService();
  const allowTelemetryWrite = createSimpleRateLimiter(120, 60_000);

  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use('/api', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.setHeader('Pragma', 'no-cache');
    next();
  });

  app.use('/api', express.json({ limit: '16kb' }));

  const requireControlAuth = (req: Request, res: Response, next: NextFunction) => {
    const check = controlAuth.verifyBearerHeader(req.header('authorization'));
    if (!check.valid) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    res.locals.controlSession = check;
    next();
  };

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      catalogCount: loadBaseCatalogCount(),
    });
  });

  // Control Room server-side authentication endpoints (keys stay strictly on the server)
  app.get('/api/control/status', (_req, res) => {
    res.json(controlAuth.getStatus());
  });

  app.post('/api/control/setup', (req, res) => {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as {
      passcode?: unknown;
    };
    const outcome = controlAuth.setupInitialPasscode(body.passcode);
    if (!outcome.ok) {
      res.status(outcome.status).json({
        error: outcome.message,
        code: outcome.code,
      });
      return;
    }
    res.status(201).json({
      token: outcome.token,
      expiresAt: outcome.expiresAt,
      source: outcome.source,
    });
  });

  app.post('/api/control/unlock', (req, res) => {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as {
      passcode?: unknown;
    };
    const outcome = controlAuth.verifyAndIssueToken(body.passcode, getClientIpKey(req));
    if (!outcome.ok) {
      if (outcome.retryAfterSec) {
        res.setHeader('Retry-After', String(outcome.retryAfterSec));
      }
      res.status(outcome.status).json({
        error: outcome.message,
        code: outcome.code,
        ...(outcome.retryAfterSec ? { retryAfterSec: outcome.retryAfterSec } : {}),
      });
      return;
    }
    res.json({
      token: outcome.token,
      expiresAt: outcome.expiresAt,
      source: outcome.source,
    });
  });

  app.get('/api/control/session', requireControlAuth, (_req, res) => {
    const session = res.locals.controlSession as { expiresAt: number };
    res.json({
      authenticated: true,
      expiresAt: session.expiresAt,
    });
  });

  app.post('/api/control/logout', (req, res) => {
    controlAuth.revokeBearerHeader(req.header('authorization'));
    res.json({ ok: true });
  });

  app.get('/api/control/metrics', requireControlAuth, async (_req, res) => {
    try {
      const snapshot = await fetchControlRoomMetrics();
      res.json(snapshot);
    } catch {
      res.status(503).json({ error: 'Unable to load live control room metrics right now.' });
    }
  });

  // Public anonymous storefront telemetry routes (strict input validation + rate limit)
  app.post('/api/telemetry/visit', async (req, res) => {
    if (!allowTelemetryWrite(getClientIpKey(req))) {
      res.status(429).json({ ok: false });
      return;
    }
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as {
      isFirstTimeBrowser?: unknown;
    };
    const isFirstTimeBrowser = body.isFirstTimeBrowser === true;
    try {
      await recordServerVisit(isFirstTimeBrowser);
      res.status(204).end();
    } catch {
      res.status(204).end();
    }
  });

  app.post('/api/telemetry/heartbeat', async (req, res) => {
    if (!allowTelemetryWrite(getClientIpKey(req))) {
      res.status(429).json({ ok: false });
      return;
    }
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as {
      sessionId?: unknown;
      currentSection?: unknown;
      deviceType?: unknown;
      active?: unknown;
    };
    if (!isValidServerSessionId(body.sessionId)) {
      res.status(400).json({ error: 'Invalid session identifier.' });
      return;
    }
    try {
      await upsertServerSession({
        sessionId: body.sessionId,
        currentSection: sanitizeServerSection(body.currentSection),
        deviceType: normalizeServerDeviceType(body.deviceType),
        active: body.active !== false,
      });
      res.status(204).end();
    } catch {
      res.status(204).end();
    }
  });

  app.post('/api/telemetry/leave', async (req, res) => {
    if (!allowTelemetryWrite(getClientIpKey(req))) {
      res.status(429).json({ ok: false });
      return;
    }
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as {
      sessionId?: unknown;
    };
    if (!isValidServerSessionId(body.sessionId)) {
      res.status(400).json({ error: 'Invalid session identifier.' });
      return;
    }
    try {
      await removeServerSession(body.sessionId);
      res.status(204).end();
    } catch {
      res.status(204).end();
    }
  });

  // Yupoo image proxying is disabled — all catalog images are direct verified product-only studio URLs
  app.get('/api/img-proxy', (_req, res) => {
    res.status(410).end();
  });

  // Never scrape or return Yupoo/seller images — QC modal opens direct external FindQC galleries
  app.get('/api/qc-photos', (_req, res) => {
    res.json({ photos: [] });
  });

  const distPath = path.resolve(__dirname, 'dist');
  const isProd =
    process.env.NODE_ENV === 'production' ||
    (process.env.NODE_ENV !== 'development' && fs.existsSync(path.join(distPath, 'index.html')));

  if (!isProd) {
    const hmrEnabled = process.env.DISABLE_HMR !== 'true';
    const viteReady = import('vite').then(({ createServer: createViteServer }) =>
      createViteServer({
        server: {
          middlewareMode: true,
          hmr: hmrEnabled,
          watch: hmrEnabled ? { ignored: ['**/docs/**', '**/dist/**'] } : null,
        },
        appType: 'spa',
      })
    );
    app.use((req, res, next) => {
      viteReady
        .then((vite) => vite.middlewares(req, res, next))
        .catch(next);
    });
  } else {
    app.use(express.static(distPath));
    app.use((req, res, next) => {
      if (req.method === 'GET' && !req.path.startsWith('/api/')) {
        return res.sendFile(path.join(distPath, 'index.html'));
      }
      next();
    });
  }

  const cliPortIdx = process.argv.findIndex((a) => a === '--port' || a === '-p');
  const cliPortArg =
    cliPortIdx !== -1 && process.argv[cliPortIdx + 1]
      ? process.argv[cliPortIdx + 1]
      : process.argv.find((a) => a.startsWith('--port='))?.split('=')[1];
  const port = Number(cliPortArg) || Number(process.env.PORT) || 3000;

  const cliHostIdx = process.argv.findIndex((a) => a === '--host');
  const cliHostArg =
    cliHostIdx !== -1 && process.argv[cliHostIdx + 1]
      ? process.argv[cliHostIdx + 1]
      : process.argv.find((a) => a.startsWith('--host='))?.split('=')[1];
  const host = cliHostArg || '0.0.0.0';

  app.listen(port, host, () => {
    console.log(`USHop project server listening on http://${host}:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
