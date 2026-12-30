import { getCached } from "../feed-cache";
import { safeError } from "../feed-contract";
import { fetchJson } from "../feed-http";

/**
 * Shared live ADS-B sample from the keyless adsb.fi open data API.
 *
 * adsb.fi's public endpoints are rate limited to one request per second, and
 * the shared host gate in feed-http enforces that spacing across aviation,
 * OpenSky fallback and military queries. This sample refreshes every five
 * minutes (not every two) so a full page load stays well inside the limit.
 * The API is explicitly non-commercial; every feature carries the ODbL
 * attribution and citation.
 */
export const ADSB_FI_SOURCE = "adsb.fi open data, live ADS-B (ODbL; cite adsb.fi)";
export const ADSB_FI_RADIUS_NM = 250;

export const ADSB_FI_CENTRES: ReadonlyArray<{ name: string; lat: number; lng: number }> = [
  { name: "Nairobi", lat: -1.3, lng: 36.8 },
  { name: "Lagos", lat: 6.5, lng: 3.4 },
  { name: "Johannesburg", lat: -26, lng: 28 },
  { name: "London", lat: 51.5, lng: -0.1 },
  { name: "Frankfurt", lat: 50, lng: 8.6 },
  { name: "New York", lat: 40.7, lng: -74 },
  { name: "Los Angeles", lat: 34, lng: -118.2 },
  { name: "São Paulo", lat: -23.5, lng: -46.6 },
  { name: "Dubai", lat: 25.2, lng: 55.3 },
  { name: "Singapore", lat: 1.35, lng: 103.8 },
  { name: "Tokyo", lat: 35.7, lng: 139.7 },
  { name: "Sydney", lat: -33.9, lng: 151.2 },
];

export type AdsbFiAircraft = {
  hex?: unknown;
  flight?: unknown;
  r?: unknown;
  t?: unknown;
  alt_baro?: unknown;
  alt_geom?: unknown;
  gs?: unknown;
  track?: unknown;
  lat?: unknown;
  lon?: unknown;
  // adsb.fi v2 compatibility responses use the same dump1090 field names.
  latitude?: unknown;
  longitude?: unknown;
  icao24?: unknown;
  callsign?: unknown;
};

type AdsbFiResponse = { ac?: AdsbFiAircraft[]; aircraft?: AdsbFiAircraft[] };

export type AdsbFiSampleRecord = { centre: string; aircraft: AdsbFiAircraft };

const SAMPLE_TTL_MS = 5 * 60_000;

export async function adsbFiSample() {
  return getCached("adsbfi:sample", SAMPLE_TTL_MS, async () => {
    const records: AdsbFiSampleRecord[] = [];
    const failed: string[] = [];
    for (const centre of ADSB_FI_CENTRES) {
      const url = `https://opendata.adsb.fi/api/v3/lat/${centre.lat}/lon/${centre.lng}/dist/${ADSB_FI_RADIUS_NM}`;
      try {
        let data: AdsbFiResponse;
        try {
          data = await fetchJson<AdsbFiResponse>(url, { timeoutMs: 20_000, maxBytes: 4 * 1024 * 1024 });
        } catch (error) {
          // One gently spaced retry when the shared public endpoint answers
          // 429; anything else is reported as a failed regional window.
          if (!/429/.test(safeError(error))) throw error;
          await new Promise((resolve) => setTimeout(resolve, 2_500));
          data = await fetchJson<AdsbFiResponse>(url, { timeoutMs: 20_000, maxBytes: 4 * 1024 * 1024 });
        }
        const rows = data.ac ?? data.aircraft;
        if (!Array.isArray(rows)) throw new Error("unexpected ADS-B response shape");
        for (const aircraft of rows) records.push({ centre: centre.name, aircraft });
      } catch (error) {
        failed.push(`${centre.name}: ${safeError(error)}`);
      }
    }
    if (records.length === 0) throw new Error(`No ADS-B positions available (${failed.join("; ")})`);
    return { records, failed, fetchedAt: new Date().toISOString(), state: "live" as const };
  });
}
