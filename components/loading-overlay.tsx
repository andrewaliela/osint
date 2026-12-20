"use client";

/**
 * Non-blocking boot status. The globe shell and HUD are already usable while
 * MapLibre prepares the basemap; this small status pill never covers the map
 * and disappears as soon as the first map frame is painted.
 */

export type LoaderState = "loading" | "ready" | "degraded" | "done";

export type LoaderStrings = {
  status: string;
  ready: string;
  failed: string;
};

export function LoadingOverlay({
  state,
  strings,
}: {
  state: LoaderState;
  strings: LoaderStrings;
}) {
  if (state === "done") return null;

  const failed = state === "degraded";

  return (
    <div
      className={`osint-boot-note${failed ? " osint-boot-note--failed" : ""}`}
      data-state={state}
      data-testid="osint-loader"
      role="status"
      aria-live="polite"
      aria-busy={state === "loading"}
    >
      <span className="osint-boot-note__dot" aria-hidden="true" />
      <span className="osint-boot-note__text">
        {failed ? strings.failed : state === "ready" ? strings.ready : strings.status}
      </span>
    </div>
  );
}
