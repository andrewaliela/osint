import { createHash } from "node:crypto";
import { collection, emptyPayload, pointFeature, type FeedFeature, type FeedPayload } from "../feed-contract";
import { fetchJson } from "../feed-http";

const WS_URL = "wss://stream.aisstream.io/v0/stream";
const WINDOW_MS = 30 * 60_000;
const MAX_VESSELS = 500;
const RECONNECT_BASE_MS = 5_000;
const RECONNECT_MAX_MS = 60_000;
const SOURCE = "AISStream.io — live AIS position reports (API key required)";

/**
 * Keyless fallback: Fintraffic's open Digitraffic AIS REST feed. It is
 * reachable from cloud/serverless egress (where long-lived WebSockets are
 * unreliable) and licensed CC BY 4.0. Coverage is Finnish waters only, so it
 * supplements — never replaces — the global AISStream subscription.
 */
const DIGITRAFFIC_URL = "https://meri.digitraffic.fi/api/ais/v1/locations";
const DIGITRAFFIC_SOURCE = "Fintraffic Digitraffic AIS — Finnish waters (CC BY 4.0)";
const DIGITRAFFIC_MAX = 400;

type DigitrafficResponse = {
  features?: Array<{
    mmsi?: number;
    geometry?: { coordinates?: unknown[] };
    properties?: { mmsi?: number; sog?: number; cog?: number; heading?: number };
  }>;
};

/**
 * Chokepoint subscription areas, each [[south, west], [north, east]].
 * Layered boxes (An MIT reference; pattern from src/app/api/maritime/route.ts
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
  const key = process.env.AISSTREAM_API_KEY ?? "";
  const connected = key ? ensureConnection() : false;
  const cutoff = Date.now() - WINDOW_MS;
  for (const [id, position] of positions) {
    if (position.seenAt < cutoff) {
      positions.delete(id);
      names.delete(id);
    }
  }
  const features: FeedFeature[] = [];
  const seen = new Set<string>();
  for (const [id, position] of [...positions.entries()].slice(0, MAX_VESSELS)) {
    const sog = position.sog !== undefined ? `${(position.sog * 1.852).toFixed(1)} km/h` : "speed n/a";
    const cog = position.cog !== undefined ? `course ${Math.round(position.cog)}°` : "course n/a";
    seen.add(id);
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

  // Keyless supplement so the layer stays real even when the WebSocket is cold,
  // blocked or has no key. Only genuine upstream positions are ever rendered.
  let digitrafficCount = 0;
  let digitrafficFailed = false;
  if (features.length < MAX_VESSELS) {
    try {
      const data = await fetchJson<DigitrafficResponse>(DIGITRAFFIC_URL, {
        timeoutMs: 20_000,
        maxBytes: 8 * 1024 * 1024,
      });
      for (const feature of (data.features ?? []).slice(0, DIGITRAFFIC_MAX)) {
        const coords = feature.geometry?.coordinates;
        const lng = Array.isArray(coords) ? Number(coords[0]) : Number.NaN;
        const lat = Array.isArray(coords) ? Number(coords[1]) : Number.NaN;
        if (!Number.isFinite(lng) || !Number.isFinite(lat)) continue;
        if (Math.abs(lat) > 90 || Math.abs(lng) > 180) continue;
        const mmsi = String(feature.mmsi ?? feature.properties?.mmsi ?? "");
        if (!mmsi || seen.has(mmsi)) continue;
        seen.add(mmsi);
        const sog = typeof feature.properties?.sog === "number" ? `${(feature.properties.sog * 1.852).toFixed(1)} km/h` : "speed n/a";
        const cog = typeof feature.properties?.cog === "number" ? `course ${Math.round(feature.properties.cog)}°` : "course n/a";
        features.push(
          pointFeature(
            `ais-${mmsi}`,
            `MMSI ${mmsi}`,
            `Digitraffic AIS position · MMSI ${mmsi} · ${sog} · ${cog} · Finnish waters (CC BY 4.0)`,
            lng,
            lat,
            "maritime",
          ),
        );
        digitrafficCount += 1;
      }
    } catch {
      digitrafficFailed = true;
    }
  }

  if (features.length === 0) {
    return emptyPayload(
      "maritime",
      `${SOURCE} · ${DIGITRAFFIC_SOURCE}`,
      connected ? "degraded" : "unavailable",
      connected
        ? `AIS stream connected but no position reports arrived, and the keyless Digitraffic feed returned none${digitrafficFailed ? " (request failed)" : ""}. No vessels are shown; positions are never simulated. ${key ? statusText(key) : ""}`.trim()
        : `No AIS source returned positions.${key ? "" : " AISSTREAM_API_KEY is not set."}${digitrafficFailed ? " The keyless Digitraffic request also failed." : ""} No vessels are shown; positions are never simulated.`,
    );
  }

  const parts = [`${features.length} real AIS position reports`];
  if (digitrafficCount > 0) parts.push(`${digitrafficCount} from the keyless Finnish Digitraffic feed`);
  if (features.length - digitrafficCount > 0) parts.push(`${features.length - digitrafficCount} from AISStream`);
  if (key) parts.push(statusText(key));
  return {
    id: "maritime",
    state: "live",
    source: `${SOURCE} · ${DIGITRAFFIC_SOURCE}`,
    fetchedAt: new Date().toISOString(),
    reason: `Showing ${parts.join("; ")}.`,
    features: collection(features),
  };
}
