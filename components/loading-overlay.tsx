"use client";

/**
 * Full-screen boot screen. The orbit mark is drawn locally at
 * public/orbit-mark.svg. The overlay stays up until MapLibre has loaded a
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
  title,
  strings,
}: {
  state: LoaderState;
  title: string;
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
      <div className="osint-loader__halo" aria-hidden="true" />
      <div className="osint-loader__mark" aria-hidden="true">
        {/* Local SVG: CSP img-src 'self' allows it and there is no runtime fetch. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/orbit-mark.svg" alt="" width={520} height={520} />
        <span className="osint-loader__scan" />
      </div>
      <p className="osint-loader__brand hud-mono">OPEN SOURCE INTELLIGENCE FRAMEWORK</p>
      <p className="osint-loader__byline hud-mono">A hobby project by Andrew Aliela</p>
      <p className="osint-loader__title">{title}</p>
      <div className="osint-loader__track" aria-hidden="true">
        <span className="osint-loader__bar" />
      </div>
      <p className="osint-loader__status hud-mono">
        {failed ? strings.failed : leaving ? strings.ready : strings.status}
      </p>
    </div>
  );
}
