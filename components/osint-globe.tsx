"use client";

/**
 * Interactive OSINT globe. No observation records are bundled: every marker
 * comes from this project's own `/api/feeds/{layerId}` endpoint. Each layer is
 * polled at its own cadence, keeps its last good response on failure and
 * reports its source and state (live, degraded, stale, unavailable, key
 * missing or loading). Nothing is labelled live unless the API says so.
 *
 * MapLibre GL JS is BSD-3-Clause. The dark basemap is the keyless OpenFreeMap
 * Dark style (OpenFreeMap / OpenMapTiles, data from OpenStreetMap contributors);
 * its attribution control stays enabled. The day/night terminator and the altitude-lifted satellite
 * custom layer are adapted from MIT-licensed reference code; see
 * data/local/LICENSES.md for attribution and licence notes.
 * see components/satellite-layer.ts.
 */

import Link from "next/link";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { Feature, FeatureCollection, LineString, Point, Polygon } from "geojson";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { GlobeDictionary } from "@/lib/dictionaries";
import type { Locale } from "@/lib/i18n";
import { requestVisitorCenter, resolveInitialCenter } from "@/lib/initial-view";
import { localePath } from "@/lib/site";
import {
  Activity, Bike, Building2, Cable, Camera as CameraIcon, Circle, CloudLightning, Compass, Crosshair,
  FlaskConical, Flame, Globe2, Landmark, MapPin, MapPinned, Mountain, Newspaper, Plane, Radio,
  Route, Satellite as SatelliteIcon, Search as SearchIcon, Send, Server, Shield, ShieldAlert, Ship,
  TriangleAlert, Video, Waves, Wind, Zap,
  type LucideIcon,
} from "lucide-react";
import { searchStrings, type SearchStrings } from "./osint-search-strings";
import { LoadingOverlay, type LoaderState } from "./loading-overlay";
import { CameraViewer, type CameraTarget, type MediaType } from "./camera-viewer";
import { globeUi } from "./osint-ui-strings";
import { aboutStrings } from "./osint-about-strings";
import { investigationStrings } from "./osint-investigation-strings";
import { AboutPanel, type SnapshotMeta } from "./about-panel";
import { InvestigationPanel } from "./investigation-panel";
import { summariseHealth, uniqueObservationCount } from "@/lib/health";
import {
  buildCaseObservation,
  caseFileName,
  serialiseCase,
  type CaseObservation,
} from "@/lib/investigation";
import type { SnapshotLayer } from "@/lib/snapshot";
import {
  createSatelliteLayer,
  type SatPoint,
  type SatelliteLayer,
} from "./satellite-layer";
import {
  AGGREGATE_LAYER_IDS,
  EMPTY_COLLECTION,
  FEED_INTERVAL_MS,
  FEED_TIMEOUT_MS,
  LAYERS,
  LAYER_GROUPS,
  LAYER_IDS,
  LICENSING_EXCLUDED,
  SUB_LAYERS,
  subLayerMatches,
  emptyCollection,
  normalizeFeed,
  solarTerminator,
  type FeedState,
  type LayerFeed,
  type LayerGroup,
  type LayerId,
  type OsintProperties,
} from "@/lib/osint-data";

const ONLINE_STYLE_URL = "https://tiles.openfreemap.org/styles/dark";

/** Minimal keyless style used when the basemap CDN cannot be reached. */
const OFFLINE_STYLE = {
  version: 8,
  sources: {},
  layers: [{ id: "offline-background", type: "background", paint: { "background-color": "#04040A" } }],
} as unknown as Parameters<maplibregl.Map["setStyle"]>[0];

/**
 * The globe markers are the same Lucide glyphs as the legend, rasterised once
 * into PNGs under `public/icons/` (2x for crisp rendering) and registered as
 * MapLibre sprite images. One image per layer keeps the legend colours exactly:
 * each PNG already carries its layer colour and a dark disc for contrast.
 */
const ICON_IMAGE_PREFIX = "osint-icon-";
const ICON_PIXEL_RATIO = 2;

/** Icons scale with zoom so they stay readable at global view and street level. */
const ICON_SIZE = [
  "interpolate", ["linear"], ["zoom"],
  0.6, 0.52,
  2, 0.72,
  4, 0.96,
  8, 1.16,
  12, 1.35,
];

type Entity = {
  id: string;
  layerId: LayerId;
  name: string;
  detail: string;
  lat: number;
  lng: number;
  /** Published only when a feed supplies it; otherwise CameraViewer checks the raw feed. */
  mediaUrl?: string;
  mediaType?: MediaType;
  /** Satellite display altitude in km, real when published, otherwise labelled visual. */
  altKm?: number;
};

type FeedEntry = { time: string; text: string };

/** Stable enough to avoid redundant MapLibre setData calls for static layers. */
function collectionSignature(collection: { features: Array<{ geometry: { type: string; coordinates?: unknown }; properties?: { id?: string } }> }): string {
  const rows = collection.features;
  if (!rows.length) return "0";
  // Rolling hash of every id and coordinate: identical responses never trigger
  // a MapLibre setData (and therefore never re-layout symbol glyphs).
  let hash = 2166136261;
  const mix = (value: string) => {
    for (let i = 0; i < value.length; i++) {
      hash ^= value.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
  };
  mix(String(rows.length));
  for (const row of rows) {
    mix(String(row.properties?.id ?? ""));
    const c = row.geometry.coordinates;
    if (Array.isArray(c)) mix(`${c[0] ?? ""},${c[1] ?? ""}`);
  }
  return `${rows.length}:${(hash >>> 0).toString(36)}`;
}
type SearchResult = {
  id: string;
  name: string;
  detail: string;
  lat: number;
  lng: number;
  category: string;
  /** Some geocoders publish a distance in km; render it only when supplied. */
  distance?: number;
};

type SearchCategory = keyof SearchStrings["category"];

/** The geocoder normalises categories to these exact values; unknown falls back. */
const SEARCH_CATEGORY_ICONS: Record<SearchCategory, LucideIcon> = {
  airport: Plane,
  country: Globe2,
  region: Globe2,
  city: Building2,
  street: Route,
  address: MapPinned,
  poi: Landmark,
  place: MapPin,
  coordinates: Crosshair,
};

function searchCategory(value: string): SearchCategory {
  return value in SEARCH_CATEGORY_ICONS ? (value as SearchCategory) : "place";
}

type ViewPreset =
  | "africa" | "asia" | "europe" | "northAmerica" | "southAmerica"
  | "oceania" | "antarctica" | "middleEast" | "global";

/** View presets only move the camera; they are not data sources. */
const VIEW_PRESETS: Record<ViewPreset, { center: [number, number]; zoom: number }> = {
  africa: { center: [18, 2], zoom: 2.6 },
  asia: { center: [90, 35], zoom: 2.2 },
  europe: { center: [15, 50], zoom: 3.0 },
  northAmerica: { center: [-100, 40], zoom: 2.2 },
  southAmerica: { center: [-60, -15], zoom: 2.3 },
  oceania: { center: [135, -25], zoom: 2.3 },
  antarctica: { center: [0, -80], zoom: 2.0 },
  middleEast: { center: [45, 28], zoom: 3.1 },
  global: { center: [18, 2], zoom: 2.0 },
};

/** The seven continents only, no other destinations in this navigation strip. */
const CONTINENT_IDS: ViewPreset[] = [
  "africa", "asia", "europe", "northAmerica", "southAmerica", "oceania", "antarctica",
];

/** Layered category palette for the lifted satellite shell. */
const SAT_CATEGORY_COLORS: Record<string, number> = {
  starlink: 0x00e676,
  military: 0xff5252,
  navigation: 0xffc93c,
  earth_obs: 0x29b6f6,
  science: 0xb388ff,
  other: 0x78909c,
};
const SAT_OTHER_COLOR = 0xb388ff;

const LAYER_ICONS: Record<LayerId, LucideIcon> = {
  aviation: Plane,
  maritime: Ship,
  satellites: SatelliteIcon,
  cctv: CameraIcon,
  seismic: Activity,
  fires: Flame,
  cyber: ShieldAlert,
  news: Newspaper,
  conflict: Crosshair,
  weather: CloudLightning,
  radio: Radio,
  infrastructure: Building2,
  regions: Globe2,
  opensky: Plane,
  feodo: ShieldAlert,
  openMeteo: CloudLightning,
  osmPois: MapPin,
};

/** Distinct glyphs per sub-layer so a school of data is never confused with another. */
const SUB_LAYER_ICONS: Record<string, LucideIcon> = {
  "sat-comms": Radio, "sat-military": Crosshair, "sat-navigation": Compass,
  "sat-earth": CameraIcon, "sat-science": FlaskConical, "sat-other": Circle,
  "cctv-feeds": Video, "cctv-locations": MapPin,
  "av-live": Plane, "av-military": Shield, "av-airports": Building2,
  "wx-events": Flame, "wx-alerts": TriangleAlert, "wx-metar": Wind,
  "wx-pirep": Send, "wx-hazard": CloudLightning,
  "news-reports": Newspaper, "news-geo": MapPinned,
  "infra-datacenter": Server, "infra-dam": Waves,
  "reg-land": Mountain, "reg-marine": Waves, "reg-city": Building2,
  "tr-road": Route, "tr-bike": Bike, "cab-lines": Cable,
  "osm-hospital": Crosshair, "osm-education": Building2, "osm-power": Zap,
  "osm-industrial": Server, "osm-other": MapPin,
};

/** Apply the user's sub-layer choices to one feed without changing source data. */
function filterBySubLayers(
  layerId: LayerId,
  collection: FeatureCollection<Point | LineString, OsintProperties>,
  active: Record<string, boolean>,
): FeatureCollection<Point | LineString, OsintProperties> {
  const subs = SUB_LAYERS[layerId];
  if (!subs.length || subs.every((sub) => active[sub.id] !== false)) return collection;
  return {
    type: "FeatureCollection",
    features: collection.features.filter((feature) =>
      subs.some((sub) => active[sub.id] && subLayerMatches(sub, feature)),
    ),
  };
}

/** Stable per NORAD id so a satellite's visual height does not jump between polls. */
function hashUnit(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967296;
}

/**
 * Altitude for the display lift. Real published altitude wins. When the live
 * feed publishes only the SGP4 sub-satellite point (the current case), a
 * deterministic visual altitude is derived from the real object id and biased
 * toward the crowded LEO shell. It is a labelled display scale, never a
 * measured orbit and never a substitute position; the HUD says so explicitly.
 */
function visualAltKm(id: string, published: unknown): number {
  if (typeof published === "number" && Number.isFinite(published) && published > 0) {
    return Math.min(Math.max(published, 150), 36000);
  }
  if (typeof published === "string" && published.trim() !== "") {
    const parsed = Number(published);
    if (Number.isFinite(parsed) && parsed > 0) return Math.min(Math.max(parsed, 150), 36000);
  }
  const u = hashUnit(id);
  if (u < 0.82) return 420 + (u / 0.82) * 1180;
  if (u < 0.95) return 20_000 + ((u - 0.82) / 0.13) * 8_000;
  return 35_786;
}

/** A coarse coordinate grid generated locally; no external data or new source. */
function graticuleCollection(): FeatureCollection<LineString> {
  const features: Feature<LineString>[] = [];
  for (let lng = -180; lng <= 180; lng += 30) {
    const coordinates: [number, number][] = [];
    for (let lat = -85; lat <= 85; lat += 5) coordinates.push([lng, lat]);
    features.push({ type: "Feature", properties: {}, geometry: { type: "LineString", coordinates } });
  }
  for (let lat = -60; lat <= 60; lat += 30) {
    const coordinates: [number, number][] = [];
    for (let lng = -180; lng <= 180; lng += 5) coordinates.push([lng, lat]);
    features.push({ type: "Feature", properties: {}, geometry: { type: "LineString", coordinates } });
  }
  return { type: "FeatureCollection", features };
}

type SatVisual = SatPoint & { entity: Entity };
type SatTrack = { lng: number; lat: number; altKm: number; at: number };

/** Low-noise default set: a few clear global layers, with heavier datasets
 *  and alert feeds loaded only when the visitor turns them on. */
const DEFAULT_ON: LayerId[] = [
  "aviation", "maritime", "satellites", "fires", "openMeteo",
];

/** Light layers first; heavier layers load lazily when enabled. */
const FEED_LOAD_ORDER: readonly LayerId[] = [
  "fires", "seismic", "weather", "news", "conflict", "cyber",
  "feodo", "openMeteo", "radio",
  "maritime", "aviation", "opensky", "cctv", "satellites",
  "infrastructure", "regions", "osmPois",
];

/** Bounded concurrency: never burst every layer at the server at once. */
const MAX_PARALLEL_FEEDS = 3;
/** Snapshot streaming is bounded separately so it cannot compete with feeds. */
const MAX_PARALLEL_SNAPSHOTS = 2;
/** Camera movement settles before viewport-aware feeds refresh, coalescing pans. */
const VIEW_REFRESH_DEBOUNCE_MS = 600;
const GUIDE_STORAGE_KEY = "osint-guide-dismissed-v1";

/** Current viewport and zoom as a query string for viewport-aware feeds. */
function viewQueryFor(map: maplibregl.Map | null): string {
  if (!map) return "zoom=2";
  try {
    const bounds = map.getBounds();
    const clamp = (value: number, limit: number) => Math.max(-limit, Math.min(limit, value));
    const west = clamp(bounds.getWest(), 360);
    const east = clamp(bounds.getEast(), 360);
    const south = clamp(bounds.getSouth(), 90);
    const north = clamp(bounds.getNorth(), 90);
    const zoom = Math.max(0, Math.min(22, map.getZoom()));
    return `bbox=${west.toFixed(3)},${south.toFixed(3)},${east.toFixed(3)},${north.toFixed(3)}&zoom=${zoom.toFixed(2)}`;
  } catch {
    return "zoom=2";
  }
}
const DEFAULT_ACTIVE = Object.fromEntries(
  LAYER_IDS.map((id) => [id, DEFAULT_ON.includes(id)]),
) as Record<LayerId, boolean>;

type GlobeProps = {
  globe: GlobeDictionary;
  locale: Locale;
};

function initialFeeds(): Record<LayerId, LayerFeed> {
  return Object.fromEntries(
    LAYER_IDS.map((id) => [
      id,
      LICENSING_EXCLUDED.has(id)
        ? {
            state: "unavailable" as FeedState,
            source: "",
            reason: "Licensing restrictions",
            reasonKey: "licensing" as const,
            collection: emptyCollection(),
          }
        : {
            state: "loading" as FeedState,
            source: "",
            reasonKey: "unknown" as const,
            collection: emptyCollection(),
          },
    ]),
  ) as Record<LayerId, LayerFeed>;
}

function webglAvailable(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

function StatusChip({ kind, text }: { kind: string; text: ReactNode }) {
  return <span className={`hud-chip hud-chip--${kind}`}>{text}</span>;
}

function chipKind(state: FeedState): string {
  return state === "key_missing" ? "key-missing" : state;
}

/** Short UTC stamp. `includeDate` is used where a capture may be older than today. */
function utcStamp(value?: string | null, includeDate = false): string {
  const at = Date.parse(value ?? "");
  if (!Number.isFinite(at)) return "";
  const iso = new Date(at).toISOString();
  return includeDate ? `${iso.slice(0, 10)} ${iso.slice(11, 16)}Z` : `${iso.slice(11, 16)}Z`;
}

/** Isolated one-second clock so the globe HUD is not re-rendered every tick. */
function ZuluClock({ label }: { label: string }) {
  const [stamp, setStamp] = useState("");
  useEffect(() => {
    const tick = () => setStamp(new Date().toISOString().slice(11, 19));
    queueMicrotask(tick);
    const timer = window.setInterval(tick, 1_000);
    return () => window.clearInterval(timer);
  }, []);
  return <span className="hud-mono">{label} {stamp || "--:--:--"}</span>;
}

/**
 * Aggregate chip. A bundled demonstration capture is reported as SNAPSHOT for
 * as long as any layer still depends on it, so the page never opens claiming a
 * live feed it does not have. Once every layer has a live answer the normal
 * live/degraded summary returns.
 */
function aggregateState(feeds: Record<LayerId, LayerFeed>): FeedState {
  const states = AGGREGATE_LAYER_IDS.map((id) => feeds[id].state);
  if (states.includes("snapshot")) return "snapshot";
  if (states.includes("live")) return "live";
  if (states.includes("loading")) return "loading";
  if (states.includes("degraded") || states.includes("stale")) return "degraded";
  return "unavailable";
}

/** Public surfaces only ever show curated labels. Provider strings, upstream
 *  errors and operator notes stay server-side. */
function publicSource(d: GlobeDictionary, layerId: LayerId): string {
  return d.sourceLabels[layerId] ?? "Public source";
}

function publicReason(d: GlobeDictionary, feed: LayerFeed): string {
  return d.reasons[feed.reasonKey] ?? "Source temporarily unavailable";
}

export function feedDetail(d: GlobeDictionary, layerId: LayerId, feed: LayerFeed): string {
  const source = publicSource(d, layerId);
  return feed.state === "live" ? source : `${source} · ${publicReason(d, feed)}`;
}

/** A layer with no integration answer is not an operational layer. */
function feedIsUnavailable(feed: LayerFeed): boolean {
  return feed.state === "unavailable" || feed.state === "key_missing";
}

export function OsintGlobe({ globe, locale }: GlobeProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const popupRef = useRef<maplibregl.Popup | null>(null);
  const dictionaryRef = useRef(globe);
  const localeRef = useRef(locale);
  const entitiesRef = useRef<Map<string, Entity>>(new Map());
  const activeRef = useRef<Record<LayerId, boolean>>(DEFAULT_ACTIVE);
  const projectionRef = useRef<"globe" | "mercator">("globe");
  const selectedRef = useRef<Entity | null>(null);
  const styleReadyRef = useRef(false);
  const offlineRef = useRef(false);
  const satelliteLayerRef = useRef<SatelliteLayer | null>(null);
  const satVisualsRef = useRef<SatVisual[]>([]);
  const satTracksRef = useRef<Map<string, SatTrack[]>>(new Map());
  const selectedSatRef = useRef<number | null>(null);
  const graticuleRef = useRef(false);
  const sat3dRef = useRef(false);

  const [ready, setReady] = useState(false);
  const [mapFrameReady, setMapFrameReady] = useState(false);
  const [loaderState, setLoaderState] = useState<LoaderState>("loading");
  const [panelOpen, setPanelOpen] = useState(false);
  // The desktop layer rail opens expanded; the mobile drawer stays closed
  // until the visitor taps the layers button.
  const [railCollapsed, setRailCollapsed] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);
  const [tickerOpen, setTickerOpen] = useState(true);
  const [guideOpen, setGuideOpen] = useState(false);
  const [mapUnavailable, setMapUnavailable] = useState(false);
  const [offlineStyle, setOfflineStyle] = useState(false);
  const [projection, setProjection] = useState<"globe" | "mercator">("globe");
  const [activeLayers, setActiveLayers] = useState<Record<LayerId, boolean>>(DEFAULT_ACTIVE);
  const [activeSubLayers, setActiveSubLayers] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(Object.values(SUB_LAYERS).flat().map((sub) => {
      if (["sat-comms", "sat-other", "av-airports", "cctv-locations", "wx-events", "wx-metar", "wx-pirep", "wx-hazard"].includes(sub.id)) {
        return [sub.id, false];
      }
      return [sub.id, true];
    })),
  );
  const activeSubLayersRef = useRef(activeSubLayers);
  const [selected, setSelected] = useState<Entity | null>(null);
  const [feeds, setFeeds] = useState<Record<LayerId, LayerFeed>>(initialFeeds);
  const feedsRef = useRef(feeds);
  const liveResolvedRef = useRef<Set<LayerId>>(new Set());
  const loadNowRef = useRef<((id: LayerId) => void) | null>(null);
  const refreshViewRef = useRef<(() => void) | null>(null);
  const snapshotLayerRef = useRef<((id: LayerId) => void) | null>(null);
  const snapshotReadyIdsRef = useRef<Set<LayerId>>(new Set());
  const snapshotLoadedRef = useRef<Set<LayerId>>(new Set());
  const snapshotInFlightRef = useRef<Set<LayerId>>(new Set());
  const [snapshotMeta, setSnapshotMeta] = useState<SnapshotMeta | null>(null);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [aboutFocus, setAboutFocus] = useState<"top" | "health">("top");
  // Client-side investigation slice. Everything here stays in this tab; there
  // is no route, storage call or upload behind it.
  const [caseOpen, setCaseOpen] = useState(false);
  const [caseItems, setCaseItems] = useState<CaseObservation[]>([]);
  const [caseTitle, setCaseTitle] = useState("");
  const [caseNotes, setCaseNotes] = useState("");
  // MapLibre re-layouts symbol markers on every setData call, which makes
  // icons blink even when a poll returns exactly the same points.
  const dataSignaturesRef = useRef<Record<string, string>>({});
  const [cameraTarget, setCameraTarget] = useState<CameraTarget | null>(null);
  const [viewPreset, setViewPreset] = useState<ViewPreset>("global");
  const graticule = false;
  const [satellitePoints, setSatellitePoints] = useState(0);
  const [imagery, setImagery] = useState(true);
  const [terrain3d, setTerrain3d] = useState(false);
  const [mapScale, setMapScale] = useState({ zoom: 2.0, label: "2000 km", width: 102 });
  const terrainRef = useRef(false);
  const imageryRef = useRef(true);
  const rootRef = useRef<HTMLDivElement>(null);
  const [sat3dInstalled, setSat3dInstalled] = useState(false);
  const ui = globeUi[locale] ?? globeUi.en;
  const about = aboutStrings[locale] ?? aboutStrings.en;
  const caseStrings = investigationStrings[locale] ?? investigationStrings.en;
  // Deterministic on the server: the clock lives in ZuluClock inside the
  // Tools sheet and starts only after hydration.
  const [feed, setFeed] = useState<FeedEntry[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchBusy, setSearchBusy] = useState(false);
  const [searchFailed, setSearchFailed] = useState(false);
  /** A searched place is a real marker/card, but it is not an OSINT feed entity. */
  const [searchSelection, setSearchSelection] = useState<SearchResult | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const lastInteractionRef = useRef(0);
  const autoRotatingRef = useRef(false);
  const search: SearchStrings = searchStrings[locale] ?? searchStrings.en;

  useEffect(() => {
    dictionaryRef.current = globe;
  }, [globe]);
  useEffect(() => {
    localeRef.current = locale;
  }, [locale]);

  // Dismissible first-use guide: remembered per browser after it is dismissed.
  useEffect(() => {
    let shouldShow = true;
    try {
      shouldShow = window.localStorage.getItem(GUIDE_STORAGE_KEY) !== "1";
    } catch {
      shouldShow = true;
    }
    if (shouldShow) queueMicrotask(() => setGuideOpen(true));
  }, []);
  useEffect(() => {
    feedsRef.current = feeds;
  }, [feeds]);
  useEffect(() => {
    projectionRef.current = projection;
  }, [projection]);
  useEffect(() => {
    activeRef.current = activeLayers;
  }, [activeLayers]);
  useEffect(() => {
    activeSubLayersRef.current = activeSubLayers;
  }, [activeSubLayers]);
  useEffect(() => {
    selectedRef.current = selected;
  }, [selected]);

  // The boot graphic waits for a real paint, not just for MapLibre's load
  // event. A hard deadline guarantees it is removed even if the map hangs.
  useEffect(() => {
    if (loaderState !== "loading") return;
    const next: LoaderState | null = mapUnavailable
      ? "degraded"
      : ready && mapFrameReady
        ? "ready"
        : null;
    if (!next) return;
    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) setLoaderState(next);
    });
    return () => {
      cancelled = true;
    };
  }, [loaderState, mapUnavailable, ready, mapFrameReady]);

  useEffect(() => {
    if (loaderState === "loading") {
      const deadline = window.setTimeout(() => {
        setLoaderState((current) => (current === "loading" ? "degraded" : current));
      }, 12_000);
      return () => window.clearTimeout(deadline);
    }
    if (loaderState === "ready" || loaderState === "degraded") {
      const cleanup = window.setTimeout(() => setLoaderState("done"), 900);
      return () => window.clearTimeout(cleanup);
    }
  }, [loaderState]);

  const pushFeed = useCallback((text: string) => {
    setFeed((entries) => [{ time: new Date().toISOString().slice(11, 19), text }, ...entries].slice(0, 3));
  }, []);

  const entities = useMemo(() => {
    const index = new Map<string, Entity>();
    for (const layerId of LAYER_IDS) {
      for (const feature of feeds[layerId].collection.features) {
        if (feature.geometry.type !== "Point") continue;
        const p = feature.properties;
        const coords = feature.geometry.coordinates;
        if (!p?.id || !Array.isArray(coords) || coords.length < 2) continue;
        // Extra fields survive only when the feed contract keeps them; the
        // camera viewer re-reads the raw feed when they have been normalised
        // away, so this path is an optimisation rather than a dependency.
        const extra = p as OsintProperties & {
          mediaUrl?: unknown;
          mediaType?: unknown;
          altitude?: unknown;
          altKm?: unknown;
        };
        const mediaType = extra.mediaType === "image" || extra.mediaType === "mjpeg" || extra.mediaType === "hls"
          ? (extra.mediaType as MediaType)
          : undefined;
        const publishedAlt = extra.altitude ?? extra.altKm;
        index.set(`${layerId}:${p.id}`, {
          id: p.id,
          layerId,
          name: p.name || p.id,
          detail: p.detail || "",
          lat: coords[1],
          lng: coords[0],
          mediaUrl: typeof extra.mediaUrl === "string" ? extra.mediaUrl : undefined,
          mediaType,
          altKm: layerId === "satellites" ? visualAltKm(p.id, publishedAlt) : undefined,
        });
      }
    }
    return index;
  }, [feeds]);

  useEffect(() => {
    entitiesRef.current = entities;
  }, [entities]);

  const counts = useMemo(
    () => Object.fromEntries(LAYER_IDS.map((id) => [id, uniqueObservationCount(feeds[id])])) as Record<LayerId, number>,
    [feeds],
  );

  const hiddenUnavailable = useMemo(
    () => LAYER_IDS.filter((id) => ["unavailable", "key_missing"].includes(feeds[id].state)),
    [feeds],
  );

  const visibleTotal = useMemo(
    () => LAYER_IDS.reduce((sum, id) => sum + (activeLayers[id] ? counts[id] : 0), 0),
    [activeLayers, counts],
  );

  const liveCount = useMemo(
    () => AGGREGATE_LAYER_IDS.filter((id) => feeds[id].state === "live").length,
    [feeds],
  );
  const overallState = useMemo(() => aggregateState(feeds), [feeds]);
  const health = useMemo(() => summariseHealth(LAYER_IDS, feeds), [feeds]);
  /** Layers still drawing the bundled capture, not a live answer. */
  const snapshotLayers = useMemo(
    () => LAYER_IDS.filter((id) => feeds[id].state === "snapshot").length,
    [feeds],
  );
  /** No layer is still waiting for its first answer. A bundled snapshot is a
   *  settled state: it is labelled and replaced only if a live answer arrives. */
  const settled = useMemo(
    () => LAYER_IDS.every((id) => feeds[id].state !== "loading"),
    [feeds],
  );

  const applyVisibility = useCallback((map: maplibregl.Map, active: Record<LayerId, boolean>) => {
    for (const id of LAYER_IDS) {
      const visibility = active[id] ? "visible" : "none";
      try {
        if (map.getLayer(id)) map.setLayoutProperty(id, "visibility", visibility);
        for (const sub of SUB_LAYERS[id]) {
          if (map.getLayer(`sub-${sub.id}`)) {
            map.setLayoutProperty(`sub-${sub.id}`, "visibility", active[id] && (activeSubLayersRef.current[sub.id] !== false) ? "visible" : "none");
          }
        }
      } catch {
        // Style may still be swapping; the next visibility pass will set it.
      }
    }
  }, []);

  const applyLayerData = useCallback(
    (map: maplibregl.Map, layerId: LayerId, collection: FeatureCollection<Point | LineString, OsintProperties>) => {
      try {
        const source = map.getSource(layerId) as maplibregl.GeoJSONSource | undefined;
        if (source) source.setData(collection as never);
      } catch {
        // Source not installed yet; the style-ready handler reapplies it.
      }
    },
    [],
  );

  /** NASA GIBS Blue Marble Level 8 raster beneath the data layers. */
  const applyImagery = useCallback((map: maplibregl.Map, enabled: boolean) => {
    if (enabled) {
      if (map.getSource("satellite-imagery")) return;
      try {
        map.addSource("satellite-imagery", {
          type: "raster",
          tiles: ["https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/BlueMarble_ShadedRelief/default/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpeg"],
          tileSize: 256,
          maxzoom: 8,
          attribution: "Imagery: NASA GIBS Blue Marble",
        });
        const firstDataLayer = LAYERS[0]?.id;
        map.addLayer({
          id: "satellite-imagery",
          type: "raster",
          source: "satellite-imagery",
          paint: { "raster-opacity": 0.92, "raster-fade-duration": 250 },
        }, firstDataLayer);
      } catch {
        // A style swap may be in progress; the next pass will try again.
      }
    } else if (map.getLayer("satellite-imagery")) {
      try {
        map.removeLayer("satellite-imagery");
        map.removeSource("satellite-imagery");
      } catch {
        // Nothing to do if the style has already been replaced.
      }
    }
  }, []);

  /** Optional 3D terrain from the keyless AWS terrarium DEM tiles. */
  const applyTerrain = useCallback((map: maplibregl.Map, enabled: boolean) => {
    try {
      if (enabled) {
        if (!map.getSource("terrain-dem")) {
          map.addSource("terrain-dem", {
            type: "raster-dem",
            tiles: ["https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"],
            tileSize: 256,
            maxzoom: 14,
            encoding: "terrarium",
            attribution: "Terrain © Mapzen / AWS Open Data",
          });
        }
        map.setTerrain({ source: "terrain-dem", exaggeration: 1.2 });
      } else {
        map.setTerrain(null);
      }
    } catch {
      // Terrain is a view aid; the map and every data layer stay usable.
    }
  }, []);

  /**
   * Register every layer's legend glyph with the current style. A style swap
   * (including the offline fallback) drops images, so this is replayed on each
   * style-ready pass and never assumes a previous style's sprite survives.
   */
  const installIconImages = useCallback(async (map: maplibregl.Map) => {
    const urls = new Map<string, string>();
    for (const layer of LAYERS) {
      urls.set(`${ICON_IMAGE_PREFIX}${layer.id}`, `/icons/osint-${layer.id}.png`);
    }
    for (const sub of Object.values(SUB_LAYERS).flat()) {
      urls.set(`sub-${sub.id}`, `/icons/sub-${sub.id}.png`);
    }
    const missing = [...urls.entries()].filter(([name]) => !map.hasImage(name));
    if (missing.length === 0) return;
    await Promise.all(
      missing.map(async ([name, url]) => {
        try {
          const response = await map.loadImage(url);
          if (!map.hasImage(name)) map.addImage(name, response.data, { pixelRatio: ICON_PIXEL_RATIO });
        } catch {
          // A missing glyph only removes that icon; feed state is unchanged.
        }
      }),
    );
  }, []);

  /** Lift every real sub-satellite point to its display altitude; keep a real track history. */
  const buildSatVisuals = useCallback(
    (collection: FeatureCollection<Point | LineString, OsintProperties>): SatVisual[] => {
      const out: SatVisual[] = [];
      const seen = new Set<string>();
      const at = Date.now();
      for (const feature of collection.features) {
        if (feature.geometry.type !== "Point") continue;
        const coords = feature.geometry.coordinates;
        if (!Array.isArray(coords) || coords.length < 2) continue;
        const props = feature.properties as OsintProperties & { altitude?: unknown; altKm?: unknown };
        const id = typeof props?.id === "string" ? props.id : "";
        if (!id || seen.has(id)) continue;
        seen.add(id);
        const altKm = visualAltKm(id, props.altitude ?? props.altKm);
        const entity: Entity = {
          id,
          layerId: "satellites",
          name: props.name || id,
          detail: props.detail || "",
          lat: coords[1],
          lng: coords[0],
          altKm,
        };
        const category = typeof props?.category === "string" ? props.category : "other";
        const color = SAT_CATEGORY_COLORS[category] ?? SAT_OTHER_COLOR;
        out.push({ lng: coords[0], lat: coords[1], altKm, color, size: 1, entity });
        const history = satTracksRef.current.get(id) ?? [];
        history.push({ lng: coords[0], lat: coords[1], altKm, at });
        satTracksRef.current.set(id, history.slice(-16));
      }
      return out;
    },
    [],
  );

  const syncSatelliteLayer = useCallback((visuals: SatVisual[], active: boolean) => {
    satVisualsRef.current = visuals;
    setSatellitePoints(active ? visuals.length : 0);
    const points: SatPoint[] = active
      ? visuals.map(({ lng, lat, altKm, color, size }) => ({ lng, lat, altKm, color, size }))
      : [];
    satelliteLayerRef.current?.setPoints(points);

    const selectedEntity = selectedRef.current;
    if (selectedEntity?.layerId === "satellites") {
      const index = visuals.findIndex((visual) => visual.entity.id === selectedEntity.id);
      selectedSatRef.current = index >= 0 ? index : null;
      const history = satTracksRef.current.get(selectedEntity.id) ?? [];
      satelliteLayerRef.current?.setSelected(selectedSatRef.current);
      satelliteLayerRef.current?.setOrbit(history.length > 1 ? [history] : null, 0xb388ff);
    } else {
      selectedSatRef.current = null;
      satelliteLayerRef.current?.setSelected(null);
      satelliteLayerRef.current?.setOrbit(null);
    }
  }, []);

  /**
   * Apply one feed result to state and the map. Shared by the live poller and
   * the bundled demonstration snapshot so both follow the same rules. A live
   * answer with no features normally keeps the last good markers; a snapshot is
   * not last-good live data, so it is replaced rather than relabelled as
   * degraded.
   */
  const commit = useCallback((id: LayerId, incoming: LayerFeed, notify = true) => {
    const previous = feedsRef.current[id];
    let next = incoming;
    if (
      incoming.collection.features.length === 0 &&
      previous.collection.features.length > 0 &&
      previous.state !== "snapshot" &&
      !LICENSING_EXCLUDED.has(id) &&
      (incoming.state === "unavailable" || incoming.state === "degraded" || incoming.state === "stale")
    ) {
      next = {
        ...incoming,
        state: "degraded",
        collection: previous.collection,
        reason: `${incoming.reason ?? "Upstream returned no features."} Showing last-good positions from ${previous.fetchedAt ?? "the previous poll"}; not a live reading.`,
      };
    }
    feedsRef.current = { ...feedsRef.current, [id]: next };
    setFeeds(feedsRef.current);
    const visible = filterBySubLayers(id, next.collection, activeSubLayersRef.current);
    const signature = collectionSignature(visible);
    if (dataSignaturesRef.current[id] !== signature) {
      dataSignaturesRef.current[id] = signature;
      const map = mapRef.current;
      if (map) applyLayerData(map, id, visible);
    }
    if (id === "satellites") syncSatelliteLayer(buildSatVisuals(visible), activeRef.current.satellites);
    if (notify && previous.state !== next.state) {
      pushFeed(`${dictionaryRef.current.layerNames[id]} · ${dictionaryRef.current.status[next.state]}`);
    }
  }, [applyLayerData, buildSatVisuals, pushFeed, syncSatelliteLayer]);

  /** Draw one bundled snapshot layer until a live answer arrives for it. */
  const applySnapshotLayer = useCallback((id: LayerId, row: SnapshotLayer) => {
    if (liveResolvedRef.current.has(id)) return;
    const normalized = normalizeFeed(id, {
      state: "live",
      source: row.source,
      fetchedAt: row.fetchedAt,
      features: row.features,
    });
    if (normalized.collection.features.length === 0) return;
    commit(id, {
      ...normalized,
      state: "snapshot",
      reason: "demonstration snapshot, not live",
      reasonKey: "snapshot",
      fetchedAt: row.fetchedAt,
    }, false);
  }, [commit]);

  // Assigned by installLayers so the circle layers and the custom satellite
  // layer use exactly the same selection/popup path.
  const showEntityRef = useRef<(map: maplibregl.Map, entity: Entity) => void>(() => {});

  const selectSatellite = useCallback((index: number, map: maplibregl.Map) => {
    const visual = satVisualsRef.current[index];
    if (!visual) return;
    selectedSatRef.current = index;
    satelliteLayerRef.current?.setSelected(index);
    const history = satTracksRef.current.get(visual.entity.id) ?? [];
    satelliteLayerRef.current?.setOrbit(history.length > 1 ? [history] : null, 0xb388ff);
    showEntityRef.current(map, visual.entity);
  }, []);

  // Map lifecycle ---------------------------------------------------------
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    if (!webglAvailable()) {
      // Defer: the effect body itself must not synchronously set state.
      queueMicrotask(() => setMapUnavailable(true));
      return;
    }

    let cancelled = false;
    let phase = 0;
    let installedForStyle = false;
    let moveTimer: number | null = null;
    let readyTime = 0;

    maplibregl.setWorkerUrl(`/vendor/maplibre/${maplibregl.getVersion()}/maplibre-gl-worker.mjs`);

    // Open near the visitor without a permission prompt. Reuse the same zoom
    // 2.0 used by the reset control. Resolve the centre before creating the
    // map so the first requested viewport is already the right one.
    const initialView = resolveInitialCenter({
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      permissionState: "prompt",
    });

    let map: maplibregl.Map;
    try {
      map = new maplibregl.Map({
        container,
        style: ONLINE_STYLE_URL,
        center: initialView.center,
        zoom: 2.0,
        minZoom: 0.4,
        maxZoom: 18,
        attributionControl: { compact: false },
      });
    } catch {
      queueMicrotask(() => setMapUnavailable(true));
      return;
    }
    // Do NOT call setProjection here: MapLibre rejects it until the style is
    // loaded ("Style is not done loading"). The projection is applied from the
    // style-ready handler below, together with all style-dependent layers.
    mapRef.current = map;

    // Viewport-aware feeds refresh after the camera settles, not on every frame.
    // Programmatic set-up moves during the first second are not user pans.
    const onMoveEnd = () => {
      if (cancelled) return;
      if (!readyTime || Date.now() - readyTime < 1200) return;
      if (moveTimer !== null) window.clearTimeout(moveTimer);
      moveTimer = window.setTimeout(() => {
        moveTimer = null;
        if (!cancelled) refreshViewRef.current?.();
      }, VIEW_REFRESH_DEBOUNCE_MS);
    };
    map.on("moveend", onMoveEnd);

    // Style watchdog: if the keyless basemap cannot be reached, swap to the
    // minimal offline style and mark the state DEGRADED in the HUD.
    const watchdog = window.setTimeout(() => {
      if (!styleReadyRef.current && !offlineRef.current) {
        offlineRef.current = true;
        setOfflineStyle(true);
        installedForStyle = false;
        try {
          map.setStyle(OFFLINE_STYLE);
        } catch {
          setMapUnavailable(true);
        }
      }
    }, 12_000);

    // Visual-only sweep around the current selection; no live collection.
    const pulseTimer = window.setInterval(() => {
      if (!selectedRef.current || !map.getLayer("selected-pulse")) return;
      phase = (phase + 1) % 10;
      map.setPaintProperty("selected-pulse", "circle-radius", 6 + phase * 2.2);
      map.setPaintProperty("selected-pulse", "circle-opacity", Math.max(0, 0.9 - phase * 0.09));
    }, 550);

    function installLayers(target: maplibregl.Map) {
      // `style.load` fires as soon as the style JSON is installed, while the
      // basemap sprite and tiles may still be loading; `isStyleLoaded()` is
      // false then. addSource/addLayer only require the style JSON itself, so
      // install on the style-ready event and use our own source as the guard.
      if (target.getSource("osint-terminator")) return;

      const terminator = solarTerminator(new Date());
      const polygon: Feature<Polygon> = {
        type: "Feature",
        properties: {},
        geometry: { type: "Polygon", coordinates: [terminator] },
      };
      target.addSource("osint-terminator", { type: "geojson", data: polygon });
      target.addLayer({
        id: "osint-terminator-fill",
        type: "fill",
        source: "osint-terminator",
        paint: { "fill-color": "#000000", "fill-opacity": 0.3 },
      });
      target.addLayer({
        id: "osint-terminator-line",
        type: "line",
        source: "osint-terminator",
        paint: { "line-color": "#00E5FF", "line-opacity": 0.22, "line-width": 1 },
      });

      // Optional coordinate grid. Generated locally from plain degrees: it is
      // a view aid, not a new data source, and defaults to off.
      target.addSource("osint-graticule", { type: "geojson", data: graticuleCollection() as never });
      target.addLayer({
        id: "osint-graticule-lines",
        type: "line",
        source: "osint-graticule",
        layout: { visibility: graticuleRef.current ? "visible" : "none" },
        paint: { "line-color": "#7DD3FC", "line-opacity": 0.14, "line-width": 0.6 },
      });

      function showEntity(mapView: maplibregl.Map, entity: Entity) {
        lastInteractionRef.current = Date.now();
        setSearchSelection(null);
        selectedRef.current = entity;
        setSelected(entity);
        mapView.flyTo({
          center: [entity.lng, entity.lat],
          zoom: Math.max(mapView.getZoom(), 3.4),
          duration: 900,
          essential: true,
        });

        const d = dictionaryRef.current;
        const feedState = feedsRef.current[entity.layerId];
        const root = document.createElement("div");
        root.className = "osint-popup-content";
        const heading = document.createElement("p");
        heading.className = "osint-popup-heading";
        heading.textContent = d.layerNames[entity.layerId];
        const title = document.createElement("p");
        title.className = "osint-popup-title";
        title.textContent = entity.name;
        const detail = document.createElement("p");
        detail.className = "osint-popup-detail";
        detail.textContent = entity.detail;
        root.append(heading, title, detail);
        if (entity.layerId === "satellites") {
          const note = document.createElement("p");
          note.className = "osint-popup-reason";
          note.textContent = (globeUi[localeRef.current] ?? globeUi.en).altitudeNote;
          root.append(note);
        }
        const chip = document.createElement("p");
        chip.className = `hud-chip hud-chip--${chipKind(feedState.state)}`;
        chip.textContent = d.status[feedState.state];
        const source = document.createElement("p");
        source.className = "osint-popup-source";
        source.textContent = publicSource(d, entity.layerId);
        root.append(chip, source);
        if (feedState.state !== "live") {
          const reason = document.createElement("p");
          reason.className = "osint-popup-reason";
          reason.textContent = publicReason(d, feedState);
          root.append(reason);
        }
        if (feedState.fetchedAt) {
          const updated = document.createElement("p");
          updated.className = "osint-popup-source";
          updated.textContent = `${d.updatedLabel} ${feedState.fetchedAt.slice(11, 16) || feedState.fetchedAt} Z`;
          root.append(updated);
        }

        popupRef.current?.remove();
        popupRef.current = new maplibregl.Popup({
          closeButton: false,
          closeOnClick: false,
          offset: 14,
          maxWidth: "260px",
          className: "osint-popup",
        })
          .setLngLat([entity.lng, entity.lat])
          .setDOMContent(root)
          .addTo(mapView);

        pushFeed(`${d.layerNames[entity.layerId]} · ${entity.name}`);
      }
      showEntityRef.current = showEntity;

      for (const layer of LAYERS) {
        // Sources start empty; the feed client fills them from /api/feeds/{id}.
        target.addSource(layer.id, { type: "geojson", data: emptyCollection() as never });
        if (layer.kind === "line") {
          target.addLayer({
            id: layer.id,
            type: "line",
            source: layer.id,
            layout: { "line-join": "round", "line-cap": "round" },
            paint: { "line-color": layer.color, "line-width": layer.radius, "line-opacity": 0.8 },
          });
        } else {
          // Point layers use the same Lucide glyphs as the legend, not coloured
          // dots. `icon-allow-overlap` keeps dense feeds (CCTV, fires) fully
          // present and clickable; each PNG already carries its layer colour
          // and a dark disc so it stays legible on the basemap and the globe.
          target.addLayer({
            id: layer.id,
            type: "symbol",
            source: layer.id,
            layout: {
              "icon-image": `${ICON_IMAGE_PREFIX}${layer.id}`,
              "icon-size": ICON_SIZE as never,
              "icon-anchor": "center",
              "icon-rotation-alignment": "viewport",
              "icon-allow-overlap": true,
            },
            paint: {
              // Only enabled intelligence layers may draw markers. Layers with
              // sub-layers are carried by the filtered `sub-*` symbol layers;
              // a second ghosted marker set at 0.25 opacity would leave blurred
              // icons visible for disabled sub-layers, so it is removed entirely.
              "icon-opacity": layer.id === "satellites" || SUB_LAYERS[layer.id].length > 0 ? 0 : 0.98,
            },
          });
        }

        if (layer.id === "satellites") {
          target.on("mouseenter", layer.id, () => {
            target.getCanvas().style.cursor = "";
          });
          continue;
        }

        for (const sub of SUB_LAYERS[layer.id]) {
          const clauses: unknown[] = sub.media === "feed"
            ? ["has", "mediaUrl"]
            : sub.media === "location"
              ? ["!", ["has", "mediaUrl"]]
              : ["in", ["get", "category"], ["literal", sub.categories ?? []]];
          target.addLayer({
            id: `sub-${sub.id}`,
            type: "symbol",
            source: layer.id,
            filter: clauses as never,
            layout: {
              "icon-image": `sub-${sub.id}`,
              "icon-size": 0.85,
              "icon-anchor": "center",
              "icon-allow-overlap": true,
            },
            paint: { "icon-opacity": 0.95 },
          });
          target.on("click", `sub-${sub.id}`, (event) => {
            const feature = event.features?.[0];
            if (!feature) return;
            const props = feature.properties as unknown as OsintProperties;
            const entity = entitiesRef.current.get(`${layer.id}:${props.id}`);
            if (!entity) return;
            showEntity(target, entity);
          });
        }

        target.on("click", layer.id, (event) => {
          const feature = event.features?.[0];
          if (!feature) return;
          const props = feature.properties as unknown as OsintProperties;
          const entity = entitiesRef.current.get(`${layer.id}:${props.id}`);
          if (!entity) return;
          showEntity(target, entity);

          if (entity.layerId === "cctv") {
            setCameraTarget({
              id: entity.id,
              name: entity.name,
              detail: entity.detail,
              source: feedsRef.current.cctv.source || dictionaryRef.current.sourceLabels.cctv,
              mediaUrl: entity.mediaUrl,
              mediaType: entity.mediaType,
            });
          }
        });

        target.on("mouseenter", layer.id, () => {
          target.getCanvas().style.cursor = "pointer";
        });
        target.on("mouseleave", layer.id, () => {
          target.getCanvas().style.cursor = "";
        });
      }

      // Altitude-lifted satellites. A style swap removes custom layers, so a
      // fresh instance is created for each style-ready pass.
      if (satelliteLayerRef.current) {
        try {
          target.removeLayer(satelliteLayerRef.current.id);
        } catch {
          // The style swap already removed it; onRemove has released its GL
          // resources.
        }
        satelliteLayerRef.current = null;
      }
      const satelliteLayer = createSatelliteLayer("osint-satellites-3d");
      target.addLayer(satelliteLayer as maplibregl.CustomLayerInterface);
      satelliteLayerRef.current = satelliteLayer;
      sat3dRef.current = true;
      setSat3dInstalled(true);
      syncSatelliteLayer(satVisualsRef.current, activeRef.current.satellites);

      target.on("click", (event) => {
        if (!satelliteLayerRef.current || !activeRef.current.satellites) return;
        const index = satelliteLayerRef.current.pick(event.point.x, event.point.y);
        if (index === null) return;
        selectSatellite(index, target);
      });

      target.addSource("selected-pulse", { type: "geojson", data: EMPTY_COLLECTION as never });
      target.addLayer({
        id: "selected-pulse",
        type: "circle",
        source: "selected-pulse",
        paint: {
          "circle-radius": 6,
          "circle-color": "rgba(212, 175, 55, 0.10)",
          "circle-stroke-color": "#D4AF37",
          "circle-stroke-width": 1.5,
          "circle-opacity": 0.9,
        },
      });
    }

    const onStyleReady = () => {
      if (cancelled || installedForStyle) return;
      installedForStyle = true;
      window.clearTimeout(watchdog);
      styleReadyRef.current = true;
      // Lay down the layers as soon as the style JSON is ready. Legend glyphs
      // load in the background and repaint when they arrive, so 35 small image
      // requests never delay the map becoming interactive.
      try {
        map.resize();
        map.easeTo({ padding: { top: 130, bottom: 40, left: 0, right: 0 }, duration: 0 });
        installLayers(map);
        applyTerrain(map, terrainRef.current);
        applyVisibility(map, activeRef.current);
        for (const id of LAYER_IDS) applyLayerData(map, id, feedsRef.current[id].collection);
        // The style is ready now, so projection changes are safe here. The
        // globe is the default view; the tool rail can switch to mercator.
        const requested = projectionRef.current;
        if (map.getProjection()?.type !== requested) map.setProjection({ type: requested });
      } catch {
        setMapUnavailable(true);
        return;
      }
      readyTime = Date.now();
      setReady(true);
      void installIconImages(map).then(() => {
        if (!cancelled) map.triggerRepaint();
      });
      // Satellite imagery is optional decoration: add it when the browser
      // is idle, after the basemap and HUD are already usable.
      const addImagery = () => {
        if (!cancelled) applyImagery(map, imageryRef.current);
      };
      const idle = (window as Window & { requestIdleCallback?: (callback: () => void, options?: { timeout: number }) => number }).requestIdleCallback;
      if (typeof idle === "function") idle(addImagery, { timeout: 1500 });
      else window.setTimeout(addImagery, 500);
      // Two animation frames after the style is installed is enough to know
      // a real frame was painted.
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          if (!cancelled) setMapFrameReady(true);
        });
      });
    };

    const onError = (event: { error?: { message?: string } }) => {
      if (cancelled || styleReadyRef.current) return;
      const message = String(event.error?.message ?? "");
      if (!/style|fetch|network|response|load|fail/i.test(message)) return;
      if (offlineRef.current) return;
      offlineRef.current = true;
      setOfflineStyle(true);
      installedForStyle = false;
      try {
        map.setStyle(OFFLINE_STYLE);
      } catch {
        setMapUnavailable(true);
      }
    };

    map.on("load", onStyleReady);
    map.on("style.load", onStyleReady);
    map.on("error", onError);

    return () => {
      cancelled = true;
      window.clearTimeout(watchdog);
      if (moveTimer !== null) window.clearTimeout(moveTimer);
      window.clearInterval(pulseTimer);
      map.off("moveend", onMoveEnd);
      popupRef.current?.remove();
      popupRef.current = null;
      mapRef.current = null;
      satelliteLayerRef.current = null;
      sat3dRef.current = false;
      setSat3dInstalled(false);
      selectedSatRef.current = null;
      styleReadyRef.current = false;
      offlineRef.current = false;
      setReady(false);
      setMapFrameReady(false);
      map.remove();
    };
  }, [applyImagery, applyLayerData, applyTerrain, applyVisibility, installIconImages, pushFeed, selectSatellite, syncSatelliteLayer]);

  // Sub-layer toggles only filter existing data; reapply it to the map.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    applyVisibility(map, activeRef.current);
    for (const id of LAYER_IDS) {
      const visible = filterBySubLayers(id, feedsRef.current[id].collection, activeSubLayers);
      applyLayerData(map, id, visible);
      if (id === "satellites") syncSatelliteLayer(buildSatVisuals(visible), activeRef.current.satellites);
    }
  }, [activeSubLayers, applyLayerData, applyVisibility, buildSatVisuals, syncSatelliteLayer]);

  useEffect(() => {
    imageryRef.current = imagery;
    const map = mapRef.current;
    if (map && map.isStyleLoaded()) applyImagery(map, imagery);
  }, [imagery, applyImagery]);
  useEffect(() => {
    terrainRef.current = terrain3d;
    const map = mapRef.current;
    if (!map || !map.isStyleLoaded()) return;
    // MapLibre renders terrain only in mercator. Do not silently switch the
    // projection here: that is what made the 2D/3D control impossible to win
    // back. The projection is owned by chooseProjection alone.
    applyTerrain(map, terrain3d);
  }, [terrain3d, applyTerrain]);

  // Live scale readout: metres/pixel for Web Mercator at the map centre,
  // rounded to a readable round-distance bar. No observation data is involved.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    const update = () => {
      const zoom = map.getZoom();
      const lat = map.getCenter().lat;
      const metresPerPixel = (78271.51696 * Math.cos((lat * Math.PI) / 180)) / Math.pow(2, zoom);
      const targetPx = 84;
      const raw = metresPerPixel * targetPx;
      const pow = Math.pow(10, Math.floor(Math.log10(raw)));
      const candidates = [1, 2, 5, 10].map((n) => n * pow);
      const metres = candidates.reduce((best, value) => Math.abs(value - raw) < Math.abs(best - raw) ? value : best);
      const width = Math.min(110, Math.max(28, Math.round(metres / metresPerPixel)));
      const label = metres >= 1000 ? `${Math.round(metres / 1000)} km` : `${Math.round(metres)} m`;
      setMapScale((previous) =>
        previous.zoom === zoom && previous.label === label && previous.width === width
          ? previous
          : { zoom, label, width },
      );
    };
    map.on("moveend", update);
    map.on("zoomend", update);
    update();
    return () => {
      map.off("moveend", update);
      map.off("zoomend", update);
    };
  }, [ready]);

  // Land on the user's own continent without a permission prompt. Browser
  // timezone is a good continent signal; only already-granted geolocation is
  // used for a more precise fly-to.
  useEffect(() => {
    if (!ready) return;
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
    let continent: ViewPreset = "global";
    if (tz.startsWith("Europe/")) continent = "europe";
    else if (tz.startsWith("Asia/")) continent = "asia";
    else if (tz.startsWith("Australia/") || tz.startsWith("Pacific/")) continent = "oceania";
    else if (tz.startsWith("Antarctica/")) continent = "antarctica";
    else if (tz.startsWith("America/")) {
      const south = /Argentina|Sao_Paulo|Buenos_Aires|Lima|Bogota|Santiago|Caracas|La_Paz|Montevideo|Asuncion|Quito|Cayenne/;
      continent = south.test(tz) ? "southAmerica" : "northAmerica";
    }
    queueMicrotask(() => setViewPreset(continent));
    const target = VIEW_PRESETS[continent];
    mapRef.current?.jumpTo({ center: target.center });
    // Centre on the visitor when we can, but never after they have moved the
    // map themselves. A granted permission uses the position immediately; a
    // prompt asks once; a denial leaves the timezone centre in place.
    const centreOnVisitor = (latitude: number, longitude: number) => {
      if (lastInteractionRef.current) return;
      mapRef.current?.flyTo({ center: [longitude, latitude], zoom: 3.2, duration: 1200, essential: true });
    };
    const askVisitor = () => {
      void requestVisitorCenter().then((visitor) => {
        if (visitor) centreOnVisitor(visitor.center[1], visitor.center[0]);
      });
    };
    if (navigator.permissions?.query) {
      navigator.permissions
        .query({ name: "geolocation" as PermissionName })
        .then((result) => {
          if (result.state === "denied") return;
          if (result.state === "granted") {
            navigator.geolocation.getCurrentPosition(
              (position) => centreOnVisitor(position.coords.latitude, position.coords.longitude),
              askVisitor,
              { maximumAge: 300_000, timeout: 6_000 },
            );
            return;
          }
          askVisitor();
        })
        .catch(askVisitor);
    } else {
      askVisitor();
    }
  }, [ready]);

  // Feed client -----------------------------------------------------------
  // One bounded queue for viewport-aware layer requests. Each request has its
  // own deadline and in-flight guard, and only active layers are polled. Pan
  // and zoom changes refresh active layers for the new view.
  useEffect(() => {
    // Start progressive data only once the shell is interactive (or the map
    // is unavailable); it never blocks the basemap, HUD or first frame.
    if (!ready && !mapUnavailable) return;
    let cancelled = false;
    const controllers = new Map<LayerId, AbortController>();
    const inFlight = new Set<LayerId>();
    const queued = new Set<LayerId>();
    const reloadAfter = new Set<LayerId>();
    const staleAborts = new Set<LayerId>();
    const queue: LayerId[] = [];
    const timeouts: number[] = [];
    const intervals: number[] = [];
    let active = 0;
    let currentQuery = viewQueryFor(mapRef.current);

    function pump() {
      while (active < MAX_PARALLEL_FEEDS && queue.length > 0) {
        const id = queue.shift() as LayerId;
        queued.delete(id);
        if (cancelled || inFlight.has(id)) continue;
        void runLoad(id);
      }
    }

    function enqueue(id: LayerId) {
      if (cancelled || LICENSING_EXCLUDED.has(id)) return;
      if (inFlight.has(id)) {
        reloadAfter.add(id);
        return;
      }
      if (queued.has(id)) return;
      queued.add(id);
      queue.push(id);
      pump();
    }

    async function runLoad(id: LayerId) {
      inFlight.add(id);
      active += 1;
      const controller = new AbortController();
      controllers.set(id, controller);
      const requestedQuery = currentQuery;
      const deadline = window.setTimeout(() => controller.abort(), FEED_TIMEOUT_MS);

      try {
        const response = await fetch(`/api/feeds/${encodeURIComponent(id)}?${requestedQuery}`, {
          signal: controller.signal,
          headers: { Accept: "application/json" },
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const normalized = normalizeFeed(id, await response.json());
        if (cancelled) return;
        // A viewport change after this request started makes its answer stale.
        if (requestedQuery !== currentQuery && activeRef.current[id]) return;
        liveResolvedRef.current.add(id);
        commit(
          id,
          LICENSING_EXCLUDED.has(id)
            ? {
                ...normalized,
                state: "unavailable",
                reason: normalized.reason ?? "Licensing restrictions",
                reasonKey: "licensing",
                collection: emptyCollection(),
              }
            : normalized,
        );
      } catch (error) {
        if (cancelled) return;
        if (staleAborts.has(id)) return;
        const previous = feedsRef.current[id];
        // The bundled capture is labelled as such; a failed live request does
        // not turn it into "degraded last-good live data".
        if (previous.state === "snapshot") return;
        const timedOut = error instanceof Error && error.name === "AbortError";
        const hasLastGood = previous.collection.features.length > 0;
        commit(id, {
          ...previous,
          state: hasLastGood ? "degraded" : "unavailable",
          reason: timedOut ? "Request timed out" : "Feed unreachable",
          reasonKey: timedOut ? "timeout" : "upstream",
        });
      } finally {
        window.clearTimeout(deadline);
        staleAborts.delete(id);
        if (controllers.get(id) === controller) controllers.delete(id);
        inFlight.delete(id);
        active -= 1;
        if (!cancelled) {
          pump();
          if (reloadAfter.has(id)) {
            reloadAfter.delete(id);
            if (activeRef.current[id] && !LICENSING_EXCLUDED.has(id)) enqueue(id);
          }
        }
      }
    }

    loadNowRef.current = (id) => enqueue(id);
    refreshViewRef.current = () => {
      if (cancelled) return;
      const nextQuery = viewQueryFor(mapRef.current);
      if (nextQuery === currentQuery) return;
      currentQuery = nextQuery;
      // Cancel answers requested for the previous viewport, then coalesce one
      // refresh for every active layer.
      for (const [id, controller] of controllers) {
        if (activeRef.current[id]) {
          staleAborts.add(id);
          controller.abort();
        }
      }
      for (const id of LAYER_IDS) {
        if (activeRef.current[id]) enqueue(id);
      }
    };

    // Only active layers are fetched at startup, lightest first.
    for (const [index, id] of FEED_LOAD_ORDER.entries()) {
      if (!activeRef.current[id]) continue;
      timeouts.push(window.setTimeout(() => {
        if (!cancelled && activeRef.current[id]) enqueue(id);
      }, index * 80));
    }
    for (const id of LAYER_IDS) {
      if (LICENSING_EXCLUDED.has(id)) continue;
      intervals.push(window.setInterval(() => {
        if (!cancelled && activeRef.current[id]) enqueue(id);
      }, FEED_INTERVAL_MS[id]));
    }

    return () => {
      cancelled = true;
      loadNowRef.current = null;
      refreshViewRef.current = null;
      for (const timer of timeouts) window.clearTimeout(timer);
      for (const timer of intervals) window.clearInterval(timer);
      for (const controller of controllers.values()) controller.abort();
      controllers.clear();
      staleAborts.clear();
      inFlight.clear();
      queued.clear();
      queue.length = 0;
    };
  }, [commit, ready, mapUnavailable]);

  // Demonstration capture --------------------------------------------------
  // Fetch the small manifest first, then stream the active layers' capture
  // progressively with bounded workers. Inactive layers load their capture
  // lazily when enabled. A layer that answered live is never overwritten by
  // older capture data, and live answers replace the snapshot layer by layer.
  useEffect(() => {
    if (!ready && !mapUnavailable) return;
    let cancelled = false;
    const controllers: AbortController[] = [];
    void (async () => {
      try {
        const response = await fetch("/api/snapshot/manifest", { headers: { Accept: "application/json" } });
        if (!response.ok) return;
        const manifest = await response.json() as {
          capturedAt?: string | null;
          observations?: number;
          layers?: Array<{ id?: string; count?: number }>;
        };
        if (cancelled || !manifest?.capturedAt || !Array.isArray(manifest.layers)) return;
        const rows = manifest.layers
          .filter((row) => typeof row?.id === "string" && (LAYER_IDS as readonly string[]).includes(row.id) && Number(row.count) > 0)
          .map((row) => row.id as LayerId);
        if (!rows.length) return;
        snapshotReadyIdsRef.current = new Set(rows);
        // Only active layers stream at start; the rest stay lazy until toggled.
        const ordered = rows.slice().sort(
          (a, b) => Number(Boolean(activeRef.current[b])) - Number(Boolean(activeRef.current[a])),
        ).filter((id) => activeRef.current[id]);
        setSnapshotMeta({
          capturedAt: manifest.capturedAt,
          layers: rows.length,
          observations: Number(manifest.observations) || 0,
        });
        const snapshotQueue: LayerId[] = [];
        let snapshotActive = 0;

        async function runSnapshotLayer(id: LayerId) {
          snapshotActive += 1;
          const controller = new AbortController();
          controllers.push(controller);
          try {
            const layerResponse = await fetch(`/api/snapshot/${encodeURIComponent(id)}`, {
              signal: controller.signal,
              headers: { Accept: "application/json" },
            });
            if (!layerResponse.ok) return;
            const data = await layerResponse.json() as {
              source?: string;
              fetchedAt?: string;
              features?: SnapshotLayer["features"];
            };
            if (cancelled || !data?.features || !data?.fetchedAt) return;
            if (liveResolvedRef.current.has(id)) return;
            applySnapshotLayer(id, {
              source: typeof data.source === "string" ? data.source : "",
              fetchedAt: data.fetchedAt,
              features: data.features,
            });
            snapshotLoadedRef.current.add(id);
          } catch {
            // A missing layer leaves the live state in place.
          } finally {
            snapshotActive -= 1;
            snapshotInFlightRef.current.delete(id);
            if (!cancelled) pumpSnapshot();
          }
        }

        function pumpSnapshot() {
          while (!cancelled && snapshotActive < MAX_PARALLEL_SNAPSHOTS && snapshotQueue.length > 0) {
            const id = snapshotQueue.shift() as LayerId;
            void runSnapshotLayer(id);
          }
        }

        function enqueueSnapshot(id: LayerId) {
          if (cancelled || liveResolvedRef.current.has(id)) return;
          if (!snapshotReadyIdsRef.current.has(id)) return;
          if (snapshotLoadedRef.current.has(id) || snapshotInFlightRef.current.has(id)) return;
          snapshotInFlightRef.current.add(id);
          snapshotQueue.push(id);
          pumpSnapshot();
        }

        snapshotLayerRef.current = (id) => {
          if (!cancelled) enqueueSnapshot(id);
        };
        for (const id of ordered) enqueueSnapshot(id);
      } catch {
        // No capture or no network: the layer catalogue and health panel
        // remain, and no observation is invented.
      }
    })();
    return () => {
      cancelled = true;
      snapshotLayerRef.current = null;
      for (const controller of controllers) controller.abort();
    };
  }, [applySnapshotLayer, ready, mapUnavailable]);

  useEffect(() => {
    const map = mapRef.current;
    if (map && ready) applyVisibility(map, activeLayers);
    syncSatelliteLayer(satVisualsRef.current, activeLayers.satellites);
  }, [activeLayers, applyVisibility, ready, syncSatelliteLayer]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready || !map.isStyleLoaded()) return;
    const layer = map.getLayer("osint-graticule-lines");
    if (layer) map.setLayoutProperty("osint-graticule-lines", "visibility", graticule ? "visible" : "none");
  }, [graticule, ready]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready || !map.isStyleLoaded()) return;
    try {
      if (map.isStyleLoaded() && map.getProjection()?.type !== projection) {
        map.setProjection({ type: projection });
      }
    } catch {
      // The style-ready handler applies the current choice.
    }
  }, [projection, ready]);

  useEffect(() => {
    const map = mapRef.current;
    const source = map?.getSource("selected-pulse") as maplibregl.GeoJSONSource | undefined;
    if (!source || !ready) return;
    const point = selected ?? searchSelection;
    if (!point) {
      source.setData(EMPTY_COLLECTION as never);
      return;
    }
    source.setData({
      type: "FeatureCollection",
      features: [{ type: "Feature", properties: { id: point.id }, geometry: { type: "Point", coordinates: [point.lng, point.lat] } }],
    } as never);
  }, [ready, searchSelection, selected]);

  // Layered search: coordinate pairs parse locally; place names use the
  // keyless /api/geocode proxy. Never fabricate a result.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing = target?.tagName === "INPUT" || target?.tagName === "TEXTAREA";
      if ((event.key === "/" && !typing) || ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k")) {
        event.preventDefault();
        setSearchOpen(true);
        window.setTimeout(() => searchInputRef.current?.focus(), 0);
      } else if (event.key === "Escape") {
        setSearchOpen(false);
        setToolsOpen(false);
        setPanelOpen(false);
        setGuideOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    const query = searchQuery.trim();
    if (!query) return;
    // Coordinate pairs are handled synchronously in the input handler.
    if (/^\s*-?\d+(?:\.\d+)?\s*,\s*-?\d+(?:\.\d+)?\s*$/.test(query)) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      if (controller.signal.aborted) return;
      setSearchBusy(true);
      try {
        const response = await fetch(`/api/geocode?q=${encodeURIComponent(query)}`, { signal: controller.signal });
        const data = await response.json();
        setSearchResults(Array.isArray(data?.results) ? data.results : []);
        setSearchFailed(Boolean(data?.error));
      } catch {
        if (!controller.signal.aborted) {
          setSearchResults([]);
          setSearchFailed(true);
        }
      } finally {
        if (!controller.signal.aborted) setSearchBusy(false);
      }
    }, 300);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [searchQuery, search]);

  function flyToResult(result: SearchResult) {
    queueMicrotask(() => { lastInteractionRef.current = Date.now(); });
    clearSelection();
    mapRef.current?.flyTo({ center: [result.lng, result.lat], zoom: 6.5, duration: 1800, essential: true });
    setSearchOpen(false);
    setSearchQuery("");
    setSearchResults([]);
    setSearchSelection(result);
    pushFeed(`${result.name} · ${result.lat.toFixed(3)}, ${result.lng.toFixed(3)}`);
  }

  function clearSearchSelection() {
    queueMicrotask(() => { lastInteractionRef.current = Date.now(); });
    setSearchSelection(null);
  }

  // Very slow idle tilt on the X axis only. Every user interaction pauses it
  // for 20s. setPitch uses duration 0 so navigation and picking are unaffected.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    // The idle window starts when the map becomes usable, not at module load.
    lastInteractionRef.current = Date.now();
    const note = () => { if (!autoRotatingRef.current) lastInteractionRef.current = Date.now(); };
    const events = ["dragstart", "zoomstart", "mousedown", "touchstart", "wheel"];
    events.forEach((name) => map.on(name as Parameters<typeof map.on>[0], note));
    // Layer toggles, panel toggle, search and tool buttons never touch the map
    // layer events, so pause on any pointer/key interaction in the document too.
    document.addEventListener("pointerdown", note, true);
    document.addEventListener("keydown", note, true);
    const motion = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    let reduce = motion?.matches ?? false;
    const onMotion = (event: MediaQueryListEvent) => { reduce = event.matches; };
    motion?.addEventListener?.("change", onMotion);
    // Read-only observability: lets verification confirm idle motion and an
    // immediate pause without touching React state or the map's click path.
    const bearingEl = document.querySelector('[data-testid="osint-globe"]');
    const publish = () => bearingEl?.setAttribute("data-map-bearing", map.getBearing().toFixed(2));
    publish();
    const timer = window.setInterval(() => {
      if (reduce || !mapRef.current || Date.now() - lastInteractionRef.current < 20_000) return;
      autoRotatingRef.current = true;
      mapRef.current.rotateTo((mapRef.current.getBearing() + 0.10) % 360, { duration: 0 });
      autoRotatingRef.current = false;
      publish();
    }, 400);
    return () => {
      events.forEach((name) => map.off(name as Parameters<typeof map.on>[0], note));
      document.removeEventListener("pointerdown", note, true);
      document.removeEventListener("keydown", note, true);
      motion?.removeEventListener?.("change", onMotion);
      window.clearInterval(timer);
    };
  }, [ready]);

  function toggleLayer(id: LayerId) {
    const turningOn = !activeLayers[id];
    setActiveLayers((previous) => ({ ...previous, [id]: !previous[id] }));
    if (turningOn) {
      loadNowRef.current?.(id);
      snapshotLayerRef.current?.(id);
    }
    pushFeed(`${dictionaryRef.current.layerNames[id]} · #${counts[id]}`);
  }

  function toggleGroup(group: LayerGroup) {
    const rows = LAYERS.filter((layer) => layer.group === group && !feedIsUnavailable(feeds[layer.id]));
    const anyOn = rows.some((layer) => activeLayers[layer.id]);
    setActiveLayers((previous) => {
      const next = { ...previous };
      for (const layer of rows) next[layer.id] = !anyOn;
      return next;
    });
    if (!anyOn) {
      for (const layer of rows) {
        loadNowRef.current?.(layer.id);
        snapshotLayerRef.current?.(layer.id);
      }
    }
  }

  function toggleSubLayer(id: string) {
    setActiveSubLayers((previous) => ({ ...previous, [id]: !previous[id] }));
  }

  function chooseProjection(mode: "2d" | "3d") {
    const next = mode === "2d" ? "mercator" : "globe";
    setProjection(next);
    setTerrain3d(mode === "3d");
    const map = mapRef.current;
    if (map) {
      try {
        // Apply immediately: waiting for a state-driven effect leaves the
        // control unresponsive if the style is mid-swap.
        if (map.isStyleLoaded()) map.setProjection({ type: next });
      } catch {
        // The style-ready handler reapplies the projection.
      }
      map.easeTo({ pitch: 0, bearing: mode === "3d" ? 0 : map.getBearing(), duration: 600 });
    }
    pushFeed(`View · ${mode.toUpperCase()}`);
  }

  function focusView(preset: ViewPreset) {
    const target = VIEW_PRESETS[preset];
    setViewPreset(preset);
    mapRef.current?.flyTo({ center: target.center, zoom: target.zoom, duration: 900, essential: true });
  }

  function resetView() {
    setViewPreset("global");
    mapRef.current?.flyTo({ center: [18, 2], zoom: 2.0, bearing: 0, pitch: 0, duration: 900, essential: true });
    setSelected(null);
  }

  function zoomBy(delta: number) {
    const map = mapRef.current;
    if (map) map.easeTo({ zoom: map.getZoom() + delta, duration: 300 });
  }

  function rotateBy(delta: number) {
    const map = mapRef.current;
    if (map) map.easeTo({ bearing: map.getBearing() + delta, duration: 400 });
  }

  function clearSelection() {
    popupRef.current?.remove();
    popupRef.current = null;
    selectedSatRef.current = null;
    satelliteLayerRef.current?.setSelected(null);
    satelliteLayerRef.current?.setOrbit(null);
    setSelected(null);
  }

  // Investigation slice ---------------------------------------------------
  // All of it is client state. Adding an observation snapshots the public
  // provider, the source state and its collection time, so a later refresh
  // cannot rewrite the record the visitor kept.
  function addToCase(entity: Entity) {
    const feed = feedsRef.current[entity.layerId];
    const item = buildCaseObservation({
      layerId: entity.layerId,
      observationId: entity.id,
      name: entity.name,
      detail: entity.detail,
      lat: entity.lat,
      lng: entity.lng,
      source: publicSource(dictionaryRef.current, entity.layerId),
      state: feed.state,
      observationAt: feed.fetchedAt,
    });
    setCaseItems((previous) =>
      previous.some((row) => row.key === item.key) ? previous : [...previous, item],
    );
  }

  function removeFromCase(key: string) {
    setCaseItems((previous) => previous.filter((row) => row.key !== key));
  }

  function clearCase() {
    if (caseItems.length === 0 && caseNotes.trim() === "") return;
    if (!window.confirm(caseStrings.confirmClear)) return;
    setCaseItems([]);
    setCaseNotes("");
    setCaseTitle("");
  }

  function exportCase() {
    if (caseItems.length === 0) return;
    const now = new Date();
    const blob = new Blob(
      [serialiseCase({ title: caseTitle, notes: caseNotes, items: caseItems, exportedAt: now.toISOString() })],
      { type: "application/json" },
    );
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = caseFileName(now);
    anchor.rel = "noopener";
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function openCase() {
    setToolsOpen(false);
    setAboutOpen(false);
    setCaseOpen(true);
  }

  function openAbout() {
    setToolsOpen(false);
    setCaseOpen(false);
    setAboutFocus("top");
    setAboutOpen(true);
  }

  function openHealth() {
    setToolsOpen(false);
    setCaseOpen(false);
    setAboutFocus("health");
    setAboutOpen(true);
  }

  function toggleTools() {
    const next = !toolsOpen;
    setToolsOpen(next);
    if (next) {
      setAboutOpen(false);
      setCaseOpen(false);
      setPanelOpen(false);
    }
  }

  function dismissGuide() {
    setGuideOpen(false);
    try {
      window.localStorage.setItem(GUIDE_STORAGE_KEY, "1");
    } catch {
      // Storage may be blocked; the guide stays dismissed for this visit.
    }
  }

  function openGuide() {
    setToolsOpen(false);
    setGuideOpen(true);
  }

  const selectedInCase = selected
    ? caseItems.some((item) => item.key === `${selected.layerId}:${selected.id}`)
    : false;

  const d = globe;

  // One layer list and one intel feed, shared by the desktop rail and the
  // small-screen sheet so toggles behave identically in both.
  // The rail lists operational layers only. Unavailable integrations are not a
  // primary control: the health footer counts them and opens the About health
  // view, where the licence or configuration reason is shown per layer.
  function layerList() {
    return (
      <>
        {LAYER_GROUPS.map((group) => {
          const rows = LAYERS.filter((layer) => layer.group === group && !feedIsUnavailable(feeds[layer.id]));
          if (rows.length === 0) return null;
          return (
      <div key={group} className="mb-3">
        <div className="mb-1 flex items-center justify-between gap-2">
          <p className="hud-mono text-[9px] uppercase tracking-[0.18em] text-slate-500">{d.layerGroups[group]}</p>
          <button
            type="button"
            onClick={() => toggleGroup(group)}
            data-testid={`osint-group-${group}`}
            className="hud-mono rounded px-1 text-[8px] uppercase tracking-wider text-slate-500 hover:bg-white/5 hover:text-cyan-300"
          >
            {rows.some((layer) => activeLayers[layer.id]) ? "none" : "all"}
          </button>
        </div>
        <ul className="space-y-1">
          {rows.map((layer) => {
            const feed = feeds[layer.id];
            const detail = feedDetail(d, layer.id, feed);
            const Icon = LAYER_ICONS[layer.id];
            return (
              <li key={layer.id}>
                <label className="osint-layer-row flex cursor-pointer items-start gap-1.5 rounded-md px-1 py-1 text-[11px] text-slate-300 hover:bg-white/5" title={detail}>
                  <input
                    type="checkbox"
                    checked={activeLayers[layer.id]}
                    onChange={() => toggleLayer(layer.id)}
                    className="mt-0.5 h-3 w-3 shrink-0 accent-cyan-400"
                  />
                  <Icon size={13} strokeWidth={1.8} className="mt-px shrink-0" style={{ color: layer.color }} aria-hidden="true" data-testid={`osint-layer-icon-${layer.id}`} />
                  <span className="min-w-0 flex-1">
                    <span className="flex min-w-0 items-center gap-1">
                      <span className="min-w-0 flex-1 truncate">{d.layerNames[layer.id]}</span>
                      <span className="hud-mono shrink-0 text-[9px] text-slate-500">{counts[layer.id]}</span>
                      <StatusChip kind={chipKind(feed.state)} text={d.status[feed.state]} />
                    </span>
                    <span className="mt-0.5 block truncate text-[9px] text-slate-500">{detail}</span>
                    {layer.id === "satellites" ? (
                      <span className="mt-0.5 block text-[8px] leading-3 text-slate-500/90">{ui.altitudeNote}</span>
                    ) : null}
                  </span>
                </label>
                {SUB_LAYERS[layer.id].length > 0 ? (
                  <ul className="ml-3 mt-0.5 space-y-0.5 border-l border-white/10 pl-2" data-testid={`osint-sublayers-${layer.id}`}>
                    {SUB_LAYERS[layer.id].map((sub) => {
                      const subCount = feed.collection.features.filter((feature) => subLayerMatches(sub, feature)).length;
                      return (
                        <li key={sub.id}>
                          <label
                            className={`flex cursor-pointer items-center gap-1.5 rounded px-1 py-0.5 text-[10px] ${activeLayers[layer.id] ? "text-slate-400" : "text-slate-600"}`}
                            title={d.subLayerNames[sub.id] ?? sub.id}
                          >
                            <input
                              type="checkbox"
                              checked={activeSubLayers[sub.id] !== false}
                              disabled={!activeLayers[layer.id]}
                              onChange={() => toggleSubLayer(sub.id)}
                              data-testid={`osint-sublayer-${sub.id}`}
                              className="h-2.5 w-2.5 shrink-0 accent-cyan-400"
                            />
                            {(() => {
                              const Icon = SUB_LAYER_ICONS[sub.id] ?? Circle;
                              return <Icon size={11} strokeWidth={1.8} className="shrink-0" style={{ color: layer.color }} aria-hidden="true" />;
                            })()}
                            <span className="min-w-0 flex-1 truncate">{d.subLayerNames[sub.id] ?? sub.id}</span>
                            <span className="hud-mono shrink-0 text-[8px] text-slate-600">{subCount.toLocaleString()}</span>
                          </label>
                        </li>
                      );
                    })}
                  </ul>
                ) : null}
              </li>
            );
          })}
        </ul>
      </div>
          );
        })}
      </>
    );
  }

  return (
    <div
      ref={rootRef}
      className={`osint-globe fixed inset-0 z-0 overflow-hidden bg-[#04040A]${tickerOpen ? "" : " osint-globe--no-ticker"}`}
      style={{ position: "fixed", inset: 0, width: "100vw", height: "100dvh" }}
      data-testid="osint-globe"
      data-satellites-3d={sat3dInstalled ? "installed" : "pending"}
      data-satellite-points={satellitePoints}
      data-view={viewPreset}
    >
      {/* A real, blurred nebula/milky-way texture behind everything; slow drift only. */}
      <div className="osint-meteor osint-meteor--a" aria-hidden="true" />
      <div className="osint-meteor osint-meteor--b" aria-hidden="true" />
      <div className="osint-meteor osint-meteor--c" aria-hidden="true" />
      <div className="osint-meteor osint-meteor--a" aria-hidden="true" />
      <div className="osint-meteor osint-meteor--b" aria-hidden="true" />
      <div className="osint-meteor osint-meteor--c" aria-hidden="true" />
      <div className="osint-nebula" aria-hidden="true" />
      {/* Deep-space context: distant planets on slow orbits, visible but never
          interactive. Everything here sits behind the map and carries no data. */}
      <div className="osint-solar-system" aria-hidden="true">
        <div className="osint-solar-orbit osint-solar-orbit--a"><span className="osint-planet osint-planet--jupiter" /></div>
        <div className="osint-solar-orbit osint-solar-orbit--b"><span className="osint-planet osint-planet--saturn" /></div>
        <div className="osint-solar-orbit osint-solar-orbit--c"><span className="osint-planet osint-planet--mars" /></div>
        <div className="osint-solar-orbit osint-solar-orbit--d"><span className="osint-planet osint-planet--neptune" /></div>
      </div>
      {/* Subtle universe backdrop: pure CSS, behind the map, never clickable. */}
      <div className="osint-starfield" aria-hidden="true" />
      {/* Inline sizing is deliberate: maplibre-gl.css adds `.maplibregl-map`
          with `position: relative`, which otherwise overrides Tailwind's
          `.absolute` and collapses this container to height 0. */}
      <div
        ref={containerRef}
        className="absolute inset-0"
        style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0, width: "100%", height: "100%" }}
        aria-hidden="true"
      />

      {mapUnavailable ? (
        <div className="absolute left-1/2 top-1/2 z-20 w-[min(88vw,28rem)] -translate-x-1/2 -translate-y-1/2 p-5" data-testid="osint-degraded">
          <div className="glass-panel p-5">
            <div className="flex items-center gap-3">
              <StatusChip kind="degraded" text={d.status.degraded} />
              <span className="hud-mono text-[10px] uppercase tracking-[0.2em] text-cyan-300">{d.title}</span>
            </div>
            <p className="mt-4 text-sm leading-6 text-slate-300">{d.mapUnavailable}</p>
          </div>
        </div>
      ) : null}

      {/* Compact top HUD: one status row plus the place search, with the right
          edge reserved for the language control so nothing overlaps. */}
      <div className="pointer-events-none absolute left-3 right-3 top-3 z-30 flex flex-col gap-2 sm:left-6 sm:right-6">
        <div
          className="glass-panel hud-mono pointer-events-auto mr-[6.75rem] flex min-w-0 items-center gap-2 px-2 py-1.5 text-[11px] text-slate-200 sm:mr-[9.75rem] sm:gap-3 sm:px-3"
          data-testid="osint-status-bar"
        >
          <span className="hidden min-w-0 shrink-0 items-center font-semibold tracking-[0.12em] text-cyan-300 sm:inline-flex">OPEN SOURCE INTELLIGENCE</span>
          <span className="min-w-0 flex-1 truncate sm:flex-none">
            {snapshotLayers > 0 ? (
              <StatusChip
                kind="snapshot"
                text={<>
                  <span className="sm:hidden">{d.status.snapshot}</span>
                  <span className="hidden sm:inline">{snapshotMeta?.capturedAt ? `SNAPSHOT · ${utcStamp(snapshotMeta.capturedAt)}` : d.status.snapshot}</span>
                </>}
              />
            ) : overallState !== "loading" ? (
              <StatusChip
                kind="summary"
                text={<>
                  <span className="sm:hidden">{liveCount}/{AGGREGATE_LAYER_IDS.length}</span>
                  <span className="hidden sm:inline">{liveCount}/{AGGREGATE_LAYER_IDS.length} {d.feedSummary}</span>
                </>}
              />
            ) : null}
          </span>
          <span className="ml-auto flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              data-testid="osint-about-open"
              aria-label={about.open}
              title={about.open}
              onClick={openAbout}
              className="pointer-events-auto shrink-0 rounded border border-cyan-400/25 px-1.5 py-0.5 text-[11px] font-medium text-cyan-200 hover:border-cyan-300/60 hover:text-white"
            >
              <span className="sm:hidden">{ui.aboutShort}</span>
              <span className="hidden sm:inline">{about.open}</span>
            </button>
            <button
              type="button"
              data-testid="osint-case-open"
              aria-label={`${caseStrings.title} (${caseItems.length})`}
              title={`${caseStrings.title} (${caseItems.length})`}
              onClick={openCase}
              className="pointer-events-auto shrink-0 rounded border border-white/15 px-1.5 py-0.5 text-[11px] font-medium text-slate-200 hover:border-cyan-300/60 hover:text-white"
            >
              {caseStrings.open} ({caseItems.length})
            </button>
            <button
              type="button"
              data-testid="osint-tools-toggle"
              aria-expanded={toolsOpen}
              aria-controls="osint-tools-panel"
              title={ui.toolsTitle}
              onClick={toggleTools}
              className={`pointer-events-auto shrink-0 rounded border px-1.5 py-0.5 text-[11px] font-medium ${toolsOpen ? "border-cyan-300/70 bg-cyan-400/10 text-white" : "border-white/15 text-slate-200 hover:border-cyan-300/60 hover:text-white"}`}
            >
              {ui.toolsOpen}
            </button>
          </span>
        </div>

        {/* Layered place search. Results are real geocoder/coordinate data. */}
        <div
          className="osint-search glass-panel pointer-events-auto relative mx-auto w-full max-w-[32rem] sm:mx-0 sm:ml-[17rem] sm:mr-auto sm:w-[calc(100%-17rem)]"
          data-testid="osint-search"
        >
          <div className="flex items-center gap-2 px-3 py-1">
            <SearchIcon size={14} className="shrink-0 text-cyan-300" aria-hidden="true" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(event) => {
                const value = event.target.value;
                setSearchQuery(value);
                setSearchOpen(true);
                const pair = value.trim().match(/^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/);
                if (pair) {
                  setSearchResults([{
                    id: `coords:${pair[1]},${pair[2]}`,
                    name: `${search.coordinates} ${pair[1]}, ${pair[2]}`,
                    detail: search.coordinates,
                    lat: Number(pair[1]),
                    lng: Number(pair[2]),
                    category: "coordinates",
                  }]);
                  setSearchBusy(false);
                  setSearchFailed(false);
                } else if (!value.trim()) {
                  setSearchResults([]); setSearchFailed(false); setSearchBusy(false);
                }
                queueMicrotask(() => { lastInteractionRef.current = Date.now(); });
              }}
              onFocus={() => setSearchOpen(true)}
              placeholder={search.placeholder}
              aria-label={search.placeholder}
              className="hud-mono min-w-0 flex-1 bg-transparent text-[11px] text-white outline-none placeholder:text-slate-500"
            />
            <span className="hud-mono hidden shrink-0 text-[10px] text-slate-500 sm:inline">{search.shortcut}</span>
            {searchQuery ? (
              <button type="button" aria-label={d.close} onClick={() => { setSearchQuery(""); setSearchResults([]); }} className="px-1 text-xs text-slate-400 hover:text-white">✕</button>
            ) : null}
          </div>
          {searchOpen && searchQuery.trim() ? (
            <div className="border-t border-white/10 px-3 py-2" data-testid="osint-search-results">
              {searchBusy ? <p className="hud-mono text-[10px] text-slate-400">{search.placeholder}…</p> : null}
              {searchFailed ? <p className="text-[10px] text-amber-300">{search.failed}</p> : null}
              {!searchBusy && !searchFailed && searchResults.length === 0 ? <p className="text-[10px] text-slate-400">{search.empty}</p> : null}
              <ul className="osint-layer-scroll max-h-56 space-y-1 overflow-y-auto" data-testid="osint-search-result-list">
                {searchResults.map((result) => {
                  const category = searchCategory(result.category);
                  const Icon = SEARCH_CATEGORY_ICONS[category];
                  const distance = typeof result.distance === "number" && Number.isFinite(result.distance)
                    ? search.distance.replace("{n}", result.distance.toFixed(1))
                    : "";
                  return (
                    <li key={result.id}>
                      <button
                        type="button"
                        onClick={() => flyToResult(result)}
                        data-testid={`osint-search-result-${category}`}
                        className="flex w-full items-center justify-between gap-2 rounded px-2 py-1.5 text-left hover:bg-white/5"
                      >
                        <span className="flex min-w-0 items-start gap-2">
                          <Icon size={13} strokeWidth={1.8} className="mt-px shrink-0 text-cyan-300" aria-hidden="true" />
                          <span className="min-w-0">
                            <span className="block truncate text-[11px] text-white">{result.name}</span>
                            <span className="block truncate text-[10px] text-slate-400">{result.detail}</span>
                            {distance ? <span className="hud-mono block text-[10px] text-slate-500">{distance}</span> : null}
                          </span>
                        </span>
                        <span className="hud-mono shrink-0 text-[10px] text-cyan-300">{search.category[category]}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
              <p className="hud-mono mt-1 text-[10px] text-slate-500">{search.attribution}</p>
            </div>
          ) : null}
        </div>
      </div>

      {/* Desktop left panel: one collapsible layer list, below the top HUD. */}
      <div
        className={`pointer-events-none absolute bottom-10 left-3 top-[8.75rem] z-20 hidden flex-col gap-2 sm:left-6 sm:flex ${railCollapsed ? "w-12" : "w-64"}`}
        data-testid="osint-layer-rail"
      >
        {railCollapsed ? (
          <button
            type="button"
            data-testid="osint-rail-expand"
            aria-label={ui.expandLayers}
            title={ui.expandLayers}
            onClick={() => setRailCollapsed(false)}
            className="osint-rail-cta glass-panel pointer-events-auto flex h-12 w-12 shrink-0 items-center justify-center text-lg hover:text-white"
          >
            ☰
          </button>
        ) : (
          <aside aria-label={d.layerPanelTitle} className="glass-panel pointer-events-auto flex min-h-0 flex-1 flex-col p-3 pb-4">
            <div className="mb-2 flex shrink-0 items-center justify-between gap-2">
              <p className="hud-mono text-[10px] uppercase tracking-[0.18em] text-cyan-300">{d.layerPanelTitle}</p>
              <button
                type="button"
                data-testid="osint-rail-collapse"
                aria-label={ui.collapseLayers}
                title={ui.collapseLayers}
                onClick={() => setRailCollapsed(true)}
                className="hud-mono rounded px-1 text-[11px] text-slate-500 hover:bg-white/5 hover:text-white"
              >
                ‹
              </button>
            </div>
            <div className="osint-layer-scroll -mr-1 min-h-0 flex-1 overflow-y-auto pb-2 pr-1">{layerList()}</div>
          </aside>
        )}
      </div>

      {/* Small screens: one layers toggle opens the shared layer list as a sheet. */}
      <button
        type="button"
        data-testid="osint-layers-toggle"
        aria-expanded={panelOpen}
        aria-controls="osint-mobile-panel"
        onClick={() => setPanelOpen((open) => !open)}
        className={`glass-panel hud-mono pointer-events-auto absolute bottom-12 left-3 z-30 flex items-center gap-2 px-3 py-2 text-[11px] text-cyan-200 sm:hidden ${panelOpen || toolsOpen ? "hidden" : ""}`}
      >
        <span aria-hidden="true">☰</span>{d.layerPanelTitle}
      </button>
      {panelOpen ? (
        <div
          id="osint-mobile-panel"
          data-testid="osint-mobile-panel"
          className="glass-panel fixed inset-x-2 bottom-20 z-40 flex max-h-[68dvh] flex-col gap-2 p-3 pb-4 sm:hidden"
        >
          <div className="flex shrink-0 items-center justify-between">
            <p className="hud-mono text-[10px] uppercase tracking-[0.18em] text-cyan-300">{d.layerPanelTitle}</p>
            <button type="button" onClick={() => setPanelOpen(false)} aria-label={d.close} className="px-2 text-sm text-slate-400 hover:text-white">✕</button>
          </div>
          <div className="osint-layer-scroll min-h-0 flex-1 overflow-y-auto">{layerList()}</div>
        </div>
      ) : null}

      {/* Secondary Tools and details sheet: clocks, health counters, view
          presets, projection/basemap controls, zoom/rotate/locate, scale, ticker
          toggle and guide re-open. Keeps the main HUD compact and uncluttered. */}
      {toolsOpen ? (
        <aside
          id="osint-tools-panel"
          data-testid="osint-tools-panel"
          role="dialog"
          aria-modal="false"
          aria-label={ui.toolsTitle}
          className="glass-panel fixed bottom-20 right-3 top-[8.75rem] z-50 flex w-[min(92vw,21rem)] flex-col overflow-hidden sm:right-6"
        >
          <header className="flex shrink-0 items-center justify-between gap-2 border-b border-white/10 px-3 py-2">
            <p className="hud-mono text-[10px] uppercase tracking-[0.16em] text-cyan-300">{ui.toolsTitle}</p>
            <button
              type="button"
              data-testid="osint-tools-close"
              onClick={() => setToolsOpen(false)}
              className="hud-mono rounded border border-white/15 px-2 py-0.5 text-[11px] text-slate-300 hover:border-cyan-400/50 hover:text-white"
            >
              {ui.toolsClose}
            </button>
          </header>
          <div className="osint-layer-scroll min-h-0 flex-1 space-y-4 overflow-y-auto p-3 text-[11px] text-slate-300">
            <section aria-label={ui.statsTitle}>
              <p className="hud-mono text-[10px] uppercase tracking-[0.16em] text-cyan-300/80">{ui.statsTitle}</p>
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5">
                <StatusChip
                  kind={offlineStyle ? "degraded" : chipKind(overallState)}
                  text={offlineStyle ? d.status.degraded : d.status[overallState]}
                />
                <ZuluClock label={d.zulu} />
                <span>{visibleTotal} {d.entities}</span>
              </div>
              <div
                className="mt-2 border-t border-white/10 pt-2 text-[10px] leading-5 text-slate-300"
                data-testid="osint-health-strip"
                title={`${about.healthReachable} ${health.reachable}, ${about.healthFailing} ${health.failing}, ${about.healthUnconfigured} ${health.unconfigured}, ${about.healthExcluded} ${health.excluded}, ${about.healthPending} ${health.pending}`}
              >
                <p>
                  <span className="text-cyan-300/80">{about.healthIntegration}</span> {health.reachable}/{LAYER_IDS.length} ·{" "}
                  <span className="text-cyan-300/80">{about.healthObservations}</span> {health.withObservations}/{LAYER_IDS.length} ·{" "}
                  {health.observations.toLocaleString()}
                </p>
                <p className="mt-1 text-slate-400">
                  {snapshotLayers > 0 && snapshotMeta?.capturedAt
                    ? `${about.snapshotTitle}: ${utcStamp(snapshotMeta.capturedAt, true)}`
                    : `${about.healthLast}: ${utcStamp(health.lastSuccess, true) || about.healthNone}`}
                </p>
              </div>
              <div className="mt-2 border-t border-white/10 pt-2" data-testid="osint-health-summary">
                <p className="hud-mono text-[10px] uppercase tracking-[0.16em] text-cyan-300/80">{about.healthTitle}</p>
                <p className="hud-mono mt-1 text-[10px] leading-4 text-slate-400">
                  {about.healthIntegration} {health.reachable}/{LAYER_IDS.length} · {about.healthObservations} {health.withObservations}/{LAYER_IDS.length}
                </p>
                {hiddenUnavailable.length > 0 && settled ? (
                  <button
                    type="button"
                    data-testid="osint-health-link"
                    onClick={openHealth}
                    className="hud-mono mt-1.5 w-full rounded border border-white/10 px-2 py-1 text-left text-[10px] text-slate-400 hover:border-cyan-400/40 hover:text-cyan-200"
                  >
                    {about.healthUnavailableLink.replace("{n}", String(hiddenUnavailable.length))}
                  </button>
                ) : null}
              </div>
            </section>

            <section>
              <p className="hud-mono text-[10px] uppercase tracking-[0.16em] text-cyan-300/80">{ui.viewTitle}</p>
              <div
                className="mt-2 flex flex-wrap gap-1"
                role="group"
                aria-label={ui.viewTitle}
                data-testid="osint-view-control"
              >
                {CONTINENT_IDS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    data-testid={`osint-view-${preset}`}
                    title={ui.viewFull[preset]}
                    aria-label={ui.viewFull[preset]}
                    aria-pressed={viewPreset === preset}
                    onClick={() => focusView(preset)}
                    className={`osint-view-chip hud-mono shrink-0 ${viewPreset === preset ? "osint-view-chip--active" : ""}`}
                  >
                    {ui.view[preset]}
                  </button>
                ))}
              </div>
              <div
                className="mt-2 flex items-center gap-1"
                data-testid="osint-view-modes"
                role="group"
                aria-label="Map view controls"
              >
                <button type="button" data-testid="osint-mode-2d" aria-pressed={projection === "mercator"} onClick={() => chooseProjection("2d")}
                  className={`rounded px-1.5 py-1 uppercase tracking-wider ${projection === "mercator" ? "bg-cyan-400/15 text-cyan-200" : "text-slate-400 hover:text-white"}`}>2D</button>
                <button type="button" data-testid="osint-mode-3d" aria-pressed={projection === "globe"} onClick={() => chooseProjection("3d")}
                  className={`rounded px-1.5 py-1 uppercase tracking-wider ${projection === "globe" ? "bg-cyan-400/15 text-cyan-200" : "text-slate-400 hover:text-white"}`}>3D</button>
                <span className="mx-0.5 h-3 w-px bg-white/15" aria-hidden="true" />
                <button type="button" data-testid="osint-mode-map" aria-pressed={!imagery} onClick={() => setImagery(false)}
                  className={`rounded px-1.5 py-1 uppercase tracking-wider ${!imagery ? "bg-cyan-400/15 text-cyan-200" : "text-slate-400 hover:text-white"}`}>MAP</button>
                <button type="button" data-testid="osint-mode-sat" aria-pressed={imagery} onClick={() => setImagery(true)}
                  className={`rounded px-1.5 py-1 uppercase tracking-wider ${imagery ? "bg-cyan-400/15 text-cyan-200" : "text-slate-400 hover:text-white"}`}>SAT</button>
              </div>
              <div
                className="mt-2 flex flex-wrap items-center gap-1"
                data-testid="osint-tool-rail"
              >
                <button type="button" title={d.zoomIn} aria-label={d.zoomIn} onClick={() => zoomBy(1)} disabled={mapUnavailable} className="tool-button">+</button>
                <button type="button" title={d.zoomOut} aria-label={d.zoomOut} onClick={() => zoomBy(-1)} disabled={mapUnavailable} className="tool-button">−</button>
                <button type="button" title={d.rotateLeft} aria-label={d.rotateLeft} onClick={() => rotateBy(-45)} disabled={mapUnavailable} className="tool-button">↶</button>
                <button type="button" title={d.rotateRight} aria-label={d.rotateRight} onClick={() => rotateBy(45)} disabled={mapUnavailable} className="tool-button">↷</button>
                <button
                  type="button"
                  title="Find my location"
                  aria-label="Find my location"
                  onClick={() => {
                    if (!navigator.geolocation) return;
                    navigator.geolocation.getCurrentPosition(
                      (position) => {
                        const { latitude, longitude } = position.coords;
                        mapRef.current?.flyTo({ center: [longitude, latitude], zoom: 10, duration: 1400, essential: true });
                        pushFeed(`Location · ${latitude.toFixed(3)}, ${longitude.toFixed(3)}`);
                      },
                      () => pushFeed("Location unavailable"),
                      { enableHighAccuracy: true, timeout: 12_000 },
                    );
                  }}
                  disabled={mapUnavailable}
                  className="tool-button"
                >
                  ⌖
                </button>
                <button type="button" title={d.resetView} aria-label={d.resetView} onClick={() => resetView()} disabled={mapUnavailable} className="tool-button">⌂</button>
              </div>
              <div
                className="mt-2 flex items-center gap-2 text-[10px] text-slate-400"
                data-testid="osint-scale"
                aria-label="Map scale"
              >
                <span className="text-cyan-300">Z {mapScale.zoom.toFixed(1)}</span>
                <span className="relative block h-2 border-b border-l border-r border-slate-400" style={{ width: mapScale.width }} aria-hidden="true" />
                <span>{mapScale.label}</span>
              </div>
            </section>

            <section className="space-y-2 border-t border-white/10 pt-3">
              <button
                type="button"
                data-testid="osint-ticker-toggle"
                onClick={() => setTickerOpen((open) => !open)}
                className="w-full rounded border border-white/10 px-2 py-1.5 text-left hover:border-cyan-400/40 hover:text-white"
              >
                {tickerOpen ? ui.tickerHide : ui.tickerShow}
              </button>
              <button
                type="button"
                data-testid="osint-guide-open"
                onClick={openGuide}
                className="w-full rounded border border-white/10 px-2 py-1.5 text-left hover:border-cyan-400/40 hover:text-white"
              >
                {ui.guideOpen}
              </button>
              <div className="flex items-center gap-3 text-[11px]">
                <Link href={localePath(locale, "docs")} className="text-cyan-300 underline underline-offset-2 hover:text-white">Docs</Link>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <Link href={localePath(locale, "privacy")} className="text-cyan-300 underline underline-offset-2 hover:text-white">Privacy</Link>
              </div>
            </section>
          </div>
        </aside>
      ) : null}

      {/* First-use guide: three short steps, dismissible and remembered. */}
      {guideOpen && !toolsOpen && !aboutOpen && !caseOpen ? (
        <aside
          data-testid="osint-guide"
          role="note"
          aria-label={ui.guideTitle}
          className="glass-panel pointer-events-auto absolute left-1/2 top-1/2 z-40 w-[min(92vw,22rem)] -translate-x-1/2 -translate-y-1/2 p-4"
        >
          <div className="flex items-start justify-between gap-2">
            <p className="hud-mono text-[10px] uppercase tracking-[0.18em] text-cyan-300">{ui.guideTitle}</p>
            <button
              type="button"
              data-testid="osint-guide-dismiss"
              onClick={dismissGuide}
              className="hud-mono shrink-0 rounded border border-cyan-400/30 px-2 py-0.5 text-[11px] text-cyan-200 hover:border-cyan-300/60 hover:text-white"
            >
              {ui.guideDismiss}
            </button>
          </div>
          <ol className="mt-3 list-decimal space-y-2 pl-4 text-[12px] leading-5 text-slate-300">
            <li>{ui.guideStepSearch}</li>
            <li>{ui.guideStepLayer}</li>
            <li>{ui.guideStepMarker}</li>
          </ol>
        </aside>
      ) : null}

      {/* Selection card / details tray, above the ticker. */}
      {selected && !toolsOpen ? (
        <div className="glass-panel absolute bottom-16 right-3 z-20 w-[min(calc(100vw-7.5rem),18rem)] p-3 sm:right-6 sm:w-72" data-testid="osint-selection-card">
          <div className="flex items-start justify-between gap-2">
            <p className="hud-mono text-[9px] uppercase tracking-[0.18em] text-amber-300">{d.selectionTitle}</p>
            <button type="button" onClick={clearSelection} aria-label={d.close} className="text-xs text-slate-400 hover:text-white">✕</button>
          </div>
          <p className="mt-2 text-sm font-semibold text-white">{selected.name}</p>
          <p className="mt-1 text-[11px] leading-5 text-slate-300">{selected.detail}</p>
          {selected.layerId === "satellites" ? (
            <p className="mt-1 text-[10px] leading-4 text-slate-400">{ui.altitudeNote}</p>
          ) : null}
          <div className="mt-2 flex items-center gap-2">
            <StatusChip kind={chipKind(feeds[selected.layerId].state)} text={d.status[feeds[selected.layerId].state]} />
            <span className="hud-mono min-w-0 truncate text-[10px] text-slate-500" title={feedDetail(d, selected.layerId, feeds[selected.layerId])}>
              {feedDetail(d, selected.layerId, feeds[selected.layerId])}
            </span>
          </div>
          <button
            type="button"
            onClick={() => addToCase(selected)}
            disabled={selectedInCase}
            data-testid="osint-case-add"
            className="hud-mono mt-2 w-full rounded border border-cyan-400/30 px-2 py-1 text-[10px] uppercase tracking-wider text-cyan-200 hover:border-cyan-300/60 hover:text-white disabled:cursor-default disabled:border-white/10 disabled:text-slate-500"
          >
            {selectedInCase ? caseStrings.inCase : caseStrings.addToCase}
          </button>
        </div>
      ) : null}

      {searchSelection && !selected && !toolsOpen ? (
        <div className="glass-panel absolute bottom-16 right-3 z-20 w-[min(calc(100vw-7.5rem),18rem)] p-3 sm:right-6 sm:w-72" data-testid="osint-search-selection">
          <div className="flex items-start justify-between gap-2">
            <p className="hud-mono text-[9px] uppercase tracking-[0.18em] text-cyan-300">{d.selectionTitle}</p>
            <button type="button" onClick={clearSearchSelection} aria-label={d.close} className="text-xs text-slate-400 hover:text-white">✕</button>
          </div>
          <p className="mt-2 text-sm font-semibold text-white">{searchSelection.name}</p>
          <p className="mt-1 text-[11px] leading-5 text-slate-300">{searchSelection.detail}</p>
          <p className="hud-mono mt-2 truncate text-[10px] text-slate-500">
            {search.category[searchCategory(searchSelection.category)]} · {searchSelection.lat.toFixed(4)}, {searchSelection.lng.toFixed(4)}
          </p>
        </div>
      ) : null}

      {cameraTarget ? (
        <CameraViewer
          target={cameraTarget}
          strings={ui.camera}
          onClose={() => setCameraTarget(null)}
        />
      ) : null}

      {/* Optional live intel ticker: toggle from Tools and details. */}
      {tickerOpen ? (
        <div className="osint-ticker pointer-events-auto absolute bottom-0 left-0 right-0 z-10 h-7 overflow-hidden border-t border-white/10 bg-[#04040A]/80" data-testid="osint-ticker" aria-label={d.feedTitle}>
          <div className="osint-ticker-track hud-mono flex h-full w-max items-center whitespace-nowrap text-[10px] text-slate-400">
            {[0, 1].map((copy) => (
              <span key={copy} className="flex shrink-0 items-center">
                <span className="mx-4 flex items-center gap-2">
                  <span className="text-cyan-300" aria-hidden="true">◆</span>
                  <span className="text-slate-300">{d.feedTitle}</span>
                  <span className="truncate text-slate-500">{feed[0]?.text ?? d.feedHint}</span>
                </span>
                {LAYERS.filter((layer) => ["live", "degraded", "snapshot"].includes(feeds[layer.id].state)).map((layer) => (
                  <span key={`${copy}-${layer.id}`} className="mx-4 flex items-center gap-2">
                    <span style={{ color: layer.color }} aria-hidden="true">◆</span>
                    <span className="text-slate-300">{d.layerNames[layer.id]}</span>
                    <span>{counts[layer.id]} {d.entities}</span>
                    <span className="text-slate-600">•</span>
                    <span className="truncate text-slate-500">{feedDetail(d, layer.id, feeds[layer.id]).slice(0, 110)}</span>
                  </span>
                ))}
              </span>
            ))}
          </div>
        </div>
      ) : null}

      <LoadingOverlay state={loaderState} strings={d.loading} />

      <AboutPanel
        open={aboutOpen}
        onClose={() => setAboutOpen(false)}
        strings={about}
        globe={d}
        locale={locale}
        layerIds={LAYER_IDS}
        feeds={feeds}
        health={health}
        snapshot={snapshotMeta}
        focus={aboutFocus}
      />

      <InvestigationPanel
        open={caseOpen}
        onClose={() => setCaseOpen(false)}
        strings={caseStrings}
        globe={d}
        items={caseItems}
        title={caseTitle}
        notes={caseNotes}
        onTitleChange={setCaseTitle}
        onNotesChange={setCaseNotes}
        onRemove={removeFromCase}
        onClear={clearCase}
        onExport={exportCase}
      />
    </div>
  );
}
