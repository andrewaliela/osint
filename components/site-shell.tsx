import { dictionary } from "@/lib/dictionaries";
import type { Locale } from "@/lib/i18n";
import { LanguageToggle } from "./language-toggle";
import { StructuredData } from "./structured-data";

/**
 * Fullscreen shell. The globe owns the viewport; the only persistent chrome
 * outside it is the language control. Structured data stays in the static HTML.
 */
export function SiteShell({
  locale,
  path,
  children,
}: {
  locale: Locale;
  path: string;
  children: React.ReactNode;
}) {
  const d = dictionary(locale);
  return (
    <>
      <StructuredData locale={locale} path={path} />
      <div className="osint-language" data-testid="osint-language">
        <LanguageToggle locale={locale} path={path} label={d.labels.language} />
      </div>
      {children}
    </>
  );
}
