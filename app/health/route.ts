export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Liveness probe for the Node runtime (replaces the old nginx /health). */
export function GET(): Response {
  return new Response("ok", {
    status: 200,
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
  });
}
