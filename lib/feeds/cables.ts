import { emptyPayload, type FeedPayload } from "../feed-contract";

/**
 * TeleGeography submarine-cable data is CC BY-NC-SA (NonCommercial) and is
 * deliberately excluded. No cable dataset from any benchmark repository is
 * bundled or fetched. Hand-authored "sample" segments in the legacy globe
 * layer are demo UI only and are not served by this API as live data.
 */
export async function cablesFeed(): Promise<FeedPayload> {
  return emptyPayload(
    "cables",
    "TeleGeography submarine cable data (excluded)",
    "unavailable",
    "licensing — TeleGeography data is CC BY-NC-SA (NonCommercial); no cable dataset is shipped or proxied by this service.",
  );
}
