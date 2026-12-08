import { getCached } from "../feed-cache";
import { collection, payloadFrom, pointFeature, type FeedFeature, type FeedPayload } from "../feed-contract";
import { fetchJson } from "../feed-http";
import { centroidFor } from "./net-outages";

/**
 * Cyber signals: recent ransomware victim claims plotted at country level,
 * with CISA KEV kept as context (KEV is a non-geospatial catalogue, so it is
 * never given invented coordinates). Victim identities are not displayed;
 * only per-country counts and the claiming group are summarised.
 */
const KEV_URL = "https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json";
const RANSOMWARE_URL = "https://api.ransomware.live/v2/recentvictims";
const TTL_MS = 30 * 60_000;
const WINDOW_DAYS = 30;
const SOURCE = "ransomware.live recent victim claims (country level) · CISA KEV context";

type Kev = {
  vulnerabilities?: Array<{
    cveID?: unknown;
    vendorProject?: unknown;
    product?: unknown;
    vulnerabilityName?: unknown;
    dateAdded?: unknown;
  }>;
};

type Victim = { country?: unknown; group?: unknown };

export async function cyberFeed(): Promise<FeedPayload> {
  const value = await getCached("cyber", TTL_MS, async () => {
    let kevCount = 0;
    try {
      const data = await fetchJson<Kev>(KEV_URL, { timeoutMs: 30_000, maxBytes: 8 * 1024 * 1024 });
      const cutoff = Date.now() - WINDOW_DAYS * 24 * 60 * 60_000;
      kevCount = (data.vulnerabilities ?? []).filter((entry) => {
        if (typeof entry.dateAdded !== "string") return false;
        const time = Date.parse(entry.dateAdded);
        return Number.isFinite(time) && time >= cutoff;
      }).length;
    } catch {
      // KEV is context only; a failure never blocks the mappable source.
    }

    let victims: Victim[] = [];
    try {
      victims = await fetchJson<Victim[]>(RANSOMWARE_URL, { timeoutMs: 25_000, maxBytes: 4 * 1024 * 1024 });
    } catch {
      victims = [];
    }

    const byCountry = new Map<string, { count: number; groups: Map<string, number> }>();
    for (const victim of victims) {
      const code = typeof victim.country === "string" ? victim.country.trim().toUpperCase() : "";
      if (code.length !== 2 || !centroidFor(code)) continue;
      const entry = byCountry.get(code) ?? { count: 0, groups: new Map<string, number>() };
      entry.count += 1;
      const group = typeof victim.group === "string" ? victim.group.trim() : "";
      if (group) entry.groups.set(group, (entry.groups.get(group) ?? 0) + 1);
      byCountry.set(code, entry);
    }

    const features: FeedFeature[] = [];
    for (const [code, entry] of byCountry) {
      const centroid = centroidFor(code);
      if (!centroid) continue;
      const top = [...entry.groups.entries()].sort((a, b) => b[1] - a[1])[0];
      features.push(pointFeature(
        `ransomware-${code}`,
        `${entry.count} recent claim${entry.count === 1 ? "" : "s"} · ${code}`,
        `Ransomware victim claims reported in the latest feed · ${code} · ${top ? `most active group ${top[0]}` : "group not stated"} · placed at the country centroid, not the victim's address · ransomware.live`,
        centroid[0],
        centroid[1],
        "cyber-threat",
      ));
    }

    const kevNote = kevCount
      ? `${kevCount} CISA KEV entries were added in the last ${WINDOW_DAYS} days; KEV is non-geospatial and is never plotted.`
      : "CISA KEV context was unavailable for this refresh.";
    if (!features.length) {
      return {
        features: collection([]),
        source: SOURCE,
        fetchedAt: new Date().toISOString(),
        state: "degraded" as const,
        reason: `${victims.length} victim claims were returned but none carried a mappable country. ${kevNote}`,
      };
    }
    const countries = features.length;
    const total = [...byCountry.values()].reduce((sum, entry) => sum + entry.count, 0);
    return {
      features: collection(features),
      source: SOURCE,
      fetchedAt: new Date().toISOString(),
      state: "live" as const,
      reason: `${total} recent ransomware victim claims across ${countries} countries, placed at national centroids. ${kevNote}`,
    };
  });
  return payloadFrom("cyber", value);
}
