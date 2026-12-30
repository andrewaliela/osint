#!/usr/bin/env node
/**
 * Browser verification for the OSINT globe HUD.
 *
 * Runs at desktop, tablet and mobile viewports against `next start` (or BASE_URL)
 * and checks: zero console/page errors, zero horizontal overflow, no unintended
 * overlap between persistent HUD panels, no dead desktop/mobile layer toggle,
 * working search/layers/tools/ticker/guide controls, bounded feed/snapshot
 * concurrency, lazy loading of inactive/heavy layers and long-task timings.
 *
 * Playwright is optional. Use `npm install -D playwright` or point
 * PLAYWRIGHT_MODULE at a package.json file in a project where playwright is
 * installed, for example:
 *   PLAYWRIGHT_MODULE=/path/to/project/package.json node scripts/check-globe.mjs
 * The script resolves `playwright` relative to that package.json.
 */
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import process from "node:process";

const ROOT = path.resolve(import.meta.dirname, "..");
const EVIDENCE_DIR = process.env.GLOBE_EVIDENCE_DIR ?? "/tmp/opencode/osint-globe-evidence";
const VIEWPORTS = [
  { name: "1440x900", width: 1440, height: 900 },
  { name: "1366x768", width: 1366, height: 768 },
  { name: "1024x768", width: 1024, height: 768 },
  { name: "768x1024", width: 768, height: 1024 },
  { name: "390x844", width: 390, height: 844 },
  { name: "320x700", width: 320, height: 700 },
];

/**
 * Floor for placed OSINT markers at the initial global zoom. Feeds loading is
 * not marker rendering: the engine silently drops any layer whose layout fails
 * style validation, and a dropped layer leaves an empty globe behind a fully
 * populated HUD. This harness stubs feeds with 2 features each (22 markers
 * across the default carriers), so the floor is fixture-scaled; real-feed
 * density is verified separately against the built server.
 */
const MIN_GLOBAL_MARKERS = 15;
const TINY_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
  "base64",
);
const MIN_STYLE = {
  version: 8,
  name: "osint-test-style",
  sources: {},
  layers: [{ id: "background", type: "background", paint: { "background-color": "#04040A" } }],
};
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function loadPlaywright() {
  try {
    return await import("playwright");
  } catch {
    // Optional explicit module location.
  }
  const modulePackage = process.env.PLAYWRIGHT_MODULE;
  if (modulePackage) {
    try {
      const require = createRequire(path.resolve(modulePackage));
      return require("playwright");
    } catch {
      // Fall through to the skip message.
    }
  }
  return null;
}

const playwright = await loadPlaywright();
if (!playwright) {
  console.log("check-globe: Playwright not found; skipping browser checks.");
  console.log("check-globe: install playwright or set PLAYWRIGHT_MODULE=/path/to/package.json");
  process.exit(0);
}

let server = null;
let base = process.env.BASE_URL ?? "";

async function waitForServer(url) {
  const deadline = Date.now() + 45_000;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(`${url}/health`);
      if (response.ok) return;
    } catch {
      // Server still starting.
    }
    await sleep(300);
  }
  throw new Error(`server did not become ready at ${url}`);
}

if (!base) {
  const port = Number(process.env.PORT ?? 3210);
  base = `http://127.0.0.1:${port}`;
  server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(port)], {
    cwd: ROOT,
    env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  server.stdout?.resume();
  server.stderr?.resume();
  await waitForServer(base);
}
base = base.replace(/\/$/, "");

function fixtureFeatures(id) {
  return [0, 1].map((index) => ({
    type: "Feature",
    id: `${id}-${index}`,
    geometry: { type: "Point", coordinates: [18 + index * 0.4, 2 + index * 0.3] },
    properties: { id: `${id}-${index}`, name: `${id} ${index + 1}`, detail: "Fixture observation", category: id },
  }));
}

const chrome = playwright.chromium ?? playwright.default?.chromium;
let browser;
try {
  browser = await chrome.launch({ channel: process.env.CHROME_CHANNEL ?? "chrome", headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
} catch {
  browser = await chrome.launch({ executablePath: process.env.CHROME_PATH ?? "/usr/bin/google-chrome", headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
}

await mkdir(EVIDENCE_DIR, { recursive: true });
const report = { base, viewports: [], failures: [] };
function fail(message) {
  report.failures.push(message);
  console.error(`FAIL ${message}`);
}
function pass(message) {
  console.log(`PASS ${message}`);
}

async function waitUntil(predicate, timeoutMs = 5000, interval = 50) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (predicate()) return true;
    await sleep(interval);
  }
  return predicate();
}

async function measure(page) {
  return page.evaluate(() => {
    const selectors = [
      ["status-bar", '[data-testid="osint-status-bar"]'],
      ["search", '[data-testid="osint-search"]'],
      ["language", ".osint-language"],
      ["layer-rail", '[data-testid="osint-layer-rail"]'],
      ["header-menu", '[data-testid="osint-header-menu"]'],
      ["mobile-panel", '[data-testid="osint-mobile-panel"]'],
      ["mobile-tools", '[data-testid="osint-mobile-tools-panel"]'],
      ["ticker", '[data-testid="osint-ticker"]'],
      ["tools-panel", '[data-testid="osint-tools-panel"]'],
      ["selection-card", '[data-testid="osint-selection-card"]'],
      ["search-selection", '[data-testid="osint-search-selection"]'],
      ["guide", '[data-testid="osint-guide"]'],
      ["attribution", ".maplibregl-ctrl-bottom-right"],
    ];
    const visible = [];
    for (const [name, selector] of selectors) {
      const element = document.querySelector(selector);
      if (!element) continue;
      const style = getComputedStyle(element);
      const rect = element.getBoundingClientRect();
      if (style.display === "none" || style.visibility === "hidden" || Number(style.opacity) === 0 || rect.width < 2 || rect.height < 2) continue;
      visible.push({
        name,
        selector,
        left: rect.left,
        top: rect.top,
        right: rect.right,
        bottom: rect.bottom,
        width: rect.width,
        height: rect.height,
      });
    }
    const overlaps = [];
    for (let i = 0; i < visible.length; i += 1) {
      for (let j = i + 1; j < visible.length; j += 1) {
        const a = visible[i];
        const b = visible[j];
        const w = Math.min(a.right, b.right) - Math.max(a.left, b.left);
        const h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        if (w > 1 && h > 1) overlaps.push({ a: a.name, b: b.name, width: Math.round(w), height: Math.round(h) });
      }
    }
    const outOfBounds = visible
      .filter((v) => v.left < -1 || v.right > window.innerWidth + 1 || v.top < -1 || v.bottom > window.innerHeight + 1)
      .map((v) => ({ name: v.name, left: Math.round(v.left), top: Math.round(v.top), right: Math.round(v.right), bottom: Math.round(v.bottom) }));
    const toggle = document.querySelector('[data-testid="osint-menu-toggle"]');
    const rail = document.querySelector('[data-testid="osint-layer-rail"]');
    return {
      innerWidth: window.innerWidth,
      innerHeight: window.innerHeight,
      scrollWidth: document.documentElement.scrollWidth,
      bodyScrollWidth: document.body.scrollWidth,
      visible,
      overlaps,
      outOfBounds,
      menuToggleDisplay: toggle ? getComputedStyle(toggle).display : "missing",
      railDisplay: rail ? getComputedStyle(rail).display : "missing",
      toolsPanelDisplay: document.querySelector('[data-testid="osint-tools-panel"]') ? getComputedStyle(document.querySelector('[data-testid="osint-tools-panel"]')).display : "missing",
      longTasks: Array.isArray(window.__osintLongTasks) ? window.__osintLongTasks : [],
    };
  });
}

function assertLayout(label, metrics) {
  const before = report.failures.length;
  if (metrics.scrollWidth > metrics.innerWidth + 1 || metrics.bodyScrollWidth > metrics.innerWidth + 1) {
    fail(`${label}: horizontal overflow scrollWidth=${metrics.scrollWidth} body=${metrics.bodyScrollWidth} viewport=${metrics.innerWidth}`);
  }
  if (metrics.outOfBounds.length) fail(`${label}: out-of-bounds HUD panels ${JSON.stringify(metrics.outOfBounds)}`);
  if (metrics.overlaps.length) fail(`${label}: overlapping HUD panels ${JSON.stringify(metrics.overlaps)}`);
  if (report.failures.length === before) pass(`${label}: no horizontal overflow, no out-of-bounds panels, zero HUD panel overlaps (${metrics.visible.length} panels)`);
}

try {
  for (const viewport of VIEWPORTS) {
    const label = viewport.name;
    const context = await browser.newContext({
      viewport: { width: viewport.width, height: viewport.height },
      deviceScaleFactor: 1,
      reducedMotion: "reduce",
      locale: "en-US",
    });
    const page = await context.newPage();
    const consoleErrors = [];
    const pageErrors = [];
    const failedLocal = [];
    const abortedLocal = [];
    const feedRequests = [];
    const snapshotRequests = [];
    const allLocalRequests = [];
    const trackedFeeds = new Map();
    const trackedSnapshots = new Map();
    let peakFeeds = 0;
    let peakSnapshots = 0;

    page.on("console", (message) => {
      if (message.type() === "error") consoleErrors.push(message.text());
    });
    page.on("pageerror", (error) => pageErrors.push(error.message));
    page.on("requestfailed", (request) => {
      if (!request.url().startsWith(base)) return;
      // A stale viewport fetch aborted by the app still appears as a pending
      // route handler in Node until its sleep ends; release the tracker now so
      // peak concurrency reflects live browser requests.
      for (const [id, trackedUrl] of trackedFeeds) if (trackedUrl === request.url()) trackedFeeds.delete(id);
      for (const [id, trackedUrl] of trackedSnapshots) if (trackedUrl === request.url()) trackedSnapshots.delete(id);
      const entry = `${request.method()} ${request.url()} ${request.failure()?.errorText ?? ""}`;
      if ((request.failure()?.errorText ?? "").includes("ERR_ABORTED")) abortedLocal.push(entry);
      else failedLocal.push(entry);
    });

    await page.addInitScript(() => {
      window.__osintLongTasks = [];
      try {
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            window.__osintLongTasks.push({ start: Math.round(entry.startTime), duration: Math.round(entry.duration) });
          }
        }).observe({ type: "longtask", buffered: true });
      } catch {
        // Long-task observer unavailable.
      }
      // Measure real browser-side in-flight feed/snapshot concurrency. Node
      // route handlers can outlive aborted fetches and overcount the peak.
      window.__osintConcurrency = { feeds: 0, snapshots: 0, peakFeeds: 0, peakSnapshots: 0 };
      const originalFetch = window.fetch.bind(window);
      window.fetch = (input, init) => {
        const url = typeof input === "string" ? input : input instanceof Request ? input.url : String(input);
        const isFeed = /\/api\/feeds\/[^/?]+/.test(url);
        const isSnapshot = /\/api\/snapshot\/(?!manifest)[^/?]+/.test(url);
        if (!isFeed && !isSnapshot) return originalFetch(input, init);
        const counter = window.__osintConcurrency;
        if (isFeed) { counter.feeds += 1; counter.peakFeeds = Math.max(counter.peakFeeds, counter.feeds); }
        if (isSnapshot) { counter.snapshots += 1; counter.peakSnapshots = Math.max(counter.peakSnapshots, counter.snapshots); }
        const done = () => {
          if (isFeed) counter.feeds -= 1;
          if (isSnapshot) counter.snapshots -= 1;
        };
        return originalFetch(input, init).then(
          (response) => { done(); return response; },
          (error) => { done(); throw error; },
        );
      };
    });

    await context.route("**/*", async (route) => {
      try {
        const request = route.request();
        const url = request.url();
        if (url.startsWith(base)) {
          allLocalRequests.push(url.slice(base.length));
          const feedMatch = url.match(/\/api\/feeds\/([^/?]+)/);
          if (feedMatch) {
            const id = decodeURIComponent(feedMatch[1]);
            feedRequests.push(id);
            trackedFeeds.set(id, url);
            peakFeeds = Math.max(peakFeeds, trackedFeeds.size);
            try {
              await sleep(120);
              if (id === "seismicLive") {
                if (trackedFeeds.get(id) === url) trackedFeeds.delete(id);
                await route.continue();
                return;
              }
              // Release before fulfilling: the app may queue the next feed as
              // soon as this response reaches the browser, before Node runs a
              // finally block, which would otherwise overcount concurrency.
              if (trackedFeeds.get(id) === url) trackedFeeds.delete(id);
              await route.fulfill({
                status: 200,
                contentType: "application/json",
                body: JSON.stringify({
                  id,
                  state: "live",
                  source: "Public test fixture",
                  fetchedAt: new Date().toISOString(),
                  features: { type: "FeatureCollection", features: fixtureFeatures(id) },
                }),
              });
            } finally {
              if (trackedFeeds.get(id) === url) trackedFeeds.delete(id);
            }
            return;
          }
          const snapshotMatch = url.match(/\/api\/snapshot\/(?!manifest)([^/?]+)/);
          if (snapshotMatch) {
            const id = decodeURIComponent(snapshotMatch[1]);
            snapshotRequests.push(id);
            trackedSnapshots.set(id, url);
            peakSnapshots = Math.max(peakSnapshots, trackedSnapshots.size);
            try {
              const response = await route.fetch();
              await sleep(90);
              if (trackedSnapshots.get(id) === url) trackedSnapshots.delete(id);
              await route.fulfill({ response });
            } finally {
              if (trackedSnapshots.get(id) === url) trackedSnapshots.delete(id);
            }
            return;
          }
          await route.continue();
          return;
        }
        if (url.includes("tiles.openfreemap.org/styles/dark")) {
          await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(MIN_STYLE) });
          return;
        }
        if (url.includes("gibs.earthdata.nasa.gov") || /\.(png|jpe?g|webp)(\?|$)/i.test(url)) {
          await route.fulfill({ status: 200, contentType: "image/png", body: TINY_PNG });
          return;
        }
        await route.fulfill({ status: 204, body: "" });
      } catch {
        // The page navigated or closed while a request was still in flight.
      }
    });

    await page.goto(`${base}/`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector('[data-testid="osint-globe"]', { timeout: 15_000 });
    // First-use guide appears on a first visit and is dismissible.
    await page.waitForSelector('[data-testid="osint-guide"]', { timeout: 5000 });
    const guideText = await page.locator('[data-testid="osint-guide"]').innerText();
    if (!/search/i.test(guideText) || !/layer/i.test(guideText) || !/marker/i.test(guideText)) {
      fail(`${label}: first-use guide is missing search/layer/marker steps`);
    }
    await page.locator('[data-testid="osint-guide-dismiss"]').click();
    await page.waitForSelector('[data-testid="osint-guide"]', { state: "detached" });

    // Wait for the minimal style to install, feeds to settle and snapshot layers to complete.
    await page.waitForFunction(() => {
      const globe = document.querySelector('[data-testid="osint-globe"]');
      return globe?.getAttribute("data-satellites-3d") === "installed";
    }, null, { timeout: 15_000 }).catch(() => {});
    await waitUntil(() => feedRequests.length >= 14, 12000);
    await sleep(900);

    const initialFeedRequests = [...feedRequests];
    const initialSnapshotRequests = [...snapshotRequests];
    const expectedDefaults = [
      "aviation", "maritime", "satellites", "cctv", "news", "radio",
      "opensky", "feodo", "openMeteo", "seismic", "fires", "weather",
      "conflict", "cyber",
    ];
    for (const id of expectedDefaults) {
      if (!initialFeedRequests.includes(id)) fail(`${label}: default layer ${id} was not requested`);
    }
    for (const heavy of ["infrastructure", "regions", "osmPois"]) {
      if (initialFeedRequests.includes(heavy)) fail(`${label}: geodata layer ${heavy} loaded eagerly`);
      if (initialSnapshotRequests.includes(heavy)) fail(`${label}: geodata snapshot ${heavy} loaded eagerly`);
    }
    if (initialFeedRequests.length !== 14) fail(`${label}: expected 14 initial feed requests, got ${initialFeedRequests.length} (${initialFeedRequests.join(",")})`);
    if (initialSnapshotRequests.length > 14) fail(`${label}: expected at most 14 initial snapshot layer requests, got ${initialSnapshotRequests.length}`);
    pass(`${label}: initial requests feeds=[${initialFeedRequests.join(",")}] snapshot=[${initialSnapshotRequests.join(",")}]`);

    const desktop = viewport.width >= 768;
    const layout = await measure(page);
    if ((await page.locator('[data-testid="osint-mode-map"]').getAttribute("aria-pressed")) !== "true") fail(`${label}: default basemap is not MAP`);
    if ((await page.locator('[data-testid="osint-mode-sat"]').getAttribute("aria-pressed")) !== "false") fail(`${label}: default basemap is SAT`);
    if (desktop) {
      if (layout.railDisplay === "none") fail(`${label}: desktop Intelligence Layers sidebar is hidden by default`);
      if (layout.toolsPanelDisplay === "none") fail(`${label}: desktop Tools and Details sidebar is hidden by default`);
      if (layout.menuToggleDisplay !== "none") fail(`${label}: mobile header menu is visible on desktop`);
      const rail = layout.visible.find((v) => v.name === "layer-rail");
      const tools = layout.visible.find((v) => v.name === "tools-panel");
      const search = layout.visible.find((v) => v.name === "search");
      if (rail && tools && search) {
        if (rail.height < layout.innerHeight - 60 || tools.height < layout.innerHeight - 60) fail(`${label}: sidebars do not cover the full window height (${Math.round(rail.height)}, ${Math.round(tools.height)} of ${layout.innerHeight})`);
        if (rail.left < 8 || rail.top < 8 || tools.right > layout.innerWidth - 8 || tools.top < 8) fail(`${label}: sidebars clash with page borders`);
        if (rail.bottom > layout.innerHeight - 36 || tools.bottom > layout.innerHeight - 36) fail(`${label}: sidebars clash with the footer ticker`);
        if (search.left < rail.right || search.right > tools.left) fail(`${label}: search bar does not fit between the two sidebars`);
      }
      const ticker = layout.visible.find((v) => v.name === "ticker");
      if (ticker && (ticker.left > 1 || ticker.right < layout.innerWidth - 1)) fail(`${label}: footer ticker does not span the full width (${Math.round(ticker.left)}-${Math.round(ticker.right)} of ${layout.innerWidth})`);
    } else {
      if (layout.railDisplay !== "none" || layout.toolsPanelDisplay !== "none") fail(`${label}: desktop sidebars are visible on mobile by default`);
      if (layout.menuToggleDisplay === "none") fail(`${label}: mobile header menu is hidden`);
    }
    assertLayout(label, layout);

    if (desktop) {
      // Feeds loading is not marker rendering. The engine silently drops any
      // layer whose layout fails style validation (an invalid zoom
      // expression), so assert the style kept every OSINT symbol layer, no
      // validation error fired, and real markers are placed at global zoom.
      const markers = await page.evaluate(async (minimum) => {
        const map = window.__osintMap;
        if (!map) return { fatal: "map diagnostic handle missing" };
        const expected = [
          "aviation", "sub-av-live", "sub-av-military", "sub-av-airports",
          "maritime", "satellites", "cctv", "sub-cctv-feeds", "sub-cctv-locations",
          "news", "sub-news-reports", "sub-news-geo", "radio", "infrastructure",
          "sub-infra-datacenter", "sub-infra-dam", "regions", "sub-reg-land",
          "sub-reg-marine", "sub-reg-city", "opensky", "feodo", "openMeteo",
          "osmPois", "sub-osm-hospital", "sub-osm-education", "sub-osm-power",
          "sub-osm-industrial", "sub-osm-other", "seismic", "fires", "weather",
          "sub-wx-events", "sub-wx-alerts", "sub-wx-metar", "sub-wx-pirep",
          "sub-wx-hazard", "conflict", "cyber",
        ];
        const styleIds = new Set(map.getStyle().layers.map((layer) => layer.id));
        const missing = expected.filter((id) => !styleIds.has(id));
        const present = expected.filter((id) => styleIds.has(id));
        // Ghost carriers (opacity 0: the 3D satellite layer or the filtered
        // sub-layers draw the markers) and off-by-default geodata layers are
        // asserted for presence but not counted: only visible carriers count.
        const carriers = [
          "sub-av-live", "sub-av-military", "sub-av-airports", "maritime",
          "sub-cctv-feeds", "sub-cctv-locations", "sub-news-reports", "sub-news-geo",
          "radio", "opensky", "feodo", "openMeteo", "sub-wx-events",
          "sub-wx-alerts", "sub-wx-metar", "sub-wx-pirep", "sub-wx-hazard",
          "seismic", "fires", "conflict", "cyber",
        ].filter((id) => styleIds.has(id));
        const countRendered = () => {
          let total = 0;
          const perLayer = {};
          for (const id of carriers) {
            try {
              const rows = map.queryRenderedFeatures({ layers: [id] }).length;
              perLayer[id] = rows;
              total += rows;
            } catch { /* style mid-swap */ }
          }
          return { total, perLayer };
        };
        // Progressive hydration means data (and therefore placement) keeps
        // landing for a while: every setData invalidates the symbol pass and
        // the final placement only completes after the last commit. Poll
        // generously instead of sampling a half-hydrated globe.
        let rendered = countRendered();
        for (let attempt = 0; attempt < 40 && rendered.total < minimum; attempt++) {
          await new Promise((resolve) => setTimeout(resolve, 600));
          rendered = countRendered();
        }
        const readLayout = (id, property) => {
          try { return JSON.stringify(map.getLayoutProperty(id, property)); } catch { return "missing"; }
        };
        const errors = (window.__osintMapErrors ?? []).slice();
        return {
          missing,
          rendered,
          errorCount: errors.length,
          fatalErrors: errors.filter((message) => /expression may only be used|Failed to parse|non-existing layer/i.test(message)),
          allowOverlap: readLayout("aviation", "icon-allow-overlap"),
          ghostIgnorePlacement: readLayout("satellites", "icon-ignore-placement"),
        };
      }, MIN_GLOBAL_MARKERS);
      if (markers.fatal) fail(`${label}: ${markers.fatal}`);
      if (markers.missing?.length) fail(`${label}: style dropped ${markers.missing.length} OSINT symbol layers (${markers.missing.join(",")})`);
      if (markers.fatalErrors?.length) fail(`${label}: ${markers.fatalErrors.length} style validation errors; first: ${markers.fatalErrors[0]}`);
      if (markers.rendered?.total < MIN_GLOBAL_MARKERS) fail(`${label}: only ${markers.rendered?.total} markers rendered at global zoom, expected at least ${MIN_GLOBAL_MARKERS}`);
      if (markers.allowOverlap !== "true") fail(`${label}: aviation icon-allow-overlap is ${markers.allowOverlap}`);
      if (markers.ghostIgnorePlacement !== "true") fail(`${label}: ghost satellite carrier icon-ignore-placement is ${markers.ghostIgnorePlacement}`);
      const subSprites = await page.evaluate(() => {
        const map = window.__osintMap;
        // Six satellite sub-layers are drawn by the category-coloured 3D
        // satellite layer (no 2D symbol layer); the other 22 are MapLibre
        // symbol layers carrying their own unique legend glyph sprite.
        const symbolIds = ["cctv-feeds", "cctv-locations", "av-live", "av-military", "av-airports",
          "wx-events", "wx-alerts", "wx-metar", "wx-pirep", "wx-hazard", "news-reports", "news-geo",
          "infra-datacenter", "infra-dam", "reg-land", "reg-marine", "reg-city",
          "osm-hospital", "osm-education", "osm-power", "osm-industrial", "osm-other"];
        const satelliteIds = ["sat-comms", "sat-military", "sat-navigation", "sat-earth", "sat-science", "sat-other"];
        return {
          symbol: symbolIds.map((id) => ({
            id,
            registered: map.hasImage(`sub-${id}`),
            iconImage: map.getLayer(`sub-${id}`) ? map.getLayoutProperty(`sub-${id}`, "icon-image") : null,
          })),
          satelliteRegistered: satelliteIds.filter((id) => map.hasImage(`sub-${id}`)).length,
          satelliteIds,
        };
      });
      const brokenSubSprites = subSprites.symbol.filter((row) => !row.registered || row.iconImage !== `sub-${row.id}`);
      if (brokenSubSprites.length) fail(`${label}: ${brokenSubSprites.length} sub-layer markers do not use their own unique sprite (${brokenSubSprites.map((r) => r.id).join(",")})`);
      if (subSprites.satelliteRegistered !== subSprites.satelliteIds.length) fail(`${label}: only ${subSprites.satelliteRegistered}/${subSprites.satelliteIds.length} satellite category glyphs registered`);
      pass(`${label}: ${subSprites.symbol.length} unique symbol sub-layer glyphs mapped to their markers + ${subSprites.satelliteRegistered} unique satellite category glyphs`);
      const visibleLayers = Object.entries(markers.rendered?.perLayer ?? {}).filter(([, rows]) => rows > 0).length;
      pass(`${label}: ${markers.rendered?.total} markers rendered at global zoom across ${visibleLayers} layers; map errors=${markers.errorCount}`);

      const unchecked = await page.evaluate(() => ({
        parents: [...document.querySelectorAll('label:has([data-testid^="osint-layer-icon-"]) input[type="checkbox"]:not(:checked)')]
          .map((el) => el.parentElement?.querySelector('[data-testid^="osint-layer-icon-"]')?.getAttribute("data-testid")?.replace("osint-layer-icon-", "")),
        subs: [...document.querySelectorAll('input[data-testid^="osint-sublayer-"]:not(:checked)')]
          .map((el) => el.getAttribute("data-testid")?.replace("osint-sublayer-", "")),
        checkedSubs: document.querySelectorAll('input[data-testid^="osint-sublayer-"]:checked').length,
      }));
      if ((unchecked.parents ?? []).join(",") !== "infrastructure,regions,osmPois") fail(`${label}: unchecked parent layers on load are [${(unchecked.parents ?? []).join(",")}], expected geodata only`);
      if ((unchecked.subs ?? []).join(",") !== "av-airports") fail(`${label}: unchecked sub-layers on load are [${(unchecked.subs ?? []).join(",")}], expected only av-airports`);
      pass(`${label}: on-load defaults: all 14 non-geodata layers + ${unchecked.checkedSubs} sub-layers checked; geodata and av-airports off`);
    }

    // Search flow: coordinate result reuses the details card without overlap.
    const searchInput = page.locator('[data-testid="osint-search"] input');
    await searchInput.fill("18, 2");
    await page.waitForSelector('[data-testid="osint-search-result-coordinates"]', { timeout: 3000 });
    await page.locator('[data-testid="osint-search-result-coordinates"]').click();
    await page.waitForSelector('[data-testid="osint-search-selection"]', { timeout: 3000 });
    const selectionLayout = await measure(page);
    assertLayout(`${label} (search selection)`, selectionLayout);
    await page.locator('[data-testid="osint-search-selection"] button').click();

    if (desktop) {
      // Both full-height sidebars close with a clear Close button and reopen.
      await page.locator('[data-testid="osint-layers-close"]').click();
      await page.waitForSelector('[data-testid="osint-layer-rail"]', { state: "detached" });
      await page.locator('[data-testid="osint-layers-reopen"]').click();
      await page.waitForSelector('[data-testid="osint-layer-rail"]');
      await page.locator('[data-testid="osint-tools-close"]').click();
      await page.waitForSelector('[data-testid="osint-tools-panel"]', { state: "detached" });
      await page.locator('[data-testid="osint-tools-toggle"]').click();
      await page.waitForSelector('[data-testid="osint-tools-panel"]');
      const toolsLayout = await measure(page);
      assertLayout(`${label} (both sidebars restored)`, toolsLayout);
      await page.locator('[data-testid="osint-mode-2d"]').click();
      if ((await page.locator('[data-testid="osint-mode-2d"]').getAttribute("aria-pressed")) !== "true") fail(`${label}: 2D control did not activate`);
      await page.locator('[data-testid="osint-mode-3d"]').click();
      if ((await page.locator('[data-testid="osint-mode-3d"]').getAttribute("aria-pressed")) !== "true") fail(`${label}: 3D control did not activate`);
      await page.locator('[data-testid="osint-mode-map"]').click();
      if ((await page.locator('[data-testid="osint-mode-map"]').getAttribute("aria-pressed")) !== "true") fail(`${label}: MAP control did not activate`);
      await page.locator('[data-testid="osint-mode-sat"]').click();
      if ((await page.locator('[data-testid="osint-mode-sat"]').getAttribute("aria-pressed")) !== "true") fail(`${label}: SAT control did not activate`);
      const zoomBefore = await page.locator('[data-testid="osint-scale"]').innerText();
      await page.locator('[data-testid="osint-tool-rail"] button').first().click();
      await sleep(500);
      const zoomAfter = await page.locator('[data-testid="osint-scale"]').innerText();
      if (zoomBefore === zoomAfter) fail(`${label}: zoom-in control did not change the scale readout (${zoomBefore})`);
      await page.locator('[data-testid="osint-view-europe"]').click();
      await page.waitForFunction(() => document.querySelector('[data-testid="osint-globe"]')?.getAttribute("data-view") === "europe", null, { timeout: 3000 }).catch(() => fail(`${label}: view preset did not update data-view`));
      const tickerToggle = page.locator('[data-testid="osint-ticker-toggle"]');
      const hideLabel = await tickerToggle.innerText();
      await tickerToggle.click();
      await page.waitForFunction(() => !document.querySelector('[data-testid="osint-ticker"]'), null, { timeout: 3000 }).catch(() => fail(`${label}: ticker did not hide`));
      await page.waitForFunction((before) => document.querySelector('[data-testid="osint-ticker-toggle"]')?.textContent !== before, hideLabel, { timeout: 3000 }).catch(() => fail(`${label}: ticker toggle label did not change`));
      await tickerToggle.click();
      await page.waitForSelector('[data-testid="osint-ticker"]');
      await page.waitForFunction((before) => document.querySelector('[data-testid="osint-ticker-toggle"]')?.textContent === before, hideLabel, { timeout: 3000 }).catch(() => fail(`${label}: ticker toggle label did not restore`));
      await page.locator('[data-testid="osint-guide-open"]').click();
      await page.waitForSelector('[data-testid="osint-guide"]');
      await page.locator('[data-testid="osint-guide-dismiss"]').click();
      await page.waitForSelector('[data-testid="osint-guide"]', { state: "detached" });
      pass(`${label}: symmetric sidebars, tools controls, view presets and ticker verified`);

      // Lazy loading and concurrency cap: enable the inactive geodata layers.
      await page.locator('[data-testid="osint-layer-icon-aviation"]').waitFor();
      const targets = ["regions", "infrastructure", "osmPois"];
      for (const id of targets) {
        const checkbox = page.locator(`label:has([data-testid="osint-layer-icon-${id}"]) input[type="checkbox"]`);
        await checkbox.check({ force: true });
      }
      await waitUntil(() => targets.every((id) => feedRequests.includes(id)) && targets.every((id) => snapshotRequests.includes(id)), 6000);
      for (const id of targets) {
        if (!feedRequests.includes(id)) fail(`${label}: enabling ${id} did not request its feed`);
        if (!snapshotRequests.includes(id)) fail(`${label}: enabling ${id} did not request its snapshot`);
      }
      const concurrency = await page.evaluate(() => window.__osintConcurrency ?? { peakFeeds: 0, peakSnapshots: 0 });
      peakFeeds = concurrency.peakFeeds;
      peakSnapshots = concurrency.peakSnapshots;
      pass(`${label}: lazy layers requested on enable; peak feed concurrency=${peakFeeds}, snapshot concurrency=${peakSnapshots}`);
    } else {
      // Both sidebars hidden by default; header menu opens either sheet.
      await page.locator('[data-testid="osint-menu-toggle"]').click();
      await page.waitForSelector('[data-testid="osint-header-menu"]');
      const menuLayout = await measure(page);
      assertLayout(`${label} (header menu)`, menuLayout);
      await page.locator('[data-testid="osint-menu-layers"]').click();
      await page.waitForSelector('[data-testid="osint-mobile-panel"]');
      const mobilePanelLayout = await measure(page);
      assertLayout(`${label} (mobile panel)`, mobilePanelLayout);
      await page.locator('[data-testid="osint-layers-close-mobile"]').click();
      await page.waitForSelector('[data-testid="osint-mobile-panel"]', { state: "detached" });
      await page.locator('[data-testid="osint-menu-toggle"]').click();
      await page.locator('[data-testid="osint-menu-tools"]').click();
      await page.waitForSelector('[data-testid="osint-mobile-tools-panel"]');
      const mobileToolsLayout = await measure(page);
      assertLayout(`${label} (tools open)`, mobileToolsLayout);
      await page.locator('[data-testid="osint-tools-close-mobile"]').click();
      await page.waitForSelector('[data-testid="osint-mobile-tools-panel"]', { state: "detached" });
      pass(`${label}: mobile header menu, layers sheet and Tools sheet verified`);
    }

    if (peakFeeds > 3) fail(`${label}: feed concurrency exceeded cap 3 (peak ${peakFeeds})`);
    if (peakSnapshots > 2) fail(`${label}: snapshot concurrency exceeded cap 2 (peak ${peakSnapshots})`);
    // Let any viewport-driven refresh and in-flight lazy layers settle so the
    // reload below does not cancel app requests intentionally.
    await sleep(1900);
    await waitUntil(() => trackedFeeds.size === 0 && trackedSnapshots.size === 0, 6000);
    await sleep(250);

    // First-use guide memory after reload.
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForSelector('[data-testid="osint-globe"]', { timeout: 15_000 });
    await sleep(700);
    if (await page.locator('[data-testid="osint-guide"]').count() !== 0) fail(`${label}: dismissed guide returned after reload`);

    const finalMetrics = await measure(page);
    const longTasks = finalMetrics.longTasks;
    const maxLongTask = longTasks.reduce((max, entry) => Math.max(max, entry.duration), 0);
    const longTaskTotal = longTasks.reduce((sum, entry) => sum + entry.duration, 0);
    await page.screenshot({ path: path.join(EVIDENCE_DIR, `${label}.png`), fullPage: false });

    const failBefore = report.failures.length;
    if (consoleErrors.length) fail(`${label}: console errors: ${JSON.stringify(consoleErrors.slice(0, 5))}`);
    if (pageErrors.length) fail(`${label}: page errors: ${JSON.stringify(pageErrors.slice(0, 5))}`);
    if (failedLocal.length) fail(`${label}: failed local requests: ${JSON.stringify(failedLocal.slice(0, 5))}`);
    if (maxLongTask > 400) fail(`${label}: long task exceeded 400ms (max ${maxLongTask}ms)`);
    if (report.failures.length === failBefore) {
      pass(`${label}: console errors=0 page errors=0 failed local requests=0 aborted(stale)=${abortedLocal.length} longTasks=${longTasks.length} max=${maxLongTask}ms total=${longTaskTotal}ms peakFeeds=${peakFeeds} peakSnapshots=${peakSnapshots}`);
    }

    report.viewports.push({
      viewport: label,
      initialFeedRequests,
      initialSnapshotRequests,
      feedRequests,
      snapshotRequests,
      localRequestCount: allLocalRequests.length,
      peakFeeds,
      peakSnapshots,
      longTasks,
      maxLongTask,
      consoleErrors,
      pageErrors,
      failedLocal,
      abortedLocal,
      layout: {
        visible: finalMetrics.visible.map((v) => v.name),
        overlaps: finalMetrics.overlaps,
        outOfBounds: finalMetrics.outOfBounds,
      },
    });
    await context.close();
  }
} catch (error) {
  fail(`unexpected error: ${error.stack ?? error.message}`);
} finally {
  await browser.close().catch(() => {});
  if (server) server.kill("SIGTERM");
}

console.log(`check-globe: evidence directory ${EVIDENCE_DIR}`);
console.log(`check-globe: ${report.failures.length ? `FAILED (${report.failures.length})` : "passed"}`);
await import("node:fs/promises").then(({ writeFile }) =>
  writeFile(path.join(EVIDENCE_DIR, "report.json"), `${JSON.stringify(report, null, 2)}\n`),
);
if (report.failures.length) process.exit(1);
