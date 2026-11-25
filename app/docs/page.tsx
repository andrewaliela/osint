import type { Metadata } from "next";
import { DocsContent } from "@/components/info-pages";
import { seoMetadata } from "@/lib/seo";

const base = seoMetadata("en", "/docs");
export const metadata: Metadata = {
  ...base,
  title: "Documentation & API reference",
  description: "Feed endpoints, honest feed states, configuration keys and licensing exclusions for the live OSINT globe.",
  openGraph: { ...base.openGraph, type: "article" },
};

export default function DocsPage() {
  return <DocsContent locale="en" />;
}
