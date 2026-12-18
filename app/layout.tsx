import type { Metadata } from "next";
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
        {children}
        {/* First-party error and Web Vitals beacon; no third-party script. */}
        <script
          src="/telemetry.js"
          data-endpoint="https://metrics.raven-innovations-ltd.com/beacon"
          data-surface="osint"
          defer
        />
      </body>
    </html>
  );
}
