"use client";

/**
 * Full-screen boot screen. The overlay stays up until MapLibre has loaded a
 * style and painted a frame; a hard deadline in OsintGlobe guarantees it can
 * never trap the user when WebGL or the network fails.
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

  const leaving = state !== "loading";
  const failed = state === "degraded";

  return (
    <div
      className={`osint-loader${leaving ? " osint-loader--leaving" : ""}`}
      data-state={state}
      data-testid="osint-loader"
      role="status"
      aria-live="polite"
      aria-busy={!leaving}
    >
      <div className="osint-loader__infographic">
        <span className="osint-loader__halo" aria-hidden="true" />
        <div className="osint-loader__center">
          <p className="osint-loader__brand hud-mono">OPEN SOURCE INTELLIGENCE FRAMEWORK</p>
          <div className="osint-loader__track" aria-hidden="true">
            <span className="osint-loader__bar" />
          </div>
          <p className="osint-loader__status hud-mono">
            {failed ? strings.failed : leaving ? strings.ready : strings.status}
          </p>
        </div>
        <span className="osint-loader__scan" aria-hidden="true" />
      </div>
    </div>
  );
}
