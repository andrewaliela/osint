"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { detectLocale, isLocale, LOCALE_STORAGE_KEY } from "@/lib/i18n";
import { localePath } from "@/lib/site";

/** Mounted only on the unprefixed root route. A stored manual choice wins;
 *  otherwise the browser's language preferences choose the locale. */
export function LocaleRedirect() {
  const router = useRouter();

  useEffect(() => {
    let stored: string | null = null;
    try {
      stored = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    } catch {
      // Ignore blocked storage and fall back to browser detection.
    }

    const preferred =
      stored && isLocale(stored)
        ? stored
        : detectLocale([...(navigator.languages ?? []), navigator.language]);

    if (preferred && preferred !== "en") {
      router.replace(localePath(preferred));
    }
  }, [router]);

  return null;
}
