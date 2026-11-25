import type { NextConfig } from "next";

// Normal Next.js app (Vercel serverless route handlers at /api/feeds/[id]).
// Pages remain prerenderable; only the feed API is request-time. Security
// headers live here because Vercel has no nginx layer; the self-hosted nginx
// config carries the identical set. Never weaken these values.
const SECURITY_HEADERS = [
  { key: "Access-Control-Allow-Origin", value: "https://osint.andrewaliela.com" },
  { key: "Vary", value: "Origin" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
  {
    key: "Content-Security-Policy",
    value:
      "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; " +
      "img-src 'self' data: https:; font-src 'self' data:; " +
      "connect-src 'self' https://basemaps.cartocdn.com https://*.cartocdn.com https://server.arcgisonline.com https://tilecache.rainviewer.com https://cdn.star.nesdis.noaa.gov https://gibs.earthdata.nasa.gov https://s3.amazonaws.com https://earthquake.usgs.gov; " +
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
