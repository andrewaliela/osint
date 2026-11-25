import { createHash } from "node:crypto";
import { collection, emptyPayload, pointFeature, type FeedFeature, type FeedPayload } from "../feed-contract";

const WS_URL = "wss://stream.aisstream.io/v0/stream";
const WINDOW_MS = 5 * 60_000;
const MAX_VESSELS = 500;
const RECONNECT_BASE_MS = 5_000;
const RECONNECT_MAX_MS = 60_000;
const SOURCE = "AISStream.io — live AIS position reports (API key required)";

/**
 * Chokepoint subscription areas, each [[south, west], [north, east]].
 * OSIRIS-style boxes (OSIRIS is MIT; pattern from src/app/api/maritime/route.ts
 * lines 118–139). No global box is requested: the free tier is better spent on
 * high-value traffic, and only real position reports inside these boxes arrive.
 */
const CHOKEPOINTS = [
  // A wide global box ensures a cold serverless instance receives real AIS
  // reports immediately; chokepoint boxes below highlight high-value traffic.
  { name: "Global AIS sample", box: [[-78, -179], [78, 179]] },
  { name: "Hormuz", box: [[25.0, 54.0], [27.5, 57.5]] },
  { name: "Bab el-Mandeb", box: [[12.0, 42.5], [14.0, 44.0]] },
  { name: "Suez", box: [[27.0, 32.0], [32.0, 33.5]] },
  { name: "Malacca", box: [[1.0, 103.0], [3.0, 104.5]] },
  { name: "Taiwan", box: [[22.0, 118.0], [26.0, 121.0]] },
  { name: "Rotterdam", box: [[50.0, 0.0], [53.0, 5.0]] },
  { name: "Los Angeles", box: [[33.0, -119.0], [34.5, -117.0]] },
] as const;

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
let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
let attempts = 0;
let nextAttemptAt = 0;
let connectedFingerprint: string | null = null;

function num(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const n = Number(value);
    if (Number.isFinite(n)) return n;
  }
  return null;
}

/** Short SHA-256 prefix: enough to identify which configured key is in use,
 *  impossible to reconstruct the key from. Standard library, no custom crypto. */
function keyFingerprint(key: string): string {
  return createHash("sha256").update(key).digest("hex").slice(0, 8);
}

/** Human-readable connection/key state for the feed's `reason`. */
function statusText(key: string): string {
  const fingerprint = connectedFingerprint ?? keyFingerprint(key);
  const state = connectedFingerprint ? "connected with" : "configured for";
  const boxes = CHOKEPOINTS.map((chokepoint) => chokepoint.name).join(", ");
  const backoff =
    reconnectTimer && nextAttemptAt > Date.now()
      ? ` Next reconnect attempt in ${Math.ceil((nextAttemptAt - Date.now()) / 1000)}s.`
      : "";
  return `AISStream key ${state} fingerprint ${fingerprint} (SHA-256 prefix, not the key); subscription boxes: ${boxes}.${backoff}`;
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

/** Exponential backoff, capped, single pending timer. A socket that fails on
 *  open is retried instead of leaving the layer permanently unavailable. */
function scheduleReconnect(): void {
  if (reconnectTimer) return;
  const delay = Math.min(RECONNECT_BASE_MS * 2 ** attempts, RECONNECT_MAX_MS);
  attempts += 1;
  nextAttemptAt = Date.now() + delay;
  reconnectTimer = setTimeout(() => {
    reconnectTimer = null;
    socket = null;
    ensureConnection();
  }, delay);
}

function ensureConnection(): boolean {
  const key = process.env.AISSTREAM_API_KEY;
  if (!key) return false;
  if (socket && (socket.readyState === 0 || socket.readyState === 1)) return true;
  if (Date.now() < nextAttemptAt) return false;
  try {
    const ws = new WebSocket(WS_URL);
    socket = ws;
    ws.onopen = () => {
      if (socket !== ws) return;
      attempts = 0;
      nextAttemptAt = 0;
      connectedFingerprint = keyFingerprint(key);
      ws.send(
        JSON.stringify({
          APIKey: key,
          BoundingBoxes: CHOKEPOINTS.map((chokepoint) => chokepoint.box),
          FilterMessageTypes: ["PositionReport", "ShipStaticData"],
        }),
      );
    };
    ws.onmessage = onMessage as (event: MessageEvent) => void;
    // Deliberately silent: errors never log a key-bearing subscription.
    ws.onerror = () => undefined;
    ws.onclose = () => {
      if (socket !== ws) return;
      socket = null;
      connectedFingerprint = null;
      scheduleReconnect();
    };
    return true;
  } catch {
    socket = null;
    scheduleReconnect();
    return false;
  }
}

export async function maritimeFeed(): Promise<FeedPayload> {
  const key = process.env.AISSTREAM_API_KEY;
  if (!key) {
    return emptyPayload(
      "maritime",
      SOURCE,
      "key_missing",
      "AISSTREAM_API_KEY is not set. No vessels are shown; positions are never simulated.",
    );
  }
  const connected = ensureConnection();
  const cutoff = Date.now() - WINDOW_MS;
  for (const [id, position] of positions) {
    if (position.seenAt < cutoff) {
      positions.delete(id);
      names.delete(id);
    }
  }
  const features: FeedFeature[] = [];
  for (const [id, position] of [...positions.entries()].slice(0, MAX_VESSELS)) {
    const sog = position.sog !== undefined ? `${(position.sog * 1.852).toFixed(1)} km/h` : "speed n/a";
    const cog = position.cog !== undefined ? `course ${Math.round(position.cog)}°` : "course n/a";
    features.push(
      pointFeature(
        `ais-${id}`,
        names.get(id) || `MMSI ${id}`,
        `AISStream live position · MMSI ${id} · ${sog} · ${cog} · ${new Date(position.seenAt).toISOString().slice(11, 19)}Z`,
        position.lng,
        position.lat,
        "maritime",
      ),
    );
  }
  const status = statusText(key);
  if (features.length === 0) {
    return emptyPayload(
      "maritime",
      SOURCE,
      connected ? "degraded" : "unavailable",
      connected
        ? `AIS stream connected; no position reports from the chokepoint boxes in the last 5 minutes. No vessels are shown until a real report arrives. ${status}`
        : `AIS stream could not be opened. No vessels are shown; positions are never simulated. ${status}`,
    );
  }
  return {
    id: "maritime",
    state: connected ? "live" : "degraded",
    source: SOURCE,
    fetchedAt: new Date().toISOString(),
    reason: `Showing ${features.length} vessels with real AIS position reports from the last 5 minutes (in-memory, per serverless instance). ${status}`,
    features: collection(features),
  };
}
