import { readFile } from "node:fs/promises";
import path from "node:path";
import type { FeatureCollection, LineString, Point } from "geojson";
import type { OsintProperties } from "./osint-data";

/**
 * The bundled demonstration capture. It is written by
 * `scripts/capture-snapshot.mjs` from real responses of the same feed API and
 * is served by `/api/snapshot`, not compiled into client JavaScript. It is
 * read once per process and never written to a database.
 */
export type SnapshotLayer = {
  source: string;
  fetchedAt: string;
  features: FeatureCollection<Point | LineString, OsintProperties>;
};

export type DemonstrationSnapshot = {
  label: string;
  capturedAt: string;
  source: string;
  observations: number;
  layers: Record<string, SnapshotLayer>;
};

const SNAPSHOT_PATH = path.join(process.cwd(), "data", "snapshot", "demonstration-snapshot.json");

let cached: DemonstrationSnapshot | null | undefined;

export async function readDemonstrationSnapshot(): Promise<DemonstrationSnapshot | null> {
  if (cached !== undefined) return cached;
  try {
    const parsed = JSON.parse(await readFile(SNAPSHOT_PATH, "utf8")) as Partial<DemonstrationSnapshot>;
    if (!parsed.capturedAt || !parsed.layers || typeof parsed.layers !== "object") {
      cached = null;
      return cached;
    }
    const layers: Record<string, SnapshotLayer> = {};
    for (const [id, value] of Object.entries(parsed.layers)) {
      if (!value || typeof value !== "object") continue;
      const rows = (value as SnapshotLayer).features?.features;
      if (!Array.isArray(rows) || rows.length === 0) continue;
      layers[id] = value as SnapshotLayer;
    }
    cached = {
      label: parsed.label ?? "demonstration snapshot, not live",
      capturedAt: parsed.capturedAt,
      source: parsed.source ?? "",
      observations: Number(parsed.observations ?? 0) || Object.values(layers).reduce((sum, layer) => sum + layer.features.features.length, 0),
      layers,
    };
    return cached;
  } catch {
    // A build without a capture is valid: the page then shows its catalogue
    // and a health panel instead of observations.
    cached = null;
    return cached;
  }
}

/** Minimal, serialisable form of the capture for server-rendered HTML. */
export type SnapshotSummary = {
  capturedAt: string;
  observations: number;
  layers: Array<{ id: string; source: string; fetchedAt: string; count: number }>;
};

/**
 * Manifest for progressive loading: the same summary the HTML uses, without
 * any feature collections. The client requests individual layers after this.
 */
export async function readSnapshotManifest(): Promise<SnapshotSummary | null> {
  return readSnapshotSummary();
}

/** One labelled capture layer, or null for an unknown/empty layer. */
export async function readSnapshotLayer(id: string): Promise<SnapshotLayer | null> {
  const snapshot = await readDemonstrationSnapshot();
  if (!snapshot) return null;
  const layer = snapshot.layers[id];
  if (!layer || !Array.isArray(layer.features?.features) || layer.features.features.length === 0) return null;
  return layer;
}

/**
 * Read the bundled capture for server rendering. The page prints this summary
 * in its HTML so a reader without JavaScript still sees that a labelled
 * demonstration capture exists, when it was taken and what it holds. It is the
 * same file `/api/snapshot` serves to the globe.
 */
export async function readSnapshotSummary(): Promise<SnapshotSummary | null> {
  const snapshot = await readDemonstrationSnapshot();
  if (!snapshot) return null;
  return {
    capturedAt: snapshot.capturedAt,
    observations: snapshot.observations,
    layers: Object.entries(snapshot.layers).map(([id, layer]) => ({
      id,
      source: layer.source,
      fetchedAt: layer.fetchedAt,
      count: layer.features.features.length,
    })),
  };
}
