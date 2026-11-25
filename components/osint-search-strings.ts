import type { Locale } from "@/lib/i18n";

/** Copy for the OSIRIS-style search surface, translated in all seven locales. */
export type SearchStrings = {
  placeholder: string;
  empty: string;
  failed: string;
  coordinates: string;
  attribution: string;
  shortcut: string;
  /** Template: `{n}` is replaced with kilometres. */
  distance: string;
  /** Labels for the geocoder's normalised categories (unknown uses `place`). */
  category: Record<"airport" | "country" | "region" | "city" | "street" | "address" | "poi" | "place" | "coordinates", string>;
};

export const searchStrings: Record<Locale, SearchStrings> = {
  en: {
    placeholder: "Search places, addresses or coordinates",
    empty: "No matching places found.",
    failed: "Place search is unavailable. Coordinate search still works.",
    coordinates: "Coordinates",
    attribution: "© OpenStreetMap contributors",
    shortcut: "Press / to search",
    distance: "{n} km away",
    category: {
      airport: "Airport", country: "Country", region: "Region", city: "City", street: "Street",
      address: "Address", poi: "Point of interest", place: "Place", coordinates: "Coordinates",
    },
  },
  sw: {
    placeholder: "Tafuta maeneo, anwani au viwianishi",
    empty: "Hakuna maeneo yaliyopatikana.",
    failed: "Utafutaji wa maeneo haupatikani. Viwianishi bado vinafanya kazi.",
    coordinates: "Viwianishi",
    attribution: "© Washiriki wa OpenStreetMap",
    shortcut: "Bonyeza / kutafuta",
    distance: "{n} km kutoka hapa",
    category: {
      airport: "Uwanja wa ndege", country: "Nchi", region: "Mkoa", city: "Jiji", street: "Barabara",
      address: "Anwani", poi: "Mahali pa kuvutia", place: "Mahali", coordinates: "Viwianishi",
    },
  },
  fr: {
    placeholder: "Rechercher des lieux, adresses ou coordonnées",
    empty: "Aucun lieu correspondant.",
    failed: "La recherche de lieux est indisponible. La recherche par coordonnées fonctionne toujours.",
    coordinates: "Coordonnées",
    attribution: "© Contributeurs OpenStreetMap",
    shortcut: "Appuyez sur / pour rechercher",
    distance: "à {n} km",
    category: {
      airport: "Aéroport", country: "Pays", region: "Région", city: "Ville", street: "Rue",
      address: "Adresse", poi: "Point d’intérêt", place: "Lieu", coordinates: "Coordonnées",
    },
  },
  es: {
    placeholder: "Buscar lugares, direcciones o coordenadas",
    empty: "No se encontraron lugares.",
    failed: "La búsqueda de lugares no está disponible. La búsqueda por coordenadas sigue funcionando.",
    coordinates: "Coordenadas",
    attribution: "© Colaboradores de OpenStreetMap",
    shortcut: "Pulsa / para buscar",
    distance: "a {n} km",
    category: {
      airport: "Aeropuerto", country: "País", region: "Región", city: "Ciudad", street: "Calle",
      address: "Dirección", poi: "Punto de interés", place: "Lugar", coordinates: "Coordenadas",
    },
  },
  de: {
    placeholder: "Orte, Adressen oder Koordinaten suchen",
    empty: "Keine passenden Orte gefunden.",
    failed: "Die Ortssuche ist nicht verfügbar. Die Koordinatensuche funktioniert weiterhin.",
    coordinates: "Koordinaten",
    attribution: "© OpenStreetMap-Mitwirkende",
    shortcut: "/ drücken zum Suchen",
    distance: "{n} km entfernt",
    category: {
      airport: "Flughafen", country: "Land", region: "Region", city: "Stadt", street: "Straße",
      address: "Adresse", poi: "Sehenswürdigkeit", place: "Ort", coordinates: "Koordinaten",
    },
  },
  ja: {
    placeholder: "場所、住所、座標を検索",
    empty: "該当する場所が見つかりません。",
    failed: "場所の検索は利用できません。座標検索は引き続き利用できます。",
    coordinates: "座標",
    attribution: "© OpenStreetMap 貢献者",
    shortcut: "/ キーで検索",
    distance: "約 {n} km",
    category: {
      airport: "空港", country: "国", region: "地域", city: "都市", street: "通り",
      address: "住所", poi: "観光スポット", place: "場所", coordinates: "座標",
    },
  },
  pt: {
    placeholder: "Pesquisar locais, endereços ou coordenadas",
    empty: "Nenhum local encontrado.",
    failed: "A pesquisa de locais está indisponível. A pesquisa por coordenadas continua a funcionar.",
    coordinates: "Coordenadas",
    attribution: "© Contribuidores do OpenStreetMap",
    shortcut: "Prima / para pesquisar",
    distance: "a {n} km",
    category: {
      airport: "Aeroporto", country: "País", region: "Região", city: "Cidade", street: "Rua",
      address: "Morada", poi: "Ponto de interesse", place: "Local", coordinates: "Coordenadas",
    },
  },
};
