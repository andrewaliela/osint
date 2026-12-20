#!/usr/bin/env node
/**
 * Split the large local OpenStreetMap bulk dataset into gzip-compressed world
 * cells and write an index. The feed loader reads only cells intersecting the
 * requested viewport (falling back to the original file when chunks are absent).
 *
 * Generated output lives under data/local/osm-chunks/ and is not committed.
 * It is produced by predev/prebuild, so local runs and Docker builds both have
 * it; the runtime Dockerfile copies the generated directory.
 */
import { mkdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { gzipSync } from "node:zlib";

const ROOT = process.cwd();
const SOURCE = path.join(ROOT, "data", "local", "osm-bulk.json");
const OUT = path.join(ROOT, "data", "local", "osm-chunks");
const INDEX = path.join(OUT, "index.json");
const COLS = 6;
const ROWS = 3;
const LON_STEP = 360 / COLS;
const LAT_STEP = 180 / ROWS;

async function fresh() {
  try {
    const [source, index] = await Promise.all([stat(SOURCE), stat(INDEX)]);
    if (index.mtimeMs < source.mtimeMs) return false;
    const parsed = JSON.parse(await readFile(INDEX, "utf8"));
    if (!Array.isArray(parsed.chunks) || parsed.chunks.length === 0) return false;
    for (const chunk of parsed.chunks) {
      try {
        await stat(path.join(OUT, chunk.file));
      } catch {
        return false;
      }
    }
    return true;
  } catch {
    return false;
  }
}

function cellFor(lon, lat) {
  const col = Math.min(COLS - 1, Math.max(0, Math.floor((lon + 180) / LON_STEP)));
  const row = Math.min(ROWS - 1, Math.max(0, Math.floor((lat + 90) / LAT_STEP)));
  return { col, row };
}

async function main() {
  let source;
  try {
    source = JSON.parse(await readFile(SOURCE, "utf8"));
  } catch (error) {
    console.warn(`[geodata] source missing or unreadable (${error.message}); chunks not built`);
    return;
  }
  if (await fresh()) {
    console.log("[geodata] reusing data/local/osm-chunks/");
    return;
  }
  const features = Array.isArray(source.features) ? source.features : [];
  const buckets = new Map();
  for (let row = 0; row < ROWS; row += 1) {
    for (let col = 0; col < COLS; col += 1) buckets.set(`c${col}-r${row}`, []);
  }
  for (const feature of features) {
    const lat = Number(feature?.lat);
    const lon = Number(feature?.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
    const { col, row } = cellFor(lon, lat);
    buckets.get(`c${col}-r${row}`)?.push(feature);
  }
  await rm(OUT, { recursive: true, force: true });
  await mkdir(OUT, { recursive: true });
  const chunks = [];
  let total = 0;
  for (const [id, rows] of buckets) {
    if (rows.length === 0) continue;
    const match = /^c(\d+)-r(\d+)$/.exec(id);
    const col = Number(match?.[1]);
    const row = Number(match?.[2]);
    const bounds = [
      -180 + col * LON_STEP,
      -90 + row * LAT_STEP,
      -180 + (col + 1) * LON_STEP,
      -90 + (row + 1) * LAT_STEP,
    ];
    const file = `${id}.json.gz`;
    await writeFile(path.join(OUT, file), gzipSync(JSON.stringify(rows), { level: 9 }));
    chunks.push({ id, bounds, count: rows.length, file });
    total += rows.length;
  }
  const index = {
    source: typeof source.source === "string" ? source.source : "OpenStreetMap Overpass bulk precompute (ODbL 1.0)",
    total,
    cols: COLS,
    rows: ROWS,
    cells: {
      lonStep: LON_STEP,
      latStep: LAT_STEP,
    },
    chunks,
  };
  await writeFile(INDEX, `${JSON.stringify(index)}\n`, "utf8");
  console.log(`[geodata] wrote ${chunks.length} gzip chunks for ${total} OSM features`);
}

await main();
