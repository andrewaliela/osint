import { collection, pointFeature, type FeedFeature, type FeedPayload, type FeedState } from "../feed-contract";
import { latestGdeltEvents } from "./gdelt-events";

const MAX_LOCATIONS = 20_000;
const SOURCE = "GDELT 2.0 event export — QuadClass 3/4, real ActionGeo coordinates";

export async function conflictFeed(): Promise<FeedPayload> {
  const exportData = await latestGdeltEvents();
  const aggregates = new Map<string, { lat: number; lng: number; count: number; codes: Map<string, number>; date: string }>();
  for (const event of exportData.events) {
    if (event.quadClass !== 3 && event.quadClass !== 4) continue;
    const key = `${event.fullName}|${event.lat.toFixed(2)}|${event.lng.toFixed(2)}`;
    let agg = aggregates.get(key);
    if (!agg) {
      agg = { lat: event.lat, lng: event.lng, count: 0, codes: new Map(), date: event.date };
      aggregates.set(key, agg);
    }
    agg.count += 1;
    agg.codes.set(event.eventCode, (agg.codes.get(event.eventCode) ?? 0) + 1);
  }
  const features: FeedFeature[] = [];
  for (const [key, agg] of [...aggregates.entries()].slice(0, MAX_LOCATIONS)) {
    const top = [...agg.codes.entries()].sort((a, b) => b[1] - a[1])[0];
    features.push(
      pointFeature(
        `gdelt-conflict-${features.length}`,
        key.split("|")[0],
        `GDELT ${agg.date} · ${agg.count} conflict event${agg.count === 1 ? "" : "s"} (QuadClass 3/4) · top CAMEO ${top?.[0] ?? "n/a"} · real ActionGeo coordinates`,
        agg.lng,
        agg.lat,
        "conflict",
      ),
    );
  }
  if (features.length === 0) throw new Error("GDELT export contained no geolocated conflict events");

  const state: FeedState = exportData.state === "stale" ? "degraded" : "live";
  const payload: FeedPayload = {
    id: "conflict",
    state,
    source: SOURCE,
    fetchedAt: exportData.fetchedAt,
    features: collection(features),
    reason: `Latest GDELT 15-minute export ${exportData.filename}.`,
  };
  if (state === "degraded") payload.reason += ` ${exportData.reason ?? "Showing last good export."}`;
  if (features.length === MAX_LOCATIONS) payload.reason += ` Display capped at ${MAX_LOCATIONS} locations.`;
  return payload;
}
