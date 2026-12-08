import { locales, type Locale } from "./i18n";

const origin = process.env.NEXT_PUBLIC_SITE_ORIGIN ?? "https://osint.andrewaliela.com";

/** Canonical origin, used for canonical URLs, hreflang, sitemap and JSON-LD. */
export const site = {
  name: "Open Source Intelligence",
  origin,
  locales,
  defaultLocale: "en" as Locale,
  organization: { name: "Andrew Aliela", url: "https://andrewaliela.com" },
  product: { name: "Open Source Intelligence", url: "https://osint.andrewaliela.com" },
  assets: {
    favicon: "/favicon.ico",
    favicon16: "/favicon-16.png",
    favicon32: "/favicon-32.png",
    faviconSvg: "/favicon.svg",
    appleTouchIcon: "/apple-touch-icon.png",
    manifest: "/manifest.webmanifest",
    socialImage: "/og-image.png",
    icon192: "/icon-192.png",
    icon512: "/icon-512.png",
  },
} as const;

export const showcaseUrl = site.product.url;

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
