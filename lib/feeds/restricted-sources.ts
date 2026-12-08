import { getCached } from "../feed-cache";
import { collection, pointFeature, type FeedFeature, type FeedPayload } from "../feed-contract";
import { fetchJson } from "../feed-http";
import { payloadFrom } from "../feed-contract";
import { centroidFor } from "./net-outages";

/**
 * Sources that were previously licence-gated but are now included because
 * this project is explicitly non-commercial and free. Every feature names its
 * provider and licence. No credential is ever logged or returned.
 */

type OpenSkyState = unknown[];

/** ADS-B windows used only when the OpenSky network is unreachable. */
const ADSB_SAMPLE_CENTRES: ReadonlyArray<readonly [number, number]> = [
  [51.5, -0.1], [40.7, -74.0], [33.9, -84.4], [37.8, -122.4],
  [49.0, 2.5], [52.5, 13.4], [41.0, 28.9], [55.7, 37.6],
  [25.2, 55.3], [19.1, 72.9], [1.35, 103.8], [22.3, 114.2],
  [35.7, 139.7], [-33.9, 151.2], [-26.2, 28.0], [6.5, 3.4],
  [-1.3, 36.8], [19.4, -99.1], [-23.5, -46.6], [30.0, 31.2],
];
const ADSB_RADIUS_NM = 250;
const ADSB_MAX = 4000;
const ADSB_SOURCE = "adsb.lol community ADS-B network (ODbL, data © ADS-B contributors)";

type AdsbAircraft = { hex?: string; flight?: string; lat?: number; lon?: number; alt_baro?: number | string; gs?: number; track?: number };
type AdsbResponse = { ac?: AdsbAircraft[] };

/**
 * OpenSky is unreachable from datacenter egress (connection attempts time out
 * from AWS and Vercel alike), so a live aircraft layer cannot depend on it.
 * After a failed attempt the layer serves a real global ADS-B sample from the
 * keyless adsb.lol network for a while instead of timing out on every request.
 */
let openSkyUnreachableUntil = 0;
const OPENSKY_RETRY_MS = 30 * 60_000;

async function adsbSample(): Promise<{ features: FeedFeature[]; windows: number }> {
  const results = await Promise.allSettled(
    ADSB_SAMPLE_CENTRES.map(([lat, lng]) =>
      fetchJson<AdsbResponse>(`https://api.adsb.lol/v2/lat/${lat}/lon/${lng}/dist/${ADSB_RADIUS_NM}`, {
        timeoutMs: 20_000,
        maxBytes: 4 * 1024 * 1024,
      }),
    ),
  );
  const features: FeedFeature[] = [];
  const seen = new Set<string>();
  let windows = 0;
  for (const result of results) {
    if (result.status !== "fulfilled") continue;
    windows += 1;
    for (const aircraft of result.value.ac ?? []) {
      const lat = Number(aircraft.lat);
      const lng = Number(aircraft.lon);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
      if (Math.abs(lat) > 90 || Math.abs(lng) > 180) continue;
      const icao = String(aircraft.hex ?? "").toUpperCase();
      if (!icao || seen.has(icao)) continue;
      seen.add(icao);
      const callsign = String(aircraft.flight ?? "").trim();
      const altitude = Number(aircraft.alt_baro);
      const speed = Number(aircraft.gs);
      const parts = [callsign || icao];
      if (Number.isFinite(altitude)) parts.push(`${altitude.toFixed(0)} ft`);
      if (Number.isFinite(speed)) parts.push(`${speed.toFixed(0)} kt`);
      features.push(pointFeature(
        `opensky-${icao}`,
        callsign || icao,
        `ADS-B position · ${parts.join(" · ")} · adsb.lol (ODbL)`,
        lng,
        lat,
        "opensky-aircraft",
      ));
      if (features.length >= ADSB_MAX) break;
    }
    if (features.length >= ADSB_MAX) break;
  }
  return { features, windows };
}

export async function openskyFeed(): Promise<FeedPayload> {
  const clientId = process.env.OPENSKY_CLIENT_ID ?? "";
  const clientSecret = process.env.OPENSKY_CLIENT_SECRET ?? "";
  // OpenSky's terms grant non-profit research and education use only. Use of
  // the REST API in a live product or service, and redistribution of its data,
  // require a written licence. The state-vector path is therefore off unless a
  // deployment explicitly holds that agreement; the keyless adsb.lol network
  // (ODbL) supplies the live aircraft layer otherwise.
  const licensed = process.env.OPENSKY_LICENSED === "1";
  const configured = licensed && Boolean(clientId && clientSecret);
  const value = await getCached("opensky:states", 5 * 60_000, async () => {
    if (configured && Date.now() >= openSkyUnreachableUntil) {
      let token: { access_token?: string } | undefined;
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const url = "https://auth.opensky-network.org/auth/realms/opensky-network/protocol/openid-connect/token";
          const body = new URLSearchParams({ grant_type: "client_credentials" }).toString();
          const headers = {
            "Content-Type": "application/x-www-form-urlencoded",
            "User-Agent": "OSINT-FRAMEWORK/1.0 (+https://osint.andrewaliela.com)",
            ...(attempt === 0
              ? {}
              : { Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString("base64")}` }),
          };
          const payload = attempt === 0
            ? new URLSearchParams({ grant_type: "client_credentials", client_id: clientId, client_secret: clientSecret }).toString()
            : body;
          const tokenResponse = await fetch(url, { method: "POST", headers, body: payload, signal: AbortSignal.timeout(8_000) });
          if (!tokenResponse.ok) throw new Error(`auth status ${tokenResponse.status}`);
          const parsed = (await tokenResponse.json()) as { access_token?: string };
          if (!parsed.access_token) throw new Error("token response invalid");
          token = parsed;
          break;
        } catch (error) {
          // A network-level failure is not fixed by changing the auth form.
          if (error instanceof TypeError) break;
        }
      }
      const authenticated = Boolean(token);
      try {
        const data = await fetchJson<{ time?: number; states?: OpenSkyState[] | null }>(
          "https://opensky-network.org/api/states/all?extended=1",
          {
            timeoutMs: 12_000,
            maxBytes: 32 * 1024 * 1024,
            ...(authenticated ? { headers: { Authorization: `Bearer ${token!.access_token}` } } : {}),
          },
        );
        const features: FeedFeature[] = [];
        for (const state of data.states ?? []) {
          const lng = Number(state[5]);
          const lat = Number(state[6]);
          if (!Number.isFinite(lng) || !Number.isFinite(lat)) continue;
          const icao = String(state[0] ?? "unknown");
          features.push(pointFeature(
            `opensky-${icao}`,
            String(state[1] || icao).trim() || icao,
            `OpenSky live state vector · ${String(state[2] ?? "origin n/a")} · ${Number(state[7] ?? 0).toFixed(0)} m · NonCommercial research licence`,
            lng,
            lat,
            "opensky-aircraft",
          ));
        }
        if (!features.length) throw new Error("OpenSky returned no positioned state vectors");
        return {
          features: collection(features),
          source: "OpenSky Network OAuth state vectors (research use)",
          fetchedAt: new Date().toISOString(),
        };
      } catch {
        // Network-level failure: remember it and use the keyless ADS-B sample.
        openSkyUnreachableUntil = Date.now() + OPENSKY_RETRY_MS;
      }
    }

    const sample = await adsbSample();
    if (!sample.features.length) throw new Error("ADS-B sample returned no positioned aircraft");
    const why = configured
      ? "OpenSky Network is unreachable from this host's network"
      : licensed
        ? "OpenSky credentials are not configured for this deployment"
        : "OpenSky is not licensed for public operational use here; using the keyless adsb.lol ADS-B network (ODbL)";
    return {
      features: collection(sample.features),
      source: ADSB_SOURCE,
      fetchedAt: new Date().toISOString(),
      reason: `${why}; showing a live global ADS-B sample (${sample.features.length} aircraft across ${sample.windows} regional windows).`,
    };
  });
  return payloadFrom("opensky", { ...value, state: "live" });
}

export async function feodoFeed(): Promise<FeedPayload> {
  const value = await getCached("feodo:c2", 30 * 60_000, async () => {
    const rows = await fetchJson<Array<{ ip_address?: string; malware?: string; country?: string; status?: string; as_name?: string }>>(
      "https://feodotracker.abuse.ch/downloads/ipblocklist.json",
      { timeoutMs: 25_000, maxBytes: 4 * 1024 * 1024 },
    );
    const features: FeedFeature[] = [];
    for (const row of rows) {
      const code = typeof row.country === "string" ? row.country.toUpperCase() : "";
      const centroid = centroidFor(code);
      if (!centroid) continue;
      features.push(pointFeature(
        `feodo-${String(row.ip_address ?? features.length)}`,
        `${row.malware ?? "botnet"} C2 · ${code}`,
        `abuse.ch Feodo Tracker C2 · IP ${String(row.ip_address ?? "n/a")} · ${String(row.status ?? "status n/a")} · mapped at country centroid, not the IP location · CC0`,
        centroid[0],
        centroid[1],
        "c2-server",
      ));
    }
    if (!features.length) throw new Error("Feodo Tracker returned no mappable C2 records");
    return {
      features: collection(features),
      source: "abuse.ch Feodo Tracker C2 blocklist (CC0)",
      fetchedAt: new Date().toISOString(),
    };
  });
  return payloadFrom("feodo", { ...value, state: "live", reason: "Country centroid display; IP coordinates are not published by the source." });
}

const WEATHER_CITIES: Array<[string, number, number]> = [
  ["Nairobi", -1.29, 36.82], ["Lagos", 6.52, 3.38], ["Cairo", 30.04, 31.24],
  ["Johannesburg", -26.2, 28.05], ["Kinshasa", -4.44, 15.27], ["Khartoum", 15.5, 32.56],
  ["London", 51.51, -0.13], ["Paris", 48.86, 2.35], ["Berlin", 52.52, 13.41],
  ["New York", 40.71, -74.01], ["São Paulo", -23.55, -46.63], ["Tokyo", 35.68, 139.69],
  ["Mumbai", 19.08, 72.88], ["Sydney", -33.87, 151.21], ["Dubai", 25.2, 55.27],
  ["Moscow", 55.76, 37.62], ["Mexico City", 19.43, -99.13], ["Toronto", 43.65, -79.38],
  ["Singapore", 1.35, 103.82], ["Reykjavik", 64.15, -21.94],
];

export async function openMeteoFeed(): Promise<FeedPayload> {
  const value = await getCached("open-meteo:cities", 15 * 60_000, async () => {
    const features: FeedFeature[] = [];
    for (const [name, lat, lng] of WEATHER_CITIES) {
      try {
        const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&timezone=UTC`;
        const data = await fetchJson<{ current?: Record<string, unknown> }>(url, { timeoutMs: 15_000, maxBytes: 256 * 1024 });
        const current = data.current ?? {};
        const detail = `Open-Meteo current conditions · ${Number(current.temperature_2m ?? 0).toFixed(1)}°C · wind ${Number(current.wind_speed_10m ?? 0).toFixed(1)} km/h · humidity ${String(current.relative_humidity_2m ?? "n/a")}% · CC BY 4.0 non-commercial`;
        features.push(pointFeature(`open-meteo-${name}`, `${name} · weather`, detail, lng, lat, "current-weather"));
      } catch {
        // A single failed city never removes the others.
      }
    }
    if (!features.length) throw new Error("Open-Meteo returned no usable city conditions");
    return {
      features: collection(features),
      source: "Open-Meteo current conditions (CC BY 4.0, non-commercial)",
      fetchedAt: new Date().toISOString(),
    };
  });
  return payloadFrom("openMeteo", { ...value, state: "live" });
}

type Urlhaus = {
  urls?: Array<{ url?: string; host?: string; ip?: string; threat?: string; date_added?: string }>;
};

/** Live malicious indicators from URLhaus, with ThreatFox IP IOCs as a
 *  fallback when a batch carries no IP hosts. A bounded sample is geolocated
 *  through the keyless ipapi.co/ipwho.is resolvers; nothing is invented. */
export async function malwareFeed(): Promise<FeedPayload> {
  const key = process.env.ABUSECH_AUTH_KEY;
  if (!key) {
    return {
      id: "malware", state: "key_missing",
      source: "abuse.ch URLhaus + ThreatFox (Auth-Key required)",
      fetchedAt: new Date().toISOString(),
      reason: "ABUSECH_AUTH_KEY is not configured. No IOCs are simulated.",
      features: collection([]),
    };
  }
  const value = await getCached("malware:urlhaus", 30 * 60_000, async () => {
    const ipPattern = /^\d{1,3}(?:\.\d{1,3}){3}$/;
    const candidates: Array<{ ip: string; label: string; provider: string }> = [];

    try {
      const data = await fetchJson<Urlhaus>("https://urlhaus-api.abuse.ch/v1/urls/recent/limit/100/", {
        timeoutMs: 30_000, maxBytes: 8 * 1024 * 1024, headers: { "Auth-Key": key },
      });
      for (const row of data.urls ?? []) {
        const host = String(row.host ?? "");
        if (!ipPattern.test(host)) continue;
        candidates.push({ ip: host, label: String(row.threat ?? "URLhaus IOC"), provider: "URLhaus" });
      }
    } catch {
      // ThreatFox below can still supply IP indicators.
    }

    if (candidates.length === 0) {
      try {
        const body = JSON.stringify({ query: "get_iocs", days: 1 });
        const data = await fetchJson<{ data?: Array<{ ioc?: unknown; ioc_type?: unknown; malware_printable?: unknown }> }>(
          "https://threatfox-api.abuse.ch/api/v1/",
          {
            timeoutMs: 30_000, maxBytes: 8 * 1024 * 1024,
            method: "POST", body,
            headers: { "Auth-Key": key, "Content-Type": "application/json" },
          },
        );
        for (const row of data.data ?? []) {
          const ioc = String(row.ioc ?? "");
          const ip = ioc.split(":")[0];
          if (!ipPattern.test(ip)) continue;
          candidates.push({
            ip,
            label: `${String(row.malware_printable ?? "malware")} IOC`,
            provider: "ThreatFox",
          });
        }
      } catch {
        // No indicator source was reachable; reported honestly below.
      }
    }

    const unique = new Map<string, { ip: string; label: string; provider: string }>();
    for (const row of candidates) if (!unique.has(row.ip)) unique.set(row.ip, row);

    // Geolocation is rate-limited by the free resolvers, so a bounded sample of
    // real indicators is resolved per refresh rather than the whole feed.
    const sample = [...unique.values()].slice(0, 8);
    const features: FeedFeature[] = [];
    for (const row of sample) {
      try {
        let lat: number | undefined;
        let lng: number | undefined;
        let country: string | undefined;
        try {
          const response = await fetchJson<{ latitude?: number; longitude?: number; country_name?: string; error?: boolean }>(
            `https://ipapi.co/${row.ip}/json/`, { timeoutMs: 10_000, maxBytes: 64 * 1024 },
          );
          if (!response.error) { lat = response.latitude; lng = response.longitude; country = response.country_name; }
        } catch { /* try the next resolver */ }
        if (typeof lat !== "number" || typeof lng !== "number") {
          const response = await fetchJson<{ success?: boolean; latitude?: number; longitude?: number; country?: string }>(
            `https://ipwho.is/${row.ip}`, { timeoutMs: 10_000, maxBytes: 64 * 1024 },
          );
          if (response.success) { lat = response.latitude; lng = response.longitude; country = response.country; }
        }
        if (typeof lat !== "number" || typeof lng !== "number") continue;
        features.push(pointFeature(
          `malware-${row.ip}`,
          `${row.label} · ${row.ip}`,
          `abuse.ch ${row.provider} live malicious indicator · IP ${row.ip} · ${country ?? "country n/a"} · geolocated at the resolver's approximate position · CC0/research terms`,
          lng, lat, "malware-ioc",
        ));
      } catch {
        // One failed geolocation never blocks the rest.
      }
      await new Promise((resolve) => setTimeout(resolve, 900));
    }

    const source = "abuse.ch URLhaus + ThreatFox live IOCs (Auth-Key) + ipapi.co/ipwho.is geolocation";
    if (!features.length) {
      return {
        features: collection([]),
        source,
        fetchedAt: new Date().toISOString(),
        state: "degraded" as const,
        reason: `${unique.size} live indicators were published in this window but none could be geolocated; no locations are invented.`,
      };
    }
    return {
      features: collection(features),
      source,
      fetchedAt: new Date().toISOString(),
      state: "live" as const,
      reason: `Showing ${features.length} of ${unique.size} live IP indicators resolved to approximate coordinates.`,
    };
  });
  return payloadFrom("malware", value);
}
