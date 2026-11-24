export const dynamic = "force-static";

import type { MetadataRoute } from "next";
import { locales } from "@/lib/i18n";
import { localePath, site } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date("2026-11-24");
  return locales.map((locale) => ({
    url: `${site.origin}${localePath(locale)}`,
    lastModified,
    changeFrequency: "weekly" as const,
    priority: locale === site.defaultLocale ? 1 : 0.8,
    alternates: {
      languages: Object.fromEntries(locales.map((l) => [l, `${site.origin}${localePath(l)}`])),
    },
  }));
}
