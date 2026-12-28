import type { LayerFeed, LayerId } from "./osint-data";

/**
 * Two independent health questions, kept apart on purpose.
 *
 * Integration health asks whether the provider answered at all. Observation
 * availability asks whether that answer contained data. A provider that is
 * unreachable, empty or not configured is not a platform outage, and one
 * failing source must never colour every other layer.
 */
export type IntegrationHealth = "reachable" | "failing" | "unconfigured" | "excluded" | "pending";
export type ObservationAvailability = "available" | "none";

export type FeedHealth = {
  integration: IntegrationHealth;
  observations: ObservationAvailability;
  /** ISO timestamp of the last real collection, when one exists. */
  lastSuccess?: string;
  count: number;
};

/** Unique observation count for one layer: duplicate feature ids or exact
 *  coordinate duplicates are counted once so totals never inflate. */
export function uniqueObservationCount(feed: LayerFeed): number {
  const seen = new Set<string>();
  for (const feature of feed.collection.features) {
    const props = feature.properties as { id?: unknown } | null | undefined;
    const coords = feature.geometry?.type === "Point" && Array.isArray(feature.geometry.coordinates)
      ? `${feature.geometry.coordinates[0]},${feature.geometry.coordinates[1]}`
      : "";
    const key = props?.id !== undefined && props?.id !== null && String(props.id) !== ""
      ? `id:${String(props.id)}`
      : `xy:${coords}`;
    if (key !== "xy:") seen.add(key);
  }
  return seen.size;
}

export function feedHealth(feed: LayerFeed): FeedHealth {
  const count = uniqueObservationCount(feed);
  const observations: ObservationAvailability = count > 0 ? "available" : "none";
  const lastSuccess = feed.fetchedAt;

  switch (feed.state) {
    case "live":
    case "degraded":
    case "reference":
      return { integration: "reachable", observations, lastSuccess, count };
    case "stale":
      // The provider answered earlier; the current refresh failed. The last
      // good collection time is still real.
      return { integration: "failing", observations, lastSuccess, count };
    case "snapshot":
      // Bundled capture: this server has not contacted the provider for this
      // layer during this visit.
      return { integration: "pending", observations, lastSuccess, count };
    case "loading":
      return { integration: "pending", observations, count };
    case "key_missing":
      return { integration: "unconfigured", observations, count };
    case "unavailable":
    default:
      return {
        // `empty` means the provider answered and had nothing to report, which
        // is reachable. A licence exclusion is a deliberate decision, not a
        // configuration gap. No collection time is reported because none
        // happened: `emptyPayload` stamps the response, not a successful fetch.
        integration: feed.reasonKey === "empty"
          ? "reachable"
          : feed.reasonKey === "licensing" ? "excluded" : "unconfigured",
        observations,
        count,
      };
  }
}

export type HealthSummary = {
  reachable: number;
  failing: number;
  unconfigured: number;
  excluded: number;
  pending: number;
  withObservations: number;
  withoutObservations: number;
  observations: number;
  /** Latest real collection across all layers. */
  lastSuccess?: string;
};

export function summariseHealth(
  layerIds: readonly LayerId[],
  feeds: Record<LayerId, LayerFeed>,
): HealthSummary {
  const summary: HealthSummary = {
    reachable: 0, failing: 0, unconfigured: 0, excluded: 0, pending: 0,
    withObservations: 0, withoutObservations: 0, observations: 0,
  };
  let latest = 0;
  for (const id of layerIds) {
    const health = feedHealth(feeds[id]);
    summary[health.integration] += 1;
    summary.observations += health.count;
    if (health.observations === "available") summary.withObservations += 1;
    else summary.withoutObservations += 1;
    if (health.lastSuccess) {
      const at = Date.parse(health.lastSuccess);
      if (Number.isFinite(at) && at > latest) latest = at;
    }
  }
  if (latest) summary.lastSuccess = new Date(latest).toISOString();
  return summary;
}
