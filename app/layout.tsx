import type { Metadata } from "next";
import Script from "next/script";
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
        <Script
          src="https://www.googletagmanager.com/gtag/js?id=G-0000000000"
          strategy="afterInteractive"
        />
        <Script id="ga4-init" strategy="afterInteractive">
          {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','G-0000000000');`}
        </Script>
        {children}
      </body>
    </html>
  );
}
