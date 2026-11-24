"use client";

/**
 * Interactive OSINT globe. No observation records are bundled: every marker
 * comes from this project's own `/api/feeds/{layerId}` endpoint. Each layer is
 * polled at its own cadence, keeps its last good response on failure and
 * reports its source and state (live, degraded, stale, unavailable, key
 * missing or loading). Nothing is labelled live unless the API says so.
 *
 * MapLibre GL JS is BSD-3-Clause. The dark basemap is CARTO Dark Matter
 * (CARTO basemap + OpenStreetMap contributors); its attribution control stays
 * enabled. The day/night terminator is adapted from OSIRIS (MIT) — see
 * lib/osint-data.ts. Worker self-hosting follows the same OSIRIS pattern.
 */

import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { Feature, FeatureCollection, LineString, Point, Polygon } from "geojson";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { GlobeDictionary } from "@/lib/dictionaries";
import { LoadingOverlay, type LoaderState } from "./loading-overlay";
import {
  AGGREGATE_LAYER_IDS,
  EMPTY_COLLECTION,
  FEED_INTERVAL_MS,
  FEED_TIMEOUT_MS,
  LAYERS,
  LAYER_GROUPS,
  LAYER_IDS,
  LICENSING_EXCLUDED,
  emptyCollection,
  normalizeFeed,
  solarTerminator,
  type FeedState,
  type LayerFeed,
  type LayerId,
  type OsintProperties,
} from "@/lib/osint-data";

const ONLINE_STYLE_URL = "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json";

/** Minimal keyless style used when the basemap CDN cannot be reached. */
const OFFLINE_STYLE = {
  version: 8,
  sources: {},
  layers: [{ id: "offline-background", type: "background", paint: { "background-color": "#04040A" } }],
} as unknown as Parameters<maplibregl.Map["setStyle"]>[0];

type Entity = {
  id: string;
  layerId: LayerId;
  name: string;
  detail: string;
  lat: number;
  lng: number;
};

type FeedEntry = { time: string; text: string };

const DEFAULT_ACTIVE = Object.fromEntries(LAYER_IDS.map((id) => [id, true])) as Record<LayerId, boolean>;

type GlobeProps = {
  globe: GlobeDictionary;
};

function initialFeeds(): Record<LayerId, LayerFeed> {
  return Object.fromEntries(
    LAYER_IDS.map((id) => [
      id,
      LICENSING_EXCLUDED.has(id)
        ? {
            state: "unavailable" as FeedState,
            source: "",
            reason: "Licensing restrictions",
            reasonKey: "licensing" as const,
            collection: emptyCollection(),
          }
        : {
            state: "loading" as FeedState,
            source: "",
            reasonKey: "unknown" as const,
            collection: emptyCollection(),
          },
    ]),
  ) as Record<LayerId, LayerFeed>;
}

function webglAvailable(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

function StatusChip({ kind, text }: { kind: string; text: string }) {
  return <span className={`hud-chip hud-chip--${kind}`}>{text}</span>;
}

function chipKind(state: FeedState): string {
  return state === "key_missing" ? "key-missing" : state;
}

/** Aggregate chip ignores licensing exclusions, which are an expected state. */
function aggregateState(feeds: Record<LayerId, LayerFeed>): FeedState {
  const states = AGGREGATE_LAYER_IDS.map((id) => feeds[id].state);
  for (const state of ["key_missing", "unavailable", "degraded", "stale", "loading"] as FeedState[]) {
    if (states.includes(state)) return state;
  }
  return "live";
}

function displaySource(d: GlobeDictionary, layerId: LayerId, feed: LayerFeed): string {
  return feed.source || d.sourceLabels[layerId];
}

/** Always show a localized reason; a provider's raw English reason is data, not UI copy. */
function localizedReason(d: GlobeDictionary, feed: LayerFeed): string {
  return d.reasons[feed.reasonKey];
}

function feedDetail(d: GlobeDictionary, layerId: LayerId, feed: LayerFeed): string {
  const source = displaySource(d, layerId, feed);
  return feed.state === "live" ? source : `${source} · ${localizedReason(d, feed)}`;
}

export function OsintGlobe({ globe }: GlobeProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const popupRef = useRef<maplibregl.Popup | null>(null);
  const dictionaryRef = useRef(globe);
  const entitiesRef = useRef<Map<string, Entity>>(new Map());
  const activeRef = useRef<Record<LayerId, boolean>>(DEFAULT_ACTIVE);
  const projectionRef = useRef<"globe" | "mercator">("globe");
  const selectedRef = useRef<Entity | null>(null);
  const styleReadyRef = useRef(false);
  const offlineRef = useRef(false);

  const [ready, setReady] = useState(false);
  const [mapFrameReady, setMapFrameReady] = useState(false);
  const [loaderState, setLoaderState] = useState<LoaderState>("loading");
  const [panelOpen, setPanelOpen] = useState(false);
  const [mapUnavailable, setMapUnavailable] = useState(false);
  const [offlineStyle, setOfflineStyle] = useState(false);
  const [projection, setProjection] = useState<"globe" | "mercator">("globe");
  const [activeLayers, setActiveLayers] = useState<Record<LayerId, boolean>>(DEFAULT_ACTIVE);
  const [selected, setSelected] = useState<Entity | null>(null);
  const [feeds, setFeeds] = useState<Record<LayerId, LayerFeed>>(initialFeeds);
  const feedsRef = useRef(feeds);
  // Deterministic on the server: the real clock starts only after hydration,
  // otherwise the prerendered second and the browser's second differ and React
  // reports a hydration mismatch (#418).
  const [zulu, setZulu] = useState("");
  const [feed, setFeed] = useState<FeedEntry[]>([]);

  useEffect(() => {
    dictionaryRef.current = globe;
  }, [globe]);
  useEffect(() => {
    feedsRef.current = feeds;
  }, [feeds]);
  useEffect(() => {
    projectionRef.current = projection;
  }, [projection]);
  useEffect(() => {
    activeRef.current = activeLayers;
  }, [activeLayers]);
  useEffect(() => {
    selectedRef.current = selected;
  }, [selected]);

  // The boot graphic waits for a real paint, not just for MapLibre's load
  // event. A hard deadline guarantees it is removed even if the map hangs.
  useEffect(() => {
    if (loaderState !== "loading") return;
    const next: LoaderState | null = mapUnavailable
      ? "degraded"
      : ready && mapFrameReady
        ? "ready"
        : null;
    if (!next) return;
    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) setLoaderState(next);
    });
    return () => {
      cancelled = true;
    };
  }, [loaderState, mapUnavailable, ready, mapFrameReady]);

  useEffect(() => {
    if (loaderState === "loading") {
      const deadline = window.setTimeout(() => {
        setLoaderState((current) => (current === "loading" ? "degraded" : current));
      }, 15_000);
      return () => window.clearTimeout(deadline);
    }
    if (loaderState === "ready" || loaderState === "degraded") {
      const cleanup = window.setTimeout(() => setLoaderState("done"), 850);
      return () => window.clearTimeout(cleanup);
    }
  }, [loaderState]);

  const pushFeed = useCallback((text: string) => {
    setFeed((entries) => [{ time: new Date().toISOString().slice(11, 19), text }, ...entries].slice(0, 3));
  }, []);

  const entities = useMemo(() => {
    const index = new Map<string, Entity>();
    for (const layerId of LAYER_IDS) {
      for (const feature of feeds[layerId].collection.features) {
        if (feature.geometry.type !== "Point") continue;
        const p = feature.properties;
        const coords = feature.geometry.coordinates;
        if (!p?.id || !Array.isArray(coords) || coords.length < 2) continue;
        index.set(`${layerId}:${p.id}`, {
          id: p.id,
          layerId: p.category ?? layerId,
          name: p.name || p.id,
          detail: p.detail || "",
          lat: coords[1],
          lng: coords[0],
        });
      }
    }
    return index;
  }, [feeds]);

  useEffect(() => {
    entitiesRef.current = entities;
  }, [entities]);

  const counts = useMemo(
    () => Object.fromEntries(LAYER_IDS.map((id) => [id, feeds[id].collection.features.length])) as Record<LayerId, number>,
    [feeds],
  );

  const visibleTotal = useMemo(
    () => LAYER_IDS.reduce((sum, id) => sum + (activeLayers[id] ? counts[id] : 0), 0),
    [activeLayers, counts],
  );

  const liveCount = useMemo(
    () => AGGREGATE_LAYER_IDS.filter((id) => feeds[id].state === "live").length,
    [feeds],
  );
  const overallState = useMemo(() => aggregateState(feeds), [feeds]);

  const applyVisibility = useCallback((map: maplibregl.Map, active: Record<LayerId, boolean>) => {
    for (const id of LAYER_IDS) {
      const visibility = active[id] ? "visible" : "none";
      for (const layerId of [id, `${id}-glow`]) {
        try {
          if (map.getLayer(layerId)) map.setLayoutProperty(layerId, "visibility", visibility);
        } catch {
          // Style may still be swapping; the next visibility pass will set it.
        }
      }
    }
  }, []);

  const applyLayerData = useCallback(
    (map: maplibregl.Map, layerId: LayerId, collection: FeatureCollection<Point | LineString, OsintProperties>) => {
      try {
        const source = map.getSource(layerId) as maplibregl.GeoJSONSource | undefined;
        if (source) source.setData(collection as never);
      } catch {
        // Source not installed yet; the style-ready handler reapplies it.
      }
    },
    [],
  );

  // Map lifecycle ---------------------------------------------------------
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    if (!webglAvailable()) {
      // Defer: the effect body itself must not synchronously set state.
      queueMicrotask(() => setMapUnavailable(true));
      return;
    }

    let cancelled = false;
    let phase = 0;

    maplibregl.setWorkerUrl(`/vendor/maplibre/${maplibregl.getVersion()}/maplibre-gl-worker.mjs`);

    let map: maplibregl.Map;
    try {
      map = new maplibregl.Map({
        container,
        style: ONLINE_STYLE_URL,
        center: [18, 2],
        zoom: 1.7,
        minZoom: 0.6,
        maxZoom: 12,
        attributionControl: { compact: false },
      });
    } catch {
      queueMicrotask(() => setMapUnavailable(true));
      return;
    }
    // Do NOT call setProjection here: MapLibre rejects it until the style is
    // loaded ("Style is not done loading"). The projection is applied from the
    // style-ready handler below, together with all style-dependent layers.
    mapRef.current = map;

    // Style watchdog: if the keyless basemap cannot be reached, swap to the
    // minimal offline style and mark the state DEGRADED in the HUD.
    const watchdog = window.setTimeout(() => {
      if (!styleReadyRef.current && !offlineRef.current) {
        offlineRef.current = true;
        setOfflineStyle(true);
        try {
          map.setStyle(OFFLINE_STYLE);
        } catch {
          setMapUnavailable(true);
        }
      }
    }, 12_000);

    // Visual-only sweep around the current selection; no live collection.
    const pulseTimer = window.setInterval(() => {
      if (!selectedRef.current || !map.getLayer("selected-pulse")) return;
      phase = (phase + 1) % 10;
      map.setPaintProperty("selected-pulse", "circle-radius", 6 + phase * 2.2);
      map.setPaintProperty("selected-pulse", "circle-opacity", Math.max(0, 0.9 - phase * 0.09));
    }, 550);

    function installLayers(target: maplibregl.Map) {
      if (!target.isStyleLoaded()) return;
      if (target.getSource("osint-terminator")) return;

      const terminator = solarTerminator(new Date());
      const polygon: Feature<Polygon> = {
        type: "Feature",
        properties: {},
        geometry: { type: "Polygon", coordinates: [terminator] },
      };
      target.addSource("osint-terminator", { type: "geojson", data: polygon });
      target.addLayer({
        id: "osint-terminator-fill",
        type: "fill",
        source: "osint-terminator",
        paint: { "fill-color": "#000000", "fill-opacity": 0.3 },
      });
      target.addLayer({
        id: "osint-terminator-line",
        type: "line",
        source: "osint-terminator",
        paint: { "line-color": "#00E5FF", "line-opacity": 0.22, "line-width": 1 },
      });

      for (const layer of LAYERS) {
        // Sources start empty; the feed client fills them from /api/feeds/{id}.
        target.addSource(layer.id, { type: "geojson", data: emptyCollection() as never });
        if (layer.kind === "line") {
          target.addLayer({
            id: layer.id,
            type: "line",
            source: layer.id,
            layout: { "line-join": "round", "line-cap": "round" },
            paint: { "line-color": layer.color, "line-width": layer.radius, "line-opacity": 0.8 },
          });
        } else {
          target.addLayer({
            id: `${layer.id}-glow`,
            type: "circle",
            source: layer.id,
            paint: {
              "circle-radius": layer.radius * 3,
              "circle-color": layer.color,
              "circle-opacity": 0.12,
            },
          });
          target.addLayer({
            id: layer.id,
            type: "circle",
            source: layer.id,
            paint: {
              "circle-radius": layer.radius,
              "circle-color": layer.color,
              "circle-opacity": 0.95,
              "circle-stroke-color": "#04040A",
              "circle-stroke-width": 1.2,
            },
          });
        }

        target.on("click", layer.id, (event) => {
          const feature = event.features?.[0];
          if (!feature) return;
          const props = feature.properties as unknown as OsintProperties;
          const entity = entitiesRef.current.get(`${layer.id}:${props.id}`);
          if (!entity) return;
          selectedRef.current = entity;
          setSelected(entity);
          target.flyTo({
            center: [entity.lng, entity.lat],
            zoom: Math.max(target.getZoom(), 3.4),
            duration: 900,
            essential: true,
          });

          const d = dictionaryRef.current;
          const feedState = feedsRef.current[entity.layerId];
          const root = document.createElement("div");
          root.className = "osint-popup-content";
          const heading = document.createElement("p");
          heading.className = "osint-popup-heading";
          heading.textContent = d.layerNames[entity.layerId];
          const title = document.createElement("p");
          title.className = "osint-popup-title";
          title.textContent = entity.name;
          const detail = document.createElement("p");
          detail.className = "osint-popup-detail";
          detail.textContent = entity.detail;
          const chip = document.createElement("p");
          chip.className = `hud-chip hud-chip--${chipKind(feedState.state)}`;
          chip.textContent = d.status[feedState.state];
          const source = document.createElement("p");
          source.className = "osint-popup-source";
          source.textContent = displaySource(d, entity.layerId, feedState);
          root.append(heading, title, detail, chip, source);
          if (feedState.state !== "live") {
            const reason = document.createElement("p");
            reason.className = "osint-popup-reason";
            reason.textContent = localizedReason(d, feedState);
            root.append(reason);
          }
          if (feedState.fetchedAt) {
            const updated = document.createElement("p");
            updated.className = "osint-popup-source";
            updated.textContent = `${d.updatedLabel} ${feedState.fetchedAt.slice(11, 16) || feedState.fetchedAt} Z`;
            root.append(updated);
          }

          popupRef.current?.remove();
          popupRef.current = new maplibregl.Popup({
            closeButton: false,
            closeOnClick: false,
            offset: 14,
            maxWidth: "260px",
            className: "osint-popup",
          })
            .setLngLat([entity.lng, entity.lat])
            .setDOMContent(root)
            .addTo(target);

          pushFeed(`${d.layerNames[entity.layerId]} · ${entity.name}`);
        });

        target.on("mouseenter", layer.id, () => {
          target.getCanvas().style.cursor = "pointer";
        });
        target.on("mouseleave", layer.id, () => {
          target.getCanvas().style.cursor = "";
        });
      }

      target.addSource("selected-pulse", { type: "geojson", data: EMPTY_COLLECTION as never });
      target.addLayer({
        id: "selected-pulse",
        type: "circle",
        source: "selected-pulse",
        paint: {
          "circle-radius": 6,
          "circle-color": "rgba(212, 175, 55, 0.10)",
          "circle-stroke-color": "#D4AF37",
          "circle-stroke-width": 1.5,
          "circle-opacity": 0.9,
        },
      });
    }

    const onStyleReady = () => {
      if (cancelled) return;
      window.clearTimeout(watchdog);
      styleReadyRef.current = true;
      if (!map.isStyleLoaded()) {
        window.setTimeout(() => {
          if (!cancelled) onStyleReady();
        }, 150);
        return;
      }
      try {
        map.resize();
        installLayers(map);
        applyVisibility(map, activeRef.current);
        for (const id of LAYER_IDS) applyLayerData(map, id, feedsRef.current[id].collection);
        // The style is ready now, so projection changes are safe here. The
        // globe is the default view; the tool rail can switch to mercator.
        const requested = projectionRef.current;
        if (map.getProjection()?.type !== requested) map.setProjection({ type: requested });
      } catch {
        setMapUnavailable(true);
        return;
      }
      setReady(true);
      // Two animation frames after `load` is enough to know a real frame was
      // painted. Only then is it safe to remove the boot graphic.
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          if (!cancelled) setMapFrameReady(true);
        });
      });
    };

    const onError = (event: { error?: { message?: string } }) => {
      if (cancelled || styleReadyRef.current) return;
      const message = String(event.error?.message ?? "");
      if (!/style|fetch|network|response|load|fail/i.test(message)) return;
      if (offlineRef.current) return;
      offlineRef.current = true;
      setOfflineStyle(true);
      try {
        map.setStyle(OFFLINE_STYLE);
      } catch {
        setMapUnavailable(true);
      }
    };

    map.on("load", onStyleReady);
    map.on("style.load", onStyleReady);
    map.on("error", onError);

    return () => {
      cancelled = true;
      window.clearTimeout(watchdog);
      window.clearInterval(pulseTimer);
      popupRef.current?.remove();
      popupRef.current = null;
      mapRef.current = null;
      styleReadyRef.current = false;
      offlineRef.current = false;
      setReady(false);
      setMapFrameReady(false);
      map.remove();
    };
  }, [applyLayerData, applyVisibility, pushFeed]);

  // Feed client -----------------------------------------------------------
  // One generic fetch per layer. Every request has its own AbortController
  // deadline, an in-flight guard against duplicate polls, and a last-good
  // fallback that is always marked degraded/unavailable — never live.
  useEffect(() => {
    let cancelled = false;
    const controllers = new Map<LayerId, AbortController>();
    const inFlight = new Set<LayerId>();
    const timeouts: number[] = [];
    const intervals: number[] = [];

    function commit(id: LayerId, next: LayerFeed) {
      const previous = feedsRef.current[id];
      feedsRef.current = { ...feedsRef.current, [id]: next };
      setFeeds(feedsRef.current);
      const map = mapRef.current;
      if (map) applyLayerData(map, id, next.collection);
      if (previous.state !== next.state) {
        pushFeed(`${dictionaryRef.current.layerNames[id]} · ${dictionaryRef.current.status[next.state]}`);
      }
    }

    async function load(id: LayerId) {
      if (inFlight.has(id)) return;
      inFlight.add(id);
      controllers.get(id)?.abort();
      const controller = new AbortController();
      controllers.set(id, controller);
      const deadline = window.setTimeout(() => controller.abort(), FEED_TIMEOUT_MS);

      try {
        const response = await fetch(`/api/feeds/${encodeURIComponent(id)}`, {
          signal: controller.signal,
          cache: "no-store",
          headers: { Accept: "application/json" },
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const normalized = normalizeFeed(id, await response.json());
        if (cancelled) return;
        commit(
          id,
          LICENSING_EXCLUDED.has(id)
            ? {
                ...normalized,
                state: "unavailable",
                reason: normalized.reason ?? "Licensing restrictions",
                reasonKey: "licensing",
                collection: emptyCollection(),
              }
            : normalized,
        );
      } catch (error) {
        if (cancelled) return;
        const previous = feedsRef.current[id];
        const timedOut = error instanceof Error && error.name === "AbortError";
        const hasLastGood = previous.collection.features.length > 0;
        commit(id, {
          ...previous,
          state: hasLastGood ? "degraded" : "unavailable",
          reason: timedOut ? "Request timed out" : "Feed unreachable",
          reasonKey: timedOut ? "timeout" : "upstream",
        });
      } finally {
        window.clearTimeout(deadline);
        if (controllers.get(id) === controller) controllers.delete(id);
        inFlight.delete(id);
      }
    }

    for (const [index, id] of LAYER_IDS.entries()) {
      // A small stagger avoids an 11-request burst on first paint.
      timeouts.push(window.setTimeout(() => { if (!cancelled) void load(id); }, index * 120));
      intervals.push(window.setInterval(() => { if (!cancelled) void load(id); }, FEED_INTERVAL_MS[id]));
    }

    return () => {
      cancelled = true;
      for (const timer of timeouts) window.clearTimeout(timer);
      for (const timer of intervals) window.clearInterval(timer);
      for (const controller of controllers.values()) controller.abort();
      controllers.clear();
      inFlight.clear();
    };
  }, [applyLayerData, pushFeed]);

  useEffect(() => {
    const tick = () => setZulu(new Date().toISOString().slice(11, 19));
    queueMicrotask(tick);
    const timer = window.setInterval(tick, 1_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (map && ready) applyVisibility(map, activeLayers);
  }, [activeLayers, applyVisibility, ready]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready || !map.isStyleLoaded()) return;
    if (map.getProjection()?.type !== projection) map.setProjection({ type: projection });
  }, [projection, ready]);

  useEffect(() => {
    const map = mapRef.current;
    const source = map?.getSource("selected-pulse") as maplibregl.GeoJSONSource | undefined;
    if (!source || !ready) return;
    if (!selected) {
      source.setData(EMPTY_COLLECTION as never);
      return;
    }
    source.setData({
      type: "FeatureCollection",
      features: [{ type: "Feature", properties: { id: selected.id }, geometry: { type: "Point", coordinates: [selected.lng, selected.lat] } }],
    } as never);
  }, [ready, selected]);

  function toggleLayer(id: LayerId) {
    setActiveLayers((previous) => ({ ...previous, [id]: !previous[id] }));
    pushFeed(`${dictionaryRef.current.layerNames[id]} · #${counts[id]}`);
  }

  function resetView() {
    mapRef.current?.flyTo({ center: [18, 2], zoom: 1.7, bearing: 0, pitch: 0, duration: 900, essential: true });
    setSelected(null);
  }

  function zoomBy(delta: number) {
    const map = mapRef.current;
    if (map) map.easeTo({ zoom: map.getZoom() + delta, duration: 300 });
  }

  function rotateBy(delta: number) {
    const map = mapRef.current;
    if (map) map.easeTo({ bearing: map.getBearing() + delta, duration: 400 });
  }

  function clearSelection() {
    popupRef.current?.remove();
    popupRef.current = null;
    setSelected(null);
  }

  const d = globe;

  // One layer list and one intel feed, shared by the desktop rail and the
  // small-screen sheet so toggles behave identically in both.
  function layerList() {
    return LAYER_GROUPS.map((group) => (
      <div key={group} className="mb-3">
        <p className="hud-mono mb-1 text-[9px] uppercase tracking-[0.18em] text-slate-500">{d.layerGroups[group]}</p>
        <ul className="space-y-1">
          {LAYERS.filter((layer) => layer.group === group).map((layer) => {
            const feed = feeds[layer.id];
            const detail = feedDetail(d, layer.id, feed);
            return (
              <li key={layer.id}>
                <label className="flex cursor-pointer items-start gap-2 rounded-md px-1 py-1 text-[11px] text-slate-300 hover:bg-white/5" title={detail}>
                  <input
                    type="checkbox"
                    checked={activeLayers[layer.id]}
                    onChange={() => toggleLayer(layer.id)}
                    className="mt-0.5 h-3 w-3 shrink-0 accent-cyan-400"
                  />
                  <span className="mt-1 h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: layer.color }} aria-hidden="true" />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1">
                      <span className="min-w-0 flex-1 truncate">{d.layerNames[layer.id]}</span>
                      <span className="hud-mono shrink-0 text-[9px] text-slate-500">{counts[layer.id]}</span>
                      <StatusChip kind={chipKind(feed.state)} text={d.status[feed.state]} />
                    </span>
                    <span className="mt-0.5 block truncate text-[9px] text-slate-500">{detail}</span>
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      </div>
    ));
  }

  function intelFeed() {
    return (
      <>
        <p className="hud-mono text-[9px] uppercase tracking-[0.2em] text-cyan-300">{d.feedTitle}</p>
        <ul className="mt-1 space-y-1 text-[11px] text-slate-300">
          {feed.length === 0 ? (
            <li>{d.feedHint}</li>
          ) : (
            feed.map((entry, index) => (
              <li key={`${entry.time}-${index}`} className="hud-mono truncate">
                <span className="mr-2 text-slate-500">{entry.time}</span>{entry.text}
              </li>
            ))
          )}
        </ul>
        <p className="hud-mono mt-2 text-[9px] text-slate-500">{d.scanHint}</p>
      </>
    );
  }

  return (
    <div
      className="osint-globe fixed inset-0 z-0 overflow-hidden bg-[#04040A]"
      style={{ position: "fixed", inset: 0, width: "100vw", height: "100dvh" }}
      data-testid="osint-globe"
    >
      {/* Inline sizing is deliberate: maplibre-gl.css adds `.maplibregl-map`
          with `position: relative`, which otherwise overrides Tailwind's
          `.absolute` and collapses this container to height 0. */}
      <div
        ref={containerRef}
        className="absolute inset-0"
        style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0, width: "100%", height: "100%" }}
        aria-hidden="true"
      />

      {mapUnavailable ? (
        <div className="absolute left-1/2 top-1/2 z-20 w-[min(88vw,28rem)] -translate-x-1/2 -translate-y-1/2 p-5" data-testid="osint-degraded">
          <div className="glass-panel p-5">
            <div className="flex items-center gap-3">
              <StatusChip kind="degraded" text={d.status.degraded} />
              <span className="hud-mono text-[10px] uppercase tracking-[0.2em] text-cyan-300">{d.title}</span>
            </div>
            <p className="mt-4 text-sm leading-6 text-slate-300">{d.mapUnavailable}</p>
          </div>
        </div>
      ) : null}

      {/* Top status bar: one row at every width. The right edge reserves room
          for the language control so the two never overlap. */}
      <div
        className="glass-panel hud-mono pointer-events-none absolute left-3 right-28 top-3 z-20 flex flex-nowrap items-center justify-between gap-2 whitespace-nowrap px-3 py-2 text-[9px] text-slate-300 sm:left-6 sm:right-36 sm:gap-4 sm:px-4 sm:text-[10px] sm:tracking-[0.14em]"
        data-testid="osint-status-bar"
      >
        <span className="flex shrink-0 items-center gap-2 sm:gap-3">
          <span className="font-semibold text-cyan-300">RAVEN<span className="hidden sm:inline"> / OSINT</span></span>
          <span className="hidden sm:inline-flex">
            <StatusChip kind="summary" text={`${liveCount}/${AGGREGATE_LAYER_IDS.length} ${d.feedSummary}`} />
          </span>
        </span>
        <span className="flex shrink-0 items-center gap-2 sm:gap-4">
          <span>{d.zulu} {zulu || "--:--:--"}</span>
          <span className="hidden sm:inline">{visibleTotal} {d.entities}</span>
          <StatusChip
            kind={offlineStyle ? "degraded" : chipKind(overallState)}
            text={offlineStyle ? d.status.degraded : d.status[overallState]}
          />
        </span>
      </div>

      {/* Desktop left rail: bounded between the status bar and the map edge. */}
      <div className="pointer-events-none absolute bottom-6 left-6 top-16 z-10 hidden w-64 flex-col gap-2 sm:flex" data-testid="osint-layer-rail">
        <aside aria-label={d.layerPanelTitle} className="glass-panel pointer-events-auto flex min-h-0 flex-1 flex-col p-3">
          <p className="hud-mono mb-2 shrink-0 text-[10px] uppercase tracking-[0.2em] text-cyan-300">{d.layerPanelTitle}</p>
          <div className="osint-layer-scroll -mr-1 min-h-0 flex-1 overflow-y-auto pr-1">{layerList()}</div>
        </aside>
        <div className="glass-panel pointer-events-auto shrink-0 p-3">{intelFeed()}</div>
      </div>

      {/* Small screens: the layers and feed collapse behind one toggle so the
          globe keeps the whole viewport. The sheet stops above the attribution. */}
      <button
        type="button"
        data-testid="osint-layers-toggle"
        aria-expanded={panelOpen}
        aria-controls="osint-mobile-panel"
        onClick={() => setPanelOpen((open) => !open)}
        className="glass-panel hud-mono pointer-events-auto absolute bottom-10 left-3 z-30 flex items-center gap-2 px-3 py-2 text-[10px] uppercase tracking-[0.18em] text-cyan-200 sm:hidden"
      >
        <span aria-hidden="true">{panelOpen ? "✕" : "☰"}</span>{d.layerPanelTitle}
      </button>
      {panelOpen ? (
        <div
          id="osint-mobile-panel"
          data-testid="osint-mobile-panel"
          className="glass-panel fixed inset-x-2 bottom-10 z-30 flex max-h-[68dvh] flex-col gap-2 p-3 sm:hidden"
        >
          <div className="flex shrink-0 items-center justify-between">
            <p className="hud-mono text-[10px] uppercase tracking-[0.2em] text-cyan-300">{d.layerPanelTitle}</p>
            <button type="button" onClick={() => setPanelOpen(false)} aria-label={d.close} className="px-2 text-sm text-slate-400 hover:text-white">✕</button>
          </div>
          <div className="osint-layer-scroll min-h-0 flex-1 overflow-y-auto">{layerList()}</div>
          <div className="shrink-0 border-t border-white/10 pt-2">{intelFeed()}</div>
        </div>
      ) : null}

      {/* Tool rail: vertically centred and height-capped so it clears both
          markers near the top and the attribution at the bottom. */}
      <div
        className="glass-panel absolute right-3 top-1/2 z-10 flex max-h-[calc(100%-16rem)] -translate-y-1/2 flex-col gap-1 overflow-y-auto p-1 sm:right-6"
        data-testid="osint-tool-rail"
      >
        <button type="button" title={d.zoomIn} aria-label={d.zoomIn} onClick={() => zoomBy(1)} disabled={mapUnavailable} className="tool-button">+</button>
        <button type="button" title={d.zoomOut} aria-label={d.zoomOut} onClick={() => zoomBy(-1)} disabled={mapUnavailable} className="tool-button">−</button>
        <button type="button" title={d.rotateLeft} aria-label={d.rotateLeft} onClick={() => rotateBy(-45)} disabled={mapUnavailable} className="tool-button">↶</button>
        <button type="button" title={d.rotateRight} aria-label={d.rotateRight} onClick={() => rotateBy(45)} disabled={mapUnavailable} className="tool-button">↷</button>
        <button
          type="button"
          title={projection === "globe" ? d.mercator : d.globe}
          aria-label={projection === "globe" ? d.mercator : d.globe}
          onClick={() => setProjection((p) => (p === "globe" ? "mercator" : "globe"))}
          disabled={mapUnavailable}
          className="tool-button"
        >
          {projection === "globe" ? "M" : "G"}
        </button>
        <button type="button" title={d.resetView} aria-label={d.resetView} onClick={() => resetView()} disabled={mapUnavailable} className="tool-button">⌂</button>
      </div>

      {/* Selection card */}
      {selected ? (
        <div className="glass-panel absolute bottom-16 right-3 z-20 w-56 p-3 sm:bottom-24 sm:right-6 sm:w-72" data-testid="osint-selection-card">
          <div className="flex items-start justify-between gap-2">
            <p className="hud-mono text-[9px] uppercase tracking-[0.18em] text-amber-300">{d.selectionTitle}</p>
            <button type="button" onClick={clearSelection} aria-label={d.close} className="text-xs text-slate-400 hover:text-white">✕</button>
          </div>
          <p className="mt-2 text-sm font-semibold text-white">{selected.name}</p>
          <p className="mt-1 text-[11px] leading-5 text-slate-300">{selected.detail}</p>
          <div className="mt-2 flex items-center gap-2">
            <StatusChip kind={chipKind(feeds[selected.layerId].state)} text={d.status[feeds[selected.layerId].state]} />
            <span className="hud-mono min-w-0 truncate text-[9px] text-slate-500" title={feedDetail(d, selected.layerId, feeds[selected.layerId])}>
              {feedDetail(d, selected.layerId, feeds[selected.layerId])}
            </span>
          </div>
        </div>
      ) : null}

      <LoadingOverlay state={loaderState} title={d.title} strings={d.loading} />
    </div>
  );
}
