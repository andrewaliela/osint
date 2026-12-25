import { readSnapshotLayer, readSnapshotManifest } from "@/lib/snapshot";
import { clientIp, rateLimit, rateLimited } from "@/lib/rate-limit";

// Snapshot files are read at request time; the page stays prerenderable.
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type RouteContext = { params: Promise<{ id: string }> };

const CACHE_HEADERS = {
  // One capture per deployment; the client asks for the manifest first and
  // then each needed layer independently.
  "Cache-Control": "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400",
  "X-Content-Type-Options": "nosniff",
};

/**
 * GET /api/snapshot/manifest — capture metadata and layer summaries only.
 * GET /api/snapshot/{layerId} — one labelled demonstration layer.
 *
 * Progressive loading keeps the globe shell usable before the capture has
 * arrived and avoids parsing the whole multi-layer file in one task.
 */
export async function GET(request: Request, context: RouteContext): Promise<Response> {
  const limit = rateLimit(`snapshot:${clientIp(request)}`, 180, 60_000);
  if (!limit.allowed) return rateLimited(limit.retryAfter);
  const { id } = await context.params;
  if (id === "manifest") {
    const manifest = await readSnapshotManifest();
    return Response.json(
      manifest ?? { capturedAt: null, observations: 0, layers: [] },
      { status: 200, headers: CACHE_HEADERS },
    );
  }
  const layer = (await readSnapshotLayer(id)) ?? null;
  if (!layer) {
    return Response.json({ error: "unknown snapshot layer" }, { status: 404, headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });
  }
  const manifest = await readSnapshotManifest();
  return Response.json(
    {
      capturedAt: manifest?.capturedAt ?? layer.fetchedAt,
      id,
      source: layer.source,
      fetchedAt: layer.fetchedAt,
      features: layer.features,
    },
    { status: 200, headers: CACHE_HEADERS },
  );
}
