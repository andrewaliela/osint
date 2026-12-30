# syntax=docker/dockerfile:1
# This site is not a static export: /api/geocode, /api/feeds/[id] and
# /api/cctv/frame are request-time handlers, so the image runs `next start`
# behind Traefik instead of serving files with nginx.
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

FROM node:24-alpine AS runtime

# The deploy agent passes the commit this image was built from, so the running
# version can be compared with the branch instead of trusted.
ARG SOURCE_SHA=unknown
LABEL org.opencontainers.image.revision=$SOURCE_SHA
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=8080
COPY --from=build /app/package.json ./package.json
COPY --from=build /app/next.config.ts ./next.config.ts
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/public ./public
# Static reference data the feed handlers read from disk. The TeleGeography
# cable files are deliberately not copied; those layers report their real
# unavailable state instead of relaying data under a licence we do not hold.
COPY --from=build /app/data/local/datacenters.geojsonl ./data/local/
COPY --from=build /app/data/local/dams.geojson ./data/local/
COPY --from=build /app/data/local/natural-regions.json ./data/local/
COPY --from=build /app/data/local/natural-marine.json ./data/local/
COPY --from=build /app/data/local/geonames-cities.json ./data/local/
COPY --from=build /app/data/local/osm-bulk.json ./data/local/
COPY --from=build /app/data/local/osm-chunks ./data/local/osm-chunks
COPY --from=build /app/data/snapshot ./data/snapshot
COPY --from=build /app/.next ./.next
# Persisted last-good feed cache (mounted as a named volume) so upstreams
# with multi-hour download windows survive container restarts.
RUN mkdir -p /app/.cache && chown node:node /app/.cache
USER node
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1:8080/ || exit 1
CMD ["npx", "next", "start", "-p", "8080"]
