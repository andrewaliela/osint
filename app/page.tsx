import type { Metadata } from "next";
import { LocaleRedirect } from "@/components/locale-redirect";
import { SiteHome } from "@/components/site-home";
import { dictionary } from "@/lib/dictionaries";
import { alternateLanguages } from "@/lib/site";

const d = dictionary("en");

export const metadata: Metadata = {
  title: d.siteName,
  description: d.siteDescription,
  alternates: { canonical: "/", languages: alternateLanguages("/") },
  openGraph: { title: d.siteName, description: d.siteDescription, url: "/" },
  twitter: { card: "summary_large_image", title: d.siteName, description: d.siteDescription },
};

export default function Home() {
  return (
    <>
      <LocaleRedirect />
      <SiteHome locale="en" />
    </>
  );
}
