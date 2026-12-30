import { getFeed } from "@/lib/feeds";
import { filterFeedToView, parseViewParams } from "@/lib/feed-view";
import { clientIp, rateLimit, rateLimited } from "@/lib/rate-limit";

// Feed data is request-time; pages remain statically prerenderable.
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type RouteContext = { params: Promise<{ id: string }> };

/**
 * CDN freshness per layer, in seconds. Responses are public, read-only and
 * contain no user data, so a CDN edge may serve them directly. Heavy static
 * layers (OSM, regions) are cached for a day.
 */
const CDN_TTL_SECONDS: Record<string, number> = {
  aviation: 60,
  maritime: 45,
  seismic: 60,
  fires: 180,
  cyber: 300,
  news: 300,
  conflict: 300,
  weather: 300,
  radio: 900,
  satellites: 300,
  infrastructure: 86_400,
  regions: 86_400,
  feodo: 1_800,
  openMeteo: 900,
  osmPois: 86_400,
  cctv: 300,
};
const DEFAULT_TTL_SECONDS = 120;
const UNHEALTHY_TTL_SECONDS = 30;

/**
 * GET /api/feeds/{id}
 *
 * Always HTTP 200 with `{ id, state, source, fetchedAt, reason?, features }`.
 * `state` is one of live | degraded | stale | unavailable | key_missing | reference.
 * Transport/provider failures are reported in the body; upstream
 * errors and credentials are never returned.
 */
export async function GET(request: Request, context: RouteContext): Promise<Response> {
  const limit = rateLimit(`feeds:${clientIp(request)}`, 120, 60_000);
  if (!limit.allowed) return rateLimited(limit.retryAfter);
  const { id } = await context.params;
  const feedId = decodeURIComponent(id);
  // Retired duplicate layer ids: keep the canonical `seismic` and `aviation`
  // feeds only and answer the old aliases with a real 404 instead of silently
  // serving duplicate data.
  if (feedId === "seismicLive" || feedId === "opensky") {
    return Response.json(
      { error: "unknown feed id", id: feedId },
      { status: 404, headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } },
    );
  }
  const view = parseViewParams(new URL(request.url).searchParams);
  const payload = filterFeedToView(await getFeed(feedId, view), view);
  const healthy = payload.state === "live" || payload.state === "degraded";
  const ttl = healthy ? (CDN_TTL_SECONDS[feedId] ?? DEFAULT_TTL_SECONDS) : UNHEALTHY_TTL_SECONDS;
  const cacheControl = `public, max-age=0, s-maxage=${ttl}, stale-while-revalidate=${ttl * 2}`;
  return Response.json(payload, {
    status: 200,
    headers: {
      "Cache-Control": cacheControl,
      "CDN-Cache-Control": cacheControl,
      "X-Content-Type-Options": "nosniff",
    },
  });
}
