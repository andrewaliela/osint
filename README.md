# raven-osint-website

Raven's OSINT capability showcase: passive reconnaissance, entity resolution and source verification for African markets.

This is a static Next.js 16.4.6 website with seven locales (`en`, `sw`, `fr`, `es`, `de`, `ja`, `pt`), complete translated copy in every locale, SEO metadata (canonical, hreflang, JSON-LD, sitemap, robots) and no backend or database. The root path detects the browser language on first visit; a compact language control in the header lets visitors switch manually, and that choice is remembered.

The home page **is** a fullscreen MapLibre GL JS globe: the map canvas is fixed to the entire viewport and there is no page scroll. The only persistent HUD is the top status bar, the left layer panel with its intel feed, the right tool rail, the map attribution and the language control; on small screens the layer panel collapses behind a toggle into a bottom sheet. It renders bundled, hand-authored **DEMO** records across eleven toggleable layers (aviation, maritime, satellites, public cameras, sample and USGS earthquakes, fires, cyber signals, news events, conflict zones and submarine cable segments). The only optional live source is the keyless USGS earthquake feed; when it cannot be reached the UI keeps the last good response or shows no live markers and marks the layer **DEGRADED**. No record is presented as live collection. If the CARTO basemap CDN is unreachable, the map falls back to a minimal offline style and the status chip reads **DEGRADED**; if WebGL is unavailable a readable **DEGRADED** panel replaces the map.

A custom boot overlay shows an adapted Eye of Horus mark from OSIRIS (MIT, credited in `docs/third-party-libraries.md`) with a pulse/scan animation and localized progress text. It fades out once the map has loaded a style and painted a frame, and a 15-second deadline plus the WebGL/offline fallbacks guarantee it never becomes a permanent screen.

The former hero, feature cards, sample note and authorisation notice are no longer displayed. Their localized copy remains in the exported HTML in a visually hidden (`sr-only`) block, alongside the unchanged title, description, canonical/hreflang, Open Graph, Twitter, JSON-LD, robots, favicon and author metadata, so crawlers still see meaningful page content in all seven locales.

## Local development

```bash
npm ci
npm run dev
```

`npm run prebuild` (also run automatically by `npm run dev` and `npm run build`) copies the pinned MapLibre worker and its shared module into `public/vendor/maplibre/6.7.0/`. These files are committed so a build that skips lifecycle scripts still serves a working map. The client calls `maplibregl.setWorkerUrl()` against that local path; no CDN worker and no API key are used.

`docker compose up --build` serves the exported site on host port `8111`. For local Compose the external `raven-edge` network must exist (or be created); the deploy Compose file binds no host port and relies on the shared edge.

The nginx policy keeps the existing hardening and adds a narrow `connect-src` allowlist for `basemaps.cartocdn.com` (basemap tiles/style) and `earthquake.usgs.gov` (optional feed), plus an explicit `worker-src 'self'`. No other origin is granted script, style, font or network access.

## Environment variables

All values are optional and read at **build time** (Next.js inlines `NEXT_PUBLIC_*` into the export). Unset or blank values are no-ops: no placeholder IDs, fake tokens or third-party script URLs appear in the built HTML. Rebuild after changing any value; a single image cannot carry different values to different environments.

| Variable | Purpose | Behaviour when set |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_ORIGIN` | Canonical origin for canonical URLs, hreflang, sitemap, robots and JSON-LD | Defaults to `https://osint.andrewaliela.com` |
| `NEXT_PUBLIC_META_PIXEL_ID` | Meta (Facebook) Pixel ID | Injects `fbevents.js` and fires `PageView` after hydration |
| `NEXT_PUBLIC_GA_MEASUREMENT_ID` | Google Analytics 4 measurement ID | Injects `gtag.js` and sends a `config` event after hydration |
| `NEXT_PUBLIC_GSC_VERIFICATION_TOKEN` | Google Search Console HTML verification token | Emits `<meta name="google-site-verification">` in the static `<head>` of all seven locales |

The two analytics scripts are client-side only and never appear in the exported HTML. Supply real values through the build environment (local shell or CI secrets); do not commit them.

## Verification

```bash
node scripts/check-secrets.mjs
node scripts/check-i18n.mjs
npm run lint
npm run build
docker compose config -q
# After a build, confirm seven locales, emitted globe CSS/JS and no stale copy:
test -f out/index.html && for l in sw fr es de ja pt; do test -f "out/$l/index.html"; done
grep -riE 'placeholder|coming soon' app components lib out --exclude-dir=_next # must be empty
```

The build writes a static export to `out/`. The globe is a client component prerendered into each locale's HTML, so the hidden marketing copy, layer names and sample-data note remain crawlable without JavaScript; the WebGL map itself starts after hydration. Browser verification serves `out/` locally and captures headless Chrome at 1440×900, 1280×720 and 390×844 (`/tmp/opencode/osint-fullscreen-*.png`), checking for page/console errors, overlay removal, fullscreen geometry, language control visibility and panel overlap. See `docs/testing-plan.md` for what is and is not verified.

## Deployment

Pushes to `staging` or `production` run validation, build a runtime image and deploy it through the host's shared edge and deploy script. Nothing in this repository deploys on its own. A domain assignment for this surface is recorded as an open decision in `docs/prd.md` where applicable.

## Documentation

`docs/` holds the project documentation set. `AGENTS.md` holds agent-facing rules only.
