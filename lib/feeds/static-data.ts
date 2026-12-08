import { readFile } from "node:fs/promises";
import path from "node:path";
import { getCached } from "../feed-cache";
import {
  collection,
  emptyPayload,
  lineFeature,
  pointFeature,
  type FeedFeature,
  type FeedPayload,
} from "../feed-contract";
import { payloadFrom } from "../feed-contract";
import { centroid } from "./generic";

const DATA_DIR = path.join(process.cwd(), "data", "local");
const TTL_MS = 24 * 60 * 60_000;

type Feature = {
  id?: unknown;
  geometry?: { type?: string; coordinates?: unknown };
  properties?: Record<string, unknown>;
};

async function readJson<T>(name: string): Promise<T> {
  const text = await readFile(path.join(DATA_DIR, name), "utf8");
  return JSON.parse(text) as T;
}

async function readGeojsonl(name: string): Promise<Feature[]> {
  const text = await readFile(path.join(DATA_DIR, name), "utf8");
  return text.split("\n").filter(Boolean).map((line) => JSON.parse(line) as Feature);
}

function label(props: Record<string, unknown>, fallback: string): string {
  const tags = props.tags as Record<string, unknown> | undefined;
  const value = tags?.name ?? props.name ?? props.name_en ?? props.namealt ?? props.NAME;
  return typeof value === "string" && value.trim() ? value.slice(0, 120) : fallback;
}

function toPointFeatures(
  rows: Feature[],
  prefix: string,
  category: string,
  attribution: string,
  detail: (props: Record<string, unknown>) => string,
): FeedFeature[] {
  const out: FeedFeature[] = [];
  for (const [index, row] of rows.entries()) {
    const coords = row.geometry?.coordinates;
    const point = row.geometry?.type === "Point" && Array.isArray(coords)
      ? [coords[0], coords[1]]
      : centroid(coords);
    if (!point || !Number.isFinite(point[0]) || !Number.isFinite(point[1])) continue;
    const props = row.properties ?? {};
    const id = typeof row.id === "string" || typeof row.id === "number" ? String(row.id) : `${index}`;
    out.push(pointFeature(
      `${prefix}-${id}`,
      label(props, `${prefix} ${index + 1}`),
      `${detail(props)} · ${attribution}`,
      point[0],
      point[1],
      category,
    ));
  }
  return out;
}

export async function infrastructureFeed(): Promise<FeedPayload> {
  const value = await getCached("static:infrastructure", TTL_MS, async () => {
    const [datacenters, dams] = await Promise.all([
      readGeojsonl("datacenters.geojsonl"),
      readJson<{ features?: Feature[] }>("dams.geojson"),
    ]);
    const features = [
      ...toPointFeatures(datacenters, "datacenter", "datacenter",
        "© OpenStreetMap contributors (ODbL 1.0)",
        (p) => {
          const tags = (p.tags ?? {}) as Record<string, unknown>;
          return `Mapped data centre${tags.operator ? ` · ${String(tags.operator)}` : ""}`;
        }),
      ...toPointFeatures(dams.features ?? [], "dam", "dam",
        "© OpenStreetMap contributors / OpenInfraMap (ODbL 1.0)",
        () => "Mapped dam / weir"),
    ];
    if (!features.length) throw new Error("static infrastructure datasets were empty");
    return {
      features: collection(features),
      source: "OpenStreetMap / OpenInfraMap static mapped infrastructure (ODbL 1.0)",
      fetchedAt: new Date().toISOString(),
    };
  });
  return payloadFrom("infrastructure", { ...value, state: "live" });
}

export async function nuclearFeed(): Promise<FeedPayload> {
  const value = await getCached("static:nuclear", TTL_MS, async () => {
    const rows = await readJson<Array<{ id?: string; name?: string; city?: string; country?: string; lat?: number; lng?: number; status?: string; reactors?: number; capacityMW?: number; owner?: string }>>("nuclear-facilities.json");
    const features = rows
      .filter((row) => typeof row.lat === "number" && typeof row.lng === "number")
      .map((row, index) => pointFeature(
        `nuclear-${row.id ?? index}`,
        row.name ?? "Nuclear facility",
        `Mapped nuclear facility · ${row.city ?? "city n/a"}, ${row.country ?? "country n/a"} · ${row.status ?? "status n/a"} · ${row.reactors ?? 0} reactors · ${row.capacityMW ?? 0} MW · ${row.owner ?? "owner n/a"} · reference dataset from OSIRIS`,
        row.lng as number,
        row.lat as number,
        "nuclear",
      ));
    if (!features.length) throw new Error("nuclear facility dataset empty");
    return { features: collection(features), source: "Global nuclear facility reference dataset (OSIRIS)", fetchedAt: new Date().toISOString() };
  });
  return payloadFrom("nuclear", { ...value, state: "live" });
}

export async function cablesFeed(): Promise<FeedPayload> {
  const value = await getCached("static:cables", TTL_MS, async () => {
    const data = await readJson<{ features?: Feature[] }>("cables/cable-geo.json");
    const features: FeedFeature[] = [];
    for (const [index, row] of (data.features ?? []).entries()) {
      const coords = row.geometry?.coordinates;
      const props = row.properties ?? {};
      const name = label(props, `Submarine cable ${index + 1}`);
      const segments: unknown[] = row.geometry?.type === "LineString" && Array.isArray(coords)
        ? [coords]
        : row.geometry?.type === "MultiLineString" && Array.isArray(coords) ? coords : [];
      for (const [part, segment] of segments.entries()) {
        if (!Array.isArray(segment) || segment.length < 2) continue;
        features.push(lineFeature(
          `cable-${String(props.id ?? index)}-${part}`,
          `${name} · segment ${part + 1}`,
          `Submarine cable · © TeleGeography, www.telegeography.com (CC BY-NC-SA 3.0)`,
          segment as [number, number][],
          "submarine-cable",
        ));
      }
    }
    if (!features.length) throw new Error("submarine cable dataset empty");
    return {
      features: collection(features),
      source: "TeleGeography Submarine Cable Map (CC BY-NC-SA 3.0, non-commercial use)",
      fetchedAt: new Date().toISOString(),
    };
  }).catch(() => null);
  if (!value) {
    return emptyPayload(
      "cables",
      "TeleGeography Submarine Cable Map (CC BY-NC-SA 3.0)",
      "unavailable",
      "Submarine cable route data is not distributed in this build; the CC BY-NC-SA licence is under review.",
    );
  }
  return payloadFrom("cables", { ...value, state: "live" });
}

export async function cableLandingsFeed(): Promise<FeedPayload> {
  const value = await getCached("static:cable-landings", TTL_MS, async () => {
    const data = await readJson<{ features?: Feature[] }>("cables/landing-point-geo.json");
    const features = toPointFeatures(data.features ?? [], "cable-landing", "cable-landing",
      "© TeleGeography, www.telegeography.com (CC BY-NC-SA 3.0)",
      () => "Submarine cable landing point");
    if (!features.length) throw new Error("cable landing dataset empty");
    return {
      features: collection(features),
      source: "TeleGeography Submarine Cable Map landing points (CC BY-NC-SA 3.0)",
      fetchedAt: new Date().toISOString(),
    };
  }).catch(() => null);
  if (!value) {
    return emptyPayload(
      "cableLandings",
      "TeleGeography Submarine Cable Map landing points (CC BY-NC-SA 3.0)",
      "unavailable",
      "Cable landing point data is not distributed in this build; the CC BY-NC-SA licence is under review.",
    );
  }
  return payloadFrom("cableLandings", { ...value, state: "live" });
}

export async function regionsFeed(): Promise<FeedPayload> {
  const value = await getCached("static:regions", TTL_MS, async () => {
    const [regions, marine] = await Promise.all([
      readJson<{ features?: Array<Record<string, unknown>> }>("natural-regions.json"),
      readJson<{ features?: Array<Record<string, unknown>> }>("natural-marine.json"),
    ]);
    // Natural Earth is stored here as { name, featurecla, polygons } rather
    // than GeoJSON; convert the real polygon centroid without inventing data.
    const asFeatures = (rows: Array<Record<string, unknown>>): Feature[] =>
      rows.map((row, index) => ({
        id: index,
        geometry: { type: "Polygon", coordinates: row.polygons },
        properties: { name: row.name, featurecla: row.featurecla },
      }));
    const features = [
      ...toPointFeatures(asFeatures(regions.features ?? []), "region", "region",
        "Natural Earth (public domain); made with Natural Earth",
        (p) => `Named physical region${p.featurecla ? ` · ${String(p.featurecla)}` : ""}`),
      ...toPointFeatures(asFeatures(marine.features ?? []), "marine-region", "marine",
        "Natural Earth (public domain); made with Natural Earth",
        (p) => `Named sea / gulf / strait${p.featurecla ? ` · ${String(p.featurecla)}` : ""}`),
    ];
    const cities = await readJson<Array<{ name?: string; country?: string; population?: string; lat?: number; lng?: number }>>("geonames-cities.json");
    for (const city of cities) {
      if (typeof city.lat !== "number" || typeof city.lng !== "number") continue;
      features.push(pointFeature(
        `geonames-${city.country ?? "xx"}-${city.name ?? features.length}`,
        city.name ?? "City",
        `GeoNames city · country ${city.country ?? "n/a"} · population ${city.population ?? "n/a"} · CC BY 4.0`,
        city.lng,
        city.lat,
        "city",
      ));
    }
    if (!features.length) throw new Error("Natural Earth datasets were empty");
    return {
      features: collection(features),
      source: "Natural Earth (public domain) + GeoNames cities (CC BY 4.0)",
      fetchedAt: new Date().toISOString(),
    };
  });
  return payloadFrom("regions", { ...value, state: "live" });
}
