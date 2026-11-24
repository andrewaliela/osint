import Link from "next/link";
import { dictionary } from "@/lib/dictionaries";
import type { Locale } from "@/lib/i18n";
import { localePath } from "@/lib/site";
import { LanguageToggle } from "./language-toggle";
import { StructuredData } from "./structured-data";

/** Shared public shell: structured data, compact language control and footer. */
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
    <div className="site-shell flex min-h-screen flex-col">
      <StructuredData locale={locale} path={path} />
      <header className="flex flex-wrap items-center justify-between gap-4 px-6 py-5 sm:px-10">
        <Link href={localePath(locale)} className="text-sm font-semibold uppercase tracking-[0.3em] text-white">
          {d.siteName}
        </Link>
        <nav aria-label={d.labels.language} className="flex justify-end text-xs">
          <LanguageToggle locale={locale} path={path} label={d.labels.language} />
        </nav>
      </header>

      <div className="flex-1">{children}</div>

      <footer className="px-6 py-8 text-center text-xs text-slate-500">
        &copy; {new Date().getUTCFullYear()} Raven Innovations. {d.footer}
      </footer>
    </div>
  );
}
