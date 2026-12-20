import type { FeedPayload } from "./feed-contract";

/**
 * Viewport and zoom budgeting for public feed responses.
 *
 * The client sends the map's visible bounds and zoom with each request. The
 * server keeps only observations inside the view and applies a photograph-like
 * cap on large layers at low zoom, so a global view never ships tens of
 * thousands of markers that would be sub-pixel anyway. Subsets are real
 * observations from the feed payload, chosen deterministically and evenly
 * spaced; no record is invented, moved or altered.
 */

export type BBox = readonly [number, number, number, number]; // west, south, east, north

export type ViewWindow = {
  bbox?: BBox;
  zoom?: number;
};

export type ZoomCap = { maxZoom: number; max: number };

/** Bounded marker budget by zoom band. Higher zoom shows a narrower view. */
export const ZOOM_CAPS: readonly ZoomCap[] = [
  { maxZoom: 3, max: 500 },
  { maxZoom: 5, max: 2_000 },
  { maxZoom: 7, max: 6_000 },
  { maxZoom: 22, max: 15_000 },
];

export function zoomCapFor(zoom: number | undefined): number | null {
  if (zoom === undefined || !Number.isFinite(zoom)) return null;
  const clamped = Math.min(Math.max(zoom, 0), 22);
  return ZOOM_CAPS.find((cap) => clamped <= cap.maxZoom)?.max ?? null;
}

function numberIn(value: string | null): number | null {
  if (value === null || value.trim() === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

export function parseViewParams(params: URLSearchParams): ViewWindow {
  const view: ViewWindow = {};
  const rawBbox = params.get("bbox");
  if (rawBbox) {
    const parts = rawBbox.split(",");
    if (parts.length === 4) {
      const values = parts.map((part) => numberIn(part));
      if (values.every((value): value is number => value !== null)) {
        const [west, south, east, north] = values as [number, number, number, number];
        const lngValid = Math.abs(west) <= 360 && Math.abs(east) <= 360;
        const latValid = south >= -90 && north <= 90 && south <= north;
        if (lngValid && latValid) view.bbox = [west, south, east, north];
      }
    }
  }
  const rawZoom = numberIn(params.get("zoom"));
  if (rawZoom !== null && rawZoom >= 0 && rawZoom <= 22) view.zoom = rawZoom;
  return view;
}

function lngInRange(lng: number, west: number, east: number): boolean {
  const copies = [lng - 360, lng, lng + 360];
  if (west <= east) return copies.some((value) => value >= west && value <= east);
  // Antimeridian-crossing view: [west..180] union [-180..east].
  return copies.some((value) => value >= west || value <= east);
}

function pointInBbox(lng: number, lat: number, [west, south, east, north]: BBox): boolean {
  if (lat < south || lat > north) return false;
  return lngInRange(lng, west, east);
}

function lineIntersectsBbox(coordinates: unknown, bbox: BBox): boolean {
  if (!Array.isArray(coordinates) || coordinates.length < 2) return false;
  const [west, south, east, north] = bbox;
  let minLng = Infinity;
  let maxLng = -Infinity;
  let minLat = Infinity;
  let maxLat = -Infinity;
  for (const point of coordinates) {
    if (!Array.isArray(point) || point.length < 2) continue;
    const lng = Number(point[0]);
    const lat = Number(point[1]);
    if (!Number.isFinite(lng) || !Number.isFinite(lat)) continue;
    if (pointInBbox(lng, lat, bbox)) return true;
    if (lng < minLng) minLng = lng;
    if (lng > maxLng) maxLng = lng;
    if (lat < minLat) minLat = lat;
    if (lat > maxLat) maxLat = lat;
  }
  if (!Number.isFinite(minLng) || !Number.isFinite(minLat)) return false;
  if (maxLat < south || minLat > north) return false;
  for (const shift of [-360, 0, 360]) {
    const lo = minLng + shift;
    const hi = maxLng + shift;
    if (west <= east) {
      if (hi >= west && lo <= east) return true;
    } else if (hi >= west || lo <= east) {
      return true;
    }
  }
  return false;
}

function featureInBbox(feature: FeedPayload["features"]["features"][number], bbox: BBox): boolean {
  const geometry = feature.geometry;
  if (!geometry || !Array.isArray(geometry.coordinates)) return false;
  if (geometry.type === "Point") {
    const [lng, lat] = geometry.coordinates as [number, number];
    if (!Number.isFinite(lng) || !Number.isFinite(lat)) return false;
    return pointInBbox(lng, lat, bbox);
  }
  if (geometry.type === "LineString") return lineIntersectsBbox(geometry.coordinates, bbox);
  return false;
}

/** Deterministic evenly-spaced real subset, keeping the first and last records. */
function thin<T>(rows: readonly T[], max: number): T[] {
  if (rows.length <= max) return rows.slice();
  if (max <= 1) return [rows[0]];
  const out: T[] = [];
  const last = rows.length - 1;
  for (let i = 0; i < max; i += 1) {
    out.push(rows[Math.round((i * last) / (max - 1))]);
  }
  return out;
}

export function filterFeedToView(payload: FeedPayload, view: ViewWindow): FeedPayload {
  const cap = zoomCapFor(view.zoom);
  if (!view.bbox && cap === null) return payload;
  let rows = payload.features.features;
  if (view.bbox) rows = rows.filter((feature) => featureInBbox(feature, view.bbox as BBox));
  if (cap !== null) rows = thin(rows, cap);
  return {
    ...payload,
    features: { type: "FeatureCollection", features: rows },
  };
}
