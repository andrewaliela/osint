import { getCached } from "../feed-cache";
import { collection, numeric, payloadFrom, pointFeature, validLngLat, type FeedFeature, type FeedPayload } from "../feed-contract";
import { fetchJson, fetchText } from "../feed-http";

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

/** FIRMS quota is 5,000 transactions / 10 min per MAP_KEY. The cache is the
 *  point of this feed: 30 min TTL, single-flight refresh and serve-stale. */
const TTL_MS = 30 * 60_000;
const STATUS_TTL_MS = 5 * 60_000;
/** `days=1` means the current UTC day and is nearly empty just after 00:00Z. */
const AREA_DAYS = 2;
/** Independent VIIRS instruments; no cross-source deduplication. */
const AREA_SOURCES = ["VIIRS_NOAA20_NRT", "VIIRS_NOAA21_NRT", "VIIRS_SNPP_NRT"] as const;
/** Area of interest for the keyed API: west, south, east, north. */
const AREA_BBOX = "-20,-35,55,20";
const WINDOW_MS = 24 * 60 * 60_000;
/** Absorbs upstream/local clock skew without claiming future detections. */
const FORWARD_SLACK_MS = 2 * 60 * 60_000;
const MAX_POINTS = 2000;
const SOURCE_PREFIX = "NASA FIRMS / EOSDIS active fire, trailing 24h";

type Quota = { used: number; limit: number } | null;
let quotaCache: { at: number; value: Quota } | null = null;
let quotaInflight: Promise<Quota> | null = null;

function areaUrl(key: string, source: string): string {
  return `https://firms.modaps.eosdis.nasa.gov/api/area/csv/${encodeURIComponent(key)}/${source}/${AREA_BBOX}/${AREA_DAYS}`;
}

/** FIRMS `acq_time` is unpadded HHMM UTC ("45" = 00:45Z). Unparseable pairs
 *  return NaN so the row is dropped rather than assigned a guessed time. */
function acquisitionMs(date: string, time: string): number {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return NaN;
  const hhmm = time.trim();
  if (!/^\d{1,4}$/.test(hhmm)) return NaN;
  const padded = hhmm.padStart(4, "0");
  const hours = Number(padded.slice(0, 2));
  const minutes = Number(padded.slice(2, 4));
  if (hours > 23 || minutes > 59) return NaN;
  const month = Number(date.slice(5, 7));
  const day = Number(date.slice(8, 10));
  if (month < 1 || month > 12 || day < 1 || day > 31) return NaN;
  return Date.UTC(Number(date.slice(0, 4)), month - 1, day, hours, minutes);
}

/** Parse a FIRMS CSV, keeping only acquisitions in the trailing 24h window.
 *  The acquisition epoch is carried in the feature id so cached features can
 *  be re-checked at serve time without adding non-contract properties. */
function parseFirmsCsv(csv: string, nowMs: number): FeedFeature[] {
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
  const earliest = nowMs - WINDOW_MS;
  const latest = nowMs + FORWARD_SLACK_MS;
  const features: FeedFeature[] = [];
  for (let i = 1; i < lines.length && features.length < MAX_POINTS; i++) {
    const row = lines[i].split(",");
    const lng = numeric(row[lngI]);
    const lat = numeric(row[latI]);
    if (lng === null || lat === null || !validLngLat(lng, lat)) continue;
    const date = dateI >= 0 ? row[dateI] : "";
    const time = timeI >= 0 ? row[timeI] : "";
    const acquired = acquisitionMs(date, time);
    if (!Number.isFinite(acquired) || acquired < earliest || acquired > latest) continue;
    const sat = satI >= 0 ? row[satI] : "FIRMS sensor";
    const conf = confI >= 0 ? row[confI] : "n/a";
    const frp = frpI >= 0 ? row[frpI] : "n/a";
    const id = `fire-${acquired}-${lng.toFixed(3)}-${lat.toFixed(3)}`;
    features.push(
      pointFeature(
        id,
        `FIRMS hotspot · ${sat}`,
        `${date} ${time.padStart(4, "0")}Z · FRP ${frp} MW · confidence ${conf} · NASA FIRMS/EOSDIS`,
        lng,
        lat,
        "fires",
      ),
    );
  }
  return features;
}

/** Append without spread: a full VIIRS pull can exceed V8's argument limit. */
function appendCapped(target: FeedFeature[], batch: FeedFeature[]): void {
  for (const feature of batch) {
    if (target.length >= MAX_POINTS) return;
    target.push(feature);
  }
}

/** Re-check a cached feature's embedded acquisition time at serve time. */
function withinTrailingDay(feature: FeedFeature, nowMs: number): boolean {
  const match = /^fire-(\d{13})-/.exec(feature.properties.id);
  const acquired = match ? Number(match[1]) : NaN;
  return Number.isFinite(acquired) && acquired >= nowMs - WINDOW_MS && acquired <= nowMs + FORWARD_SLACK_MS;
}

/** Best-effort MAP_KEY transaction counters (5 min cache). Never logs the key
 *  or the key-bearing URL; failures are simply reported as unavailable. */
async function mapkeyQuota(key: string): Promise<Quota> {
  const now = Date.now();
  if (quotaCache && now - quotaCache.at < STATUS_TTL_MS) return quotaCache.value;
  if (!quotaInflight) {
    quotaInflight = (async () => {
      try {
        const status = await fetchJson<{ current_transactions?: unknown; transaction_limit?: unknown }>(
          `https://firms.modaps.eosdis.nasa.gov/mapserver/mapkey_status/?MAP_KEY=${encodeURIComponent(key)}`,
          { timeoutMs: 10_000, maxBytes: 64 * 1024 },
        );
        const used = numeric(status.current_transactions);
        const limit = numeric(status.transaction_limit);
        return used !== null && limit !== null ? { used, limit } : null;
      } catch {
        return null;
      }
    })()
      .then((value) => {
        quotaCache = { at: Date.now(), value };
        return value;
      })
      .finally(() => {
        quotaInflight = null;
      });
  }
  return quotaInflight;
}

export async function firesFeed(): Promise<FeedPayload> {
  const value = await getCached("fires", TTL_MS, async () => {
    const key = process.env.FIRMS_MAP_KEY?.trim();
    const now = Date.now();
    const features: FeedFeature[] = [];
    const okSources: string[] = [];
    const failedSources: string[] = [];
    let label: string = SENSOR_CSVS[0].label;
    let usingFallback = false;

    if (key) {
      // Sequential on purpose: all sources share one MAP_KEY quota.
      for (const source of AREA_SOURCES) {
        try {
          const csv = await fetchText(areaUrl(key, source), {
            timeoutMs: 45_000,
            maxBytes: 16 * 1024 * 1024,
            accept: "text/csv",
          });
          const batch = parseFirmsCsv(csv, now);
          if (batch.length === 0) {
            failedSources.push(source);
            continue;
          }
          appendCapped(features, batch);
          okSources.push(`${source} (${batch.length})`);
        } catch {
          // No error text here: it could carry the key-bearing URL.
          failedSources.push(source);
        }
      }
    }

    if (features.length === 0) {
      usingFallback = true;
      for (const sensor of SENSOR_CSVS) {
        try {
          const csv = await fetchText(sensor.url, {
            timeoutMs: 35_000,
            maxBytes: 32 * 1024 * 1024,
            accept: "text/csv",
          });
          const batch = parseFirmsCsv(csv, now);
          if (batch.length === 0) {
            failedSources.push(sensor.label);
            continue;
          }
          appendCapped(features, batch);
          label = sensor.label;
          break;
        } catch {
          failedSources.push(sensor.label);
        }
      }
    }
    if (features.length === 0) throw new Error("No NASA FIRMS detections in the trailing 24h window");

    const quota = key ? await mapkeyQuota(key) : null;
    const chosenLabel = usingFallback ? label : `FIRMS area API: ${okSources.join(", ")}`;
    let reason = `Sensor: ${chosenLabel}. Showing ${features.length} real thermal anomalies acquired in the trailing 24h, capped at ${MAX_POINTS}. Credit NASA FIRMS / EOSDIS.`;
    if (quota) reason += ` FIRMS MAP_KEY transactions: ${quota.used}/${quota.limit} per 10 min.`;
    if (failedSources.length) reason += ` Unavailable sources: ${failedSources.join(", ")}.`;
    if (usingFallback) reason += " FIRMS area API was unavailable; keyless global CSV used instead.";

    return {
      features: collection(features),
      source: `${SOURCE_PREFIX} — ${chosenLabel}`,
      fetchedAt: new Date(now).toISOString(),
      state: failedSources.length || usingFallback ? ("degraded" as const) : ("live" as const),
      reason,
    };
  });

  // A stale cache must never present detections older than the trailing day as current.
  const current = value.features.features.filter((feature) => withinTrailingDay(feature, Date.now()));
  const reason =
    current.length === value.features.features.length
      ? value.reason
      : `${value.reason ? value.reason + " " : ""}Cached detections older than the trailing 24h window were hidden.`;
  return payloadFrom("fires", { ...value, features: collection(current), reason });
}
