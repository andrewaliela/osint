# osint

An independent Open Source Intelligence platform by Andrew Aliela: public observations from open sources on a globe, with the source, state and freshness of every layer stated.

This is a Next.js 16.4.6 website with seven locales (`en`, `sw`, `fr`, `es`, `de`, `ja`, `pt`), SEO metadata (canonical, hreflang, JSON-LD, sitemap, robots), request-time handlers at `/api/feeds/*`, `/api/geocode`, `/api/cctv/frame` and `/api/snapshot`, and no database. Pages are prerendered; only the feed, geocode, camera and snapshot handlers are request-time. The root path detects the browser language on first visit; a compact language select in the header lets visitors switch manually, and that choice is remembered.

## What the home page is

The home page **is** a fullscreen MapLibre GL JS globe: the map canvas is fixed to the viewport and there is no page scroll. The persistent HUD is a compact top status and search bar, one collapsible left layer panel, an optional bottom intel ticker, the map attribution and the language select; on small screens the layer panel opens as a bottom sheet behind one Layers button. A dismissible first-use guide explains the three main actions (search a place, enable a layer, click a marker) and remembers its dismissal in the browser. Secondary items (UTC clock, entity count, health counters, view presets, 2D/3D and MAP/SAT modes, zoom/rotate/locate/reset, scale and ticker visibility) live in the **Tools and details** sheet. The globe comes first and is not preceded by a visible disclaimer.

About, methodology, coverage and operating scope, licensing, data handling, use cases and contact live in the **About and method drawer**, opened from the status bar (`About & method`, a compact `About` on small screens). The same copy remains in the prerendered HTML as screen-reader-only content so crawlers still read meaningful, localized page copy in all seven routes. The layer panel lists operational integrations only; unavailable, unconfigured and licensing-excluded integrations are counted in the Tools health view and listed with their reason in the About health view.

It renders live data across 17 active toggleable layers sourced through server-side `/api/feeds/*` routes: adsb.fi open data and OpenSky-linked aviation, vessel positions, CelesTrak satellites, the canonical `seismic` earthquake layer (USGS with EMSC additions), NASA FIRMS fires, GDELT news and conflict events, cyber signals, keyless CCTV catalogues, NASA EONET and NOAA space weather, Radio Browser stations, OpenStreetMap reference data and more. The default view enables all 14 non-geodata intelligence layers (aviation, maritime, satellites, CCTV, news, radio, OpenSky, Feodo, current weather, seismic, fires, space weather, conflict and cyber) through bounded progressive hydration: no more than three feeds at a time, viewport refresh debounced and snapshots streamed lazily. Geodata reference layers stay off by default and load when enabled. All 14 non-geodata layers and every sub-layer except airports are on at load; geodata layers stay off. Every legend glyph matches its map marker glyph: the 17 parent layers use family glyphs, and each of the 28 sub-layers has a genuinely unique, relevant glyph (airports use a building, not an aircraft) rasterised into its own sprite by `scripts/generate-marker-icons.mjs` from `lib/marker-icons.ts`. Markers place freely at every zoom so enabled layers are never silently hidden (collision-based declutter suppresses almost all markers in globe projection at global zoom, so it is not used). Static reference layers carry a fixed reference date and are labelled REFERENCE. Key-required, unconfigured and licence-restricted layers (nuclear, submarine cables, traffic, malware, Cloudflare radar feeds) are not part of the public catalogue. Provider keys never reach the browser.

Feed states are: `live` (fresh upstream response), `degraded` (a lower-fidelity fallback or last-good data was used), `stale` (refresh failed; last good observation served with its original timestamp), `unavailable` (no data and no cached value) and `key_missing` (keyed source has no key). A client-only `loading` state means no answer yet, and `snapshot` marks the bundled demonstration capture. No substitute records are fabricated, and nothing is presented as live collection unless a live source supplied it.

## Progressive boot and performance

The HUD and globe shell render immediately; a compact non-blocking status note reports map preparation and never covers the viewport. The basemap style is installed as soon as the style JSON is ready, without waiting for glyphs, vector tiles or optional satellite imagery. Satellite imagery is added on idle and remains an optional layer.

Feeds are viewport-aware. The browser sends `bbox=west,south,east,north&zoom=z` to `/api/feeds/{id}`; the server keeps observations intersecting the view and applies deterministic marker budgets by zoom band (500 up to z3, 2,000 up to z5, 6,000 up to z7, 15,000 above). Subsets are real observations selected evenly; no record is invented or moved. Requests without `bbox`/`zoom` keep the full feed contract for capture and contract checks. Only active layers are polled, in a bounded queue (three parallel requests). Camera movement coalesces into one refresh after 600 ms, answers requested for an older viewport are cancelled, and a view refresh only runs when the bbox/zoom query actually changed. Snapshot layers stream progressively for active layers with at most two workers; inactive and heavy layers load lazily when enabled. The client never sends `cache: "no-store"`, so CDN and browser caching remain effective.

The largest local dataset (`data/local/osm-bulk.json`) is split by `scripts/build-geodata-chunks.mjs` (run by `predev`/`prebuild`) into gzip-compressed world cells under `data/local/osm-chunks/`, which are generated and not committed. The OSM feed loads only cells intersecting the requested view; the original file is a fallback when generated cells are absent.

## Demonstration snapshot and health

A cold load used to show every layer empty until a provider answered, which read as a total outage. The build now bundles one real capture:

- `scripts/capture-snapshot.mjs` requests each layer from the same feed API and stores bounded responses in `data/snapshot/demonstration-snapshot.json` with a real `capturedAt` and each layer's original `fetchedAt`.
- `prebuild` runs the script in reuse-if-recent mode: a snapshot younger than 14 days is bundled unchanged; an older or missing one triggers one real capture. A capture only replaces the file when at least five layers return observations, so a broken upstream cannot wipe the demo.
- `npm run snapshot` forces a fresh capture. `SNAPSHOT_BASE_URL` selects the server to capture from; use the local production build to include the static reference layers.
- `/api/snapshot` serves the complete capture. `/api/snapshot/manifest` returns only the capture metadata and layer summaries, and `/api/snapshot/{layerId}` returns one layer; the client uses these two endpoints to stream the capture layer by layer after the shell is interactive. It applies a layer only when that layer has not already answered live, labels it `SNAPSHOT` with the capture time, and replaces it when a live answer arrives. A build with no capture serves an empty manifest and draws nothing extra.

The **health strip** separates integration health (did the provider answer?) from observation availability (did it return data?) and shows the latest successful collection. The About drawer repeats this as a per-layer table with provider, state, observation count and last collection. One unreachable provider is never presented as a platform outage.

## Local investigation case

The `Case` control in the status bar opens a first, deliberately small investigation slice. Selecting a marker and pressing **Add to case** stores that observation in React state for the current browser tab, with its public source, provenance, collection time, coordinates and a confidence label derived from the feed state at add time (`live` high, `degraded` or `stale` medium, `snapshot` low). The panel shows a chronological timeline, accepts case notes and a title, and exports the whole case as JSON through a browser download. There is no API route, database write or upload behind it; reloading the page clears the case. The confidence label is a source-state indicator, not an independent assessment.

## Basemap

The dark basemap is the keyless OpenFreeMap `dark` style at `https://tiles.openfreemap.org/styles/dark`. Attribution `OpenFreeMap © OpenMapTiles, data © OpenStreetMap contributors` stays in the MapLibre attribution control plus the project attribution line. The satellite basemap is NASA GIBS Blue Marble Level 8 (`https://gibs.earthdata.nasa.gov`), credited to NASA. If the CDN is unreachable, the map falls back to a minimal offline style and the status chip reads **DEGRADED**; if WebGL is unavailable a readable **DEGRADED** panel replaces the map.

## Local development

```bash
npm ci
npm run dev
```

`npm run predev`/`prebuild` copy the pinned MapLibre worker and its shared module into `public/vendor/maplibre/6.7.0/`. These files are committed so a build that skips lifecycle scripts still serves a working map. The client calls `maplibregl.setWorkerUrl()` against that local path; no CDN worker and no API key are used.

`npm run build && npm run start` serves the production build locally on port 3000. The production image runs `next start`.

The security policy in `next.config.ts` keeps the existing hardening and a narrow `connect-src` allowlist for the basemap, satellite imagery, terrain and the optional USGS feed, plus an explicit `worker-src 'self'`. No other origin is granted script, style, font or network access.

## Environment variables

Two classes of configuration exist and must not be mixed.

### Build-time public values (`NEXT_PUBLIC_*`)

The canonical origin is read at build time (Next.js inlines `NEXT_PUBLIC_*` into client JavaScript). No third-party analytics, pixel or verification script is loaded.

| Variable | Purpose | Behaviour when set |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_ORIGIN` | Canonical origin for canonical URLs, hreflang, sitemap, robots and JSON-LD | Defaults to `https://osint.andrewaliela.com` |

The only measurement is the first-party `/telemetry.js` beacon, which posts Web Vitals and script errors to the workspace metrics endpoint without cookies, identifiers or third-party domains.

### Server-side feed keys (never `NEXT_PUBLIC_*`)

The feed handlers read these at runtime from the process environment. All are optional; licences and attribution are recorded in `data/local/LICENSES.md`.

| Variable | Feed | Value needed |
| --- | --- | --- |
| `AISSTREAM_API_KEY` | Live vessels via AISStream.io WebSocket | Required to enable that layer |
| `FIRMS_MAP_KEY` | NASA FIRMS area fires | Optional; keyless global CSV already used |
| `LL2_API_TOKEN` | Launch Library 2 launches | Optional courtesy/token |
| `TOMTOM_API_KEY` | TomTom live traffic flow | Required to enable that layer |
| `CLOUDFLARE_API_TOKEN` | Cloudflare Radar signals | Required to enable that layer |
| `TFL_APP_KEY` | TfL CCTV cameras | Optional; raises the rate limit |

Locally, copy the names from `.env.example` into an untracked `.env.local` (or export them in the shell) before `npm run dev`; `.env.local` is gitignored. In production, supply them to the Compose service environment. Never commit real values.

Do **not** add a `NEXT_PUBLIC_` prefix to any of these keys. A missing or blank key is safe: that layer reports `key_missing` and shows no fake data.

## Verification

```bash
node scripts/check-secrets.mjs
node scripts/check-i18n.mjs
node --test scripts/check-performance.mjs
node scripts/check-default-view.mjs
node --test scripts/check-hud.mjs
node scripts/check-globe.mjs
npm run lint
npm run build
```

Performance target: LCP under 2.5 s and globe interactive under 3 s on desktop and mobile cold loads. The regression guard `scripts/check-performance.mjs` covers viewport filtering, zoom budgets, progressive snapshot access, geodata chunk selection and the non-blocking boot guards; `scripts/check-hud.mjs` covers HUD layout/cascade invariants and `scripts/check-globe.mjs` runs viewport, overlap, console and performance checks in headless Chrome when Playwright is available. Browser measurements are recorded per change with desktop/mobile and throttled-network runs.

The build prerenders all seven locale pages and emits the request-time `/api/feeds/*`, `/api/geocode`, `/api/cctv/frame`, `/api/snapshot` and `/health` handlers. Browser verification uses `next start` and headless Chrome at 1440x900, 1366x768, 1024x768, 768x1024 and 390x844, checking page and console errors, horizontal overflow, HUD overlap, fullscreen geometry, language control visibility, the About drawer, the Tools sheet, feed-state chips and the snapshot label.

## Deployment

The public site is `osint.andrewaliela.com`. The repository keeps `main` only; validated `main` commits are promoted by operator pins. The image copies the unencumbered static reference data and the bundled snapshot into the runtime container; the TeleGeography cable files are not copied or served because that data licence is not held.

## How this was built

This project was built with an approximately 99% agentic workflow under Andrew Aliela’s direction and review. Commits are authored by Andrew Aliela.

## Coverage and operating scope

Coverage reflects what each public provider returns in the current view. Aircraft availability depends on the public ADS-B network; maritime AIS can report no vessels while a stream is connected; satellite positions derive from propagated orbital elements; static reference layers carry a fixed reference date and are labelled REFERENCE; camera points are catalogue locations rather than fields of view. Key-required, unconfigured and licence-restricted sources are outside the public catalogue. Public request handlers are rate limited per source address and answer HTTP 429 with `Retry-After` above the limit. When WebGL is unavailable, the map area shows a status panel and the layer list remains available. No record is invented when a source is missing.

## Licence and acceptable use

The application code is MIT licensed; see `LICENSE`. Bundled third-party datasets keep their own licences and attribution in `data/local/LICENSES.md`. The public view has an acceptable-use page at `/acceptable-use/` (all seven locales) and a visible misuse-report contact.

## Rate limits and telemetry

Public feed, search, snapshot and camera handlers apply per-source-address rate limits and return HTTP 429 with `Retry-After` above them. The first-party `/telemetry.js` beacon sends page views without query strings, Web Vitals and script errors only when Do Not Track is not set; no cookies, identifiers or third-party trackers are used, and the privacy page discloses the 30-day Vitals and 90-day error retention.

## Documentation

`AGENTS.md` holds agent-facing rules only. Public documentation lives on the `/docs/` route of the site.
