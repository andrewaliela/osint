import { numeric, pointFeature, validLngLat, type FeedFeature } from "../feed-contract";
import { fetchJson } from "../feed-http";

/**
 * Shared GDELT 2.0 GEO helper. Only real ActionGeo-style coordinates returned
 * by GDELT are plotted; no centroid or jittered coordinates are invented.
 */
type GeoResponse = {
  features?: Array<{
    properties?: { name?: unknown; count?: unknown; url?: unknown };
    geometry?: { type?: unknown; coordinates?: unknown };
  }>;
};

export async function gdeltGeoFeatures(
  query: string,
  timespan: string,
  maxRecords: number,
  category: string,
): Promise<FeedFeature[]> {
  const params = new URLSearchParams({
    query,
    mode: "points",
    format: "geojson",
    timespan,
    maxrecords: String(maxRecords),
  });
  const data = await fetchJson<GeoResponse>(`https://api.gdeltproject.org/api/v2/geo/geo?${params}`, {
    timeoutMs: 30_000,
    maxBytes: 6 * 1024 * 1024,
  });
  const features: FeedFeature[] = [];
  for (const geo of data.features ?? []) {
    const coords = geo.geometry?.coordinates;
    if (geo.geometry?.type !== "Point" || !Array.isArray(coords) || !validLngLat(coords[0], coords[1])) continue;
    const name = typeof geo.properties?.name === "string" ? geo.properties.name : "GDELT geolocated mention";
    const count = numeric(geo.properties?.count);
    const id = `gdelt-${category}-${features.length}-${coords[0].toFixed(3)}-${coords[1].toFixed(3)}`;
    features.push(
      pointFeature(
        id,
        name,
        `GDELT 2.0 GEO · ${count === null ? "count n/a" : `${count} mentions`} · ${timespan} window`,
        coords[0],
        coords[1],
        category,
      ),
    );
  }
  return features;
}
