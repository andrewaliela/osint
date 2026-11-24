import { getCached } from "../feed-cache";
import { collection, numeric, payloadFrom, pointFeature, safeError, validLngLat, type FeedFeature, type FeedPayload } from "../feed-contract";
import { fetchJson } from "../feed-http";

const TTL_MS = 15 * 60_000;
const TFL_URL = "https://api.tfl.gov.uk/Place/Type/JamCam";
const AUSTIN_URL = "https://data.austintexas.gov/api/views/b4k4-adkb/rows.json?accessType=DOWNLOAD";
const CALTRANS_DISTRICTS = [3, 4, 7, 8, 10, 11, 12];
const MAX_PER_SOURCE = 300;
const TFL_ATTRIBUTION = "Powered by TfL Open Data. Contains OS data © Crown copyright and database rights";
const SOURCE = `Public camera catalogues — ${TFL_ATTRIBUTION}; City of Austin; Caltrans District CCTV`;

type TfLPlace = { id?: unknown; commonName?: unknown; lat?: unknown; lon?: unknown };
type Austin = {
  meta?: { view?: { columns?: Array<{ fieldName?: unknown }> } };
  data?: unknown[][];
};
type Caltrans = {
  data?: Array<{
    cctv?: {
      index?: unknown;
      location?: { locationName?: unknown; nearbyPlace?: unknown; latitude?: unknown; longitude?: unknown; route?: unknown; county?: unknown };
    };
  }>;
};

function tflFeatures(places: TfLPlace[]): FeedFeature[] {
  const out: FeedFeature[] = [];
  for (const place of places.slice(0, MAX_PER_SOURCE)) {
    const lng = numeric(place.lon);
    const lat = numeric(place.lat);
    if (lng === null || lat === null || !validLngLat(lng, lat)) continue;
    const id = typeof place.id === "string" ? place.id : `tfl-${out.length}`;
    const name = typeof place.commonName === "string" ? place.commonName : "TfL JamCam";
    out.push(pointFeature(`cctv-tfl-${id}`, name, `TfL JamCam catalogue · ${TFL_ATTRIBUTION} · camera orientation not published`, lng, lat, "cctv"));
  }
  return out;
}

function austinFeatures(data: Austin): FeedFeature[] {
  const columns = (data.meta?.view?.columns ?? []).map((c) => (typeof c.fieldName === "string" ? c.fieldName : ""));
  const locI = columns.indexOf("location");
  const nameI = columns.indexOf("location_name");
  const idI = columns.indexOf("camera_id");
  if (locI < 0) return [];
  const out: FeedFeature[] = [];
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
    out.push(pointFeature(`cctv-austin-${id}`, name, "City of Austin traffic camera catalogue (Socrata) · camera orientation not published", lng, lat, "cctv"));
  }
  return out;
}

function caltransFeatures(data: Caltrans): FeedFeature[] {
  const out: FeedFeature[] = [];
  for (const item of data.data ?? []) {
    if (out.length >= MAX_PER_SOURCE) break;
    const loc = item.cctv?.location;
    const lng = numeric(loc?.longitude);
    const lat = numeric(loc?.latitude);
    if (lng === null || lat === null || !validLngLat(lng, lat)) continue;
    const id = typeof item.cctv?.index === "string" ? item.cctv.index : `caltrans-${out.length}`;
    const name = typeof loc?.locationName === "string" ? loc.locationName : "Caltrans CCTV";
    const area = typeof loc?.nearbyPlace === "string" ? loc.nearbyPlace : "California";
    out.push(pointFeature(`cctv-caltrans-${id}`, name, `Caltrans district camera catalogue · ${area} · camera orientation not published`, lng, lat, "cctv"));
  }
  return out;
}

export async function cctvFeed(): Promise<FeedPayload> {
  const value = await getCached("cctv", TTL_MS, async () => {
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

    const features: FeedFeature[] = [];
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
      state: failures.length ? "degraded" : "live",
    };
    if (failures.length) result.reason = `Some catalogues failed: ${failures.join("; ")}.`;
    result.reason = `${result.reason ? result.reason + " " : ""}Camera poses are unknown; points are catalogue locations only.`;
    return result;
  });
  return payloadFrom("cctv", value);
}
