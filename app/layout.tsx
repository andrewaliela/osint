import type { Metadata } from "next";
import { Analytics } from "@/components/analytics";
import { seoMetadata } from "@/lib/seo";
import { site } from "@/lib/site";
import "./globals.css";

export const metadata: Metadata = {
  ...seoMetadata("en"),
  metadataBase: new URL(site.origin),
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang={site.defaultLocale}>
      <body>
        <Analytics />
        {children}
      </body>
    </html>
  );
}
