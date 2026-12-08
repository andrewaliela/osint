#!/usr/bin/env node
/**
 * Capture a real demonstration snapshot from the live feed API.
 *
 * The globe bundles no invented observations. On a cold load every layer is
 * empty until a provider answers, which used to read as "0 of 25 feeds live"
 * and a wall of unavailable layers. This script records one real response per
 * layer so the page can draw labelled, time-stamped observations while the live
 * feeds connect. Every value in the snapshot came from a provider; nothing is
 * synthetic.
 *
 * Usage:
 *   node scripts/capture-snapshot.mjs            reuse a snapshot younger than 14 days
 *   node scripts/capture-snapshot.mjs --force    capture now
 *   SNAPSHOT_BASE_URL=http://127.0.0.1:3000 node scripts/capture-snapshot.mjs --force
 *
 * It runs from `prebuild` in reuse-if-recent mode, so a normal build bundles
 * the committed snapshot unchanged. A build older than the freshness window
 * attempts one real capture and keeps the old file if the network is down.
 * At least MIN_LAYERS layers with observations are required before a capture
 * replaces the existing file, so a broken upstream can never wipe the demo.
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const ROOT = process.cwd();
const OUTPUT = path.join(ROOT, "data", "snapshot", "demonstration-snapshot.json");
const BASE = process.env.SNAPSHOT_BASE_URL ?? "https://osint.andrewaliela.com";
const FORCE = process.argv.includes("--force") || process.env.SNAPSHOT_CAPTURE === "1";
const MAX_AGE_DAYS = 14;
const MIN_LAYERS = 5;
const REQUEST_TIMEOUT_MS = 30_000;

/**
 * TeleGeography submarine cable routes and landing points are CC BY-NC-SA.
 * These files are not shipped in the production image while their licence is
 * under review, so no cable dataset is bundled into the public snapshot either.
 * The layers stay in the catalogue and report their real state.
 */
const EXCLUDED_FROM_SNAPSHOT = new Set(["cables", "cableLandings"]);

/** Client layer ids. `seismicLive` is an alias for the same USGS feed. */
const LAYER_IDS = [
  "aviation", "maritime", "satellites", "cctv", "seismic", "seismicLive",
  "fires", "cyber", "news", "conflict", "cables", "weather", "netOutages",
  "attackOrigins", "radio", "traffic", "infrastructure", "regions",
  "cableLandings", "opensky", "feodo", "openMeteo", "nuclear", "osmPois", "malware",
];

/**
 * Reviews found the cold load unwatchable, not the opposite: the full live
 * responses are 18.7 MB. A demonstration needs enough points to look real, not
 * every point. Counts are labelled as capped in the About panel.
 */
const MAX_PER_LAYER = {
  aviation: 400, opensky: 400, satellites: 600, cctv: 250,
  seismic: 250, seismicLive: 250, fires: 200, traffic: 200, maritime: 200,
  radio: 100, conflict: 100, weather: 80, regions: 100, osmPois: 100,
  news: 50, infrastructure: 50, cableLandings: 50, nuclear: 40, malware: 40,
  cables: 40, openMeteo: 30, cyber: 25, feodo: 20,
};
const DEFAULT_MAX = 100;

function clamp(value, max) {
  return typeof value === "string" ? value.slice(0, max) : value;
}

/** Keep only the fields the client contract reads, with bounded strings. */
function trimFeatures(features, cap) {
  const out = [];
  for (const feature of features.slice(0, cap)) {
    if (!feature || typeof feature !== "object") continue;
    const geometry = feature.geometry;
    if (!geometry || (geometry.type !== "Point" && geometry.type !== "LineString")) continue;
    if (!Array.isArray(geometry.coordinates)) continue;
    const props = feature.properties ?? {};
    if (typeof props.id !== "string" || !props.id) continue;
    const properties = {
      id: clamp(props.id, 120),
      name: clamp(typeof props.name === "string" ? props.name : props.id, 80),
      detail: clamp(typeof props.detail === "string" ? props.detail : "", 180),
    };
    if (typeof props.category === "string" && props.category) properties.category = clamp(props.category, 40);
    if (typeof props.mediaUrl === "string" && props.mediaUrl.length <= 512) properties.mediaUrl = props.mediaUrl;
    if (props.mediaType === "image" || props.mediaType === "mjpeg" || props.mediaType === "hls") {
      properties.mediaType = props.mediaType;
    }
    out.push({ type: "Feature", id: properties.id, geometry, properties });
  }
  return out;
}

async function captureLayer(id) {
  const url = `${BASE}/api/feeds/${encodeURIComponent(id)}`;
  const response = await fetch(url, {
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    headers: { Accept: "application/json" },
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const payload = await response.json();
  const rows = Array.isArray(payload?.features?.features) ? payload.features.features : [];
  const cap = MAX_PER_LAYER[id] ?? DEFAULT_MAX;
  const features = trimFeatures(rows, cap);
  if (!features.length) return null;
  return {
    source: clamp(typeof payload.source === "string" ? payload.source : "", 140),
    fetchedAt: clamp(typeof payload.fetchedAt === "string" ? payload.fetchedAt : "", 40),
    features: { type: "FeatureCollection", features },
  };
}

async function readExisting() {
  try {
    return JSON.parse(await readFile(OUTPUT, "utf8"));
  } catch {
    return null;
  }
}

function ageDays(capturedAt) {
  const at = Date.parse(capturedAt ?? "");
  if (!Number.isFinite(at)) return Infinity;
  return (Date.now() - at) / 86_400_000;
}

/** Six at a time; one retry, because a shared upstream can time out. */
async function captureAll() {
  const queue = LAYER_IDS.filter((id) => !EXCLUDED_FROM_SNAPSHOT.has(id));
  const results = new Map();
  const workers = Array.from({ length: 6 }, async () => {
    for (;;) {
      const id = queue.shift();
      if (!id) return;
      try {
        results.set(id, await captureLayer(id));
      } catch {
        await new Promise((resolve) => setTimeout(resolve, 2_000));
        try {
          results.set(id, await captureLayer(id));
        } catch (error) {
          console.warn(`[snapshot] ${id}: ${error.message}`);
          results.set(id, null);
        }
      }
    }
  });
  await Promise.all(workers);
  return results;
}

async function capture() {
  const results = await captureAll();
  const layers = {};
  let observations = 0;
  for (const id of LAYER_IDS) {
    const value = results.get(id);
    if (!value) continue;
    layers[id] = value;
    observations += value.features.features.length;
  }
  const captured = Object.keys(layers).length;
  if (captured < MIN_LAYERS) {
    throw new Error(`only ${captured} layers returned observations (minimum ${MIN_LAYERS})`);
  }
  return {
    label: "demonstration snapshot, not live",
    capturedAt: new Date().toISOString(),
    source: `${BASE}/api/feeds/*`,
    maxPerLayer: MAX_PER_LAYER,
    layers,
    observations,
  };
}

async function main() {
  const existing = await readExisting();
  const age = ageDays(existing?.capturedAt);
  if (!FORCE && existing && age <= MAX_AGE_DAYS) {
    console.log(`[snapshot] reusing ${path.relative(ROOT, OUTPUT)} captured ${existing.capturedAt} (${age.toFixed(1)} days old)`);
    return;
  }
  console.log(`[snapshot] capturing from ${BASE}`);
  try {
    const snapshot = await capture();
    await mkdir(path.dirname(OUTPUT), { recursive: true });
    await writeFile(OUTPUT, `${JSON.stringify(snapshot)}\n`, "utf8");
    console.log(`[snapshot] wrote ${Object.keys(snapshot.layers).length} layers, ${snapshot.observations} observations at ${snapshot.capturedAt}`);
  } catch (error) {
    if (existing) {
      console.warn(`[snapshot] capture failed (${error.message}); keeping ${existing.capturedAt}`);
      return;
    }
    // No snapshot at all: the page falls back to its honest catalogue and
    // health panel. Never fabricate observations, never fail the build.
    console.warn(`[snapshot] capture failed (${error.message}) and no snapshot exists; the page will show the catalogue only`);
  }
}

await main();
