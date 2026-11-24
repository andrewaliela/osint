import { eciToGeodetic, gstime, propagate, twoline2satrec } from "satellite.js";
import { getCached } from "../feed-cache";
import {
  collection,
  numeric,
  payloadFrom,
  pointFeature,
  safeError,
  validLngLat,
  type FeedFeature,
  type FeedPayload,
  type FeedState,
} from "../feed-contract";
import { fetchJson, fetchText } from "../feed-http";

const TLE_URL = "https://celestrak.org/NORAD/elements/gp.php?GROUP=active&FORMAT=tle";
const TLE_TTL_MS = 6 * 60 * 60_000;
const LAUNCH_TTL_MS = 15 * 60_000;
const LAUNCH_URL = "https://ll.thespacedevs.com/2.3.0/launches/?limit=10&ordering=-net&mode=detailed";
const MAX_SATELLITES = 400;
const SOURCE = "CelesTrak / Dr T.S. Kelso (active TLE, SGP4) — optional LL2 launch schedule";

type LaunchResponse = {
  results?: Array<{
    id?: string;
    name?: unknown;
    net?: unknown;
    status?: { name?: unknown };
    pad?: {
      name?: unknown;
      location?: { name?: unknown; latitude?: unknown; longitude?: unknown };
    };
  }>;
};

function parseTles(text: string): Array<{ name: string; line1: string; line2: string }> {
  const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const sets: Array<{ name: string; line1: string; line2: string }> = [];
  for (let i = 0; i + 2 < lines.length; i += 3) {
    const line1 = lines[i + 1];
    const line2 = lines[i + 2];
    if (!line1.startsWith("1 ") || !line2.startsWith("2 ")) continue;
    sets.push({ name: lines[i].replace(/^0\s*/, ""), line1, line2 });
  }
  return sets;
}

async function tleFeatures(): Promise<{ features: FeedFeature[]; total: number; fetchedAt: string }> {
  const text = await fetchText(TLE_URL, {
    timeoutMs: 30_000,
    maxBytes: 8 * 1024 * 1024,
    accept: "text/plain",
    headers: { "User-Agent": "Raven-OSINT-Website/1.0 satellite-TLE-proxy (CelesTrak; Dr T.S. Kelso)" },
  });
  const sets = parseTles(text);
  if (sets.length === 0) throw new Error("CelesTrak returned no parseable TLE sets");
  const now = new Date();
  const gmst = gstime(now);
  const features: FeedFeature[] = [];
  for (const set of sets.slice(0, MAX_SATELLITES)) {
    try {
      const satrec = twoline2satrec(set.line1, set.line2);
      const pv = propagate(satrec, now, { communityDecayCheckEnabled: true });
      if (!pv) continue;
      const geo = eciToGeodetic(pv.position, gmst);
      if (!validLngLat(geo.longitude, geo.latitude)) continue;
      const id = set.line2.slice(2, 7).trim() || `sat-${features.length}`;
      features.push(
        pointFeature(
          `sat-${id}`,
          set.name || `NORAD ${id}`,
          `CelesTrak TLE · SGP4 sub-satellite point at ${now.toISOString().slice(11, 19)}Z · real propagation, not a track history`,
          geo.longitude,
          geo.latitude,
          "satellites",
        ),
      );
    } catch {
      // A single decayed/malformed TLE must not fail the whole feed.
      continue;
    }
  }
  if (features.length === 0) throw new Error("No satellite position could be propagated");
  return { features, total: sets.length, fetchedAt: now.toISOString() };
}

async function launchFeatures(): Promise<{ features: FeedFeature[]; fetchedAt: string }> {
  const token = process.env.LL2_API_TOKEN;
  if (!token) throw new Error("LL2_API_TOKEN is not configured");
  const data = await fetchJson<LaunchResponse>(LAUNCH_URL, {
    timeoutMs: 25_000,
    maxBytes: 4 * 1024 * 1024,
    headers: { Authorization: `Token ${token}` },
  });
  const features: FeedFeature[] = [];
  for (const launch of data.results ?? []) {
    const lat = numeric(launch.pad?.location?.latitude);
    const lng = numeric(launch.pad?.location?.longitude);
    if (lat === null || lng === null || !validLngLat(lng, lat)) continue;
    const id = typeof launch.id === "string" ? launch.id : `launch-${features.length}`;
    const name = typeof launch.name === "string" ? launch.name : "Upcoming launch";
    const net = typeof launch.net === "string" ? launch.net.slice(0, 16).replace("T", " ") + "Z" : "TBC";
    const status = typeof launch.status?.name === "string" ? launch.status.name : "status n/a";
    const pad = typeof launch.pad?.name === "string" ? launch.pad.name : "launch pad";
    features.push(
      pointFeature(`launch-${id}`, name, `LL2 scheduled ${net} · ${pad} · ${status}`, lng, lat, "satellites-launch"),
    );
  }
  if (features.length === 0) throw new Error("LL2 returned no geolocated launches");
  return { features, fetchedAt: new Date().toISOString() };
}

export async function satellitesFeed(): Promise<FeedPayload> {
  const tle = await getCached("satellites:tle", TLE_TTL_MS, async () => {
    const result = await tleFeatures();
    return {
      features: collection(result.features),
      source: SOURCE,
      fetchedAt: result.fetchedAt,
      state: "live" as const,
      total: result.total,
    };
  });
  const features = [...tle.features.features];
  let state: "live" | "degraded" = tle.state === "stale" ? "degraded" : "live";
  let reason: string | undefined = tle.state === "stale" ? `TLE catalog is last-good; ${tle.reason ?? ""}` : undefined;
  if (tle.total > MAX_SATELLITES) {
    reason = `${reason ? reason + " " : ""}Showing ${MAX_SATELLITES} of ${tle.total} active catalog objects (display cap); positions are SGP4-propagated from real CelesTrak TLEs.`;
  }

  if (process.env.LL2_API_TOKEN) {
    try {
      const launches = await getCached("satellites:launches", LAUNCH_TTL_MS, async () => {
        const result = await launchFeatures();
        return {
          features: collection(result.features),
          source: SOURCE,
          fetchedAt: result.fetchedAt,
          state: "live" as const,
        };
      });
      features.push(...launches.features.features);
      const launchState: FeedState = launches.state;
      if (launchState === "stale") {
        state = "degraded";
        reason = `${reason ? reason + " " : ""}Launch schedule is last-good; ${launches.reason ?? ""}`;
      }
    } catch (error) {
      state = "degraded";
      reason = `${reason ? reason + " " : ""}Launch schedule unavailable: ${safeError(error)}`;
    }
  }

  const result: {
    features: ReturnType<typeof collection>;
    source: string;
    fetchedAt: string;
    state: "live" | "degraded";
    reason?: string;
  } = {
    features: collection(features),
    source: SOURCE,
    fetchedAt: tle.fetchedAt,
    state,
  };
  if (reason) result.reason = reason;
  return payloadFrom("satellites", result);
}
