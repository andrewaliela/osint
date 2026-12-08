# Third-party dependencies

This document records external libraries, static assets, live data sources and their licences for the OSINT platform. It does not redefine the UI or the feed API contract.

## Evidence status

- The static foundation (Next.js 16.4.6 prerendered pages, seven locales, SEO metadata including JSON-LD and security headers) is IMPLEMENTED & VERIFIED in this workspace. The fullscreen globe, OSIRIS-based boot graphic and hidden crawlable copy are IMPLEMENTED & VERIFIED locally in headless Chrome at three viewport sizes. Deployment is performed by the host-side deploy agent; this review verified the build locally.
- The live feed layer (`/api/feeds/*`, server-side keys, `key_missing` state) is IMPLEMENTED & VERIFIED locally: the route handler exists in this checkout and `scripts/check-feeds.mjs` checks its exact contract. The CCTV frame proxy (`/api/cctv/frame`) is also implemented, with a camera-host-only SSRF allowlist; see `docs/api.md` for the request contract and verification evidence. Deployment is performed by the host-side deploy agent; this review verified the build locally.
- Every source below was assessed for a commercial public website. "SAFE" means usable in a deployed commercial product **provided the stated attribution is rendered**. "CONDITIONAL" means it needs an account holder's own key/token and, for AISStream, a terms check. "EXCLUDE" means it must not be bundled, scraped or derived from in this project.

## Review findings, 2026-12-09

- **Basemap:** CARTO now documents `?key=` on its style URLs and prices basemaps per key (free up to 5M non-commercial requests; commercial free to 1M). The keyless URL still answered on this date, but relying on it is not a published offer. Replaced with keyless OpenFreeMap dark.
- **OpenSky:** terms prohibit public operational relay without a written licence and prohibit redistribution. The `opensky` layer now uses adsb.lol and the OpenSky path is gated behind `OPENSKY_LICENSED=1`. The layer was not removed.
- **Cameras:** TfL Open Data terms permit reuse with the required attribution, which is rendered; City of Austin and Caltrans CCTV are public-agency catalogues with no prohibition found on the pages reviewed. Frames are relayed through `/api/cctv/frame`; no frame is recorded.
- **Submarine cables:** the TeleGeography route and landing-point files are CC BY-NC-SA 3.0 (NonCommercial). They are not copied into the production image while the licence is under review, so `cables` and `cableLandings` report their real unavailable state. No cable dataset is included in the bundled snapshot. This is a change in deployed behaviour and needs an owner decision if the non-commercial reading is accepted.
- **Demonstration snapshot:** `data/snapshot/demonstration-snapshot.json` is a real capture from `/api/feeds/*`, labelled and time-stamped. `scripts/capture-snapshot.mjs` refreshes it at build time when older than 14 days; `/api/snapshot` serves it. No observation is fabricated.

## Live feed configuration (server-side only)

All keyed providers are called from server-side `/api/feeds/*` handlers. The browser receives data, never credentials:

- Keys live in `.env.local` for local development and in the Compose service environment on the host. They are runtime configuration for the handler, not build-time public config.
- No key is prefixed `NEXT_PUBLIC_`: that prefix inlines the value into client JavaScript at build time, making it public and unusable for server-side WebSocket connections. An absent or blank key disables that layer only.
- Expected feed states: **`live`** (fresh upstream response), **`degraded`** (a lower-fidelity fallback was used, e.g. FIRMS area API unavailable → keyless global CSV), **`stale`** (refresh failed; last good observation served with its original `fetchedAt`, never presented as live), **`unavailable`** (no upstream data and no cached value; empty collection), and **`key_missing`** (a keyed layer has no key configured; no request is made). Bundled sample layers are **`demo`**, never live collection. A `key_missing` layer never shows fabricated data.
- Required attribution must be visible in the map attribution control, layer panel or status bar, not buried in a JavaScript-only route or this document.
- CCTV camera credits are the required TfL attribution plus "City of Austin" and "Caltrans District CCTV" (see the SAFE table). Camera poses are **unknown**: each point is the catalogue's camera location, not a field of view, and no orientation is drawn or claimed. Individual frames/streams may be unavailable even when a catalogue entry exists; a failed load is shown as an error, never as a placeholder image.

## SAFE, public-domain / open-licence sources (use with attribution)

| Source | Endpoint | Licence / terms | Required attribution | Verdict |
| --- | --- | --- | --- | --- |
| USGS earthquakes | `https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_day.geojson` | US government work, public domain; keyless | None required; courtesy "USGS Earthquake Hazards Program" | **SAFE** |
| NASA FIRMS (fires) | Area API `https://firms.modaps.eosdis.nasa.gov/api/area/csv/…`; keyless global CSV via `https://firms.modaps.eosdis.nasa.gov/download/` | NASA/EOSDIS data, public domain in the US; `FIRMS_MAP_KEY` optional and only extends area queries/limits | Acknowledge "NASA FIRMS" and EOSDIS; link `https://firms.modaps.eosdis.nasa.gov/` | **SAFE** |
| NASA EONET (natural events) | `https://eonet.gsfc.nasa.gov/api/v3/events` | NASA public-domain data; keyless | "NASA EONET" courtesy credit | **SAFE** |
| NOAA NWS / SWPC (weather alerts, space weather) | `https://api.weather.gov/alerts/active`, `https://services.swpc.noaa.gov/json/` | US government work, public domain; keyless | "NOAA NWS" / "NOAA SWPC" courtesy credit | **SAFE** |
| CISA KEV (known exploited vulnerabilities) | `https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json` | US government work, public domain; keyless | "CISA Known Exploited Vulnerabilities Catalog" | **SAFE** |
| MITRE CVE (CVE records) | `https://cveawg.mitre.org/api/cve/{CVE-ID}` | Publicly released CVE Program records (US-government-sponsored MITRE operation), no commercial restriction; keyless | Credit "CVE Program" / `cve.org` | **SAFE** |
| GDELT 2.0 (news/event signals) | `https://api.gdeltproject.org/api/v2/doc/doc?…` | Free for commercial use under the GDELT terms; keyless | Cite GDELT 2.0 **and link** `https://www.gdeltproject.org/` | **SAFE** |
| CelesTrak TLE (satellite elements) | `https://celestrak.org/NORAD/elements/gp.php?GROUP=active&FORMAT=tle` | Publicly distributed orbital elements; keyless | "CelesTrak (celestrak.org), Dr. T.S. Kelso", citation requested | **SAFE** |
| Launch Library 2 (launches) | `https://ll.thespacedevs.com/2.3.0/launch/upcoming/` | The Space Devs API; courtesy credit requested, `LL2_API_TOKEN` optional | "Launch Library 2 / The Space Devs" with `https://thespacedevs.com/llapi` | **SAFE** |
| OpenStreetMap via Overpass (points of interest) | `https://overpass-api.de/api/interpreter` | Open Database License (ODbL 1.0); keyless, respect rate limits | "© OpenStreetMap contributors" with `https://www.openstreetmap.org/copyright`; ODbL share-alike applies to derived databases | **SAFE** |
| TfL Open Data (London CCTV cameras) | Catalogue `https://api.tfl.gov.uk/Place/Type/JamCam`; JPEG frames at `https://s3-eu-west-1.amazonaws.com/jamcams.tfl.gov.uk/{id}.jpg` | TfL Open Data terms; keyless at default limit, server-only `TFL_APP_KEY` raises the catalogue quota (never sent to the browser) | **Required, verbatim:** "Powered by TfL Open Data. Contains OS data © Crown copyright and database rights" | **SAFE** |
| City of Austin / Caltrans public data | Austin Socrata catalogue `https://data.austintexas.gov/api/views/b4k4-adkb/rows.json`, JPEG frames at `https://cctv.austinmobility.io/image/{id}.jpg`; Caltrans district status `https://cwwp2.dot.ca.gov/data/dN/cctv/cctvStatusDN.json`, JPEG frames at `https://cwwp2.dot.ca.gov/data/dN/cctv/image/…`, HLS at `https://wzmedia.dot.ca.gov/…playlist.m3u8` | US municipal/state public records, generally public domain; check dataset-level terms (none used here are NC) | Cite the publishing agency: **City of Austin** and **Caltrans District CCTV**. Carry the TfL attribution above wherever TfL frames are shown. | **SAFE** |
| Radio Browser (radio stations) | `https://de1.api.radio-browser.info/json/stations/search` | Public Domain Dedication License (PDDL); keyless | "Radio Browser" courtesy credit | **SAFE** |
| Open-Meteo (weather) | `https://api.open-meteo.com/v1/forecast` | CC BY 4.0; keyless for non-commercial-scale use, commercial plans available | **Required visible linked credit:** "Weather data by Open-Meteo.com" linking `https://open-meteo.com/` | **SAFE** |
| adsb.lol (live aircraft) | `https://api.adsb.lol/v2/lat/{lat}/lon/{lon}/dist/{nm}` | ODbL 1.0; keyless | Attribute "adsb.lol" and note ODbL 1.0; keep any ODbL obligations for derived databases | **SAFE** |

### Keyed source behaviour (implemented)

- **FIRMS:** the area API requests `days=2` (the `days=1` product is nearly empty just after 00:00Z) and clamps detections to a trailing 24-hour window. NOAA-20, NOAA-21 and Suomi NPP VIIRS sources are fetched **sequentially** for MAP_KEY quota courtesy (5,000 transactions per 10 min), with the keyless global 24h CSV as fallback for any outage. TTL is 30 minutes with single-flight refresh and serve-stale-on-failure. `mapkey_status` is a best-effort, 5-minute-cached quota readout surfaced in the feed reason; the key and its URL are never logged.
- **AISStream:** the subscription uses chokepoint bounding boxes (Hormuz, Bab el-Mandeb, Suez, Malacca, Taiwan, Rotterdam, Los Angeles), not a global box, to focus the free-tier allowance. Failed or closed sockets reconnect with capped exponential backoff. The feed reason carries a short SHA-256 **fingerprint** of the configured key so operators can confirm which key is in use; the key itself is never exposed. Only real AIS position reports populate the rolling buffer; no vessels are simulated.
- **TomTom:** flow-segment JSON supplies real road geometry and measured **flow speeds** only, never live positions of individual vehicles. TTL is 120 seconds, with a UTC-day soft budget (`TOMTOM_DAILY_BUDGET`, default 4,000 segment requests per instance); when exhausted, cached flow is served stale. The exact required credit **"Traffic flow data © TomTom"** is rendered in each feature's `detail`, so it appears in map popups and the selection card, as well as in the feed reason.
- **TfL:** `TFL_APP_KEY` is server-only and used solely for the catalogue request. `TFL_APP_KEY_SECONDARY` is **not consumed by this project**, it is user-managed config reserved for rotation only. Frame URLs need no key.
- **Satellites:** the full active CelesTrak catalogue is targeted (cap 15,000 real SGP4 positions, with a `degraded` state and explicit reason if upstream publishes more). Every point carries `properties.category`, one of `starlink`, `military`, `navigation`, `earth_obs`, `science`, `other`, classified from the real TLE name with OSIRIS keyword rules (MIT, code-only attribution). The NORAD id is embedded in `properties.id` (`sat-<norad>`) and in `detail`, keeping the feed's allowed property keys unchanged. No position is invented and no fallback TLE is shipped.
- **Launch Library 2:** `LL2_API_TOKEN` is **absent** in production. When absent, the launch schedule is skipped with the honest reason "Launch Library 2 token not configured; launch schedule skipped. TLE positions still live.", the CelesTrak TLE layer is not degraded.

### CCTV frames, attribution and honesty notes

- **TfL is mandatory:** wherever a TfL JamCam frame is displayed, render "Powered by TfL Open Data. Contains OS data © Crown copyright and database rights". Austin and Caltrans frames must credit "City of Austin" and "Caltrans District CCTV" respectively. Attribution belongs in the visible map UI, not only in code or this file.
- **Poses are unknown.** The catalogue records are point locations; no field of view, bearing or camera orientation is published by these sources and none is drawn or inferred.
- **Availability is not guaranteed.** The catalogues mark cameras unavailable (`available=false` for TfL, non-`TURNED_ON` for Austin, `inService=false` for Caltrans); those features get `mediaUrl: null`. Even an available camera can return an error or an empty frame/segment. The same-origin proxy returns an honest 502 JSON in that case and the UI must show an error, it must never substitute a stock image, a cached unrelated frame or a generated graphic.
- TfL and Austin frames are JPEGs; most Caltrans cameras publish HLS (`.m3u8`) with a periodically refreshed JPEG as fallback. HLS playback uses `hls.js` loaded on demand by the camera panel (licence below); nothing is bundled into the main globe chunk.
- Only the six hosts listed in `docs/api.md` (and `CCTV_MEDIA_HOSTS` in `lib/feeds/cctv.ts`) may be proxied; no credential or API key is attached to frame requests.

## CONDITIONAL, own key / terms to confirm

| Source | Endpoint | Licence / terms | Required attribution | Verdict |
| --- | --- | --- | --- | --- |
| AISStream.io (live vessels) | WebSocket `wss://stream.aisstream.io/v0/stream` | Free beta key, no formal published terms of service; confirm current terms before relying on it operationally or commercially. `AISSTREAM_API_KEY` required | "AISStream.io" | **CONDITIONAL/OWN KEY**, usable in the beta with attribution, but the terms are undocumented and may change; do not assume a perpetual commercial grant. A missing key yields `key_missing`, never simulated vessels. |
| TomTom (live traffic flow) | `https://api.tomtom.com/traffic/service/flow/{version}/{lat}/{lon}?key=…` | Commercial API licence under the account holder's own key (`TOMTOM_API_KEY`); respect quota and TfL-style data terms | **Required:** "Traffic flow data © TomTom" | **CONDITIONAL/OWN KEY**, only enable when a valid key is supplied by the account owner. |
| Cloudflare Radar (internet signals) | `https://api.cloudflare.com/client/v4/radar/…` | Cloudflare API terms; token with Radar scope from the account owner (`CLOUDFLARE_API_TOKEN`) | Credit "Cloudflare Radar" | **CONDITIONAL/OWN KEY**, only enable with a valid token; never embed a token in client code. |

## EXCLUDE, do not use in this project

| Source | Endpoint / origin | Why excluded | Verdict |
| --- | --- | --- | --- |
| TeleGeography submarine cables | `https://www.telegeography.com/` and cable GeoJSON in benchmark repositories | Licensed CC BY-NC-SA 3.0 **NonCommercial**; the NonCommercial and ShareAlike terms rule out use in a commercial product, and this applies to any cable GeoJSON copied from a benchmark/external repo | **EXCLUDE** |
| Google News RSS | `https://news.google.com/rss/…` | Google News terms restrict use to personal/non-commercial purposes; unsuitable as a commercial feed | **EXCLUDE** |
| OpenSky Network REST / OAuth | `https://opensky-network.org/api/` | NonCommercial terms; operational/commercial use needs a written agreement with OpenSky | **EXCLUDE** (revisit only with a signed agreement) |
| abuse.ch, Shadowserver, AlienVault OTX, openctv, deepstatemap, Telegram scraping | Various threat-intel and map sites/channels | Terms undocumented or likely NonCommercial; scraping is not a lawful basis for redistribution. Do not ingest, bundle or republish their data or assets | **EXCLUDE** |
| Cesium ion free Community tier | `https://ion.cesium.com/` | Free Community tier is personal/non-commercial; commercial use needs a paid subscription. No ion assets are used | **EXCLUDE** at the free tier |
| World Monitor | `https://github.com/koala73/worldmonitor` | AGPL-3.0. It is a **feature reference only**; never copy its code, data or visual assets into this proprietary project | **EXCLUDE** |

### Excluded keys, do not wire

These variables appear in the reference projects' environment templates and remain in `.env.example` as user-managed config, but are **not consumed by this project**. Do not supply them and do not add code that reads them:

- **OpenSky (`OPENSKY_CLIENT_ID` / `OPENSKY_CLIENT_SECRET`):** OAuth2 only changes *how* a user authenticates; it does not change the terms. The published terms (checked 2026-12-09) grant non-profit research and education use only, forbid redistribution to third parties, and require a written licence for any operational use in a live product, service or automated system, even for non-profits. Public relay on this site is therefore not permitted without that licence. The state-vector path is disabled unless a deployment sets `OPENSKY_LICENSED=1`; the live aircraft layer uses the keyless adsb.lol network (ODbL).
- **N2YO (`N2YO_API_KEY`):** documentation-only in both OSIRIS and God's Eye View references; neither ships a wired API call, and the terms are **unverified**. Do not wire it; use CelesTrak TLE propagation, which is keyless and SAFE.
- **Etherscan / Helius (`ETHERSCAN_API_KEY` / `HELIUS_API_KEY`):** no-op capability flags in OSIRIS (`src/lib/chainIntel.ts` only reports `!!process.env.…` in `capabilities()`; no API call is made). They are not wired here. If chain intelligence is wanted later, it needs a separate, honest, keyless route with its own licensing assessment, not these flags.

### Keys allowed in production

The only credentials this project consumes are **`AISSTREAM_API_KEY`**, **`FIRMS_MAP_KEY`** (optional), **`TOMTOM_API_KEY`**, **`CLOUDFLARE_API_TOKEN`** (Cloudflare Radar scope for outage/origin signals) and **`TFL_APP_KEY`** (optional). **`LL2_API_TOKEN` is absent**, and `TFL_APP_KEY_SECONDARY` is unused/reserved for rotation. All are server-side only.

## Runtime


## Runtime (browser)

- `maplibre-gl` 6.7.0, GPU map renderer, BSD-3-Clause. The full license text is vendored beside the worker at `public/vendor/maplibre/6.7.0/LICENSE.txt`; verify at source.
- `hls.js` ^1.7.4, on-demand HLS playback for Caltrans camera streams, Apache-2.0 (Copyright © 2017 Dailymotion); loaded only when a clicked camera publishes an HLS `mediaUrl`. Verify at source.
- **Basemap: OpenFreeMap `dark`** (`https://tiles.openfreemap.org/styles/dark`), keyless, MIT-licensed software, map data from OpenStreetMap. Attribution: "OpenFreeMap © OpenMapTiles, data © OpenStreetMap contributors"; the MapLibre attribution control and the project attribution line stay visible. CARTO was replaced on 2026-12-09 because its current basemap offer documents an API key (`?key=`) and its legacy keyless keys expired on 30 November 2026. No key, no cost. OpenFreeMap states that commercial use is allowed and requires attribution.
- USGS earthquake feed (`earthquake.usgs.gov`, `2.5_day.geojson`), optional, keyless, U.S. public-domain data. Fetched client-side with a 5-second timeout; no key is involved.

## Build

- `next` 16.4.6 and `react`/`react-dom` 19.3.0 (MIT, verify at source).
- `tailwindcss` 4.3.3 and `@tailwindcss/turbopack` 4.3.3 (MIT, verify at source).
- TypeScript, ESLint, Node type definitions as pinned in `package-lock.json`.
- `scripts/prepare-map-worker.mjs` copies `maplibre-gl-worker.mjs`, `maplibre-gl-shared.mjs` and the license from the pinned package. The copy/prune pattern is adapted from OSIRIS (https://github.com/simplifaisoul/osiris, MIT); the day/night terminator follows the same attribution in `lib/osint-data.ts`. The Eye-of-Horus loading asset described below is also adapted from that MIT project. No AGPL-licensed source is used.

## CI actions

- `actions/checkout@v7`, `actions/setup-node@v4`.
- `rhysd/actionlint:1.7.12` and `koalaman/shellcheck:v0.10.0` (CI lint helpers). Deployment is host-side.

## OSIRIS attribution (MIT)

- Asset: `public/eye-of-horus.svg`, used by `components/loading-overlay.tsx` as the fullscreen boot graphic.
- Origin: `https://github.com/simplifaisoul/osiris`, `public/eye-of-horus.svg`.
- License: MIT License, Copyright (c) 2026 simplifaisoul. The upstream license text is available at `https://github.com/simplifaisoul/osiris/blob/main/LICENSE`.
- Adaptation: path geometry is unchanged; fill and stroke colours were changed to the project HUD palette (gold `#D4AF37`, cyan `#00E5FF`, near-black `#04040A`) and a `viewBox`, accessible title and attribution comment were added. The pulse, halo, scan and progress animations are authored here in `app/globals.css`. No OSIRIS data, telemetry or runtime code is bundled.
- Any adapted OSIRIS **code pattern or loading graphic must retain the MIT attribution above**. The same MIT project is credited for the vendored-worker copy pattern and the day/night terminator approach noted under Build.
- God's Eye View (https://github.com/bilawalsidhu/gods-eye-view) is also MIT, but **its grant covers code only**, not its data, telemetry snapshots or visual assets. Do not reuse those assets; credit the code pattern if adapted.
- The FIRMS `days=2` + trailing-24h filtering, sequential multi-sensor fetch, best-effort `mapkey_status` readout, and the daily traffic budget governor are **code patterns** adapted from God's Eye View (MIT). The AIS chokepoint subscription boxes, reconnect pattern and satellite mission-keyword classification are adapted from OSIRIS (MIT). No data, telemetry snapshots or visual assets from either project are bundled.

## Assets and links

Static icons and the adapted Eye-of-Horus SVG are served from this project and introduce no runtime provider. The globe's 25 layers fetch live observations; the bundled demonstration snapshot is a bounded capture from the same public sources. No third-party dataset, screenshot, telemetry snapshot or commercial cable dataset is bundled. Fonts are local system stacks (JetBrains Mono / Inter when present), so no font provider is contacted. Licenses are recorded for orientation only; verify at source before redistribution.

---
*Documentation format basis: [The Twelve-Factor App](https://12factor.net/), [The Tao of Programming](https://www.mit.edu/~xela/tao.html), and the project-planning prompt in [Affine](https://app.affine.pro/workspace/61af35b7-6cfc-46ba-b751-c98aebf90dc6/skdcaxeSKlZw7zSv_AfyL?mode=page).*
