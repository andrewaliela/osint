import type { Metadata } from "next";
import { dictionary } from "./dictionaries";
import { locales, ogLocales, type Locale } from "./i18n";
import { alternateLanguages, localePath, site } from "./site";

/**
 * Complete, locale-aware metadata for a public page.
 *
 * Keeping every field in one place means the English root page and all six
 * translated routes emit exactly the same set of title, description,
 * canonical/hreflang, Open Graph, Twitter, robots, icon and author tags.
 */
export function seoMetadata(locale: Locale, path = "/"): Metadata {
  const d = dictionary(locale);
  const url = localePath(locale, path);
  const imageAlt = `${site.product.name}, ${d.heroTitle}`;
  const alternateLocale = locales
    .filter((other) => other !== locale)
    .map((other) => ogLocales[other]);

  return {
    title: d.siteName,
    description: d.siteDescription,
    applicationName: `${site.product.name} OSINT`,
    authors: [{ name: `${site.product.name} (${site.organization.name})`, url: site.product.url }],
    creator: site.product.name,
    publisher: site.organization.name,
    category: "Open-source intelligence",
    keywords: [
      "open-source intelligence",
      "OSINT",
      "geospatial intelligence",
      "open-source observations",
      "situational awareness",
      site.product.name,
    ],
    alternates: { canonical: url, languages: alternateLanguages(path) },
    icons: {
      icon: [
        site.assets.favicon,
        site.assets.favicon32,
        site.assets.favicon16,
        site.assets.faviconSvg,
      ],
      apple: site.assets.appleTouchIcon,
    },
    manifest: site.assets.manifest,
    appleWebApp: {
      title: `${site.product.name} OSINT`,
      capable: true,
      statusBarStyle: "black-translucent",
    },
    formatDetection: { telephone: false },
    openGraph: {
      type: "website",
      siteName: d.siteName,
      locale: ogLocales[locale],
      alternateLocale,
      title: d.siteName,
      description: d.siteDescription,
      url,
      images: [{ url: site.assets.socialImage, width: 1200, height: 630, alt: imageAlt }],
    },
    twitter: {
      card: "summary_large_image",
      title: d.siteName,
      description: d.siteDescription,
      images: [{ url: site.assets.socialImage, alt: imageAlt }],
    },
    robots: { index: true, follow: true },
  };
}
