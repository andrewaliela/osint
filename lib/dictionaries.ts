import type { FeedState, LayerGroup, LayerId, ReasonKey } from "./osint-data";
import type { Locale } from "./i18n";

export type Feature = { title: string; body: string };

export type GlobeDictionary = {
  title: string;
  feedSummary: string;
  layerPanelTitle: string;
  layerGroups: Record<LayerGroup, string>;
  layerNames: Record<LayerId, string>;
  subLayerNames: Record<string, string>;
  /** Localized, honest description of each source; used when the feed omits its provider label. */
  sourceLabels: Record<LayerId, string>;
  status: Record<FeedState, string>;
  reasons: Record<ReasonKey, string>;
  updatedLabel: string;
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
  feedNoteTitle: string;
  feedNoteBody: string;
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
  siteName: "Open Source Intelligence Framework",
  siteDescription: "Explore live, openly sourced observations of aircraft, vessels, satellites, cameras, hazards and signals. An open source intelligence framework built by Andrew Aliela.",
  heroEyebrow: "Capability showcase",
  heroTitle: "Open-source intelligence, built for the field",
  summary: "This framework brings live, openly sourced observations together on one map. Every layer names its source and reports its state; degraded, stale and unavailable readings are never shown as live.",
  featureTitle: "What this surface covers",
  featureIntro: "Six connected capabilities that turn public evidence into clear, reviewable findings.",
  noteTitle: "Use only where you are authorised",
  noteBody: "This surface explains capability, not permission. Every investigation must stay within lawful, authorised scope.",
  labels: { language: "Language", home: "Home" },
  globe: {
    title: "OSINT globe",
    feedSummary: "feeds live",
    layerPanelTitle: "Intelligence layers",
    layerGroups: { aviation: "Aviation", maritime: "Maritime", space: "Space", surveillance: "Surveillance", hazard: "Hazards", threat: "Threats", network: "Network", netintel: "Network intel" , mobility: "Mobility", streams: "Streams" , geodata: "Geodata" },
    layerNames: {
      aviation: "Aviation", maritime: "Maritime", satellites: "Satellites", cctv: "Public cameras",
      seismic: "Earthquakes", seismicLive: "USGS earthquakes", fires: "Fires",
      cyber: "Cyber signals", news: "News events", conflict: "Conflict zones", cables: "Submarine cables",
    weather: "Severe weather", netOutages: "Internet outages", attackOrigins: "Attack origins", radio: "Radio stations", traffic: "Road traffic", infrastructure: "Mapped infrastructure", regions: "Physical regions", cableLandings: "Cable landing points", opensky: "OpenSky aircraft", feodo: "Botnet C2 nodes", openMeteo: "Current weather", nuclear: "Nuclear facilities", osmPois: "Mapped POIs", malware: "Live malware IOCs",
    },
    sourceLabels: {
      aviation: "Flight transponders", maritime: "Vessel transponders",
      satellites: "Propagated orbital elements (derived)", cctv: "Public camera directory",
      seismic: "Seismic observatories", seismicLive: "USGS earthquake feed",
      fires: "Thermal anomaly satellites", cyber: "Threat-intelligence sources",
      news: "Public news feeds", conflict: "Conflict event reports",
      cables: "Licensed dataset — not published",
    weather: "NASA EONET events", netOutages: "Cloudflare Radar annotations", attackOrigins: "Cloudflare Radar L3 origins", radio: "Radio Browser directory", traffic: "TomTom traffic flow", infrastructure: "OpenStreetMap / OpenInfraMap (ODbL)", regions: "Natural Earth (public domain)", cableLandings: "TeleGeography landing points (CC BY-NC-SA)", opensky: "OpenSky Network (OAuth)", feodo: "abuse.ch Feodo Tracker (CC0)", openMeteo: "Open-Meteo (CC BY 4.0)", nuclear: "Global nuclear facility reference dataset", osmPois: "OpenStreetMap Overpass (ODbL 1.0)", malware: "abuse.ch URLhaus (Auth-Key)",
    },
    subLayerNames: {
      "sat-comms": "Starlink / comms", "sat-military": "Military / intel",
      "sat-navigation": "Navigation", "sat-earth": "Earth observation",
      "sat-science": "Science & stations", "sat-other": "Other objects",
      "cctv-feeds": "Published feeds", "cctv-locations": "Catalogue locations",
      "av-live": "Live ADS-B", "av-military": "Military aircraft", "av-airports": "Airports", "wx-events": "NASA events", "wx-alerts": "Weather alerts", "wx-metar": "METAR stations", "wx-pirep": "Pilot reports", "wx-hazard": "GDACS hazards", "news-reports": "News events", "news-geo": "Geolocated articles", "infra-datacenter": "Data centres", "infra-dam": "Dams", "reg-land": "Physical regions", "reg-marine": "Seas & straits", "reg-city": "Cities (GeoNames)", "osm-hospital": "Hospitals", "osm-education": "Education", "osm-power": "Power infrastructure", "osm-industrial": "Industrial", "osm-other": "Mapped POIs", "malware": "abuse.ch URLhaus", "tr-road": "Road traffic", "tr-bike": "Bike share", "cab-lines": "Cable routes",
    },
    status: {
      live: "LIVE", degraded: "DEGRADED", stale: "STALE", unavailable: "UNAVAILABLE",
      key_missing: "KEY MISSING", loading: "LOADING",
    },
    reasons: {
      licensing: "Source not available", keyRequired: "Source not configured",
      timeout: "Source temporarily unavailable", upstream: "Source temporarily unavailable",
      empty: "No observations currently", unknown: "Status unavailable",
    },
    updatedLabel: "Updated",
    resetView: "Reset view", zoomIn: "Zoom in", zoomOut: "Zoom out",
    rotateLeft: "Rotate left", rotateRight: "Rotate right", globe: "Globe", mercator: "Mercator",
    details: "Details", close: "Close", entities: "entities", zulu: "ZULU",
    selectionTitle: "Selected entity", selectionHint: "Click a marker to inspect the latest reported observation.",
    feedTitle: "Intel feed", feedHint: "Selection, layer activity and feed state changes appear here.",
    noSelection: "No entity selected",
    scanHint: "The animated sweep is a visual effect; observations come from the sources listed on each layer.",
    feedNoteTitle: "About the live feeds",
    feedNoteBody: "The globe displays observations fetched from this site's feed endpoints at the cadence shown for each layer. Every layer reports its source and state. Data reported as degraded, stale, unavailable or requiring a key is never presented as live. Submarine cable routes are licensing-excluded and are not published; satellite positions are derived from propagated orbital elements.",
    attribution: "Live feed data © its respective providers · Map © CARTO / OpenStreetMap contributors · MapLibre GL JS (BSD-3)",
    mapUnavailable: "3D map unavailable: WebGL could not start. The HUD stays visible in limited mode; configured layers remain listed on the left.",
    loading: { status: "Acquiring basemap · connecting feeds", ready: "Globe ready", failed: "3D view unavailable — limited mode" },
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
    siteName: "Open Source Intelligence Framework",
    siteDescription: "Chunguza taarifa za moja kwa moja za ndege, vyombo vya baharini, satelaiti, kamera, majanga na ishara. Mfumo wa ujasusi wa chanzo wazi uliojengwa na Andrew Aliela.",
    heroEyebrow: "Onyesho la uwezo",
    heroTitle: "Ujasusi wa chanzo wazi, uliojengwa kwa uwanja",
    summary: "Mfumo huu unakusanya taarifa za chanzo wazi za moja kwa moja katika ramani moja. Kila safu inataja chanzo chake na hali yake; taarifa zilizoharibika, za kale au zisizopatikana hazionyeshwi kama za moja kwa moja.",
    featureTitle: "Ukurasa huu unazingatia nini",
    featureIntro: "Uwezo sita unaoungana ili kubadilisha ushahidi wa umma kuwa matokeo wazi na yanayoweza kukaguliwa.",
    noteTitle: "Tumia tu ambapo umeidhinishwa",
    noteBody: "Ukurasa huu unaeleza uwezo, si ruhusa. Kila uchunguzi lazima ubaki ndani ya mipango halali na iliyoidhinishwa.",
    labels: { language: "Lugha", home: "Nyumbani" },
    globe: {
      title: "Globe ya OSINT",
      feedSummary: "vyanzo hai",
      layerPanelTitle: "Safu za ujasusi",
      layerGroups: { aviation: "Anga", maritime: "Baharini", space: "Anga za juu", surveillance: "Ufuatiliaji", hazard: "Majanga", threat: "Vitisho", network: "Mtandao", netintel: "Ujasusi wa mtandao" , mobility: "Uhamaji", streams: "Mitiriko" , geodata: "Data ya kijiografia" },
      layerNames: {
        aviation: "Anga", maritime: "Bahari", satellites: "Satelaiti", cctv: "Kamera za umma",
        seismic: "Matetemeko", seismicLive: "Matetemeko ya USGS", fires: "Moto",
        cyber: "Ishara za mtandao", news: "Habari", conflict: "Maeneo ya mgogoro", cables: "Cable za chini ya bahari",
      weather: "Hali ya hewa kali", netOutages: "Kukatika kwa mtandao", attackOrigins: "Asili ya mashambulizi", radio: "Vituo vya redio", traffic: "Trafiki barabarani", infrastructure: "Miundombinu iliyopangwa", regions: "Mikoa ya kiasili", cableLandings: "Maeneo ya kutua kwa kebo", opensky: "Ndege za OpenSky", feodo: "Vitu vya C2", openMeteo: "Hali ya hewa ya sasa", nuclear: "Vituo vya nyuklia", osmPois: "Vitu vilivyopangwa", malware: "Viasho vya programu",
      },
      sourceLabels: {
        aviation: "Vipeo vya ndege", maritime: "Vipeo vya melini",
        satellites: "Vipengele vya obiti vilivyokokotwa (vinavyotokana)", cctv: "Sajili ya kamera za umma",
        seismic: "Vituo vya mitetemeko", seismicLive: "Mpango wa matetemeko wa USGS",
        fires: "Satelaiti za joto", cyber: "Vyanzo vya ujasusi wa vitisho",
        news: "Mipango ya habari za umma", conflict: "Ripoti za matukio ya migogoro",
        cables: "Data yenye leseni — haijachapishwa",
      weather: "Matukio ya NASA EONET", netOutages: "Maoni ya Cloudflare Radar", attackOrigins: "Asili ya L3 ya Cloudflare Radar", radio: "Radio Browser directory", traffic: "TomTom traffic flow", infrastructure: "OpenStreetMap / OpenInfraMap (ODbL)", regions: "Natural Earth (public domain)", cableLandings: "TeleGeography landing points (CC BY-NC-SA)", opensky: "OpenSky Network (OAuth)", feodo: "abuse.ch Feodo Tracker (CC0)", openMeteo: "Open-Meteo (CC BY 4.0)", nuclear: "Global nuclear facility reference dataset", osmPois: "OpenStreetMap Overpass (ODbL 1.0)", malware: "abuse.ch URLhaus (Auth-Key)",
      },
      subLayerNames: {
        "sat-comms": "Starlink / mawasiliano", "sat-military": "Jeshi / ujasusi",
        "sat-navigation": "Urambazaji", "sat-earth": "Uchunguzi wa Dunia",
        "sat-science": "Sayansi na vituo", "sat-other": "Vitu vingine",
        "cctv-feeds": "Vituo vilivyochapisha", "cctv-locations": "Maeneo ya katalogi",
        "av-live": "Live ADS-B", "av-military": "Military aircraft", "av-airports": "Airports", "wx-events": "NASA events", "wx-alerts": "Weather alerts", "wx-metar": "METAR stations", "wx-pirep": "Pilot reports", "wx-hazard": "GDACS hazards", "news-reports": "News events", "news-geo": "Geolocated articles", "infra-datacenter": "Data centres", "infra-dam": "Dams", "reg-land": "Physical regions", "reg-marine": "Seas & straits", "reg-city": "Cities (GeoNames)", "osm-hospital": "Hospitals", "osm-education": "Education", "osm-power": "Power infrastructure", "osm-industrial": "Industrial", "osm-other": "Mapped POIs", "malware": "abuse.ch URLhaus", "tr-road": "Road traffic", "tr-bike": "Bike share", "cab-lines": "Cable routes",
      },
      status: {
        live: "WAWASI", degraded: "HAIJAKAMILIKA", stale: "YALIYOPITWA", unavailable: "HAIPATIKANI",
        key_missing: "UFUNGUO UNAHITAJIKA", loading: "INAPAKIWA",
      },
      reasons: {
        licensing: "Source not available", keyRequired: "Source not configured",
        timeout: "Source temporarily unavailable", upstream: "Source temporarily unavailable",
        empty: "No observations currently", unknown: "Status unavailable",
      },
      updatedLabel: "Imesaswa",
      resetView: "Rudisha mtazamo", zoomIn: "Kuza", zoomOut: "Punguza",
      rotateLeft: "Zungusha kushoto", rotateRight: "Zungusha kulia", globe: "Dunia", mercator: "Mercator",
      details: "Maelezo", close: "Funga", entities: "vitu", zulu: "ZULU",
      selectionTitle: "Kitu kilichochaguliwa", selectionHint: "Bofya alama ili kutazama taarifa ya hivi karibuni iliyoripotiwa.",
      feedTitle: "Mkondo wa ujasusi", feedHint: "Uchaguzi, shughuli za safu na mabadiliko ya hali ya chanzo zinaonekana hapa.",
      noSelection: "Hakuna kitu kilichochaguliwa",
      scanHint: "Uhuishaji wa skan ni taswira tu — taarifa hutoka kwa vyanzo vilivyoorodheshwa kwenye kila safu.",
      feedNoteTitle: "Kuhusu vyanzo vya wakati halisi",
      feedNoteBody: "Globe hii inaonyesha taarifa zinazochukuliwa kutoka kwa vituo vya tovuti hii kwa muda uliowekwa kwa kila safu. Kila safu inaripoti chanzo chake na hali yake. Taarifa iliyoripotiwa kuwa haijakamilika, ya kale, isiyopatikana au inayohitaji ufunguo haionyeshwi kama ya wakati halisi. Njia za cable za chini ya bahari zimezuiliwa na leseni na hazichapishwi; nafasi za satelaiti zinatokana na vipengele vya obiti vilivyokokotwa.",
      attribution: "Taarifa za wakati halisi © watoa huduma husika · Ramani © CARTO / washiriki wa OpenStreetMap · MapLibre GL JS (BSD-3)",
      mapUnavailable: "Ramani ya 3D haipatikani: WebGL haikuweza kuanza. HUD inabaki katika hali ndogo; safu zilizosanidiwa zimeorodheshwa kushoto.",
      loading: { status: "Inapata ramani · inaunganisha vyanzo", ready: "Globe iko tayari", failed: "Mtazamo wa 3D haupatikani — hali ndogo" },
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
    siteName: "Open Source Intelligence Framework",
    siteDescription: "Explorez des observations en direct et ouvertes sur les avions, les navires, les satellites, les caméras, les aléas et les signaux. Un framework de renseignement de sources ouvertes construit par Andrew Aliela.",
    heroEyebrow: "Démonstration de capacités",
    heroTitle: "Le renseignement de sources ouvertes, pensé pour le terrain",
    summary: "Ce framework réunit des observations ouvertes et en direct sur une seule carte. Chaque couche indique sa source et son état ; les données dégradées, périmées ou indisponibles ne sont jamais présentées comme en direct.",
    featureTitle: "Ce que couvre cette surface",
    featureIntro: "Six capacités complémentaires qui transforment des preuves publiques en conclusions claires et vérifiables.",
    noteTitle: "N’utilisez que dans un cadre autorisé",
    noteBody: "Cette surface illustre une capacité, pas une autorisation. Toute enquête doit rester dans un cadre légal et autorisé.",
    labels: { language: "Langue", home: "Accueil" },
    globe: {
      title: "Globe OSINT",
      feedSummary: "flux en direct",
      layerPanelTitle: "Couches de renseignement",
      layerGroups: { aviation: "Aviation", maritime: "Maritime", space: "Espace", surveillance: "Surveillance", hazard: "Aléas", threat: "Menaces", network: "Réseau", netintel: "Renseignement réseau" , mobility: "Mobilité", streams: "Flux" , geodata: "Géodonnées" },
      layerNames: {
        aviation: "Aviation", maritime: "Maritime", satellites: "Satellites", cctv: "Caméras publiques",
        seismic: "Séismes", seismicLive: "Séismes USGS", fires: "Incendies",
        cyber: "Signaux cyber", news: "Événements d'actualité", conflict: "Zones de conflit", cables: "Câbles sous-marins",
      weather: "Météo sévère", netOutages: "Coupures Internet", attackOrigins: "Origines des attaques", radio: "Stations radio", traffic: "Trafic routier", infrastructure: "Infrastructures cartographiées", regions: "Régions physiques", cableLandings: "Points d’atterrissement des câbles", opensky: "Aéronefs OpenSky", feodo: "Nœuds C2", openMeteo: "Météo actuelle", nuclear: "Installations nucléaires", osmPois: "POI cartographiés", malware: "IOC malveillants",
      },
      sourceLabels: {
        aviation: "Transpondeurs d'aéronefs", maritime: "Transpondeurs de navires",
        satellites: "Éléments orbitaux propagés (dérivés)", cctv: "Répertoire des caméras publiques",
        seismic: "Observatoires sismiques", seismicLive: "Flux sismique USGS",
        fires: "Satellites d'anomalies thermiques", cyber: "Sources de renseignement sur les menaces",
        news: "Flux d'actualité publics", conflict: "Rapports d'événements de conflit",
        cables: "Jeu de données sous licence — non publié",
      weather: "Événements NASA EONET", netOutages: "Annotations Cloudflare Radar", attackOrigins: "Origines L3 Cloudflare Radar", radio: "Radio Browser directory", traffic: "TomTom traffic flow", infrastructure: "OpenStreetMap / OpenInfraMap (ODbL)", regions: "Natural Earth (public domain)", cableLandings: "TeleGeography landing points (CC BY-NC-SA)", opensky: "OpenSky Network (OAuth)", feodo: "abuse.ch Feodo Tracker (CC0)", openMeteo: "Open-Meteo (CC BY 4.0)", nuclear: "Global nuclear facility reference dataset", osmPois: "OpenStreetMap Overpass (ODbL 1.0)", malware: "abuse.ch URLhaus (Auth-Key)",
      },
      subLayerNames: {
        "sat-comms": "Starlink / communications", "sat-military": "Militaire / renseignement",
        "sat-navigation": "Navigation", "sat-earth": "Observation de la Terre",
        "sat-science": "Science et stations", "sat-other": "Autres objets",
        "cctv-feeds": "Flux publiés", "cctv-locations": "Emplacements du catalogue",
        "av-live": "Live ADS-B", "av-military": "Military aircraft", "av-airports": "Airports", "wx-events": "NASA events", "wx-alerts": "Weather alerts", "wx-metar": "METAR stations", "wx-pirep": "Pilot reports", "wx-hazard": "GDACS hazards", "news-reports": "News events", "news-geo": "Geolocated articles", "infra-datacenter": "Data centres", "infra-dam": "Dams", "reg-land": "Physical regions", "reg-marine": "Seas & straits", "reg-city": "Cities (GeoNames)", "osm-hospital": "Hospitals", "osm-education": "Education", "osm-power": "Power infrastructure", "osm-industrial": "Industrial", "osm-other": "Mapped POIs", "malware": "abuse.ch URLhaus", "tr-road": "Road traffic", "tr-bike": "Bike share", "cab-lines": "Cable routes",
      },
      status: {
        live: "EN DIRECT", degraded: "DÉGRADÉ", stale: "PÉRIMÉ", unavailable: "INDISPONIBLE",
        key_missing: "CLÉ REQUISE", loading: "CHARGEMENT",
      },
      reasons: {
        licensing: "Source not available", keyRequired: "Source not configured",
        timeout: "Source temporarily unavailable", upstream: "Source temporarily unavailable",
        empty: "No observations currently", unknown: "Status unavailable",
      },
      updatedLabel: "Mis à jour",
      resetView: "Réinitialiser la vue", zoomIn: "Zoom avant", zoomOut: "Zoom arrière",
      rotateLeft: "Rotation gauche", rotateRight: "Rotation droite", globe: "Globe", mercator: "Mercator",
      details: "Détails", close: "Fermer", entities: "entités", zulu: "ZULU",
      selectionTitle: "Entité sélectionnée", selectionHint: "Cliquez sur un marqueur pour consulter la dernière observation signalée.",
      feedTitle: "Flux de renseignement", feedHint: "La sélection, l'activité des couches et les changements d'état des flux s'affichent ici.",
      noSelection: "Aucune entité sélectionnée",
      scanHint: "L'animation de balayage est un effet visuel — les observations proviennent des sources indiquées sur chaque couche.",
      feedNoteTitle: "À propos des flux en direct",
      feedNoteBody: "Le globe affiche des observations récupérées depuis les points d'accès de ce site à la cadence indiquée pour chaque couche. Chaque couche indique sa source et son état. Les données signalées comme dégradées, périmées, indisponibles ou nécessitant une clé ne sont jamais présentées comme en direct. Les routes de câbles sous-marins sont exclues pour raison de licence et ne sont pas publiées ; les positions des satellites sont dérivées d'éléments orbitaux propagés.",
      attribution: "Données des flux © leurs fournisseurs respectifs · Carte © CARTO / contributeurs OpenStreetMap · MapLibre GL JS (BSD-3)",
      mapUnavailable: "Carte 3D indisponible : WebGL n'a pas pu démarrer. Le HUD reste affiché en mode limité ; les couches configurées restent listées à gauche.",
      loading: { status: "Chargement du fond de carte · connexion aux flux", ready: "Globe prêt", failed: "Vue 3D indisponible — mode limité" },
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
    siteName: "Open Source Intelligence Framework",
    siteDescription: "Explora observaciones abiertas y en directo de aeronaves, buques, satélites, cámaras, riesgos y señales. Un framework de inteligencia de fuentes abiertas construido por Andrew Aliela.",
    heroEyebrow: "Muestra de capacidades",
    heroTitle: "Inteligencia de fuentes abiertas, creada para el campo",
    summary: "Este framework reúne observaciones abiertas y en directo en un único mapa. Cada capa indica su fuente y su estado; los datos degradados, obsoletos o no disponibles nunca se presentan como en vivo.",
    featureTitle: "Qué cubre esta sección",
    featureIntro: "Seis capacidades conectadas que convierten la evidencia pública en hallazgos claros y revisables.",
    noteTitle: "Úsalo solo donde tengas autorización",
    noteBody: "Esta sección ilustra una capacidad, no un permiso. Toda investigación debe mantenerse dentro de un marco legal y autorizado.",
    labels: { language: "Idioma", home: "Inicio" },
    globe: {
      title: "Globo OSINT",
      feedSummary: "fuentes en vivo",
      layerPanelTitle: "Capas de inteligencia",
      layerGroups: { aviation: "Aviación", maritime: "Marítimo", space: "Espacio", surveillance: "Vigilancia", hazard: "Riesgos", threat: "Amenazas", network: "Red", netintel: "Inteligencia de red" , mobility: "Movilidad", streams: "Flujos" , geodata: "Geodatos" },
      layerNames: {
        aviation: "Aviación", maritime: "Marítimo", satellites: "Satélites", cctv: "Cámaras públicas",
        seismic: "Terremotos", seismicLive: "Terremotos de USGS", fires: "Incendios",
        cyber: "Señales cibernéticas", news: "Eventos noticiosos", conflict: "Zonas de conflicto", cables: "Cables submarinos",
      weather: "Tiempo severo", netOutages: "Cortes de internet", attackOrigins: "Orígenes de ataques", radio: "Estaciones de radio", traffic: "Tráfico rodado", infrastructure: "Infraestructura cartografiada", regions: "Regiones físicas", cableLandings: "Puntos de aterrizaje de cables", opensky: "Aeronaves OpenSky", feodo: "Nodos C2", openMeteo: "Tiempo actual", nuclear: "Instalaciones nucleares", osmPois: "POI cartografiados", malware: "IOC de malware",
      },
      sourceLabels: {
        aviation: "Transpondedores de aeronaves", maritime: "Transpondedores de buques",
        satellites: "Elementos orbitales propagados (derivados)", cctv: "Directorio de cámaras públicas",
        seismic: "Observatorios sísmicos", seismicLive: "Feed sísmico de USGS",
        fires: "Satélites de anomalías térmicas", cyber: "Fuentes de inteligencia de amenazas",
        news: "Fuentes públicas de noticias", conflict: "Informes de eventos de conflicto",
        cables: "Conjunto de datos con licencia — no publicado",
      weather: "Eventos NASA EONET", netOutages: "Anotaciones de Cloudflare Radar", attackOrigins: "Orígenes L3 de Cloudflare Radar", radio: "Radio Browser directory", traffic: "TomTom traffic flow", infrastructure: "OpenStreetMap / OpenInfraMap (ODbL)", regions: "Natural Earth (public domain)", cableLandings: "TeleGeography landing points (CC BY-NC-SA)", opensky: "OpenSky Network (OAuth)", feodo: "abuse.ch Feodo Tracker (CC0)", openMeteo: "Open-Meteo (CC BY 4.0)", nuclear: "Global nuclear facility reference dataset", osmPois: "OpenStreetMap Overpass (ODbL 1.0)", malware: "abuse.ch URLhaus (Auth-Key)",
      },
      subLayerNames: {
        "sat-comms": "Starlink / comunicaciones", "sat-military": "Militar / inteligencia",
        "sat-navigation": "Navegación", "sat-earth": "Observación de la Tierra",
        "sat-science": "Ciencia y estaciones", "sat-other": "Otros objetos",
        "cctv-feeds": "Fuentes publicadas", "cctv-locations": "Ubicaciones del catálogo",
        "av-live": "Live ADS-B", "av-military": "Military aircraft", "av-airports": "Airports", "wx-events": "NASA events", "wx-alerts": "Weather alerts", "wx-metar": "METAR stations", "wx-pirep": "Pilot reports", "wx-hazard": "GDACS hazards", "news-reports": "News events", "news-geo": "Geolocated articles", "infra-datacenter": "Data centres", "infra-dam": "Dams", "reg-land": "Physical regions", "reg-marine": "Seas & straits", "reg-city": "Cities (GeoNames)", "osm-hospital": "Hospitals", "osm-education": "Education", "osm-power": "Power infrastructure", "osm-industrial": "Industrial", "osm-other": "Mapped POIs", "malware": "abuse.ch URLhaus", "tr-road": "Road traffic", "tr-bike": "Bike share", "cab-lines": "Cable routes",
      },
      status: {
        live: "EN VIVO", degraded: "DEGRADADO", stale: "OBSOLETO", unavailable: "NO DISPONIBLE",
        key_missing: "CLAVE REQUERIDA", loading: "CARGANDO",
      },
      reasons: {
        licensing: "Source not available", keyRequired: "Source not configured",
        timeout: "Source temporarily unavailable", upstream: "Source temporarily unavailable",
        empty: "No observations currently", unknown: "Status unavailable",
      },
      updatedLabel: "Actualizado",
      resetView: "Restablecer vista", zoomIn: "Acercar", zoomOut: "Alejar",
      rotateLeft: "Girar a la izquierda", rotateRight: "Girar a la derecha", globe: "Globo", mercator: "Mercator",
      details: "Detalles", close: "Cerrar", entities: "entidades", zulu: "ZULU",
      selectionTitle: "Entidad seleccionada", selectionHint: "Haga clic en un marcador para ver la última observación informada.",
      feedTitle: "Flujo de inteligencia", feedHint: "Aquí aparecen la selección, la actividad de las capas y los cambios de estado de los feeds.",
      noSelection: "Ninguna entidad seleccionada",
      scanHint: "El barrido animado es solo un efecto visual: las observaciones proceden de las fuentes indicadas en cada capa.",
      feedNoteTitle: "Sobre los flujos en vivo",
      feedNoteBody: "El globo muestra observaciones obtenidas de los endpoints de este sitio a la frecuencia indicada para cada capa. Cada capa informa de su fuente y su estado. Los datos indicados como degradados, obsoletos, no disponibles o que requieren clave nunca se presentan como en vivo. Las rutas de cables submarinos están excluidas por licencia y no se publican; las posiciones de los satélites se derivan de elementos orbitales propagados.",
      attribution: "Datos de los flujos © sus respectivos proveedores · Mapa © CARTO / colaboradores de OpenStreetMap · MapLibre GL JS (BSD-3)",
      mapUnavailable: "Mapa 3D no disponible: WebGL no pudo iniciarse. El HUD permanece en modo limitado; las capas configuradas siguen a la izquierda.",
      loading: { status: "Cargando el mapa base · conectando con los flujos", ready: "Globo listo", failed: "Vista 3D no disponible — modo limitado" },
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
    siteName: "Open Source Intelligence Framework",
    siteDescription: "Erkunden Sie Live-Beobachtungen aus offenen Quellen zu Flugzeugen, Schiffen, Satelliten, Kameras, Gefahren und Signalen. Ein Framework für Open-Source-Intelligence, erstellt von Andrew Aliela.",
    heroEyebrow: "Fähigkeiten im Überblick",
    heroTitle: "Open-Source-Intelligence, gemacht für den Einsatz",
    summary: "Dieses Framework bündelt offene Live-Beobachtungen auf einer Karte. Jede Ebene nennt ihre Quelle und ihren Status; beeinträchtigte, veraltete oder nicht verfügbare Daten werden nie als live ausgegeben.",
    featureTitle: "Was diese Seite abdeckt",
    featureIntro: "Sechs miteinander verbundene Fähigkeiten, die öffentliche Belege in klare, nachprüfbare Ergebnisse übersetzen.",
    noteTitle: "Nur dort nutzen, wo Sie dazu berechtigt sind",
    noteBody: "Diese Seite zeigt eine Fähigkeit, keine Erlaubnis. Jede Untersuchung muss innerhalb eines rechtmäßigen und autorisierten Rahmens bleiben.",
    labels: { language: "Sprache", home: "Startseite" },
    globe: {
      title: "OSINT-Globus",
      feedSummary: "Feeds live",
      layerPanelTitle: "Intelligenz-Ebenen",
      layerGroups: { aviation: "Luftfahrt", maritime: "Schifffahrt", space: "Weltraum", surveillance: "Überwachung", hazard: "Gefahren", threat: "Bedrohungen", network: "Netzwerk", netintel: "Netzwerk-Intel" , mobility: "Mobilität", streams: "Ströme" , geodata: "Geodaten" },
      layerNames: {
        aviation: "Luftfahrt", maritime: "Schifffahrt", satellites: "Satelliten", cctv: "Öffentliche Kameras",
        seismic: "Erdbeben", seismicLive: "USGS-Erdbeben", fires: "Brände",
        cyber: "Cyber-Signale", news: "Nachrichtenereignisse", conflict: "Konfliktzonen", cables: "Unterseekabel",
      weather: "Unwetter", netOutages: "Internet-Ausfälle", attackOrigins: "Angriffsursprung", radio: "Radiostationen", traffic: "Straßenverkehr", infrastructure: "Kartierte Infrastruktur", regions: "Physische Regionen", cableLandings: "Kabel-Landepunkte", opensky: "OpenSky Flugzeuge", feodo: "Botnet-C2-Knoten", openMeteo: "Aktuelles Wetter", nuclear: "Nuklearanlagen", osmPois: "Kartierte POI", malware: "Malware-IOCs",
      },
      sourceLabels: {
        aviation: "Flugzeug-Transponder", maritime: "Schiffs-Transponder",
        satellites: "Fortgepflanzte Bahnelemente (abgeleitet)", cctv: "Verzeichnis öffentlicher Kameras",
        seismic: "Seismische Observatorien", seismicLive: "USGS-Erdbebenfeed",
        fires: "Satelliten für thermische Anomalien", cyber: "Quellen für Bedrohungsnachrichten",
        news: "Öffentliche Nachrichtenfeeds", conflict: "Berichte über Konfliktereignisse",
        cables: "Lizenzierter Datensatz — nicht veröffentlicht",
      weather: "NASA EONET Ereignisse", netOutages: "Cloudflare Radar Anmerkungen", attackOrigins: "Cloudflare Radar L3 Ursprünge", radio: "Radio Browser directory", traffic: "TomTom traffic flow", infrastructure: "OpenStreetMap / OpenInfraMap (ODbL)", regions: "Natural Earth (public domain)", cableLandings: "TeleGeography landing points (CC BY-NC-SA)", opensky: "OpenSky Network (OAuth)", feodo: "abuse.ch Feodo Tracker (CC0)", openMeteo: "Open-Meteo (CC BY 4.0)", nuclear: "Global nuclear facility reference dataset", osmPois: "OpenStreetMap Overpass (ODbL 1.0)", malware: "abuse.ch URLhaus (Auth-Key)",
      },
      subLayerNames: {
        "sat-comms": "Starlink / Kommunikation", "sat-military": "Militär / Aufklärung",
        "sat-navigation": "Navigation", "sat-earth": "Erdbeobachtung",
        "sat-science": "Wissenschaft & Stationen", "sat-other": "Sonstige Objekte",
        "cctv-feeds": "Veröffentlichte Feeds", "cctv-locations": "Katalogstandorte",
        "av-live": "Live ADS-B", "av-military": "Military aircraft", "av-airports": "Airports", "wx-events": "NASA events", "wx-alerts": "Weather alerts", "wx-metar": "METAR stations", "wx-pirep": "Pilot reports", "wx-hazard": "GDACS hazards", "news-reports": "News events", "news-geo": "Geolocated articles", "infra-datacenter": "Data centres", "infra-dam": "Dams", "reg-land": "Physical regions", "reg-marine": "Seas & straits", "reg-city": "Cities (GeoNames)", "osm-hospital": "Hospitals", "osm-education": "Education", "osm-power": "Power infrastructure", "osm-industrial": "Industrial", "osm-other": "Mapped POIs", "malware": "abuse.ch URLhaus", "tr-road": "Road traffic", "tr-bike": "Bike share", "cab-lines": "Cable routes",
      },
      status: {
        live: "LIVE", degraded: "BEEINTRÄCHTIGT", stale: "VERALTET", unavailable: "NICHT VERFÜGBAR",
        key_missing: "SCHLÜSSEL ERFORDERLICH", loading: "LÄDT",
      },
      reasons: {
        licensing: "Source not available", keyRequired: "Source not configured",
        timeout: "Source temporarily unavailable", upstream: "Source temporarily unavailable",
        empty: "No observations currently", unknown: "Status unavailable",
      },
      updatedLabel: "Aktualisiert",
      resetView: "Ansicht zurücksetzen", zoomIn: "Vergrößern", zoomOut: "Verkleinern",
      rotateLeft: "Nach links drehen", rotateRight: "Nach rechts drehen", globe: "Globus", mercator: "Mercator",
      details: "Details", close: "Schließen", entities: "Entitäten", zulu: "ZULU",
      selectionTitle: "Ausgewählte Entität", selectionHint: "Klicken Sie auf einen Marker, um die letzte gemeldete Beobachtung zu öffnen.",
      feedTitle: "Intelligence-Feed", feedHint: "Auswahl, Ebenenaktivität und Änderungen des Feed-Status erscheinen hier.",
      noSelection: "Keine Entität ausgewählt",
      scanHint: "Die animierte Suche ist ein reiner Visuelleffekt – die Beobachtungen stammen aus den auf jeder Ebene genannten Quellen.",
      feedNoteTitle: "Über die Live-Feeds",
      feedNoteBody: "Der Globus zeigt Beobachtungen, die aus den Feed-Endpunkten dieser Website in der für jede Ebene angegebenen Frequenz abgerufen werden. Jede Ebene nennt ihre Quelle und ihren Status. Als beeinträchtigt, veraltet, nicht verfügbar oder schlüsselpflichtig gemeldete Daten werden nie als live ausgegeben. Unterseekabelrouten sind lizenzbedingt ausgeschlossen und werden nicht veröffentlicht; Satellitenpositionen werden aus fortgepflanzten Bahnelementen abgeleitet.",
      attribution: "Live-Feed-Daten © der jeweiligen Anbieter · Karte © CARTO / OpenStreetMap-Mitwirkende · MapLibre GL JS (BSD-3)",
      mapUnavailable: "3D-Karte nicht verfügbar: WebGL konnte nicht starten. Das HUD bleibt im eingeschränkten Modus sichtbar; konfigurierte Ebenen stehen links.",
      loading: { status: "Basiskarte wird geladen · Feeds werden verbunden", ready: "Globus bereit", failed: "3D-Ansicht nicht verfügbar — eingeschränkter Modus" },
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
    siteName: "Open Source Intelligence Framework",
    siteDescription: "航空機、船舶、衛星、カメラ、災害、信号に関するオープンなリアルタイム観測を探索できます。Andrew Aliela が制作したオープンソースインテリジェンスフレームワークです。",
    heroEyebrow: "能力紹介",
    heroTitle: "現場のために作られた、オープンソースインテリジェンス",
    summary: "このフレームワークはオープンなリアルタイム観測を一つの地図にまとめます。各レイヤーは情報源と状態を表示し、劣化・古い・利用不可のデータがライブとして示されることはありません。",
    featureTitle: "このページで扱う範囲",
    featureIntro: "公開情報を、明確で検証可能な結果につなげる 6 つの連携した能力です。",
    noteTitle: "許可されている範囲でのみ使用してください",
    noteBody: "このページは能力を示すものであり、許可を与えるものではありません。すべての調査は、合法で承認された範囲内で行う必要があります。",
    labels: { language: "言語", home: "ホーム" },
    globe: {
      title: "OSINT グローブ",
      feedSummary: "稼働中のフィード",
      layerPanelTitle: "インテリジェンスレイヤー",
      layerGroups: { aviation: "航空", maritime: "海事", space: "宇宙", surveillance: "監視", hazard: "災害", threat: "脅威", network: "ネットワーク", netintel: "ネットワーク情報" , mobility: "移動", streams: "ストリーム" , geodata: "地理データ" },
      layerNames: {
        aviation: "航空", maritime: "船舶", satellites: "衛星", cctv: "公共カメラ",
        seismic: "地震", seismicLive: "USGS の地震", fires: "火災",
        cyber: "サイバーシグナル", news: "ニュース出来事", conflict: "紛争地域", cables: "海底ケーブル",
      weather: "重大気象", netOutages: "インターネット障害", attackOrigins: "攻撃元", radio: "ラジオ局", traffic: "道路交通", infrastructure: "地図上のインフラ", regions: "自然地理区", cableLandings: "海底ケーブル陸揚げ地点", opensky: "OpenSky 航空機", feodo: "ボットネット C2", openMeteo: "現在の天気", nuclear: "原子力施設", osmPois: "地図上の地点", malware: "マルウェア IOC",
      },
      sourceLabels: {
        aviation: "航空機トランスポンダ", maritime: "船舶トランスポンダ",
        satellites: "伝播された軌道要素（派生）", cctv: "公共カメラ一覧",
        seismic: "地震観測所", seismicLive: "USGS 地震フィード",
        fires: "熱異常観測衛星", cyber: "脅威インテリジェンス情報源",
        news: "公共ニュースフィード", conflict: "紛争事件レポート",
        cables: "ライセンス対象データ — 未公開",
      weather: "NASA EONET イベント", netOutages: "Cloudflare Radar 注記", attackOrigins: "Cloudflare Radar L3 起源", radio: "Radio Browser directory", traffic: "TomTom traffic flow", infrastructure: "OpenStreetMap / OpenInfraMap (ODbL)", regions: "Natural Earth (public domain)", cableLandings: "TeleGeography landing points (CC BY-NC-SA)", opensky: "OpenSky Network (OAuth)", feodo: "abuse.ch Feodo Tracker (CC0)", openMeteo: "Open-Meteo (CC BY 4.0)", nuclear: "Global nuclear facility reference dataset", osmPois: "OpenStreetMap Overpass (ODbL 1.0)", malware: "abuse.ch URLhaus (Auth-Key)",
      },
      subLayerNames: {
        "sat-comms": "Starlink／通信", "sat-military": "軍事・情報",
        "sat-navigation": "航法", "sat-earth": "地球観測",
        "sat-science": "科学・観測所", "sat-other": "その他",
        "cctv-feeds": "公開フィード", "cctv-locations": "カタログ位置",
        "av-live": "Live ADS-B", "av-military": "Military aircraft", "av-airports": "Airports", "wx-events": "NASA events", "wx-alerts": "Weather alerts", "wx-metar": "METAR stations", "wx-pirep": "Pilot reports", "wx-hazard": "GDACS hazards", "news-reports": "News events", "news-geo": "Geolocated articles", "infra-datacenter": "Data centres", "infra-dam": "Dams", "reg-land": "Physical regions", "reg-marine": "Seas & straits", "reg-city": "Cities (GeoNames)", "osm-hospital": "Hospitals", "osm-education": "Education", "osm-power": "Power infrastructure", "osm-industrial": "Industrial", "osm-other": "Mapped POIs", "malware": "abuse.ch URLhaus", "tr-road": "Road traffic", "tr-bike": "Bike share", "cab-lines": "Cable routes",
      },
      status: {
        live: "ライブ", degraded: "劣化", stale: "古いデータ", unavailable: "利用不可",
        key_missing: "キーが必要", loading: "読み込み中",
      },
      reasons: {
        licensing: "Source not available", keyRequired: "Source not configured",
        timeout: "Source temporarily unavailable", upstream: "Source temporarily unavailable",
        empty: "No observations currently", unknown: "Status unavailable",
      },
      updatedLabel: "更新",
      resetView: "表示をリセット", zoomIn: "拡大", zoomOut: "縮小",
      rotateLeft: "左に回転", rotateRight: "右に回転", globe: "地球儀", mercator: "メルカトル",
      details: "詳細", close: "閉じる", entities: "件", zulu: "ZULU",
      selectionTitle: "選択中のエンティティ", selectionHint: "マーカーをクリックすると、最新の報告済み観測を表示します。",
      feedTitle: "インテリジェンスフィード", feedHint: "選択、レイヤーの動作、フィード状態の変化がここに表示されます。",
      noSelection: "エンティティは未選択",
      scanHint: "アニメーションは演出のみです。観測は各レイヤーに表示された情報源から取得されます。",
      feedNoteTitle: "ライブフィードについて",
      feedNoteBody: "このグローブは、各レイヤーに示された間隔でこのサイトのフィード用エンドポイントから取得した観測を表示します。各レイヤーは情報源と状態を報告します。劣化、古いデータ、利用不可、キーが必要と報告されたデータがライブとして示されることはありません。海底ケーブルの経路はライセンス上の理由で除外され、公開されていません。衛星の位置は伝播された軌道要素から算出されています。",
      attribution: "ライブフィードデータ © 各提供者 · 地図 © CARTO / OpenStreetMap 貢献者 · MapLibre GL JS (BSD-3)",
      mapUnavailable: "3D 地図を表示できません: WebGL が起動しませんでした。HUD は制限モードで表示され、設定済みレイヤーは左に残ります。",
      loading: { status: "地図を読み込み中 · フィードに接続中", ready: "グローブの準備ができました", failed: "3D 表示を利用できません — 制限モード" },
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
    siteName: "Open Source Intelligence Framework",
    siteDescription: "Explore observações abertas e em direto sobre aeronaves, navios, satélites, câmaras, riscos e sinais. Um framework de inteligência de fontes abertas construído por Andrew Aliela.",
    heroEyebrow: "Vitrine de capacidades",
    heroTitle: "Inteligência de fontes abertas, feita para o campo",
    summary: "Este framework reúne observações abertas e em direto num único mapa. Cada camada indica a sua fonte e o seu estado; os dados degradados, desatualizados ou indisponíveis nunca são apresentados como em direto.",
    featureTitle: "O que esta página cobre",
    featureIntro: "Seis capacidades ligadas que transformam evidências públicas em conclusões claras e passíveis de revisão.",
    noteTitle: "Use apenas onde tiver autorização",
    noteBody: "Esta página ilustra uma capacidade, não uma permissão. Toda investigação deve permanecer dentro de um âmbito legal e autorizado.",
    labels: { language: "Idioma", home: "Início" },
    globe: {
      title: "Globo OSINT",
      feedSummary: "feeds em direto",
      layerPanelTitle: "Camadas de inteligência",
      layerGroups: { aviation: "Aviação", maritime: "Marítimo", space: "Espaço", surveillance: "Vigilância", hazard: "Riscos", threat: "Ameaças", network: "Rede", netintel: "Inteligência de rede" , mobility: "Mobilidade", streams: "Fluxos" , geodata: "Geodados" },
      layerNames: {
        aviation: "Aviação", maritime: "Marítimo", satellites: "Satélites", cctv: "Câmaras públicas",
        seismic: "Sismos", seismicLive: "Sismos da USGS", fires: "Incêndios",
        cyber: "Sinais cibernéticos", news: "Eventos noticiosos", conflict: "Zonas de conflito", cables: "Cabos submarinos",
      weather: "Tempo severo", netOutages: "Interrupções da Internet", attackOrigins: "Origens de ataques", radio: "Estações de rádio", traffic: "Trânsito rodoviário", infrastructure: "Infraestrutura mapeada", regions: "Regiões físicas", cableLandings: "Pontos de aterragem de cabos", opensky: "Aeronaves OpenSky", feodo: "Nós C2 de botnet", openMeteo: "Tempo atual", nuclear: "Instalações nucleares", osmPois: "POIs mapeados", malware: "IOCs de malware",
      },
      sourceLabels: {
        aviation: "Transponders de aeronaves", maritime: "Transponders de embarcações",
        satellites: "Elementos orbitais propagados (derivados)", cctv: "Diretório de câmaras públicas",
        seismic: "Observatórios sísmicos", seismicLive: "Feed sísmico da USGS",
        fires: "Satélites de anomalias térmicas", cyber: "Fontes de inteligência de ameaças",
        news: "Fontes públicas de notícias", conflict: "Relatórios de eventos de conflito",
        cables: "Conjunto de dados licenciado — não publicado",
      weather: "Eventos NASA EONET", netOutages: "Anotações do Cloudflare Radar", attackOrigins: "Origens L3 do Cloudflare Radar", radio: "Radio Browser directory", traffic: "TomTom traffic flow", infrastructure: "OpenStreetMap / OpenInfraMap (ODbL)", regions: "Natural Earth (public domain)", cableLandings: "TeleGeography landing points (CC BY-NC-SA)", opensky: "OpenSky Network (OAuth)", feodo: "abuse.ch Feodo Tracker (CC0)", openMeteo: "Open-Meteo (CC BY 4.0)", nuclear: "Global nuclear facility reference dataset", osmPois: "OpenStreetMap Overpass (ODbL 1.0)", malware: "abuse.ch URLhaus (Auth-Key)",
      },
      subLayerNames: {
        "sat-comms": "Starlink / comunicações", "sat-military": "Militar / inteligência",
        "sat-navigation": "Navegação", "sat-earth": "Observação da Terra",
        "sat-science": "Ciência e estações", "sat-other": "Outros objetos",
        "cctv-feeds": "Feeds publicados", "cctv-locations": "Localizações do catálogo",
        "av-live": "Live ADS-B", "av-military": "Military aircraft", "av-airports": "Airports", "wx-events": "NASA events", "wx-alerts": "Weather alerts", "wx-metar": "METAR stations", "wx-pirep": "Pilot reports", "wx-hazard": "GDACS hazards", "news-reports": "News events", "news-geo": "Geolocated articles", "infra-datacenter": "Data centres", "infra-dam": "Dams", "reg-land": "Physical regions", "reg-marine": "Seas & straits", "reg-city": "Cities (GeoNames)", "osm-hospital": "Hospitals", "osm-education": "Education", "osm-power": "Power infrastructure", "osm-industrial": "Industrial", "osm-other": "Mapped POIs", "malware": "abuse.ch URLhaus", "tr-road": "Road traffic", "tr-bike": "Bike share", "cab-lines": "Cable routes",
      },
      status: {
        live: "EM DIRETO", degraded: "DEGRADADO", stale: "DESATUALIZADO", unavailable: "INDISPONÍVEL",
        key_missing: "CHAVE NECESSÁRIA", loading: "A CARREGAR",
      },
      reasons: {
        licensing: "Source not available", keyRequired: "Source not configured",
        timeout: "Source temporarily unavailable", upstream: "Source temporarily unavailable",
        empty: "No observations currently", unknown: "Status unavailable",
      },
      updatedLabel: "Atualizado",
      resetView: "Repor vista", zoomIn: "Aproximar", zoomOut: "Afastar",
      rotateLeft: "Rodar à esquerda", rotateRight: "Rodar à direita", globe: "Globo", mercator: "Mercator",
      details: "Detalhes", close: "Fechar", entities: "entidades", zulu: "ZULU",
      selectionTitle: "Entidade selecionada", selectionHint: "Clique num marcador para ver a observação mais recente relatada.",
      feedTitle: "Fluxo de inteligência", feedHint: "A seleção, a atividade das camadas e as mudanças de estado dos feeds aparecem aqui.",
      noSelection: "Nenhuma entidade selecionada",
      scanHint: "A varredura animada é apenas um efeito visual — as observações provêm das fontes indicadas em cada camada.",
      feedNoteTitle: "Sobre os feeds em direto",
      feedNoteBody: "O globo apresenta observações obtidas dos endpoints deste site à frequência indicada para cada camada. Cada camada informa a sua fonte e o seu estado. Os dados assinalados como degradados, desatualizados, indisponíveis ou que exigem chave nunca são apresentados como em direto. As rotas de cabos submarinos estão excluídas por licença e não são publicadas; as posições dos satélites são derivadas de elementos orbitais propagados.",
      attribution: "Dados dos feeds © os respetivos fornecedores · Mapa © CARTO / colaboradores do OpenStreetMap · MapLibre GL JS (BSD-3)",
      mapUnavailable: "Mapa 3D indisponível: o WebGL não pôde iniciar. O HUD permanece em modo limitado; as camadas configuradas continuam à esquerda.",
      loading: { status: "A carregar o mapa base · a ligar aos feeds", ready: "Globo pronto", failed: "Vista 3D indisponível — modo limitado" },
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
