# raven-osint-website

iyrin's open-source intelligence capability: real geospatial and OSINT data on a globe, with each source and feed state shown honestly. iyrin is Raven Innovations Ltd's penetration-testing and security-intelligence platform, in free public beta.

This is a Next.js 16.4.6 website with seven locales (`en`, `sw`, `fr`, `es`, `de`, `ja`, `pt`), complete translated copy in every locale, SEO metadata (canonical, hreflang, JSON-LD, sitemap, robots), server-only feed handlers at `/api/feeds/*` and no database. Pages are prerenderable; only the feed API is request-time. The root path detects the browser language on first visit; a compact language control in the header lets visitors switch manually, and that choice is remembered.

The home page **is** a fullscreen MapLibre GL JS globe: the map canvas is fixed to the entire viewport and there is no page scroll. The only persistent HUD is the top status bar, the left layer panel with its intel feed, the right tool rail, the map attribution and the language control; on small screens the layer panel collapses behind a toggle into a bottom sheet. It renders **live data** across eleven toggleable layers sourced through server-side `/api/feeds/*` routes: USGS earthquakes, NASA FIRMS fires, CelesTrak satellites, adsb.lol aviation, GDELT news and conflict events, CISA KEV cyber advisories, keyless CCTV catalogues (TfL/Austin/Caltrans), NOAA space weather and Radio Browser stations. Keyed sources (AISStream vessels, TomTom traffic) report `key_missing` until keys are supplied; licence-excluded sources report `unavailable`. Provider keys never reach the browser. Feed states are honest: `live` (fresh upstream response), `degraded` (a lower-fidelity fallback was used), `stale` (refresh failed; last good observation served with its original timestamp), `unavailable` (no data and no cached value) and `key_missing` (keyed source has no key). No substitute records are fabricated, and nothing is presented as live collection unless a live source supplied it. If the CARTO basemap CDN is unreachable, the map falls back to a minimal offline style and the status chip reads **DEGRADED**; if WebGL is unavailable a readable **DEGRADED** panel replaces the map.

A custom boot overlay shows an adapted Eye of Horus mark from OSIRIS (MIT, credited in `docs/third-party-libraries.md`) with a pulse/scan animation and localized progress text. It fades out once the map has loaded a style and painted a frame, and a 15-second deadline plus the WebGL/offline fallbacks guarantee it never becomes a permanent screen.

The introductory copy and authorisation notice are not displayed as a section. Their localized text remains in the exported HTML in a visually hidden (`sr-only`) block, alongside the title, description, canonical/hreflang, Open Graph, Twitter, JSON-LD, robots and icon metadata, so crawlers still see meaningful page content in all seven locales. A small visible note links to iyrin and its dashboard and states that the beta is free and needs no card.

## Local development

```bash
npm ci
npm run dev
```

`npm run prebuild` (also run automatically by `npm run dev` and `npm run build`) copies the pinned MapLibre worker and its shared module into `public/vendor/maplibre/6.7.0/`. These files are committed so a build that skips lifecycle scripts still serves a working map. The client calls `maplibregl.setWorkerUrl()` against that local path; no CDN worker and no API key are used.

`npm run build && npm run start` serves the production build locally on port 3000; use `npm run dev` for development. Vercel runs the same build for deployments.

The security policy in `next.config.ts` keeps the existing hardening and adds a narrow `connect-src` allowlist for `basemaps.cartocdn.com` (basemap tiles/style) and `earthquake.usgs.gov` (optional feed), plus an explicit `worker-src 'self'`. No other origin is granted script, style, font or network access.

## Environment variables

Two classes of configuration exist and must not be mixed.

### Build-time public values (`NEXT_PUBLIC_*`)

All values in this class are optional and read at **build time** (Next.js inlines `NEXT_PUBLIC_*` into client JavaScript). Unset or blank values are no-ops: no placeholder IDs, fake tokens or third-party script URLs appear in the built HTML. Rebuild after changing any value; a single build cannot carry different values to different environments.

| Variable | Purpose | Behaviour when set |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_ORIGIN` | Canonical origin for canonical URLs, hreflang, sitemap, robots and JSON-LD | Defaults to `https://osint.andrewaliela.com` |
| `NEXT_PUBLIC_META_PIXEL_ID` | Meta (Facebook) Pixel ID | Injects `fbevents.js` and fires `PageView` after hydration |
| `NEXT_PUBLIC_GA_MEASUREMENT_ID` | Google Analytics 4 measurement ID | Injects `gtag.js` and sends a `config` event after hydration |
| `NEXT_PUBLIC_GSC_VERIFICATION_TOKEN` | Google Search Console HTML verification token | Emits `<meta name="google-site-verification">` in the static `<head>` of all seven locales |

The two analytics scripts are client-side only and never appear in the exported HTML. Supply real values through the build environment (local shell or CI secrets); do not commit them.

### Server-side feed keys (never `NEXT_PUBLIC_*`)

The live feed handlers read these at runtime from the process environment, not from client JavaScript. All are optional; licences, attribution and commercial verdicts are recorded in `docs/third-party-libraries.md`.

| Variable | Feed | Value needed |
| --- | --- | --- |
| `AISSTREAM_API_KEY` | Live vessels via AISStream.io WebSocket | Required to enable that layer |
| `FIRMS_MAP_KEY` | NASA FIRMS area fires | Optional; keyless global CSV already used |
| `LL2_API_TOKEN` | Launch Library 2 launches | Optional courtesy/token |
| `TOMTOM_API_KEY` | TomTom live traffic flow | Required to enable that layer |
| `CLOUDFLARE_API_TOKEN` | Cloudflare Radar signals | Required to enable that layer |
| `TFL_APP_KEY` | TfL CCTV cameras | Optional; raises the rate limit |

Locally, copy the names from `.env.example` into an untracked `.env.local` at the project root (or export them in the shell) before `npm run dev`; `.env.local` is gitignored. In Vercel, use **Project → Settings → Environment Variables**, add each name and value for the environments that need it (Preview and/or Production), then redeploy so the handlers pick up the change. Never commit real values.

Do **not** add a `NEXT_PUBLIC_` prefix to any of these keys: that prefix embeds the value in client JavaScript at build time, publishing it and breaking server-only WebSocket/REST calls. A missing or blank key is safe: that layer reports **`key_missing`** and shows no fake data. Feed states are `live`, `degraded`, `stale`, `unavailable` and `key_missing`. No substitute records are fabricated and no layer is presented as live unless a live source supplied it.

## Verification

```bash
node scripts/check-secrets.mjs
node scripts/check-i18n.mjs
npm run lint
npm run build
# After a build, confirm seven locales, emitted globe CSS/JS and no stale copy:
npm run build   # expect prerendered locale pages + ƒ /api/feeds/[id] + ƒ /health
grep -riE 'placeholder|coming soon' app components lib out --exclude-dir=_next # must be empty
```

The build prerenders all seven locale pages and emits the serverless `/api/feeds/*` and `/health` handlers. The globe is a client component hydrated into each locale's HTML, so hidden crawlable copy and layer labels remain available without JavaScript; the WebGL map and live feed requests start after hydration. Browser verification uses `next start` and headless Chrome at 1440×900, 1280×720 and 390×844, checking for page/console errors, overlay removal, fullscreen geometry, language control visibility, panel overlap and honest feed-state chips. See `docs/testing-plan.md` for what is and is not verified.

## Deployment

This is a Next.js application hosted on Vercel at `osint.andrewaliela.com`. Vercel builds and deploys production from `main` and creates preview deployments for pull requests; the GitHub Actions workflow validates the source and performs the production deployment using the Vercel CLI. The deploy step needs `VERCEL_TOKEN`, `VERCEL_ORG_ID` and `VERCEL_PROJECT_ID` as repository secrets. Feed keys and public `NEXT_PUBLIC_*` values are configured in the Vercel project settings (see Environment variables above).

## Documentation

`docs/` holds the project documentation set. `AGENTS.md` holds agent-facing rules only.
