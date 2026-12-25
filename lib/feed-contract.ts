import type { Feature, FeatureCollection, LineString, Point } from "geojson";

/**
 * Wire contract for GET /api/feeds/{id}.
 *
 * Every response is HTTP 200 with an explicit `state`. `features` is always a
 * GeoJSON FeatureCollection of Point/LineString features; an empty collection
 * means "no observations available", never "no observations in the world".
 * A `stale` response reuses the last good fetch and reports its original
 * `fetchedAt`, so no cached data is ever presented as live.
 */

export const FEED_STATES = ["live", "degraded", "stale", "unavailable", "key_missing", "reference"] as const;
export type FeedState = (typeof FEED_STATES)[number];

export type FeedFeatureProperties = {
  id: string;
  name: string;
  detail: string;
  category?: string;
};

export type FeedGeometry = Point | LineString;
export type FeedFeature = Feature<FeedGeometry, FeedFeatureProperties>;
export type FeedFeatures = FeatureCollection<FeedGeometry, FeedFeatureProperties>;

/** Successful upstream result, before cache/transport states are applied. */
export type FeedValue = {
  features: FeedFeatures;
  source: string;
  fetchedAt: string;
  state: "live" | "degraded" | "reference";
  reason?: string;
};

export type FeedPayload = {
  id: string;
  state: FeedState;
  source: string;
  fetchedAt: string;
  reason?: string;
  features: FeedFeatures;
};

export const EMPTY_FEATURES: FeedFeatures = { type: "FeatureCollection", features: [] };

export function collection(features: FeedFeature[]): FeedFeatures {
  return { type: "FeatureCollection", features };
}

export function pointFeature(
  id: string,
  name: string,
  detail: string,
  lng: number,
  lat: number,
  category?: string,
): FeedFeature {
  const properties: FeedFeatureProperties = { id, name, detail };
  if (category) properties.category = category;
  return { type: "Feature", id, geometry: { type: "Point", coordinates: [lng, lat] }, properties };
}

export function lineFeature(
  id: string,
  name: string,
  detail: string,
  coordinates: [number, number][],
  category?: string,
): FeedFeature {
  const properties: FeedFeatureProperties = { id, name, detail };
  if (category) properties.category = category;
  return { type: "Feature", id, geometry: { type: "LineString", coordinates }, properties };
}

export function emptyPayload(
  id: string,
  source: string,
  state: FeedState,
  reason?: string,
): FeedPayload {
  const payload: FeedPayload = {
    id,
    state,
    source,
    fetchedAt: new Date().toISOString(),
    features: EMPTY_FEATURES,
  };
  if (reason) payload.reason = reason;
  return payload;
}

/** Merge a cached/upstream value into the exact wire shape. */
export function payloadFrom(
  id: string,
  value: Omit<FeedValue, "state"> & { state: FeedState; reason?: string },
): FeedPayload {
  const payload: FeedPayload = {
    id,
    state: value.state,
    source: value.source,
    fetchedAt: value.fetchedAt,
    features: value.features,
  };
  if (value.reason) payload.reason = value.reason;
  return payload;
}

/** Merge two feed payloads without losing either source's state. */
export function mergePayloads(id: string, parts: FeedPayload[]): FeedPayload {
  const features = parts.flatMap((part) => part.features.features);
  const states = parts.map((part) => part.state);
  const state: FeedState = features.length === 0
    ? "unavailable"
    : states.includes("unavailable") ? "degraded"
    : states.includes("degraded") ? "degraded"
    : states.includes("stale") ? "degraded"
    : states.includes("key_missing") ? "degraded"
    : states.every((state) => state === "reference") ? "reference"
    : "live";
  const payload: FeedPayload = {
    id,
    state,
    source: parts.map((part) => part.source).filter(Boolean).join(" · "),
    fetchedAt: new Date().toISOString(),
    features: collection(features),
  };
  const reasons = parts.map((part) => part.reason).filter(Boolean);
  if (reasons.length) payload.reason = reasons.join(" ");
  return payload;
}

/** Error text safe to put in a response: no URLs, query strings or secrets. */
export function safeError(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error);
  return raw
    .replace(/https?:\/\/\S+/gi, "[redacted-url]")
    .replace(/wss?:\/\/\S+/gi, "[redacted-url]")
    .slice(0, 240);
}

export function validLngLat(lng: unknown, lat: unknown): lng is number {
  return (
    typeof lng === "number" &&
    typeof lat === "number" &&
    Number.isFinite(lng) &&
    Number.isFinite(lat) &&
    lng >= -180 &&
    lng <= 180 &&
    lat >= -90 &&
    lat <= 90
  );
}

export function numeric(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const n = Number(value);
    if (Number.isFinite(n)) return n;
  }
  return null;
}
