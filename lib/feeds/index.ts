import { emptyPayload, safeError, type FeedPayload } from "../feed-contract";
import { attackOriginsFeed } from "./attack-origins";
import { aviationFeed } from "./aviation";
import { cablesFeed } from "./cables";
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

/** `seismicLive` is a client-layer alias for the same USGS feed as `seismic`. */
export const FEED_ALIASES: Record<string, FeedId> = {
  seismicLive: "seismic",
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
] as const;

export type FeedId = (typeof FEED_IDS)[number];

const PROVIDERS: Record<FeedId, () => Promise<FeedPayload>> = {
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
  cables: cablesFeed,
  "net-outages": netOutagesFeed,
  "attack-origins": attackOriginsFeed,
};

export function isFeedId(id: string): id is FeedId {
  return (FEED_IDS as readonly string[]).includes(id);
}

/** Never throws: every request yields a well-formed, honest HTTP-200 payload. */
export async function getFeed(rawId: string): Promise<FeedPayload> {
  const id = FEED_ALIASES[rawId] ?? rawId;
  if (!isFeedId(id)) {
    return emptyPayload(
      rawId.slice(0, 64),
      "Open Source Intelligence Framework API",
      "unavailable",
      `Unknown feed id. Known ids: ${FEED_IDS.join(", ")}.`,
    );
  }
  try {
    return await PROVIDERS[id]();
  } catch (error) {
    return emptyPayload(id, "Open Source Intelligence Framework API", "unavailable", `Feed could not be loaded: ${safeError(error)}`);
  }
}
