"use client";

/**
 * Full-screen boot screen. The mark is the Eye of Horus from OSIRIS (MIT),
 * recoloured for the Raven HUD at public/eye-of-horus.svg. The overlay stays
 * up until MapLibre has loaded a style and painted a frame; a hard deadline in
 * OsintGlobe guarantees it can never trap the user when WebGL or the network
 * fails.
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
        <img src="/eye-of-horus.svg" alt="" width={650} height={500} />
        <span className="osint-loader__scan" />
      </div>
      <p className="osint-loader__brand hud-mono">RAVEN / OSINT</p>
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
