// Bounded, resumable bulk OSM ingestion. Run locally with `npm run build:bulk`.
// Writes data/local/osm-bulk.json only from real Overpass responses. Checkpoints
// after every region so a timeout still leaves an honest partial artifact.
// Never invents features; failures are recorded in the report.
import { writeFile, rename, readFile } from "node:fs/promises";
import path from "node:path";

const OUT = path.join(process.cwd(), "data", "local", "osm-bulk.json");
// Prefer the endpoint that is currently serving this environment; the
// canonical endpoint has been returning 406/502 during this programme. Every
// response is still recorded with the endpoint that produced it.
const ENDPOINTS = [
  "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
  "https://overpass-api.de/api/interpreter",
];
const GAP_MS = 1500;
const MAX_BYTES = 32 * 1024 * 1024;
const MAX_FEATURES = 500_000;

const REGIONS = [
  ["Kenya", -5, 33.5, 6, 42], ["Tanzania", -12, 29, -1, 41], ["Uganda", -2, 29, 5, 35],
  ["Rwanda", -3, 28.8, -1, 31], ["Ethiopia", 3, 33, 15, 48], ["Nigeria", 4, 2.5, 14, 15],
  ["Ghana", 4.5, -3.5, 11.5, 1.5], ["South Africa", -35, 16, -22, 33], ["Egypt", 21, 24, 32, 37],
  ["DRC", -13, 12, 5, 32], ["Morocco", 27, -10, 36, -1], ["Senegal", 12, -17, 17, -11],
  ["Europe", 35, -10, 60, 30], ["Middle East", 12, 34, 40, 60], ["South Asia", 5, 65, 30, 90],
  ["South East Asia", -10, 95, 20, 125], ["East Asia", 18, 100, 50, 145], ["Americas North", 15, -130, 60, -60],
  ["Americas South", -55, -82, 12, -34], ["Oceania", -45, 110, -10, 180],
];

const CATEGORIES = [
  ['amenity~"hospital|clinic|pharmacy|school|university|police|fire_station|bank|atm|post_office"', "services"],
  ['power~"plant|generator|substation|line"', "power"],
  ['industrial~"factory|warehouse|mine|quarry"', "industrial"],
  ['natural~"peak|volcano|spring|cave"', "natural"],
];

function queryFor([, south, west, north, east]) {
  const parts = CATEGORIES.map(([selector]) => `nwr[${selector}](${south},${west},${north},${east});`).join("");
  return `[out:json][timeout:60];(${parts});out center ${25000};`;
}

async function fetchRegion(name, query) {
  let lastError;
  for (const endpoint of ENDPOINTS) {
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "User-Agent": "raven-osint-bulk/1.0", "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ data: query }),
        signal: AbortSignal.timeout(90_000),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const buffer = await response.arrayBuffer();
      if (buffer.byteLength > MAX_BYTES) throw new Error("response too large");
      return { data: JSON.parse(new TextDecoder().decode(buffer)), endpoint };
    } catch (error) {
      lastError = error;
    }
  }
  throw new Error(lastError?.message ?? "all endpoints failed");
}

async function loadCheckpoint() {
  try {
    const report = JSON.parse(await readFile(OUT, "utf8"));
    if (!Array.isArray(report.features)) return null;
    const done = new Set(Object.keys(report.regionEndpoints ?? {}));
    for (const failure of report.failures ?? []) done.add(String(failure).split(":")[0]);
    return { ...report, done };
  } catch {
    return null;
  }
}

async function save(report) {
  const persisted = { ...report };
  delete persisted.done;
  const tmp = `${OUT}.tmp`;
  await writeFile(tmp, JSON.stringify(persisted));
  await rename(tmp, OUT);
}

async function main() {
  const previous = await loadCheckpoint();
  const features = previous?.features ?? [];
  const failures = previous?.failures ?? [];
  const regionEndpoints = previous?.regionEndpoints ?? {};
  const refresh = process.env.BULK_REFRESH === "1";
  const done = refresh ? new Set() : (previous?.done ?? new Set());
  const knownIds = new Set(features.map((feature) => feature.id));
  const resumed = done.size > 0;
  if (resumed) process.stdout.write(`resuming: ${done.size} regions already recorded, ${features.length} features\n`);
  if (refresh) process.stdout.write(`refresh: re-attempting all regions, ${features.length} existing features kept, dedupe by id\n`);

  for (const region of REGIONS) {
    const name = region[0];
    if (done.has(name)) continue;
    let ok = false;
    for (let attempt = 1; attempt <= 2 && !ok; attempt += 1) {
      try {
        const { data, endpoint } = await fetchRegion(name, queryFor(region));
        regionEndpoints[name] = endpoint;
        for (const el of data.elements ?? []) {
          const lat = el.lat ?? el.center?.lat;
          const lon = el.lon ?? el.center?.lon;
          if (typeof lat !== "number" || typeof lon !== "number") continue;
          const id = `osm-${el.type}-${el.id}`;
          if (knownIds.has(id)) continue;
          knownIds.add(id);
          features.push({ id, lat, lon, tags: el.tags ?? {}, region: name });
          if (features.length >= MAX_FEATURES) break;
        }
        ok = true;
        process.stdout.write(`${name}: ${data.elements?.length ?? 0} elements\n`);
      } catch (error) {
        if (attempt === 2) failures.push(`${name}: ${error.message}`);
        await new Promise((resolve) => setTimeout(resolve, GAP_MS * attempt));
      }
    }
    done.add(name);
    await save({
      generatedAt: new Date().toISOString(), source: "OpenStreetMap Overpass (ODbL 1.0)",
      endpoints: ENDPOINTS, regionEndpoints, regions: REGIONS.map((r) => r[0]),
      failures, count: features.length, features, done,
    });
    await new Promise((resolve) => setTimeout(resolve, GAP_MS));
    if (features.length >= MAX_FEATURES) break;
  }

  process.stdout.write(`wrote ${OUT}: ${features.length} features, ${failures.length} region failures\n`);
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
