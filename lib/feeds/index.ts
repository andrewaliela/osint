import { emptyPayload, safeError, type FeedPayload } from "../feed-contract";
import { aviationFeed } from "./aviation";
import { cablesFeed } from "./cables";
import { cctvFeed } from "./cctv";
import { conflictFeed } from "./conflict";
import { cyberFeed } from "./cyber";
import { firesFeed } from "./fires";
import { maritimeFeed } from "./maritime";
import { newsFeed } from "./news";
import { radioFeed } from "./radio";
import { seismicFeed } from "./seismic";
import { satellitesFeed } from "./satellites";
import { trafficFeed } from "./traffic";
import { weatherFeed } from "./weather";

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
};

export function isFeedId(id: string): id is FeedId {
  return (FEED_IDS as readonly string[]).includes(id);
}

/** Never throws: every request yields a well-formed, honest HTTP-200 payload. */
export async function getFeed(rawId: string): Promise<FeedPayload> {
  if (!isFeedId(rawId)) {
    return emptyPayload(
      rawId.slice(0, 64),
      "Raven OSINT API",
      "unavailable",
      `Unknown feed id. Known ids: ${FEED_IDS.join(", ")}.`,
    );
  }
  try {
    return await PROVIDERS[rawId]();
  } catch (error) {
    return emptyPayload(rawId, "Raven OSINT API", "unavailable", `Feed could not be loaded: ${safeError(error)}`);
  }
}
