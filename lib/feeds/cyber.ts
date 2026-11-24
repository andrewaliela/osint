import { getCached } from "../feed-cache";
import { collection, payloadFrom, type FeedPayload } from "../feed-contract";
import { fetchJson } from "../feed-http";

const KEV_URL = "https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json";
const TTL_MS = 30 * 60_000;
const WINDOW_DAYS = 30;
const SOURCE = "CISA Known Exploited Vulnerabilities (public domain; non-geospatial catalogue)";

type Kev = {
  vulnerabilities?: Array<{
    cveID?: unknown;
    vendorProject?: unknown;
    product?: unknown;
    vulnerabilityName?: unknown;
    dateAdded?: unknown;
  }>;
};

export async function cyberFeed(): Promise<FeedPayload> {
  const value = await getCached("cyber", TTL_MS, async () => {
    const data = await fetchJson<Kev>(KEV_URL, { timeoutMs: 30_000, maxBytes: 8 * 1024 * 1024 });
    const cutoff = Date.now() - WINDOW_DAYS * 24 * 60 * 60_000;
    const recent = (data.vulnerabilities ?? []).filter((entry) => {
      if (typeof entry.dateAdded !== "string") return false;
      const time = Date.parse(entry.dateAdded);
      return Number.isFinite(time) && time >= cutoff;
    });
    if (recent.length === 0) throw new Error("CISA KEV contained no entries in the 30-day window");

    // CISA KEV has no geographic fields. Points are only emitted when a record
    // itself carries a defensible location; it does not. No attack arcs,
    // actor origins or vendor headquarters are invented to fill the map.
    return {
      features: collection([]),
      source: SOURCE,
      fetchedAt: new Date().toISOString(),
      state: "degraded" as const,
      reason: `${recent.length} KEV entries were added in the last ${WINDOW_DAYS} days. CISA KEV is a non-geospatial catalogue; no coordinates are published, so none are plotted. No attack arcs or origin claims are fabricated.`,
    };
  });
  return payloadFrom("cyber", value);
}
