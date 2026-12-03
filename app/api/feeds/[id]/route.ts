import { getFeed } from "@/lib/feeds";

// Feed data is request-time; pages remain statically prerenderable.
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type RouteContext = { params: Promise<{ id: string }> };

/**
 * CDN freshness per layer, in seconds. Responses are public, read-only and
 * contain no user data, so the Vercel edge may serve them directly. This is
 * what keeps Fast Origin Transfer proportional to freshness rather than to the
 * number of visitors: heavy static layers (OSM, regions) are cached for a day.
 */
const CDN_TTL_SECONDS: Record<string, number> = {
  aviation: 60,
  maritime: 45,
  seismic: 60,
  seismicLive: 60,
  fires: 180,
  cyber: 300,
  news: 300,
  conflict: 300,
  weather: 300,
  netOutages: 300,
  attackOrigins: 300,
  radio: 900,
  traffic: 60,
  satellites: 300,
  infrastructure: 86_400,
  regions: 86_400,
  cableLandings: 86_400,
  cables: 900,
  opensky: 120,
  feodo: 1_800,
  openMeteo: 900,
  nuclear: 86_400,
  osmPois: 86_400,
  malware: 900,
  cctv: 300,
};
const DEFAULT_TTL_SECONDS = 120;
const UNHEALTHY_TTL_SECONDS = 30;

/**
 * GET /api/feeds/{id}
 *
 * Always HTTP 200 with `{ id, state, source, fetchedAt, reason?, features }`.
 * `state` is one of live | degraded | stale | unavailable | key_missing.
 * Transport/provider failures are reported honestly in the body; upstream
 * errors and credentials are never returned.
 */
export async function GET(_request: Request, context: RouteContext): Promise<Response> {
  const { id } = await context.params;
  const feedId = decodeURIComponent(id);
  const payload = await getFeed(feedId);
  const healthy = payload.state === "live" || payload.state === "degraded";
  const ttl = healthy ? (CDN_TTL_SECONDS[feedId] ?? DEFAULT_TTL_SECONDS) : UNHEALTHY_TTL_SECONDS;
  const cacheControl = `public, max-age=0, s-maxage=${ttl}, stale-while-revalidate=${ttl * 2}`;
  return Response.json(payload, {
    status: 200,
    headers: {
      "Cache-Control": cacheControl,
      "CDN-Cache-Control": cacheControl,
      "Vercel-CDN-Cache-Control": cacheControl,
      "X-Content-Type-Options": "nosniff",
    },
  });
}
