import { getCached } from "../feed-cache";
import { collection, numeric, payloadFrom, pointFeature, validLngLat, type FeedFeature, type FeedPayload } from "../feed-contract";
import { fetchText } from "../feed-http";

/** Keyless NASA FIRMS global 24-hour CSVs. Suomi NPP is preferred; the other
 *  sensors are tried when it is empty (which happens during data outages). */
const SENSOR_CSVS = [
  {
    label: "Suomi NPP VIIRS C2",
    url: "https://firms.modaps.eosdis.nasa.gov/data/active_fire/suomi-npp-viirs-c2/csv/SUOMI_VIIRS_C2_Global_24h.csv",
  },
  {
    label: "NOAA-20 VIIRS C2",
    url: "https://firms.modaps.eosdis.nasa.gov/data/active_fire/noaa-20-viirs-c2/csv/J1_VIIRS_C2_Global_24h.csv",
  },
  {
    label: "MODIS C6.1",
    url: "https://firms.modaps.eosdis.nasa.gov/data/active_fire/modis-c6.1/csv/MODIS_C6_1_Global_24h.csv",
  },
] as const;
const TTL_MS = 10 * 60_000;
const MAX_POINTS = 2000;
const SOURCE_PREFIX = "NASA FIRMS / EOSDIS active fire, 24h";

function areaUrl(key: string): string {
  return `https://firms.modaps.eosdis.nasa.gov/api/area/csv/${encodeURIComponent(key)}/VIIRS_SNPP_NRT/-20,-35,55,20/1`;
}

function parseFirmsCsv(csv: string): FeedFeature[] {
  const lines = csv.split(/\r?\n/);
  if (lines.length < 2) return [];
  const header = lines[0].split(",").map((h) => h.trim().toLowerCase());
  const idx = (...names: string[]) => {
    for (const name of names) {
      const found = header.indexOf(name);
      if (found >= 0) return found;
    }
    return -1;
  };
  const latI = idx("latitude");
  const lngI = idx("longitude");
  if (latI < 0 || lngI < 0) return [];
  const dateI = idx("acq_date");
  const timeI = idx("acq_time");
  const satI = idx("satellite", "platform");
  const confI = idx("confidence");
  const frpI = idx("frp");
  const features: FeedFeature[] = [];
  for (let i = 1; i < lines.length && features.length < MAX_POINTS; i++) {
    const row = lines[i].split(",");
    const lng = numeric(row[lngI]);
    const lat = numeric(row[latI]);
    if (lng === null || lat === null || !validLngLat(lng, lat)) continue;
    const date = dateI >= 0 ? row[dateI] : "date n/a";
    const time = timeI >= 0 ? row[timeI] : "time n/a";
    const sat = satI >= 0 ? row[satI] : "FIRMS sensor";
    const conf = confI >= 0 ? row[confI] : "n/a";
    const frp = frpI >= 0 ? row[frpI] : "n/a";
    const id = `fire-${i}-${date}-${lng.toFixed(3)}-${lat.toFixed(3)}`;
    features.push(
      pointFeature(
        id,
        `FIRMS hotspot · ${sat}`,
        `${date} ${time}Z · FRP ${frp} MW · confidence ${conf} · NASA FIRMS/EOSDIS`,
        lng,
        lat,
        "fires",
      ),
    );
  }
  return features;
}

export async function firesFeed(): Promise<FeedPayload> {
  const value = await getCached("fires", TTL_MS, async () => {
    const key = process.env.FIRMS_MAP_KEY;
    let csv = "";
    let label = key ? "FIRMS area API" : SENSOR_CSVS[0].label;
    let usingFallback = false;

    if (key) {
      try {
        csv = await fetchText(areaUrl(key), { timeoutMs: 30_000, maxBytes: 16 * 1024 * 1024, accept: "text/csv" });
      } catch {
        usingFallback = true;
      }
    }
    if (!csv) {
      for (const sensor of SENSOR_CSVS) {
        try {
          csv = await fetchText(sensor.url, { timeoutMs: 35_000, maxBytes: 32 * 1024 * 1024, accept: "text/csv" });
          label = sensor.label;
          if (parseFirmsCsv(csv).length > 0) break;
          csv = "";
        } catch {
          csv = "";
        }
      }
    }
    if (!csv) throw new Error("No NASA FIRMS keyless global CSV could be reached");
    const features = parseFirmsCsv(csv);
    if (features.length === 0) throw new Error("NASA FIRMS CSV contained no usable coordinates");

    const result: {
      features: ReturnType<typeof collection>;
      source: string;
      fetchedAt: string;
      state: "live" | "degraded";
      reason?: string;
    } = {
      features: collection(features),
      source: `${SOURCE_PREFIX} — ${label}`,
      fetchedAt: new Date().toISOString(),
      state: usingFallback ? "degraded" : "live",
      reason: `Sensor: ${label}. Showing ${features.length} real thermal anomalies, capped at ${MAX_POINTS}. Credit NASA FIRMS / EOSDIS.`,
    };
    if (usingFallback) result.reason += " FIRMS area API was unavailable; keyless global CSV used instead.";
    return result;
  });
  return payloadFrom("fires", value);
}
