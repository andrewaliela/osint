import type { Locale } from "./i18n";

export type Feature = { title: string; body: string };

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
  features: Feature[];
};

const en: Dictionary = {
  siteName: "Raven OSINT",
  siteDescription: "Explore Raven's open-source intelligence workflows: passive reconnaissance, entity resolution and source verification for African markets.",
  heroEyebrow: "Capability showcase",
  heroTitle: "Open-source intelligence, built for the field",
  summary: "Raven brings passive collection, entity resolution and source verification together into one defensible OSINT workflow. This site explains how the pieces fit together; it does not collect data or run investigations.",
  featureTitle: "What this surface covers",
  featureIntro: "Six connected capabilities that turn public evidence into clear, reviewable findings.",
  noteTitle: "Use only where you are authorised",
  noteBody: "This surface explains capability, not permission. Every investigation must stay within lawful, authorised scope.",
  labels: { language: "Language", home: "Home" },
  footer: "Open-source intelligence for African markets.",
  features: [
    { title: "Passive reconnaissance", body: "Map public surfaces without touching the target; every observation is attributed to a source." },
    { title: "Entity resolution", body: "Link people, organisations, domains and infrastructure into one defensible picture." },
    { title: "Source verification", body: "Score source reliability and record provenance so findings can be challenged and reproduced." },
    { title: "Geo-context", body: "Place events and assets on a map with location confidence and time context." },
    { title: "Timeline analysis", body: "Order evidence chronologically to show what was known, and when." },
    { title: "Defensible reporting", body: "Export findings with citations and a review trail suitable for hand-off." },
  ],
};

export const dictionaries: Record<Locale, Dictionary> = {
  en,
  sw: {
    siteName: "Raven OSINT",
    siteDescription: "Gundua mtiririko wa kazi wa ujasusi wa chanzo wazi wa Raven: upelelezi usioingilia, utambuzi wa vyombo na uthibitishaji wa vyanzo kwa masoko ya Afrika.",
    heroEyebrow: "Onyesho la uwezo",
    heroTitle: "Ujasusi wa chanzo wazi, uliojengwa kwa uwanja",
    summary: "Raven inakusanya ukusanyaji usioingilia, utambuzi wa vyombo na uthibitishaji wa vyanzo katika mtiririko mmoja wa kazi wa OSINT unaoweza kuteteleka. Tovuti hii inaeleza jinsi sehemu zinavyoungana; haikusanyi data wala kufanya uchunguzi.",
    featureTitle: "Ukurasa huu unazingatia nini",
    featureIntro: "Uwezo sita unaoungana ili kubadilisha ushahidi wa umma kuwa matokeo wazi na yanayoweza kukaguliwa.",
    noteTitle: "Tumia tu ambapo umeidhinishwa",
    noteBody: "Ukurasa huu unaeleza uwezo, si ruhusa. Kila uchunguzi lazima ubaki ndani ya mipango halali na iliyoidhinishwa.",
    labels: { language: "Lugha", home: "Nyumbani" },
    footer: "Ujasusi wa chanzo wazi kwa masoko ya Afrika.",
    features: [
      { title: "Upelelezi usioingilia", body: "Panga nyuso za umma bila kugusa lengwa; kila kitu kinachozingatiwa kinatolewa kwa chanzo chake." },
      { title: "Utambuzi wa vyombo", body: "Unganisha watu, mashirika, vikoa na miundombinu kuwa picha moja inayoweza kuteteleka." },
      { title: "Uthibitishaji wa vyanzo", body: "Tathmini uaminifu wa chanzo na rekodi asili yake ili matokeo yaweze kupingwa na kurudiwa." },
      { title: "Muktadha wa kijiografia", body: "Weka matukio na mali kwenye ramani pamoja na uaminifu wa eneo na muktadha wa wakati." },
      { title: "Uchambuzi wa wakati", body: "Panga ushahidi kwa mpangilio wa wakati ili kuonyesha kilichojulikana, na lini." },
      { title: "Ripoti inayoteteleka", body: "Toa matokeo yakiwa na marejeleo na njia ya ukaguzi inayofaa kwa mkabidhiano." },
    ],
  },
  fr: {
    siteName: "Raven OSINT",
    siteDescription: "Découvrez les flux de renseignement de sources ouvertes de Raven : reconnaissance passive, résolution d’entités et vérification des sources pour les marchés africains.",
    heroEyebrow: "Démonstration de capacités",
    heroTitle: "Le renseignement de sources ouvertes, pensé pour le terrain",
    summary: "Raven réunit la collecte passive, la résolution d’entités et la vérification des sources dans un même flux OSINT défendable. Ce site explique comment les éléments s’articulent ; il ne collecte aucune donnée et ne mène aucune enquête.",
    featureTitle: "Ce que couvre cette surface",
    featureIntro: "Six capacités complémentaires qui transforment des preuves publiques en conclusions claires et vérifiables.",
    noteTitle: "N’utilisez que dans un cadre autorisé",
    noteBody: "Cette surface illustre une capacité, pas une autorisation. Toute enquête doit rester dans un cadre légal et autorisé.",
    labels: { language: "Langue", home: "Accueil" },
    footer: "Le renseignement de sources ouvertes pour les marchés africains.",
    features: [
      { title: "Reconnaissance passive", body: "Cartographiez les surfaces publiques sans toucher à la cible ; chaque observation est attribuée à sa source." },
      { title: "Résolution d’entités", body: "Reliez personnes, organisations, domaines et infrastructures en une seule image défendable." },
      { title: "Vérification des sources", body: "Évaluez la fiabilité d’une source et consignez sa provenance pour que les conclusions puissent être contestées et reproduites." },
      { title: "Contexte géographique", body: "Placez événements et actifs sur une carte avec un degré de confiance et un contexte temporel." },
      { title: "Analyse chronologique", body: "Ordonnez les preuves dans le temps pour montrer ce qui était connu, et quand." },
      { title: "Rapport défendable", body: "Exportez les conclusions avec leurs citations et une piste de révision adaptée à la transmission." },
    ],
  },
  es: {
    siteName: "Raven OSINT",
    siteDescription: "Descubre los flujos de inteligencia de fuentes abiertas de Raven: reconocimiento pasivo, resolución de entidades y verificación de fuentes para los mercados africanos.",
    heroEyebrow: "Muestra de capacidades",
    heroTitle: "Inteligencia de fuentes abiertas, creada para el campo",
    summary: "Raven reúne la recopilación pasiva, la resolución de entidades y la verificación de fuentes en un único flujo de trabajo OSINT defendible. Este sitio explica cómo encajan las piezas; no recopila datos ni realiza investigaciones.",
    featureTitle: "Qué cubre esta sección",
    featureIntro: "Seis capacidades conectadas que convierten la evidencia pública en hallazgos claros y revisables.",
    noteTitle: "Úsalo solo donde tengas autorización",
    noteBody: "Esta sección ilustra una capacidad, no un permiso. Toda investigación debe mantenerse dentro de un marco legal y autorizado.",
    labels: { language: "Idioma", home: "Inicio" },
    footer: "Inteligencia de fuentes abiertas para los mercados africanos.",
    features: [
      { title: "Reconocimiento pasivo", body: "Mapea las superficies públicas sin interactuar con el objetivo; cada observación se atribuye a una fuente." },
      { title: "Resolución de entidades", body: "Vincula personas, organizaciones, dominios e infraestructuras en una sola imagen defendible." },
      { title: "Verificación de fuentes", body: "Valora la fiabilidad de la fuente y registra su procedencia para que los hallazgos puedan cuestionarse y repetirse." },
      { title: "Contexto geográfico", body: "Sitúa eventos y activos en un mapa con confianza de ubicación y contexto temporal." },
      { title: "Análisis cronológico", body: "Ordena las pruebas en el tiempo para mostrar qué se sabía y cuándo." },
      { title: "Informes defendibles", body: "Exporta los hallazgos con citas y un registro de revisión adecuado para su entrega." },
    ],
  },
  de: {
    siteName: "Raven OSINT",
    siteDescription: "Entdecken Sie Ravens Workflows für Open-Source-Intelligence: passive Aufklärung, Entitätsauflösung und Quellenverifikation für afrikanische Märkte.",
    heroEyebrow: "Fähigkeiten im Überblick",
    heroTitle: "Open-Source-Intelligence, gemacht für den Einsatz",
    summary: "Raven führt passive Sammlung, Entitätsauflösung und Quellenverifikation zu einem belastbaren OSINT-Workflow zusammen. Diese Seite erklärt, wie die Bausteine zusammenspielen; sie sammelt keine Daten und führt keine Ermittlungen durch.",
    featureTitle: "Was diese Seite abdeckt",
    featureIntro: "Sechs miteinander verbundene Fähigkeiten, die öffentliche Belege in klare, nachprüfbare Ergebnisse übersetzen.",
    noteTitle: "Nur dort nutzen, wo Sie dazu berechtigt sind",
    noteBody: "Diese Seite zeigt eine Fähigkeit, keine Erlaubnis. Jede Untersuchung muss innerhalb eines rechtmäßigen und autorisierten Rahmens bleiben.",
    labels: { language: "Sprache", home: "Startseite" },
    footer: "Open-Source-Intelligence für afrikanische Märkte.",
    features: [
      { title: "Passive Aufklärung", body: "Kartieren Sie öffentlich zugängliche Flächen, ohne das Ziel zu berühren; jede Beobachtung ist einer Quelle zugeordnet." },
      { title: "Entitätsauflösung", body: "Verbinden Sie Personen, Organisationen, Domains und Infrastruktur zu einem belastbaren Gesamtbild." },
      { title: "Quellenverifikation", body: "Bewerten Sie die Zuverlässigkeit von Quellen und dokumentieren Sie deren Herkunft, damit Ergebnisse angefochten und reproduziert werden können." },
      { title: "Geografischer Kontext", body: "Verorten Sie Ereignisse und Objekte auf einer Karte – mit Vertrauenswert und zeitlichem Kontext." },
      { title: "Zeitstrahlanalyse", body: "Ordnen Sie Belege chronologisch, um zu zeigen, was bekannt war und wann." },
      { title: "Belastbare Berichte", body: "Exportieren Sie Ergebnisse mit Quellenangaben und einem Prüfpfad für die Übergabe." },
    ],
  },
  ja: {
    siteName: "Raven OSINT",
    siteDescription: "Raven のオープンソースインテリジェンスのワークフローを紹介します。アフリカ市場向けのパッシブ偵察、エンティティ解決、情報源の検証。",
    heroEyebrow: "能力紹介",
    heroTitle: "現場のために作られた、オープンソースインテリジェンス",
    summary: "Raven は、受動的な収集、エンティティ解決、情報源の検証を、説明責任を果たせる一つの OSINT ワークフローにまとめます。このサイトは各要素のつながりを説明するもので、データ収集や調査は行いません。",
    featureTitle: "このページで扱う範囲",
    featureIntro: "公開情報を、明確で検証可能な結果につなげる 6 つの連携した能力です。",
    noteTitle: "許可されている範囲でのみ使用してください",
    noteBody: "このページは能力を示すものであり、許可を与えるものではありません。すべての調査は、合法で承認された範囲内で行う必要があります。",
    labels: { language: "言語", home: "ホーム" },
    footer: "アフリカ市場向けのオープンソースインテリジェンス。",
    features: [
      { title: "パッシブ偵察", body: "対象に触れることなく公開面を把握し、すべての観測に情報源を紐付けます。" },
      { title: "エンティティ解決", body: "人物、組織、ドメイン、インフラを一つの説明可能な全体像に結び付けます。" },
      { title: "情報源の検証", body: "情報源の信頼性を評価し、出所を記録することで、結果を検証し再現できるようにします。" },
      { title: "地理コンテキスト", body: "位置の確度と時間の文脈を添えて、出来事や資産を地図上に示します。" },
      { title: "タイムライン分析", body: "証拠を時系列に並べ、何がいつ判明したかを示します。" },
      { title: "説明可能なレポート", body: "引用とレビュー記録を付けて結果を書き出し、引き渡しに備えます。" },
    ],
  },
  pt: {
    siteName: "Raven OSINT",
    siteDescription: "Conheça os fluxos de inteligência de fontes abertas da Raven: reconhecimento passivo, resolução de entidades e verificação de fontes para os mercados africanos.",
    heroEyebrow: "Vitrine de capacidades",
    heroTitle: "Inteligência de fontes abertas, feita para o campo",
    summary: "A Raven reúne a coleta passiva, a resolução de entidades e a verificação de fontes num único fluxo de trabalho OSINT defensável. Este site explica como as peças se encaixam; não coleta dados nem realiza investigações.",
    featureTitle: "O que esta página cobre",
    featureIntro: "Seis capacidades ligadas que transformam evidências públicas em conclusões claras e passíveis de revisão.",
    noteTitle: "Use apenas onde tiver autorização",
    noteBody: "Esta página ilustra uma capacidade, não uma permissão. Toda investigação deve permanecer dentro de um âmbito legal e autorizado.",
    labels: { language: "Idioma", home: "Início" },
    footer: "Inteligência de fontes abertas para os mercados africanos.",
    features: [
      { title: "Reconhecimento passivo", body: "Mapeie superfícies públicas sem tocar no alvo; cada observação é atribuída a uma fonte." },
      { title: "Resolução de entidades", body: "Ligue pessoas, organizações, domínios e infraestruturas numa única imagem defensável." },
      { title: "Verificação de fontes", body: "Avalie a fiabilidade da fonte e registe a proveniência para que os resultados possam ser questionados e reproduzidos." },
      { title: "Contexto geográfico", body: "Coloque eventos e ativos num mapa com confiança de localização e contexto temporal." },
      { title: "Análise de linha do tempo", body: "Ordene as evidências cronologicamente para mostrar o que se sabia e quando." },
      { title: "Relatórios defensáveis", body: "Exporte os resultados com citações e um registo de revisão adequado para entrega." },
    ],
  },
};

export function dictionary(locale: Locale): Dictionary {
  return dictionaries[locale] ?? dictionaries.en;
}
