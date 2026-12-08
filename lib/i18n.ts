export const locales = ["en", "sw", "fr", "es", "de", "ja", "pt"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "en";

/** A manual language choice is stored here and always takes precedence over detection. */
export const LOCALE_STORAGE_KEY = "osint-framework-locale";

export const localeNames: Record<Locale, string> = {
  en: "English",
  sw: "Kiswahili",
  fr: "Français",
  es: "Español",
  de: "Deutsch",
  ja: "日本語",
  pt: "Português",
};

/** Open Graph locale codes (language_TERRITORY) for `og:locale`. */
export const ogLocales: Record<Locale, string> = {
  en: "en_GB",
  sw: "sw_KE",
  fr: "fr_FR",
  es: "es_ES",
  de: "de_DE",
  ja: "ja_JP",
  pt: "pt_PT",
};

export function isLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value);
}

/** Match a browser language tag such as "sw-TZ" or "pt_BR" to a supported locale. */
export function localeFromLanguageTag(tag: string): Locale | undefined {
  const base = tag.trim().toLowerCase().split(/[-_]/)[0];
  return isLocale(base) ? base : undefined;
}

/** Pick the first supported locale from browser preferences, in priority order. */
export function detectLocale(languages: readonly string[]): Locale | undefined {
  for (const tag of languages) {
    const locale = localeFromLanguageTag(tag);
    if (locale) return locale;
  }
  return undefined;
}
