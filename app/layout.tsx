import type { Metadata } from "next";
import { dictionary } from "@/lib/dictionaries";
import { site } from "@/lib/site";
import "./globals.css";

const en = dictionary("en");

export const metadata: Metadata = {
  metadataBase: new URL(site.origin),
  title: en.siteName,
  description: en.siteDescription,
  icons: { icon: "/favicon.ico" },
  openGraph: { type: "website", siteName: en.siteName, locale: "en_GB" },
  twitter: { card: "summary_large_image" },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang={site.defaultLocale}>
      <body>{children}</body>
    </html>
  );
}
