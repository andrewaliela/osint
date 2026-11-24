import { LocaleRedirect } from "@/components/locale-redirect";
import { SiteHome } from "@/components/site-home";
import { seoMetadata } from "@/lib/seo";

export const metadata = seoMetadata("en");

export default function Home() {
  return (
    <>
      <LocaleRedirect />
      <SiteHome locale="en" />
    </>
  );
}
