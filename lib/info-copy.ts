import type { Locale } from "./i18n";

/** Short localized leads for the static information pages. */
export type InfoCopy = {
  docsTitle: string;
  docsLead: string;
  privacyTitle: string;
  privacyLead: string;
  back: string;
};

export const infoCopy: Record<Locale, InfoCopy> = {
  en: {
    docsTitle: "How this view works",
    docsLead: "What this open-source intelligence view shows, where the observations come from, and what each status means.",
    privacyTitle: "Privacy",
    privacyLead: "What this site requests, what it keeps, and what it never does with your data.",
    back: "Back to the globe",
  },
  sw: {
    docsTitle: "Jinsi mtazamo huu unavyofanya kazi",
    docsLead: "Uwezo wa OSINT wa Open Source Intelligence unaonyesha nini, taarifa zinatoka wapi, na kila hali inamaanisha nini.",
    privacyTitle: "Faragha",
    privacyLead: "Site hii inaomba nini, inahifadhi nini, na hairuhusiwi kufanya nini na data yako.",
    back: "Rudi kwenye globu",
  },
  fr: {
    docsTitle: "Comment fonctionne cette vue",
    docsLead: "Ce que montre la capacité OSINT d'Open Source Intelligence, d'où viennent les observations et ce que signifie chaque état.",
    privacyTitle: "Confidentialité",
    privacyLead: "Ce que ce site demande, ce qu'il conserve et ce qu'il ne fait jamais de vos données.",
    back: "Retour au globe",
  },
  es: {
    docsTitle: "Cómo funciona esta vista",
    docsLead: "Qué muestra la capacidad OSINT de Open Source Intelligence, de dónde vienen las observaciones y qué significa cada estado.",
    privacyTitle: "Privacidad",
    privacyLead: "Qué solicita este sitio, qué conserva y qué nunca hace con sus datos.",
    back: "Volver al globo",
  },
  de: {
    docsTitle: "So funktioniert diese Ansicht",
    docsLead: "Was Open Source Intelligences OSINT-Fähigkeit zeigt, woher die Beobachtungen stammen und was jeder Status bedeutet.",
    privacyTitle: "Datenschutz",
    privacyLead: "Was diese Seite anfordert, was sie speichert und was sie niemals mit Ihren Daten tut.",
    back: "Zurück zum Globus",
  },
  ja: {
    docsTitle: "この表示の仕組み",
    docsLead: "Open Source Intelligence の OSINT 機能が何を示し、観測がどこから来て、各状態が何を意味するか。",
    privacyTitle: "プライバシー",
    privacyLead: "このサイトが要求するもの、保存するもの、そしてあなたのデータで決して行わないこと。",
    back: "グローブに戻る",
  },
  pt: {
    docsTitle: "Como funciona esta vista",
    docsLead: "O que a capacidade OSINT da Open Source Intelligence mostra, de onde vêm as observações e o que significa cada estado.",
    privacyTitle: "Privacidade",
    privacyLead: "O que este site pede, o que guarda e o que nunca faz com os seus dados.",
    back: "Voltar ao globo",
  },
};
