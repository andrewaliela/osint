/**
 * Per-IP sliding-window rate limiter for the public request-time handlers.
 * In-memory per instance; sufficient at the edge alongside Traefik/Cloudflare.
 */
type Bucket = { hits: number[]; };
const buckets = new Map<string, Bucket>();
const MAX_BUCKETS = 5000;

export function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for") ?? "";
  const first = forwarded.split(",")[0]?.trim();
  if (first) return first;
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

export function rateLimit(key: string, limit: number, windowMs: number): { allowed: boolean; retryAfter: number } {
  const now = Date.now();
  if (buckets.size > MAX_BUCKETS) {
    for (const [bucketKey, bucket] of buckets) {
      if (!bucket.hits.some((at) => now - at < windowMs)) buckets.delete(bucketKey);
    }
    if (buckets.size > MAX_BUCKETS) buckets.clear();
  }
  const bucket = buckets.get(key) ?? { hits: [] };
  bucket.hits = bucket.hits.filter((at) => now - at < windowMs);
  if (bucket.hits.length >= limit) {
    const retryAfter = Math.max(1, Math.ceil((bucket.hits[0] + windowMs - now) / 1000));
    buckets.set(key, bucket);
    return { allowed: false, retryAfter };
  }
  bucket.hits.push(now);
  buckets.set(key, bucket);
  return { allowed: true, retryAfter: 0 };
}

export function rateLimited(retryAfter: number): Response {
  return Response.json(
    { error: { code: "rate_limited", message: "Too many requests. Try again shortly." } },
    {
      status: 429,
      headers: {
        "Retry-After": String(retryAfter),
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    },
  );
}
