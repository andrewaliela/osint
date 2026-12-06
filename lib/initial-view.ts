/**
 * Privacy-safe initial map centre.
 *
 * The globe opens near the visitor when we can do so without prompting: an
 * already-granted geolocation position wins, otherwise the browser timezone
 * gives a coarse region. If either is unavailable or denied, a deterministic
 * distributed fallback is used. No permission prompt is triggered on load and
 * no location is sent anywhere.
 */

export type InitialCenterSource = "geolocation" | "timezone" | "random";

export type InitialCenterInput = {
  timeZone?: string;
  permissionState?: "granted" | "prompt" | "denied" | string;
  position?: { latitude: number; longitude: number } | null;
  random?: () => number;
};

export type InitialCenter = {
  center: [number, number]; // [longitude, latitude]
  source: InitialCenterSource;
};

/** Distributed, valid fallback centres so no single region is always shown. */
export const FALLBACK_CENTERS: ReadonlyArray<readonly [number, number]> = [
  [18, 2],      // Africa
  [90, 25],     // South Asia
  [-90, 25],    // North America
  [-60, -15],   // South America
  [135, -25],   // Oceania
  [15, 50],     // Europe
];

const TIMEZONE_CENTERS: Record<string, readonly [number, number]> = {
  "Africa/Nairobi": [18, 2],
  "Africa/Lagos": [3.38, 6.52],
  "Africa/Johannesburg": [28.05, -26.2],
  "Africa/Cairo": [31.24, 30.04],
  "Europe/London": [-0.13, 51.5],
  "Europe/Berlin": [13.4, 52.5],
  "Asia/Dubai": [55.27, 25.2],
  "Asia/Tokyo": [139.69, 35.68],
  "Asia/Singapore": [103.82, 1.35],
  "America/New_York": [-74.0, 40.7],
  "America/Los_Angeles": [-118.24, 34.05],
  "America/Sao_Paulo": [-46.63, -23.55],
  "Australia/Sydney": [151.21, -33.87],
};

function randomCenter(random: () => number): [number, number] {
  const value = Math.min(Math.max(random(), 0), 0.999999);
  const index = Math.floor(value * FALLBACK_CENTERS.length);
  const [longitude, latitude] = FALLBACK_CENTERS[index];
  return [longitude, latitude];
}

export function resolveInitialCenter(input: InitialCenterInput): InitialCenter {
  if (
    input.permissionState === "granted" &&
    input.position &&
    Number.isFinite(input.position.latitude) &&
    Number.isFinite(input.position.longitude)
  ) {
    return {
      center: [input.position.longitude, input.position.latitude],
      source: "geolocation",
    };
  }

  const timezone = (input.timeZone ?? "").trim();
  if (timezone && input.permissionState !== "denied") {
    const known = TIMEZONE_CENTERS[timezone];
    if (known) return { center: [known[0], known[1]], source: "timezone" };
    // An unknown timezone still narrows to a hemisphere/region without a
    // prompt. Derive a stable coarse centre from the timezone string.
    if (/^Africa\//.test(timezone)) return { center: [18, 2], source: "timezone" };
    if (/^Europe\//.test(timezone)) return { center: [15, 50], source: "timezone" };
    if (/^Asia\//.test(timezone)) return { center: [90, 25], source: "timezone" };
    if (/^America\//.test(timezone)) return { center: [-90, 25], source: "timezone" };
    if (/^(Australia|Pacific)\//.test(timezone)) return { center: [135, -25], source: "timezone" };
  }

  return { center: randomCenter(input.random ?? Math.random), source: "random" };
}

/**
 * Ask the browser for the visitor's own position and return it when granted.
 *
 * The globe opens near the visitor on first paint (timezone-derived, no
 * prompt); this runs once afterwards so a granted position — or an accepted
 * prompt — re-centres the map on the visitor. It resolves to `null` when
 * geolocation is unavailable, denied or times out, leaving the first centre in
 * place. Nothing is stored or sent anywhere.
 */
export function requestVisitorCenter(
  options: { timeoutMs?: number; maximumAgeMs?: number } = {},
): Promise<InitialCenter | null> {
  if (typeof navigator === "undefined" || !navigator.geolocation) {
    return Promise.resolve(null);
  }
  const timeout = options.timeoutMs ?? 8000;
  const maximumAge = options.maximumAgeMs ?? 10 * 60 * 1000;
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
          resolve(null);
          return;
        }
        resolve({ center: [longitude, latitude], source: "geolocation" });
      },
      () => resolve(null),
      { enableHighAccuracy: false, timeout, maximumAge },
    );
  });
}
