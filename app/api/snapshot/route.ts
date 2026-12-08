import { readDemonstrationSnapshot } from "@/lib/snapshot";

// The capture is read from disk at request time; the page stays prerenderable.
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * GET /api/snapshot
 *
 * Returns the bundled demonstration capture written by
 * `scripts/capture-snapshot.mjs`: real observations, one real collection time
 * per layer, and an explicit "demonstration snapshot, not live" label. A build
 * with no capture returns `{ layers: {} }`; it never invents observations.
 */
export async function GET(): Promise<Response> {
  const snapshot = await readDemonstrationSnapshot();
  return Response.json(snapshot ?? { label: "demonstration snapshot, not live", capturedAt: null, layers: {} }, {
    status: 200,
    headers: {
      // One capture per deployment; the client only asks once per visit.
      "Cache-Control": "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
