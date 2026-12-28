import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const source = (name) => readFileSync(new URL(`../${name}`, import.meta.url), "utf8");

test("view parser accepts a valid bbox and zoom and ignores malformed values", async () => {
  const { parseViewParams } = await import("../lib/feed-view.ts");
  const parsed = parseViewParams(new URLSearchParams("bbox=-10,20,40,60&zoom=4.5"));
  assert.deepEqual(parsed, { bbox: [-10, 20, 40, 60], zoom: 4.5 });
  assert.deepEqual(parseViewParams(new URLSearchParams("bbox=bad&zoom=nope")), {});
  assert.deepEqual(parseViewParams(new URLSearchParams("bbox=-200,10,200,90&zoom=-3")), { bbox: [-200, 10, 200, 90] });
  assert.deepEqual(parseViewParams(new URLSearchParams("bbox=20,60,-10,20")), {});
  assert.deepEqual(parseViewParams(new URLSearchParams("")), {});
});

test("viewport filter keeps points inside bbox and lines that cross it, preserving metadata", async () => {
  const { filterFeedToView } = await import("../lib/feed-view.ts");
  const payload = {
    id: "test",
    state: "live",
    source: "Fixture source",
    fetchedAt: "2026-12-20T00:00:00.000Z",
    features: {
      type: "FeatureCollection",
      features: [
        { type: "Feature", geometry: { type: "Point", coordinates: [10, 10] }, properties: { id: "inside", name: "Inside", detail: "a" } },
        { type: "Feature", geometry: { type: "Point", coordinates: [80, 10] }, properties: { id: "outside", name: "Outside", detail: "b" } },
        { type: "Feature", geometry: { type: "LineString", coordinates: [[0, 0], [12, 12]] }, properties: { id: "line-in", name: "Line in", detail: "c" } },
        { type: "Feature", geometry: { type: "LineString", coordinates: [[70, 70], [80, 80]] }, properties: { id: "line-out", name: "Line out", detail: "d" } },
      ],
    },
  };
  const filtered = filterFeedToView(payload, { bbox: [0, 0, 20, 20] });
  assert.deepEqual(filtered.features.features.map((f) => f.properties.id), ["inside", "line-in"]);
  assert.equal(filtered.source, payload.source);
  assert.equal(filtered.state, "live");
  assert.equal(filtered.fetchedAt, payload.fetchedAt);
  assert.equal(filterFeedToView(payload, {}), payload);
});

test("zoom caps are deterministic, evenly spread real subsets and never invent records", async () => {
  const { filterFeedToView, zoomCapFor } = await import("../lib/feed-view.ts");
  assert.equal(zoomCapFor(2), 500);
  assert.equal(zoomCapFor(4), 2000);
  assert.equal(zoomCapFor(6), 6000);
  assert.equal(zoomCapFor(9), 15000);
  assert.equal(zoomCapFor(undefined), null);
  const features = Array.from({ length: 1200 }, (_, i) => ({
    type: "Feature",
    geometry: { type: "Point", coordinates: [i % 360 - 180, (i % 170) - 85] },
    properties: { id: `p-${i}`, name: `Point ${i}`, detail: "" },
  }));
  const payload = { id: "test", state: "live", source: "Fixture", fetchedAt: "2026-12-20T00:00:00.000Z", features: { type: "FeatureCollection", features } };
  const capped = filterFeedToView(payload, { zoom: 2 });
  assert.equal(capped.features.features.length, 500);
  const ids = capped.features.features.map((f) => f.properties.id);
  assert.equal(new Set(ids).size, 500);
  assert.ok(ids.includes("p-0"), "first record retained");
  assert.ok(ids.some((id) => Number(id.slice(2)) > 1100), "last records retained");
  const again = filterFeedToView(payload, { zoom: 2 });
  assert.deepEqual(again.features.features.map((f) => f.properties.id), ids, "deterministic");
  const all = filterFeedToView(payload, { zoom: 4 });
  assert.equal(all.features.features.length, 1200);
});

test("snapshot manifest is small and per-layer reads return real labelled layers", async () => {
  const { readSnapshotManifest, readSnapshotLayer } = await import("../lib/snapshot.ts");
  const manifest = await readSnapshotManifest();
  assert.ok(manifest && manifest.capturedAt && manifest.layers.length >= 5);
  assert.ok(manifest.observations > 0);
  assert.ok(!("features" in manifest.layers[0]), "manifest must not carry feature collections");
  const layer = await readSnapshotLayer("weather");
  assert.ok(layer && layer.features.features.length > 0);
  assert.equal(typeof layer.source, "string");
  assert.ok(layer.fetchedAt);
  assert.equal(await readSnapshotLayer("not-a-real-layer"), null);
});

test("map layers install on style JSON without waiting for basemap resources", () => {
  const globe = source("components/osint-globe.tsx");
  const installStart = globe.indexOf("function installLayers");
  const readyStart = globe.indexOf("const onStyleReady");
  assert.ok(installStart > 0 && readyStart > installStart, "installLayers and onStyleReady must exist");
  const installBody = globe.slice(installStart, readyStart);
  assert.ok(!/if\s*\(\s*!?[^)]*isStyleLoaded\(\)\s*\)\s*return/.test(installBody), "installLayers must not return early while the style sprite/tiles are still loading");
  assert.ok(installBody.includes('getSource("osint-terminator")'), "installLayers must keep its own installed guard");
  assert.ok(globe.includes("void installIconImages(map)"), "legend glyphs load in the background after layers are installed");
});

test("progressive boot guards: animated boot screen has a hard deadline, no satellite-imagery wait, viewport requests, progressive snapshot", () => {
  const globe = source("components/osint-globe.tsx");
  const overlay = source("components/loading-overlay.tsx");
  const css = source("app/globals.css");
  assert.ok(overlay.includes("osint-loader__halo") && overlay.includes("osint-loader__scan") && overlay.includes("osint-loader__bar"));
  assert.ok(/\.osint-loader\s*\{[^}]*position:\s*fixed/s.test(css), "animated boot screen must cover the shell until the first frame");
  assert.ok(globe.includes("12_000"), "boot screen must have a hard deadline so it can never trap the user");
  assert.ok(!globe.includes('isSourceLoaded("satellite-imagery")'), "boot must not wait for external imagery tiles");
  assert.ok(globe.includes("/api/snapshot/manifest"), "snapshot manifest requested first");
  assert.ok(globe.includes("`/api/snapshot/${encodeURIComponent(id)}`"), "snapshot layers requested progressively");
  assert.ok(globe.includes("bbox=") && globe.includes("zoom="), "feeds request viewport and zoom");
  assert.ok(globe.includes("map.on(\"moveend\""), "map movement refreshes viewport-aware layers");
  assert.ok(!globe.includes("cache: \"no-store\""), "feeds must not force no-store against CDN caching");
  assert.ok(globe.includes("MAX_PARALLEL_FEEDS") || globe.includes("concurrency"), "feed client bounds parallel requests");
});

test("osm geodata chunk selection only loads chunks intersecting the requested viewport", async () => {
  const { chunkIdsForBbox } = await import("../lib/geodata-chunks.ts");
  const index = {
    cols: 6,
    rows: 3,
    chunks: Array.from({ length: 18 }, (_, i) => ({
      id: `c${i % 6}-r${Math.floor(i / 6)}`,
      bounds: [-180 + (i % 6) * 60, -90 + Math.floor(i / 6) * 60, -120 + (i % 6) * 60, -30 + Math.floor(i / 6) * 60],
    })),
  };
  assert.equal(chunkIdsForBbox(index, undefined).length, 18);
  assert.deepEqual(chunkIdsForBbox(index, [-10, 20, 40, 60]).sort(), ["c2-r1", "c2-r2", "c3-r1", "c3-r2"]);
  assert.deepEqual(chunkIdsForBbox(index, [10, -40, 20, -10]).sort(), ["c3-r0", "c3-r1"]);
  assert.equal(chunkIdsForBbox(index, [-200, -10, 200, 10]).length, 6);
  assert.equal(chunkIdsForBbox(index, [170, 0, 175, 10]).join(","), "c5-r1");
});

// Review-remediation: duplicate observations in a layer count once in totals and health.
const healthModule = await import("../lib/health.ts");
{
  const dedupeFeed = {
    state: "live",
    fetchedAt: "2026-12-28T00:00:00.000Z",
    reasonKey: "none",
    collection: {
      type: "FeatureCollection",
      features: [
        { type: "Feature", geometry: { type: "Point", coordinates: [1, 2] }, properties: { id: "a", name: "A" } },
        { type: "Feature", geometry: { type: "Point", coordinates: [1, 2] }, properties: { id: "a", name: "A duplicate" } },
        { type: "Feature", geometry: { type: "Point", coordinates: [3, 4] }, properties: { id: "b", name: "B" } },
        { type: "Feature", geometry: { type: "Point", coordinates: [5, 6] }, properties: {} },
      ],
    },
  };
  assert.equal(healthModule.uniqueObservationCount(dedupeFeed), 3, "duplicate ids are counted once");
  assert.equal(healthModule.feedHealth(dedupeFeed).count, 3);
}
