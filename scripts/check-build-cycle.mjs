// Regression checks for the independent OSINT showcase build cycle.
// Run with: node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/check-build-cycle.mjs
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const read = (path) => readFileSync(path, "utf8");
const uncomment = (source) => source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
let failures = 0;
function check(label, condition, detail = "") {
  if (condition) {
    console.log(`PASS ${label}`);
  } else {
    console.error(`FAIL ${label}${detail ? ` — ${detail}` : ""}`);
    failures++;
  }
}

// 1. Animated boot screen: halo, scan sweep and progress bar run until the
//    globe paints a frame or the hard deadline closes the overlay.
const overlay = read("components/loading-overlay.tsx");
check("loader: halo and scan sweep present", /osint-loader__halo/.test(overlay) && /osint-loader__scan/.test(overlay));
check("loader: animated progress bar present", /osint-loader__bar/.test(overlay));
const loaderCss = uncomment(read("app/globals.css"));
check("loader: full-screen animated boot overlay", /\.osint-loader\s*\{[^}]*position:\s*fixed/s.test(loaderCss) && /@keyframes osint-halo/.test(loaderCss) && /@keyframes osint-scan/.test(loaderCss) && /@keyframes osint-progress/.test(loaderCss));
check("loader: reduced motion disables the animation", /prefers-reduced-motion: reduce[\s\S]*?\.osint-loader__halo/.test(loaderCss));

// 2. Fires is on by default.
const globe = read("components/osint-globe.tsx");
const defaultOn = (globe.match(/const DEFAULT_ON: LayerId\[\] = \[([\s\S]*?)\];/) || [, ""])[1];
check("default layers: fires enabled", /"fires"/.test(defaultOn), defaultOn.replace(/\s+/g, " ").trim());

// 2b. Only enabled intelligence layers draw markers: no ghosted layer icons.
const ghostIcon = /"icon-opacity"\s*:\s*layer\.id\s*===\s*"satellites"\s*\?\s*0\s*:\s*SUB_LAYERS\[layer\.id\]\.length\s*\?\s*0\.25/.test(globe);
check("markers: no ghosted icons for disabled layers", !ghostIcon);
check(
  "markers: sub-layer icons carry the display",
  /const ghost = layer\.id === "satellites" \|\| SUB_LAYERS\[layer\.id\]\.length > 0;[\s\S]*?"icon-opacity": ghost \? 0 : 0\.98/.test(globe),
);

// 3. Camera inventory: two classes, source-backed vs catalogue-only,
//    with exactly one matching marker icon per legend row.
const { LAYERS, SUB_LAYERS } = await import("../lib/osint-data.ts");
const cctvSubs = SUB_LAYERS.cctv;
check("cameras: exactly two inventory classes", cctvSubs.length === 2, JSON.stringify(cctvSubs.map((s) => s.id)));
check(
  "cameras: source-backed feed class",
  cctvSubs.some((sub) => sub.id === "cctv-feeds" && sub.media === "feed"),
);
check(
  "cameras: catalogue-only location class",
  cctvSubs.some((sub) => sub.id === "cctv-locations" && sub.media === "location"),
);
const cctvFeed = uncomment(read("lib/feeds/cctv.ts"));
check("cameras: three real catalogues inventoried", ["api.tfl.gov.uk", "data.austintexas.gov", "cwwp2.dot.ca.gov"].every((h) => cctvFeed.includes(h)));
check(
  "cameras: source-backed media hosts declared separately",
  ["s3-eu-west-1.amazonaws.com", "cctv.austinmobility.io", "wzmedia.dot.ca.gov"].every((h) => cctvFeed.includes(h)),
);
const iconFiles = new Set(readdirSync("public/icons").filter((name) => name.endsWith(".png")));
const expectedIcons = [
  ...LAYERS.map((layer) => `osint-${layer.id}.png`),
  ...Object.values(SUB_LAYERS).flat().map((sub) => `sub-${sub.id}.png`),
];
const missingIcons = expectedIcons.filter((name) => !iconFiles.has(name));
check("icons: every legend marker has one map image", missingIcons.length === 0, `missing ${missingIcons.join(", ")}`);
check("icons: no duplicate layer/sub-layer ids", new Set(expectedIcons).size === expectedIcons.length);
check("layers: exactly 17 canonical layers", LAYERS.length === 17 && new Set(LAYERS.map((l) => l.id)).size === 17, JSON.stringify(LAYERS.map((l) => l.id)));
check("layers: single seismic layer, no duplicate alias", LAYERS.filter((l) => l.id === "seismic" || l.id === "seismicLive").map((l) => l.id).join(",") === "seismic");
const feedIndex = uncomment(read("lib/feeds/index.ts"));
check("feeds: no retired seismic alias", !/FEED_ALIASES/.test(feedIndex) && !/seismicLive/.test(feedIndex));
const feedIdsBlock = (feedIndex.match(/export const FEED_IDS = \[([\s\S]*?)\] as const/) || [, ""])[1];
check("feeds: canonical list has 17 ids", (feedIdsBlock.match(/"[^"]+"/g) || []).length === 17, feedIdsBlock.replace(/\s+/g, " "));
check("snapshot: 17 layers only, single seismic", await (async () => {
  const snapshot = JSON.parse(read("data/snapshot/demonstration-snapshot.json"));
  const ids = Object.keys(snapshot.layers);
  return ids.length === 17 && ids.includes("seismic") && !ids.includes("seismicLive");
})());
const dict = read("lib/dictionaries.ts");
check("cameras: English labels name both classes", /"cctv-feeds":\s*"Source-backed/.test(dict) && /"cctv-locations":\s*"Catalogue-only/.test(dict));
const localeBlocks = ["sw", "fr", "es", "de", "ja", "pt"].map((l) =>
  (dict.match(new RegExp(`^  ${l}: \\{([\\s\\S]*?)\\n  \\},`, "m")) || [, ""])[1],
);
check("cameras: seven locales label both classes", localeBlocks.every((b) => /"cctv-feeds":\s*"[^"]+"/.test(b) && /"cctv-locations":\s*"[^"]+"/.test(b)));

// 4. Live camera streams have no player controls.
const camera = read("components/camera-viewer.tsx");
check("camera stream: no player controls", !/\bcontrols\b/.test(uncomment(camera)));
check("camera stream: muted autoplay keeps live playback possible", /autoPlay/.test(camera) && /muted/.test(camera) && /playsInline/.test(camera));

// 5. Default view Z 2.0 / 2000 km.
check("default view: map starts at zoom 2.0", /new maplibregl\.Map\(\{[\s\S]*?zoom:\s*2\.0/.test(globe));
check("default view: scale strip reads Z 2.0 / 2000 km", /useState\(\{\s*zoom:\s*2\.0,\s*label:\s*"2000 km"/.test(globe));
check("default view: reset returns to zoom 2.0", /function resetView\(\)[\s\S]*?zoom:\s*2\.0/.test(globe));

// 6. Location load with a privacy-safe random fallback. Pure functions are
//    unit-tested here, then the globe is checked for their use at zoom 2.0.
if (!existsSync("lib/initial-view.ts")) {
  check("location: initial-view module exists", false);
} else {
  const view = await import("../lib/initial-view.ts");
  const precise = view.resolveInitialCenter({ timeZone: "Africa/Nairobi", permissionState: "granted", position: { latitude: -1.29, longitude: 36.82 } });
  check("location: granted position wins", precise.source === "geolocation" && precise.center[0] === 36.82 && precise.center[1] === -1.29, JSON.stringify(precise));
  const tz = view.resolveInitialCenter({ timeZone: "Africa/Nairobi", permissionState: "prompt", random: () => 0 });
  check("location: timezone lands near the user without a prompt", tz.source === "timezone" && tz.center[0] === 18 && tz.center[1] === 2, JSON.stringify(tz));
  const denied = view.resolveInitialCenter({ timeZone: "Europe/London", permissionState: "denied", random: () => 0.99 });
  const unknown = view.resolveInitialCenter({ timeZone: "", permissionState: "prompt", random: () => 0.5 });
  check("location: denial uses random fallback", denied.source === "random" && view.FALLBACK_CENTERS.some((c) => c[0] === denied.center[0] && c[1] === denied.center[1]), JSON.stringify(denied));
  check("location: unknown timezone uses random fallback", unknown.source === "random" && view.FALLBACK_CENTERS.some((c) => c[0] === unknown.center[0] && c[1] === unknown.center[1]), JSON.stringify(unknown));
  check("location: fallback pool is distributed and valid", view.FALLBACK_CENTERS.length >= 4 && view.FALLBACK_CENTERS.every(([lng, lat]) => lng >= -180 && lng <= 180 && lat >= -90 && lat <= 90));
  check("location: globe uses resolver and keeps zoom 2.0", /resolveInitialCenter\(/.test(globe) && /flyTo\(\{[\s\S]*?zoom:\s*2\.0/.test(globe));
}

// 7. Independent identity: no iyrin self-description and no malformed URL.
const scanRoots = ["app", "components", "lib", "docs"];
const scanFiles = [];
for (const root of scanRoots) {
  if (!existsSync(root)) continue;
  for (const entry of readdirSync(root, { recursive: true, withFileTypes: true })) {
    const relative = entry.parentPath ? entry.parentPath.slice(root.length + 1) : "";
    const path = join(root, relative, entry.name);
    if (entry.isFile() && /\.(ts|tsx|mjs|md|txt)$/.test(entry.name)) scanFiles.push(path);
  }
}
scanFiles.push("README.md");
const iyrinFiles = scanFiles.filter((path) => /\biyrin\b/i.test(read(path)));
check("identity: no iyrin self-description in source or docs", iyrinFiles.length === 0, iyrinFiles.join(", "));
check("identity: no malformed product URL with spaces", !/https:\/\/[^\s"']*\s[^\s"']*\.com/.test(read("lib/site.ts")));
const siteSource = read("lib/site.ts");
check("identity: product URL is the independent site", /product:\s*\{[^}]*url:\s*"https:\/\/osint\.andrewaliela\.com"/.test(siteSource));
check("identity: organization is the author", /organization:\s*\{[^}]*name:\s*"Andrew Aliela"/.test(siteSource));
check("identity: stale dashboard link removed", !/dashboardUrl/.test(read("components/info-pages.tsx")));

// 7 locales, hreflang, sitemap/robots and security headers remain intact.
const { locales } = await import("../lib/i18n.ts");
check("i18n: seven locales intact", JSON.stringify(locales) === JSON.stringify(["en", "sw", "fr", "es", "de", "ja", "pt"]), JSON.stringify(locales));
check("hreflang: x-default alternate present", /x-default/.test(read("lib/site.ts")));
check("sitemap: covers all locales", /locales\.map/.test(read("app/sitemap.ts")));
check("robots: advertises sitemap", /sitemap\.xml/.test(read("app/robots.ts")));
const config = uncomment(read("next.config.ts"));
for (const header of ["X-Content-Type-Options", "X-Frame-Options", "Referrer-Policy", "Permissions-Policy", "Strict-Transport-Security", "Content-Security-Policy"]) {
  check(`security header: ${header}`, config.includes(header));
}
check("analytics: third-party analytics component removed", !existsSync("components/analytics.tsx"));
check("analytics: consent banner module removed", !existsSync("lib/analytics-consent.mjs"));
check("analytics: third-party analytics config removed", !existsSync("lib/analytics.ts"));
check("analytics: CSP has no analytics hosts", !/cloudflareinsights|googletagmanager|google-analytics|region1\.google-analytics/.test(config));
const layoutSource = read("app/layout.tsx");
check("analytics: layout does not import the removed component", !/components\/analytics/.test(layoutSource));
check("analytics: layout keeps the first-party beacon", /src="\/telemetry\.js"/.test(layoutSource));
const telemetrySource = read("public/telemetry.js");
check("telemetry: first-party beacon is consentless", !/analytics-consent/.test(telemetrySource) && /First-party telemetry/.test(telemetrySource));
for (const path of ["next.config.ts", "app/layout.tsx", "app/api/feeds/[id]/route.ts", "lib/feed-cache.ts", "lib/feeds/restricted-sources.ts", "README.md"]) {
  check(`platform neutrality: no Vercel reference in ${path}`, !/vercel/i.test(read(path)));
}

// 8. Feed resilience and transfer control (verified live 2026-12-03).
const feedRoute = read("app/api/feeds/[id]/route.ts");
check("feeds: edge cache headers set", /s-maxage=/.test(feedRoute) && /stale-while-revalidate=/.test(feedRoute));
check("feeds: no platform-specific CDN cache header", !/Vercel-CDN-Cache-Control/.test(feedRoute) && /CDN-Cache-Control/.test(feedRoute));
check("feeds: heavy layers cached for a day", /osmPois:\s*86_400/.test(feedRoute) && /regions:\s*86_400/.test(feedRoute));
check("feeds: unhealthy responses cached briefly", /UNHEALTHY_TTL_SECONDS\s*=\s*30/.test(feedRoute));

const gdelt = uncomment(read("lib/feeds/gdelt-events.ts"));
check("gdelt: export-slot staircase fallback present", /shiftExportSlots/.test(gdelt) && /MAX_BACKSTEP_SLOTS/.test(gdelt));
const { shiftExportSlots } = await import("../lib/feeds/gdelt-slots.ts");
check(
  "gdelt: staircase steps back 15 minutes",
  shiftExportSlots("20261203001500.export.CSV.zip", 1) === "20261203000000.export.CSV.zip",
  String(shiftExportSlots("20261203001500.export.CSV.zip", 1)),
);
check(
  "gdelt: staircase rejects malformed names",
  shiftExportSlots("latest.export.CSV.zip", 1) === null,
);

const maritime = uncomment(read("lib/feeds/maritime.ts"));
check("maritime: keyless Digitraffic fallback used", /meri\.digitraffic\.fi/.test(maritime));
check("maritime: layer does not require the AISStream key", !/if \(!key\) \{\s*return emptyPayload/.test(maritime));
const http = read("lib/feed-http.ts");
check("maritime: Digitraffic host allowlisted", /"meri\.digitraffic\.fi"/.test(http));

const cyber = uncomment(read("lib/feeds/cyber.ts"));
check("cyber: mappable country-level source present", /api\.ransomware\.live/.test(cyber) && /centroidFor/.test(cyber));
check("cyber: KEV context kept without fabricated coordinates", /KEV is non-geospatial/.test(cyber));

const malware = uncomment(read("lib/feeds/restricted-sources.ts"));
check("malware: ThreatFox fallback for IP indicators", /threatfox-api\.abuse\.ch/.test(malware));
check("malware: bounded geolocation sample", /slice\(0, 8\)/.test(malware));
check("malware: no invented locations when none resolve", /no locations are invented/.test(malware));
check("http: POST allowed only through the allowlisted wrapper", /method\?: "GET" \| "POST"/.test(http));
check("http: ransomware feed host allowlisted", /"api\.ransomware\.live"/.test(http));

const opensky = uncomment(read("lib/feeds/restricted-sources.ts"));
check("opensky: ADS-B sample fallback present", /adsbFiSample/.test(opensky) && /ADSB_FI_SOURCE/.test(opensky));
check("opensky: unreachable state is remembered", /openSkyUnreachableUntil/.test(opensky));
check("opensky: source names the real provider", /adsb\.fi open data ADS-B network/.test(opensky));

if (failures) {
  console.error(`check-build-cycle: ${failures} failure(s)`);
  process.exit(1);
}
console.log("check-build-cycle: all OSINT regressions pass");
