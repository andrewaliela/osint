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
  "api.adsb.lol",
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
]);

// Directory-returned Radio Browser peers are allowed only inside this shape.
const ALLOWED_HOST_PATTERNS = [/^[a-z0-9][a-z0-9-]{0,60}\.api\.radio-browser\.info$/];

const USER_AGENT =
  "Raven-OSINT-Website/1.0 (+https://raven-innovations-ltd.com; public OSINT feed proxy; contact: ops@raven-innovations-ltd.com)";

export type SafeFetchOptions = {
  timeoutMs?: number;
  maxBytes?: number;
  headers?: Record<string, string>;
  accept?: string;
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
    const response = await fetch(url, {
      method: "GET",
      redirect: "error",
      cache: "no-store",
      signal: controller.signal,
      headers: {
        "User-Agent": USER_AGENT,
        Accept: options.accept ?? "*/*",
        ...options.headers,
      },
    });
    if (!response.ok) throw new Error(`upstream returned ${response.status}`);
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
