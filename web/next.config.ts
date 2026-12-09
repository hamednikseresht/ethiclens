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
  async rewrites() {
    return [
      { source: '/api/:path*', destination: `${API}/api/:path*` },
      // The signed-in app is still the old SPA until a later phase.
      // The admin panel is still the old bundle served by Express until phase 4.
      { source: '/app/admin/:path*', destination: `${API}/app/admin/:path*` },
      { source: '/app/admin', destination: `${API}/app/admin` },
      { source: '/explore', destination: `${API}/explore` },
    ];
  },
};

export default nextConfig;
