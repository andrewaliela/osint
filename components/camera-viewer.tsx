"use client";

/**
 * Camera detail panel for a clicked CCTV catalogue point.
 *
 * Honesty rule: a camera is a *catalogue location* until the feed publishes a
 * real media URL. With no URL (or a failed URL) the panel says so plainly and
 * never renders a placeholder as if it were a working stream. Media is always
 * requested through the project's same-origin frame proxy; the raw source URL
 * is only ever shown as a link the operator can open themselves.
 */

import { useEffect, useRef, useState } from "react";
import { ExternalLink, Video, X, TriangleAlert } from "lucide-react";
import type { GlobeUiStrings } from "./osint-ui-strings";

export type MediaType = "image" | "mjpeg" | "hls";

export type CameraTarget = {
  id: string;
  name: string;
  detail: string;
  source: string;
  mediaUrl?: string;
  mediaType?: MediaType;
};

type Resolved = { url: string; type: MediaType };

function validHttpUrl(value: unknown): string | null {
  if (typeof value !== "string" || !value) return null;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:" ? value : null;
  } catch {
    return null;
  }
}

function mediaTypeOf(value: unknown): MediaType | null {
  return value === "image" || value === "mjpeg" || value === "hls" ? value : null;
}

function proxyUrl(url: string): string {
  return `/api/cctv/frame?url=${encodeURIComponent(url)}`;
}

export function CameraViewer({
  target,
  strings,
  onClose,
}: {
  target: CameraTarget;
  strings: GlobeUiStrings["camera"];
  onClose: () => void;
}) {
  const [resolved, setResolved] = useState<Resolved | null>(null);
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(true);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();
    const deadline = window.setTimeout(() => controller.abort(), 8_000);

    async function resolve() {
      // The normalised globe feed may already carry the published media
      // fields. If it does not, read the raw CCTV feed: its contract is owned
      // by another agent and may add mediaUrl after the normaliser is written.
      const directUrl = validHttpUrl(target.mediaUrl);
      const directType = mediaTypeOf(target.mediaType);
      if (directUrl && directType) {
        if (!cancelled) {
          setResolved({ url: directUrl, type: directType });
          setLoading(false);
        }
        return;
      }
      try {
        const response = await fetch("/api/feeds/cctv", {
          signal: controller.signal,
          cache: "no-store",
          headers: { Accept: "application/json" },
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data = (await response.json()) as {
          features?: Array<{ id?: unknown; properties?: Record<string, unknown> }>;
        };
        if (cancelled) return;
        const match = (data.features ?? []).find((feature) => feature.id === target.id || feature.properties?.id === target.id);
        const props = match?.properties ?? {};
        const url = validHttpUrl(props.mediaUrl);
        const type = mediaTypeOf(props.mediaType);
        if (url && type) setResolved({ url, type });
        else setFailed(true);
      } catch {
        if (!cancelled) setFailed(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void resolve();
    return () => {
      cancelled = true;
      window.clearTimeout(deadline);
      controller.abort();
    };
  }, [target.id, target.mediaType, target.mediaUrl]);

  // HLS is loaded on demand so the main globe bundle stays small.
  useEffect(() => {
    if (!resolved || resolved.type !== "hls" || failed) return;
    const video = document.getElementById("osint-camera-video") as HTMLVideoElement | null;
    if (!video) return;
    let cancelled = false;
    let destroy: (() => void) | undefined;
    let playing = false;
    // A manifest can parse while MSE playback is blocked (for example by a
    // strict CSP on blob: URLs). Without this watchdog the viewer would show
    // a blank video that looks like a working stream. Never do that.
    const watchdog = window.setTimeout(() => {
      if (cancelled || playing || failed) return;
      setFailed(true);
      setLoading(false);
      destroy?.();
    }, 12_000);

    async function attachHls() {
      try {
        const { default: Hls } = await import("hls.js");
        if (cancelled) return;
        if (Hls.isSupported()) {
          const hls = new Hls({ enableWorker: true, lowLatencyMode: true });
          destroy = () => hls.destroy();
          video!.addEventListener("playing", () => {
            playing = true;
            if (!cancelled) setLoading(false);
          }, { once: true });
          video!.addEventListener("error", () => {
            if (cancelled) return;
            setFailed(true);
            setLoading(false);
          }, { once: true });
          hls.on(Hls.Events.MANIFEST_PARSED, () => {
            if (cancelled) return;
            void video!.play().catch(() => { /* the watchdog decides if playback really starts */ });
          });
          hls.on(Hls.Events.ERROR, (_event, data) => {
            if (!data.fatal || cancelled) return;
            setFailed(true);
            setLoading(false);
          });
          hls.loadSource(proxyUrl(resolved!.url));
          hls.attachMedia(video!);
          return;
        }
        if (video!.canPlayType("application/vnd.apple.mpegurl")) {
          video!.src = proxyUrl(resolved!.url);
          video!.addEventListener("playing", () => {
            playing = true;
            if (!cancelled) setLoading(false);
          }, { once: true });
          video!.addEventListener("loadedmetadata", () => { if (!cancelled) setLoading(false); }, { once: true });
          video!.addEventListener("error", () => { if (!cancelled) { setFailed(true); setLoading(false); } }, { once: true });
          return;
        }
        setFailed(true);
        setLoading(false);
      } catch {
        if (!cancelled) {
          setFailed(true);
          setLoading(false);
        }
      }
    }

    void attachHls();
    return () => {
      cancelled = true;
      window.clearTimeout(watchdog);
      destroy?.();
    };
  }, [resolved, failed]);

  const showMedia = Boolean(resolved) && !failed;

  return (
    <div
      className="osint-camera-backdrop fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6"
      data-testid="osint-camera-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="osint-camera-panel glass-panel flex w-full max-w-2xl flex-col overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-label={strings.title}
        data-testid="osint-camera-viewer"
      >
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-white/10 px-4 py-3">
          <div className="flex min-w-0 items-start gap-2">
            <Video size={15} className="mt-0.5 shrink-0 text-emerald-300" aria-hidden="true" />
            <div className="min-w-0">
              <p className="hud-mono text-[9px] uppercase tracking-[0.18em] text-emerald-300">{strings.title}</p>
              <p className="mt-0.5 truncate text-sm font-semibold text-white" title={target.name}>{target.name}</p>
            </div>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label={strings.close}
            data-testid="osint-camera-close"
            className="shrink-0 rounded p-1 text-slate-400 hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-cyan-300"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <div className="osint-camera-stage relative flex min-h-0 flex-1 items-center justify-center bg-black/60 px-3 py-3">
          {loading && !failed ? (
            <p className="hud-mono absolute z-10 text-[10px] uppercase tracking-[0.18em] text-cyan-200">{strings.loading}</p>
          ) : null}

          {failed ? (
            <div className="flex max-w-sm flex-col items-center gap-2 px-2 py-6 text-center" data-testid="osint-camera-error">
              <TriangleAlert size={20} className="text-amber-300" aria-hidden="true" />
              <p className="text-xs leading-5 text-slate-200">{strings.streamFailed}</p>
            </div>
          ) : showMedia && resolved?.type === "hls" ? (
            <video id="osint-camera-video" className="osint-camera-media" controls playsInline muted autoPlay />
          ) : showMedia && resolved ? (
            // MJPEG is a stream of JPEG frames; an <img> consumes the same
            // same-origin frame proxy as a still image and stops on error.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              className="osint-camera-media"
              src={proxyUrl(resolved.url)}
              alt={strings.imageAlt}
              onLoad={() => setLoading(false)}
              onError={() => { setFailed(true); setLoading(false); }}
              data-testid="osint-camera-frame"
            />
          ) : null}
        </div>

        <div className="shrink-0 border-t border-white/10 px-4 py-2.5">
          <p className="line-clamp-2 text-[10px] leading-4 text-slate-400" title={target.detail}>{target.detail}</p>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            <span className="hud-mono min-w-0 truncate text-[9px] text-slate-500" title={target.source}>
              {strings.source}: {target.source}
            </span>
            {resolved ? (
              <a
                href={resolved.url}
                target="_blank"
                rel="noopener noreferrer"
                className="hud-mono inline-flex shrink-0 items-center gap-1 rounded border border-cyan-400/30 px-2 py-1 text-[9px] uppercase tracking-[0.14em] text-cyan-200 hover:bg-white/5"
                data-testid="osint-camera-source-link"
              >
                <ExternalLink size={11} aria-hidden="true" />{strings.openSource}
              </a>
            ) : null}
          </div>
          {!resolved && !loading ? (
            <p className="mt-2 text-[10px] leading-4 text-amber-200/90" data-testid="osint-camera-no-media">{strings.noMedia}</p>
          ) : null}
          {resolved && resolved.type === "hls" && failed ? (
            <p className="mt-2 text-[10px] leading-4 text-amber-200/90">{strings.hlsUnsupported}</p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
