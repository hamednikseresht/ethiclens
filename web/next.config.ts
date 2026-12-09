import type { NextConfig } from 'next';

// Express stays the API and the owner of sessions, SQLite and SSE streaming.
// The Next app only renders the UI, so /api (and the few server-owned paths
// below) are proxied to it. Same-origin proxying keeps the session cookie
// and CSRF check working with no CORS.
const API = process.env.API_ORIGIN || 'http://localhost:3000';

const nextConfig: NextConfig = {
  turbopack: { root: __dirname },
  async rewrites() {
    return [
      { source: '/api/:path*', destination: `${API}/api/:path*` },
      // The signed-in app is still the old SPA until a later phase.
      { source: '/app/:path*', destination: `${API}/app/:path*` },
      { source: '/explore', destination: `${API}/explore` },
    ];
  },
};

export default nextConfig;
