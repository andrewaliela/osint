"use client";

/**
 * Interactive OSINT globe. All bundled records are SAMPLE data; the only
 * optional live source is the keyless USGS earthquake feed. No feed requires
 * an API key and no third-party dataset is bundled.
 *
 * MapLibre GL JS is BSD-3-Clause. The dark basemap is CARTO Dark Matter
 * (CARTO basemap + OpenStreetMap contributors); its attribution control stays
 * enabled. The day/night terminator is adapted from OSIRIS (MIT) — see
 * lib/osint-data.ts. Worker self-hosting follows the same OSIRIS pattern.
 */

import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { Feature, Point, Polygon } from "geojson";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { GlobeDictionary } from "@/lib/dictionaries";
import {
  EMPTY_COLLECTION,
  LAYERS,
  LAYER_GROUPS,
  LAYER_IDS,
  SAMPLE_COUNTS,
  SAMPLE_GEOJSON,
  solarTerminator,
  usgsToFeatures,
  type LayerId,
  type OsintProperties,
} from "@/lib/osint-data";

const ONLINE_STYLE_URL = "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json";
const USGS_URL = "https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_day.geojson";

/** Minimal keyless style used when the basemap CDN cannot be reached. */
const OFFLINE_STYLE = {
  version: 8,
  sources: {},
  layers: [{ id: "offline-background", type: "background", paint: { "background-color": "#04040A" } }],
} as unknown as Parameters<maplibregl.Map["setStyle"]>[0];

type BaseStatus = "demo" | "live" | "degraded";

type Entity = {
  id: string;
  category: LayerId;
  name: string;
  detail: string;
  source: "sample" | "usgs";
  lat: number;
  lng: number;
};

type FeedEntry = { time: string; text: string };

const DEFAULT_ACTIVE = Object.fromEntries(LAYER_IDS.map((id) => [id, true])) as Record<LayerId, boolean>;

type GlobeProps = {
  globe: GlobeDictionary;
};

function webglAvailable(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

function StatusChip({ kind, text }: { kind: BaseStatus; text: string }) {
  return <span className={`hud-chip hud-chip--${kind}`}>{text}</span>;
}

function entityFromFeature(feature: Feature<Point, OsintProperties>): Entity | null {
  const p = feature.properties;
  if (!p || !p.id || !p.category) return null;
  const coords = feature.geometry.coordinates;
  if (!Array.isArray(coords) || coords.length < 2) return null;
  return {
    id: p.id,
    category: p.category,
    name: p.name,
    detail: p.detail,
    source: p.source,
    lat: coords[1],
    lng: coords[0],
  };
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
  const liveRef = useRef<Feature<Point, OsintProperties>[]>([]);
  const feedStatusRef = useRef<BaseStatus>("degraded");
  const styleReadyRef = useRef(false);
  const offlineRef = useRef(false);

  const [ready, setReady] = useState(false);
  const [mapUnavailable, setMapUnavailable] = useState(false);
  const [offlineStyle, setOfflineStyle] = useState(false);
  const [projection, setProjection] = useState<"globe" | "mercator">("globe");
  const [activeLayers, setActiveLayers] = useState<Record<LayerId, boolean>>(DEFAULT_ACTIVE);
  const [selected, setSelected] = useState<Entity | null>(null);
  const [liveFeatures, setLiveFeatures] = useState<Feature<Point, OsintProperties>[]>([]);
  const [feedStatus, setFeedStatus] = useState<BaseStatus>("degraded");
  // Deterministic on the server: the real clock starts only after hydration,
  // otherwise the prerendered second and the browser's second differ and React
  // reports a hydration mismatch (#418).
  const [zulu, setZulu] = useState("");
  const [feed, setFeed] = useState<FeedEntry[]>([]);

  useEffect(() => {
    dictionaryRef.current = globe;
  }, [globe]);
  useEffect(() => {
    projectionRef.current = projection;
  }, [projection]);
  useEffect(() => {
    activeRef.current = activeLayers;
  }, [activeLayers]);
  useEffect(() => {
    selectedRef.current = selected;
  }, [selected]);
  useEffect(() => {
    liveRef.current = liveFeatures;
  }, [liveFeatures]);
  useEffect(() => {
    feedStatusRef.current = feedStatus;
  }, [feedStatus]);

  const pushFeed = useCallback((text: string) => {
    setFeed((entries) => [{ time: new Date().toISOString().slice(11, 19), text }, ...entries].slice(0, 3));
  }, []);

  const entities = useMemo(() => {
    const index = new Map<string, Entity>();
    for (const layer of LAYERS) {
      for (const feature of SAMPLE_GEOJSON[layer.id].features) {
        if (feature.geometry.type === "Point") {
          const entity = entityFromFeature(feature as Feature<Point, OsintProperties>);
          if (entity) index.set(entity.id, entity);
        }
      }
    }
    for (const feature of liveFeatures) {
      const entity = entityFromFeature(feature);
      if (entity) index.set(entity.id, entity);
    }
    return index;
  }, [liveFeatures]);

  useEffect(() => {
    entitiesRef.current = entities;
  }, [entities]);

  const counts = useMemo(
    () => ({ ...SAMPLE_COUNTS, seismicLive: liveFeatures.length }) as Record<LayerId, number>,
    [liveFeatures],
  );

  const visibleTotal = useMemo(
    () => LAYER_IDS.reduce((sum, id) => sum + (activeLayers[id] ? counts[id] : 0), 0),
    [activeLayers, counts],
  );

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

  const applyFeedData = useCallback((map: maplibregl.Map, features: Feature<Point, OsintProperties>[]) => {
    try {
      const source = map.getSource("seismicLive") as maplibregl.GeoJSONSource | undefined;
      if (source) source.setData({ type: "FeatureCollection", features } as never);
    } catch {
      // Source not installed yet; the style-ready handler reapplies it.
    }
  }, []);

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
        target.addSource(layer.id, { type: "geojson", data: SAMPLE_GEOJSON[layer.id] as never });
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
          const entity = entitiesRef.current.get(props.id);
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
          const root = document.createElement("div");
          root.className = "osint-popup-content";
          const heading = document.createElement("p");
          heading.className = "osint-popup-heading";
          heading.textContent = d.layerNames[entity.category];
          const title = document.createElement("p");
          title.className = "osint-popup-title";
          title.textContent = entity.name;
          const detail = document.createElement("p");
          detail.className = "osint-popup-detail";
          detail.textContent = entity.detail;
          const chip = document.createElement("p");
          const liveState = feedStatusRef.current;
          chip.className = `hud-chip hud-chip--${entity.source === "usgs" ? (liveState === "live" ? "live" : "degraded") : "demo"}`;
          chip.textContent = entity.source === "usgs"
            ? liveState === "live" ? d.status.live : d.status.degraded
            : d.status.demo;
          root.append(heading, title, detail, chip);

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

          pushFeed(`${d.layerNames[entity.category]} · ${entity.name}`);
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
        applyFeedData(map, liveRef.current);
        // The style is ready now, so projection changes are safe here. The
        // globe is the default view; the tool rail can switch to mercator.
        const requested = projectionRef.current;
        if (map.getProjection()?.type !== requested) map.setProjection({ type: requested });
      } catch {
        setMapUnavailable(true);
        return;
      }
      setReady(true);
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
      map.remove();
    };
  }, [applyFeedData, applyVisibility, pushFeed]);

  // Live USGS feed: best effort, keyless, 5s timeout, last-good fallback.
  useEffect(() => {
    let cancelled = false;
    let lastGood: Feature<Point, OsintProperties>[] = [];

    async function load() {
      const controller = new AbortController();
      const timer = window.setTimeout(() => controller.abort(), 5_000);
      try {
        const response = await fetch(USGS_URL, { signal: controller.signal, cache: "no-store" });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const features = usgsToFeatures(await response.json());
        if (cancelled) return;
        lastGood = features;
        setLiveFeatures(features);
        setFeedStatus("live");
        const map = mapRef.current;
        if (map) applyFeedData(map, features);
      } catch {
        if (cancelled) return;
        setLiveFeatures(lastGood);
        setFeedStatus("degraded");
        const map = mapRef.current;
        if (map) applyFeedData(map, lastGood);
      } finally {
        window.clearTimeout(timer);
      }
    }

    void load();
    const refresh = window.setInterval(() => void load(), 600_000);
    return () => {
      cancelled = true;
      window.clearInterval(refresh);
    };
  }, [applyFeedData]);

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

  return (
    <div className="osint-globe relative h-full w-full overflow-hidden bg-[#04040A]">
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
        <div className="absolute inset-0 z-20 flex items-center justify-center p-6">
          <p className="glass-panel hud-mono max-w-md p-6 text-center text-sm text-slate-300">{d.mapUnavailable}</p>
        </div>
      ) : null}

      {/* Top status bar: one row at every width. Tighter type on small screens
          keeps the brand, badge, clock, count and live chip wrap-free. */}
      <div className="glass-panel hud-mono pointer-events-none absolute inset-x-3 top-3 z-20 flex flex-nowrap items-center justify-between gap-2 whitespace-nowrap px-3 py-2 text-[9px] text-slate-300 sm:inset-x-6 sm:gap-4 sm:px-4 sm:text-[10px] sm:tracking-[0.14em]">
        <span className="flex shrink-0 items-center gap-2 sm:gap-3">
          <span className="font-semibold text-cyan-300">RAVEN / OSINT</span>
          <StatusChip kind="demo" text={d.sampleBadge} />
        </span>
        <span className="flex shrink-0 items-center gap-2 sm:gap-4">
          <span>{d.zulu} {zulu || "--:--:--"}</span>
          <span>{visibleTotal} {d.entities}</span>
          <StatusChip kind={offlineStyle ? "degraded" : feedStatus} text={offlineStyle ? d.status.degraded : feedStatus === "live" ? d.status.live : d.status.demo} />
        </span>
      </div>

      {/* Left rail: one cohesive column bounded between the status bar and the
          map edge. The layer list scrolls subtly inside its own flex space and
          the intel feed sits directly beneath it with a clear gap. */}
      <div className="pointer-events-none absolute bottom-3 left-3 top-14 z-10 flex w-52 flex-col gap-2 sm:bottom-6 sm:left-6 sm:top-16 sm:w-64">
        <aside aria-label={d.layerPanelTitle} className="glass-panel pointer-events-auto flex min-h-0 flex-1 flex-col p-3">
          <p className="hud-mono mb-2 shrink-0 text-[10px] uppercase tracking-[0.2em] text-cyan-300">{d.layerPanelTitle}</p>
          <div className="osint-layer-scroll -mr-1 min-h-0 flex-1 overflow-y-auto pr-1">
            {LAYER_GROUPS.map((group) => (
              <div key={group} className="mb-3">
                <p className="hud-mono mb-1 text-[9px] uppercase tracking-[0.18em] text-slate-500">{d.layerGroups[group]}</p>
                <ul className="space-y-1">
                  {LAYERS.filter((layer) => layer.group === group).map((layer) => {
                    const state: BaseStatus = layer.source === "sample" ? "demo" : feedStatus;
                    return (
                      <li key={layer.id}>
                        <label className="flex cursor-pointer items-center gap-2 rounded-md px-1 py-1 text-[11px] text-slate-300 hover:bg-white/5">
                          <input
                            type="checkbox"
                            checked={activeLayers[layer.id]}
                            onChange={() => toggleLayer(layer.id)}
                            className="h-3 w-3 accent-cyan-400"
                          />
                          <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: layer.color }} aria-hidden="true" />
                          <span className="min-w-0 flex-1 truncate">{d.layerNames[layer.id]}</span>
                          <span className="hud-mono text-[9px] text-slate-500">{counts[layer.id]}</span>
                          <StatusChip kind={state} text={d.status[state]} />
                        </label>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        </aside>

        {/* Intel feed */}
        <div className="glass-panel pointer-events-auto shrink-0 p-3">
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
        </div>
      </div>

      {/* Tool rail: vertically centred and height-capped so it clears both
          markers near the top and the attribution at the bottom. */}
      <div className="glass-panel absolute right-3 top-1/2 z-10 flex max-h-[calc(100%-9rem)] -translate-y-1/2 flex-col gap-1 overflow-y-auto p-1 sm:right-6">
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
        <div className="glass-panel absolute right-3 bottom-24 z-20 w-56 p-3 sm:right-6 sm:w-72">
          <div className="flex items-start justify-between gap-2">
            <p className="hud-mono text-[9px] uppercase tracking-[0.18em] text-amber-300">{d.selectionTitle}</p>
            <button type="button" onClick={clearSelection} aria-label={d.close} className="text-xs text-slate-400 hover:text-white">✕</button>
          </div>
          <p className="mt-2 text-sm font-semibold text-white">{selected.name}</p>
          <p className="mt-1 text-[11px] leading-5 text-slate-300">{selected.detail}</p>
          <p className="hud-mono mt-2 text-[9px] text-slate-500">{d.layerNames[selected.category]}</p>
        </div>
      ) : null}

      {!ready && !mapUnavailable ? (
        <p className="hud-mono pointer-events-none absolute bottom-5 right-3 z-10 max-w-[9rem] text-right text-[10px] uppercase tracking-[0.2em] text-slate-400 sm:bottom-8 sm:left-1/2 sm:right-auto sm:max-w-none sm:-translate-x-1/2 sm:text-center">
          {d.title}
        </p>
      ) : null}
    </div>
  );
}
