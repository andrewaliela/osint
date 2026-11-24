# raven-osint-website

Raven's OSINT capability showcase: passive reconnaissance, entity resolution and source verification for African markets.

This is a static Next.js 16.4.6 website with seven locales (`en`, `sw`, `fr`, `es`, `de`, `ja`, `pt`), complete translated copy in every locale, SEO metadata (canonical, hreflang, JSON-LD, sitemap, robots) and no backend or database. The root path detects the browser language on first visit; a compact language control in the header lets visitors switch manually, and that choice is remembered.

## Local development

```bash
npm ci
npm run dev
```

`docker compose up --build` serves the exported site on host port `8111`. For local Compose the external `raven-edge` network must exist (or be created); the deploy Compose file binds no host port and relies on the shared edge.

## Verification

```bash
node scripts/check-secrets.mjs
node scripts/check-i18n.mjs
npm run lint
npm run build
docker compose config -q
```

The build writes a static export to `out/`. See `docs/testing-plan.md` for what is and is not verified.

## Deployment

Pushes to `staging` or `production` run validation, build a runtime image and deploy it through the host's shared edge and deploy script. Nothing in this repository deploys on its own. A domain assignment for this surface is recorded as an open decision in `docs/prd.md` where applicable.

## Documentation

`docs/` holds the project documentation set. `AGENTS.md` holds agent-facing rules only.
