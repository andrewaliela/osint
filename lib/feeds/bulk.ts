import { readFile } from "node:fs/promises";
import path from "node:path";
import { getCached } from "../feed-cache";
import { collection, pointFeature, payloadFrom, type FeedFeature, type FeedPayload } from "../feed-contract";
import { fetchJson } from "../feed-http";

/**
 * Rate-limit-aware bulk OSM ingestion. Requests are sequential with a 1.2s
 * gap (Overpass fair-use asks for ≤1 req/s), bounded to eight regions and a
 * hard per-region cap. Nothing is invented: every marker is a real mapped OSM
 * node with coordinates. Cached for 24h to avoid repeat pressure upstream.
 */
const REGIONS = [
  ["East Africa",  -5, 28, 12, 45],
  ["West Africa",   4, -8, 15, 12],
  ["Southern Africa", -30, 15, -18, 32],
  ["North Africa", 22, -10, 35, 32],
  ["Europe",       35, -10, 60, 30],
  ["South Asia",    5, 65, 30, 90],
  ["South East Asia", -10, 95, 20, 125],
  ["Americas",     -30, -100, 45, -60],
] as const;

type Element = { type?: string; id?: number; lat?: number; lon?: number; tags?: Record<string, string> };
type Overpass = { elements?: Element[] };

function categoryOf(tags: Record<string, string>): string {
  if (tags.amenity === "hospital" || tags.healthcare) return "hospital";
  if (tags.amenity === "school" || tags.amenity === "university") return "education";
  if (tags.power || tags.generator) return "power";
  if (tags.industrial || tags.landuse === "industrial") return "industrial";
  return "mapped-poi";
}

export async function bulkOsmFeed(): Promise<FeedPayload> {
  const value = await getCached("bulk:osm-pois", 24 * 60 * 60_000, async () => {
    // Prefer a precomputed, provenance-bound artifact produced by `npm run build:bulk`.
    try {
      const text = await readFile(path.join(process.cwd(), "data", "local", "osm-bulk.json"), "utf8");
      const stored = JSON.parse(text) as { count?: number; features?: Array<{ id: string; lat: number; lon: number; region: string; tags?: Record<string, string> }> };
      if (stored.count && stored.features?.length) {
        return {
          features: collection(stored.features.map((row) => pointFeature(
            row.id,
            row.tags?.name ?? `${categoryOf(row.tags ?? {})} ${row.id}`,
            `OpenStreetMap mapped feature · ${categoryOf(row.tags ?? {})} · ${row.region} · © OpenStreetMap contributors (ODbL 1.0)`,
            row.lon,
            row.lat,
            categoryOf(row.tags ?? {}),
          ))),
          source: "OpenStreetMap Overpass bulk precompute (ODbL 1.0)",
          fetchedAt: new Date().toISOString(),
        };
      }
    } catch {
      // No artifact yet: fall through to the bounded live fetch.
    }
    const features: FeedFeature[] = [];
    const failed: string[] = [];
    for (const [name, south, west, north, east] of REGIONS) {
      const query = `[out:json][timeout:25];(node["amenity"~"hospital|school|university"](${south},${west},${north},${east});node["power"](${south},${west},${north},${east});node["industrial"](${south},${west},${north},${east}););out ${5000};`;
      try {
        const data = await fetchJson<Overpass>(
          `https://overpass-api.de/api/interpreter?data=${encodeURIComponent(query)}`,
          { timeoutMs: 40_000, maxBytes: 32 * 1024 * 1024 },
        );
        for (const element of data.elements ?? []) {
          if (typeof element.lat !== "number" || typeof element.lon !== "number") continue;
          const tags = element.tags ?? {};
          const label = tags.name ?? `${categoryOf(tags)} ${element.id ?? ""}`;
          features.push(pointFeature(
            `osm-${element.id ?? features.length}`,
            label,
            `OpenStreetMap mapped feature · ${categoryOf(tags)} · ${name} · © OpenStreetMap contributors (ODbL 1.0)`,
            element.lon,
            element.lat,
            categoryOf(tags),
          ));
        }
      } catch {
        failed.push(name);
      }
      // Overpass fair-use: never more than one request per ~1.2 seconds.
      await new Promise((resolve) => setTimeout(resolve, 1200));
    }
    if (!features.length) throw new Error("no OSM bulk features returned");
    return {
      features: collection(features),
      source: "OpenStreetMap Overpass mapped infrastructure (ODbL 1.0), paced 1.2s/request",
      fetchedAt: new Date().toISOString(),
      reason: failed.length ? `Regions unavailable: ${failed.join(", ")}.` : undefined,
    };
  });
  return payloadFrom("osmPois", { ...value, state: value.reason ? "degraded" : "live" });
}
