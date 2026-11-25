import { getCached } from "../feed-cache";
import { collection, numeric, payloadFrom, pointFeature, safeError, validLngLat, type FeedFeature, type FeedPayload } from "../feed-contract";
import { fetchJson } from "../feed-http";

/** Nearest-centre queries to the keyless adsb.lol API; data is ODbL. */
const CENTRES = [
  { name: "Nairobi", lat: -1.3, lng: 36.8 }, { name: "Lagos", lat: 6.5, lng: 3.4 },
  { name: "Johannesburg", lat: -26, lng: 28 }, { name: "Cairo", lat: 30, lng: 31 },
  { name: "Kinshasa", lat: -4.3, lng: 15.3 }, { name: "Addis Ababa", lat: 9, lng: 38.7 },
  { name: "London", lat: 51.5, lng: -0.1 }, { name: "Paris", lat: 48.9, lng: 2.4 },
  { name: "Frankfurt", lat: 50, lng: 8.6 }, { name: "Madrid", lat: 40.4, lng: -3.7 },
  { name: "Rome", lat: 41.9, lng: 12.5 }, { name: "Istanbul", lat: 41, lng: 29 },
  { name: "Moscow", lat: 55.8, lng: 37.6 }, { name: "Warsaw", lat: 52.2, lng: 21 },
  { name: "New York", lat: 40.7, lng: -74 }, { name: "Chicago", lat: 41.9, lng: -87.6 },
  { name: "Los Angeles", lat: 34, lng: -118.2 }, { name: "Dallas", lat: 32.8, lng: -96.8 },
  { name: "Atlanta", lat: 33.6, lng: -84.4 }, { name: "Toronto", lat: 43.7, lng: -79.4 },
  { name: "Mexico City", lat: 19.4, lng: -99.1 }, { name: "São Paulo", lat: -23.5, lng: -46.6 },
  { name: "Buenos Aires", lat: -34.6, lng: -58.4 }, { name: "Bogotá", lat: 4.7, lng: -74.1 },
  { name: "Dubai", lat: 25.2, lng: 55.3 }, { name: "Mumbai", lat: 19.1, lng: 72.9 },
  { name: "Delhi", lat: 28.6, lng: 77.2 }, { name: "Singapore", lat: 1.35, lng: 103.8 },
  { name: "Bangkok", lat: 13.8, lng: 100.5 }, { name: "Hong Kong", lat: 22.3, lng: 114.2 },
  { name: "Tokyo", lat: 35.7, lng: 139.7 }, { name: "Seoul", lat: 37.6, lng: 127 },
  { name: "Jakarta", lat: -6.2, lng: 106.8 }, { name: "Sydney", lat: -33.9, lng: 151.2 },
  { name: "Auckland", lat: -36.8, lng: 174.8 }, { name: "Reykjavik", lat: 64.1, lng: -21.9 },
] as const;
const DISTANCE_NM = 250;
const TTL_MS = 2 * 60_000;
const MAX_AIRCRAFT = 50_000;
const SOURCE = "adsb.lol — live ADS-B (ODbL, data © ADS-B contributors)";

type Aircraft = {
  // adsb.lol returns dump1090-style fields.
  hex?: unknown;
  flight?: unknown;
  r?: unknown;
  t?: unknown;
  alt_baro?: unknown;
  gs?: unknown;
  track?: unknown;
  lat?: unknown;
  lon?: unknown;
  seen_pos?: unknown;
  // Accept OpenSky-style names too, should the upstream shape change.
  icao24?: unknown;
  callsign?: unknown;
  latitude?: unknown;
  longitude?: unknown;
  baro_altitude?: unknown;
  velocity?: unknown;
  true_track?: unknown;
  squawk?: unknown;
};
type AdsbResponse = { ac?: Aircraft[] };

export async function aviationFeed(): Promise<FeedPayload> {
  const value = await getCached("aviation", TTL_MS, async () => {
    const features: FeedFeature[] = [];
    const seen = new Set<string>();
    const failed: string[] = [];
    // Batches of five keep the public endpoint usable without a long cold start.
    for (let batch = 0; batch < CENTRES.length; batch += 5) {
      const slice = CENTRES.slice(batch, batch + 5);
      await Promise.all(slice.map(async (centre) => {
      const url = `https://api.adsb.lol/v2/lat/${centre.lat}/lon/${centre.lng}/dist/${DISTANCE_NM}`;
      try {
        const data = await fetchJson<AdsbResponse>(url, { timeoutMs: 20_000, maxBytes: 3 * 1024 * 1024 });
        for (const ac of data.ac ?? []) {
          const lng = numeric(ac.lon ?? ac.longitude);
          const lat = numeric(ac.lat ?? ac.latitude);
          if (lng === null || lat === null || !validLngLat(lng, lat)) continue;
          const icao = typeof (ac.hex ?? ac.icao24) === "string" ? String(ac.hex ?? ac.icao24).toLowerCase() : "";
          const key = icao || `${lng.toFixed(4)},${lat.toFixed(4)}`;
          if (seen.has(key)) continue;
          seen.add(key);
          const callsign = (typeof (ac.flight ?? ac.callsign) === "string" ? String(ac.flight ?? ac.callsign) : "").trim() || icao || "unknown";
          // adsb.lol/adsb.fi report speed in knots and altitude in feet.
          const altFt = numeric(ac.alt_baro);
          const altM = numeric(ac.baro_altitude);
          const speedKn = numeric(ac.gs);
          const speedMs = numeric(ac.velocity);
          const track = numeric(ac.track ?? ac.true_track);
          const registration = typeof ac.r === "string" ? ac.r.trim() : "";
          const type = typeof ac.t === "string" ? ac.t.trim() : "";
          const bits = [
            `ICAO24 ${icao || "n/a"}`,
            registration ? `registration ${registration}` : "registration n/a",
            type ? `type ${type}` : "type n/a",
            altFt !== null ? `baro ${Math.round(altFt)} ft` : altM !== null ? `baro ${Math.round(altM)} m` : "altitude n/a",
            speedKn !== null
              ? `ground speed ${Math.round(speedKn * 1.852)} km/h`
              : speedMs !== null
                ? `ground speed ${Math.round(speedMs * 3.6)} km/h`
                : "speed n/a",
            track !== null ? `track ${Math.round(track)}°` : "track n/a",
            `near ${centre.name}`,
          ];
          features.push(
            pointFeature(`adsb-${key}`, callsign, `${bits.join(" · ")} · adsb.lol (ODbL)`, lng, lat, "aviation"),
          );
          if (features.length >= MAX_AIRCRAFT) break;
        }
      } catch (error) {
        failed.push(`${centre.name}: ${safeError(error)}`);
      }
      }));
      if (features.length >= MAX_AIRCRAFT) break;
      if (batch + 5 < CENTRES.length) await new Promise((resolve) => setTimeout(resolve, 200));
    }
    if (features.length === 0) throw new Error(`No ADS-B positions available (${failed.join("; ")})`);
    const state: "live" | "degraded" = failed.length === 0 ? "live" : "degraded";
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
    if (failed.length) result.reason = `Some regional ADS-B queries failed: ${failed.join("; ")}.`;
    if (features.length === MAX_AIRCRAFT) {
      result.reason = `${result.reason ? result.reason + " " : ""}Display capped at ${MAX_AIRCRAFT} aircraft.`;
    }
    return result;
  });
  return payloadFrom("aviation", value);
}
