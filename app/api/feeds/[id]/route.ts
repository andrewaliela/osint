import { getFeed } from "@/lib/feeds";

// Feed data is request-time; pages remain statically prerenderable.
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type RouteContext = { params: Promise<{ id: string }> };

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
  const payload = await getFeed(decodeURIComponent(id));
  return Response.json(payload, {
    status: 200,
    headers: {
      "Cache-Control": "no-store, max-age=0",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
