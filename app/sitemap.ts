export const dynamic = "force-static";

import type { MetadataRoute } from "next";
import { locales } from "@/lib/i18n";
import { localePath, site } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date("2026-12-25");
  return locales.flatMap((locale) =>
    ["/", "/docs", "/privacy", "/acceptable-use"].map((path) => ({
      url: `${site.origin}${localePath(locale, path)}`,
      lastModified,
      changeFrequency: path === "/" ? ("weekly" as const) : ("monthly" as const),
      priority: path === "/" ? (locale === site.defaultLocale ? 1 : 0.8) : 0.5,
      alternates: {
        languages: Object.fromEntries(locales.map((l) => [l, `${site.origin}${localePath(l, path)}`])),
      },
    })),
  );
}
