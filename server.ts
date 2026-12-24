import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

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

async function startServer() {
  const app = express();

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      catalogCount: loadBaseCatalogCount(),
    });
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
