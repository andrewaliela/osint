import type { NextConfig } from "next";

// Static export: all pages are prerendered HTML. Security headers are applied
// by the nginx runtime image (see nginx.conf) and the shared edge, because
// Next.js `headers()` is ignored with `output: "export"`.
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  reactStrictMode: true,
  poweredByHeader: false,
  turbopack: {
    rules: { "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" } },
  },
};

export default nextConfig;
