# syntax=docker/dockerfile:1
# Normal Next.js app: static pages plus serverless-style /api/feeds routes.
# Vercel is the current host; this image is the self-hosted fallback.
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:24-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
# All installed modules are copied so next.config.ts (turbopack CSS loader)
# resolves exactly as it did at build time on a self-hosted host.
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/package.json /app/package-lock.json ./
COPY --from=build /app/next.config.ts /app/tsconfig.json /app/next-env.d.ts ./
COPY --from=build /app/.next ./.next
COPY --from=build /app/public ./public
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1:3000/health/ || exit 1
CMD ["npx", "next", "start", "-p", "3000"]
