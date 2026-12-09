import { LocaleRedirect } from "@/components/locale-redirect";
import { SiteHome } from "@/components/site-home";
import { readSnapshotSummary } from "@/lib/snapshot";
import { seoMetadata } from "@/lib/seo";

export const metadata = seoMetadata("en");

export default async function Home() {
  const snapshot = await readSnapshotSummary();
  return (
    <>
      <LocaleRedirect />
      <SiteHome locale="en" snapshot={snapshot} />
    </>
  );
}
