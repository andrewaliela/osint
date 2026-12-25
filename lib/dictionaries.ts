import type { FeedState, LayerGroup, LayerId, ReasonKey } from "./osint-data";
import type { Locale } from "./i18n";

export type Feature = { title: string; body: string };

export type GlobeDictionary = {
  title: string;
  feedSummary: string;
  layerPanelTitle: string;
  layerGroups: Record<LayerGroup, string>;
  layerNames: Record<string, string>;
  subLayerNames: Record<string, string>;
  /** Localized description of each source; used when the feed omits its provider label. */
  sourceLabels: Record<string, string>;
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
  /** Crawlable project note retained for older locales. */
  premium: { note: string; showcase: string; beta: string };
  labels: { language: string; home: string };
  globe: GlobeDictionary;
  footer: string;
  features: Feature[];
  /** Server-rendered demonstration snapshot summary, shown without JavaScript. */
  snapshotText: {
    title: string;
    note: string;
    docs: string;
  };
};

const en: Dictionary = {
  siteName: "OSINT - Open-Source Intelligence",
  siteDescription: "An independent open-source intelligence platform by Andrew Aliela. Real geospatial and OSINT observations on a globe, with the source, freshness and health of every layer shown as it is.",
  heroEyebrow: "An independent Open Source Intelligence platform",
  heroTitle: "Open sources, on the map",
  summary: "This globe is an independent Open Source Intelligence platform by Andrew Aliela. It brings real observations from public sources onto one map, aircraft, vessels, satellites, events and hazards, and shows the source and state of every layer. Degraded, stale and unavailable readings stay labelled as they are.",
  featureTitle: "What this surface shows",
  featureIntro: "Six things you can do here with real, openly sourced data.",
  noteTitle: "Stay within your authority",
  noteBody: "This page shows capability, not permission. Collect and investigate only where you are legally authorised to do so.",
  premium: {
    note: "Explore the platform:",
    showcase: "About the project",
    beta: "Free during beta. No card required.",
  },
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
    weather: "Severe weather", netOutages: "Internet outages", attackOrigins: "Attack origins", radio: "Radio stations", traffic: "Road traffic", infrastructure: "Mapped infrastructure", regions: "Physical regions", cableLandings: "Cable landing points", opensky: "ADS-B aircraft", feodo: "Botnet C2 nodes", openMeteo: "Current weather", nuclear: "Nuclear facilities", osmPois: "Mapped POIs", malware: "Live malware IOCs",
    },
    sourceLabels: {
      aviation: "Flight transponders", maritime: "Vessel transponders",
      satellites: "Propagated orbital elements (derived)", cctv: "Public camera directory",
      seismic: "Seismic observatories", seismicLive: "USGS earthquake feed",
      fires: "Thermal anomaly satellites", cyber: "Threat-intelligence sources",
      news: "Public news feeds", conflict: "Conflict event reports",
      cables: "Licensed dataset, not published",
    weather: "NASA EONET events", netOutages: "Cloudflare Radar annotations", attackOrigins: "Cloudflare Radar L3 origins", radio: "Radio Browser directory", traffic: "TomTom traffic flow", infrastructure: "OpenStreetMap / OpenInfraMap (ODbL)", regions: "Natural Earth (public domain)", cableLandings: "TeleGeography landing points (licence not held)", opensky: "adsb.lol community ADS-B (ODbL)", feodo: "abuse.ch Feodo Tracker (CC0)", openMeteo: "Open-Meteo (CC BY 4.0)", nuclear: "Global nuclear facility reference dataset", osmPois: "OpenStreetMap Overpass (ODbL 1.0)", malware: "abuse.ch URLhaus (Auth-Key)",
    },
    subLayerNames: {
      "sat-comms": "Starlink / comms", "sat-military": "Military / intel",
      "sat-navigation": "Navigation", "sat-earth": "Earth observation",
      "sat-science": "Science & stations", "sat-other": "Other objects",
      "cctv-feeds": "Source-backed feeds", "cctv-locations": "Catalogue-only locations",
      "av-live": "Live ADS-B", "av-military": "Military aircraft", "av-airports": "Airports", "wx-events": "NASA events", "wx-alerts": "Weather alerts", "wx-metar": "METAR stations", "wx-pirep": "Pilot reports", "wx-hazard": "GDACS hazards", "news-reports": "News events", "news-geo": "Geolocated articles", "infra-datacenter": "Data centres", "infra-dam": "Dams", "reg-land": "Physical regions", "reg-marine": "Seas & straits", "reg-city": "Cities (GeoNames)", "osm-hospital": "Hospitals", "osm-education": "Education", "osm-power": "Power infrastructure", "osm-industrial": "Industrial", "osm-other": "Mapped POIs", "malware": "abuse.ch URLhaus", "tr-road": "Road traffic", "tr-bike": "Bike share", "cab-lines": "Cable routes",
    },
    status: {
      live: "LIVE", degraded: "DEGRADED", stale: "STALE", unavailable: "UNAVAILABLE",
      key_missing: "KEY MISSING", loading: "LOADING", snapshot: "SNAPSHOT", reference: "REFERENCE",
    },
    reasons: {
      licensing: "Excluded: licence does not permit redistribution", keyRequired: "Source not configured",
      timeout: "Source temporarily unavailable", upstream: "Source temporarily unavailable",
      empty: "No observations currently", unknown: "Status unavailable",
      snapshot: "Demonstration snapshot, not live",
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
    feedNoteBody: "Layers fetch observations at their own cadence and name the source on every point. A live chip means the source returned fresh data; degraded means partial or last-good data, and it is never shown as a complete reading. Aircraft can be unavailable when a provider blocks requests from this server. Maritime AIS can report no vessels even while a stream is connected. An empty layer with a live state means the source returned zero observations; a layer is unavailable only when the source did not answer. URLhaus indicators can arrive without coordinates, so no marker is drawn for them. Missing positions, stale responses and unavailable sources are reported as they are, no value is invented to fill a gap.",
    attribution: "Live feed data © its respective providers · Map © OpenFreeMap / OpenMapTiles, data © OpenStreetMap contributors · MapLibre GL JS (BSD-3)",
    mapUnavailable: "3D map unavailable: WebGL could not start. The HUD stays visible in limited mode; configured layers remain listed on the left.",
    loading: { status: "Acquiring basemap · connecting feeds", ready: "Globe ready", failed: "3D view unavailable, limited mode" },
  },
  footer: "Open Source Intelligence, an Andrew Aliela project.",
  snapshotText: {
    title: "Demonstration snapshot",
    note: "Captured {date} UTC: {observations} observations across {layers} layers. This is a demonstration, not a live reading. Live answers replace it layer by layer.",
    docs: "How this view works",
  },
  features: [
    { title: "Geospatial layers", body: "Aircraft, vessels, satellites, earthquakes, fires, weather and mapped infrastructure sit on one globe, each with its own source and cadence." },
    { title: "Source on every point", body: "Each layer names the provider behind it, so an observation can be traced back to where it came from." },
    { title: "Feed states", body: "Live, degraded, stale and unavailable are shown as they are. Nothing is substituted to make a layer look complete." },
    { title: "Two views, one dataset", body: "Switch between a globe and a flat map, with satellite imagery and terrain where the provider allows it." },
    { title: "Place search", body: "Find a location by name and go straight to it. Results come from a public geocoder, with its attribution shown." },
    { title: "Open to look", body: "The public view needs no account. Every source and its state is shown as it is." },
  ],
};

export const dictionaries: Record<Locale, Dictionary> = {
  en,
  sw: {
    siteName: "OPEN SOURCE INTELLIGENCE, Ujasusi wa Chanzo Wazi",
    siteDescription: "Jukwaa huru la ujasusi wa vyanzo wazi la Andrew Aliela. Data halisi ya kijiografia na OSINT kwenye globu, huku chanzo, ubichi na hali ya kila safu zikionyeshwa kama zilivyo.",
    heroEyebrow: "Jukwaa huru la Open Source Intelligence",
    heroTitle: "Vyanzo wazi, kwenye ramani",
    summary: "Globu hii ni jukwaa huru la Open Source Intelligence la Andrew Aliela. Inakusanya taarifa halisi kutoka vyanzo vya umma katika ramani moja, ndege, melini, satelaiti, matukio na majanga, na kuonyesha chanzo na hali ya kila safu. Taarifa zilizoharibika, za kale au zisizopatikana zinaendelea kuonyeshwa kama zilivyo.",
    featureTitle: "Kilicho kwenye ukurasa huu",
    featureIntro: "Mambo sita unayoweza kufanya hapa kwa kutumia data halisi ya umma.",
    noteTitle: "Baki ndani ya mamlaka yako",
    noteBody: "Ukurasa huu unaonyesha uwezo, si ruhusa. Kusanya na uchunguze tu ambapo unaidhinishwa kisheria kufanya hivyo.",
    premium: {
      note: "Ufunguo wa Open Source Intelligence huongeza safu zaidi:",
      showcase: "Kuhusu Open Source Intelligence",
      beta: "Bure wakati wa beta. Hakuna kadi inayohitajika.",
    },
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
      weather: "Hali ya hewa kali", netOutages: "Kukatika kwa mtandao", attackOrigins: "Asili ya mashambulizi", radio: "Vituo vya redio", traffic: "Trafiki barabarani", infrastructure: "Miundombinu iliyopangwa", regions: "Mikoa ya kiasili", cableLandings: "Maeneo ya kutua kwa kebo", opensky: "Ndege za ADS-B", feodo: "Vitu vya C2", openMeteo: "Hali ya hewa ya sasa", nuclear: "Vituo vya nyuklia", osmPois: "Vitu vilivyopangwa", malware: "Viasho vya programu",
      },
      sourceLabels: {
        aviation: "Vipeo vya ndege", maritime: "Vipeo vya melini",
        satellites: "Vipengele vya obiti vilivyokokotwa (vinavyotokana)", cctv: "Sajili ya kamera za umma",
        seismic: "Vituo vya mitetemeko", seismicLive: "Mpango wa matetemeko wa USGS",
        fires: "Satelaiti za joto", cyber: "Vyanzo vya ujasusi wa vitisho",
        news: "Mipango ya habari za umma", conflict: "Ripoti za matukio ya migogoro",
        cables: "Data yenye leseni, haijachapishwa",
      weather: "Matukio ya NASA EONET", netOutages: "Maoni ya Cloudflare Radar", attackOrigins: "Asili ya L3 ya Cloudflare Radar", radio: "Radio Browser directory", traffic: "TomTom traffic flow", infrastructure: "OpenStreetMap / OpenInfraMap (ODbL)", regions: "Natural Earth (public domain)", cableLandings: "TeleGeography landing points (licence not held)", opensky: "adsb.lol community ADS-B (ODbL)", feodo: "abuse.ch Feodo Tracker (CC0)", openMeteo: "Open-Meteo (CC BY 4.0)", nuclear: "Global nuclear facility reference dataset", osmPois: "OpenStreetMap Overpass (ODbL 1.0)", malware: "abuse.ch URLhaus (Auth-Key)",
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
        key_missing: "UFUNGUO UNAHITAJIKA", loading: "INAPAKIWA", snapshot: "SNAPSHOT", reference: "REJEA",
      },
      reasons: {
        licensing: "Excluded: licence does not permit redistribution", keyRequired: "Source not configured",
        timeout: "Source temporarily unavailable", upstream: "Source temporarily unavailable",
        empty: "No observations currently", unknown: "Status unavailable",
        snapshot: "Demonstration snapshot, not live",
      },
      updatedLabel: "Imesaswa",
      resetView: "Rudisha mtazamo", zoomIn: "Kuza", zoomOut: "Punguza",
      rotateLeft: "Zungusha kushoto", rotateRight: "Zungusha kulia", globe: "Dunia", mercator: "Mercator",
      details: "Maelezo", close: "Funga", entities: "vitu", zulu: "ZULU",
      selectionTitle: "Kitu kilichochaguliwa", selectionHint: "Bofya alama ili kutazama taarifa ya hivi karibuni iliyoripotiwa.",
      feedTitle: "Mkondo wa ujasusi", feedHint: "Uchaguzi, shughuli za safu na mabadiliko ya hali ya chanzo zinaonekana hapa.",
      noSelection: "Hakuna kitu kilichochaguliwa",
      scanHint: "Uhuishaji wa skan ni taswira tu, taarifa hutoka kwa vyanzo vilivyoorodheshwa kwenye kila safu.",
      feedNoteTitle: "Kuhusu vyanzo vya wakati halisi",
      feedNoteBody: "Kila safu hupata taarifa kwa muda wake na kutaja chanzo chake kwa kila kitu kinachoonyeshwa. Alama 'hai' inamaanisha chanzo kilitoa data mpya; 'iliyoharibika' inamaanisha data ya sehemu au ya mwisho iliyopatikana, wala haionyeshwi kama usomaji kamili. Ndege zinaweza kutopatikana wakati mtoa huduma anazuia maombi kutoka kwa seva hii. AIS ya baharini inaweza kutoa taarifa kwamba hakuna melini zilizoripotiwa hata mtiririko unapounganishwa. Safu tupu yenye hali hai inamaanisha chanzo kilirudisha uchunguzi sifuri; safu haipatikani tu wakati chanzo hakikujibu. Viasho vya URLhaus vinaweza kufika bila viwianishi, kwa hiyo hakuna alama inayowekwa kwavyo. Data isiyo na mahali, majibu ya kale na vyanzo visivyopatikana vinaripotiwa kama vilivyo, hakuna data ya kubuni inayojaza pengo.",
      attribution: "Taarifa za wakati halisi © watoa huduma husika · Ramani © OpenFreeMap / OpenMapTiles, data © washiriki wa OpenStreetMap · MapLibre GL JS (BSD-3)",
      mapUnavailable: "Ramani ya 3D haipatikani: WebGL haikuweza kuanza. HUD inabaki katika hali ndogo; safu zilizosanidiwa zimeorodheshwa kushoto.",
      loading: { status: "Inapata ramani · inaunganisha vyanzo", ready: "Globe iko tayari", failed: "Mtazamo wa 3D haupatikani, hali ndogo" },
    },
    footer: "Open Source Intelligence, mradi wa Andrew Aliela.",
    snapshotText: {
      title: "Nakala ya maonyesho",
      note: "Imenaswa {date} UTC: uchunguzi {observations} katika tabaka {layers}. Hii ni nakala ya maonyesho, si usomaji wa moja kwa moja. Majibu ya moja kwa moja huibadilisha tabaka kwa tabaka.",
      docs: "Jinsi mtazamo huu unavyofanya kazi",
    },
    features: [
      { title: "Safu za kijiografia", body: "Ndege, melini, satelaiti, matetemeko, moto, hali ya hewa na miundombinu iliyopangwa vinakaa kwenye globu moja, kila kikiwa na chanzo na muda wake." },
      { title: "Chanzo kwa kila kitu", body: "Kila safu inataja mtoa huduma wake, ili taarifa iweze kufuatiliwa hadi ilipotoka." },
      { title: "Hali za milisho", body: "Hai, iliyoharibika, ya kale na isiyopatikana zinaonyeshwa kama zilivyo. Hakuna kitu kinachobadilishwa ili safu ionekane kamili." },
      { title: "Mitazamo miwili, data moja", body: "Badilisha kati ya globu na ramani tambarare, ukiwa na picha za satelaiti na ardhi kama mtoa huduma anavyoruhusu." },
      { title: "Utafutaji wa mahali", body: "Tafuta mahali kwa jina na uende moja kwa moja. Matokeo hutoka kwa geocoder ya umma, na sifa yake inaonyeshwa." },
      { title: "Wazi kwa kutazama", body: "Mtazamo wa umma hauhitaji akaunti. Ufunguo wa Open Source Intelligence huongeza safu zaidi kwenye jukwaa kamili." },
    ],
  },
  fr: {
    siteName: "OPEN SOURCE INTELLIGENCE, Renseignement de sources ouvertes",
    siteDescription: "Une plateforme indépendante de renseignement de sources ouvertes par Andrew Aliela. Des observations géospatiales et OSINT réelles sur un globe, avec la source, la fraîcheur et l'état de chaque couche indiqués tels quels.",
    heroEyebrow: "Une plateforme indépendante Open Source Intelligence",
    heroTitle: "Les sources ouvertes, sur la carte",
    summary: "Ce globe est une plateforme indépendante Open Source Intelligence d'Andrew Aliela. Il rassemble sur une seule carte des observations réelles issues de sources publiques, avions, navires, satellites, événements et aléas, et indique la source et l'état de chaque couche. Les données dégradées, périmées ou indisponibles restent signalées telles qu'elles sont.",
    featureTitle: "Ce que montre cette surface",
    featureIntro: "Six choses possibles ici avec des données réelles et ouvertes.",
    noteTitle: "Restez dans votre périmètre d'autorisation",
    noteBody: "Cette page illustre une capacité, pas une autorisation. Ne collectez et n'enquêtez que là où vous êtes légalement habilité à le faire.",
    premium: {
      note: "Une clé Open Source Intelligence ajoute des couches supplémentaires :",
      showcase: "À propos du projet",
      beta: "Gratuit pendant la bêta. Aucune carte requise.",
    },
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
      weather: "Météo sévère", netOutages: "Coupures Internet", attackOrigins: "Origines des attaques", radio: "Stations radio", traffic: "Trafic routier", infrastructure: "Infrastructures cartographiées", regions: "Régions physiques", cableLandings: "Points d’atterrissement des câbles", opensky: "Aéronefs ADS-B", feodo: "Nœuds C2", openMeteo: "Météo actuelle", nuclear: "Installations nucléaires", osmPois: "POI cartographiés", malware: "IOC malveillants",
      },
      sourceLabels: {
        aviation: "Transpondeurs d'aéronefs", maritime: "Transpondeurs de navires",
        satellites: "Éléments orbitaux propagés (dérivés)", cctv: "Répertoire des caméras publiques",
        seismic: "Observatoires sismiques", seismicLive: "Flux sismique USGS",
        fires: "Satellites d'anomalies thermiques", cyber: "Sources de renseignement sur les menaces",
        news: "Flux d'actualité publics", conflict: "Rapports d'événements de conflit",
        cables: "Jeu de données sous licence, non publié",
      weather: "Événements NASA EONET", netOutages: "Annotations Cloudflare Radar", attackOrigins: "Origines L3 Cloudflare Radar", radio: "Radio Browser directory", traffic: "TomTom traffic flow", infrastructure: "OpenStreetMap / OpenInfraMap (ODbL)", regions: "Natural Earth (public domain)", cableLandings: "TeleGeography landing points (licence not held)", opensky: "adsb.lol community ADS-B (ODbL)", feodo: "abuse.ch Feodo Tracker (CC0)", openMeteo: "Open-Meteo (CC BY 4.0)", nuclear: "Global nuclear facility reference dataset", osmPois: "OpenStreetMap Overpass (ODbL 1.0)", malware: "abuse.ch URLhaus (Auth-Key)",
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
        key_missing: "CLÉ REQUISE", loading: "CHARGEMENT", snapshot: "INSTANTANÉ", reference: "RÉFÉRENCE",
      },
      reasons: {
        licensing: "Excluded: licence does not permit redistribution", keyRequired: "Source not configured",
        timeout: "Source temporarily unavailable", upstream: "Source temporarily unavailable",
        empty: "No observations currently", unknown: "Status unavailable",
        snapshot: "Demonstration snapshot, not live",
      },
      updatedLabel: "Mis à jour",
      resetView: "Réinitialiser la vue", zoomIn: "Zoom avant", zoomOut: "Zoom arrière",
      rotateLeft: "Rotation gauche", rotateRight: "Rotation droite", globe: "Globe", mercator: "Mercator",
      details: "Détails", close: "Fermer", entities: "entités", zulu: "ZULU",
      selectionTitle: "Entité sélectionnée", selectionHint: "Cliquez sur un marqueur pour consulter la dernière observation signalée.",
      feedTitle: "Flux de renseignement", feedHint: "La sélection, l'activité des couches et les changements d'état des flux s'affichent ici.",
      noSelection: "Aucune entité sélectionnée",
      scanHint: "L'animation de balayage est un effet visuel, les observations proviennent des sources indiquées sur chaque couche.",
      feedNoteTitle: "À propos des flux en direct",
      feedNoteBody: "Chaque couche récupère des observations à son propre rythme et nomme sa source sur chaque point. L'étiquette « en direct » signifie que la source a renvoyé des données fraîches ; « dégradé » signifie des données partielles ou le dernier relevé connu, jamais présentées comme une lecture complète. Les aéronefs peuvent être indisponibles lorsqu'un fournisseur bloque les requêtes depuis ce serveur. L'AIS maritime peut ne signaler aucun navire alors même qu'un flux est connecté. Une couche vide avec un état en direct signifie que la source a renvoyé zéro observation ; une couche n’est indisponible que lorsque la source n’a pas répondu. Les indicateurs URLhaus peuvent arriver sans coordonnées : aucun marqueur n'est alors tracé. Positions manquantes, réponses périmées et sources indisponibles sont signalées telles qu'elles sont, aucune valeur n'est inventée pour combler un vide.",
      attribution: "Données des flux © leurs fournisseurs respectifs · Carte © OpenFreeMap / OpenMapTiles, données © contributeurs OpenStreetMap · MapLibre GL JS (BSD-3)",
      mapUnavailable: "Carte 3D indisponible : WebGL n'a pas pu démarrer. Le HUD reste affiché en mode limité ; les couches configurées restent listées à gauche.",
      loading: { status: "Chargement du fond de carte · connexion aux flux", ready: "Globe prêt", failed: "Vue 3D indisponible, mode limité" },
    },
    footer: "Open Source Intelligence, un projet d'Andrew Aliela.",
    snapshotText: {
      title: "Capture de démonstration",
      note: "Capture du {date} UTC : {observations} observations sur {layers} couches. Il s’agit d’une démonstration, pas d’une lecture en direct. Les réponses en direct la remplacent couche par couche.",
      docs: "Comment fonctionne cette vue",
    },
    features: [
      { title: "Couches géospatiales", body: "Avions, navires, satellites, séismes, incendies, météo et infrastructures cartographiées se partagent un même globe, chacun avec sa source et son rythme." },
      { title: "La source sur chaque point", body: "Chaque couche nomme son fournisseur, pour qu'une observation puisse être retracée jusqu'à son origine." },
      { title: "État des flux", body: "En direct, dégradé, périmé et indisponible sont affichés tels quels. Rien n'est substitué pour donner l'impression qu'une couche est complète." },
      { title: "Deux vues, une donnée", body: "Passez du globe à une carte plane, avec imagerie satellite et relief lorsque le fournisseur l'autorise." },
      { title: "Recherche de lieu", body: "Trouvez un lieu par son nom et y allez directement. Les résultats viennent d'un géocodeur public, dont l'attribution est affichée." },
      { title: "Visible sans compte", body: "La vue publique ne demande aucun compte. Une clé Open Source Intelligence ajoute des couches supplémentaires sur la plateforme complète." },
    ],
  },
  es: {
    siteName: "OPEN SOURCE INTELLIGENCE, Inteligencia de fuentes abiertas",
    siteDescription: "Una plataforma independiente de inteligencia de fuentes abiertas de Andrew Aliela. Observaciones geoespaciales y OSINT reales en un globo, con la fuente, la frescura y el estado de cada capa tal como son.",
    heroEyebrow: "Una plataforma independiente de Open Source Intelligence",
    heroTitle: "Las fuentes abiertas, en el mapa",
    summary: "Este globo es una plataforma independiente de Open Source Intelligence de Andrew Aliela. Reúne en un solo mapa observaciones reales de fuentes públicas, aeronaves, buques, satélites, eventos y riesgos, y muestra la fuente y el estado de cada capa. Los datos degradados, obsoletos o no disponibles siguen etiquetados como tales.",
    featureTitle: "Lo que se ve aquí",
    featureIntro: "Seis cosas que puedes hacer aquí con datos reales y abiertos.",
    noteTitle: "Actúa solo dentro de tu autorización",
    noteBody: "Esta página muestra una capacidad, no un permiso. Recopila e investiga únicamente donde tengas autorización legal para hacerlo.",
    premium: {
      note: "Una clave Open Source Intelligence añade más capas:",
      showcase: "Sobre Open Source Intelligence",
      beta: "Gratis durante la beta. Sin tarjeta.",
    },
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
      weather: "Tiempo severo", netOutages: "Cortes de internet", attackOrigins: "Orígenes de ataques", radio: "Estaciones de radio", traffic: "Tráfico rodado", infrastructure: "Infraestructura cartografiada", regions: "Regiones físicas", cableLandings: "Puntos de aterrizaje de cables", opensky: "Aeronaves ADS-B", feodo: "Nodos C2", openMeteo: "Tiempo actual", nuclear: "Instalaciones nucleares", osmPois: "POI cartografiados", malware: "IOC de malware",
      },
      sourceLabels: {
        aviation: "Transpondedores de aeronaves", maritime: "Transpondedores de buques",
        satellites: "Elementos orbitales propagados (derivados)", cctv: "Directorio de cámaras públicas",
        seismic: "Observatorios sísmicos", seismicLive: "Feed sísmico de USGS",
        fires: "Satélites de anomalías térmicas", cyber: "Fuentes de inteligencia de amenazas",
        news: "Fuentes públicas de noticias", conflict: "Informes de eventos de conflicto",
        cables: "Conjunto de datos con licencia, no publicado",
      weather: "Eventos NASA EONET", netOutages: "Anotaciones de Cloudflare Radar", attackOrigins: "Orígenes L3 de Cloudflare Radar", radio: "Radio Browser directory", traffic: "TomTom traffic flow", infrastructure: "OpenStreetMap / OpenInfraMap (ODbL)", regions: "Natural Earth (public domain)", cableLandings: "TeleGeography landing points (licence not held)", opensky: "adsb.lol community ADS-B (ODbL)", feodo: "abuse.ch Feodo Tracker (CC0)", openMeteo: "Open-Meteo (CC BY 4.0)", nuclear: "Global nuclear facility reference dataset", osmPois: "OpenStreetMap Overpass (ODbL 1.0)", malware: "abuse.ch URLhaus (Auth-Key)",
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
        key_missing: "CLAVE REQUERIDA", loading: "CARGANDO", snapshot: "INSTANTÁNEA", reference: "REFERENCIA",
      },
      reasons: {
        licensing: "Excluded: licence does not permit redistribution", keyRequired: "Source not configured",
        timeout: "Source temporarily unavailable", upstream: "Source temporarily unavailable",
        empty: "No observations currently", unknown: "Status unavailable",
        snapshot: "Demonstration snapshot, not live",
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
      feedNoteBody: "Cada capa obtiene observaciones a su propio ritmo y nombra su fuente en cada punto. La etiqueta « en vivo » significa que la fuente devolvió datos recientes; « degradado » significa datos parciales o el último valor válido, nunca presentados como una lectura completa. Las aeronaves pueden no estar disponibles cuando un proveedor bloquea las solicitudes desde este servidor. El AIS marítimo puede no informar de ningún buque incluso con una conexión activa. Una capa vacía con estado en vivo significa que la fuente devolvió cero observaciones; una capa solo no está disponible cuando la fuente no respondió. Los indicadores de URLhaus pueden llegar sin coordenadas, en cuyo caso no se dibuja ningún marcador. Las posiciones ausentes, las respuestas obsoletas y las fuentes no disponibles se muestran tal como están: no se inventa ningún valor para rellenar el hueco.",
      attribution: "Datos de los flujos © sus respectivos proveedores · Mapa © OpenFreeMap / OpenMapTiles, datos © colaboradores de OpenStreetMap · MapLibre GL JS (BSD-3)",
      mapUnavailable: "Mapa 3D no disponible: WebGL no pudo iniciarse. El HUD permanece en modo limitado; las capas configuradas siguen a la izquierda.",
      loading: { status: "Cargando el mapa base · conectando con los flujos", ready: "Globo listo", failed: "Vista 3D no disponible, modo limitado" },
    },
    footer: "Open Source Intelligence, un proyecto de Andrew Aliela.",
    snapshotText: {
      title: "Captura de demostración",
      note: "Capturada el {date} UTC: {observations} observaciones en {layers} capas. Es una demostración, no una lectura en vivo. Las respuestas en vivo la sustituyen capa por capa.",
      docs: "Cómo funciona esta vista",
    },
    features: [
      { title: "Capas geoespaciales", body: "Aeronaves, buques, satélites, terremotos, incendios, tiempo atmosférico e infraestructura cartografiada comparten un globo, cada uno con su fuente y su ritmo." },
      { title: "La fuente en cada punto", body: "Cada capa nombra a su proveedor, para que una observación pueda rastrearse hasta su origen." },
      { title: "Estados de las fuentes", body: "En vivo, degradado, obsoleto y no disponible se muestran tal cual. Nada se sustituye para que una capa parezca completa." },
      { title: "Dos vistas, unos datos", body: "Cambia entre el globo y un mapa plano, con imágenes de satélite y relieve cuando el proveedor lo permite." },
      { title: "Búsqueda de lugares", body: "Encuentra un lugar por su nombre y ve directamente a él. Los resultados vienen de un geocodificador público, cuya atribución se muestra." },
      { title: "Abierto a la mirada", body: "La vista pública no requiere cuenta. Una clave Open Source Intelligence añade más capas en la plataforma completa." },
    ],
  },
  de: {
    siteName: "OPEN SOURCE INTELLIGENCE, Open-Source-Intelligence",
    siteDescription: "Eine unabhängige Open-Source-Intelligence-Plattform von Andrew Aliela. Echte geografische und OSINT-Beobachtungen auf einem Globus, mit Quelle, Aktualität und Status jeder Ebene, so wie sie sind.",
    heroEyebrow: "Eine unabhängige Open Source Intelligence-Plattform",
    heroTitle: "Offene Quellen, auf der Karte",
    summary: "Dieser Globus ist eine unabhängige Open Source Intelligence-Plattform von Andrew Aliela. Er bringt echte Beobachtungen aus offenen Quellen auf eine Karte, Flugzeuge, Schiffe, Satelliten, Ereignisse und Gefahren, und zeigt Quelle und Status jeder Ebene. Beeinträchtigte, veraltete oder nicht verfügbare Daten bleiben entsprechend gekennzeichnet.",
    featureTitle: "Was diese Ansicht zeigt",
    featureIntro: "Sechs Dinge, die Sie hier mit echten, offenen Daten tun können.",
    noteTitle: "Bleiben Sie in Ihrem Zuständigkeitsbereich",
    noteBody: "Diese Seite zeigt eine Fähigkeit, keine Erlaubnis. Sammeln und untersuchen Sie Daten nur dort, wo Sie rechtlich dazu berechtigt sind.",
    premium: {
      note: "Ein Open Source Intelligence-Schlüssel ergänzt weitere Ebenen:",
      showcase: "Über Open Source Intelligence",
      beta: "Während der Beta kostenlos. Keine Karte nötig.",
    },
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
      weather: "Unwetter", netOutages: "Internet-Ausfälle", attackOrigins: "Angriffsursprung", radio: "Radiostationen", traffic: "Straßenverkehr", infrastructure: "Kartierte Infrastruktur", regions: "Physische Regionen", cableLandings: "Kabel-Landepunkte", opensky: "ADS-B-Flugzeuge", feodo: "Botnet-C2-Knoten", openMeteo: "Aktuelles Wetter", nuclear: "Nuklearanlagen", osmPois: "Kartierte POI", malware: "Malware-IOCs",
      },
      sourceLabels: {
        aviation: "Flugzeug-Transponder", maritime: "Schiffs-Transponder",
        satellites: "Fortgepflanzte Bahnelemente (abgeleitet)", cctv: "Verzeichnis öffentlicher Kameras",
        seismic: "Seismische Observatorien", seismicLive: "USGS-Erdbebenfeed",
        fires: "Satelliten für thermische Anomalien", cyber: "Quellen für Bedrohungsnachrichten",
        news: "Öffentliche Nachrichtenfeeds", conflict: "Berichte über Konfliktereignisse",
        cables: "Lizenzierter Datensatz, nicht veröffentlicht",
      weather: "NASA EONET Ereignisse", netOutages: "Cloudflare Radar Anmerkungen", attackOrigins: "Cloudflare Radar L3 Ursprünge", radio: "Radio Browser directory", traffic: "TomTom traffic flow", infrastructure: "OpenStreetMap / OpenInfraMap (ODbL)", regions: "Natural Earth (public domain)", cableLandings: "TeleGeography landing points (licence not held)", opensky: "adsb.lol community ADS-B (ODbL)", feodo: "abuse.ch Feodo Tracker (CC0)", openMeteo: "Open-Meteo (CC BY 4.0)", nuclear: "Global nuclear facility reference dataset", osmPois: "OpenStreetMap Overpass (ODbL 1.0)", malware: "abuse.ch URLhaus (Auth-Key)",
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
        key_missing: "SCHLÜSSEL ERFORDERLICH", loading: "LÄDT", snapshot: "SNAPSHOT", reference: "REFERENZ",
      },
      reasons: {
        licensing: "Excluded: licence does not permit redistribution", keyRequired: "Source not configured",
        timeout: "Source temporarily unavailable", upstream: "Source temporarily unavailable",
        empty: "No observations currently", unknown: "Status unavailable",
        snapshot: "Demonstration snapshot, not live",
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
      feedNoteBody: "Jede Ebene ruft Beobachtungen in ihrem eigenen Rhythmus ab und nennt ihre Quelle bei jedem Punkt. „Live“ bedeutet, dass die Quelle aktuelle Daten geliefert hat; „beeinträchtigt“ bedeutet partielle oder letzte gültige Daten, nie als vollständige Messung ausgegeben. Flugzeuge können nicht verfügbar sein, wenn ein Anbieter Anfragen von diesem Server blockiert. Maritime AIS kann auch bei verbundener Übertragung keine Schiffe melden. Eine leere Ebene mit Live-Status bedeutet, dass die Quelle null Beobachtungen zurückgegeben hat; nicht verfügbar ist eine Ebene nur, wenn die Quelle nicht geantwortet hat. URLhaus-Hinweise können ohne Koordinaten eintreffen; dann wird kein Marker gezeichnet. Fehlende Positionen, veraltete Antworten und nicht verfügbare Quellen werden so gemeldet, wie sie sind – es wird kein Wert erfunden, um eine Lücke zu füllen.",
      attribution: "Live-Feed-Daten © der jeweiligen Anbieter · Karte © OpenFreeMap / OpenMapTiles, Daten © OpenStreetMap-Mitwirkende · MapLibre GL JS (BSD-3)",
      mapUnavailable: "3D-Karte nicht verfügbar: WebGL konnte nicht starten. Das HUD bleibt im eingeschränkten Modus sichtbar; konfigurierte Ebenen stehen links.",
      loading: { status: "Basiskarte wird geladen · Feeds werden verbunden", ready: "Globus bereit", failed: "3D-Ansicht nicht verfügbar, eingeschränkter Modus" },
    },
    footer: "Open Source Intelligence, ein Projekt von Andrew Aliela.",
    snapshotText: {
      title: "Demonstrationsaufnahme",
      note: "Aufgenommen am {date} UTC: {observations} Beobachtungen in {layers} Ebenen. Dies ist eine Demonstration, keine Live-Messung. Live-Antworten ersetzen sie Ebene für Ebene.",
      docs: "So funktioniert diese Ansicht",
    },
    features: [
      { title: "Geografische Ebenen", body: "Flugzeuge, Schiffe, Satelliten, Erdbeben, Brände, Wetter und kartierte Infrastruktur liegen auf einem Globus, jede Ebene mit eigener Quelle und eigenem Rhythmus." },
      { title: "Die Quelle bei jedem Punkt", body: "Jede Ebene nennt ihren Anbieter, damit eine Beobachtung bis zu ihrem Ursprung zurückverfolgt werden kann." },
      { title: "Quellenzustände", body: "Live, beeinträchtigt, veraltet und nicht verfügbar werden so angezeigt, wie sie sind. Nichts wird ersetzt, damit eine Ebene vollständig wirkt." },
      { title: "Zwei Ansichten, gleiche Daten", body: "Wechseln Sie zwischen Globus und flacher Karte, mit Satellitenbildern und Gelände, soweit der Anbieter es erlaubt." },
      { title: "Ortsuche", body: "Finden Sie einen Ort nach Namen und springen Sie direkt dorthin. Die Ergebnisse stammen von einem öffentlichen Geokodierer, dessen Quellenangabe angezeigt wird." },
      { title: "Offen zum Ansehen", body: "Die öffentliche Ansicht braucht kein Konto. Ein Open Source Intelligence-Schlüssel ergänzt weitere Ebenen auf der vollständigen Plattform." },
    ],
  },
  ja: {
    siteName: "OPEN SOURCE INTELLIGENCE, オープンソースインテリジェンス",
    siteDescription: "Andrew Aliela による独立したオープンソースインテリジェンス基盤です。実際の地理空間データと OSINT の観測を地球儀に表示し、各レイヤーの情報源、鮮度、状態をそのまま示します。",
    heroEyebrow: "独立した Open Source Intelligence 基盤",
    heroTitle: "公開情報を、地図の上に",
    summary: "この地球儀は、Andrew Aliela による独立した Open Source Intelligence 基盤です。航空機、船舶、衛星、出来事、災害など、公開情報から得た実際の観測を一つの地図にまとめ、各レイヤーの情報源と状態を表示します。劣化・古い・利用不可のデータは、そのまま示されます。",
    featureTitle: "この画面でできること",
    featureIntro: "実際の公開データを使って、ここでできる六つのこと。",
    noteTitle: "権限の範囲内で使ってください",
    noteBody: "このページは機能を示すものであり、許可を与えるものではありません。収集と調査は、法的に認められた範囲内でのみ行ってください。",
    premium: {
      note: "Open Source Intelligence キーがあれば、追加のレイヤーが使えます：",
      showcase: "Open Source Intelligence について",
      beta: "ベータ期間中は無料。カードは不要です。",
    },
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
      weather: "重大気象", netOutages: "インターネット障害", attackOrigins: "攻撃元", radio: "ラジオ局", traffic: "道路交通", infrastructure: "地図上のインフラ", regions: "自然地理区", cableLandings: "海底ケーブル陸揚げ地点", opensky: "ADS-B 航空機", feodo: "ボットネット C2", openMeteo: "現在の天気", nuclear: "原子力施設", osmPois: "地図上の地点", malware: "マルウェア IOC",
      },
      sourceLabels: {
        aviation: "航空機トランスポンダ", maritime: "船舶トランスポンダ",
        satellites: "伝播された軌道要素（派生）", cctv: "公共カメラ一覧",
        seismic: "地震観測所", seismicLive: "USGS 地震フィード",
        fires: "熱異常観測衛星", cyber: "脅威インテリジェンス情報源",
        news: "公共ニュースフィード", conflict: "紛争事件レポート",
        cables: "ライセンス対象データ, 未公開",
      weather: "NASA EONET イベント", netOutages: "Cloudflare Radar 注記", attackOrigins: "Cloudflare Radar L3 起源", radio: "Radio Browser directory", traffic: "TomTom traffic flow", infrastructure: "OpenStreetMap / OpenInfraMap (ODbL)", regions: "Natural Earth (public domain)", cableLandings: "TeleGeography landing points (licence not held)", opensky: "adsb.lol community ADS-B (ODbL)", feodo: "abuse.ch Feodo Tracker (CC0)", openMeteo: "Open-Meteo (CC BY 4.0)", nuclear: "Global nuclear facility reference dataset", osmPois: "OpenStreetMap Overpass (ODbL 1.0)", malware: "abuse.ch URLhaus (Auth-Key)",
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
        key_missing: "キーが必要", loading: "読み込み中", snapshot: "スナップショット", reference: "参照",
      },
      reasons: {
        licensing: "Excluded: licence does not permit redistribution", keyRequired: "Source not configured",
        timeout: "Source temporarily unavailable", upstream: "Source temporarily unavailable",
        empty: "No observations currently", unknown: "Status unavailable",
        snapshot: "Demonstration snapshot, not live",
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
      feedNoteBody: "各レイヤーは各自の間隔で観測を取得し、すべての地点に情報源を表示します。「ライブ」は情報源から新しいデータが返されたことを意味し、「劣化」は部分的なデータまたは最後の有効なデータを指し、完全な観測として示されることはありません。航空機は、提供者がこのサーバーからのリクエストを遮断すると利用できなくなる場合があります。海上 AIS は、接続されていても船舶を報告しないことがあります。ライブ状態の空のレイヤーは、情報源が観測を 0 件返したことを意味します。利用不可となるのは、情報源が応答しなかった場合だけです。URLhaus の指標には座標が含まれない場合があり、その場合はマーカーを表示しません。位置情報の欠落、古い応答、利用不可の情報源はそのまま報告され、隙間を埋めるために値をでっち上げることはありません。",
      attribution: "ライブフィードデータ © 各提供者 · 地図 © OpenFreeMap / OpenMapTiles、データ © OpenStreetMap 貢献者 · MapLibre GL JS (BSD-3)",
      mapUnavailable: "3D 地図を表示できません: WebGL が起動しませんでした。HUD は制限モードで表示され、設定済みレイヤーは左に残ります。",
      loading: { status: "地図を読み込み中 · フィードに接続中", ready: "グローブの準備ができました", failed: "3D 表示を利用できません, 制限モード" },
    },
    footer: "Open Source Intelligence、Andrew Aliela のプロジェクト。",
    snapshotText: {
      title: "デモンストレーションスナップショット",
      note: "{date} UTC に取得：{layers} レイヤーで {observations} 件の観測。これはデモであり、ライブの読み取りではありません。ライブの応答がレイヤーごとに置き換えます。",
      docs: "この表示の仕組み",
    },
    features: [
      { title: "地理空間レイヤー", body: "航空機、船舶、衛星、地震、火災、気象、地図上のインフラが一つの地球儀に並び、それぞれに情報源と更新間隔があります。" },
      { title: "すべての地点に情報源を", body: "各レイヤーが提供者を明記するため、観測をその出所までたどれます。" },
      { title: "フィードの状態", body: "ライブ、劣化、古い、利用不可をそのまま表示します。レイヤーを完全に見せるための差し替えは行いません。" },
      { title: "二つの視点、同じデータ", body: "地球儀と平面地図を切り替えられ、提供者が許可する範囲で衛星画像と地形も使えます。" },
      { title: "場所の検索", body: "名前で場所を探し、直接移動できます。結果は公開ジオコーダーによるもので、出典を表示します。" },
      { title: "閲覧は誰でも", body: "公開ビューにアカウントは不要です。Open Source Intelligence キーがあれば、完全な基盤で追加のレイヤーが使えます。" },
    ],
  },
  pt: {
    siteName: "OPEN SOURCE INTELLIGENCE, Inteligência de Fontes Abertas",
    siteDescription: "Uma plataforma independente de inteligência de fontes abertas de Andrew Aliela. Observações geoespaciais e OSINT reais num globo, com a fonte, a atualidade e o estado de cada camada tal como são.",
    heroEyebrow: "Uma plataforma independente de Open Source Intelligence",
    heroTitle: "Fontes abertas, no mapa",
    summary: "Este globo é uma plataforma independente de Open Source Intelligence de Andrew Aliela. Reúne num único mapa observações reais de fontes públicas, aeronaves, navios, satélites, eventos e riscos, e mostra a fonte e o estado de cada camada. Os dados degradados, desatualizados ou indisponíveis continuam identificados como tal.",
    featureTitle: "O que se vê aqui",
    featureIntro: "Seis coisas que pode fazer aqui com dados reais e abertos.",
    noteTitle: "Aja apenas dentro da sua autorização",
    noteBody: "Esta página mostra uma capacidade, não uma permissão. Recolha e investigue apenas onde tiver autorização legal para o fazer.",
    premium: {
      note: "Uma chave Open Source Intelligence acrescenta mais camadas:",
      showcase: "Sobre a Open Source Intelligence",
      beta: "Grátis durante a beta. Sem cartão.",
    },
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
      weather: "Tempo severo", netOutages: "Interrupções da Internet", attackOrigins: "Origens de ataques", radio: "Estações de rádio", traffic: "Trânsito rodoviário", infrastructure: "Infraestrutura mapeada", regions: "Regiões físicas", cableLandings: "Pontos de aterragem de cabos", opensky: "Aeronaves ADS-B", feodo: "Nós C2 de botnet", openMeteo: "Tempo atual", nuclear: "Instalações nucleares", osmPois: "POIs mapeados", malware: "IOCs de malware",
      },
      sourceLabels: {
        aviation: "Transponders de aeronaves", maritime: "Transponders de embarcações",
        satellites: "Elementos orbitais propagados (derivados)", cctv: "Diretório de câmaras públicas",
        seismic: "Observatórios sísmicos", seismicLive: "Feed sísmico da USGS",
        fires: "Satélites de anomalias térmicas", cyber: "Fontes de inteligência de ameaças",
        news: "Fontes públicas de notícias", conflict: "Relatórios de eventos de conflito",
        cables: "Conjunto de dados licenciado, não publicado",
      weather: "Eventos NASA EONET", netOutages: "Anotações do Cloudflare Radar", attackOrigins: "Origens L3 do Cloudflare Radar", radio: "Radio Browser directory", traffic: "TomTom traffic flow", infrastructure: "OpenStreetMap / OpenInfraMap (ODbL)", regions: "Natural Earth (public domain)", cableLandings: "TeleGeography landing points (licence not held)", opensky: "adsb.lol community ADS-B (ODbL)", feodo: "abuse.ch Feodo Tracker (CC0)", openMeteo: "Open-Meteo (CC BY 4.0)", nuclear: "Global nuclear facility reference dataset", osmPois: "OpenStreetMap Overpass (ODbL 1.0)", malware: "abuse.ch URLhaus (Auth-Key)",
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
        key_missing: "CHAVE NECESSÁRIA", loading: "A CARREGAR", snapshot: "INSTANTÂNEO", reference: "REFERÊNCIA",
      },
      reasons: {
        licensing: "Excluded: licence does not permit redistribution", keyRequired: "Source not configured",
        timeout: "Source temporarily unavailable", upstream: "Source temporarily unavailable",
        empty: "No observations currently", unknown: "Status unavailable",
        snapshot: "Demonstration snapshot, not live",
      },
      updatedLabel: "Atualizado",
      resetView: "Repor vista", zoomIn: "Aproximar", zoomOut: "Afastar",
      rotateLeft: "Rodar à esquerda", rotateRight: "Rodar à direita", globe: "Globo", mercator: "Mercator",
      details: "Detalhes", close: "Fechar", entities: "entidades", zulu: "ZULU",
      selectionTitle: "Entidade selecionada", selectionHint: "Clique num marcador para ver a observação mais recente relatada.",
      feedTitle: "Fluxo de inteligência", feedHint: "A seleção, a atividade das camadas e as mudanças de estado dos feeds aparecem aqui.",
      noSelection: "Nenhuma entidade selecionada",
      scanHint: "A varredura animada é apenas um efeito visual, as observações provêm das fontes indicadas em cada camada.",
      feedNoteTitle: "Sobre os feeds em direto",
      feedNoteBody: "Cada camada obtém observações ao seu próprio ritmo e indica a sua fonte em cada ponto. A etiqueta « em direto » significa que a fonte devolveu dados recentes; « degradado » significa dados parciais ou o último valor válido, nunca apresentados como uma leitura completa. As aeronaves podem estar indisponíveis quando um fornecedor bloqueia pedidos a partir deste servidor. O AIS marítimo pode não reportar navios mesmo com uma ligação ativa. Uma camada vazia com estado em direto significa que a fonte devolveu zero observações; uma camada só está indisponível quando a fonte não respondeu. Os indicadores da URLhaus podem chegar sem coordenadas e, nesse caso, nenhum marcador é desenhado. Posições em falta, respostas desatualizadas e fontes indisponíveis são reportadas como são, nenhum valor é inventado para preencher a lacuna.",
      attribution: "Dados dos feeds © os respetivos fornecedores · Mapa © OpenFreeMap / OpenMapTiles, dados © colaboradores do OpenStreetMap · MapLibre GL JS (BSD-3)",
      mapUnavailable: "Mapa 3D indisponível: o WebGL não pôde iniciar. O HUD permanece em modo limitado; as camadas configuradas continuam à esquerda.",
      loading: { status: "A carregar o mapa base · a ligar aos feeds", ready: "Globo pronto", failed: "Vista 3D indisponível, modo limitado" },
    },
    footer: "Open Source Intelligence, um projeto de Andrew Aliela.",
    snapshotText: {
      title: "Captura de demonstração",
      note: "Capturada em {date} UTC: {observations} observações em {layers} camadas. É uma demonstração, não uma leitura em direto. As respostas em direto substituem-na camada a camada.",
      docs: "Como funciona esta vista",
    },
    features: [
      { title: "Camadas geoespaciais", body: "Aeronaves, navios, satélites, sismos, incêndios, tempo atmosférico e infraestrutura mapeada partilham um globo, cada um com a sua fonte e o seu ritmo." },
      { title: "A fonte em cada ponto", body: "Cada camada nomeia o seu fornecedor, para que uma observação possa ser rastreada até à origem." },
      { title: "Estados das fontes", body: "Em direto, degradado, desatualizado e indisponível são mostrados como são. Nada é substituído para fazer uma camada parecer completa." },
      { title: "Duas vistas, os mesmos dados", body: "Alterne entre o globo e um mapa plano, com imagens de satélite e relevo quando o fornecedor o permite." },
      { title: "Pesquisa de locais", body: "Encontre um lugar pelo nome e vá diretamente a ele. Os resultados vêm de um geocodificador público, cuja atribuição é apresentada." },
      { title: "Aberto para ver", body: "A vista pública não requer conta. Uma chave Open Source Intelligence acrescenta mais camadas na plataforma completa." },
    ],
  },
};

export function dictionary(locale: Locale): Dictionary {
  return dictionaries[locale] ?? dictionaries.en;
}
