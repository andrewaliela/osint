import type { Feature, FeatureCollection, LineString, Point } from "geojson";

/**
 * Shared layer model and feed normalisation for the OSINT globe.
 *
 * The globe bundles no observation records. Every marker drawn on the map comes
 * from this project's own `/api/feeds/{layerId}` endpoint; this module holds
 * only layer metadata, safe defaults and a strict normaliser for that wire
 * format. Malformed or unknown responses are downgraded to `unavailable`, so
 * the client can never present them as a live observation.
 *
 * Submarine cable routes are a licensed-excluded source (TeleGeography). They
 * are listed in the HUD but reported as unavailable, licensing rather than
 * drawn from an unverified or substituted dataset. No data from God's Eye View
 * or World Monitor is included.
 */

export const LAYER_IDS = [
  "aviation",
  "maritime",
  "satellites",
  "cctv",
  "seismic",
  "seismicLive",
  "fires",
  "cyber",
  "news",
  "conflict",
  "cables",
  "weather",
  "netOutages",
  "attackOrigins",
  "radio",
  "traffic",
  "infrastructure",
  "regions",
  "cableLandings",
  "opensky",
  "feodo",
  "openMeteo",
  "nuclear",
  "osmPois",
  "malware",
] as const;

export type LayerId = (typeof LAYER_IDS)[number];
export type LayerGroup =
  | "aviation"
  | "maritime"
  | "space"
  | "surveillance"
  | "hazard"
  | "threat"
  | "network"
  | "netintel"
  | "mobility"
  | "streams"
  | "geodata";
export type LayerKind = "point" | "line";

/**
 * Wire states returned by `GET /api/feeds/{id}` plus two client-only states:
 * `loading` (no response yet) and `snapshot` (a bundled, time-stamped
 * demonstration capture is shown because this visit has not received live data
 * for that layer yet).
 */
export type FeedState = "live" | "degraded" | "stale" | "unavailable" | "key_missing" | "loading" | "snapshot";

export const REASON_KEYS = ["licensing", "keyRequired", "timeout", "upstream", "empty", "unknown", "snapshot"] as const;
export type ReasonKey = (typeof REASON_KEYS)[number];

export type LayerDefinition = {
  id: LayerId;
  group: LayerGroup;
  kind: LayerKind;
  color: string;
  radius: number;
};

export type OsintProperties = {
  id: string;
  name: string;
  detail: string;
  /** Layer id for most feeds; satellite sources publish their own categories. */
  category?: string;
  /** Published camera media, preserved only when the source supplies it. */
  mediaUrl?: string;
  mediaType?: string;
};

export type GeoFeature = Feature<Point | LineString, OsintProperties>;

export type LayerFeed = {
  state: FeedState;
  /** Provider label supplied by the feed (a proper noun, not translated prose). */
  source: string;
  fetchedAt?: string;
  /** Raw reason supplied by the feed; shown only when it has no known key. */
  reason?: string;
  reasonKey: ReasonKey;
  collection: FeatureCollection<Point | LineString, OsintProperties>;
};

/** Palette follows the dark operations HUD: cyan/gold on near-black. */
export const LAYERS: LayerDefinition[] = [
  { id: "aviation", group: "aviation", kind: "point", color: "#00E5FF", radius: 4.5 },
  { id: "maritime", group: "maritime", kind: "point", color: "#448AFF", radius: 4.5 },
  { id: "traffic", group: "mobility", kind: "point", color: "#FFB74D", radius: 4.5 },
  { id: "satellites", group: "space", kind: "point", color: "#B388FF", radius: 4.5 },
  { id: "cctv", group: "surveillance", kind: "point", color: "#00E676", radius: 4 },
  { id: "news", group: "surveillance", kind: "point", color: "#D4AF37", radius: 4 },
  { id: "radio", group: "streams", kind: "point", color: "#7E57C2", radius: 4 },
  { id: "infrastructure", group: "geodata", kind: "point", color: "#8D6E63", radius: 4 },
  { id: "regions", group: "geodata", kind: "point", color: "#26A69A", radius: 3 },
  { id: "cableLandings", group: "geodata", kind: "point", color: "#4DD0E1", radius: 3 },
  { id: "opensky", group: "aviation", kind: "point", color: "#4FC3F7", radius: 4 },
  { id: "feodo", group: "network", kind: "point", color: "#EF5350", radius: 4 },
  { id: "openMeteo", group: "hazard", kind: "point", color: "#29C6A5", radius: 4 },
  { id: "nuclear", group: "threat", kind: "point", color: "#FF7043", radius: 4 },
  { id: "osmPois", group: "geodata", kind: "point", color: "#9CCC65", radius: 3 },
  { id: "malware", group: "network", kind: "point", color: "#FF5252", radius: 4 },
  { id: "seismic", group: "hazard", kind: "point", color: "#FF9500", radius: 5 },
  { id: "seismicLive", group: "hazard", kind: "point", color: "#FFB300", radius: 5 },
  { id: "fires", group: "hazard", kind: "point", color: "#FF6D00", radius: 5 },
  { id: "weather", group: "hazard", kind: "point", color: "#26C6DA", radius: 5 },
  { id: "conflict", group: "threat", kind: "point", color: "#FF3D3D", radius: 6 },
  { id: "cables", group: "threat", kind: "line", color: "#4DD0E1", radius: 2 },
  { id: "cyber", group: "network", kind: "point", color: "#E040FB", radius: 4.5 },
  { id: "netOutages", group: "netintel", kind: "point", color: "#FF8A65", radius: 4.5 },
  { id: "attackOrigins", group: "netintel", kind: "point", color: "#F06292", radius: 4.5 },
];

export const LAYER_GROUPS: LayerGroup[] = [
  "aviation", "maritime", "mobility", "space", "surveillance", "streams", "hazard", "threat", "network", "netintel", "geodata",
];

/**
 * Sub-layers narrow a parent feed to real data the source actually publishes.
 * Satellite categories come from the TLE name; camera sub-layers separate a
 * catalogue location from a camera with a published media URL. Nothing here
 * invents a new data source or a new observation.
 */
export type SubLayer = {
  id: string;
  parent: LayerId;
  /** Features whose `category` is one of these are shown. */
  categories?: string[];
  /** For CCTV: `feed` needs a published media URL, `location` does not. */
  media?: "feed" | "location";
};

export const SUB_LAYERS: Record<LayerId, SubLayer[]> = {
  satellites: [
    { id: "sat-comms", parent: "satellites", categories: ["starlink"] },
    { id: "sat-military", parent: "satellites", categories: ["military"] },
    { id: "sat-navigation", parent: "satellites", categories: ["navigation"] },
    { id: "sat-earth", parent: "satellites", categories: ["earth_obs"] },
    { id: "sat-science", parent: "satellites", categories: ["science"] },
    { id: "sat-other", parent: "satellites", categories: ["other"] },
  ],
  cctv: [
    { id: "cctv-feeds", parent: "cctv", media: "feed" },
    { id: "cctv-locations", parent: "cctv", media: "location" },
  ],
  maritime: [], seismic: [], seismicLive: [], fires: [], conflict: [], cyber: [],
  netOutages: [], attackOrigins: [], radio: [], cableLandings: [],
  aviation: [
    { id: "av-live", parent: "aviation", categories: ["aviation"] },
    { id: "av-military", parent: "aviation", categories: ["military-aircraft"] },
    { id: "av-airports", parent: "aviation", categories: ["airport"] },
  ],
  weather: [
    { id: "wx-events", parent: "weather", categories: ["weather"] },
    { id: "wx-alerts", parent: "weather", categories: ["weather-alert"] },
    { id: "wx-metar", parent: "weather", categories: ["metar"] },
    { id: "wx-pirep", parent: "weather", categories: ["pirep"] },
    { id: "wx-hazard", parent: "weather", categories: ["hazard"] },
  ],
  news: [
    { id: "news-reports", parent: "news", categories: ["news"] },
    { id: "news-geo", parent: "news", categories: ["geolocated-news"] },
  ],
  infrastructure: [
    { id: "infra-datacenter", parent: "infrastructure", categories: ["datacenter"] },
    { id: "infra-dam", parent: "infrastructure", categories: ["dam"] },
  ],
  regions: [
    { id: "reg-land", parent: "regions", categories: ["region"] },
    { id: "reg-marine", parent: "regions", categories: ["marine"] },
    { id: "reg-city", parent: "regions", categories: ["city"] },
  ],
  traffic: [
    { id: "tr-road", parent: "traffic", categories: ["traffic"] },
    { id: "tr-bike", parent: "traffic", categories: ["bikeshare"] },
  ],
  cables: [
    { id: "cab-lines", parent: "cables", categories: ["submarine-cable"] },
  ],
  opensky: [], feodo: [], openMeteo: [], nuclear: [],
  malware: [],
  osmPois: [
    { id: "osm-hospital", parent: "osmPois", categories: ["hospital"] },
    { id: "osm-education", parent: "osmPois", categories: ["education"] },
    { id: "osm-power", parent: "osmPois", categories: ["power"] },
    { id: "osm-industrial", parent: "osmPois", categories: ["industrial"] },
    { id: "osm-other", parent: "osmPois", categories: ["mapped-poi"] },
  ],
};

export function subLayerMatches(sub: SubLayer, feature: { properties?: { category?: string; mediaUrl?: string } }): boolean {
  const props = feature.properties ?? {};
  if (sub.categories) return sub.categories.includes(String(props.category ?? ""));
  if (sub.media === "feed") return typeof props.mediaUrl === "string" && props.mediaUrl.length > 0;
  if (sub.media === "location") return !(typeof props.mediaUrl === "string" && props.mediaUrl.length > 0);
  return true;
}

/**
 * Per-layer refresh cadence. Fast-moving transport and seismic feeds are
 * polled every 60–90s; slower event and imagery layers every 5–15 minutes.
 * The licensed-excluded cable layer keeps a slow cadence only so its honest
 * "unavailable, licensing" state can be refreshed if that ever changes.
 */
export const FEED_INTERVAL_MS: Record<LayerId, number> = {
  aviation: 90_000,
  maritime: 60_000,
  satellites: 600_000,
  cctv: 300_000,
  seismic: 90_000,
  seismicLive: 60_000,
  fires: 600_000,
  cyber: 300_000,
  news: 600_000,
  conflict: 900_000,
  cables: 900_000,
  weather: 600_000,
  netOutages: 300_000,
  attackOrigins: 300_000,
  radio: 900_000,
  traffic: 120_000,
  infrastructure: 3_600_000,
  regions: 3_600_000,
  cableLandings: 3_600_000,
  opensky: 300_000,
  feodo: 1_800_000,
  openMeteo: 900_000,
  nuclear: 3_600_000,
  osmPois: 24 * 60 * 60_000,
  malware: 30 * 60_000,
};

/** Per-request deadline. An aborted request keeps the last good response. */
/** Server feed proxies can take >8s on a cold cache (CelesTrak, FIRMS, GDELT). */
export const FEED_TIMEOUT_MS = 25_000;

/**
 * Sources that cannot be licensed for distribution. Never rendered as live
 * data, even if a development checkout still carries the source files. The
 * client forces these layers to `unavailable` with a licence reason.
 */
export const LICENSING_EXCLUDED: ReadonlySet<LayerId> = new Set<LayerId>([
  "cables",
  "cableLandings",
]);

/**
 * Layers counted by the aggregate status chip. Licensing-excluded cables and
 * the non-geospatial CISA KEV catalogue are structurally unavailable, not a
 * feed failure, so they must not turn the whole HUD red.
 */
export const AGGREGATE_LAYER_IDS: readonly LayerId[] = LAYER_IDS.filter(
  (id) => id !== "cyber" && !LICENSING_EXCLUDED.has(id),
);

/** Fresh, independent collection. Used for every source and for last-good fallbacks. */
export function emptyCollection(): FeatureCollection<Point | LineString, OsintProperties> {
  return { type: "FeatureCollection", features: [] };
}

export const EMPTY_COLLECTION = emptyCollection();

const FEED_STATES: readonly FeedState[] = ["live", "degraded", "stale", "unavailable", "key_missing"];

/** Map a provider's free-text reason onto a key the UI can translate. */
export function reasonKeyFor(reason?: string): ReasonKey {
  const value = (reason ?? "").toLowerCase();
  if (/licen|telegeography|copyright|not licensed|licensing|restricted/.test(value)) return "licensing";
  if (/api[_ -]?key|key[_ -]?missing|missing key|not set|credential|token|secret|unauthori[sz]ed|401|403/.test(value)) {
    return "keyRequired";
  }
  if (/timeout|timed out|abort|deadline/.test(value)) return "timeout";
  if (/empty|no data|no records|not available|nothing to report/.test(value)) return "empty";
  if (/upstream|network|fetch|http|provider|offline|could not|failed|error|stream|5\d\d/.test(value)) {
    return "upstream";
  }
  return "unknown";
}

/** Build a feed state without data; used by callers to degrade an old response. */
export function unavailableFeed(reason: string, state: FeedState = "unavailable"): LayerFeed {
  return {
    state,
    source: "",
    reason,
    reasonKey: reasonKeyFor(reason),
    collection: emptyCollection(),
  };
}

/**
 * Validate `GET /api/feeds/{id}` at the client boundary. Only the documented
 * fields are kept; an unrecognised state becomes `unavailable` and an
 * unrecognised feature category falls back to the requested layer id.
 */
export function normalizeFeed(layerId: LayerId, data: unknown): LayerFeed {
  if (!data || typeof data !== "object") return unavailableFeed("upstream: invalid response");

  const raw = data as Record<string, unknown>;
  const state: FeedState = FEED_STATES.includes(raw.state as FeedState) ? (raw.state as FeedState) : "unavailable";
  const source = typeof raw.source === "string" ? raw.source.slice(0, 120) : "";
  const fetchedAt = typeof raw.fetchedAt === "string" ? raw.fetchedAt.slice(0, 40) : undefined;
  const reason = typeof raw.reason === "string" ? raw.reason.slice(0, 240) : undefined;
  const features: GeoFeature[] = [];

  const collection = raw.features;
  const rows = collection && typeof collection === "object" && Array.isArray((collection as { features?: unknown }).features)
    ? (collection as { features: unknown[] }).features
    : [];

  for (const row of rows.slice(0, 20_000)) {
    if (!row || typeof row !== "object") continue;
    const candidate = row as {
      geometry?: { type?: unknown; coordinates?: unknown };
      properties?: Record<string, unknown>;
    };
    const geometry = candidate.geometry;
    if (!geometry || (geometry.type !== "Point" && geometry.type !== "LineString")) continue;
    if (!Array.isArray(geometry.coordinates)) continue;
    const props = candidate.properties && typeof candidate.properties === "object" ? candidate.properties : {};
    const id = typeof props.id === "string" ? props.id : "";
    if (!id) continue;
    const name = typeof props.name === "string" ? props.name : id;
    const detail = typeof props.detail === "string" ? props.detail : "";
    // Satellite feeds publish their own real categories (starlink, military,
    // navigation, earth_obs, science, other). Keep them so the lifted shell
    // can be coloured by category; other layers keep their layer id.
    const category =
      typeof props.category === "string" && props.category.length > 0
        ? props.category.slice(0, 40)
        : layerId;

    features.push({
      type: "Feature",
      id,
      geometry: geometry as unknown as Point | LineString,
      properties: {
        id, name, detail, category,
        ...(typeof props.mediaUrl === "string" && props.mediaUrl.length <= 2048
          ? { mediaUrl: props.mediaUrl }
          : {}),
        ...(props.mediaType === "image" || props.mediaType === "mjpeg" || props.mediaType === "hls"
          ? { mediaType: props.mediaType }
          : {}),
      },
    });
  }

  return {
    state,
    source,
    fetchedAt,
    reason,
    reasonKey: reasonKeyFor(reason),
    collection: { type: "FeatureCollection", features },
  };
}

/**
 * Day/night terminator as a closed polygon. Adapted from OSIRIS
 * (MIT-licensed reference code; the original
 * `computeSolarTerminator` is in the reference implementation. The polygon is
 * a coarse geometric approximation for visual context, not a solar ephemeris.
 */
export function solarTerminator(date: Date): [number, number][] {
  const dayOfYear = Math.floor((date.getTime() - new Date(date.getUTCFullYear(), 0, 0).getTime()) / 86_400_000);
  const declination = -23.44 * Math.cos((2 * Math.PI / 365) * (dayOfYear + 10));
  const decRad = (declination * Math.PI) / 180;
  const utcHours = date.getUTCHours() + date.getUTCMinutes() / 60;
  const subsolarLng = (12 - utcHours) * 15;
  const points: [number, number][] = [];
  for (let lng = -180; lng <= 180; lng += 2) {
    const lngRad = ((lng - subsolarLng) * Math.PI) / 180;
    const lat = (Math.atan(-Math.cos(lngRad) / Math.tan(decRad)) * 180) / Math.PI;
    points.push([lng, lat]);
  }
  const darkSide = declination >= 0 ? -90 : 90;
  points.push([180, darkSide], [-180, darkSide], points[0]);
  return points;
}
