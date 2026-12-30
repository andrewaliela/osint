import {
  Activity, Anchor, Box, Building, Building2, Camera as CameraIcon, Castle, CloudLightning,
  Compass, Crosshair, Factory, FileText, Flame, FlaskConical, Globe2, GraduationCap,
  HeartPulse, LocateFixed, MapPin, MapPinned, Milestone, Mountain, Newspaper, Orbit,
  Plane, Radar, Radio, RadioTower, Satellite as SatelliteIcon, Send, Server, Shield,
  ShieldAlert, Ship, Siren, Swords, Telescope, TriangleAlert, Video, Waves, Wind, Zap,
  type LucideIcon,
} from "lucide-react";
import type { LayerId } from "./osint-data";

/**
 * Single source of truth for the glyph drawn in the legend and rasterised into
 * the MapLibre marker sprite for every layer and sub-layer.
 *
 * Parent glyphs are shared where a source family is the same phenomenon
 * (aviation / OpenSky -> Plane, weather / openMeteo -> CloudLightning,
 * cyber / Feodo -> ShieldAlert). Sub-layer glyphs are genuinely unique across
 * all 28 sub-layers and distinct from every parent glyph, so a user can tell
 * an airport (structure) from an aircraft, a radar track, or a military jet
 * both in the panel and on the globe.
 */
export const LAYER_ICONS: Record<LayerId, LucideIcon> = {
  aviation: Plane,
  maritime: Ship,
  satellites: SatelliteIcon,
  cctv: CameraIcon,
  seismic: Activity,
  fires: Flame,
  cyber: ShieldAlert,
  news: Newspaper,
  conflict: Crosshair,
  weather: CloudLightning,
  radio: Radio,
  infrastructure: Building2,
  regions: Globe2,
  opensky: Plane,
  feodo: ShieldAlert,
  openMeteo: CloudLightning,
  osmPois: MapPin,
};

/**
 * Distinct colour per sub-layer so different data families do not collapse
 * into one blue/cyan mass on the globe. The 28 sub-layer colours are unique;
 * satellite legend colours match the 3D satellite category palette.
 */
export const SUB_LAYER_COLORS: Record<string, string> = {
  "sat-comms": "#00E676",
  "sat-military": "#FF5252",
  "sat-navigation": "#FFC93C",
  "sat-earth": "#29B6F6",
  "sat-science": "#CE93D8",
  "sat-other": "#90A4AE",
  "cctv-feeds": "#00C853",
  "cctv-locations": "#64DD17",
  "av-live": "#00E5FF",
  "av-military": "#FF5E7A",
  "av-airports": "#FFB300",
  "wx-events": "#FFD54F",
  "wx-alerts": "#EF5350",
  "wx-metar": "#009688",
  "wx-pirep": "#AB47BC",
  "wx-hazard": "#FF7043",
  "news-reports": "#FFD740",
  "news-geo": "#FFAB00",
  "infra-datacenter": "#607D8B",
  "infra-dam": "#00B0FF",
  "reg-land": "#26A69A",
  "reg-marine": "#3F51B5",
  "reg-city": "#EC407A",
  "osm-hospital": "#FF4081",
  "osm-education": "#42A5F5",
  "osm-power": "#FFEE58",
  "osm-industrial": "#B0BEC5",
  "osm-other": "#9CCC65",
};

export const SUB_LAYER_ICONS: Record<string, LucideIcon> = {
  "sat-comms": RadioTower,
  "sat-military": Shield,
  "sat-navigation": Compass,
  "sat-earth": Telescope,
  "sat-science": FlaskConical,
  "sat-other": Box,
  "cctv-feeds": Video,
  "cctv-locations": MapPinned,
  "av-live": Radar,
  "av-military": Swords,
  "av-airports": Building,
  "wx-events": Orbit,
  "wx-alerts": TriangleAlert,
  "wx-metar": Wind,
  "wx-pirep": Send,
  "wx-hazard": Siren,
  "news-reports": FileText,
  "news-geo": LocateFixed,
  "infra-datacenter": Server,
  "infra-dam": Waves,
  "reg-land": Mountain,
  "reg-marine": Anchor,
  "reg-city": Castle,
  "osm-hospital": HeartPulse,
  "osm-education": GraduationCap,
  "osm-power": Zap,
  "osm-industrial": Factory,
  "osm-other": Milestone,
};
