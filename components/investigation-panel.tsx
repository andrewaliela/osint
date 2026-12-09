"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import type { GlobeDictionary } from "@/lib/dictionaries";
import type { CaseObservation } from "@/lib/investigation";
import type { InvestigationStrings } from "./osint-investigation-strings";

type InvestigationPanelProps = {
  open: boolean;
  onClose: () => void;
  strings: InvestigationStrings;
  globe: GlobeDictionary;
  items: CaseObservation[];
  title: string;
  notes: string;
  onTitleChange: (value: string) => void;
  onNotesChange: (value: string) => void;
  onRemove: (key: string) => void;
  onClear: () => void;
  onExport: () => void;
};

function utc(value?: string | null): string {
  if (!value) return "";
  const at = Date.parse(value);
  if (!Number.isFinite(at)) return "";
  return `${new Date(at).toISOString().slice(0, 16).replace("T", " ")}Z`;
}

function confidenceClass(confidence: CaseObservation["confidence"]): string {
  switch (confidence) {
    case "high":
      return "border-emerald-400/30 text-emerald-300";
    case "medium":
      return "border-amber-400/30 text-amber-300";
    case "low":
      return "border-orange-400/30 text-orange-300";
    default:
      return "border-white/15 text-slate-400";
  }
}

/**
 * The first investigation slice. It renders entirely from state held in the
 * globe component: no route, no storage call, no upload. The notice is part of
 * the panel, not a tooltip, because the local-only behaviour is the point.
 */
export function InvestigationPanel({
  open, onClose, strings, globe, items, title, notes,
  onTitleChange, onNotesChange, onRemove, onClear, onExport,
}: InvestigationPanelProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;

  const ordered = [...items].sort((a, b) => {
    const left = Date.parse(a.observationAt ?? a.addedAt);
    const right = Date.parse(b.observationAt ?? b.addedAt);
    return (Number.isFinite(left) ? left : 0) - (Number.isFinite(right) ? right : 0);
  });

  return createPortal(
    <div className="fixed inset-0 z-[60]" data-testid="osint-case-panel">
      <button
        type="button"
        aria-label={strings.close}
        onClick={onClose}
        className="absolute inset-0 bg-black/55"
      />
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="osint-case-title"
        className="glass-panel absolute inset-y-0 right-0 flex w-[min(94vw,38rem)] flex-col overflow-hidden rounded-none border-y-0 border-r-0 border-l sm:inset-y-3 sm:right-3 sm:rounded-2xl sm:border"
        style={{ backgroundColor: "rgba(4, 8, 18, 0.97)" }}
      >
        <header className="flex shrink-0 items-start justify-between gap-3 border-b border-white/10 px-4 py-3">
          <div>
            <p className="hud-mono text-[9px] uppercase tracking-[0.22em] text-cyan-300">OPEN SOURCE INTELLIGENCE</p>
            <h2 id="osint-case-title" className="mt-1 text-lg font-semibold text-white">{strings.title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            autoFocus
            className="hud-mono rounded border border-white/15 px-2 py-1 text-[10px] uppercase tracking-wider text-slate-300 hover:border-cyan-400/50 hover:text-white"
            data-testid="osint-case-close"
          >
            {strings.close}
          </button>
        </header>

        <div className="osint-layer-scroll min-h-0 flex-1 overflow-y-auto px-4 py-4 text-[12px] leading-5 text-slate-300">
          <section className="mb-4 rounded-lg border border-cyan-400/25 bg-cyan-400/[0.04] p-2.5" data-testid="osint-case-local-notice">
            <h3 className="hud-mono text-[10px] uppercase tracking-[0.18em] text-cyan-300">{strings.localTitle}</h3>
            <p className="mt-1.5 text-[11px] leading-5 text-slate-300">{strings.localBody}</p>
          </section>

          <label className="mb-3 block">
            <span className="hud-mono text-[10px] uppercase tracking-[0.18em] text-cyan-300">{strings.titleLabel}</span>
            <input
              type="text"
              value={title}
              onChange={(event) => onTitleChange(event.target.value)}
              placeholder={strings.titlePlaceholder}
              maxLength={120}
              className="mt-1 w-full rounded border border-white/15 bg-black/30 px-2 py-1.5 text-[12px] text-white outline-none placeholder:text-slate-600 focus:border-cyan-400/60"
              data-testid="osint-case-title-input"
            />
          </label>

          <section className="mb-4" data-testid="osint-case-timeline">
            <div className="flex items-center justify-between gap-2">
              <h3 className="hud-mono text-[10px] uppercase tracking-[0.18em] text-cyan-300">{strings.timelineTitle}</h3>
              <span className="hud-mono shrink-0 text-[9px] text-slate-500">{strings.itemCount.replace("{n}", String(ordered.length))}</span>
            </div>
            {ordered.length === 0 ? (
              <p className="mt-2 rounded border border-white/10 bg-white/[0.02] p-2.5 text-[11px] leading-5 text-slate-500">
                {strings.timelineEmpty}
              </p>
            ) : (
              <ol className="mt-2 space-y-2">
                {ordered.map((item, index) => (
                  <li key={item.key} className="rounded-lg border border-white/10 bg-white/[0.03] p-2.5" data-testid="osint-case-item">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="hud-mono text-[9px] uppercase tracking-[0.14em] text-slate-500">
                          {String(index + 1).padStart(2, "0")} · {globe.layerNames[item.layerId]}
                        </p>
                        <p className="mt-0.5 truncate text-[12px] font-medium text-slate-100">{item.name}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemove(item.key)}
                        aria-label={`${strings.remove} ${item.name}`}
                        className="hud-mono shrink-0 rounded border border-white/15 px-1.5 py-0.5 text-[8px] uppercase tracking-wider text-slate-400 hover:border-red-400/50 hover:text-red-300"
                      >
                        {strings.remove}
                      </button>
                    </div>
                    {item.detail ? <p className="mt-1 text-[10px] leading-4 text-slate-400">{item.detail}</p> : null}
                    <dl className="hud-mono mt-1.5 grid grid-cols-2 gap-x-2 gap-y-0.5 text-[9px] leading-4 text-slate-500">
                      <dt className="text-slate-500">{strings.sourceLabel}</dt>
                      <dd className="truncate text-slate-300" title={item.source}>{item.source}</dd>
                      <dt className="text-slate-500">{strings.observationTime}</dt>
                      <dd className="text-slate-300">{utc(item.observationAt) || strings.nonePublished}</dd>
                      <dt className="text-slate-500">{strings.addedTime}</dt>
                      <dd className="text-slate-300">{utc(item.addedAt) || strings.nonePublished}</dd>
                      <dt className="text-slate-500">{strings.coordinates}</dt>
                      <dd className="text-slate-300">{item.lat.toFixed(3)}, {item.lng.toFixed(3)}</dd>
                      <dt className="text-slate-500">{strings.provenanceLabel}</dt>
                      <dd className="truncate text-slate-300" title={item.provenance}>{item.provenance}</dd>
                    </dl>
                    <p className="mt-1.5 flex items-center gap-1.5">
                      <span className="hud-mono text-[9px] uppercase tracking-wider text-slate-500">{strings.confidence}</span>
                      <span className={`hud-mono rounded border px-1.5 py-0.5 text-[8px] uppercase tracking-wider ${confidenceClass(item.confidence)}`}>
                        {item.confidence === "high" ? strings.confidenceHigh
                          : item.confidence === "medium" ? strings.confidenceMedium
                            : item.confidence === "low" ? strings.confidenceLow
                              : strings.confidenceUnknown}
                      </span>
                    </p>
                  </li>
                ))}
              </ol>
            )}
            <p className="hud-mono mt-2 text-[9px] leading-4 text-slate-500">{strings.confidenceNote}</p>
          </section>

          <label className="mb-4 block">
            <span className="hud-mono text-[10px] uppercase tracking-[0.18em] text-cyan-300">{strings.notesLabel}</span>
            <textarea
              value={notes}
              onChange={(event) => onNotesChange(event.target.value)}
              placeholder={strings.notesPlaceholder}
              rows={5}
              className="mt-1 w-full resize-y rounded border border-white/15 bg-black/30 px-2 py-1.5 text-[12px] leading-5 text-white outline-none placeholder:text-slate-600 focus:border-cyan-400/60"
              data-testid="osint-case-notes"
            />
          </label>
        </div>

        <footer className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-white/10 px-4 py-2">
          <span className="hud-mono text-[9px] text-slate-500">{strings.itemCount.replace("{n}", String(items.length))}</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClear}
              disabled={items.length === 0 && notes.trim() === ""}
              className="hud-mono rounded border border-white/15 px-2 py-1 text-[9px] uppercase tracking-wider text-slate-400 hover:border-red-400/40 hover:text-red-300 disabled:cursor-not-allowed disabled:opacity-40"
              data-testid="osint-case-clear"
            >
              {strings.clearCase}
            </button>
            <button
              type="button"
              onClick={onExport}
              disabled={items.length === 0}
              className="hud-mono rounded border border-cyan-400/35 bg-cyan-400/10 px-2 py-1 text-[9px] uppercase tracking-wider text-cyan-200 hover:border-cyan-300/60 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
              data-testid="osint-case-export"
            >
              {strings.exportJson}
            </button>
          </div>
        </footer>
      </section>
    </div>,
    document.body,
  );
}
