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
/** Dedicated Starlink group: the active catalogue alone can miss most
 *  Starlink TLEs (5 of ~1719 on 2026-12-30), which empties the comms
 *  sub-layer even though thousands of Starlink satellites are active. */
const STARLINK_TLE_URL = "https://celestrak.org/NORAD/elements/supplemental/sup-gp.php?FILE=starlink&FORMAT=tle";
/** Keyless SatNOGS fallback. CelesTrak often rate-limits/503s on serverless. */
const SATNOGS_URL = "https://db.satnogs.org/api/tle/?format=json";
const TLE_TTL_MS = 6 * 60 * 60_000;
const LAUNCH_TTL_MS = 15 * 60_000;
const LAUNCH_URL = "https://ll.thespacedevs.com/2.3.0/launches/?limit=10&ordering=-net&mode=detailed";
/** Bound SGP4 propagation and response size: keep every named category first,
 *  then fill with "other" objects. Larger catalogues are capped with an
 *  explicit reason instead of being silently truncated. */
const MAX_SATELLITES = 6000;
const SOURCE = "CelesTrak / Dr T.S. Kelso (active + Starlink TLE, SGP4), optional LL2 launch schedule";

/**
 * High-level satellite categories. These are the exact `properties.category`
 * values the renderer expects; `noradId` stays in the feature id/detail so the
 * feed contract's allowed property keys are unchanged.
 * Keyword rules follow an MIT reference, src/app/api/satellites/route.ts:14-55, 293-318.
 */
export type SatelliteCategory = "starlink" | "military" | "navigation" | "earth_obs" | "science" | "other";
export type CategoryCounts = Record<SatelliteCategory, number>;

const MILITARY_KEYWORDS = ["USA", "NROL", "LACROSSE", "MENTOR", "ORION", "TRUMPET", "SBIRS", "DSP", "COSMOS", "YAOGAN"] as const;
const NAVIGATION_KEYWORDS = ["GPS", "NAVSTAR", "GLONASS", "GALILEO", "BEIDOU"] as const;
const EARTH_KEYWORDS = ["PLANET", "WORLDVIEW", "FENGYUN", "GOES", "NOAA", "METEOSAT", "LANDSAT", "SENTINEL", "TERRA", "AQUA"] as const;
const STATION_KEYWORDS = ["ISS", "TIANGONG", "HUBBLE", "JAMES WEBB"] as const;

/** Classify from the real TLE name only; never from a guessed orbit or position. */
export function classifySatellite(name: string): SatelliteCategory {
  const upper = name.toUpperCase();
  // Debris is explicitly "other", matching the reference's ordering.
  if (upper.includes(" DEB") || upper.includes("DEBRIS") || upper.includes(" R/B")) return "other";
  if (MILITARY_KEYWORDS.some((keyword) => upper.includes(keyword))) return "military";
  if (upper.includes("STARLINK")) return "starlink";
  if (NAVIGATION_KEYWORDS.some((keyword) => upper.includes(keyword))) return "navigation";
  if (EARTH_KEYWORDS.some((keyword) => upper.includes(keyword))) return "earth_obs";
  if (STATION_KEYWORDS.some((keyword) => upper.includes(keyword))) return "science";
  return "other";
}

function emptyCounts(): CategoryCounts {
  return { starlink: 0, military: 0, navigation: 0, earth_obs: 0, science: 0, other: 0 };
}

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

type TleSet = { name: string; line1: string; line2: string };
type TleCacheValue = { sets: TleSet[]; fetchedAt: string; state: "live" };

async function fetchTleGroup(url: string, timeoutMs: number, maxBytes: number): Promise<TleSet[]> {
  const headers = { "User-Agent": "OSINT-FRAMEWORK/1.0 TLE proxy (CelesTrak; Dr T.S. Kelso)" };
  const text = await fetchText(url, { timeoutMs, maxBytes, accept: "text/plain", headers });
  const parsed = parseTles(text);
  if (parsed.length === 0) throw new Error("CelesTrak returned no parseable TLE sets");
  return parsed;
}

async function tleFeatures(): Promise<{
  features: FeedFeature[];
  total: number;
  categories: CategoryCounts;
  fetchedAt: string;
  source: string;
  note?: string;
  state: "live" | "degraded";
}> {
  // Each group is cached separately and persisted to the mounted cache
  // directory. CelesTrak allows one download per group every two hours, so a
  // container restart inside that window must reuse the last-good TLEs
  // instead of losing the Starlink group or substituting the smaller SatNOGS
  // catalogue. The two groups are requested once each and refreshed after 6h.
  const [activeResult, starlinkResult] = await Promise.allSettled([
    getCached<TleCacheValue>(
      "satellites:tle:active",
      TLE_TTL_MS,
      async () => ({
        sets: await fetchTleGroup(TLE_URL, 30_000, 8 * 1024 * 1024),
        fetchedAt: new Date().toISOString(),
        state: "live" as const,
      }),
      { persistName: "tle-active" },
    ),
    getCached<TleCacheValue>(
      "satellites:tle:starlink",
      TLE_TTL_MS,
      async () => ({
        sets: await fetchTleGroup(STARLINK_TLE_URL, 60_000, 6 * 1024 * 1024),
        fetchedAt: new Date().toISOString(),
        state: "live" as const,
      }),
      { persistName: "tle-starlink" },
    ),
  ]);

  const notes: string[] = [];
  let state: "live" | "degraded" = "live";
  let source = SOURCE;
  let sets: TleSet[] = activeResult.status === "fulfilled" ? activeResult.value.sets : [];
  if (activeResult.status === "fulfilled" && activeResult.value.state === "stale") {
    state = "degraded";
    notes.push(activeResult.value.reason ?? "Active TLE catalogue is last-good.");
  }
  if (sets.length === 0) {
    // Fallback: SatNOGS TLE catalogue (keyless). Source label changes with the source.
    const activeError = activeResult.status === "rejected" ? safeError(activeResult.reason) : "empty active catalogue";
    const rows = await fetchJson<Array<{ tle0?: string; tle1?: string; tle2?: string }>>(SATNOGS_URL, {
      timeoutMs: 30_000,
      maxBytes: 4 * 1024 * 1024,
    });
    sets = rows
      .filter((row) => typeof row.tle1 === "string" && typeof row.tle2 === "string")
      .map((row) => ({ name: String(row.tle0 ?? "SatNOGS object").replace(/^0\s*/, ""), line1: row.tle1 as string, line2: row.tle2 as string }));
    if (sets.length === 0) throw new Error("No parseable TLE sets from CelesTrak or SatNOGS");
    source = "SatNOGS TLE catalogue (keyless fallback), SGP4 positions; CelesTrak unavailable";
    state = "degraded";
    notes.push(`CelesTrak active catalogue unavailable (${activeError}); using SatNOGS TLE fallback.`);
  }

  const starlinkSets: TleSet[] = starlinkResult.status === "fulfilled" ? starlinkResult.value.sets : [];
  if (starlinkResult.status === "fulfilled" && starlinkResult.value.state === "stale") {
    state = "degraded";
    notes.push(starlinkResult.value.reason ?? "Starlink TLE catalogue is last-good.");
  }
  if (starlinkSets.length > 0) {
    // Starlink group first: its explicit STARLINK names win NORAD-id dedup.
    const seen = new Set<string>();
    const merged: TleSet[] = [];
    for (const set of [...starlinkSets, ...sets]) {
      const norad = set.line2.slice(2, 7).trim();
      if (seen.has(norad)) continue;
      seen.add(norad);
      merged.push(set);
    }
    sets = merged;
  } else {
    state = "degraded";
    const starError = starlinkResult.status === "rejected" ? safeError(starlinkResult.reason) : "empty Starlink catalogue";
    notes.push(`CelesTrak Starlink catalogue unavailable (${starError}); showing active catalogue only.`);
  }
  const note = notes.length ? ` ${notes.join(" ")}` : undefined;

  // Round-robin across categories under the display cap so a large Starlink
  // group can never crowd out military, navigation, earth observation,
  // science or generic objects.
  const totalBeforeCap = sets.length;
  const groups = new Map<SatelliteCategory, typeof sets>();
  for (const set of sets) {
    const category = classifySatellite(set.name);
    if (!groups.has(category)) groups.set(category, []);
    groups.get(category)!.push(set);
  }
  const order = [...groups.keys()];
  const capped: typeof sets = [];
  let hadMore = true;
  while (capped.length < MAX_SATELLITES && hadMore) {
    hadMore = false;
    for (const category of order) {
      const bucket = groups.get(category)!;
      if (bucket.length > 0 && capped.length < MAX_SATELLITES) {
        capped.push(bucket.shift()!);
        hadMore = true;
      }
    }
  }
  sets = capped;
  const now = new Date();
  const gmst = gstime(now);
  const features: FeedFeature[] = [];
  const categories = emptyCounts();
  for (const set of sets.slice(0, MAX_SATELLITES)) {
    try {
      const satrec = twoline2satrec(set.line1, set.line2);
      const pv = propagate(satrec, now, { communityDecayCheckEnabled: true });
      if (!pv) continue;
      const geo = eciToGeodetic(pv.position, gmst);
      // satellite.js returns geodetic longitude/latitude in RADIANS. GeoJSON
      // requires degrees, without this conversion every satellite collapses
      // near (0, 0) and appears detached from the globe.
      const lng = (geo.longitude * 180) / Math.PI;
      const lat = (geo.latitude * 180) / Math.PI;
      if (!validLngLat(lng, lat)) continue;
      // NORAD id comes from TLE line 2 columns 3-7 (real catalogue data).
      const noradId = set.line2.slice(2, 7).trim() || `idx-${features.length}`;
      const category = classifySatellite(set.name);
      categories[category] += 1;
      features.push(
        pointFeature(
          `sat-${noradId}`,
          set.name || `NORAD ${noradId}`,
          `CelesTrak TLE · NORAD ${noradId} · ${category} · SGP4 sub-satellite point at ${now.toISOString().slice(11, 19)}Z · real propagation, not a track history`,
          lng,
          lat,
          category,
        ),
      );
    } catch {
      // A single decayed/malformed TLE must not fail the whole feed.
      continue;
    }
  }
  if (features.length === 0) throw new Error("No satellite position could be propagated");
  return { features, total: totalBeforeCap, categories, fetchedAt: now.toISOString(), source, note, state };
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
      source: result.source,
      fetchedAt: result.fetchedAt,
      state: result.state,
      total: result.total,
      categories: result.categories,
      note: result.note,
    };
  });
  const features = [...tle.features.features];
  let state: "live" | "degraded" = tle.state === "live" ? "live" : "degraded";
  let reason: string | undefined = tle.state === "stale" ? `TLE catalog is last-good; ${tle.reason ?? ""}` : undefined;
  if (tle.note) reason = `${reason ? reason + " " : ""}${tle.note.trim()}`;
  if (tle.total > MAX_SATELLITES) {
    state = "degraded";
    reason = `${reason ? reason + " " : ""}Showing ${MAX_SATELLITES} of ${tle.total} active catalog objects (display cap); positions are SGP4-propagated from real CelesTrak TLEs.`;
  }
  const counts: CategoryCounts = tle.categories ?? emptyCounts();
  const distribution = (Object.entries(counts) as Array<[SatelliteCategory, number]>)
    .filter(([, count]) => count > 0)
    .map(([category, count]) => `${category} ${count}`)
    .join(", ");
  reason = `${reason ? reason + " " : ""}Categories: ${distribution || "none"}.`;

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
  } else {
    // The launch schedule is optional. Skipping it must not downgrade the
    // live TLE layer: positions below are still real SGP4 propagations.
    reason = `${reason ? reason + " " : ""}Launch Library 2 token not configured; launch schedule skipped. TLE positions still live.`;
  }

  const result: {
    features: ReturnType<typeof collection>;
    source: string;
    fetchedAt: string;
    state: "live" | "degraded";
    reason?: string;
  } = {
    features: collection(features),
    source: tle.source,
    fetchedAt: tle.fetchedAt,
    state,
  };
  if (reason) result.reason = reason;
  return payloadFrom("satellites", result);
}
