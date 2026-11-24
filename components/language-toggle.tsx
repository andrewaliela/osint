"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { LOCALE_STORAGE_KEY, locales, localeNames, type Locale } from "@/lib/i18n";
import { localePath } from "@/lib/site";

/** Compact language control: one labelled button and a small accessible menu.
 *  The menu is mounted only while open, so the static HTML shows one language. */
export function LanguageToggle({
  locale,
  path,
  label,
}: {
  locale: Locale;
  path: string;
  label: string;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const firstItemRef = useRef<HTMLAnchorElement>(null);

  // Keep the document language aligned with the locale being rendered.
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  useEffect(() => {
    if (!open) return;
    firstItemRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };

    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [open]);

  function rememberChoice(next: Locale) {
    try {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, next);
    } catch {
      // Storage may be blocked; navigation still works for this visit.
    }
    setOpen(false);
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-label={`${label}: ${localeNames[locale]}`}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls="language-menu"
        onClick={() => setOpen((value) => !value)}
        className="flex items-center gap-2 rounded-md border border-white/15 px-3 py-2 text-xs text-slate-300 hover:border-emerald-300/60 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-300"
      >
        <span>{localeNames[locale]}</span>
        <span aria-hidden="true" className="text-[10px] text-emerald-300">
          {open ? "▲" : "▼"}
        </span>
      </button>

      {open ? (
        <div
          id="language-menu"
          role="menu"
          aria-label={label}
          className="absolute right-0 z-10 mt-2 w-40 rounded-lg border border-white/10 bg-[#0b1120] p-1 shadow-xl"
        >
          {locales.map((l, index) => (
            <Link
              key={l}
              ref={index === 0 ? firstItemRef : undefined}
              role="menuitem"
              href={localePath(l, path)}
              hrefLang={l}
              lang={l}
              aria-current={l === locale ? "true" : undefined}
              onClick={() => rememberChoice(l)}
              className={`block rounded-md px-3 py-2 text-xs ${
                l === locale
                  ? "bg-emerald-300/10 font-semibold text-emerald-300"
                  : "text-slate-300 hover:bg-white/5 hover:text-white"
              }`}
            >
              {localeNames[l]}
            </Link>
          ))}
        </div>
      ) : null}
    </div>
  );
}
