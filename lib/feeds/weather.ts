import { getCached } from "../feed-cache";
import { collection, numeric, payloadFrom, pointFeature, safeError, validLngLat, type FeedFeature, type FeedPayload } from "../feed-contract";
import { fetchJson } from "../feed-http";

const EONET_URL = "https://eonet.gsfc.nasa.gov/api/v3/events?status=open&limit=100";
const KP_URL = "https://services.swpc.noaa.gov/json/planetary_k_index_1m.json";
const TTL_MS = 10 * 60_000;
const SOURCE = "NASA EONET v3 (open events) + NOAA SWPC planetary K-index (public domain)";

type Eonet = {
  events?: Array<{
    id?: unknown;
    title?: unknown;
    geometry?: Array<{ type?: unknown; coordinates?: unknown; date?: unknown }>;
    sources?: Array<{ url?: unknown }>;
  }>;
};

type KpRow = { time_tag?: unknown; kp_index?: unknown; estimated_kp?: unknown; kp?: unknown };

export async function weatherFeed(): Promise<FeedPayload> {
  const value = await getCached("weather", TTL_MS, async () => {
    const data = await fetchJson<Eonet>(EONET_URL, { timeoutMs: 25_000, maxBytes: 6 * 1024 * 1024 });
    const features: FeedFeature[] = [];
    for (const event of data.events ?? []) {
      const geometry = Array.isArray(event.geometry) ? event.geometry : [];
      // Use the most recent Point geometry. Areas/lines are skipped because
      // they cannot be represented honestly as a single observation point.
      const point = [...geometry].reverse().find((g) => g?.type === "Point" && Array.isArray(g.coordinates));
      const coords = point?.coordinates;
      if (!point || !Array.isArray(coords) || !validLngLat(coords[0], coords[1])) continue;
      const id = typeof event.id === "string" ? event.id : `eonet-${features.length}`;
      const title = typeof event.title === "string" ? event.title : "NASA EONET event";
      const when = typeof point.date === "string" ? point.date.slice(0, 16).replace("T", " ") + "Z" : "date n/a";
      const url = typeof event.sources?.[0]?.url === "string" ? event.sources[0].url : "NASA EONET";
      features.push(
        pointFeature(
          `eonet-${id}`,
          title,
          `NASA EONET open event · ${when} · ${url}`,
          coords[0],
          coords[1],
          "weather",
        ),
      );
    }
    if (features.length === 0) throw new Error("EONET returned no geolocated open events");

    let state: "live" | "degraded" = "live";
    let reason: string | undefined;
    try {
      const rows = await fetchJson<KpRow[]>(KP_URL, { timeoutMs: 20_000, maxBytes: 2 * 1024 * 1024 });
      const latest = rows.length ? rows[rows.length - 1] : null;
      const kp = latest ? numeric(latest.kp_index ?? latest.estimated_kp ?? latest.kp) : null;
      if (kp !== null) {
        const tag = typeof latest?.time_tag === "string" ? latest.time_tag.slice(0, 16).replace("T", " ") + "Z" : "time n/a";
        reason = `NOAA SWPC planetary Kp ${kp.toFixed(2)} at ${tag}. Kp has no geographic location; it is reported here, not plotted.`;
      } else {
        state = "degraded";
        reason = "NOAA SWPC K-index response contained no usable value.";
      }
    } catch (error) {
      state = "degraded";
      reason = `NOAA SWPC K-index unavailable: ${safeError(error)}`;
    }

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
      state,
    };
    if (reason) result.reason = reason;
    return result;
  });
  return payloadFrom("weather", value);
}
