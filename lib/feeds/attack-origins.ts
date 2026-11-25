import { getCached } from "../feed-cache";
import {
  collection,
  emptyPayload,
  payloadFrom,
  pointFeature,
  type FeedFeature,
  type FeedPayload,
} from "../feed-contract";
import { centroidFor, radarFailureReason, radarResult } from "./net-outages";

const ORIGINS_URL =
  // Cloudflare's Radar enum is uppercase JSON; lowercase is rejected with 400.
  "https://api.cloudflare.com/client/v4/radar/attacks/layer3/top/locations/origin?limit=25&format=JSON&dateRange=7d";
const TTL_MS = 5 * 60_000;
const MAX_FEATURES = 25;
const SOURCE = "Cloudflare Radar L3 attack-origin distribution (periodic aggregate; not live ongoing attacks)";

type RawTopLocation = {
  originCountryAlpha2?: unknown;
  clientCountryAlpha2?: unknown;
  originCountry?: unknown;
  originCountryName?: unknown;
  clientCountryName?: unknown;
  value?: unknown;
};

type RadarResult = { top_0?: RawTopLocation[]; top0?: RawTopLocation[] };

function text(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function short(value: string, max: number): string {
  return value.length > max ? `${value.slice(0, max - 1)}…` : value;
}

function shareOf(value: unknown): number | null {
  if (typeof value === "number") return Number.isFinite(value) ? Math.round(value * 100) / 100 : null;
  if (typeof value === "string") {
    const cleaned = value.trim().replace(/%$/, "");
    const number = Number(cleaned);
    return cleaned && Number.isFinite(number) ? Math.round(number * 100) / 100 : null;
  }
  return null;
}

function mapOrigins(rows: RawTopLocation[]): { features: FeedFeature[]; skipped: string[]; capped: boolean } {
  const features: FeedFeature[] = [];
  const skipped = new Set<string>();
  let capped = false;

  for (const [index, row] of rows.entries()) {
    if (features.length >= MAX_FEATURES) {
      capped = true;
      break;
    }
    const raw = text(row?.originCountryAlpha2) ?? text(row?.clientCountryAlpha2) ?? text(row?.originCountry);
    const code = raw?.toUpperCase();
    if (!code) {
      skipped.add("(no country code)");
      continue;
    }
    const centroid = centroidFor(code);
    if (!centroid) {
      skipped.add(code);
      continue;
    }
    const name = text(row?.originCountryName) ?? text(row?.clientCountryName) ?? code;
    const share = shareOf(row?.value);
    const detail = `Cloudflare Radar · L3 attack-origin distribution · ${share !== null ? `${share.toFixed(2)}%` : "share n/a"} of observed traffic · periodic aggregate, not live ongoing attacks`;
    features.push(
      pointFeature(
        `attack-origin-${code}-${index}`,
        name,
        detail,
        centroid[0],
        centroid[1],
        "attack-origins",
      ),
    );
  }
  return { features, skipped: [...skipped], capped };
}

export async function attackOriginsFeed(): Promise<FeedPayload> {
  const token = process.env.CLOUDFLARE_API_TOKEN;
  if (!token) {
    return emptyPayload(
      "attack-origins",
      SOURCE,
      "key_missing",
      "CLOUDFLARE_API_TOKEN is not set. Add a Cloudflare API token with the Account → Radar → Read scope; no origin distribution is plotted without it.",
    );
  }
  try {
    const value = await getCached("attack-origins", TTL_MS, async () => {
      const result = await radarResult<RadarResult>(ORIGINS_URL, token);
      const rows = Array.isArray(result.top_0) ? result.top_0 : Array.isArray(result.top0) ? result.top0 : [];
      if (rows.length === 0) throw new Error("Cloudflare Radar returned no L3 attack-origin locations in the 25-row window");
      const { features, skipped, capped } = mapOrigins(rows);

      const notes = [
        `Cloudflare Radar reported ${rows.length} top origin location(s); ${features.length} placed at approximate country centroids. This is a periodic aggregate, not live ongoing attacks.`,
      ];
      let state: "live" | "degraded" = "live";
      if (skipped.length) {
        state = "degraded";
        notes.push(`Skipped ${skipped.length} location(s) with no built-in centroid: ${short(skipped.join(", "), 120)}. No coordinates were fabricated.`);
      }
      if (capped) {
        state = "degraded";
        notes.push(`Display cap of ${MAX_FEATURES} markers applied.`);
      }
      if (features.length === 0) {
        state = "degraded";
        notes.push("No marker could be plotted; no coordinates were fabricated.");
      }
      return {
        features: collection(features),
        source: SOURCE,
        fetchedAt: new Date().toISOString(),
        state,
        reason: notes.join(" "),
      };
    });
    return payloadFrom("attack-origins", value);
  } catch (error) {
    return emptyPayload("attack-origins", SOURCE, "unavailable", radarFailureReason(error));
  }
}
