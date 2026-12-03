import { unzipSync } from "fflate";
import { getCached } from "../feed-cache";
import { numeric, validLngLat, type FeedState } from "../feed-contract";
import { fetchBytes, fetchText } from "../feed-http";
import { MAX_BACKSTEP_SLOTS, shiftExportSlots } from "./gdelt-slots";

/**
 * Latest GDELT 2.0 events export, shared by the news and conflict feeds.
 *
 * lastupdate.txt lines are: <filesize> <md5> <https URL>. The filename is
 * taken from the URL, never from a client-supplied value, then rebuilt as an
 * allowlisted https://data.gdeltproject.org/gdeltv2/... path.
 */
const MANIFEST_URL = "https://data.gdeltproject.org/gdeltv2/lastupdate.txt";
const PREVIOUS_MANIFEST_URL = "https://data.gdeltproject.org/gdeltv2/lastupdate2.txt";
const TTL_MS = 15 * 60_000;
/** Total wall-clock budget for probing recent export slots. */
const PROBE_BUDGET_MS = 20_000;

export type GdeltEvent = {
  quadClass: number;
  lat: number;
  lng: number;
  fullName: string;
  eventCode: string;
  numArticles: number;
  numMentions: number;
  date: string;
  goldstein: number | null;
  sourceUrl: string;
};

export type GdeltExport = {
  events: GdeltEvent[];
  filename: string;
  fetchedAt: string;
};

export async function latestGdeltEvents(): Promise<GdeltExport & { state: FeedState; reason?: string }> {
  const cached = await getCached("gdelt:events", TTL_MS, async (): Promise<GdeltExport> => {
    const manifest = await fetchText(MANIFEST_URL, { timeoutMs: 25_000, maxBytes: 64 * 1024 });
    let filename = "";
    for (const line of manifest.split(/\r?\n/)) {
      const fields = line.trim().split(/\s+/);
      const url = fields[2];
      if (!url) continue;
      const match = url.match(/(\d{14}\.export\.CSV\.zip)$/);
      if (match) {
        filename = match[1];
        break;
      }
    }
    if (!filename) throw new Error("GDELT manifest contained no export CSV ZIP entry");

    // Candidate order: the advertised slot, the previous manifest's slot, then
    // a bounded staircase backwards. Edge caches that have not yet received the
    // newest slot get a recent real export instead of a hard failure.
    const candidates: string[] = [filename];
    try {
      const previousManifest = await fetchText(PREVIOUS_MANIFEST_URL, { timeoutMs: 15_000, maxBytes: 64 * 1024 });
      const previous = previousManifest.match(/(\d{14}\.export\.CSV\.zip)/)?.[1];
      if (previous && !candidates.includes(previous)) candidates.push(previous);
    } catch {
      // lastupdate2.txt is itself sometimes 404 during publication; keep going.
    }
    for (let slot = 1; slot <= MAX_BACKSTEP_SLOTS; slot += 1) {
      const back = shiftExportSlots(filename, slot);
      if (back && !candidates.includes(back)) candidates.push(back);
    }

    const deadline = Date.now() + PROBE_BUDGET_MS;
    let zip: Uint8Array | null = null;
    for (const candidate of candidates) {
      if (Date.now() > deadline) break;
      try {
        zip = await fetchBytes(`https://data.gdeltproject.org/gdeltv2/${candidate}`, {
          timeoutMs: 20_000,
          maxBytes: 48 * 1024 * 1024,
          accept: "application/zip",
        });
        filename = candidate;
        break;
      } catch {
        // Try the next recent slot; failure reasons never reach the client.
      }
    }
    if (!zip) throw new Error("GDELT exported no retrievable file in the recent window");
    const unzipped = unzipSync(zip);
    const entry = Object.keys(unzipped)[0];
    if (!entry) throw new Error("GDELT export ZIP was empty");
    const csv = new TextDecoder().decode(unzipped[entry]);

    const events: GdeltEvent[] = [];
    for (const line of csv.split("\n")) {
      if (!line) continue;
      const row = line.split("\t");
      // Zero-based GDELT 2.0 event columns (61 fields, no header row).
      const quadClass = numeric(row[29]);
      const lat = numeric(row[56]); // ActionGeo_Lat
      const lng = numeric(row[57]); // ActionGeo_Long
      if (quadClass === null || lat === null || lng === null || !validLngLat(lng, lat)) continue;
      events.push({
        quadClass,
        lat,
        lng,
        fullName: row[52] || `${lat.toFixed(3)},${lng.toFixed(3)}`,
        eventCode: row[26] || "n/a",
        numArticles: numeric(row[34]) ?? 0,
        numMentions: numeric(row[32]) ?? 0,
        date: row[1] || "date n/a",
        goldstein: numeric(row[30]),
        sourceUrl: row[60] || "",
      });
    }
    if (events.length === 0) throw new Error("GDELT export contained no geolocated events");
    return { events, filename, fetchedAt: new Date().toISOString() };
  });
  return cached;
}
