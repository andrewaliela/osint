import type { Feature, FeatureCollection, LineString, Point } from "geojson";

/**
 * Deterministic, hand-authored SAMPLE data for the OSINT globe.
 *
 * These are illustrative positions and identifiers, not observations from a
 * live feed. Nothing here is a claim about a real aircraft, vessel, camera,
 * incident or event at a given time; names mix real place names with clearly
 * synthetic record IDs. The UI labels every bundled layer DEMO. The only
 * optional live source (USGS earthquakes) is fetched at runtime by the globe
 * component and is labelled separately.
 *
 * No data from God's Eye View, World Monitor or TeleGeography is included.
 * Coordinate choices are ordinary public geography, not copied datasets.
 */

export const LAYER_IDS = [
  "aviation",
  "maritime",
  "satellites",
  "cctv",
  "seismic",
  "fires",
  "cyber",
  "news",
  "conflict",
  "cables",
  "seismicLive",
] as const;

export type LayerId = (typeof LAYER_IDS)[number];
export type LayerGroup = "mobility" | "infrastructure" | "events" | "signals";
export type LayerKind = "point" | "line";
export type DataSource = "sample" | "usgs";

export type LayerDefinition = {
  id: LayerId;
  group: LayerGroup;
  kind: LayerKind;
  color: string;
  radius: number;
  source: DataSource;
};

/** Palette follows the dark operations HUD: cyan/gold on near-black. */
export const LAYERS: LayerDefinition[] = [
  { id: "aviation", group: "mobility", kind: "point", color: "#00E5FF", radius: 4.5, source: "sample" },
  { id: "maritime", group: "mobility", kind: "point", color: "#448AFF", radius: 4.5, source: "sample" },
  { id: "satellites", group: "mobility", kind: "point", color: "#B388FF", radius: 4.5, source: "sample" },
  { id: "cables", group: "infrastructure", kind: "line", color: "#4DD0E1", radius: 2, source: "sample" },
  { id: "cctv", group: "infrastructure", kind: "point", color: "#00E676", radius: 4, source: "sample" },
  { id: "seismic", group: "events", kind: "point", color: "#FF9500", radius: 5, source: "sample" },
  { id: "seismicLive", group: "events", kind: "point", color: "#FFB300", radius: 5, source: "usgs" },
  { id: "fires", group: "events", kind: "point", color: "#FF6D00", radius: 5, source: "sample" },
  { id: "conflict", group: "events", kind: "point", color: "#FF3D3D", radius: 6, source: "sample" },
  { id: "cyber", group: "signals", kind: "point", color: "#E040FB", radius: 4.5, source: "sample" },
  { id: "news", group: "signals", kind: "point", color: "#D4AF37", radius: 4, source: "sample" },
];

export const LAYER_GROUPS: LayerGroup[] = ["mobility", "infrastructure", "events", "signals"];

export type SamplePoint = [id: string, name: string, lat: number, lng: number, detail: string];
type SampleLine = [id: string, name: string, coordinates: [number, number][], detail: string];

export type OsintProperties = {
  id: string;
  category: LayerId;
  name: string;
  detail: string;
  source: DataSource;
};

function pointFeatures(category: LayerId, rows: SamplePoint[]): Feature<Point, OsintProperties>[] {
  return rows.map(([id, name, lat, lng, detail]) => ({
    type: "Feature",
    id,
    geometry: { type: "Point", coordinates: [lng, lat] },
    properties: { id, category, name, detail, source: "sample" },
  }));
}

function lineFeatures(category: LayerId, rows: SampleLine[]): Feature<LineString, OsintProperties>[] {
  return rows.map(([id, name, coordinates, detail]) => ({
    type: "Feature",
    id,
    geometry: { type: "LineString", coordinates },
    properties: { id, category, name, detail, source: "sample" },
  }));
}

function collection(features: Feature<Point | LineString, OsintProperties>[]): FeatureCollection<Point | LineString, OsintProperties> {
  return { type: "FeatureCollection", features };
}

const aviation: SamplePoint[] = [
  ["AV-NBO-01", "Jomo Kenyatta (sample track)", -1.3192, 36.9278, "Airport reference point · sample"],
  ["AV-LHR-02", "Heathrow (sample track)", 51.47, -0.4543, "Airport reference point · sample"],
  ["AV-DXB-03", "Dubai International (sample track)", 25.2532, 55.3657, "Airport reference point · sample"],
  ["AV-JFK-04", "John F. Kennedy (sample track)", 40.6413, -73.7781, "Airport reference point · sample"],
  ["AV-CPT-05", "Cape Town (sample track)", -33.9715, 18.6021, "Airport reference point · sample"],
  ["AV-CAI-06", "Cairo (sample track)", 30.1219, 31.4056, "Airport reference point · sample"],
  ["AV-ADD-07", "Addis Ababa (sample track)", 8.9779, 38.7993, "Airport reference point · sample"],
  ["AV-SIN-08", "Changi (sample track)", 1.3644, 103.9915, "Airport reference point · sample"],
  ["AV-MED-09", "Mediterranean corridor", 35.2, 18.4, "Illustrative en-route position · sample"],
  ["AV-IND-10", "Indian Ocean corridor", -6.5, 72.0, "Illustrative en-route position · sample"],
  ["AV-ATL-11", "North Atlantic corridor", 48.5, -38.0, "Illustrative en-route position · sample"],
];

const maritime: SamplePoint[] = [
  ["MR-MBA-01", "Port of Mombasa", -4.0435, 39.6682, "Port reference point · sample"],
  ["MR-SUZ-02", "Suez Canal approach", 29.9, 32.55, "Chokepoint reference · sample"],
  ["MR-RTM-03", "Port of Rotterdam", 51.95, 4.14, "Port reference point · sample"],
  ["MR-SIN-04", "Singapore Strait", 1.26, 103.84, "Chokepoint reference · sample"],
  ["MR-CPT-05", "Port of Cape Town", -33.9, 18.42, "Port reference point · sample"],
  ["MR-SHA-06", "Port of Shanghai", 31.2, 121.5, "Port reference point · sample"],
  ["MR-LOS-07", "Port of Lagos", 6.44, 3.4, "Port reference point · sample"],
  ["MR-DUR-08", "Port of Durban", -29.87, 31.02, "Port reference point · sample"],
  ["MR-BAB-09", "Bab el-Mandeb", 12.6, 43.4, "Chokepoint reference · sample"],
  ["MR-HRM-10", "Strait of Hormuz", 26.6, 56.5, "Chokepoint reference · sample"],
  ["MR-GOG-11", "Gulf of Guinea transit", 4.0, 6.0, "Illustrative transit position · sample"],
];

const satellites: SamplePoint[] = [
  ["SA-ISS-01", "ISS ground track (sample)", -10.0, 40.0, "Illustrative sub-satellite point · sample"],
  ["SA-S2A-02", "Sentinel-2A track (sample)", 12.0, -60.0, "Illustrative sub-satellite point · sample"],
  ["SA-STL-03", "Starlink track (sample)", 30.0, -20.0, "Illustrative sub-satellite point · sample"],
  ["SA-GPS-04", "GPS track (sample)", 0.0, 120.0, "Illustrative sub-satellite point · sample"],
  ["SA-NOAA-05", "NOAA-20 track (sample)", -45.0, 80.0, "Illustrative sub-satellite point · sample"],
  ["SA-ONE-06", "OneWeb track (sample)", -20.0, -120.0, "Illustrative sub-satellite point · sample"],
  ["SA-TER-07", "Terra track (sample)", 5.0, 30.0, "Illustrative sub-satellite point · sample"],
  ["SA-PLT-08", "PlanetScope track (sample)", -5.0, 100.0, "Illustrative sub-satellite point · sample"],
];

const cctv: SamplePoint[] = [
  ["CC-LON-01", "London public camera (sample)", 51.5074, -0.1278, "Public-space camera reference · sample"],
  ["CC-NBO-02", "Nairobi public camera (sample)", -1.2868, 36.8172, "Public-space camera reference · sample"],
  ["CC-LOS-03", "Lagos public camera (sample)", 6.5244, 3.3792, "Public-space camera reference · sample"],
  ["CC-CAI-04", "Cairo public camera (sample)", 30.0444, 31.2357, "Public-space camera reference · sample"],
  ["CC-SIN-05", "Singapore public camera (sample)", 1.3521, 103.8198, "Public-space camera reference · sample"],
  ["CC-JNB-06", "Johannesburg public camera (sample)", -26.2041, 28.0473, "Public-space camera reference · sample"],
  ["CC-DXB-07", "Dubai public camera (sample)", 25.2048, 55.2708, "Public-space camera reference · sample"],
  ["CC-NYC-08", "New York public camera (sample)", 40.7128, -74.006, "Public-space camera reference · sample"],
  ["CC-KIN-09", "Kinshasa public camera (sample)", -4.4419, 15.2663, "Public-space camera reference · sample"],
  ["CC-IST-10", "Istanbul public camera (sample)", 41.0082, 28.9784, "Public-space camera reference · sample"],
];

const seismic: SamplePoint[] = [
  ["EQ-CHL-01", "Chile seismic zone", -35.5, -72.5, "Illustrative M-class sample · sample"],
  ["EQ-JPN-02", "Japan seismic zone", 38.3, 142.4, "Illustrative M-class sample · sample"],
  ["EQ-IDN-03", "Indonesia seismic zone", -2.5, 101.5, "Illustrative M-class sample · sample"],
  ["EQ-TUR-04", "Türkiye seismic zone", 37.1, 37.2, "Illustrative M-class sample · sample"],
  ["EQ-NPL-05", "Nepal seismic zone", 28.2, 84.7, "Illustrative M-class sample · sample"],
  ["EQ-ALS-06", "Alaska seismic zone", 61.3, -149.6, "Illustrative M-class sample · sample"],
  ["EQ-NZL-07", "New Zealand seismic zone", -40.5, 175.5, "Illustrative M-class sample · sample"],
  ["EQ-TZA-08", "Tanzania seismic zone", -6.5, 35.5, "Illustrative M-class sample · sample"],
  ["EQ-MAR-09", "Morocco seismic zone", 31.1, -7.8, "Illustrative M-class sample · sample"],
  ["EQ-HTI-10", "Haiti seismic zone", 18.4, -72.6, "Illustrative M-class sample · sample"],
];

const fires: SamplePoint[] = [
  ["FR-AMZ-01", "Amazon hotspot (sample)", -3.1, -60.0, "Illustrative thermal anomaly · sample"],
  ["FR-CAL-02", "California hotspot (sample)", 38.5, -121.5, "Illustrative thermal anomaly · sample"],
  ["FR-AUS-03", "Australia hotspot (sample)", -34.5, 149.5, "Illustrative thermal anomaly · sample"],
  ["FR-COD-04", "Congo basin hotspot (sample)", -2.0, 23.0, "Illustrative thermal anomaly · sample"],
  ["FR-SIB-05", "Siberia hotspot (sample)", 62.0, 110.0, "Illustrative thermal anomaly · sample"],
  ["FR-ESP-06", "Spain hotspot (sample)", 40.2, -4.5, "Illustrative thermal anomaly · sample"],
  ["FR-GRC-07", "Greece hotspot (sample)", 38.0, 23.5, "Illustrative thermal anomaly · sample"],
  ["FR-CAN-08", "Canada hotspot (sample)", 55.0, -110.0, "Illustrative thermal anomaly · sample"],
  ["FR-KEN-09", "Kenya hotspot (sample)", -0.5, 36.8, "Illustrative thermal anomaly · sample"],
  ["FR-IDN-10", "Indonesia hotspot (sample)", -1.5, 103.5, "Illustrative thermal anomaly · sample"],
];

const cyber: SamplePoint[] = [
  ["CY-ASH-01", "Ashburn network node (sample)", 39.0, -77.5, "Illustrative incident class: service disruption · sample"],
  ["CY-FRA-02", "Frankfurt network node (sample)", 50.11, 8.68, "Illustrative incident class: credential abuse · sample"],
  ["CY-SIN-03", "Singapore network node (sample)", 1.3, 103.8, "Illustrative incident class: scanning · sample"],
  ["CY-SAO-04", "São Paulo network node (sample)", -23.55, -46.63, "Illustrative incident class: phishing · sample"],
  ["CY-NBO-05", "Nairobi network node (sample)", -1.29, 36.82, "Illustrative incident class: service disruption · sample"],
  ["CY-LON-06", "London network node (sample)", 51.5, -0.12, "Illustrative incident class: credential abuse · sample"],
  ["CY-SYD-07", "Sydney network node (sample)", -33.87, 151.21, "Illustrative incident class: scanning · sample"],
  ["CY-BOM-08", "Mumbai network node (sample)", 19.08, 72.88, "Illustrative incident class: phishing · sample"],
  ["CY-LOS-09", "Lagos network node (sample)", 6.52, 3.38, "Illustrative incident class: service disruption · sample"],
  ["CY-AMS-10", "Amsterdam network node (sample)", 52.37, 4.9, "Illustrative incident class: scanning · sample"],
];

const news: SamplePoint[] = [
  ["NW-NBO-01", "Nairobi newsroom (sample)", -1.2868, 36.8172, "Illustrative public-interest topic · sample"],
  ["NW-CAI-02", "Cairo newsroom (sample)", 30.0444, 31.2357, "Illustrative public-interest topic · sample"],
  ["NW-DAK-03", "Dakar newsroom (sample)", 14.7167, -17.4677, "Illustrative public-interest topic · sample"],
  ["NW-JNB-04", "Johannesburg newsroom (sample)", -26.2041, 28.0473, "Illustrative public-interest topic · sample"],
  ["NW-LON-05", "London newsroom (sample)", 51.5074, -0.1278, "Illustrative public-interest topic · sample"],
  ["NW-BRU-06", "Brussels newsroom (sample)", 50.8503, 4.3517, "Illustrative public-interest topic · sample"],
  ["NW-DEL-07", "New Delhi newsroom (sample)", 28.6139, 77.209, "Illustrative public-interest topic · sample"],
  ["NW-BJS-08", "Beijing newsroom (sample)", 39.9042, 116.4074, "Illustrative public-interest topic · sample"],
  ["NW-WDC-09", "Washington newsroom (sample)", 38.9072, -77.0369, "Illustrative public-interest topic · sample"],
  ["NW-BOG-10", "Bogotá newsroom (sample)", 4.711, -74.0721, "Illustrative public-interest topic · sample"],
];

// Illustrative regions only: not an assessment, not a live conflict feed.
const conflict: SamplePoint[] = [
  ["CF-EUR-01", "Eastern Europe (illustrative)", 48.0, 37.8, "Sample tension-area marker · not an assessment"],
  ["CF-GZA-02", "Gaza (illustrative)", 31.4, 34.4, "Sample tension-area marker · not an assessment"],
  ["CF-SDN-03", "Sudan (illustrative)", 15.5, 32.5, "Sample tension-area marker · not an assessment"],
  ["CF-MMR-04", "Myanmar (illustrative)", 21.0, 96.0, "Sample tension-area marker · not an assessment"],
  ["CF-COD-05", "DR Congo (illustrative)", -1.7, 29.2, "Sample tension-area marker · not an assessment"],
  ["CF-YEM-06", "Yemen (illustrative)", 15.3, 44.2, "Sample tension-area marker · not an assessment"],
  ["CF-SHL-07", "Sahel (illustrative)", 14.5, 1.5, "Sample tension-area marker · not an assessment"],
  ["CF-RSE-08", "Red Sea (illustrative)", 18.0, 40.0, "Sample tension-area marker · not an assessment"],
  ["CF-TWN-09", "Taiwan Strait (illustrative)", 24.5, 119.5, "Sample tension-area marker · not an assessment"],
  ["CF-DMZ-10", "Korean DMZ (illustrative)", 38.0, 127.0, "Sample tension-area marker · not an assessment"],
];

// Hand-authored segments between public landing areas. Not a copy of any
// commercial cable dataset; geometry is deliberately coarse.
const cables: SampleLine[] = [
  ["SB-MRS-ALE-01", "Marseille – Alexandria (sample)", [[5.4, 43.3], [19.0, 36.5], [29.9, 31.2]], "Illustrative route segment · sample"],
  ["SB-ALE-SUZ-02", "Alexandria – Suez (sample)", [[29.9, 31.2], [32.55, 29.9]], "Illustrative route segment · sample"],
  ["SB-MBA-MRS-03", "Mombasa – Marseille (sample)", [[39.67, -4.04], [32.5, 12.0], [18.0, 30.0], [5.4, 43.3]], "Illustrative route segment · sample"],
  ["SB-CPT-SAO-04", "Cape Town – São Paulo (sample)", [[18.42, -33.9], [0.0, -38.0], [-46.63, -23.55]], "Illustrative route segment · sample"],
  ["SB-BOM-SIN-05", "Mumbai – Singapore (sample)", [[72.88, 19.08], [88.0, 10.0], [103.84, 1.26]], "Illustrative route segment · sample"],
  ["SB-SYD-LAX-06", "Sydney – Los Angeles (sample)", [[151.21, -33.87], [-170.0, -20.0], [-118.24, 34.05]], "Illustrative route segment · sample"],
  ["SB-LAG-LON-07", "Lagos – London (sample)", [[3.4, 6.44], [-9.0, 30.0], [-0.12, 51.5]], "Illustrative route segment · sample"],
];

const pointCollections: Partial<Record<LayerId, FeatureCollection<Point | LineString, OsintProperties>>> = {
  aviation: collection(pointFeatures("aviation", aviation)),
  maritime: collection(pointFeatures("maritime", maritime)),
  satellites: collection(pointFeatures("satellites", satellites)),
  cctv: collection(pointFeatures("cctv", cctv)),
  seismic: collection(pointFeatures("seismic", seismic)),
  fires: collection(pointFeatures("fires", fires)),
  cyber: collection(pointFeatures("cyber", cyber)),
  news: collection(pointFeatures("news", news)),
  conflict: collection(pointFeatures("conflict", conflict)),
  cables: collection(lineFeatures("cables", cables)),
};

export const EMPTY_COLLECTION: FeatureCollection<Point, OsintProperties> = { type: "FeatureCollection", features: [] };

/** GeoJSON ready for MapLibre `addSource`. The live seismic source starts empty. */
export const SAMPLE_GEOJSON: Record<LayerId, FeatureCollection<Point | LineString, OsintProperties>> = {
  aviation: pointCollections.aviation!,
  maritime: pointCollections.maritime!,
  satellites: pointCollections.satellites!,
  cctv: pointCollections.cctv!,
  seismic: pointCollections.seismic!,
  fires: pointCollections.fires!,
  cyber: pointCollections.cyber!,
  news: pointCollections.news!,
  conflict: pointCollections.conflict!,
  cables: pointCollections.cables!,
  seismicLive: EMPTY_COLLECTION,
};

export const SAMPLE_COUNTS: Record<LayerId, number> = Object.fromEntries(
  LAYERS.map((layer) => [layer.id, SAMPLE_GEOJSON[layer.id].features.length]),
) as Record<LayerId, number>;

/** Convert a USGS GeoJSON feed into the same shape used by the globe layers.
 *  Only geometry, id, place and magnitude are retained; everything else is
 *  discarded so no live claim can leak into the sample data. */
export function usgsToFeatures(data: unknown): Feature<Point, OsintProperties>[] {
  if (!data || typeof data !== "object") return [];
  const features = (data as { features?: unknown }).features;
  if (!Array.isArray(features)) return [];
  const out: Feature<Point, OsintProperties>[] = [];
  for (const raw of features) {
    if (!raw || typeof raw !== "object") continue;
    const feature = raw as {
      id?: unknown;
      geometry?: { type?: unknown; coordinates?: unknown };
      properties?: { mag?: unknown; place?: unknown; time?: unknown };
    };
    const coords = feature.geometry?.coordinates;
    if (feature.geometry?.type !== "Point" || !Array.isArray(coords) || coords.length < 2) continue;
    const [lng, lat] = coords as number[];
    if (typeof lng !== "number" || typeof lat !== "number") continue;
    const props = feature.properties ?? {};
    const id = typeof feature.id === "string" ? feature.id : `usgs-${out.length}`;
    const mag = typeof props.mag === "number" ? props.mag.toFixed(1) : "n/a";
    const place = typeof props.place === "string" ? props.place : "location not reported";
    const time = typeof props.time === "number" ? new Date(props.time).toISOString().slice(11, 16) : "time unknown";
    out.push({
      type: "Feature",
      id,
      geometry: { type: "Point", coordinates: [lng, lat] },
      properties: {
        id,
        category: "seismicLive",
        name: `M ${mag} · ${place}`,
        detail: `USGS feed · ${time} Z · M ${mag}`,
        source: "usgs",
      },
    });
  }
  return out;
}

/**
 * Day/night terminator as a closed polygon. Adapted from OSIRIS
 * (https://github.com/simplifaisoul/osiris), MIT licensed; the original
 * `computeSolarTerminator` is in src/components/OsirisMap.tsx. The polygon is
 * a coarse geometric approximation for visual context, not a solar ephemeris.
 */
export function solarTerminator(date: Date): [number, number][] {
  const dayOfYear = Math.floor((date.getTime() - new Date(date.getUTCFullYear(), 0, 0).getTime()) / 86_400_000);
  const declination = -23.44 * Math.cos((2 * Math.PI / 365) * (dayOfYear + 10));
  const decRad = (declination * Math.PI) / 180;
  const utcHours = date.getUTCHours() + date.getUTCMinutes() / 60;
  const subsolarLng = (12 - utcHours) * 15;
  const points: [number, number][] = [];
  for (let lng = -180; lng <= 180; lng += 2) {
    const lngRad = ((lng - subsolarLng) * Math.PI) / 180;
    const lat = (Math.atan(-Math.cos(lngRad) / Math.tan(decRad)) * 180) / Math.PI;
    points.push([lng, lat]);
  }
  const darkSide = declination >= 0 ? -90 : 90;
  points.push([180, darkSide], [-180, darkSide], points[0]);
  return points;
}
