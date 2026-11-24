import Link from "next/link";
import { dictionary } from "@/lib/dictionaries";
import { locales, localeNames, type Locale } from "@/lib/i18n";
import { localePath } from "@/lib/site";
import { StructuredData } from "./structured-data";

/** Shared public shell: structured data, language navigation, notices and footer. */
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
        <nav aria-label={d.labels.language} className="flex flex-wrap justify-end gap-x-4 gap-y-1 text-xs">
          {locales.map((l) => (
            <Link
              key={l}
              href={localePath(l, path)}
              hrefLang={l}
              lang={l}
              aria-current={l === locale ? "page" : undefined}
              className={l === locale ? "font-semibold text-emerald-300" : "text-slate-400 hover:text-slate-100"}
            >
              {localeNames[l]}
            </Link>
          ))}
        </nav>
      </header>

      <p role="note" className="notice mx-auto w-full max-w-5xl px-6 py-3 text-center text-xs text-amber-200">
        {d.draftNotice}
      </p>
      {d.translationNotice ? (
        <p role="note" className="mx-auto w-full max-w-5xl px-6 pb-3 text-center text-xs text-amber-200/80">
          {d.translationNotice}
        </p>
      ) : null}

      <div className="flex-1">{children}</div>

      <footer className="px-6 py-8 text-center text-xs text-slate-500">
        &copy; {new Date().getUTCFullYear()} Raven Innovations. {d.footer}
      </footer>
    </div>
  );
}
