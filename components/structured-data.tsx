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
        "@id": `${site.origin}#publisher`,
        name: site.organization.name,
        url: site.organization.url,
      },
      {
        "@type": "SoftwareApplication",
        "@id": `${site.product.url}#application`,
        name: site.product.name,
        applicationCategory: "Open-source intelligence platform",
        operatingSystem: "Web",
        url: site.product.url,
        description: "An independent open-source intelligence platform by Andrew Aliela. Public observations on a globe, with the source, state and freshness of every layer.",
        publisher: { "@id": `${site.origin}#publisher` },
      },
      {
        "@type": "WebSite",
        "@id": `${site.origin}#website`,
        url: site.origin,
        name: d.siteName,
        description: d.siteDescription,
        inLanguage: locale,
        publisher: { "@id": `${site.origin}#publisher` },
        about: { "@id": `${site.product.url}#application` },
      },
      {
        "@type": "WebPage",
        "@id": `${pageUrl}#webpage`,
        url: pageUrl,
        name: d.heroTitle,
        description: d.siteDescription,
        inLanguage: locale,
        isPartOf: { "@id": `${site.origin}#website` },
        about: "Open-source intelligence",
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
