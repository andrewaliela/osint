// Static HUD, copy and catalogue regression checks that need no browser.
// Run with: node --test scripts/check-hud.mjs
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const countMatches = (source, pattern) => (source.match(pattern) || []).length;

test("HUD CSS cascade never forces display on data-testid controls", () => {
  const css = read("app/globals.css");
  // The old unlayered rule set display:inline-flex on data-testid buttons,
  // overriding Tailwind hidden/sm:hidden. Only sizing may be set there.
  const blocks = [...css.matchAll(/([^{}]*\[data-testid[^{}]*)\{([^}]*)\}/g)];
  assert.ok(blocks.length > 0, "expected data-testid sizing rule");
  for (const [, selector, body] of blocks) {
    assert.ok(!/\bdisplay\s*:/.test(body), `data-testid rule overrides display: ${selector.trim()}`);
  }
  assert.ok(/\.osint-language\s*\{[^}]*top:\s*0\.75rem/.test(css), "language control anchors top-right");
  assert.ok(!/\.osint-language\s*\{[^}]*bottom:/.test(css), "language control no longer floats over bottom controls");
});

test("HUD hierarchy keeps symmetric full-height sidebars, mobile header menu and permanent ticker", () => {
  const globe = read("components/osint-globe.tsx");
  assert.ok(globe.includes('data-testid="osint-status-bar"'));
  assert.ok(globe.includes('data-testid="osint-search"'));
  assert.ok(globe.includes('data-testid="osint-layer-rail"'));
  assert.ok(globe.includes('data-testid="osint-tools-panel"'));
  assert.ok(globe.includes('data-testid="osint-layers-close"'));
  assert.ok(globe.includes('data-testid="osint-tools-close"'));
  assert.ok(globe.includes('data-testid="osint-layers-reopen"'));
  assert.ok(globe.includes('data-testid="osint-tools-toggle"'));
  assert.ok(globe.includes('data-testid="osint-menu-toggle"'));
  assert.ok(globe.includes("md:hidden"), "mobile header menu and sheets must be hidden on desktop");
  assert.ok(!globe.includes('data-testid="osint-ticker-toggle"'), "the ticker is permanent and has no hide/show button");
  assert.ok(!globe.includes('data-testid="osint-tool-rail"'), "the navigation icon rail is removed from Tools and Details");
  assert.ok(/osint-ticker[^`]*absolute bottom-0 left-0 right-0/.test(globe), "footer ticker spans the full bottom width");
  assert.ok(globe.includes('data-testid="osint-guide"'));
  assert.ok(globe.includes('data-testid="osint-guide-dismiss"'));
  // Clock state is isolated so the globe HUD is not re-rendered every second.
  assert.ok(!globe.includes("const [zulu"));
  assert.ok(globe.includes("function ZuluClock"));
  assert.ok(!globe.includes("setZulu("));
  // Scale updates settle with the camera, not on every animation frame.
  assert.ok(globe.includes('map.on("moveend", update)'));
  assert.ok(globe.includes('map.on("zoomend", update)'));
  assert.ok(!globe.includes('map.on("move", update)'));
});

test("default active layers are all 16 intelligence layers", () => {
  const globe = read("components/osint-globe.tsx");
  const defaults = globe.match(/const DEFAULT_ON: LayerId\[\] = \[([\s\S]*?)\];/)?.[1] ?? "";
  const ids = [...defaults.matchAll(/"([^"]+)"/g)].map((match) => match[1]);
  assert.deepEqual(ids, [
    "aviation", "maritime", "satellites", "cctv", "news", "radio",
    "feodo", "openMeteo", "seismic", "fires", "weather",
    "conflict", "cyber", "infrastructure", "regions", "osmPois",
  ]);
});

test("legend glyph equals marker glyph and global zoom declutters", () => {
  const globe = read("components/osint-globe.tsx");
  const icons = read("lib/marker-icons.ts");
  const subBlock = icons.match(/export const SUB_LAYER_ICONS: Record<string, LucideIcon> = \{([\s\S]*?)\};/)?.[1] ?? "";
  const subEntries = [...subBlock.matchAll(/"([^"]+)":\s*([A-Za-z0-9_]+)/g)].map(([, id, icon]) => [id, icon]);
  assert.equal(subEntries.length, 28, "every active sub-layer must declare its own icon");
  assert.equal(new Set(subEntries.map(([, icon]) => icon)).size, 28, "sub-layer icons must be genuinely unique");
  assert.equal(subEntries.find(([id]) => id === "av-airports")?.[1], "Building", "airports must be a structure, not an airplane");
  assert.equal(subEntries.find(([id]) => id === "av-live")?.[1], "Plane", "Live ADS-B must use the plane icon and marker");
  const parentBlock = icons.match(/export const LAYER_ICONS: Record<LayerId, LucideIcon> = \{([\s\S]*?)\};/)?.[1] ?? "";
  const parentIcons = [...parentBlock.matchAll(/:\s*([A-Za-z0-9_]+)/g)].map(([, icon]) => icon);
  for (const [id, icon] of subEntries) {
    if (id === "av-live") continue;
    assert.ok(!parentIcons.includes(icon), `sub-layer icon ${icon} must not reuse a parent glyph`);
  }
  assert.ok(globe.includes("const Icon = LAYER_ICONS[layer.id];"), "legend parent rows render the parent glyph");
  assert.ok(globe.includes("SUB_LAYER_ICONS[sub.id]"), "legend sub-rows render their own unique glyph");
  const colorBlock = icons.match(/export const SUB_LAYER_COLORS: Record<string, string> = \{([\s\S]*?)\};/)?.[1] ?? "";
  const colorEntries = [...colorBlock.matchAll(/"([^"]+)":\s*"(#[0-9A-Fa-f]{6})"/g)].map(([, id, color]) => [id, color]);
  assert.equal(colorEntries.length, 28, "every sub-layer must declare its own colour");
  assert.equal(new Set(colorEntries.map(([, color]) => color.toUpperCase())).size, 28, "sub-layer colours must be distinct");
  for (const [id] of subEntries) assert.ok(colorEntries.some(([cid]) => cid === id), `sub-layer ${id} is missing a colour`);
  assert.ok(globe.includes("SUB_LAYER_COLORS[sub.id] ?? layer.color"), "legend sub-rows use the sub-layer colour");
  assert.ok(globe.includes("SUB_LAYER_COLORS"), "globe imports the sub-layer colour map");
  assert.ok(globe.includes('"icon-image": `sub-${sub.id}`'), "sub-layer markers use their own sprite");
  assert.ok(globe.includes('urls.set(`sub-${sub.id}`, `/icons/sub-${sub.id}.png`)'), "sub-layer sprites are registered with MapLibre");
  // icon-allow-overlap is a zoom-constant property: a bare "case" on ["zoom"]
  // fails style validation and the engine silently drops the whole layer
  // (the empty-globe defect). Overlap is allowed at every zoom because
  // collision declutter in globe projection suppresses ~95% of dense feeds
  // (measured 2026-12-30: 1418 markers with overlap vs 103 decluttered at
  // global zoom), which reads as an empty globe.
  assert.ok(
    globe.includes('"icon-allow-overlap": true'),
    "markers must place freely at every zoom; zoom-conditional overlap is banned",
  );
  assert.ok(
    !globe.includes('["case", ["<", ["zoom"]'),
    "a case-on-zoom layout expression is rejected by the style spec and drops the layer",
  );
  assert.ok(
    globe.includes('...(ghost ? { "icon-ignore-placement": true } : {})'),
    "ghost carriers must not consume collision slots",
  );
  assert.ok(globe.includes('"icon-padding": 2'), "symbol padding gives dense feeds breathing room");
});

test("all layers and sub-layers default on at load", () => {
  const globe = read("components/osint-globe.tsx");
  const defaults = globe.match(/const DEFAULT_ON: LayerId\[\] = \[([\s\S]*?)\];/)?.[1] ?? "";
  const parentIds = [...defaults.matchAll(/"([^"]+)"/g)].map((match) => match[1]);
  assert.deepEqual(parentIds, [
    "aviation", "maritime", "satellites", "cctv", "news", "radio",
    "feodo", "openMeteo", "seismic", "fires", "weather",
    "conflict", "cyber", "infrastructure", "regions", "osmPois",
  ]);
  const subDefaults = globe.match(/const \[activeSubLayers[\s\S]*?\]\)\),/)?.[0] ?? "";
  assert.ok(subDefaults.includes("Object.values(SUB_LAYERS).flat()"), "every sub-layer must be enumerated");
  assert.ok(!subDefaults.includes('sub.id !== "av-airports"'), "airports sub-layer must default on");
  assert.ok(!subDefaults.includes('sub.id !== "reg-city"'), "cities sub-layer must default on");
  assert.ok(!/:\s*false/.test(subDefaults), "no sub-layer may default off");
});

test("symmetric full-height sidebars, Close buttons, mobile header menu and bounded search", () => {
  const globe = read("components/osint-globe.tsx");
  assert.ok(globe.includes("bottom-10 left-3 top-3"), "left sidebar spans the window height above the ticker with edge padding");
  assert.ok(globe.includes("bottom-10 right-3 top-3"), "right sidebar spans the window height above the ticker with edge padding");
  assert.ok(globe.includes('data-testid="osint-layers-close"'), "layers sidebar has a clear Close button");
  assert.ok(globe.includes('data-testid="osint-tools-close"'), "tools sidebar has a clear Close button");
  assert.ok(globe.includes('data-testid="osint-menu-toggle"'), "mobile header menu toggle");
  assert.ok(globe.includes('data-testid="osint-header-menu"'), "mobile header menu exposes both sidebars");
  assert.ok(globe.includes('data-testid="osint-menu-layers"') && globe.includes('data-testid="osint-menu-tools"'));
  assert.ok(
    globe.includes("md:left-[13.5rem] md:right-[13.5rem] lg:left-[17.5rem] lg:right-[17.5rem]"),
    "top HUD and search bar are bounded between the two sidebars",
  );
});

test("map diagnostic handle exposes the instance and style validation errors", () => {
  const globe = read("components/osint-globe.tsx");
  assert.ok(globe.includes("__osintMap"), "the browser checks need the map instance handle");
  assert.ok(globe.includes("__osintMapErrors"), "style validation errors must be captured for the browser checks");
  assert.ok(!globe.includes("rotateTo("), "idle bearing rotation invalidates symbol placement and starves the globe");
});

test("viewport refresh is debounced/coalesced with bounded concurrency and lazy snapshots", () => {
  const globe = read("components/osint-globe.tsx");
  assert.match(globe, /const MAX_PARALLEL_FEEDS = 3;/);
  assert.match(globe, /const MAX_PARALLEL_SNAPSHOTS = 2;/);
  assert.match(globe, /const VIEW_REFRESH_DEBOUNCE_MS = 600;/);
  assert.ok(globe.includes("if (nextQuery === currentQuery) return;"), "duplicate viewport refresh is skipped");
  assert.ok(globe.includes("controller.abort()") && globe.includes("staleAborts"), "stale viewport fetches are cancelled");
  assert.ok(globe.includes(".filter((id) => activeRef.current[id])"), "snapshot streams active layers only");
  assert.ok(globe.includes("snapshotLayerRef.current?.(id)"), "snapshot layers load lazily when enabled");
});

test("seismicLive is removed from every layer surface and snapshot", () => {
  const data = read("lib/osint-data.ts");
  assert.ok(!data.includes("seismicLive"));
  assert.ok(data.includes('"seismic"'));
  assert.ok(data.includes('{ id: "seismic"'));
  const index = read("lib/feeds/index.ts");
  assert.ok(!index.includes("seismicLive"));
  assert.ok(!index.includes("FEED_ALIASES"));
  const route = read("app/api/feeds/[id]/route.ts");
  assert.ok(route.includes("seismicLive") && route.includes("status: 404"), "retired alias answers 404");
  const snapshot = JSON.parse(read("data/snapshot/demonstration-snapshot.json"));
  assert.equal(Object.keys(snapshot.layers).length, 16);
  assert.ok("seismic" in snapshot.layers);
  assert.ok(!("seismicLive" in snapshot.layers));
  assert.equal(snapshot.observations, Object.values(snapshot.layers).reduce((sum, layer) => sum + layer.features.features.length, 0));
  assert.ok(!existsSync(new URL("../public/icons/osint-seismicLive.png", import.meta.url)));
  const docs = read("AGENTS.md") + read("README.md");
  assert.ok(!docs.includes("seismicLive"));
  assert.ok(docs.includes("16"));
  const dict = read("lib/dictionaries.ts");
  assert.ok(!dict.includes("seismicLive"));
  assert.ok(dict.includes("USGS / EMSC earthquake feeds"));
  const capture = read("scripts/capture-snapshot.mjs");
  assert.ok(!capture.includes("seismicLive"));
});

test("first-use guide copy exists in all seven locales", () => {
  const ui = read("components/osint-ui-strings.ts");
  for (const field of ["guideTitle", "guideStepSearch", "guideStepLayer", "guideStepMarker", "guideDismiss", "toolsTitle", "toolsOpen", "tickerHide", "tickerShow"]) {
    assert.equal(countMatches(ui, new RegExp(`${field}:`, "g")), 8, `${field} must be declared once plus seven locales`);
  }
  const globe = read("components/osint-globe.tsx");
  assert.ok(globe.includes("osint-guide-dismissed-v1"));
  assert.ok(globe.includes("localStorage"));
});

test("scope framing replaces limitation wording in seven locales and README", () => {
  const about = read("components/osint-about-strings.ts");
  assert.ok(!/limitationsTitle|limitationsBody/.test(about));
  assert.equal(countMatches(about, /scopeTitle["']?:/g), 8);
  assert.equal(countMatches(about, /scopeBody["']?:/g), 8);
  for (const bad of ['"Limitations"', '"Limites"', '"Limitaciones"', '"Grenzen"', '"制限"', '"Limitações"', '"Mipaka"']) {
    assert.ok(!about.includes(bad), `old limitation heading remains: ${bad}`);
  }
  const panel = read("components/about-panel.tsx");
  assert.ok(!panel.includes("limitationsTitle") && !panel.includes("limitationsBody"));
  assert.ok(!/border-(amber|red)-400/.test(panel), "no warning-card borders in the About drawer");
  const pages = read("components/info-pages.tsx");
  assert.ok(!/Known limits|Technical limits|Limitations/.test(pages));
  assert.ok(pages.includes("Coverage and operating scope"));
  assert.ok(pages.includes("Operating scope"));
  assert.ok(!pages.includes("[!]"));
  const readme = read("README.md");
  assert.ok(!/Limitations|Known limitations|Technical limits/.test(readme));
  assert.ok(readme.includes("## Coverage and operating scope"));
  assert.ok(!readme.includes("docs/third-party-libraries.md"));
  assert.ok(readme.includes("## How this was built"));
  assert.ok(readme.includes("I built this project and maintain it. Commits are authored by me, Andrew Aliela."));
  assert.ok(pages.includes("I built this project and maintain it. Commits are authored by me."));
});

test("public copy uses first-person voice and never AI-workflow phrasing", () => {
  const banned = ["written by Andrew Aliela", "by Andrew Aliela", "agentic workflow", "human-written by Andrew Aliela"];
  for (const file of ["README.md", "components/info-pages.tsx", "components/structured-data.tsx", "components/osint-about-strings.ts", "lib/dictionaries.ts"]) {
    const text = read(file);
    for (const phrase of banned) assert.ok(!text.includes(phrase), `${file} contains banned public-copy phrase: ${phrase}`);
  }
});

test("LICENSE is the standard MIT text so license detection recognises it", () => {
  const license = read("LICENSE");
  assert.ok(license.startsWith("MIT License\n\nCopyright (c) 2026 Andrew Aliela\n"));
  assert.ok(license.includes("Permission is hereby granted, free of charge"));
  assert.ok(license.includes("THE SOFTWARE IS PROVIDED \"AS IS\""));
  assert.ok(license.trimEnd().endsWith("SOFTWARE."));
  assert.ok(!/Third-party datasets/.test(license), "extra trailing prose can defeat MIT detection");
});
