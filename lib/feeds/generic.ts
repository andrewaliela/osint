import { getCached } from "../feed-cache";
import {
  collection,
  emptyPayload,
  numeric,
  payloadFrom,
  pointFeature,
  safeError,
  validLngLat,
  type FeedFeature,
  type FeedPayload,
} from "../feed-contract";
import { fetchJson, fetchText } from "../feed-http";

/**
 * Declarative adapter for public, read-only OSINT endpoints.
 *
 * Every source is fetched server-side through the SSRF-safe proxy, mapped to
 * real GeoJSON points, and cached independently. A failed source never poisons
 * the others: the aggregate reports `degraded` with the failed source names.
 * No source is fabricated, inferred or substituted.
 */
export type SourceSpec = {
  /** Stable id, also used as the cache key and feature-id prefix. */
  id: string;
  /** Provider label shown in the HUD and in each feature detail. */
  source: string;
  url: string;
  format?: "json" | "geojson" | "csv" | "rss" | "sparql";
  /** Dot path to the array of rows for JSON (e.g. "features" or "data.results"). */
  root?: string;
  /** Dot paths to fields on each row. */
  fields: {
    id?: string;
    name: string;
    detail?: string;
    lng: string;
    lat: string;
    category?: string;
  };
  /** Category assigned to normalized features (overrides a field path). */
  category?: string;
  /** Hard cap per source so one pathological feed cannot dominate the globe. */
  limit?: number;
  /** Cache TTL in milliseconds. */
  ttlMs?: number;
  /** Licence/attribution note kept in the feature detail. */
  licence: string;
  /** Optional extra headers (never log or echo their values). */
  headers?: Record<string, string>;
  /** Static fallback coordinates only when the provider publishes one global value. */
  fixed?: { lng: number; lat: number };
};

type Row = Record<string, unknown>;

function getPath(value: unknown, path?: string): unknown {
  if (!path) return undefined;
  let current: unknown = value;
  for (const part of path.split(".")) {
    if (current === null || typeof current !== "object") return undefined;
    const match = part.match(/^([^[\]]+)(?:\[(\d+)\])?$/);
    if (!match) return undefined;
    current = (current as Row)[match[1]];
    if (match[2] !== undefined) {
      if (!Array.isArray(current)) return undefined;
      current = current[Number(match[2])];
    }
  }
  return current;
}

function asText(value: unknown, fallback: string): string {
  if (typeof value === "string" && value.trim()) return value.trim().slice(0, 160);
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return fallback;
}

/** RFC-4180-ish CSV parser: quoted commas and escaped quotes stay in one cell. */
function parseCsv(text: string): Row[] {
  const rows: string[][] = [];
  let cell = "";
  let row: string[] = [];
  let quoted = false;
  const source = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  for (let i = 0; i < source.length; i++) {
    const ch = source[i];
    if (quoted) {
      if (ch === '"' && source[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") { row.push(cell.trim()); cell = ""; }
    else if (ch === "\n") { row.push(cell.trim()); rows.push(row); row = []; cell = ""; }
    else cell += ch;
  }
  if (cell || row.length) { row.push(cell.trim()); rows.push(row); }
  if (rows.length < 2) return [];
  const headers = rows[0];
  return rows.slice(1).map((cells) => Object.fromEntries(headers.map((h, i) => [h, cells[i]])));
}

/** Real coordinate centroid for Polygon/LineString geometry, never invented. */
export function centroid(coords: unknown): [number, number] | null {
  if (!Array.isArray(coords)) return null;
  const flatten = (value: unknown, out: number[][]): void => {
    if (!Array.isArray(value)) return;
    if (value.length >= 2 && typeof value[0] === "number" && typeof value[1] === "number") {
      out.push([value[0] as number, value[1] as number]);
      return;
    }
    for (const item of value) flatten(item, out);
  };
  const points: number[][] = [];
  flatten(coords, points);
  if (!points.length) return null;
  const sum = points.reduce((acc, [lng, lat]) => [acc[0] + lng, acc[1] + lat], [0, 0]);
  return [sum[0] / points.length, sum[1] / points.length];
}

function parseRss(text: string): Row[] {
  const items = text.match(/<item[\s\S]*?<\/item>/gi) ?? [];
  const tag = (block: string, name: string): string | undefined =>
    block.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${name}>`, "i"))?.[1]
      ?.replace(/<!\[CDATA\[|\]\]>/g, "")
      .trim();
  return items.map((item) => {
    const lat = tag(item, "geo:lat") ?? tag(item, "lat");
    const lng = tag(item, "geo:long") ?? tag(item, "geo:lon") ?? tag(item, "long") ?? tag(item, "lon");
    const point = tag(item, "georss:point");
    const pair = point?.trim().split(/\s+/);
    return {
      title: tag(item, "title"),
      description: tag(item, "description"),
      link: tag(item, "link"),
      date: tag(item, "pubDate"),
      lat: lat ?? pair?.[0],
      lng: lng ?? pair?.[1],
    } as Row;
  });
}

async function rowsFor(spec: SourceSpec): Promise<Row[]> {
  const limit = spec.limit ?? 200_000;
  if (spec.format === "rss") {
    const text = await fetchText(spec.url, { timeoutMs: 30_000, maxBytes: 8 * 1024 * 1024, headers: spec.headers });
    return parseRss(text).slice(0, limit);
  }
  if (spec.format === "csv") {
    const text = await fetchText(spec.url, { timeoutMs: 30_000, maxBytes: 32 * 1024 * 1024, accept: "text/csv", headers: spec.headers });
    return parseCsv(text).slice(0, limit);
  }
  const data = await fetchJson<unknown>(spec.url, { timeoutMs: 30_000, maxBytes: 48 * 1024 * 1024, headers: spec.headers });
  if (spec.format === "geojson") {
    const root = getPath(data, spec.root) ?? data;
    const features = (root as Row)?.features;
    if (!Array.isArray(features)) throw new Error("GeoJSON features array missing");
    return features.slice(0, limit) as Row[];
  }
  const rows = getPath(data, spec.root) ?? data;
  if (!Array.isArray(rows)) throw new Error("expected a JSON array of records");
  return (rows as Row[]).slice(0, limit);
}

function mapRow(spec: SourceSpec, row: Row, index: number): FeedFeature | null {
  const geometry = (row.geometry ?? getPath(row, "geometry")) as Row | undefined;
  const point = geometry?.type === "Point" && Array.isArray(geometry.coordinates)
    ? [geometry.coordinates[0], geometry.coordinates[1]]
    : centroid(geometry?.coordinates);
  const lngValue = numeric(getPath(row, spec.fields.lng) ?? point?.[0] ?? spec.fixed?.lng);
  const latValue = numeric(getPath(row, spec.fields.lat) ?? point?.[1] ?? spec.fixed?.lat);
  if (lngValue === null || latValue === null || !validLngLat(lngValue, latValue)) return null;
  const lng = lngValue;
  const lat = latValue;
  const name = asText(getPath(row, spec.fields.name), `${spec.source} ${index + 1}`);
  const detailParts = [spec.source];
  const rawDetail = spec.fields.detail ? getPath(row, spec.fields.detail) : undefined;
  if (rawDetail !== undefined) detailParts.push(asText(rawDetail, ""));
  detailParts.push(spec.licence);
  const id = asText(getPath(row, spec.fields.id), `${spec.id}-${index}`);
  const category = spec.category ?? asText(getPath(row, spec.fields.category), spec.id);
  return pointFeature(`${spec.id}:${id}`, name, detailParts.filter(Boolean).join(" · "), lng, lat, category);
}

export async function feedFromSources(
  id: string,
  sources: SourceSpec[],
  aggregate: { source: string; category: string; ttlMs: number; maxFeatures: number },
): Promise<FeedPayload> {
  const results = await Promise.allSettled(
    sources.map((spec) =>
      getCached(`source:${spec.id}`, spec.ttlMs ?? aggregate.ttlMs, async () => {
        const rows = await rowsFor(spec);
        const features: FeedFeature[] = [];
        for (const [index, row] of rows.entries()) {
          const feature = mapRow(spec, row, index);
          if (feature) features.push(feature);
        }
        if (features.length === 0) throw new Error("no geolocated records");
        return {
          features,
          fetchedAt: new Date().toISOString(),
          source: spec.source,
        };
      }),
    ),
  );

  const features: FeedFeature[] = [];
  const failures: string[] = [];
  const contributing: string[] = [];
  results.forEach((result, index) => {
    const spec = sources[index];
    if (result.status === "fulfilled") {
      contributing.push(spec.source);
      for (const feature of result.value.features) {
        if (features.length >= aggregate.maxFeatures) break;
        features.push(feature);
      }
    } else {
      failures.push(`${spec.source}: ${safeError(result.reason)}`);
    }
  });

  if (features.length === 0) {
    return emptyPayload(id, aggregate.source, "unavailable", failures.join(" "));
  }

  const state = failures.length ? "degraded" : "live";
  const reason = failures.length
    ? `${failures.length} of ${sources.length} sources unavailable: ${failures.slice(0, 6).join(" ")}`
    : `${contributing.length} source(s) contributed real observations.`;
  return payloadFrom(id, {
    state,
    source: aggregate.source,
    fetchedAt: new Date().toISOString(),
    reason,
    features: collection(features),
  });
}
