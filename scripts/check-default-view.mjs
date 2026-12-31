import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const source = (name) => readFileSync(new URL(`../components/${name}.tsx`, import.meta.url), "utf8");

test("independent showcase does not link to the product dashboard or a malformed product origin", () => {
  const site = readFileSync(new URL("../lib/site.ts", import.meta.url), "utf8");
  assert.ok(!site.includes("dashboard.raven-innovations-ltd.com"));
  assert.ok(!site.includes("https://Open Source Intelligence."));
  assert.ok(!source("info-pages").includes("iyrinUrl"));
});

test("default globe enables all 16 layers and opens on Africa without geolocation", () => {
  const globe = source("osint-globe");
  const defaults = globe.match(/const DEFAULT_ON[^=]*= \[([^\]]*)\]/)?.[1];
  assert.ok(defaults?.includes('"fires"'), "Fires is missing from the default layers");
  for (const id of ["aviation", "maritime", "satellites", "cctv", "news", "radio", "feodo", "openMeteo", "seismic", "fires", "weather", "conflict", "cyber", "infrastructure", "regions", "osmPois"]) {
    assert.ok(defaults?.includes(`"${id}"`), `${id} is missing from the default layers`);
  }
  assert.ok(globe.includes('useState<ViewPreset>("africa")'), "Africa is the default selected view");
  assert.ok(globe.includes("center: VIEW_PRESETS.africa.center") && globe.includes("zoom: VIEW_PRESETS.africa.zoom"), "map opens on the Africa preset");
  assert.ok(!globe.includes("resolveInitialCenter") && !globe.includes("requestVisitorCenter"), "no timezone/geolocation startup auto-jump");
  assert.ok(!globe.includes("Land on the user's own continent"), "continent auto-jump startup removed");
});

test("all sub-layers default on at load, including airports and cities", () => {
  const globe = source("osint-globe");
  const init = globe.match(/useState<Record<string, boolean>>\(\(\) =>\s*([\s\S]*?)\),\s*\);/)?.[1];
  assert.ok(init, "activeSubLayers initializer not found");
  assert.ok(init.includes('sub.id !== "av-airports"') === false && init.includes('sub.id !== "reg-city"') === false, "sub-layers are still excluded by default");
  assert.ok(init.includes("Object.values(SUB_LAYERS).flat()"), "initializer does not enumerate every sub-layer");
  assert.ok(!/:\s*false/.test(init), "a sub-layer defaults to false");
  assert.ok(globe.includes("Every sub-layer is on at load"), "default-on comment missing");
});

test("boot screen shows the animated halo and scan sweep and live video has no playback controls", () => {
  const loader = source("loading-overlay");
  assert.ok(loader.includes("osint-loader__halo") && loader.includes("osint-loader__scan") && loader.includes("osint-loader__bar"));
  assert.ok(!/<video\b[^>]*\bcontrols\b/.test(source("camera-viewer")));
});
