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
        {/* Cloudflare RUM is not loaded here: its beacon POST returned no CORS
            header from this origin. Edge analytics and the first-party beacon
            cover traffic and vitals. Recorded in the debt register. */}
      </body>
    </html>
  );
}
