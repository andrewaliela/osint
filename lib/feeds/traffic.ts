import { getCached } from "../feed-cache";
import { collection, emptyPayload, lineFeature, numeric, payloadFrom, safeError, validLngLat, type FeedFeature, type FeedPayload } from "../feed-contract";
import { fetchJson } from "../feed-http";

const TTL_MS = 120_000;
/** Conservative per-instance soft cap on flow-segment requests; the 120s TTL
 *  already keeps the steady-state rate low. Override with TOMTOM_DAILY_BUDGET. */
const DEFAULT_DAILY_BUDGET = 4000;
const CREDIT = "Traffic flow data © TomTom";
const SOURCE = "TomTom Traffic flow segment data (live flow; API key required)";
const POINTS = [
  { name: "Nairobi", lat: -1.3, lng: 36.8 },
  { name: "Lagos", lat: 6.5, lng: 3.4 },
  { name: "Johannesburg", lat: -26, lng: 28 },
  { name: "London", lat: 51.5, lng: -0.1 },
] as const;

type Flow = {
  flowSegmentData?: {
    roadName?: unknown;
    currentSpeed?: unknown;
    freeFlowSpeed?: unknown;
    confidence?: unknown;
    coordinates?: { coordinate?: Array<{ latitude?: unknown; longitude?: unknown }> };
  };
};

/** UTC-day soft budget. When exhausted the cached flow is served stale by
 *  getCached; no request is made and no invented speed is shown. */
let budget: { day: string; count: number } = { day: "", count: 0 };

function dailyLimit(): number {
  const raw = process.env.TOMTOM_DAILY_BUDGET;
  const parsed = raw ? Number(raw) : NaN;
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : DEFAULT_DAILY_BUDGET;
}

function reserveRequests(count: number): boolean {
  const day = new Date().toISOString().slice(0, 10);
  if (budget.day !== day) budget = { day, count: 0 };
  if (budget.count >= dailyLimit()) return false;
  budget.count += count;
  return true;
}

export async function trafficFeed(): Promise<FeedPayload> {
  const key = process.env.TOMTOM_API_KEY;
  if (!key) {
    return emptyPayload(
      "traffic",
      SOURCE,
      "key_missing",
      "TOMTOM_API_KEY is not set. No traffic flow is shown and vehicles are never simulated.",
    );
  }
  const value = await getCached("traffic", TTL_MS, async () => {
    if (!reserveRequests(POINTS.length)) {
      throw new Error("TomTom daily request budget exhausted for this instance");
    }
    const features: FeedFeature[] = [];
    const failures: string[] = [];
    for (const point of POINTS) {
      const params = new URLSearchParams({ point: `${point.lat},${point.lng}`, key });
      try {
        const data = await fetchJson<Flow>(`https://api.tomtom.com/traffic/services/4/flowSegmentData/absolute/10/json?${params}`, {
          timeoutMs: 20_000,
          maxBytes: 512 * 1024,
        });
        const flow = data.flowSegmentData;
        const coordinates: [number, number][] = [];
        for (const coordinate of flow?.coordinates?.coordinate ?? []) {
          const lng = numeric(coordinate.longitude);
          const lat = numeric(coordinate.latitude);
          if (lng !== null && lat !== null && validLngLat(lng, lat)) coordinates.push([lng, lat]);
        }
        if (coordinates.length < 2) continue;
        const road = typeof flow?.roadName === "string" ? flow.roadName : `${point.name} road segment`;
        const speed = numeric(flow?.currentSpeed);
        const free = numeric(flow?.freeFlowSpeed);
        const confidence = numeric(flow?.confidence);
        features.push(
          lineFeature(
            `tomtom-${point.name.toLowerCase()}`,
            `${road} · ${point.name}`,
            `TomTom live flow · current ${speed ?? "n/a"} km/h · free-flow ${free ?? "n/a"} km/h · confidence ${confidence ?? "n/a"} · ${CREDIT}`,
            coordinates,
            "traffic",
          ),
        );
      } catch (error) {
        failures.push(`${point.name}: ${safeError(error)}`);
      }
    }
    if (features.length === 0) throw new Error(`No TomTom flow segments available (${failures.join("; ")})`);
    const result: {
      features: ReturnType<typeof collection>;
      source: string;
      fetchedAt: string;
      state: "live" | "degraded";
      reason?: string;
    } = {
      features: collection(features),
      source: SOURCE,
      fetchedAt: new Date().toISOString(),
      state: failures.length ? "degraded" : "live",
      reason: `Live TomTom flow segment speeds and real road geometry; 120s TTL. These are measured road-flow speeds, not live positions of individual vehicles. ${CREDIT}`,
    };
    if (failures.length) result.reason += ` Some segments failed: ${failures.join("; ")}.`;
    return result;
  });
  return payloadFrom("traffic", value);
}
