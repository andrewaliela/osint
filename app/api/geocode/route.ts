import { fetchJson } from "@/lib/feed-http";
import { clientIp, rateLimit, rateLimited } from "@/lib/rate-limit";

// Geocoding is request-time; pages stay statically prerenderable.
export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 20;

/**
 * GET /api/geocode?q=<text>
 *
 * Server-side Nominatim search for the OSINT globe. The host is fixed in code,
 * so caller input can never steer the upstream request. Every failure returns
 * HTTP 200 with an empty `results` array and a short, generic `error` code ,
 * never an invented coordinate. The response always carries the OSM attribution.
 */

const ENDPOINT = "https://nominatim.openstreetmap.org/search";
const ATTRIBUTION = "© OpenStreetMap contributors";
const USER_AGENT =
  "OSINT-FRAMEWORK/1.0 (+https://osint.andrewaliela.com; an independent open-source intelligence project)";
const MAX_QUERY_LENGTH = 200;
const RESULT_LIMIT = 6;
const UPSTREAM_TIMEOUT_MS = 8_000;
const UPSTREAM_MAX_BYTES = 256 * 1024;
const CACHE_TTL_MS = 5 * 60 * 1000;
const CACHE_MAX_ENTRIES = 200;
// Nominatim's usage policy allows at most one request per second.
const MIN_REQUEST_INTERVAL_MS = 1_100;
const MAX_QUEUED_REQUESTS = 16;

export type GeocodeResult = {
  id: string;
  name: string;
  detail: string;
  lat: number;
  lng: number;
  category: string;
};

type GeocodePayload = {
  results: GeocodeResult[];
  attribution: string;
  error?: string;
};

type NominatimRow = {
  place_id?: number | string;
  osm_type?: string;
  osm_id?: number | string;
  lat?: string;
  lon?: string;
  // jsonv2 calls the OSM class "category"; "class" is the legacy JSON shape.
  category?: string;
  class?: string;
  type?: string;
  name?: string;
  display_name?: string;
  address?: Record<string, string | number | undefined>;
};

const BASE_HEADERS: Record<string, string> = {
  "X-Content-Type-Options": "nosniff",
  "Cache-Control": "no-store, max-age=0",
};

/** Nominatim is a single shared community service: one request/second, globally per instance. */
let nextAllowedAt = 0;
let queue: Promise<unknown> = Promise.resolve();
let queued = 0;

function enqueue<T>(task: () => Promise<T>): Promise<T> {
  if (queued >= MAX_QUEUED_REQUESTS) return Promise.reject(new Error("geocoder busy"));
  queued += 1;
  const run = queue.then(async () => {
    const wait = nextAllowedAt - Date.now();
    if (wait > 0) await new Promise<void>((resolve) => setTimeout(resolve, wait));
    nextAllowedAt = Date.now() + MIN_REQUEST_INTERVAL_MS;
    return task();
  });
  const settled = run.then(
    (value) => {
      queued -= 1;
      return value;
    },
    (error) => {
      queued -= 1;
      throw error;
    },
  );
  // The chain must never reject, or a single failure would break every later search.
  queue = settled.then(
    () => undefined,
    () => undefined,
  );
  return settled;
}

const LOCALES = new Set(["en", "sw", "fr", "es", "de", "ja", "pt"]);

/** Restrict the browser's Accept-Language to the site's seven locales, defaulting to English. */
function preferredLanguage(request: Request): string {
  const raw = request.headers.get("accept-language") ?? "";
  if (raw.length > 120) return "en";
  for (const part of raw.split(",")) {
    const tag = part.split(";")[0].trim().toLowerCase().split("-")[0];
    if (LOCALES.has(tag)) return tag;
  }
  return "en";
}

const cache = new Map<string, { expiresAt: number; results: GeocodeResult[] }>();
const inflight = new Map<string, Promise<GeocodeResult[]>>();

async function search(q: string, language: string): Promise<GeocodeResult[]> {
  const key = `${language}:${q.toLowerCase()}`;
  const hit = cache.get(key);
  if (hit) {
    if (hit.expiresAt > Date.now()) return hit.results;
    cache.delete(key);
  }
  const running = inflight.get(key);
  if (running) return running;

  const request = enqueue(() => {
    // Fixed host; URLSearchParams encodes all caller text. fetchJson enforces
    // HTTPS, the exact allowlist, no redirects, a timeout and a byte cap.
    const url = new URL(ENDPOINT);
    url.searchParams.set("format", "jsonv2");
    url.searchParams.set("q", q);
    url.searchParams.set("limit", String(RESULT_LIMIT));
    url.searchParams.set("addressdetails", "1");
    return fetchJson<NominatimRow[]>(url.toString(), {
      timeoutMs: UPSTREAM_TIMEOUT_MS,
      maxBytes: UPSTREAM_MAX_BYTES,
      headers: { "User-Agent": USER_AGENT, "Accept-Language": language },
    });
  }).then(normalize);

  const promise = request.then(
    (results) => {
      if (cache.size >= CACHE_MAX_ENTRIES) {
        const oldest = cache.keys().next().value;
        if (oldest !== undefined) cache.delete(oldest);
      }
      cache.set(key, { expiresAt: Date.now() + CACHE_TTL_MS, results });
      inflight.delete(key);
      return results;
    },
    (error) => {
      // Failures are deliberately not cached: the next search may succeed.
      inflight.delete(key);
      throw error;
    },
  );
  inflight.set(key, promise);
  return promise;
}

function cleanString(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const text = value.trim();
  return text || null;
}

function idPart(value: unknown): string | null {
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  if (typeof value === "string" && /^\d+$/.test(value.trim())) return value.trim();
  return null;
}

function unique(values: string[]): string[] {
  return values.filter((value, index) => values.indexOf(value) === index);
}

/** Collapse OSM class/type pairs into the small category set the globe renders. */
function categoryFor(row: NominatimRow): string {
  const category = (row.category ?? row.class ?? "").toLowerCase();
  const type = (row.type ?? "").toLowerCase();
  if (type === "airport" || type === "aerodrome" || category === "aeroway") return "airport";
  if (category === "boundary") return "region";
  if (category === "place") {
    if (type === "country") return "country";
    if (["state", "region", "province", "county", "district"].includes(type)) return "region";
    if (["city", "town", "village", "hamlet", "municipality", "suburb", "quarter"].includes(type)) return "city";
    return "place";
  }
  if (category === "highway" || category === "street") return "street";
  if (category === "building" || category === "address" || type === "house") return "address";
  if (
    [
      "amenity", "tourism", "shop", "leisure", "historic", "office", "railway",
      "natural", "man_made", "emergency", "healthcare", "craft",
    ].includes(category)
  ) {
    return "poi";
  }
  return "place";
}

function detailFor(row: NominatimRow, name: string, parts: string[]): string {
  const type = cleanString(row.type)?.replace(/_/g, " ") ?? "";
  const address = row.address && typeof row.address === "object" ? row.address : {};
  const fields = [address.city, address.town, address.village, address.county, address.state, address.region, address.country]
    .map(cleanString)
    .filter((value): value is string => value !== null && value.toLowerCase() !== name.toLowerCase());
  const context = unique(fields).slice(0, 3).join(", ") || unique(parts.slice(1)).slice(0, 3).join(", ");
  return [type, context].filter(Boolean).join(" · ") || parts.join(", ");
}

/** Only real upstream coordinates and identifiers are accepted; malformed rows are dropped. */
function normalize(rows: unknown): GeocodeResult[] {
  if (!Array.isArray(rows)) return [];
  const results: GeocodeResult[] = [];
  for (const row of rows.slice(0, RESULT_LIMIT)) {
    if (!row || typeof row !== "object") continue;
    const item = row as NominatimRow;
    const lat = Number.parseFloat(item.lat ?? "");
    const lng = Number.parseFloat(item.lon ?? "");
    if (!Number.isFinite(lat) || lat < -90 || lat > 90) continue;
    if (!Number.isFinite(lng) || lng < -180 || lng > 180) continue;

    const parts = (cleanString(item.display_name) ?? "")
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean);
    const name = cleanString(item.name) ?? parts[0];
    if (!name) continue;

    const osmType = cleanString(item.osm_type);
    const osmId = idPart(item.osm_id);
    const id =
      idPart(item.place_id) ??
      (osmType && /^[a-z]+$/.test(osmType) && osmId ? `${osmType}-${osmId}` : null) ??
      `${lat.toFixed(5)},${lng.toFixed(5)}`;

    results.push({
      id,
      name,
      detail: detailFor(item, name, parts),
      lat,
      lng,
      category: categoryFor(item),
    });
  }
  return results;
}

function payload(body: GeocodePayload): Response {
  return Response.json(body, { status: 200, headers: BASE_HEADERS });
}

function failure(error: string): Response {
  return payload({ results: [], attribution: ATTRIBUTION, error });
}

export async function GET(request: Request): Promise<Response> {
  const limit = rateLimit(`geocode:${clientIp(request)}`, 30, 60_000);
  if (!limit.allowed) return rateLimited(limit.retryAfter);
  let q: string;
  try {
    q = (new URL(request.url).searchParams.get("q") ?? "").trim();
  } catch {
    return failure("invalid_query");
  }
  if (!q || /[\u0000-\u001f\u007f]/.test(q)) return failure("invalid_query");
  if (q.length > MAX_QUERY_LENGTH) return failure("query_too_long");

  try {
    const results = await search(q, preferredLanguage(request));
    return payload({ results, attribution: ATTRIBUTION });
  } catch {
    // Never echo upstream URLs, query text or error details to the client.
    return failure("geocoder_unavailable");
  }
}
