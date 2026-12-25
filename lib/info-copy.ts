import type { Locale } from "./i18n";

/** Short localized leads for the static information pages. */
export type InfoCopy = {
  docsTitle: string;
  docsLead: string;
  privacyTitle: string;
  privacyLead: string;
  aupTitle: string;
  aupLead: string;
  legalTerms: string;
  back: string;
};

export const infoCopy: Record<Locale, InfoCopy> = {
  "en": {
    "docsTitle": "How this view works",
    "docsLead": "What this open-source intelligence view shows, where the observations come from, and what each status means.",
    "privacyTitle": "Privacy",
    "privacyLead": "What this site requests, what it keeps, and what it never does with your data.",
    "back": "Back to the globe",
    "aupTitle": "Acceptable use",
    "aupLead": "What you may and may not do with this public intelligence view, and how to report misuse.",
    "legalTerms": "Undertake only lawful, authorised investigation. Do not use this site to stalk, harass, identify private individuals, track people in camera feeds, or attempt to circumvent privacy or access controls. Do not scrape, overload or bypass rate limits. Public observations are not permission to act against a target."
  },
  "sw": {
    "docsTitle": "Jinsi mtazamo huu unavyofanya kazi",
    "docsLead": "Uwezo wa OSINT wa Open Source Intelligence unaonyesha nini, taarifa zinatoka wapi, na kila hali inamaanisha nini.",
    "privacyTitle": "Faragha",
    "privacyLead": "Site hii inaomba nini, inahifadhi nini, na hairuhusiwi kufanya nini na data yako.",
    "back": "Rudi kwenye globu",
    "aupTitle": "Matumizi yanayokubalika",
    "aupLead": "Unachoweza na usichoweza kufanya na mtazamo huu wa umma wa taarifa, na jinsi ya kuripoti matumizi mabaya.",
    "legalTerms": "Fanya uchunguzi halali na ulioidhinishwa pekee. Usitumie tovuti hii kufuatilia, kusumbua, kutambua watu binafsi, kufuatilia watu kwenye picha za kamera, au kujaribu kuzunguka faragha au udhibiti wa ufikiaji. Usifanye scraping, kuzidisha au kuzunguka mipaka ya maombi. Taarifa za umma si ruhusa ya kuchukua hatua dhidi ya lengo."
  },
  "fr": {
    "docsTitle": "Comment fonctionne cette vue",
    "docsLead": "Ce que montre la capacité OSINT d'Open Source Intelligence, d'où viennent les observations et ce que signifie chaque état.",
    "privacyTitle": "Confidentialité",
    "privacyLead": "Ce que ce site demande, ce qu'il conserve et ce qu'il ne fait jamais de vos données.",
    "back": "Retour au globe",
    "aupTitle": "Utilisation acceptable",
    "aupLead": "Ce que vous pouvez et ne pouvez pas faire avec cette vue publique du renseignement, et comment signaler un abus.",
    "legalTerms": "Menez uniquement une enquête licite et autorisée. N'utilisez pas ce site pour traquer, harceler, identifier des personnes privées, suivre des personnes dans des flux de caméras ou contourner la vie privée ou les contrôles d'accès. Ne récupérez pas massivement les données, ne saturez pas le service et ne contournez pas les limites. Une observation publique n'est pas une permission d'agir contre une cible."
  },
  "es": {
    "docsTitle": "Cómo funciona esta vista",
    "docsLead": "Qué muestra la capacidad OSINT de Open Source Intelligence, de dónde vienen las observaciones y qué significa cada estado.",
    "privacyTitle": "Privacidad",
    "privacyLead": "Qué solicita este sitio, qué conserva y qué nunca hace con sus datos.",
    "back": "Volver al globo",
    "aupTitle": "Uso aceptable",
    "aupLead": "Lo que puede y no puede hacer con esta vista pública de inteligencia, y cómo informar de un abuso.",
    "legalTerms": "Realice solo investigaciones lícitas y autorizadas. No use este sitio para acechar, acosar, identificar a personas privadas, seguir personas en cámaras ni eludir la privacidad o los controles de acceso. No extraiga datos masivamente, sature el servicio ni evada los límites. Una observación pública no es permiso para actuar contra un objetivo."
  },
  "de": {
    "docsTitle": "So funktioniert diese Ansicht",
    "docsLead": "Was Open Source Intelligences OSINT-Fähigkeit zeigt, woher die Beobachtungen stammen und was jeder Status bedeutet.",
    "privacyTitle": "Datenschutz",
    "privacyLead": "Was diese Seite anfordert, was sie speichert und was sie niemals mit Ihren Daten tut.",
    "back": "Zurück zum Globus",
    "aupTitle": "Zulässige Nutzung",
    "aupLead": "Was Sie mit dieser öffentlichen Intelligence-Ansicht tun dürfen und was nicht, und wie Sie Missbrauch melden.",
    "legalTerms": "Führen Sie nur rechtmäßige, autorisierte Untersuchungen durch. Nutzen Sie diese Seite nicht zum Nachstellen, Belästigen, Identifizieren privater Personen, Verfolgen von Personen in Kamerabildern oder Umgehen von Datenschutz- und Zugriffskontrollen. Kein massenhaftes Scraping, keine Überlastung und kein Umgehen von Limits. Öffentliche Beobachtungen sind keine Erlaubnis, gegen ein Ziel zu handeln."
  },
  "ja": {
    "docsTitle": "この表示の仕組み",
    "docsLead": "Open Source Intelligence の OSINT 機能が何を示し、観測がどこから来て、各状態が何を意味するか。",
    "privacyTitle": "プライバシー",
    "privacyLead": "このサイトが要求するもの、保存するもの、そしてあなたのデータで決して行わないこと。",
    "back": "グローブに戻る",
    "aupTitle": "利用規約",
    "aupLead": "この公開インテリジェンス表示でしてよいこと・してはいけないこと、および不正利用の報告方法。",
    "legalTerms": "合法的かつ許可された調査のみに使用してください。ストーキング、嫌がらせ、私人の特定、カメラ映像での人物追跡、プライバシーやアクセス制御の回避に使用してはなりません。大量スクレイピング、過負荷、レート制限の回避を禁止します。公開された観測は対象へ行動する許可ではありません。"
  },
  "pt": {
    "docsTitle": "Como funciona esta vista",
    "docsLead": "O que a capacidade OSINT da Open Source Intelligence mostra, de onde vêm as observações e o que significa cada estado.",
    "privacyTitle": "Privacidade",
    "privacyLead": "O que este site pede, o que guarda e o que nunca faz com os seus dados.",
    "back": "Voltar ao globo",
    "aupTitle": "Utilização aceitável",
    "aupLead": "O que pode e não pode fazer com esta vista pública de informação, e como reportar abuso.",
    "legalTerms": "Faça apenas investigação lícita e autorizada. Não use este site para perseguir, assediar, identificar pessoas privadas, seguir pessoas em câmaras ou contornar privacidade ou controlos de acesso. Não faça scraping massivo, sobrecarga nem evite limites. Observações públicas não são permissão para agir contra um alvo."
  }
};
