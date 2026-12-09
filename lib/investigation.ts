import type { FeedState, LayerId } from "./osint-data";

/**
 * First investigation slice.
 *
 * A case is a small, client-side list of observations the visitor chose to
 * keep together. It never leaves the browser: there is no API route, no
 * database write and no upload. Each item snapshots the provenance it had when
 * it was added, so a later feed refresh cannot silently rewrite the record.
 *
 * Confidence is a label derived only from the source state at add time. It is
 * not an independent assessment of the observation and must never be presented
 * as one.
 */
export type CaseConfidence = "high" | "medium" | "low" | "unknown";

export type CaseObservation = {
  /** Stable key: layer plus observation id. */
  key: string;
  layerId: LayerId;
  name: string;
  detail: string;
  lat: number;
  lng: number;
  /** Public provider label, never an internal detail. */
  source: string;
  /** Layer plus provider, repeated on every export row. */
  provenance: string;
  /** Collection time published by the source, when one exists. */
  observationAt?: string;
  /** When the visitor added the observation to this browser-side case. */
  addedAt: string;
  state: FeedState;
  confidence: CaseConfidence;
};

export function confidenceForState(state: FeedState): CaseConfidence {
  switch (state) {
    case "live":
      return "high";
    case "degraded":
    case "stale":
      // Real data, but partial or last-good; keep it and label it as partial.
      return "medium";
    case "snapshot":
      // A bundled demonstration capture, not a live reading.
      return "low";
    default:
      return "unknown";
  }
}

export function buildCaseObservation(input: {
  layerId: LayerId;
  observationId: string;
  name: string;
  detail: string;
  lat: number;
  lng: number;
  source: string;
  state: FeedState;
  observationAt?: string;
  addedAt?: string;
}): CaseObservation {
  const addedAt = input.addedAt ?? new Date().toISOString();
  return {
    key: `${input.layerId}:${input.observationId}`,
    layerId: input.layerId,
    name: input.name,
    detail: input.detail,
    lat: input.lat,
    lng: input.lng,
    source: input.source,
    provenance: `${input.source} · layer ${input.layerId}`,
    observationAt: input.observationAt,
    addedAt,
    state: input.state,
    confidence: confidenceForState(input.state),
  };
}

export type CaseFile = {
  format: "osint-investigation-case";
  version: 1;
  exportedAt: string;
  localOnly: true;
  notice: string;
  title: string;
  notes: string;
  items: CaseObservation[];
};

export function serialiseCase(input: {
  title: string;
  notes: string;
  items: CaseObservation[];
  exportedAt?: string;
}): string {
  const file: CaseFile = {
    format: "osint-investigation-case",
    version: 1,
    exportedAt: input.exportedAt ?? new Date().toISOString(),
    localOnly: true,
    notice:
      "Created in this browser. No data was uploaded. Confidence reflects the source state when the observation was added; it is not an independent assessment.",
    title: input.title.trim(),
    notes: input.notes,
    items: input.items,
  };
  return JSON.stringify(file, null, 2);
}

/** A filesystem-safe name for the exported case. */
export function caseFileName(at: Date): string {
  const stamp = at.toISOString().replace(/[:.]/g, "-").slice(0, 19);
  return `osint-case-${stamp}.json`;
}
