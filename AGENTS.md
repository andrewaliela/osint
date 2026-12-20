<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes, APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev`, verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Hosting

This is a Next.js server application served from the production host behind Traefik at `osint.andrewaliela.com` (staging: `staging.invalid`). It is not a static export: `/api/geocode`, `/api/feeds/[id]`, `/api/snapshot`, `/api/snapshot/[id]`, `/api/cctv/frame` and the security.txt route are request-time handlers, so the container runs `next start`. Local work uses `npm run dev`; `npm run build` then `npm run start` reproduces the production build. The repository keeps `main` only; validated `main` commits are deployed to staging and production through private host-side pins, and the host agent builds `osint-website:local` and restarts the Compose project. Keep the seven locales, SEO metadata, progressive-boot behaviour and the security headers in `next.config.ts` intact.
