"use client";

import { useEffect } from "react";
import { LOCALE_STORAGE_KEY, locales, localeNames, type Locale } from "@/lib/i18n";
import { localePath } from "@/lib/site";

/**
 * Language control: one native select, matching the documentation site.
 * Choosing a language navigates to the same page in that locale and remembers
 * the choice for the next visit.
 */
export function LanguageToggle({
  locale,
  path,
  label,
}: {
  locale: Locale;
  path: string;
  label: string;
}) {
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  return (
    <label className="osint-lang">
      <svg
        viewBox="0 0 24 24"
        className="hidden h-4 w-4 shrink-0 text-slate-400 sm:block"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="10" />
        <path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" />
        <path d="M2 12h20" />
      </svg>
      <span className="sr-only">{label}</span>
      <select
        className="osint-lang-select"
        value={locale}
        aria-label={`${label}: ${localeNames[locale]}`}
        onChange={(event) => {
          const next = event.target.value as Locale;
          try {
            window.localStorage.setItem(LOCALE_STORAGE_KEY, next);
          } catch {
            // Storage may be blocked; navigation still works for this visit.
          }
          window.location.assign(localePath(next, path));
        }}
      >
        {locales.map((option) => (
          <option key={option} value={option}>
            {localeNames[option]}
          </option>
        ))}
      </select>
    </label>
  );
}
