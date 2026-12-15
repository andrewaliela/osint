import type { Metadata } from "next";
import { Analytics } from "@/components/analytics";
import { seoMetadata } from "@/lib/seo";
import { site } from "@/lib/site";
import "./globals.css";

export const metadata: Metadata = {
  ...seoMetadata("en"),
  metadataBase: new URL(site.origin),
  // Next maps `appleWebApp.capable` to mobile-web-app-capable; iOS standalone
  // mode still reads the apple-prefixed tag, so declare it once at the root.
  other: { "apple-mobile-web-app-capable": "yes" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang={site.defaultLocale}>
      <body>
        <Analytics />
        {children}
        {/* Cloudflare Web Analytics: cookieless request counts, no identifiers. */}
        {/* First-party error and Web Vitals intake; consent-gated in the file. */}
        <script
          src="/telemetry.js"
          data-endpoint="https://metrics.raven-innovations-ltd.com/beacon"
          data-surface="osint"
          defer
        />
        <script
          type="module"
          src="https://static.cloudflareinsights.com/beacon.min.js"
          data-cf-beacon='{"token": "a1c12eb50a774b10b2ab3539fee00954"}'
        />
      </body>
    </html>
  );
}
