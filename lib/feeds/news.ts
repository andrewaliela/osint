import { getCached } from "../feed-cache";
import { collection, payloadFrom, pointFeature, safeError, type FeedFeature, type FeedPayload } from "../feed-contract";
import { fetchJson } from "../feed-http";
import { latestGdeltEvents } from "./gdelt-events";

const TTL_MS = 15 * 60_000;
const QUERY = "(africa OR kenya OR nigeria OR sudan OR ethiopia OR sahel) sourcelang:english";
const MAX_FEATURES = 50;
const SOURCE = "GDELT 2.0 DOC API + event ActionGeo (24h news coverage, geolocated)";

type DocResponse = { articles?: Array<{ title?: unknown; domain?: unknown; seendate?: unknown; sourcecountry?: unknown }> };

async function docArticles(): Promise<number> {
  const params = new URLSearchParams({
    query: QUERY,
    mode: "artlist",
    format: "json",
    maxrecords: "20",
    sort: "datedesc",
    timespan: "24h",
  });
  const url = `https://api.gdeltproject.org/api/v2/doc/doc?${params}`;
  try {
    const doc = await fetchJson<DocResponse>(url, { timeoutMs: 30_000, maxBytes: 4 * 1024 * 1024 });
    return Array.isArray(doc.articles) ? doc.articles.length : 0;
  } catch (error) {
    // GDELT asks for at most one DOC request every 5 seconds per IP.
    if (/429/.test(safeError(error))) {
      await new Promise((resolve) => setTimeout(resolve, 5_000));
      const retry = await fetchJson<DocResponse>(url, { timeoutMs: 30_000, maxBytes: 4 * 1024 * 1024 });
      return Array.isArray(retry.articles) ? retry.articles.length : 0;
    }
    throw error;
  }
}

export async function newsFeed(): Promise<FeedPayload> {
  const value = await getCached("news", TTL_MS, async () => {
    let articleCount = 0;
    let docError: string | undefined;
    try {
      articleCount = await docArticles();
    } catch (error) {
      docError = safeError(error);
    }

    let features: FeedFeature[] = [];
    let geoError: string | undefined;
    try {
      const exportData = await latestGdeltEvents();
      const top = [...exportData.events].sort((a, b) => b.numArticles - a.numArticles).slice(0, MAX_FEATURES);
      features = top.map((event, i) => {
        const domain = (() => {
          try {
            return event.sourceUrl ? new URL(event.sourceUrl).hostname : "source n/a";
          } catch {
            return "source n/a";
          }
        })();
        return pointFeature(
          `gdelt-news-${i}`,
          event.fullName,
          `GDELT news coverage · ${event.numArticles} articles / ${event.numMentions} mentions · ${event.date} · ${domain} · real ActionGeo coordinates`,
          event.lng,
          event.lat,
          "news",
        );
      });
      if (exportData.state === "stale") geoError = `GDELT export is last-good: ${exportData.reason ?? ""}`;
    } catch (error) {
      geoError = safeError(error);
    }

    if (docError && geoError) throw new Error(`GDELT unavailable (doc: ${docError}; geo: ${geoError})`);
    const result: {
      features: ReturnType<typeof collection>;
      source: string;
      fetchedAt: string;
      state: "live" | "degraded";
      reason?: string;
    } = {
      features: collection(features),
      source: SOURCE,
      fetchedAt: new Date().toISOString(),
      state: !docError && !geoError && features.length > 0 ? "live" : "degraded",
      reason: `DOC API returned ${articleCount} articles in the 24h window. GDELT DOC articles carry no coordinates; geolocation uses real ActionGeo positions from the 15-minute GDELT event export, not guessed country centres.`,
    };
    if (docError) result.reason += ` DOC API error: ${docError}`;
    if (geoError) result.reason += ` Geolocation error: ${geoError}`;
    if (!features.length) result.reason += " No positions are plotted when geolocation is unavailable.";
    return result;
  });
  return payloadFrom("news", value);
}
