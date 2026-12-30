import { safeError } from "./feed-contract";

/**
 * SSRF-safe upstream fetch for the feed proxies.
 *
 * Only exact allowlisted HTTPS hosts (or the tightly-shaped Radio Browser
 * directory pattern) may be contacted. Redirects are rejected rather than
 * followed, ports must be 443, bodies are size-capped, and every request has
 * an AbortController deadline. Error messages never include a URL or key.
 */

const ALLOWED_HOSTS = new Set([
  "earthquake.usgs.gov",
  "firms.modaps.eosdis.nasa.gov",
  "celestrak.org",
  "db.satnogs.org",
  "ll.thespacedevs.com",
  "api.gdeltproject.org",
  "data.gdeltproject.org",
  "www.cisa.gov",
  "api.tfl.gov.uk",
  "data.austintexas.gov",
  "cwwp2.dot.ca.gov",
  "eonet.gsfc.nasa.gov",
  "services.swpc.noaa.gov",
  "api.tomtom.com",
  "stream.aisstream.io",
  "all.api.radio-browser.info",
  "api.cloudflare.com",
  "nominatim.openstreetmap.org",
  "api.weather.gov",
  "www.gdacs.org",
  "aviationweather.gov",
  "opendata.adsb.fi",
  "davidmegginson.github.io",
  "seismicportal.eu",
  "gbfs.lyft.com",
  "gbfs.bluebikes.com",
  "gbfs.bcycle.com",
  "gbfs.biketownpdx.com",
  "gbfs.cogobikeshare.com",
  "austin.publicbikesystem.net",
  "data.wsdot.wa.gov",
  "api.data.gov.sg",
  "drivebc.ca",
  "opencctv.org",
  "api.rwsverkeersinfo.nl",
  "tie.digitraffic.fi",
  "511on.ca", "traffic.ottawa.ca", "www.livetraffic.com", "www.dgt.es",
  "gagnaveita.vegagerdin.is", "thbapp.thb.gov.tw", "prod-ut.ibi511.com", "mdotjboss.state.mi.us",
  "overpass-api.de", "urlhaus-api.abuse.ch", "threatfox-api.abuse.ch", "api.ransomware.live", "ipapi.co", "ipwho.is",
  "meri.digitraffic.fi",
  "auth.opensky-network.org",
  "opensky-network.org",
  "feodotracker.abuse.ch",
  "api.open-meteo.com",
]);

// Directory-returned Radio Browser peers are allowed only inside this shape.
const ALLOWED_HOST_PATTERNS = [/^[a-z0-9][a-z0-9-]{0,60}\.api\.radio-browser\.info$/];

const USER_AGENT =
  "AndrewAliela-OSINT/1.0 (+https://osint.andrewaliela.com)";

/**
 * Per-host request spacing for public APIs with an explicit 1 req/s limit.
 * adsb.fi's open data terms limit public endpoints to one request per second
 * across the whole client, so aviation, OpenSky fallback and military queries
 * share one queue instead of tripping 429 together.
 */
const HOST_MIN_GAP_MS: Record<string, number> = {
  "opendata.adsb.fi": 1_500,
};
let hostGateTail: Promise<void> = Promise.resolve();
const hostGateLast = new Map<string, number>();

function waitForHostSlot(host: string): Promise<void> {
  const gapMs = HOST_MIN_GAP_MS[host];
  if (!gapMs) return Promise.resolve();
  const run = hostGateTail.then(async () => {
    const elapsed = Date.now() - (hostGateLast.get(host) ?? 0);
    if (elapsed < gapMs) await new Promise((resolve) => setTimeout(resolve, gapMs - elapsed));
    hostGateLast.set(host, Date.now());
  });
  hostGateTail = run.catch(() => undefined);
  return run;
}

export type SafeFetchOptions = {
  timeoutMs?: number;
  maxBytes?: number;
  headers?: Record<string, string>;
  accept?: string;
  /** Allowlisted POST is used only for abuse.ch ThreatFox IOC queries. */
  method?: "GET" | "POST";
  body?: string;
};

function assertAllowed(rawUrl: string): URL {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    throw new Error("malformed upstream URL");
  }
  if (url.protocol !== "https:") throw new Error("only https upstream URLs are allowed");
  if (url.port && url.port !== "443") throw new Error("non-standard upstream port blocked");
  const host = url.hostname.toLowerCase();
  if (!ALLOWED_HOSTS.has(host) && !ALLOWED_HOST_PATTERNS.some((re) => re.test(host))) {
    throw new Error(`upstream host not allowlisted (${host})`);
  }
  // Reject credentials embedded in URLs before any request is made.
  if (url.username || url.password) throw new Error("upstream credentials in URL blocked");
  return url;
}

export function isAllowedHost(rawUrl: string): boolean {
  try {
    assertAllowed(rawUrl);
    return true;
  } catch {
    return false;
  }
}

export async function fetchBytes(url: string, options: SafeFetchOptions = {}): Promise<Uint8Array> {
  const parsed = assertAllowed(url);
  const host = parsed.hostname.toLowerCase();
  const timeoutMs = options.timeoutMs ?? 20_000;
  const maxBytes = options.maxBytes ?? 2 * 1024 * 1024;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    await waitForHostSlot(host);
    const response = await fetch(url, {
      method: options.method ?? "GET",
      ...(options.body !== undefined ? { body: options.body } : {}),
      redirect: "error",
      cache: "no-store",
      signal: controller.signal,
      headers: {
        "User-Agent": USER_AGENT,
        Accept: options.accept ?? "*/*",
        ...options.headers,
      },
    });
    if (!response.ok) {
      // Surface a short, safe upstream error message (never a URL, header or
      // key) so the HUD can explain an auth/entitlement/parameter failure.
      let detail = "";
      try {
        const body = await response.text();
        const parsed = JSON.parse(body.slice(0, 4096)) as {
          errors?: Array<{ code?: unknown; message?: unknown }>;
          message?: unknown;
        };
        const first = parsed.errors?.[0];
        if (first) {
          const code = typeof first.code === "number" ? `${first.code}: ` : "";
          const message = typeof first.message === "string" ? first.message.slice(0, 120) : "";
          detail = `${code}${message}`;
        } else if (typeof parsed.message === "string") {
          detail = parsed.message.slice(0, 120);
        }
      } catch {
        // Non-JSON error bodies stay generic.
      }
      throw new Error(`upstream returned ${response.status}${detail ? ` (${detail.replace(/[()]/g, "")})` : ""}`);
    }
    const declared = Number(response.headers.get("content-length") ?? "0");
    if (Number.isFinite(declared) && declared > maxBytes) {
      throw new Error(`upstream response exceeds ${maxBytes} byte cap`);
    }
    const reader = response.body?.getReader();
    if (!reader) throw new Error("upstream returned an empty body");
    const chunks: Uint8Array[] = [];
    let total = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        throw new Error(`upstream response exceeds ${maxBytes} byte cap`);
      }
      chunks.push(value);
    }
    return Buffer.concat(chunks);
  } catch (error) {
    const message = safeError(error);
    // Host only: query strings may carry API keys and are never logged/returned.
    throw new Error(`${host}: ${message}`);
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchText(url: string, options: SafeFetchOptions = {}): Promise<string> {
  return new TextDecoder().decode(await fetchBytes(url, options));
}

export async function fetchJson<T>(url: string, options: SafeFetchOptions = {}): Promise<T> {
  const text = await fetchText(url, { accept: "application/json", ...options });
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new Error("upstream returned invalid JSON");
  }
}
