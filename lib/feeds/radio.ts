import { getCached } from "../feed-cache";
import { collection, numeric, payloadFrom, pointFeature, safeError, validLngLat, type FeedFeature, type FeedPayload } from "../feed-contract";
import { fetchJson, isAllowedHost } from "../feed-http";

const DIRECTORY_URL = "https://all.api.radio-browser.info/json/servers";
const TTL_MS = 45 * 60_000;
const MAX_STATIONS = 300;
const SOURCE = "Radio Browser directory — station locations (PDDL; credit Radio Browser)";

type Server = { name?: unknown };
type Station = {
  stationuuid?: unknown;
  name?: unknown;
  country?: unknown;
  geo_lat?: unknown;
  geo_long?: unknown;
};

export async function radioFeed(): Promise<FeedPayload> {
  const value = await getCached("radio", TTL_MS, async () => {
    const servers = await fetchJson<Server[]>(DIRECTORY_URL, { timeoutMs: 20_000, maxBytes: 512 * 1024 });
    const hosts = [...new Set(servers.map((s) => (typeof s.name === "string" ? s.name.toLowerCase() : "")))]
      .filter((host) => isAllowedHost(`https://${host}/json/stations`));
    if (hosts.length === 0) throw new Error("Radio Browser directory returned no allowed peers");

    let stations: Station[] = [];
    const failures: string[] = [];
    for (const host of hosts.slice(0, 3)) {
      try {
        stations = await fetchJson<Station[]>(`https://${host}/json/stations?hidebroken=true&limit=500`, {
          timeoutMs: 30_000,
          maxBytes: 8 * 1024 * 1024,
        });
        if (stations.length) break;
      } catch (error) {
        failures.push(`${host}: ${safeError(error)}`);
      }
    }
    if (stations.length === 0) throw new Error(`No Radio Browser station list available (${failures.join("; ")})`);

    const features: FeedFeature[] = [];
    for (const station of stations) {
      if (features.length >= MAX_STATIONS) break;
      const lng = numeric(station.geo_long);
      const lat = numeric(station.geo_lat);
      if (lng === null || lat === null || !validLngLat(lng, lat)) continue;
      const id = typeof station.stationuuid === "string" ? station.stationuuid : `radio-${features.length}`;
      const name = typeof station.name === "string" ? station.name.trim() || "Radio station" : "Radio station";
      const country = typeof station.country === "string" ? station.country : "country n/a";
      features.push(
        pointFeature(`radio-${id}`, name, `Radio Browser station · ${country} · directory-provided coordinates`, lng, lat, "radio"),
      );
    }
    if (features.length === 0) throw new Error("Radio Browser stations had no usable coordinates");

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
      reason: `Showing ${features.length} geolocated stations from the Radio Browser directory (PDDL).`,
    };
    if (failures.length) result.reason += ` Peer failures: ${failures.join("; ")}.`;
    return result;
  });
  return payloadFrom("radio", value);
}
