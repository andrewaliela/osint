import { locales, type Locale } from "./i18n";

/** Canonical origin — used for canonical URLs, hreflang, sitemap and JSON-LD. */
export const site = {
  name: "Raven OSINT",
  origin: process.env.NEXT_PUBLIC_SITE_ORIGIN ?? "https://osint.raven-innovations-ltd.com",
  locales,
  defaultLocale: "en" as Locale,
  contactEmail: "hello@raven-innovations-ltd.com",
} as const;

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
