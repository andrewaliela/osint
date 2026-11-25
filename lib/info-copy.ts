import type { Locale } from "./i18n";

/** Short localized leads for the static information pages. Technical reference
 *  sections below are intentionally in English, the language of the API. */
export type InfoCopy = {
  docsTitle: string;
  docsLead: string;
  privacyTitle: string;
  privacyLead: string;
  back: string;
};

export const infoCopy: Record<Locale, InfoCopy> = {
  en: {
    docsTitle: "Documentation & API reference",
    docsLead: "How the live globe works, which feeds it consumes, and what each status actually means.",
    privacyTitle: "Privacy",
    privacyLead: "What this site requests, what it stores, and what it never does with your data.",
    back: "Back to the globe",
  },
  sw: {
    docsTitle: "Nyaraka na marejeleo ya API",
    docsLead: "Jinsi globu ya moja kwa moja inavyofanya kazi, vyanzo inavyotumia, na maana ya kila hali.",
    privacyTitle: "Faragha",
    privacyLead: "Site hii inaomba nini, inahifadhi nini, na hairuhusiwi kufanya nini na data yako.",
    back: "Rudi kwenye globu",
  },
  fr: {
    docsTitle: "Documentation & référence API",
    docsLead: "Comment fonctionne le globe en direct, quelles sources il utilise et ce que signifie chaque état.",
    privacyTitle: "Confidentialité",
    privacyLead: "Ce que ce site demande, ce qu'il conserve et ce qu'il ne fait jamais de vos données.",
    back: "Retour au globe",
  },
  es: {
    docsTitle: "Documentación y referencia de API",
    docsLead: "Cómo funciona el globo en directo, qué fuentes consume y qué significa cada estado.",
    privacyTitle: "Privacidad",
    privacyLead: "Qué solicita este sitio, qué almacena y qué nunca hace con sus datos.",
    back: "Volver al globo",
  },
  de: {
    docsTitle: "Dokumentation & API-Referenz",
    docsLead: "Wie der Live-Globus funktioniert, welche Quellen er nutzt und was jeder Status wirklich bedeutet.",
    privacyTitle: "Datenschutz",
    privacyLead: "Was diese Seite anfordert, was sie speichert und was sie niemals mit Ihren Daten tut.",
    back: "Zurück zum Globus",
  },
  ja: {
    docsTitle: "ドキュメントと API リファレンス",
    docsLead: "ライブグローブの仕組み、使用するソース、各ステータスの正確な意味。",
    privacyTitle: "プライバシー",
    privacyLead: "このサイトが要求するもの、保存するもの、そしてあなたのデータで決して行わないこと。",
    back: "グローブに戻る",
  },
  pt: {
    docsTitle: "Documentação e referência da API",
    docsLead: "Como funciona o globo em direto, que fontes utiliza e o que significa cada estado.",
    privacyTitle: "Privacidade",
    privacyLead: "O que este site pede, o que guarda e o que nunca faz com os seus dados.",
    back: "Voltar ao globo",
  },
};
