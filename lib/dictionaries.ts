import type { LayerGroup, LayerId } from "./osint-data";
import type { Locale } from "./i18n";

export type Feature = { title: string; body: string };

export type GlobeDictionary = {
  title: string;
  sampleBadge: string;
  layerPanelTitle: string;
  layerGroups: Record<LayerGroup, string>;
  layerNames: Record<LayerId, string>;
  status: { demo: string; live: string; degraded: string };
  resetView: string;
  zoomIn: string;
  zoomOut: string;
  rotateLeft: string;
  rotateRight: string;
  globe: string;
  mercator: string;
  details: string;
  close: string;
  entities: string;
  zulu: string;
  selectionTitle: string;
  selectionHint: string;
  feedTitle: string;
  feedHint: string;
  noSelection: string;
  scanHint: string;
  sampleNoteTitle: string;
  sampleNoteBody: string;
  attribution: string;
  mapUnavailable: string;
  loading: { status: string; ready: string; failed: string };
};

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
  globe: GlobeDictionary;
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
  globe: {
    title: "OSINT globe",
    sampleBadge: "SAMPLE DATA",
    layerPanelTitle: "Intelligence layers",
    layerGroups: { mobility: "Mobility", infrastructure: "Infrastructure", events: "Events", signals: "Signals" },
    layerNames: {
      aviation: "Aviation", maritime: "Maritime", satellites: "Satellites", cctv: "Public cameras",
      seismic: "Earthquakes (sample)", seismicLive: "Earthquakes (USGS)", fires: "Fires",
      cyber: "Cyber signals", news: "News events", conflict: "Conflict zones", cables: "Submarine cables",
    },
    status: { demo: "DEMO", live: "LIVE", degraded: "DEGRADED" },
    resetView: "Reset view", zoomIn: "Zoom in", zoomOut: "Zoom out",
    rotateLeft: "Rotate left", rotateRight: "Rotate right", globe: "Globe", mercator: "Mercator",
    details: "Details", close: "Close", entities: "entities", zulu: "ZULU",
    selectionTitle: "Selected entity", selectionHint: "Click a marker to inspect a sample record.",
    feedTitle: "Intel feed", feedHint: "Selection and layer activity appear here.",
    noSelection: "No entity selected",
    scanHint: "The animated sweep is visual only — no live collection.",
    sampleNoteTitle: "About this demonstration",
    sampleNoteBody: "The globe uses hand-authored sample records and an optional keyless USGS earthquake feed. It demonstrates Raven's OSINT interface; it collects no data and makes no real-time claim. Visual patterns are adapted from OSIRIS (MIT) and functional ideas from God's Eye View (MIT code only — no third-party datasets are bundled).",
    attribution: "Map © CARTO / OpenStreetMap contributors · MapLibre GL JS (BSD-3) · Sample records by Raven",
    mapUnavailable: "3D map unavailable: WebGL could not start. The HUD stays visible in limited mode; sample layers remain listed on the left.",
      loading: { status: "Acquiring basemap · aligning layers", ready: "Globe ready", failed: "3D view unavailable — limited mode" },
  },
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
    globe: {
      title: "Globe ya OSINT",
      sampleBadge: "DATA YA MFANO",
      layerPanelTitle: "Safu za ujasusi",
      layerGroups: { mobility: "Usafiri", infrastructure: "Miundombinu", events: "Matukio", signals: "Ishara" },
      layerNames: {
        aviation: "Anga", maritime: "Bahari", satellites: "Satelaiti", cctv: "Kamera za umma",
        seismic: "Matetemeko (mfano)", seismicLive: "Matetemeko (USGS)", fires: "Moto",
        cyber: "Ishara za mtandao", news: "Habari", conflict: "Maeneo ya mgogoro", cables: "Cable za chini ya bahari",
      },
      status: { demo: "MFANO", live: "WAWASI", degraded: "HAIJAKAMILIKA" },
      resetView: "Rudisha mtazamo", zoomIn: "Kuza", zoomOut: "Punguza",
      rotateLeft: "Zungusha kushoto", rotateRight: "Zungusha kulia", globe: "Dunia", mercator: "Mercator",
      details: "Maelezo", close: "Funga", entities: "vitu", zulu: "ZULU",
      selectionTitle: "Kitu kilichochaguliwa", selectionHint: "Bofya alama ili kutazama rekodi ya mfano.",
      feedTitle: "Mkondo wa ujasusi", feedHint: "Uchaguzi na shughuli za safu zinaonekana hapa.",
      noSelection: "Hakuna kitu kilichochaguliwa",
      scanHint: "Uhuishaji wa skan ni taswira tu — hakukusanyi data.",
      sampleNoteTitle: "Kuhusu onyesho hili",
      sampleNoteBody: "Globe hii inatumia rekodi za mfano zilizoandikwa kwa mkono na chanzo cha hiari cha USGS. Inaonyesha kiolesura cha OSINT cha Raven; haikusanyi data wala kudai hali ya wakati halisi.",
      attribution: "Ramani © CARTO / washiriki wa OpenStreetMap · MapLibre GL JS (BSD-3) · Rekodi za mfano na Raven",
      mapUnavailable: "Ramani ya 3D haipatikani: WebGL haikuweza kuanza. HUD inabaki katika hali ndogo; safu za mfano zimeorodheshwa kushoto.",
      loading: { status: "Inapata ramani · inapanga safu", ready: "Globe iko tayari", failed: "Mtazamo wa 3D haupatikani — hali ndogo" },
    },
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
    globe: {
      title: "Globe OSINT",
      sampleBadge: "DONNÉES D'EXEMPLE",
      layerPanelTitle: "Couches de renseignement",
      layerGroups: { mobility: "Mobilité", infrastructure: "Infrastructures", events: "Événements", signals: "Signaux" },
      layerNames: {
        aviation: "Aviation", maritime: "Maritime", satellites: "Satellites", cctv: "Caméras publiques",
        seismic: "Séismes (exemple)", seismicLive: "Séismes (USGS)", fires: "Incendies",
        cyber: "Signaux cyber", news: "Événements d'actualité", conflict: "Zones de conflit", cables: "Câbles sous-marins",
      },
      status: { demo: "EXEMPLE", live: "EN DIRECT", degraded: "DÉGRADÉ" },
      resetView: "Réinitialiser la vue", zoomIn: "Zoom avant", zoomOut: "Zoom arrière",
      rotateLeft: "Rotation gauche", rotateRight: "Rotation droite", globe: "Globe", mercator: "Mercator",
      details: "Détails", close: "Fermer", entities: "entités", zulu: "ZULU",
      selectionTitle: "Entité sélectionnée", selectionHint: "Cliquez sur un marqueur pour consulter un exemple.",
      feedTitle: "Flux de renseignement", feedHint: "La sélection et l'activité des couches s'affichent ici.",
      noSelection: "Aucune entité sélectionnée",
      scanHint: "L'animation de balayage est purement visuelle — aucune collecte en direct.",
      sampleNoteTitle: "À propos de cette démonstration",
      sampleNoteBody: "Ce globe utilise des exemples rédigés à la main et, en option, le flux USGS sans clé. Il illustre l'interface OSINT de Raven ; il ne collecte aucune donnée et ne prétend pas couvrir l'actualité en temps réel.",
      attribution: "Carte © CARTO / contributeurs OpenStreetMap · MapLibre GL JS (BSD-3) · Exemples par Raven",
      mapUnavailable: "Carte 3D indisponible : WebGL n'a pas pu démarrer. Le HUD reste affiché en mode limité ; les couches d'exemple restent listées à gauche.",
      loading: { status: "Chargement du fond de carte · alignement des couches", ready: "Globe prêt", failed: "Vue 3D indisponible — mode limité" },
    },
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
    globe: {
      title: "Globo OSINT",
      sampleBadge: "DATOS DE EJEMPLO",
      layerPanelTitle: "Capas de inteligencia",
      layerGroups: { mobility: "Movilidad", infrastructure: "Infraestructura", events: "Eventos", signals: "Señales" },
      layerNames: {
        aviation: "Aviación", maritime: "Marítimo", satellites: "Satélites", cctv: "Cámaras públicas",
        seismic: "Terremotos (ejemplo)", seismicLive: "Terremotos (USGS)", fires: "Incendios",
        cyber: "Señales cibernéticas", news: "Eventos noticiosos", conflict: "Zonas de conflicto", cables: "Cables submarinos",
      },
      status: { demo: "EJEMPLO", live: "EN VIVO", degraded: "DEGRADADO" },
      resetView: "Restablecer vista", zoomIn: "Acercar", zoomOut: "Alejar",
      rotateLeft: "Girar a la izquierda", rotateRight: "Girar a la derecha", globe: "Globo", mercator: "Mercator",
      details: "Detalles", close: "Cerrar", entities: "entidades", zulu: "ZULU",
      selectionTitle: "Entidad seleccionada", selectionHint: "Haga clic en un marcador para ver un registro de ejemplo.",
      feedTitle: "Flujo de inteligencia", feedHint: "Aquí aparecen la selección y la actividad de las capas.",
      noSelection: "Ninguna entidad seleccionada",
      scanHint: "El barrido animado es solo visual: no recopila datos.",
      sampleNoteTitle: "Sobre esta demostración",
      sampleNoteBody: "Este globo usa registros de ejemplo creados a mano y, de forma opcional, el feed de USGS sin clave. Muestra la interfaz OSINT de Raven; no recopila datos ni afirma cobertura en tiempo real.",
      attribution: "Mapa © CARTO / colaboradores de OpenStreetMap · MapLibre GL JS (BSD-3) · Ejemplos de Raven",
      mapUnavailable: "Mapa 3D no disponible: WebGL no pudo iniciarse. El HUD permanece en modo limitado; las capas de ejemplo siguen a la izquierda.",
      loading: { status: "Cargando el mapa base · alineando capas", ready: "Globo listo", failed: "Vista 3D no disponible — modo limitado" },
    },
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
    globe: {
      title: "OSINT-Globus",
      sampleBadge: "BEISPIELDATEN",
      layerPanelTitle: "Intelligenz-Ebenen",
      layerGroups: { mobility: "Mobilität", infrastructure: "Infrastruktur", events: "Ereignisse", signals: "Signale" },
      layerNames: {
        aviation: "Luftfahrt", maritime: "Schifffahrt", satellites: "Satelliten", cctv: "Öffentliche Kameras",
        seismic: "Erdbeben (Beispiel)", seismicLive: "Erdbeben (USGS)", fires: "Brände",
        cyber: "Cyber-Signale", news: "Nachrichtenereignisse", conflict: "Konfliktzonen", cables: "Unterseekabel",
      },
      status: { demo: "BEISPIEL", live: "LIVE", degraded: "BEEINTRÄCHTIGT" },
      resetView: "Ansicht zurücksetzen", zoomIn: "Vergrößern", zoomOut: "Verkleinern",
      rotateLeft: "Nach links drehen", rotateRight: "Nach rechts drehen", globe: "Globus", mercator: "Mercator",
      details: "Details", close: "Schließen", entities: "Entitäten", zulu: "ZULU",
      selectionTitle: "Ausgewählte Entität", selectionHint: "Klicken Sie auf einen Marker, um einen Beispieldatensatz zu öffnen.",
      feedTitle: "Intelligence-Feed", feedHint: "Auswahl und Ebenenaktivität erscheinen hier.",
      noSelection: "Keine Entität ausgewählt",
      scanHint: "Die animierte Suche ist rein visuell – es werden keine Daten gesammelt.",
      sampleNoteTitle: "Über diese Demonstration",
      sampleNoteBody: "Dieser Globus nutzt manuell erstellte Beispieldaten und optional den schlüsselfreien USGS-Feed. Er zeigt Ravens OSINT-Oberfläche; er sammelt keine Daten und behauptet keine Echtzeitabdeckung.",
      attribution: "Karte © CARTO / OpenStreetMap-Mitwirkende · MapLibre GL JS (BSD-3) · Beispieldaten von Raven",
      mapUnavailable: "3D-Karte nicht verfügbar: WebGL konnte nicht starten. Das HUD bleibt im eingeschränkten Modus sichtbar; Beispielebenen stehen links.",
      loading: { status: "Basiskarte wird geladen · Ebenen werden ausgerichtet", ready: "Globus bereit", failed: "3D-Ansicht nicht verfügbar — eingeschränkter Modus" },
    },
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
    globe: {
      title: "OSINT グローブ",
      sampleBadge: "サンプルデータ",
      layerPanelTitle: "インテリジェンスレイヤー",
      layerGroups: { mobility: "移動", infrastructure: "インフラ", events: "出来事", signals: "シグナル" },
      layerNames: {
        aviation: "航空", maritime: "船舶", satellites: "衛星", cctv: "公共カメラ",
        seismic: "地震（サンプル）", seismicLive: "地震（USGS）", fires: "火災",
        cyber: "サイバーシグナル", news: "ニュース出来事", conflict: "紛争地域", cables: "海底ケーブル",
      },
      status: { demo: "サンプル", live: "ライブ", degraded: "劣化" },
      resetView: "表示をリセット", zoomIn: "拡大", zoomOut: "縮小",
      rotateLeft: "左に回転", rotateRight: "右に回転", globe: "地球儀", mercator: "メルカトル",
      details: "詳細", close: "閉じる", entities: "件", zulu: "ZULU",
      selectionTitle: "選択中のエンティティ", selectionHint: "マーカーをクリックするとサンプル記録を表示します。",
      feedTitle: "インテリジェンスフィード", feedHint: "選択とレイヤーの状態がここに表示されます。",
      noSelection: "エンティティは未選択",
      scanHint: "アニメーションは演出のみで、データ収集は行いません。",
      sampleNoteTitle: "このデモについて",
      sampleNoteBody: "このグローブは手作成のサンプル記録と、任意のキー不要な USGS フィードを使用します。Raven の OSINT 画面を紹介するもので、データ収集やリアルタイム性を主張するものではありません。",
      attribution: "地図 © CARTO / OpenStreetMap 貢献者 · MapLibre GL JS (BSD-3) · サンプルデータは Raven 作成",
      mapUnavailable: "3D 地図を表示できません: WebGL が起動しませんでした。HUD は制限モードで表示され、サンプルレイヤーは左に残ります。",
      loading: { status: "地図を読み込み中 · レイヤーを調整中", ready: "グローブの準備ができました", failed: "3D 表示を利用できません — 制限モード" },
    },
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
    globe: {
      title: "Globo OSINT",
      sampleBadge: "DADOS DE EXEMPLO",
      layerPanelTitle: "Camadas de inteligência",
      layerGroups: { mobility: "Mobilidade", infrastructure: "Infraestrutura", events: "Eventos", signals: "Sinais" },
      layerNames: {
        aviation: "Aviação", maritime: "Marítimo", satellites: "Satélites", cctv: "Câmaras públicas",
        seismic: "Sismos (exemplo)", seismicLive: "Sismos (USGS)", fires: "Incêndios",
        cyber: "Sinais cibernéticos", news: "Eventos noticiosos", conflict: "Zonas de conflito", cables: "Cabos submarinos",
      },
      status: { demo: "EXEMPLO", live: "EM DIRETO", degraded: "DEGRADADO" },
      resetView: "Repor vista", zoomIn: "Aproximar", zoomOut: "Afastar",
      rotateLeft: "Rodar à esquerda", rotateRight: "Rodar à direita", globe: "Globo", mercator: "Mercator",
      details: "Detalhes", close: "Fechar", entities: "entidades", zulu: "ZULU",
      selectionTitle: "Entidade selecionada", selectionHint: "Clique num marcador para ver um registo de exemplo.",
      feedTitle: "Fluxo de inteligência", feedHint: "A seleção e a atividade das camadas aparecem aqui.",
      noSelection: "Nenhuma entidade selecionada",
      scanHint: "A varredura animada é apenas visual — não recolhe dados.",
      sampleNoteTitle: "Sobre esta demonstração",
      sampleNoteBody: "Este globo usa registos de exemplo criados à mão e, opcionalmente, o feed da USGS sem chave. Demonstra a interface OSINT da Raven; não recolhe dados nem afirma cobertura em tempo real.",
      attribution: "Mapa © CARTO / colaboradores do OpenStreetMap · MapLibre GL JS (BSD-3) · Exemplos da Raven",
      mapUnavailable: "Mapa 3D indisponível: o WebGL não pôde iniciar. O HUD permanece em modo limitado; as camadas de exemplo continuam à esquerda.",
      loading: { status: "A carregar o mapa base · a alinhar camadas", ready: "Globo pronto", failed: "Vista 3D indisponível — modo limitado" },
    },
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
