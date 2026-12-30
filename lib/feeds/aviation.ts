import { getCached } from "../feed-cache";
import {
  collection,
  numeric,
  payloadFrom,
  pointFeature,
  validLngLat,
  type FeedFeature,
  type FeedPayload,
} from "../feed-contract";
import { ADSB_FI_SOURCE, adsbFiSample } from "./adsbfi";

const TTL_MS = 5 * 60_000;
const MAX_AIRCRAFT = 50_000;
const SOURCE = ADSB_FI_SOURCE;

export async function aviationFeed(): Promise<FeedPayload> {
  const value = await getCached("aviation", TTL_MS, async () => {
    const sample = await adsbFiSample();
    const features: FeedFeature[] = [];
    const seen = new Set<string>();
    for (const { centre, aircraft: ac } of sample.records) {
      if (features.length >= MAX_AIRCRAFT) break;
      const lng = numeric(ac.lon ?? ac.longitude);
      const lat = numeric(ac.lat ?? ac.latitude);
      if (lng === null || lat === null || !validLngLat(lng, lat)) continue;
      const icao = typeof (ac.hex ?? ac.icao24) === "string" ? String(ac.hex ?? ac.icao24).toLowerCase() : "";
      const key = icao || `${lng.toFixed(4)},${lat.toFixed(4)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const callsign = (typeof (ac.flight ?? ac.callsign) === "string" ? String(ac.flight ?? ac.callsign) : "").trim() || icao || "unknown";
      // adsb.fi reports speed in knots and altitude in feet.
      const altFt = numeric(ac.alt_baro ?? ac.alt_geom);
      const speedKn = numeric(ac.gs);
      const track = numeric(ac.track);
      const registration = typeof ac.r === "string" ? ac.r.trim() : "";
      const type = typeof ac.t === "string" ? ac.t.trim() : "";
      const bits = [
        `ICAO24 ${icao || "n/a"}`,
        registration ? `registration ${registration}` : "registration n/a",
        type ? `type ${type}` : "type n/a",
        altFt !== null ? `baro ${Math.round(altFt)} ft` : "altitude n/a",
        speedKn !== null ? `ground speed ${Math.round(speedKn * 1.852)} km/h` : "speed n/a",
        track !== null ? `track ${Math.round(track)}°` : "track n/a",
        `near ${centre}`,
      ];
      features.push(
        pointFeature(`adsb-${key}`, callsign, `${bits.join(" · ")} · adsb.fi open data (ODbL)`, lng, lat, "aviation"),
      );
    }
    if (features.length === 0) {
      throw new Error(`No ADS-B positions available (${sample.failed.join("; ") || "no positioned aircraft returned"})`);
    }
    const state: "live" | "degraded" = sample.failed.length === 0 ? "live" : "degraded";
    const result: {
      features: ReturnType<typeof collection>;
      source: string;
      fetchedAt: string;
      state: "live" | "degraded";
      reason?: string;
    } = {
      features: collection(features),
      source: SOURCE,
      fetchedAt: sample.fetchedAt,
      state,
    };
    if (sample.failed.length) result.reason = `Some regional ADS-B queries failed: ${sample.failed.join("; ")}.`;
    if (features.length === MAX_AIRCRAFT) {
      result.reason = `${result.reason ? `${result.reason} ` : ""}Display capped at ${MAX_AIRCRAFT} aircraft.`;
    }
    return result;
  });
  return payloadFrom("aviation", value);
}
