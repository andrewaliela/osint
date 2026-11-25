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

export async function openskyFeed(): Promise<FeedPayload> {
  const clientId = process.env.OPENSKY_CLIENT_ID;
  const clientSecret = process.env.OPENSKY_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    return {
      id: "opensky",
      state: "key_missing",
      source: "OpenSky Network (OAuth client credentials)",
      fetchedAt: new Date().toISOString(),
      reason: "OPENSKY_CLIENT_ID / OPENSKY_CLIENT_SECRET are not configured. No aircraft are simulated.",
      features: collection([]),
    };
  }
  const value = await getCached("opensky:states", 5 * 60_000, async () => {
    let token: { access_token?: string } | undefined;
    let lastError: string | undefined;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const url = "https://auth.opensky-network.org/auth/realms/opensky-network/protocol/openid-connect/token";
        const body = new URLSearchParams({ grant_type: "client_credentials" }).toString();
        const headers = {
          "Content-Type": "application/x-www-form-urlencoded",
          "User-Agent": "OpenSourceIntelFramework/1.0 (+https://andrewaliela.com/osint)",
          ...(attempt === 0
            ? {}
            : { Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString("base64")}` }),
        };
        const payload = attempt === 0
          ? new URLSearchParams({ grant_type: "client_credentials", client_id: clientId, client_secret: clientSecret }).toString()
          : body;
        const tokenResponse = await fetch(url, { method: "POST", headers, body: payload, signal: AbortSignal.timeout(25_000) });
        if (!tokenResponse.ok) throw new Error(`auth status ${tokenResponse.status}`);
        const parsed = (await tokenResponse.json()) as { access_token?: string };
        if (!parsed.access_token) throw new Error("token response invalid");
        token = parsed;
        break;
      } catch (error) {
        lastError = error instanceof Error ? error.message : String(error);
      }
    }
    // If OAuth egress is blocked, fall through to the keyless anonymous tier.
    const authenticated = Boolean(token);
    let data: { time?: number; states?: OpenSkyState[] | null };
    try {
      data = await fetchJson<{ time?: number; states?: OpenSkyState[] | null }>(
        "https://opensky-network.org/api/states/all?extended=1",
        { timeoutMs: 45_000, maxBytes: 32 * 1024 * 1024,
          ...(authenticated ? { headers: { Authorization: `Bearer ${token!.access_token}` } } : {}) },
      );
    } catch {
      // Keycloak egress can be blocked on serverless platforms; the keyless
      // anonymous OpenSky tier still serves real state vectors.
      data = await fetchJson<{ time?: number; states?: OpenSkyState[] | null }>(
        "https://opensky-network.org/api/states/all?extended=1",
        { timeoutMs: 45_000, maxBytes: 32 * 1024 * 1024 },
      );
    }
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

/** Live malicious-URL IOCs. IPs are geolocated with the keyless ipapi.co
 *  service, paced at ~1 req/s; sources without a locatable IP are skipped. */
export async function malwareFeed(): Promise<FeedPayload> {
  const key = process.env.ABUSECH_AUTH_KEY;
  if (!key) {
    return {
      id: "malware", state: "key_missing",
      source: "abuse.ch URLhaus (Auth-Key required)",
      fetchedAt: new Date().toISOString(),
      reason: "ABUSECH_AUTH_KEY is not configured. No IOCs are simulated.",
      features: collection([]),
    };
  }
  const value = await getCached("malware:urlhaus", 30 * 60_000, async () => {
    const data = await fetchJson<Urlhaus>("https://urlhaus-api.abuse.ch/v1/urls/recent/limit/100/", {
      timeoutMs: 30_000, maxBytes: 8 * 1024 * 1024, headers: { "Auth-Key": key },
    });
    const rows = data.urls ?? [];
    const ips = [...new Set(rows.map((row) => String(row.ip ?? "")).filter((ip) => /^\d{1,3}(\.\d{1,3}){3}$/.test(ip)))].slice(0, 30);
    const geo = new Map<string, { lat: number; lng: number; country?: string }>();
    for (const ip of ips) {
      try {
        let lat: number | undefined;
        let lng: number | undefined;
        let country: string | undefined;
        try {
          const response = await fetchJson<{ latitude?: number; longitude?: number; country_name?: string; error?: boolean }>(
            `https://ipapi.co/${ip}/json/`, { timeoutMs: 12_000, maxBytes: 64 * 1024 },
          );
          if (!response.error) { lat = response.latitude; lng = response.longitude; country = response.country_name; }
        } catch { /* try the next resolver */ }
        if (typeof lat !== "number" || typeof lng !== "number") {
          const response = await fetchJson<{ success?: boolean; latitude?: number; longitude?: number; country?: string }>(
            `https://ipwho.is/${ip}`, { timeoutMs: 12_000, maxBytes: 64 * 1024 },
          );
          if (response.success) { lat = response.latitude; lng = response.longitude; country = response.country; }
        }
        if (typeof lat === "number" && typeof lng === "number") geo.set(ip, { lat, lng, country });
      } catch { /* one failed geolocation never blocks the rest */ }
      await new Promise((resolve) => setTimeout(resolve, 1100));
    }
    const features: FeedFeature[] = [];
    for (const [index, row] of rows.entries()) {
      const ip = String(row.ip ?? "");
      const point = geo.get(ip);
      if (!point) continue;
      features.push(pointFeature(
        `urlhaus-${index}`,
        String(row.host ?? row.url ?? `IOC ${index}`).slice(0, 120),
        `abuse.ch URLhaus live malicious URL · threat ${String(row.threat ?? "n/a")} · IP ${ip} · ${point.country ?? "country n/a"} · CC0/research terms`,
        point.lng, point.lat, "malware-ioc",
      ));
    }
    if (!features.length) throw new Error("URLhaus returned no geolocatable IOCs");
    return {
      features: collection(features),
      source: "abuse.ch URLhaus live IOCs (Auth-Key) + ipapi.co geolocation",
      fetchedAt: new Date().toISOString(),
    };
  });
  return payloadFrom("malware", { ...value, state: "live", reason: "IP coordinates resolved at request time; locations are approximate." });
}
