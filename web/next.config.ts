import path from 'node:path';

import type { NextConfig } from 'next';

// Express stays the API and the owner of sessions, SQLite and SSE streaming.
// The Next app only renders the UI, so /api (and the few server-owned paths
// below) are proxied to it. Same-origin proxying keeps the session cookie
// and CSRF check working with no CORS.
const API = process.env.API_ORIGIN || 'http://localhost:3000';

const nextConfig: NextConfig = {
  // Root is the repo so the app can import the lens and matrix contract from
  // server/services (@contract/*) - one source of truth for the server, the
  // renderer and this UI.
  turbopack: { root: path.join(__dirname, '..') },
  // The analysis stream is Server-Sent Events. gzip would buffer it until the
  // model finishes (nginx does the compressing in front), and the proxy's
  // default 30 s timeout would cut a long analysis off mid-sentence.
  // Lets a second origin (127.0.0.1) load the dev bundles, so a logged-out
  // session can be tried next to a signed-in one on localhost. Dev only.
  allowedDevOrigins: ['127.0.0.1'],
  compress: false,
  poweredByHeader: false,
  experimental: { proxyTimeout: 5 * 60 * 1000 },

  async rewrites() {
    // Everything Express still owns: the API and the server-rendered pages
    // that exist for search engines.
    return [
      { source: '/api/:path*', destination: `${API}/api/:path*` },
      { source: '/explore', destination: `${API}/explore` },
      { source: '/analysis/:path*', destination: `${API}/analysis/:path*` },
      { source: '/category/:slug', destination: `${API}/category/:slug` },
      // Stylesheets and scripts of those server-rendered pages.
      { source: '/css/:path*', destination: `${API}/css/:path*` },
      { source: '/js/:path*', destination: `${API}/js/:path*` },
      { source: '/robots.txt', destination: `${API}/robots.txt` },
      { source: '/sitemap.xml', destination: `${API}/sitemap.xml` },
      { source: '/.well-known/assetlinks.json', destination: `${API}/.well-known/assetlinks.json` },
    ];
  },

  // Addresses that moved over the product's life. Every one has been live at
  // some point, so each redirects rather than 404s.
  async redirects() {
    const r = (source: string, destination: string) => ({ source, destination, permanent: true });
    return [
      r('/v2', '/app'), r('/v2/:path*', '/app/:path*'),
      r('/intro', '/'), r('/g', '/guide'), r('/p', '/explore'),
      r('/a/:rest*', '/analysis/:rest*'), r('/c/:rest*', '/category/:rest*'),
      r('/history', '/app/history'), r('/dashboard', '/app/dashboard'),
      r('/settings', '/app/settings'), r('/verify', '/app/verify'),
      r('/admin', '/app/admin'), r('/admin/:path*', '/app/admin/:path*'),
    ];
  },

  async headers() {
    const security = [
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
    ];
    return [
      { source: '/:path*', headers: security },
      { source: '/sw.js', headers: [{ key: 'Cache-Control', value: 'no-cache' }] },
      { source: '/manifest.webmanifest', headers: [{ key: 'Cache-Control', value: 'no-cache' }] },
    ];
  },
};

export default nextConfig;
