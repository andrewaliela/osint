import { fetchJson } from "@/lib/feed-http";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type Manifest = {
  host?: string;
  radar?: { past?: Array<{ time?: number; path?: string }> };
};

/** Keyless RainViewer radar manifest; only the most recent frame is exposed. */
export async function GET(): Promise<Response> {
  try {
    const data = await fetchJson<Manifest>("https://api.rainviewer.com/public/weather-maps.json", {
      timeoutMs: 20_000, maxBytes: 512 * 1024,
    });
    const latest = data.radar?.past?.[data.radar.past.length - 1];
    if (!data.host || !latest?.path) throw new Error("no radar frame");
    return Response.json({ host: data.host, path: latest.path, time: latest.time });
  } catch {
    return Response.json({ error: "Rain radar unavailable" }, { status: 503 });
  }
}
