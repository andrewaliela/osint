import { getCached } from "../feed-cache";
import { collection, payloadFrom, pointFeature, validLngLat, type FeedFeature, type FeedPayload } from "../feed-contract";
import { fetchJson } from "../feed-http";

const URL = "https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_day.geojson";
const TTL_MS = 5 * 60_000;
const SOURCE = "USGS Earthquake Hazards Program — M2.5+ past 24h (public domain)";

type UsgsFeed = {
  features?: Array<{
    id?: unknown;
    geometry?: { type?: unknown; coordinates?: unknown };
    properties?: { mag?: unknown; place?: unknown; time?: unknown };
  }>;
};

export async function seismicFeed(): Promise<FeedPayload> {
  const value = await getCached("seismic", TTL_MS, async () => {
    const data = await fetchJson<UsgsFeed>(URL, {
      timeoutMs: 25_000,
      maxBytes: 4 * 1024 * 1024,
      accept: "application/geo+json, application/json",
    });
    const features: FeedFeature[] = [];
    for (const item of data.features ?? []) {
      const coords = item.geometry?.coordinates;
      if (item.geometry?.type !== "Point" || !Array.isArray(coords) || !validLngLat(coords[0], coords[1])) continue;
      const mag = typeof item.properties?.mag === "number" ? item.properties.mag.toFixed(1) : "n/a";
      const place = typeof item.properties?.place === "string" ? item.properties.place : "location not reported";
      const time = item.properties?.time;
      const stamp = typeof time === "number" ? new Date(time).toISOString().slice(0, 16).replace("T", " ") + "Z" : "time unknown";
      const id = typeof item.id === "string" ? item.id : `usgs-${features.length}`;
      features.push(
        pointFeature(
          `seismic-${id}`,
          `M ${mag} · ${place}`,
          `USGS magnitude ${mag} · ${stamp} · coordinates from USGS feed`,
          coords[0],
          coords[1],
          "seismic",
        ),
      );
    }
    return {
      features: collection(features),
      source: SOURCE,
      fetchedAt: new Date().toISOString(),
      state: "live" as const,
    };
  });
  return payloadFrom("seismic", value);
}
