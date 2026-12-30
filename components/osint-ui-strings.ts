import type { Locale } from "@/lib/i18n";

/**
 * UI copy for controls added after the seven-locale dictionary was settled.
 * Kept local to the globe surface so `lib/dictionaries.ts` (owned by another
 * agent) stays untouched and `scripts/check-i18n.mjs` keeps validating the
 * canonical dictionary. Every string is translated in all seven locales.
 */
export type GlobeUiStrings = {
  viewTitle: string;
  view: {
    africa: string; asia: string; europe: string; northAmerica: string; southAmerica: string;
    oceania: string; antarctica: string; middleEast: string; global: string;
  };
  viewFull: {
    africa: string; asia: string; europe: string; northAmerica: string; southAmerica: string;
    oceania: string; antarctica: string; middleEast: string; global: string;
  };
  grid: string;
  toolsTitle: string;
  toolsOpen: string;
  layersShort: string;
  toolsClose: string;
  aboutShort: string;
  statsTitle: string;
  tickerHide: string;
  tickerShow: string;
  guideOpen: string;
  guideTitle: string;
  guideStepSearch: string;
  guideStepLayer: string;
  guideStepMarker: string;
  guideDismiss: string;
  collapseLayers: string;
  expandLayers: string;
  altitudeNote: string;
  camera: {
    title: string;
    noMedia: string;
    loading: string;
    streamFailed: string;
    hlsUnsupported: string;
    openSource: string;
    source: string;
    imageAlt: string;
    close: string;
  };
};

const en: GlobeUiStrings = {
  viewTitle: "Map view",
  view: { africa: "Africa", asia: "Asia", europe: "Europe", northAmerica: "N. America", southAmerica: "S. America", oceania: "Oceania", antarctica: "Antarctica", middleEast: "M. East", global: "World" },
  viewFull: { africa: "Focus Africa", asia: "Focus Asia", europe: "Focus Europe", northAmerica: "Focus North America", southAmerica: "Focus South America", oceania: "Focus Oceania", antarctica: "Focus Antarctica", middleEast: "Focus Middle East", global: "Whole world" },
  grid: "Toggle coordinate grid",

  toolsTitle: "Tools and details",

  toolsOpen: "Tools",

  layersShort: "Layers",

  toolsClose: "Close",

  aboutShort: "About",

  statsTitle: "Status",

  tickerHide: "Hide ticker",

  tickerShow: "Show ticker",

  guideOpen: "Guide",

  guideTitle: "Quick start",

  guideStepSearch: "Search for a place, address or coordinates.",

  guideStepLayer: "Turn on a layer in the Layers panel.",

  guideStepMarker: "Click a marker on the globe for its details.",

  guideDismiss: "Got it",

  collapseLayers: "Collapse layers",

  expandLayers: "Show layers",
  altitudeNote: "Height is a labelled display scale; the sub-satellite point is real SGP4 data.",
  camera: {
    title: "Camera stream",
    noMedia: "No media source is published for this camera. Only its catalogue location is available.",
    loading: "Requesting stream…",
    streamFailed: "The stream could not be displayed. It is not shown as working.",
    hlsUnsupported: "This browser cannot play HLS. Open the source link instead.",
    openSource: "Open source",
    source: "Source",
    imageAlt: "Camera frame",
    close: "Close camera viewer",
  },
};

export const globeUi: Record<Locale, GlobeUiStrings> = {
  en,
  sw: {
    viewTitle: "Mtazamo wa ramani",
    view: { africa: "Africa", asia: "Asia", europe: "Europe", northAmerica: "N. America", southAmerica: "S. America", oceania: "Oceania", antarctica: "Antarctica", middleEast: "M. East", global: "World" },
    viewFull: { africa: "Focus Africa", asia: "Focus Asia", europe: "Focus Europe", northAmerica: "Focus North America", southAmerica: "Focus South America", oceania: "Focus Oceania", antarctica: "Focus Antarctica", middleEast: "Focus Middle East", global: "Whole world" },
    grid: "Washa au zima gridi ya viwianishi",

    toolsTitle: "Zana na maelezo",

    toolsOpen: "Zana",

    layersShort: "Tabaka",

    toolsClose: "Funga",

    aboutShort: "Kuhusu",

    statsTitle: "Hali",

    tickerHide: "Ficha mkondo",

    tickerShow: "Onyesha mkondo",

    guideOpen: "Mwongozo",

    guideTitle: "Anza haraka",

    guideStepSearch: "Tafuta mahali, anwani au viwianishi.",

    guideStepLayer: "Washa safu kwenye paneli ya Safu.",

    guideStepMarker: "Bofya alama kwenye globu kuona maelezo yake.",

    guideDismiss: "Nimeelewa",

    collapseLayers: "Kunja safu",

    expandLayers: "Onyesha safu",
    altitudeNote: "Urefu ni kipimo cha kuonyesha kilichoelezwa; hatua ya chini ya satelaiti ni data halisi ya SGP4.",
    camera: {
      title: "Mtiririko wa kamera",
      noMedia: "Hakuna chanzo cha vyombo vya habari kilichochapishwa kwa kamera hii. Mahali palipoandikwa tu vinapatikana.",
      loading: "Inaomba mtiririko…",
      streamFailed: "Mtiririko haukuweza kuonyeshwa. Hauonyeshwi kama unafanya kazi.",
      hlsUnsupported: "Kivinjari hiki hakiwezi kucheza HLS. Fungua kiungo cha chanzo badala yake.",
      openSource: "Fungua chanzo",
      source: "Chanzo",
      imageAlt: "Picha ya kamera",
      close: "Funga mtazamaji wa kamera",
    },
  },
  fr: {
    viewTitle: "Vue de la carte",
    view: { africa: "Africa", asia: "Asia", europe: "Europe", northAmerica: "N. America", southAmerica: "S. America", oceania: "Oceania", antarctica: "Antarctica", middleEast: "M. East", global: "World" },
    viewFull: { africa: "Focus Africa", asia: "Focus Asia", europe: "Focus Europe", northAmerica: "Focus North America", southAmerica: "Focus South America", oceania: "Focus Oceania", antarctica: "Focus Antarctica", middleEast: "Focus Middle East", global: "Whole world" },
    grid: "Afficher / masquer la grille de coordonnées",

    toolsTitle: "Outils et détails",

    toolsOpen: "Outils",

    layersShort: "Couches",

    toolsClose: "Fermer",

    aboutShort: "À propos",

    statsTitle: "État",

    tickerHide: "Masquer le bandeau",

    tickerShow: "Afficher le bandeau",

    guideOpen: "Guide",

    guideTitle: "Démarrage rapide",

    guideStepSearch: "Recherchez un lieu, une adresse ou des coordonnées.",

    guideStepLayer: "Activez une couche dans le panneau Couches.",

    guideStepMarker: "Cliquez sur un marqueur du globe pour afficher ses détails.",

    guideDismiss: "Compris",

    collapseLayers: "Réduire les couches",

    expandLayers: "Afficher les couches",
    altitudeNote: "La hauteur est une échelle d’affichage indiquée ; le point au sol est une donnée SGP4 réelle.",
    camera: {
      title: "Flux de la caméra",
      noMedia: "Aucune source média n’est publiée pour cette caméra. Seul son emplacement dans le catalogue est disponible.",
      loading: "Demande du flux…",
      streamFailed: "Le flux n’a pas pu être affiché. Il n’est pas présenté comme fonctionnel.",
      hlsUnsupported: "Ce navigateur ne peut pas lire le HLS. Ouvrez plutôt le lien source.",
      openSource: "Ouvrir la source",
      source: "Source",
      imageAlt: "Image de la caméra",
      close: "Fermer le visualiseur",
    },
  },
  es: {
    viewTitle: "Vista del mapa",
    view: { africa: "Africa", asia: "Asia", europe: "Europe", northAmerica: "N. America", southAmerica: "S. America", oceania: "Oceania", antarctica: "Antarctica", middleEast: "M. East", global: "World" },
    viewFull: { africa: "Focus Africa", asia: "Focus Asia", europe: "Focus Europe", northAmerica: "Focus North America", southAmerica: "Focus South America", oceania: "Focus Oceania", antarctica: "Focus Antarctica", middleEast: "Focus Middle East", global: "Whole world" },
    grid: "Mostrar u ocultar la cuadrícula de coordenadas",

    toolsTitle: "Herramientas y detalles",

    toolsOpen: "Herramientas",

    layersShort: "Capas",

    toolsClose: "Cerrar",

    aboutShort: "Acerca",

    statsTitle: "Estado",

    tickerHide: "Ocultar la cinta",

    tickerShow: "Mostrar la cinta",

    guideOpen: "Guía",

    guideTitle: "Inicio rápido",

    guideStepSearch: "Busca un lugar, dirección o coordenadas.",

    guideStepLayer: "Activa una capa en el panel Capas.",

    guideStepMarker: "Haz clic en un marcador del globo para ver sus detalles.",

    guideDismiss: "Entendido",

    collapseLayers: "Contraer capas",

    expandLayers: "Mostrar capas",
    altitudeNote: "La altura es una escala de visualización indicada; el punto sub-satélite es un dato SGP4 real.",
    camera: {
      title: "Flujo de la cámara",
      noMedia: "Esta cámara no publica ninguna fuente de medios. Solo está disponible su ubicación de catálogo.",
      loading: "Solicitando el flujo…",
      streamFailed: "No se pudo mostrar el flujo. No se presenta como funcional.",
      hlsUnsupported: "Este navegador no puede reproducir HLS. Abra el enlace de la fuente.",
      openSource: "Abrir fuente",
      source: "Fuente",
      imageAlt: "Imagen de la cámara",
      close: "Cerrar el visor de cámara",
    },
  },
  de: {
    viewTitle: "Kartenansicht",
    view: { africa: "Africa", asia: "Asia", europe: "Europe", northAmerica: "N. America", southAmerica: "S. America", oceania: "Oceania", antarctica: "Antarctica", middleEast: "M. East", global: "World" },
    viewFull: { africa: "Focus Africa", asia: "Focus Asia", europe: "Focus Europe", northAmerica: "Focus North America", southAmerica: "Focus South America", oceania: "Focus Oceania", antarctica: "Focus Antarctica", middleEast: "Focus Middle East", global: "Whole world" },
    grid: "Koordinatengitter ein-/ausblenden",

    toolsTitle: "Werkzeuge und Details",

    toolsOpen: "Werkzeuge",

    layersShort: "Ebenen",

    toolsClose: "Schließen",

    aboutShort: "Info",

    statsTitle: "Status",

    tickerHide: "Laufband ausblenden",

    tickerShow: "Laufband einblenden",

    guideOpen: "Anleitung",

    guideTitle: "Schnellstart",

    guideStepSearch: "Ort, Adresse oder Koordinaten suchen.",

    guideStepLayer: "Ebene im Ebenen-Panel einschalten.",

    guideStepMarker: "Auf einen Marker auf dem Globus klicken, um Details zu sehen.",

    guideDismiss: "Verstanden",

    collapseLayers: "Ebenen einklappen",

    expandLayers: "Ebenen anzeigen",
    altitudeNote: "Die Höhe ist eine gekennzeichnete Darstellungs-Skala; der Subsatellitenpunkt stammt aus echten SGP4-Daten.",
    camera: {
      title: "Kamerastream",
      noMedia: "Für diese Kamera wird keine Medienquelle veröffentlicht. Nur ihr Katalogort ist verfügbar.",
      loading: "Stream wird angefordert…",
      streamFailed: "Der Stream konnte nicht angezeigt werden. Er wird nicht als funktionierend dargestellt.",
      hlsUnsupported: "Dieser Browser kann HLS nicht abspielen. Öffnen Sie stattdessen den Quelllink.",
      openSource: "Quelle öffnen",
      source: "Quelle",
      imageAlt: "Kamerabild",
      close: "Kamerafenster schließen",
    },
  },
  ja: {
    viewTitle: "地図の表示",
    view: { africa: "Africa", asia: "Asia", europe: "Europe", northAmerica: "N. America", southAmerica: "S. America", oceania: "Oceania", antarctica: "Antarctica", middleEast: "M. East", global: "World" },
    viewFull: { africa: "Focus Africa", asia: "Focus Asia", europe: "Focus Europe", northAmerica: "Focus North America", southAmerica: "Focus South America", oceania: "Focus Oceania", antarctica: "Focus Antarctica", middleEast: "Focus Middle East", global: "Whole world" },
    grid: "座標グリッドの表示切替",

    toolsTitle: "ツールと詳細",

    toolsOpen: "ツール",

    layersShort: "レイヤー",

    toolsClose: "閉じる",

    aboutShort: "概要",

    statsTitle: "状態",

    tickerHide: "ティッカーを隠す",

    tickerShow: "ティッカーを表示",

    guideOpen: "ガイド",

    guideTitle: "クイックスタート",

    guideStepSearch: "場所、住所、座標を検索します。",

    guideStepLayer: "レイヤーパネルでレイヤーをオンにします。",

    guideStepMarker: "地球儀のマーカーをクリックすると詳細が表示されます。",

    guideDismiss: "了解",

    collapseLayers: "レイヤーを折りたたむ",

    expandLayers: "レイヤーを表示",
    altitudeNote: "高さは明示された表示スケールです。直下点は実際の SGP4 データです。",
    camera: {
      title: "カメラのストリーム",
      noMedia: "このカメラには公開されている映像ソースがありません。カタログ上の位置のみ利用できます。",
      loading: "ストリームを要求中…",
      streamFailed: "ストリームを表示できませんでした。動作しているとは表示しません。",
      hlsUnsupported: "このブラウザは HLS を再生できません。代わりにソースリンクを開いてください。",
      openSource: "ソースを開く",
      source: "ソース",
      imageAlt: "カメラ画像",
      close: "カメラビューアを閉じる",
    },
  },
  pt: {
    viewTitle: "Vista do mapa",
    view: { africa: "Africa", asia: "Asia", europe: "Europe", northAmerica: "N. America", southAmerica: "S. America", oceania: "Oceania", antarctica: "Antarctica", middleEast: "M. East", global: "World" },
    viewFull: { africa: "Focus Africa", asia: "Focus Asia", europe: "Focus Europe", northAmerica: "Focus North America", southAmerica: "Focus South America", oceania: "Focus Oceania", antarctica: "Focus Antarctica", middleEast: "Focus Middle East", global: "Whole world" },
    grid: "Mostrar/ocultar a grelha de coordenadas",

    toolsTitle: "Ferramentas e detalhes",

    toolsOpen: "Ferramentas",

    layersShort: "Camadas",

    toolsClose: "Fechar",

    aboutShort: "Sobre",

    statsTitle: "Estado",

    tickerHide: "Ocultar o ticker",

    tickerShow: "Mostrar o ticker",

    guideOpen: "Guia",

    guideTitle: "Início rápido",

    guideStepSearch: "Pesquise um local, endereço ou coordenadas.",

    guideStepLayer: "Ative uma camada no painel Camadas.",

    guideStepMarker: "Clique num marcador do globo para ver os detalhes.",

    guideDismiss: "Entendi",

    collapseLayers: "Recolher camadas",

    expandLayers: "Mostrar camadas",
    altitudeNote: "A altitude é uma escala de visualização identificada; o ponto sub-satélite é um dado SGP4 real.",
    camera: {
      title: "Fluxo da câmara",
      noMedia: "Não existe qualquer fonte de média publicada para esta câmara. Apenas a localização no catálogo está disponível.",
      loading: "A pedir o fluxo…",
      streamFailed: "Não foi possível apresentar o fluxo. Não é mostrado como funcional.",
      hlsUnsupported: "Este navegador não pode reproduzir HLS. Abra antes o link da fonte.",
      openSource: "Abrir fonte",
      source: "Fonte",
      imageAlt: "Imagem da câmara",
      close: "Fechar o visualizador da câmara",
    },
  },
};
