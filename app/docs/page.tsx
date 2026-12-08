import type { Metadata } from "next";
import { DocsContent } from "@/components/info-pages";
import { seoMetadata } from "@/lib/seo";

const base = seoMetadata("en", "/docs");
export const metadata: Metadata = {
  ...base,
  title: "How this view works",
  description: "What this open-source intelligence view shows, where the observations come from and what each feed status means.",
  openGraph: { ...base.openGraph, type: "article" },
};

export default function DocsPage() {
  return <DocsContent locale="en" />;
}
