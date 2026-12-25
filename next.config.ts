import type { NextConfig } from "next";

// Next.js app with request-time feed handlers at /api/feeds/[id]; pages remain
// prerenderable. Security headers are applied here for both the container and
// `next start` locally. Never weaken these values.
const SECURITY_HEADERS = [
  { key: "Access-Control-Allow-Origin", value: "https://osint.andrewaliela.com" },
  { key: "Vary", value: "Origin" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=self, payment=()" },
  { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
  {
    key: "Content-Security-Policy",
    value:
      "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; " +
      "img-src 'self' data: https:; font-src 'self' data:; " +
      "connect-src 'self' https://metrics.raven-innovations-ltd.com https://tiles.openfreemap.org https://gibs.earthdata.nasa.gov https://s3.amazonaws.com https://earthquake.usgs.gov; " +
      "media-src 'self' blob: data:; worker-src 'self' blob:; frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
  },
];

const nextConfig: NextConfig = {
  trailingSlash: true,
  // The feed API contract is exact: /api/feeds/{id} must answer 200, not 308.
  // Proxy restores trailing-slash canonicalisation for page routes only.
  skipTrailingSlashRedirect: true,
  reactStrictMode: true,
  poweredByHeader: false,
  turbopack: {
    rules: { "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" } },
  },
  async headers() {
    return [{ source: "/:path*", headers: SECURITY_HEADERS }];
  },
};

export default nextConfig;
