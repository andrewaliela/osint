import type { Locale } from "./i18n";

/** Placeholder copy. en/sw/fr are reviewed translations; es/de/ja/pt show
 *  English copy with a visible notice until a reviewed translation exists. */
export type Dictionary = {
  siteName: string;
  siteDescription: string;
  heroEyebrow: string;
  heroTitle: string;
  summary: string;
  featureTitle: string;
  featureIntro: string;
  noteTitle: string;
  noteBody: string;
  labels: { language: string; home: string };
  footer: string;
  draftNotice: string;
  translationNotice: string;
};

export type Feature = { title: string; body: string };

/** Role-specific item text is not localised; shown in English under every locale. */
export const features: Feature[] = [
  { title: "Passive reconnaissance", body: "Map public surfaces without touching the target; every observation is attributed to a source." },
  { title: "Entity resolution", body: "Link people, organisations, domains and infrastructure into one defensible picture." },
  { title: "Source verification", body: "Score source reliability and record provenance so findings can be challenged and reproduced." },
  { title: "Geo-context", body: "Place events and assets on a map with location confidence and time context." },
  { title: "Timeline analysis", body: "Order evidence chronologically to show what was known, and when." },
  { title: "Defensible reporting", body: "Export findings with citations and a review trail suitable for hand-off." },
];

export const reviewedLocales: Locale[] = ["en", "sw", "fr"];
export const placeholderLocales: Locale[] = ["es", "de", "ja", "pt"];

const en: Dictionary = {
  siteName: "Raven OSINT",
  siteDescription: "Raven's OSINT capability showcase: passive reconnaissance, entity resolution and source verification for African markets.",
  heroEyebrow: "Capability showcase",
  heroTitle: "Open-source intelligence, built for the field",
  summary: "A showcase of the OSINT workflows Raven is assembling: passive collection, entity resolution and source verification. This is placeholder copy pending owner review; no live collection runs from this static site.",
  featureTitle: "What this surface covers",
  featureIntro: "The intended areas of this surface, shown as placeholders.",
  noteTitle: "Use only where you are authorised",
  noteBody: "This surface illustrates capability, not permission. Investigations must stay within lawful, authorised scope.",
  labels: { language: "Languages", home: "Home" },
  footer: "Placeholder content. Details pending owner review.",
  draftNotice: "Placeholder content — provisional copy pending owner review.",
  translationNotice: "",
};

export const dictionaries: Record<Locale, Dictionary> = {
  en,
  sw: {
    siteName: "Raven OSINT",
    siteDescription: "Raven's OSINT capability showcase: passive reconnaissance, entity resolution and source verification for African markets.",
    heroEyebrow: "Onyesho la uwezo",
    heroTitle: "Ujasusi wa chanzo wazi, uliojengwa kwa uwanja",
    summary: "Onyesho la mtiririko wa kazi wa OSINT unaokusanywa na Raven: ukusanyaji usioingilia, utambuzi wa vyombo na uthibitishaji wa vyanzo. Nakala hii ni ya muda; hakuna ukusanyaji wa moja kwa moja kwenye tovuti hii tuli.",
    featureTitle: "Inazingatia nini",
    featureIntro: "Maeneo yaliyopangwa ya ukurasa huu, yalionyeshwa kama muda.",
    noteTitle: "Tumia tu ambapo umeidhinishwa",
    noteBody: "Ukurasa huu unaonyesha uwezo, si ruhusa. Uchunguzi lazima ubaki ndani ya mipango halali na iliyoidhinishwa.",
    labels: { language: "Lugha", home: "Nyumbani" },
    footer: "Maudhui ya muda. Maelezo yanasubiri ukaguzi wa mmiliki.",
    draftNotice: "Maudhui ya muda — nakala inasubiri ukaguzi wa mmiliki.",
    translationNotice: "",
  },
  fr: {
    siteName: "Raven OSINT",
    siteDescription: "Raven's OSINT capability showcase: passive reconnaissance, entity resolution and source verification for African markets.",
    heroEyebrow: "Démonstration de capacités",
    heroTitle: "Le renseignement de sources ouvertes, pensé pour le terrain",
    summary: "Une démonstration des flux OSINT que Raven assemble : collecte passive, résolution d’entités et vérification des sources. Ces textes sont provisoires ; aucune collecte en direct ne s’exécute depuis ce site statique.",
    featureTitle: "Ce que couvre cette surface",
    featureIntro: "Les domaines prévus de cette surface, présentés à titre provisoire.",
    noteTitle: "N’utilisez que dans un cadre autorisé",
    noteBody: "Cette surface illustre une capacité, pas une autorisation. Toute enquête doit rester dans un cadre légal et autorisé.",
    labels: { language: "Langues", home: "Accueil" },
    footer: "Contenu provisoire. Détails en attente de validation.",
    draftNotice: "Contenu provisoire — texte en attente de validation par le propriétaire.",
    translationNotice: "",
  },
  es: { ...en, translationNotice: "Traducción provisional: se muestra el texto en inglés hasta que haya una traducción revisada." },
  de: { ...en, translationNotice: "Platzhalterübersetzung: Es wird englischer Text angezeigt, bis eine geprüfte Übersetzung vorliegt." },
  ja: { ...en, translationNotice: "仮訳: レビュー済みの翻訳が利用できるまで英語のテキストを表示しています。" },
  pt: { ...en, translationNotice: "Tradução provisória: o texto em inglês é mostrado até existir uma tradução revista." },
};

export function dictionary(locale: Locale): Dictionary {
  return dictionaries[locale] ?? dictionaries.en;
}
