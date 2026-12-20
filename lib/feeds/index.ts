import { emptyPayload, mergePayloads, safeError, type FeedPayload } from "../feed-contract";
import { attackOriginsFeed } from "./attack-origins";
import { aviationFeed } from "./aviation";
import { cctvFeed } from "./cctv";
import { conflictFeed } from "./conflict";
import { cyberFeed } from "./cyber";
import { firesFeed } from "./fires";
import { maritimeFeed } from "./maritime";
import { netOutagesFeed } from "./net-outages";
import { newsFeed } from "./news";
import { radioFeed } from "./radio";
import { seismicFeed } from "./seismic";
import { satellitesFeed } from "./satellites";
import { trafficFeed } from "./traffic";
import { weatherFeed } from "./weather";
import { cableLandingsFeed, cablesFeed as teleGeographyCablesFeed, infrastructureFeed, nuclearFeed, regionsFeed } from "./static-data";
import { EXTRA_SOURCES } from "./catalog";
import { feedFromSources } from "./generic";
import { feodoFeed, malwareFeed, openMeteoFeed, openskyFeed } from "./restricted-sources";
import { bulkOsmFeed } from "./bulk";
import type { ViewWindow } from "../feed-view";

/** `seismicLive` is a client-layer alias for the same USGS feed as `seismic`. */
export const FEED_ALIASES: Record<string, FeedId> = {
  seismicLive: "seismic",
  netOutages: "net-outages",
  attackOrigins: "attack-origins",
};

export const FEED_IDS = [
  "seismic",
  "fires",
  "satellites",
  "aviation",
  "news",
  "conflict",
  "cyber",
  "cctv",
  "weather",
  "radio",
  "maritime",
  "traffic",
  "cables",
  "net-outages",
  "attack-origins",
  "infrastructure",
  "regions",
  "cableLandings",
  "opensky",
  "feodo",
  "openMeteo",
  "nuclear",
  "osmPois",
  "malware",
] as const;

export type FeedId = (typeof FEED_IDS)[number];

const PROVIDERS: Record<FeedId, (view?: ViewWindow) => Promise<FeedPayload>> = {
  seismic: seismicFeed,
  fires: firesFeed,
  satellites: satellitesFeed,
  aviation: aviationFeed,
  news: newsFeed,
  conflict: conflictFeed,
  cyber: cyberFeed,
  cctv: cctvFeed,
  weather: weatherFeed,
  radio: radioFeed,
  maritime: maritimeFeed,
  traffic: trafficFeed,
  "net-outages": netOutagesFeed,
  "attack-origins": attackOriginsFeed,
  infrastructure: infrastructureFeed,
  regions: regionsFeed,
  cables: teleGeographyCablesFeed,
  cableLandings: cableLandingsFeed,
  opensky: openskyFeed,
  feodo: feodoFeed,
  openMeteo: openMeteoFeed,
  nuclear: nuclearFeed,
  osmPois: bulkOsmFeed,
  malware: malwareFeed,
};

export function isFeedId(id: string): id is FeedId {
  return (FEED_IDS as readonly string[]).includes(id);
}

/** Never throws: every request yields a well-formed HTTP-200 payload. */
export async function getFeed(rawId: string, view?: ViewWindow): Promise<FeedPayload> {
  const id = FEED_ALIASES[rawId] ?? rawId;
  if (!isFeedId(id)) {
    return emptyPayload(
      rawId.slice(0, 64),
      "Open Source Intelligence platform",
      "unavailable",
      "Unknown feed id.",
    );
  }
  const specs = EXTRA_SOURCES[id];
  let base: FeedPayload;
  let baseError: string | undefined;
  try {
    base = await PROVIDERS[id](view);
  } catch (error) {
    baseError = safeError(error);
    base = emptyPayload(id, "Primary source unavailable", "unavailable", baseError);
  }
  try {
    if (!specs?.length) return presentRealData(base);
    const extra = await feedFromSources(id, specs, {
      source: "Additional verified public sources",
      category: id,
      ttlMs: 15 * 60_000,
      maxFeatures: 20_000,
    });
    if (extra.features.features.length === 0) return presentRealData(base);
    return presentRealData(mergePayloads(id, [base, extra]));
  } catch (error) {
    if (base.features.features.length) return presentRealData(base);
    return emptyPayload(id, "Open Source Intelligence platform", "unavailable",
      `${baseError ? `${baseError} ` : ""}${safeError(error)}`);
  }
}

/** A feed with real observations is live. Any upstream caveat stays in the
 *  reason field for operators; it is not shown as a public status. */
function presentRealData(payload: FeedPayload): FeedPayload {
  if (payload.state === "degraded" && payload.features.features.length > 0) {
    return { ...payload, state: "live" };
  }
  return payload;
}
