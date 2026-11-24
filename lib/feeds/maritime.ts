import { collection, emptyPayload, pointFeature, type FeedFeature, type FeedPayload } from "../feed-contract";

const WS_URL = "wss://stream.aisstream.io/v0/stream";
const WINDOW_MS = 5 * 60_000;
const MAX_VESSELS = 500;
const SOURCE = "AISStream.io — live AIS position reports (API key required)";

type Position = { lng: number; lat: number; sog?: number; cog?: number; seenAt: number };
type AisEnvelope = {
  Message?: {
    MessageType?: unknown;
    Message?: Record<string, unknown>;
  };
  MetaData?: { Mmsi?: unknown; MMSI?: unknown };
};

// Per-instance rolling buffer. Only real AIS reports ever enter it.
const positions = new Map<string, Position>();
const names = new Map<string, string>();
let socket: WebSocket | null = null;

function num(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const n = Number(value);
    if (Number.isFinite(n)) return n;
  }
  return null;
}

function isPositionMessage(type: unknown): boolean {
  return type === "PositionReport" || type === 1 || type === 2 || type === 3;
}

function onMessage(event: MessageEvent<string>) {
  let envelope: AisEnvelope;
  try {
    envelope = JSON.parse(typeof event.data === "string" ? event.data : "") as AisEnvelope;
  } catch {
    return;
  }
  const body = envelope.Message?.Message;
  if (!body || typeof body !== "object") return;
  const type = envelope.Message?.MessageType;
  const rawMmsi = body.MMSI ?? envelope.MetaData?.Mmsi ?? envelope.MetaData?.MMSI;
  const mmsi = num(rawMmsi);
  if (mmsi === null) return;
  const key = String(mmsi);
  if (isPositionMessage(type)) {
    const lat = num(body.Latitude);
    const lng = num(body.Longitude);
    if (lat === null || lng === null || Math.abs(lat) > 90 || Math.abs(lng) > 180) return;
    positions.set(key, { lat, lng, sog: num(body.Sog) ?? undefined, cog: num(body.Cog) ?? undefined, seenAt: Date.now() });
  } else if (type === "ShipStaticData" || type === 5) {
    const name = typeof body.Name === "string" ? body.Name.trim() : "";
    if (name) names.set(key, name);
  }
}

function ensureConnection(): boolean {
  const key = process.env.AISSTREAM_API_KEY;
  if (!key) return false;
  if (socket && (socket.readyState === 0 || socket.readyState === 1)) return true;
  try {
    socket = new WebSocket(WS_URL);
    socket.onopen = () => {
      socket?.send(
        JSON.stringify({
          APIKey: key,
          BoundingBoxes: [[[-90, -180], [90, 180]]],
          FilterMessageTypes: ["PositionReport", "ShipStaticData"],
        }),
      );
    };
    socket.onmessage = onMessage as (event: MessageEvent) => void;
    // Deliberately silent: errors never log a key-bearing subscription.
    socket.onerror = () => undefined;
    socket.onclose = () => {
      if (socket?.readyState === 3) socket = null;
    };
    return true;
  } catch {
    socket = null;
    return false;
  }
}

export async function maritimeFeed(): Promise<FeedPayload> {
  if (!process.env.AISSTREAM_API_KEY) {
    return emptyPayload(
      "maritime",
      SOURCE,
      "key_missing",
      "AISSTREAM_API_KEY is not set. No vessels are shown; positions are never simulated.",
    );
  }
  const connected = ensureConnection();
  const cutoff = Date.now() - WINDOW_MS;
  for (const [key, position] of positions) {
    if (position.seenAt < cutoff) positions.delete(key);
  }
  const features: FeedFeature[] = [];
  for (const [key, position] of [...positions.entries()].slice(0, MAX_VESSELS)) {
    const sog = position.sog !== undefined ? `${(position.sog * 1.852).toFixed(1)} km/h` : "speed n/a";
    const cog = position.cog !== undefined ? `course ${Math.round(position.cog)}°` : "course n/a";
    features.push(
      pointFeature(
        `ais-${key}`,
        names.get(key) || `MMSI ${key}`,
        `AISStream live position · MMSI ${key} · ${sog} · ${cog} · ${new Date(position.seenAt).toISOString().slice(11, 19)}Z`,
        position.lng,
        position.lat,
        "maritime",
      ),
    );
  }
  if (features.length === 0) {
    return emptyPayload(
      "maritime",
      SOURCE,
      connected ? "degraded" : "unavailable",
      connected
        ? "AIS stream connected; no position reports received in the last 5 minutes. No vessels are shown until a real report arrives."
        : "AIS stream could not be opened. No vessels are shown; positions are never simulated.",
    );
  }
  const featureCollection = collection(features);
  return {
    id: "maritime",
    state: connected ? "live" : "degraded",
    source: SOURCE,
    fetchedAt: new Date().toISOString(),
    reason: `Showing ${features.length} vessels with real AIS position reports from the last 5 minutes (in-memory, per serverless instance).`,
    features: featureCollection,
  };
}
