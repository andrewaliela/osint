import { dictionary } from "@/lib/dictionaries";
import type { Locale } from "@/lib/i18n";
import { localePath, site } from "@/lib/site";

/** JSON-LD structured data. Static, so the script is present in the crawlable HTML. */
export function StructuredData({ locale, path }: { locale: Locale; path: string }) {
  const d = dictionary(locale);
  const pageUrl = `${site.origin}${localePath(locale, path)}`;
  const data = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${site.origin}#organization`,
        name: "Raven Innovations",
        url: site.origin,
      },
      {
        "@type": "WebSite",
        "@id": `${site.origin}#website`,
        url: site.origin,
        name: d.siteName,
        description: d.siteDescription,
        inLanguage: locale,
        publisher: { "@id": `${site.origin}#organization` },
      },
      {
        "@type": "WebPage",
        "@id": `${pageUrl}#webpage`,
        url: pageUrl,
        name: d.heroTitle,
        description: d.siteDescription,
        inLanguage: locale,
        isPartOf: { "@id": `${site.origin}#website` },
      },
    ],
  };
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
