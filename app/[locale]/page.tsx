import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SiteHome } from "@/components/site-home";
import { readSnapshotSummary } from "@/lib/snapshot";
import { isLocale, locales } from "@/lib/i18n";
import { seoMetadata } from "@/lib/seo";

export function generateStaticParams() {
  return locales.filter((l) => l !== "en").map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return seoMetadata(locale);
}

export default async function LocalePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const snapshot = await readSnapshotSummary();
  return <SiteHome locale={locale} snapshot={snapshot} />;
}
