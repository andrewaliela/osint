import { readFile } from "node:fs/promises";
import path from "node:path";
import { gunzipSync } from "node:zlib";
import { getCached } from "../feed-cache";
import { collection, pointFeature, payloadFrom, type FeedFeature, type FeedPayload } from "../feed-contract";
import { fetchJson } from "../feed-http";
import { chunkIdsForBbox, type GeodataIndex } from "../geodata-chunks";
import type { ViewWindow } from "../feed-view";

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
type StoredRow = { id: string; lat: number; lon: number; region: string; tags?: Record<string, string> };
const SOURCE = "OpenStreetMap Overpass bulk precompute (ODbL 1.0)";
const TTL_MS = 24 * 60 * 60_000;
const CHUNKS_DIR = path.join(process.cwd(), "data", "local", "osm-chunks");

function categoryOf(tags: Record<string, string>): string {
  if (tags.amenity === "hospital" || tags.healthcare) return "hospital";
  if (tags.amenity === "school" || tags.amenity === "university") return "education";
  if (tags.power || tags.generator) return "power";
  if (tags.industrial || tags.landuse === "industrial") return "industrial";
  return "mapped-poi";
}

function rowFeature(row: StoredRow): FeedFeature {
  return pointFeature(
    row.id,
    row.tags?.name ?? `${categoryOf(row.tags ?? {})} ${row.id}`,
    `OpenStreetMap mapped feature · ${categoryOf(row.tags ?? {})} · ${row.region} · © OpenStreetMap contributors (ODbL 1.0)`,
    row.lon,
    row.lat,
    categoryOf(row.tags ?? {}),
  );
}

let indexPromise: Promise<GeodataIndex | null> | null = null;

async function readIndex(): Promise<GeodataIndex | null> {
  if (!indexPromise) {
    indexPromise = (async () => {
      try {
        const parsed = JSON.parse(await readFile(path.join(CHUNKS_DIR, "index.json"), "utf8")) as GeodataIndex;
        if (!Array.isArray(parsed.chunks) || parsed.chunks.length === 0) return null;
        return parsed;
      } catch {
        return null;
      }
    })();
  }
  return indexPromise;
}

type ChunkValue = { features: FeedFeature[]; source: string; fetchedAt: string };

async function loadChunk(index: GeodataIndex, id: string): Promise<ChunkValue> {
  const chunk = index.chunks.find((entry) => entry.id === id);
  if (!chunk?.file) throw new Error("missing chunk file");
  return getCached<ChunkValue>(`bulk:osm-chunk:${id}`, TTL_MS, async () => {
    const gz = await readFile(path.join(CHUNKS_DIR, chunk.file as string));
    const rows = JSON.parse(gunzipSync(gz).toString("utf8")) as StoredRow[];
    return {
      features: rows.map(rowFeature),
      source: index.source ?? SOURCE,
      fetchedAt: new Date().toISOString(),
    };
  });
}

async function chunkedBulk(view?: ViewWindow): Promise<FeedPayload | null> {
  const index = await readIndex();
  if (!index) return null;
  const ids = chunkIdsForBbox(index, view?.bbox);
  const source = index.source ?? SOURCE;
  if (ids.length === 0) {
    return payloadFrom("osmPois", { features: collection([]), source, fetchedAt: new Date().toISOString(), state: "live" });
  }
  const values = await Promise.all(ids.map((id) => loadChunk(index, id)));
  const features = values.flatMap((value) => value.features);
  return payloadFrom("osmPois", {
    features: collection(features),
    source,
    fetchedAt: new Date().toISOString(),
    state: "live",
  });
}

export async function bulkOsmFeed(view?: ViewWindow): Promise<FeedPayload> {
  try {
    const chunked = await chunkedBulk(view);
    if (chunked) return chunked;
  } catch {
    // Chunk directory missing or unreadable: fall through to the single file.
  }
  const value = await getCached("bulk:osm-pois", TTL_MS, async () => {
    // Prefer a precomputed, provenance-bound artifact produced by `npm run build:bulk`.
    try {
      const text = await readFile(path.join(process.cwd(), "data", "local", "osm-bulk.json"), "utf8");
      const stored = JSON.parse(text) as { count?: number; features?: StoredRow[] };
      if (stored.count && stored.features?.length) {
        return {
          features: collection(stored.features.map(rowFeature)),
          source: SOURCE,
          fetchedAt: new Date().toISOString(),
        };
      }
    } catch {
      // No artifact yet: fall through to the bounded live fetch.
    }
    const features: FeedFeature[] = [];
    const failed: string[] = [];
    for (const [name, south, west, north, east] of REGIONS) {
      const query = `[out:json][timeout:25];(node["amenity"~"hospital|school|university"](${south},${west},${north},${east});node["power"](${south},${west},${north},${east});node["industrial"](${south},${west},${north},${east}););out 5000;`;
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
