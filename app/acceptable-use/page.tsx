import type { Metadata } from "next";
import { AcceptableUseContent } from "@/components/info-pages";
import { seoMetadata } from "@/lib/seo";

const base = seoMetadata("en", "/acceptable-use");
export const metadata: Metadata = {
  ...base,
  title: "Acceptable use",
  description: "What you may and may not do with the public OSINT view, and how to report misuse.",
  openGraph: { ...base.openGraph, type: "article" },
};

export default function AcceptableUsePage() {
  return <AcceptableUseContent locale="en" />;
}
export const dynamic = "force-static";
