"use client";

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import type { GlobeDictionary } from "@/lib/dictionaries";
import { feedHealth, type HealthSummary } from "@/lib/health";
import type { LayerFeed, LayerId } from "@/lib/osint-data";
import type { Locale } from "@/lib/i18n";
import { localePath } from "@/lib/site";
import type { AboutStrings } from "./osint-about-strings";

export type SnapshotMeta = {
  capturedAt: string | null;
  layers: number;
  observations: number;
};

type AboutPanelProps = {
  open: boolean;
  onClose: () => void;
  strings: AboutStrings;
  globe: GlobeDictionary;
  locale: Locale;
  layerIds: readonly LayerId[];
  feeds: Record<LayerId, LayerFeed>;
  health: HealthSummary;
  snapshot: SnapshotMeta | null;
  /** Open at the top, or jump to the health table when the layer rail sent us here. */
  focus?: "top" | "health";
};

function utc(value?: string | null): string {
  if (!value) return "";
  const at = Date.parse(value);
  if (!Number.isFinite(at)) return "";
  return `${new Date(at).toISOString().slice(0, 16).replace("T", " ")}Z`;
}

/**
 * About and methodology drawer. The globe keeps the viewport; everything that
 * explains, qualifies or credits it lives here, open on demand and never first
 * in the reading order. Every row is derived from the same feed state the map
 * draws, so the panel cannot claim a source is healthy when the layer is not.
 */
export function AboutPanel({
  open, onClose, strings, globe, locale, layerIds, feeds, health, snapshot, focus = "top",
}: AboutPanelProps) {
  const healthRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (open && focus === "health") healthRef.current?.scrollIntoView({ block: "start" });
  }, [open, focus]);

  if (!open || typeof document === "undefined") return null;

  const snapshotCaptured = snapshot?.capturedAt
    ? strings.snapshotCaptured
        .replace("{time}", utc(snapshot.capturedAt))
        .replace("{observations}", String(snapshot.observations))
        .replace("{layers}", String(snapshot.layers))
    : strings.snapshotNone;

  return createPortal(
    <div className="fixed inset-0 z-[60]" data-testid="osint-about">
      <button
        type="button"
        aria-label={strings.close}
        onClick={onClose}
        className="absolute inset-0 bg-black/55"
      />
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="osint-about-title"
        className="glass-panel absolute inset-y-0 right-0 flex w-[min(94vw,36rem)] flex-col overflow-hidden rounded-none border-y-0 border-r-0 border-l sm:inset-y-3 sm:right-3 sm:rounded-2xl sm:border"
        style={{ backgroundColor: "rgba(4, 8, 18, 0.97)" }}
      >
        <header className="flex shrink-0 items-start justify-between gap-3 border-b border-white/10 px-4 py-3">
          <div>
            <p className="hud-mono text-[9px] uppercase tracking-[0.22em] text-cyan-300">OPEN SOURCE INTELLIGENCE</p>
            <h2 id="osint-about-title" className="mt-1 text-lg font-semibold text-white">{strings.title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            autoFocus
            className="hud-mono rounded border border-white/15 px-2 py-1 text-[10px] uppercase tracking-wider text-slate-300 hover:border-cyan-400/50 hover:text-white"
            data-testid="osint-about-close"
          >
            {strings.close}
          </button>
        </header>

        <div className="osint-layer-scroll min-h-0 flex-1 overflow-y-auto px-4 py-4 text-[12px] leading-5 text-slate-300">
          <section className="mb-5">
            <h3 className="hud-mono text-[10px] uppercase tracking-[0.18em] text-cyan-300">{strings.introTitle}</h3>
            <p className="mt-1.5">{strings.introBody}</p>
          </section>

          <section className="mb-5 rounded-lg border border-amber-400/25 bg-amber-400/[0.04] p-2.5" data-testid="osint-about-authorisation">
            <h3 className="hud-mono text-[10px] uppercase tracking-[0.18em] text-amber-300">{strings.authorisationTitle}</h3>
            <p className="mt-1.5">{strings.authorisationBody}</p>
          </section>

          <section className="mb-5">
            <h3 className="hud-mono text-[10px] uppercase tracking-[0.18em] text-cyan-300">{strings.maintainerTitle}</h3>
            <p className="mt-1.5">{strings.maintainerBody}</p>
            <a href="mailto:andrew@andrewaliela.com" className="mt-1 inline-block text-cyan-300 underline underline-offset-2">
              andrew@andrewaliela.com
            </a>
            <span className="ml-2 mt-1 inline-block text-slate-500">MIT licence</span>
          </section>

          <section className="mb-5 rounded-lg border border-red-400/25 bg-red-400/[0.03] p-2.5" data-testid="osint-about-misuse">
            <h3 className="hud-mono text-[10px] uppercase tracking-[0.18em] text-red-300">{strings.misuseTitle}</h3>
            <p className="mt-1.5">
              {strings.misuseBody}{" "}
              <a href="mailto:andrew@andrewaliela.com" className="break-all text-cyan-300 underline underline-offset-2">
                andrew@andrewaliela.com
              </a>
            </p>
          </section>

          <section className="mb-5">
            <h3 className="hud-mono text-[10px] uppercase tracking-[0.18em] text-cyan-300">{strings.useCasesTitle}</h3>
            <ul className="mt-1.5 space-y-2">
              {strings.useCases.map((useCase) => (
                <li key={useCase.title} className="rounded-lg border border-white/10 bg-white/[0.03] p-2.5">
                  <p className="text-[12px] font-medium text-slate-100">{useCase.title}</p>
                  <p className="mt-0.5 text-[11px] leading-4 text-slate-400">{useCase.body}</p>
                </li>
              ))}
            </ul>
          </section>

          <section className="mb-5 rounded-lg border border-amber-400/25 bg-amber-400/[0.04] p-2.5" data-testid="osint-about-snapshot">
            <h3 className="hud-mono text-[10px] uppercase tracking-[0.18em] text-amber-300">{strings.snapshotTitle}</h3>
            <p className="mt-1.5">{strings.snapshotBody}</p>
            <p className="hud-mono mt-1.5 text-[10px] text-amber-200/80">{snapshotCaptured}</p>
          </section>

          <section ref={healthRef} id="osint-about-health" className="mb-5">
            <h3 className="hud-mono text-[10px] uppercase tracking-[0.18em] text-cyan-300">{strings.healthTitle}</h3>
            <p className="mt-1.5">{strings.healthIntro}</p>
            <p className="mt-1.5 text-[11px] leading-4 text-slate-400">{strings.healthLegend}</p>
            <p className="hud-mono mt-2 text-[10px] leading-4 text-slate-400" data-testid="osint-about-health-summary">
              {strings.healthIntegration}: {health.reachable} {strings.healthReachable} · {health.failing} {strings.healthFailing} · {health.unconfigured} {strings.healthUnconfigured} · {health.excluded} {strings.healthExcluded} · {health.pending} {strings.healthPending}
              <br />
              {strings.healthObservations}: {health.withObservations} {strings.healthHasData} · {health.withoutObservations} {strings.healthNoData} · {health.observations}
              <br />
              {strings.healthLast}: {utc(health.lastSuccess) || strings.healthNone}
            </p>
            <div className="mt-2 overflow-x-auto">
              <table className="w-full min-w-[30rem] border-collapse text-[10px]">
                <thead>
                  <tr className="text-left text-cyan-300/80">
                    <th className="border-b border-white/10 py-1 pr-2 font-medium">{strings.healthLayer}</th>
                    <th className="border-b border-white/10 py-1 pr-2 font-medium">{strings.healthProvider}</th>
                    <th className="border-b border-white/10 py-1 pr-2 font-medium">{strings.healthIntegration}</th>
                    <th className="border-b border-white/10 py-1 pr-2 font-medium">{strings.healthObservations}</th>
                    <th className="border-b border-white/10 py-1 font-medium">{strings.healthLast}</th>
                  </tr>
                </thead>
                <tbody>
                  {layerIds.map((id) => {
                    const feed = feeds[id];
                    const row = feedHealth(feed);
                    const integration = row.integration === "reachable"
                      ? strings.healthReachable
                      : row.integration === "failing"
                        ? strings.healthFailing
                        : row.integration === "unconfigured"
                          ? strings.healthUnconfigured
                          : row.integration === "excluded"
                            ? strings.healthExcluded
                            : strings.healthPending;
                    return (
                      <tr key={id} className="align-top">
                        <td className="border-b border-white/5 py-1 pr-2 text-slate-200">{globe.layerNames[id]}</td>
                        <td className="border-b border-white/5 py-1 pr-2 text-slate-400">{globe.sourceLabels[id]}</td>
                        <td className={`border-b border-white/5 py-1 pr-2 ${row.integration === "failing" ? "text-amber-300" : row.integration === "unconfigured" || row.integration === "excluded" ? "text-slate-500" : "text-slate-300"}`}>
                          {integration} · {globe.status[feed.state]}
                          {feed.state !== "live" && feed.state !== "reference" ? (
                            <span className="mt-0.5 block text-[9px] leading-3 text-slate-500">{globe.reasons[feed.reasonKey]}</span>
                          ) : null}
                        </td>
                        <td className="border-b border-white/5 py-1 pr-2 text-slate-300">
                          {row.count > 0 ? `${row.count} · ${strings.healthHasData}` : strings.healthNoData}
                        </td>
                        <td className="border-b border-white/5 py-1 text-slate-400">{utc(row.lastSuccess) || strings.healthNone}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          <section className="mb-5">
            <h3 className="hud-mono text-[10px] uppercase tracking-[0.18em] text-cyan-300">{strings.methodTitle}</h3>
            <p className="mt-1.5">{strings.methodBody}</p>
          </section>

          <section className="mb-5">
            <h3 className="hud-mono text-[10px] uppercase tracking-[0.18em] text-cyan-300">{strings.limitationsTitle}</h3>
            <p className="mt-1.5">{strings.limitationsBody}</p>
          </section>

          <section className="mb-5 rounded-lg border border-white/10 p-2.5" data-testid="osint-about-licence">
            <h3 className="hud-mono text-[10px] uppercase tracking-[0.18em] text-cyan-300">{strings.licenceTitle}</h3>
            <p className="mt-1.5">{strings.licenceBody}</p>
          </section>

          <section className="mb-5">
            <h3 className="hud-mono text-[10px] uppercase tracking-[0.18em] text-cyan-300">{strings.dataTitle}</h3>
            <ul className="mt-1.5 list-disc space-y-1.5 pl-4 text-[11px] leading-5 text-slate-400">
              {strings.dataItems.map((item) => <li key={item}>{item}</li>)}
            </ul>
          </section>

          <section className="mb-5">
            <h3 className="hud-mono text-[10px] uppercase tracking-[0.18em] text-cyan-300">{strings.cadenceTitle}</h3>
            <p className="mt-1.5">{strings.cadenceBody}</p>
          </section>

          <p className="hud-mono text-[9px] leading-4 text-slate-500">{strings.sourceNote}</p>
        </div>

        <footer className="flex shrink-0 items-center gap-3 border-t border-white/10 px-4 py-2 text-[10px]">
          <Link href={localePath(locale, "docs")} className="text-cyan-300 underline underline-offset-2">{strings.docsLink}</Link>
          <span aria-hidden="true" className="text-slate-600">·</span>
          <Link href={localePath(locale, "privacy")} className="text-cyan-300 underline underline-offset-2">{strings.privacyLink}</Link>
          <span aria-hidden="true" className="text-slate-600">·</span>
          <Link href={localePath(locale, "acceptable-use")} className="text-cyan-300 underline underline-offset-2">{strings.aupLink}</Link>
        </footer>
      </section>
    </div>,
    document.body,
  );
}
