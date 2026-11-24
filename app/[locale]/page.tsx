import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SiteHome } from "@/components/site-home";
import { dictionary } from "@/lib/dictionaries";
import { isLocale, locales } from "@/lib/i18n";
import { alternateLanguages, localePath } from "@/lib/site";

export function generateStaticParams() {
  return locales.filter((l) => l !== "en").map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const d = dictionary(locale);
  return {
    title: d.siteName,
    description: d.siteDescription,
    alternates: { canonical: localePath(locale), languages: alternateLanguages("/") },
    openGraph: { locale: locale.replace("-", "_"), title: d.siteName, description: d.siteDescription, url: localePath(locale) },
    twitter: { card: "summary_large_image", title: d.siteName, description: d.siteDescription },
  };
}

export default async function LocalePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <SiteHome locale={locale} />;
}
