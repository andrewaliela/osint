import type { Metadata } from "next";
import { PrivacyContent } from "@/components/info-pages";
import { seoMetadata } from "@/lib/seo";

const base = seoMetadata("en", "/privacy");
export const metadata: Metadata = {
  ...base,
  title: "Privacy",
  description: "What the OSINT globe requests, stores and never does with your data.",
  openGraph: { ...base.openGraph, type: "article" },
};

export default function PrivacyPage() {
  return <PrivacyContent locale="en" />;
}
