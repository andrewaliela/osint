import { CCTV_MEDIA_HOSTS } from "@/lib/feeds/cctv";
import { safeError } from "@/lib/feed-contract";
import { clientIp, rateLimit, rateLimited } from "@/lib/rate-limit";

// Camera frames are request-time bytes; pages stay statically prerenderable.
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const IMAGE_MAX_BYTES = 5 * 1024 * 1024;
const PLAYLIST_MAX_BYTES = 512 * 1024;
const STREAM_MAX_BYTES = 8 * 1024 * 1024;
const IMAGE_TIMEOUT_MS = 8_000;
const STREAM_TIMEOUT_MS = 60_000;
const MAX_URL_LENGTH = 2048;

const USER_AGENT =
  "OSINT-FRAMEWORK/1.0 (+https://osint.andrewaliela.com; an independent open-source intelligence project)";

const BASE_HEADERS: Record<string, string> = {
  "X-Content-Type-Options": "nosniff",
  "Cache-Control": "no-store, max-age=0",
};

type MediaKind = "image" | "hls" | "mjpeg" | "segment";

function jsonError(status: number, code: string, message: string): Response {
  // No URL, query string, key or host is ever echoed back or logged here.
  return Response.json({ error: { code, message } }, { status, headers: BASE_HEADERS });
}

/** Strict camera-host allowlist. Throws only messages that are safe to return. */
function parseCameraUrl(raw: string | null): URL {
  if (!raw) throw new Error("missing url parameter");
  if (raw.length > MAX_URL_LENGTH) throw new Error("camera URL too long");
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new Error("malformed camera URL");
  }
  if (url.protocol !== "https:") throw new Error("only https camera URLs are allowed");
  if (url.port && url.port !== "443") throw new Error("non-standard camera port blocked");
  if (url.username || url.password) throw new Error("credentials in camera URL blocked");
  if (!(CCTV_MEDIA_HOSTS as readonly string[]).includes(url.hostname.toLowerCase())) {
    throw new Error("camera host not allowlisted");
  }
  return url;
}

function mediaKind(url: URL, contentType: string): MediaKind | null {
  const path = url.pathname.toLowerCase();
  if (path.endsWith(".m3u8") || contentType.includes("mpegurl")) return "hls";
  if (contentType.includes("multipart/x-mixed-replace") || path.includes("mjpeg")) return "mjpeg";
  if (contentType.startsWith("image/") || /\.(jpe?g|png|webp|gif|bmp)$/.test(path)) return "image";
  if (contentType.includes("video/mp2t") || path.endsWith(".ts")) return "segment";
  return null;
}

function baseContentType(contentType: string, url: URL): string {
  const declared = contentType.split(";")[0].trim().toLowerCase();
  if (declared) return declared;
  const path = url.pathname.toLowerCase();
  if (path.endsWith(".m3u8")) return "application/vnd.apple.mpegurl";
  if (path.endsWith(".png")) return "image/png";
  if (path.endsWith(".webp")) return "image/webp";
  if (path.endsWith(".gif")) return "image/gif";
  if (/\.(jpe?g|ts)$/.test(path)) return path.endsWith(".ts") ? "video/mp2t" : "image/jpeg";
  return "application/octet-stream";
}

async function readCapped(body: ReadableStream<Uint8Array> | null, maxBytes: number): Promise<Uint8Array<ArrayBuffer>> {
  const reader = body?.getReader();
  if (!reader) throw new Error("camera origin returned an empty body");
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel();
      throw new Error(`camera payload exceeds ${maxBytes} byte cap`);
    }
    chunks.push(value);
  }
  const combined = Buffer.concat(chunks);
  const bytes = new Uint8Array(combined.byteLength);
  bytes.set(combined);
  return bytes;
}

/** Point HLS playlists at this same-origin proxy so segment requests stay local. */
function rewritePlaylist(text: string, playlistUrl: URL): string {
  return text
    .split("\n")
    .map((line) => {
      const carriage = line.endsWith("\r") ? "\r" : "";
      const uri = line.trim();
      if (!uri || uri.startsWith("#")) return line;
      let target: URL;
      try {
        target = new URL(uri, playlistUrl);
      } catch {
        return line;
      }
      if (
        target.protocol !== "https:" ||
        (target.port && target.port !== "443") ||
        !(CCTV_MEDIA_HOSTS as readonly string[]).includes(target.hostname.toLowerCase())
      ) {
        return line; // leave unrecognised origins untouched; never invent a frame
      }
      return `/api/cctv/frame?url=${encodeURIComponent(target.toString())}${carriage}`;
    })
    .join("\n");
}

/**
 * GET /api/cctv/frame?url=<encoded camera frame/stream URL>
 *
 * Same-origin bytes for a camera frame or stream from the strict catalogue
 * allowlist. Images and HLS playlists are capped and short-cached; MJPEG and
 * video segments are streamed with a byte/time bound. Failures are 502
 * JSON, a broken camera never becomes a placeholder image.
 */
export async function GET(request: Request): Promise<Response> {
  const limit = rateLimit(`cctv:${clientIp(request)}`, 120, 60_000);
  if (!limit.allowed) return rateLimited(limit.retryAfter);
  let url: URL;
  try {
    url = parseCameraUrl(new URL(request.url).searchParams.get("url"));
  } catch (error) {
    return jsonError(400, "invalid_camera_url", safeError(error));
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), IMAGE_TIMEOUT_MS);
  let upstream: Response;
  try {
    upstream = await fetch(url.toString(), {
      method: "GET",
      redirect: "error",
      cache: "no-store",
      signal: controller.signal,
      headers: {
        "User-Agent": USER_AGENT,
        Accept: "image/avif,image/webp,image/apng,image/*,application/vnd.apple.mpegurl,video/mp2t,multipart/x-mixed-replace;q=0.9,*/*;q=0.5",
      },
    });
  } catch (error) {
    clearTimeout(timeout);
    return jsonError(502, "camera_unreachable", `camera origin unreachable: ${safeError(error)}`);
  }
  if (!upstream.ok) {
    clearTimeout(timeout);
    return jsonError(502, "camera_error", `camera origin returned ${upstream.status}`);
  }

  const contentType = upstream.headers.get("content-type") ?? "";
  const kind = mediaKind(url, contentType.toLowerCase());
  if (!kind) {
    clearTimeout(timeout);
    return jsonError(502, "unsupported_media", "camera origin did not return an image or a supported stream");
  }

  if (kind === "image" || kind === "hls") {
    try {
      const cap = kind === "image" ? IMAGE_MAX_BYTES : PLAYLIST_MAX_BYTES;
      const declared = Number(upstream.headers.get("content-length") ?? "0");
      if (Number.isFinite(declared) && declared > cap) {
        throw new Error(`camera payload exceeds ${cap} byte cap`);
      }
      const bytes = await readCapped(upstream.body, cap);
      const body = kind === "hls" ? rewritePlaylist(new TextDecoder().decode(bytes), url) : bytes;
      return new Response(body, {
        status: 200,
        headers: {
          ...BASE_HEADERS,
          "Cache-Control": "public, max-age=30",
          "Content-Type": baseContentType(contentType, url),
          "Content-Length": String(kind === "hls" ? new TextEncoder().encode(body as string).byteLength : (body as Uint8Array).byteLength),
        },
      });
    } catch (error) {
      return jsonError(502, "frame_unavailable", `camera frame unavailable: ${safeError(error)}`);
    } finally {
      clearTimeout(timeout);
    }
  }

  // MJPEG / HLS video segments: bounded streaming passthrough, never a fake image.
  clearTimeout(timeout);
  const streamTimeout = setTimeout(() => controller.abort(), STREAM_TIMEOUT_MS);
  const reader = upstream.body?.getReader();
  if (!reader) {
    clearTimeout(streamTimeout);
    return jsonError(502, "empty_stream", "camera origin returned an empty stream");
  }
  let total = 0;
  let settled = false;
  const finish = () => {
    if (!settled) {
      settled = true;
      clearTimeout(streamTimeout);
    }
  };
  const body = new ReadableStream<Uint8Array>({
    async pull(ctrl) {
      try {
        const { done, value } = await reader.read();
        if (done) {
          finish();
          ctrl.close();
          return;
        }
        total += value.byteLength;
        ctrl.enqueue(value);
        if (total > STREAM_MAX_BYTES) {
          finish();
          await reader.cancel();
          ctrl.close();
        }
      } catch (error) {
        finish();
        ctrl.error(new Error(safeError(error)));
      }
    },
    async cancel(reason) {
      finish();
      await reader.cancel(reason).catch(() => undefined);
    },
  });
  return new Response(body, {
    status: 200,
    headers: {
      ...BASE_HEADERS,
      "Content-Type": baseContentType(contentType, url),
      "Cache-Control": "no-store, max-age=0",
    },
  });
}
