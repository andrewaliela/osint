import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PrivacyContent } from "@/components/info-pages";
import { infoCopy } from "@/lib/info-copy";
import { isLocale } from "@/lib/i18n";
import { seoMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const base = seoMetadata(locale, "/privacy");
  return { ...base, title: infoCopy[locale].privacyTitle, description: infoCopy[locale].privacyLead, openGraph: { ...base.openGraph, type: "article" } };
}

export default async function LocalePrivacyPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <PrivacyContent locale={locale} />;
}
