import type { Feature, Point } from "geojson";
import { getCached } from "../feed-cache";
import {
  collection,
  numeric,
  payloadFrom,
  pointFeature,
  safeError,
  validLngLat,
  type FeedFeature,
  type FeedFeatureProperties,
  type FeedPayload,
} from "../feed-contract";
import { fetchJson } from "../feed-http";

const TTL_MS = 15 * 60_000;
const TFL_URL = "https://api.tfl.gov.uk/Place/Type/JamCam";
const AUSTIN_URL = "https://data.austintexas.gov/api/views/b4k4-adkb/rows.json?accessType=DOWNLOAD";
const CALTRANS_DISTRICTS = [3, 4, 7, 8, 10, 11, 12];
const MAX_PER_SOURCE = 300;
const TFL_ATTRIBUTION = "Powered by TfL Open Data. Contains OS data © Crown copyright and database rights";
const SOURCE = `Public camera catalogues — ${TFL_ATTRIBUTION}; City of Austin; Caltrans District CCTV`;

/**
 * Hosts that actually appear as camera frame/stream origins in the three
 * inspected catalogues (TfL JamCam Place, Austin Socrata b4k4-adkb, Caltrans
 * district CCTV status). `/api/cctv/frame` uses this exact set as its SSRF
 * allowlist; never widen it without inspecting a real catalogue value.
 */
export const CCTV_MEDIA_HOSTS = [
  "api.tfl.gov.uk", // catalogue only
  "s3-eu-west-1.amazonaws.com", // TfL JamCam JPEG frames
  "data.austintexas.gov", // catalogue only
  "cctv.austinmobility.io", // Austin JPEG frames
  "cwwp2.dot.ca.gov", // Caltrans JPEG frames
  "wzmedia.dot.ca.gov", // Caltrans HLS playlists/segments
] as const;

export type CctvMediaType = "image" | "mjpeg" | "hls";
type CctvProperties = FeedFeatureProperties & { mediaUrl: string | null; mediaType: CctvMediaType };
type CctvFeature = Feature<Point, CctvProperties>;
type Media = { url: string; type: CctvMediaType };

type TfLPlace = {
  id?: unknown;
  commonName?: unknown;
  lat?: unknown;
  lon?: unknown;
  additionalProperties?: Array<{ key?: unknown; value?: unknown } | null>;
};
type Austin = {
  meta?: { view?: { columns?: Array<{ fieldName?: unknown }> } };
  data?: unknown[][];
};
type Caltrans = {
  data?: Array<{
    cctv?: {
      index?: unknown;
      inService?: unknown;
      location?: { locationName?: unknown; nearbyPlace?: unknown; latitude?: unknown; longitude?: unknown; route?: unknown; county?: unknown };
      imageData?: {
        stream_url?: unknown;
        feed_url?: unknown;
        streamingVideoURL?: unknown;
        static?: { currentImageURL?: unknown };
      };
    };
  }>;
};

/** Derive the media class from the URL itself; unknown shapes are unusable. */
function mediaTypeFromUrl(url: string): CctvMediaType | null {
  let path: string;
  try {
    path = new URL(url).pathname.toLowerCase();
  } catch {
    return null;
  }
  if (path.endsWith(".m3u8")) return "hls";
  if (/\.(jpe?g|png|webp|gif|bmp)$/.test(path)) return "image";
  if (path.includes("mjpeg")) return "mjpeg";
  return null;
}

/** Only real, allowlisted HTTPS camera URLs are ever emitted to the browser. */
function safeMediaUrl(value: unknown): string | null {
  if (typeof value !== "string" || value.length === 0 || value.length > 2048) return null;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || (url.port && url.port !== "443")) return null;
  if (url.username || url.password) return null;
  if (!(CCTV_MEDIA_HOSTS as readonly string[]).includes(url.hostname.toLowerCase())) return null;
  if (!mediaTypeFromUrl(url.toString())) return null;
  return url.toString();
}

function mediaFrom(url: unknown): Media | null {
  const parsed = safeMediaUrl(url);
  if (!parsed) return null;
  return { url: parsed, type: mediaTypeFromUrl(parsed) ?? "image" };
}

/** Literal stream/feed fields take precedence wherever a catalogue provides them. */
function declaredMedia(record: Record<string, unknown>): Media | null {
  for (const key of ["stream_url", "feed_url", "streamUrl", "feedUrl", "streamingVideoURL"]) {
    const media = mediaFrom(record[key]);
    if (media) return media;
  }
  return null;
}

function withMedia(feature: FeedFeature, media: Media | null, fallbackType: CctvMediaType): CctvFeature {
  return {
    ...feature,
    // pointFeature() always builds a Point despite its wider FeedGeometry type.
    geometry: feature.geometry as Point,
    properties: {
      ...feature.properties,
      // null is deliberate when a camera is unavailable or has no usable URL.
      // mediaType still names the source's frame/stream class for schema stability.
      mediaUrl: media?.url ?? null,
      mediaType: media?.type ?? fallbackType,
    },
  };
}

function tflMedia(place: TfLPlace): Media | null {
  const record: Record<string, unknown> = {};
  for (const prop of place.additionalProperties ?? []) {
    if (typeof prop?.key === "string") record[prop.key] = prop.value;
  }
  if (record.available === "false") return null; // catalogue says the camera is down
  return declaredMedia(record) ?? mediaFrom(record.imageUrl);
}

function austinMedia(record: Record<string, unknown>): Media | null {
  if (record.camera_status !== "TURNED_ON") return null; // DESIRED/REMOVED/VOID are not usable
  return declaredMedia(record) ?? mediaFrom(record.screenshot_address ?? record.published_screenshots);
}

function caltransMedia(cctv: NonNullable<Caltrans["data"]>[number]["cctv"]): Media | null {
  if (!cctv || cctv.inService !== "true") return null;
  // streamingVideoURL is the catalogue's explicit live stream field and takes
  // precedence, as do any literal stream_url/feed_url fields. The periodically
  // refreshed currentImageURL is the fallback when no stream is published.
  return declaredMedia(cctv.imageData ?? {}) ?? mediaFrom(cctv.imageData?.static?.currentImageURL);
}

function tflFeatures(places: TfLPlace[]): CctvFeature[] {
  const out: CctvFeature[] = [];
  for (const place of places.slice(0, MAX_PER_SOURCE)) {
    const lng = numeric(place.lon);
    const lat = numeric(place.lat);
    if (lng === null || lat === null || !validLngLat(lng, lat)) continue;
    const id = typeof place.id === "string" ? place.id : `tfl-${out.length}`;
    const name = typeof place.commonName === "string" ? place.commonName : "TfL JamCam";
    out.push(
      withMedia(
        pointFeature(`cctv-tfl-${id}`, name, `TfL JamCam catalogue · ${TFL_ATTRIBUTION} · camera orientation not published`, lng, lat, "cctv"),
        tflMedia(place),
        "image",
      ),
    );
  }
  return out;
}

function austinFeatures(data: Austin): CctvFeature[] {
  const columns = (data.meta?.view?.columns ?? []).map((c) => (typeof c.fieldName === "string" ? c.fieldName : ""));
  const locI = columns.indexOf("location");
  const nameI = columns.indexOf("location_name");
  const idI = columns.indexOf("camera_id");
  if (locI < 0) return [];
  const out: CctvFeature[] = [];
  for (const row of data.data ?? []) {
    if (out.length >= MAX_PER_SOURCE) break;
    const wkt = typeof row[locI] === "string" ? row[locI] : "";
    const match = wkt.match(/POINT\s*\(\s*(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)\s*\)/i);
    if (!match) continue;
    const lng = Number(match[1]);
    const lat = Number(match[2]);
    if (!validLngLat(lng, lat)) continue;
    const name = typeof row[nameI] === "string" ? row[nameI] : "Austin traffic camera";
    const id = typeof row[idI] === "string" ? row[idI] : `austin-${out.length}`;
    const record: Record<string, unknown> = {};
    columns.forEach((column, index) => {
      if (column) record[column] = row[index];
    });
    out.push(
      withMedia(
        pointFeature(`cctv-austin-${id}`, name, "City of Austin traffic camera catalogue (Socrata) · camera orientation not published", lng, lat, "cctv"),
        austinMedia(record),
        "image",
      ),
    );
  }
  return out;
}

function caltransFeatures(data: Caltrans): CctvFeature[] {
  const out: CctvFeature[] = [];
  for (const item of data.data ?? []) {
    if (out.length >= MAX_PER_SOURCE) break;
    const cctv = item.cctv;
    const loc = cctv?.location;
    const lng = numeric(loc?.longitude);
    const lat = numeric(loc?.latitude);
    if (lng === null || lat === null || !validLngLat(lng, lat)) continue;
    const id = typeof cctv?.index === "string" ? cctv.index : `caltrans-${out.length}`;
    const name = typeof loc?.locationName === "string" ? loc.locationName : "Caltrans CCTV";
    const area = typeof loc?.nearbyPlace === "string" ? loc.nearbyPlace : "California";
    out.push(
      withMedia(
        pointFeature(`cctv-caltrans-${id}`, name, `Caltrans district camera catalogue · ${area} · camera orientation not published`, lng, lat, "cctv"),
        caltransMedia(cctv),
        "hls",
      ),
    );
  }
  return out;
}

export async function cctvFeed(): Promise<FeedPayload> {
  const value = await getCached("cctv", TTL_MS, async () => {
    // TFL_APP_KEY is server-only and raises the JamCam catalogue quota.
    // TFL_APP_KEY_SECONDARY is intentionally NOT read by this code: it is
    // operator-managed config reserved for key rotation only. Never add it to
    // a request, response, log or proxied frame URL.
    const tflUrl = process.env.TFL_APP_KEY ? `${TFL_URL}?app_key=${encodeURIComponent(process.env.TFL_APP_KEY)}` : TFL_URL;
    const results = await Promise.allSettled([
      fetchJson<TfLPlace[]>(tflUrl, { timeoutMs: 25_000, maxBytes: 4 * 1024 * 1024 }),
      fetchJson<Austin>(AUSTIN_URL, { timeoutMs: 35_000, maxBytes: 12 * 1024 * 1024 }),
      ...CALTRANS_DISTRICTS.map((d) =>
        fetchJson<Caltrans>(`https://cwwp2.dot.ca.gov/data/d${d}/cctv/cctvStatusD${String(d).padStart(2, "0")}.json`, {
          timeoutMs: 25_000,
          maxBytes: 5 * 1024 * 1024,
        }),
      ),
    ]);

    const features: CctvFeature[] = [];
    const failures: string[] = [];
    const tfl = results[0];
    if (tfl.status === "fulfilled") features.push(...tflFeatures(tfl.value));
    else failures.push(`TfL: ${safeError(tfl.reason)}`);
    const austin = results[1];
    if (austin.status === "fulfilled") features.push(...austinFeatures(austin.value));
    else failures.push(`Austin: ${safeError(austin.reason)}`);
    for (let i = 2; i < results.length; i++) {
      const result = results[i] as PromiseSettledResult<Caltrans>;
      if (result.status === "fulfilled") features.push(...caltransFeatures(result.value));
      else failures.push(`Caltrans d${CALTRANS_DISTRICTS[i - 2]}: ${safeError(result.reason)}`);
    }
    if (features.length === 0) throw new Error(`No public camera positions available (${failures.join("; ")})`);

    const result: {
      features: ReturnType<typeof collection>;
      source: string;
      fetchedAt: string;
      state: "live" | "degraded";
      reason?: string;
    } = {
      features: collection(features),
      source: SOURCE,
      fetchedAt: new Date().toISOString(),
      state: features.length > 0 ? "live" : "degraded",
    };
    if (failures.length) result.reason = `Some catalogues failed: ${failures.join("; ")}.`;
    result.reason = `${result.reason ? result.reason + " " : ""}Camera poses are unknown; points are catalogue locations only.`;
    return result;
  });
  return payloadFrom("cctv", value);
}
