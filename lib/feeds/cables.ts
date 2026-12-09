import { emptyPayload, type FeedPayload } from "../feed-contract";

/**
 * TeleGeography submarine-cable data is not openly licensed: the current terms
 * offer map images for citation, require a paid licence for the underlying
 * geocoded data, and state that the interactive map is not embeddable. No cable
 * dataset is bundled, fetched or proxied by this service.
 */
export async function cablesFeed(): Promise<FeedPayload> {
  return emptyPayload(
    "cables",
    "TeleGeography submarine cable data (excluded)",
    "unavailable",
    "licensing, TeleGeography cable data requires a paid data licence and its interactive map is not embeddable; no cable dataset is shipped or proxied by this service.",
  );
}
