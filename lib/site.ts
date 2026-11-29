import { locales, type Locale } from "./i18n";

/** Canonical origin — used for canonical URLs, hreflang, sitemap and JSON-LD. */
export const site = {
  name: "Open Source Intelligence",
  origin: process.env.NEXT_PUBLIC_SITE_ORIGIN ?? "https://osint.andrewaliela.com",
  locales,
  defaultLocale: "en" as Locale,
  organization: { name: "Raven Innovations Ltd", url: "https://raven-innovations-ltd.com" },
  product: { name: "Open Source Intelligence", url: "https://Open Source Intelligence.raven-innovations-ltd.com" },
  dashboard: { name: "Open Source Intelligence dashboard", url: "https://dashboard.raven-innovations-ltd.com" },
  assets: {
    favicon: "/favicon.ico",
    appleTouchIcon: "/apple-touch-icon.png",
    socialImage: "/og-image.png",
    icon192: "/icon-192.png",
    icon512: "/icon-512.png",
  },
} as const;

export const iyrinUrl = site.product.url;
export const dashboardUrl = site.dashboard.url;

/** Locale-aware path: English is unprefixed, other locales carry a prefix. */
export function localePath(locale: Locale, path = "/"): string {
  if (path === "/") return locale === site.defaultLocale ? "/" : `/${locale}`;
  const suffix = path.replace(/^\//, "");
  return locale === site.defaultLocale ? `/${suffix}` : `/${locale}/${suffix}`;
}

/** hreflang map for one public page across all seven locales. */
export function alternateLanguages(path: string): Record<string, string> {
  return Object.fromEntries([
    ...locales.map((l) => [l, localePath(l, path)]),
    ["x-default", localePath(site.defaultLocale, path)],
  ]);
}
