import type { Locale } from "@/lib/i18n";

/** Copy for the OSIRIS-style search surface, translated in all seven locales. */
export type SearchStrings = {
  placeholder: string;
  empty: string;
  failed: string;
  coordinates: string;
  attribution: string;
  shortcut: string;
};

export const searchStrings: Record<Locale, SearchStrings> = {
  en: {
    placeholder: "Search places, addresses or coordinates",
    empty: "No matching places found.",
    failed: "Place search is unavailable. Coordinate search still works.",
    coordinates: "Coordinates",
    attribution: "© OpenStreetMap contributors",
    shortcut: "Press / to search",
  },
  sw: {
    placeholder: "Tafuta maeneo, anwani au viwianishi",
    empty: "Hakuna maeneo yaliyopatikana.",
    failed: "Utafutaji wa maeneo haupatikani. Viwianishi bado vinafanya kazi.",
    coordinates: "Viwianishi",
    attribution: "© Washiriki wa OpenStreetMap",
    shortcut: "Bonyeza / kutafuta",
  },
  fr: {
    placeholder: "Rechercher des lieux, adresses ou coordonnées",
    empty: "Aucun lieu correspondant.",
    failed: "La recherche de lieux est indisponible. La recherche par coordonnées fonctionne toujours.",
    coordinates: "Coordonnées",
    attribution: "© Contributeurs OpenStreetMap",
    shortcut: "Appuyez sur / pour rechercher",
  },
  es: {
    placeholder: "Buscar lugares, direcciones o coordenadas",
    empty: "No se encontraron lugares.",
    failed: "La búsqueda de lugares no está disponible. La búsqueda por coordenadas sigue funcionando.",
    coordinates: "Coordenadas",
    attribution: "© Colaboradores de OpenStreetMap",
    shortcut: "Pulsa / para buscar",
  },
  de: {
    placeholder: "Orte, Adressen oder Koordinaten suchen",
    empty: "Keine passenden Orte gefunden.",
    failed: "Die Ortssuche ist nicht verfügbar. Die Koordinatensuche funktioniert weiterhin.",
    coordinates: "Koordinaten",
    attribution: "© OpenStreetMap-Mitwirkende",
    shortcut: "/ drücken zum Suchen",
  },
  ja: {
    placeholder: "場所、住所、座標を検索",
    empty: "該当する場所が見つかりません。",
    failed: "場所の検索は利用できません。座標検索は引き続き利用できます。",
    coordinates: "座標",
    attribution: "© OpenStreetMap 貢献者",
    shortcut: "/ キーで検索",
  },
  pt: {
    placeholder: "Pesquisar locais, endereços ou coordenadas",
    empty: "Nenhum local encontrado.",
    failed: "A pesquisa de locais está indisponível. A pesquisa por coordenadas continua a funcionar.",
    coordinates: "Coordenadas",
    attribution: "© Contribuidores do OpenStreetMap",
    shortcut: "Prima / para pesquisar",
  },
};
