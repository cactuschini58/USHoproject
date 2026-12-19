import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { hydrateCompactCatalog } from './src/utils/catalog.ts';
import type { CompactCatalogRow, ProductItem } from './src/types/catalog.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let cachedBaseProducts: ProductItem[] | null = null;
function loadBaseCatalogProducts(): ProductItem[] {
  if (cachedBaseProducts) return cachedBaseProducts;
  const candidatePaths = [
    path.resolve(__dirname, 'public/usfans-catalog.json'),
    path.resolve(__dirname, 'dist/usfans-catalog.json'),
  ];
  for (const filePath of candidatePaths) {
    try {
      if (fs.existsSync(filePath)) {
        const raw = JSON.parse(fs.readFileSync(filePath, 'utf8')) as CompactCatalogRow[];
        cachedBaseProducts = hydrateCompactCatalog(raw);
        return cachedBaseProducts;
      }
    } catch (err) {
      console.warn(`Could not preload server catalog index from ${filePath}:`, err);
    }
  }
  return [];
}

async function startServer() {
  const app = express();

  app.get('/api/health', (_req, res) => {
    const all = loadBaseCatalogProducts();
    res.json({
      ok: true,
      catalogCount: all.length,
    });
  });

  // Safe image proxy strictly allowlisted to photo.yupoo.com (used by live FindQC album loader)
  app.get('/api/img-proxy', async (req, res) => {
    try {
      const rawUrl = String(req.query.url ?? '').trim();
      if (!rawUrl) return res.status(400).end();
      let parsed: URL;
      try {
        parsed = new URL(rawUrl);
      } catch {
        return res.status(400).end();
      }
      if (parsed.protocol !== 'https:' || parsed.hostname.toLowerCase() !== 'photo.yupoo.com') {
        return res.status(403).end();
      }
      const upstream = await fetch(parsed.toString(), {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36',
          Referer: 'https://x.yupoo.com/',
        },
        signal: AbortSignal.timeout(10000),
      });
      if (!upstream.ok) {
        return res.status(upstream.status).end();
      }
      const contentType = upstream.headers.get('content-type') || 'image/jpeg';
      if (!contentType.toLowerCase().startsWith('image/')) {
        return res.status(415).end();
      }
      const buf = Buffer.from(await upstream.arrayBuffer());
      res.setHeader('Content-Type', contentType);
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.send(buf);
    } catch {
      res.status(502).end();
    }
  });

  // Safe Yupoo + Weidian real QC photo extractor for the interactive FindQC Folder Vault
  const qcPhotosCache = new Map<string, { photos: string[]; expiresAt: number }>();
  app.get('/api/qc-photos', async (req, res) => {
    try {
      const yupooUrl = String(req.query.yupooUrl ?? '').trim();
      const itemId = String(req.query.itemId ?? '').trim();
      const platform = String(req.query.platform ?? '').trim().toLowerCase();

      const cacheKey = `${yupooUrl}|${platform}|${itemId}`;
      const cached = qcPhotosCache.get(cacheKey);
      if (cached && cached.expiresAt > Date.now()) {
        return res.json({ photos: cached.photos });
      }

      const uniqueUrls: string[] = [];

      // 1. Live Yupoo album QC photos (proxied safely via /api/img-proxy)
      if (yupooUrl) {
        try {
          const parsed = new URL(yupooUrl);
          const host = parsed.hostname.toLowerCase();
          if (
            parsed.protocol === 'https:' &&
            /^[a-z0-9-]+\.x\.yupoo\.com$/.test(host) &&
            /^\/albums\/\d+/.test(parsed.pathname)
          ) {
            const upstream = await fetch(`https://${host}${parsed.pathname}?uid=1`, {
              headers: {
                'User-Agent':
                  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36',
                Referer: 'https://x.yupoo.com/',
              },
              signal: AbortSignal.timeout(7000),
            });

            if (upstream.ok) {
              const html = await upstream.text();
              const rawMatches = [
                ...html.matchAll(
                  /(?:data-origin-src|data-src)="((?:https?:)?\/\/photo\.yupoo\.com\/[^"'\s<>]+\.(?:jpg|jpeg|png|webp))"/gi
                ),
              ];
              const seenKeys = new Set<string>();
              for (const m of rawMatches) {
                let img = m[1];
                if (img.startsWith('//')) img = `https:${img}`;
                if (!img.startsWith('https://photo.yupoo.com/')) continue;
                if (img.includes('/square.') || img.includes('/small.')) continue;
                const photoKey = img.replace(/\/[^/]+$/, '').toLowerCase();
                if (seenKeys.has(photoKey)) continue;
                seenKeys.add(photoKey);
                const normalizedImg = img.replace(/\/big\.(jpg|jpeg|png|webp)$/i, '/medium.$1');
                uniqueUrls.push(`/api/img-proxy?url=${encodeURIComponent(normalizedImg)}`);
                if (uniqueUrls.length >= 12) break;
              }
            }
          }
        } catch {
          // Continue to Weidian fallback below
        }
      }

      // 2. Fallback: live Weidian SKU/seller QC photos for this exact itemId
      if (uniqueUrls.length < 2 && platform === 'weidian' && /^\d{7,}$/.test(itemId)) {
        try {
          const wRes = await fetch(
            'https://thor.weidian.com/detail/getItemSkuInfo/1.0?param=' +
              encodeURIComponent(JSON.stringify({ itemId })),
            {
              headers: {
                'User-Agent':
                  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36',
                Referer: 'https://weidian.com/',
              },
              signal: AbortSignal.timeout(5000),
            }
          );
          if (wRes.ok) {
            const wData = (await wRes.json()) as {
              result?: {
                itemMainPic?: string;
                attrList?: Array<{ attrValues?: Array<{ img?: string }> }>;
              };
            };
            const seenW = new Set<string>(uniqueUrls);
            const pushW = (u?: string) => {
              if (!u) return;
              const clean = u.split('?')[0].trim();
              if (!clean.startsWith('https://si.geilicdn.com/')) return;
              if (clean.includes('unadjust') || seenW.has(clean)) return;
              seenW.add(clean);
              uniqueUrls.push(clean);
            };
            pushW(wData.result?.itemMainPic);
            for (const attr of wData.result?.attrList ?? []) {
              for (const val of attr.attrValues ?? []) {
                pushW(val.img);
                if (uniqueUrls.length >= 12) break;
              }
              if (uniqueUrls.length >= 12) break;
            }
          }
        } catch {
          // Ignore Weidian timeout
        }
      }

      qcPhotosCache.set(cacheKey, {
        photos: uniqueUrls,
        expiresAt: Date.now() + 15 * 60 * 1000,
      });

      return res.json({ photos: uniqueUrls });
    } catch {
      return res.json({ photos: [] });
    }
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
