import 'dotenv/config';
import express from 'express';
import session from 'express-session';
import helmet from 'helmet';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { db } from './db.js';
import { SqliteStore } from './session-store.js';
import { loadUser, requireCsrf } from './middleware/auth.js';
import { seed } from './seed.js';
import { router as authRouter } from './routes/auth.js';
import { router as analyzeRouter } from './routes/analyze.js';
import { router as historyRouter } from './routes/history.js';
import { router as adminRouter } from './routes/admin.js';
import { router as publicRouter, siteFooter } from './routes/public.js';
import { withNonce } from './services/seo.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const PUBLIC = path.join(ROOT, 'public');

seed();

const app = express();
const PORT = Number(process.env.PORT) || 3000;

if (process.env.TRUST_PROXY === '1') app.set('trust proxy', 1);
app.disable('x-powered-by');

// Google Analytics needs three separate holes in the policy and fails silently
// without any one of them: the tag script itself, the endpoints it beacons to,
// and the tracking pixel it falls back to. Listed here rather than widened to
// a blanket 'https:' so the policy still says exactly who is trusted.
const GA_SCRIPT  = ['https://www.googletagmanager.com'];
const GA_CONNECT = ['https://www.google-analytics.com', 'https://analytics.google.com',
                    'https://*.analytics.google.com', 'https://*.googletagmanager.com',
                    'https://*.google-analytics.com'];
const GA_IMG     = ['https://www.google-analytics.com', 'https://*.google-analytics.com',
                    'https://www.googletagmanager.com'];

/**
 * A per-request nonce for the inline scripts.
 *
 * The policy used to carry 'unsafe-inline' for scripts, which is the one
 * directive that undoes most of what a CSP is for: it permits any injected
 * <script> as readily as our own. It was there because the server-rendered
 * pages each boot from an inline module and because the structured-data
 * blocks are inline too.
 *
 * The application never needed it — its shell loads everything by src — so
 * the only cost of removing it is stamping a nonce onto the handful of inline
 * scripts the other half of the site emits. renderHtml() in the public router
 * does that to every response it sends.
 */
app.use((_req, res, next) => {
  res.locals.cspNonce = crypto.randomBytes(16).toString('base64');
  next();
});

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: [
        "'self'",
        (_req, res) => `'nonce-${res.locals.cspNonce}'`,
        ...GA_SCRIPT
      ],
      // Fonts are served from this origin now, so Google's hosts are gone
      // from the policy rather than left as entries nothing uses.
      styleSrc: ["'self'", "'unsafe-inline'"],
      fontSrc: ["'self'", 'data:'],
      imgSrc: ["'self'", 'data:', ...GA_IMG],
      connectSrc: ["'self'", ...GA_CONNECT],
      objectSrc: ["'none'"],
      frameAncestors: ["'self'"]
    }
  },
  crossOriginEmbedderPolicy: false
}));

app.use(express.json({ limit: '256kb' }));
app.use(express.urlencoded({ extended: false, limit: '256kb' }));

app.use(session({
  name: 'ethiclens.sid',
  store: new SqliteStore(),
  secret: process.env.SESSION_SECRET || 'insecure-dev-secret-change-me',
  resave: false,
  saveUninitialized: false,
  rolling: true,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.SECURE_COOKIE === '1',
    maxAge: 1000 * 60 * 60 * 24 * 30
  }
}));

app.use(loadUser);
app.use('/api', requireCsrf);

app.get('/api/health', (_req, res) => res.json({ ok: true, uptime: process.uptime() }));
app.use('/api/auth', authRouter);
app.use('/api/analyze', analyzeRouter);
app.use('/api/history', historyRouter);
app.use('/api/admin', adminRouter);

// ---- Public, indexable pages (server-rendered) ----
// Mounted before the API 404, because /api/guide lives among these too
app.use('/', publicRouter);

app.use('/api', (_req, res) => res.status(404).json({ error: 'مسیر API یافت نشد.' }));

// ---- Static files and page routes ----
/**
 * How long each kind of file may be held.
 *
 * A single max-age for everything is wrong in both directions at once. The
 * shell carries the current bundle's filename, so caching it for an hour
 * means an hour of people running the previous deploy; the bundle filenames
 * carry a content hash, so revalidating them every hour wastes the hash
 * entirely. They need opposite answers.
 *
 * The service worker is the one that bites hardest: a stale copy keeps
 * serving its own cached assets and cannot be replaced by a deploy, so it is
 * never cached.
 */
function cacheHeaders(res, filePath) {
  const rel = path.relative(PUBLIC, filePath).replace(/\\/g, '/');

  // Names are stable but the content can be replaced by a deploy, so these
  // are cached for a while and revalidated rather than trusted outright.
  if (rel.startsWith('fonts/') || rel.startsWith('icons/')) {
    return res.setHeader('Cache-Control', 'public, max-age=604800, stale-while-revalidate=86400');
  }

  if (rel === 'sw.js' || rel === 'manifest.webmanifest' || rel.endsWith('.html')) {
    return res.setHeader('Cache-Control', 'no-cache');
  }

  res.setHeader('Cache-Control', 'public, max-age=3600');
}

const noCache = (res) => res.setHeader('Cache-Control', 'no-cache');

/**
 * The UI lives in the Next app (web/), which is the public front door and
 * proxies to this server for /api and the pages below. Redirects for moved
 * addresses are in web/next.config.ts. This process answers only:
 *   - /api/*
 *   - the server-rendered, indexable pages (explore, analysis, category)
 *   - robots.txt, sitemap.xml, assetlinks.json
 * and serves the stylesheets, scripts, fonts and icons those pages use.
 */
app.use(express.static(PUBLIC, {
  index: false,
  extensions: ['html'],
  setHeaders: process.env.NODE_ENV === 'production'
    ? cacheHeaders
    : (res) => res.setHeader('Cache-Control', 'no-store')
}));

// Read rather than sendFile: this page boots from an inline script, which
// needs the request's nonce stamped into it or it will not run.
app.use((_req, res) => {
  const file = path.join(PUBLIC, 'pages/404.html');
  let html;
  try { html = fs.readFileSync(file, 'utf8'); }
  catch { return res.status(404).type('text/plain').send('صفحه پیدا نشد.'); }
  // Same footer as every other page outside the app. Someone who lands here
  // from a stale link has nowhere else to go otherwise: the top bar is built
  // by script and the two buttons point at the app and the homepage only.
  html = html.replace('</body>', `${siteFooter()}\n</body>`);
  noCache(res);
  res.status(404).type('html').send(withNonce(html, res.locals.cspNonce));
});

app.use((err, _req, res, _next) => {
  console.error('[error]', err);
  if (res.headersSent) return;
  res.status(500).json({ error: 'خطای داخلی سرور.' });
});

const server = app.listen(PORT, () => {
  console.log(`\n  ✅ Ethic Lens running on http://localhost:${PORT}  (${process.env.NODE_ENV || 'development'})\n`);
});

for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, () => {
    console.log(`\n[${sig}] shutting down…`);
    server.close(() => { try { db.close(); } catch {} process.exit(0); });
    setTimeout(() => process.exit(1), 8000).unref();
  });
}
