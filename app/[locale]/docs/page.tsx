import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DocsContent } from "@/components/info-pages";
import { infoCopy } from "@/lib/info-copy";
import { isLocale } from "@/lib/i18n";
import { seoMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const base = seoMetadata(locale, "/docs");
  return { ...base, title: infoCopy[locale].docsTitle, description: infoCopy[locale].docsLead, openGraph: { ...base.openGraph, type: "article" } };
}

export default async function LocaleDocsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <DocsContent locale={locale} />;
}
