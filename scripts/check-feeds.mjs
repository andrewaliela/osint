// Contract check against a running `next start` / `next dev` server.
// Usage: BASE_URL=http://127.0.0.1:3210 FEEDS=seismic,fires,news,cyber node scripts/check-feeds.mjs
// Network is slow in this workspace; each feed gets a 120s deadline.

const base = process.env.BASE_URL ?? "http://127.0.0.1:3210";
const feeds = (process.env.FEEDS ?? "seismic,fires,news,cyber").split(",").map((s) => s.trim()).filter(Boolean);
const STATES = new Set(["live", "degraded", "stale", "unavailable", "key_missing"]);
const TIMEOUT_MS = 120_000;

function checkShape(id, body) {
  const errors = [];
  if (body?.id !== id) errors.push(`id mismatch: ${body?.id}`);
  if (!STATES.has(body?.state)) errors.push(`invalid state: ${body?.state}`);
  if (typeof body?.source !== "string" || !body.source) errors.push("missing source label");
  if (typeof body?.fetchedAt !== "string" || Number.isNaN(Date.parse(body.fetchedAt))) errors.push("fetchedAt is not ISO");
  if ("reason" in body && typeof body.reason !== "string") errors.push("reason is not a string");
  const fc = body?.features;
  if (fc?.type !== "FeatureCollection" || !Array.isArray(fc.features)) {
    errors.push("features is not a FeatureCollection");
    return errors;
  }
  for (const [i, feature] of fc.features.entries()) {
    const type = feature?.geometry?.type;
    if (type !== "Point" && type !== "LineString") {
      errors.push(`feature ${i}: geometry ${type}`);
      continue;
    }
    const coords = feature.geometry.coordinates;
    if (type === "Point" && (!Array.isArray(coords) || coords.length < 2 || coords.some((n) => typeof n !== "number"))) {
      errors.push(`feature ${i}: bad Point coordinates`);
    }
    if (type === "LineString" && (!Array.isArray(coords) || coords.length < 2)) {
      errors.push(`feature ${i}: bad LineString coordinates`);
    }
    const props = feature.properties;
    if (!props || typeof props.id !== "string" || typeof props.name !== "string" || typeof props.detail !== "string") {
      errors.push(`feature ${i}: properties must have id, name, detail`);
    }
    const keys = Object.keys(props ?? {});
    // mediaUrl/mediaType are the cctv-only click-through media contract.
    if (keys.some((k) => !["id", "name", "detail", "category", "mediaUrl", "mediaType"].includes(k))) {
      errors.push(`feature ${i}: unexpected properties ${keys.join(",")}`);
    }
  }
  return errors;
}

async function get(path) {
  const response = await fetch(`${base}${path}`, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
    redirect: "manual",
    headers: { "User-Agent": "raven-osint-website-check/1.0" },
  });
  return { status: response.status, body: await response.json() };
}

let failures = 0;
console.log(`check-feeds: base=${base} feeds=${feeds.join(",")}`);
for (const id of feeds) {
  try {
    const { status, body } = await get(`/api/feeds/${id}`);
    const errors = checkShape(id, body);
    if (status !== 200) errors.push(`HTTP ${status}`);
    const count = body?.features?.features?.length ?? 0;
    console.log(`${id.padEnd(12)} status=${status} state=${body?.state} features=${count} source="${body?.source}"`);
    if (body?.reason) console.log(`  reason: ${body.reason.slice(0, 200)}`);
    if (errors.length) {
      failures += 1;
      console.error(`  FAIL: ${errors.join("; ")}`);
    }
  } catch (error) {
    failures += 1;
    console.error(`${id.padEnd(12)} FAIL: ${error.message}`);
  }
}

// Boundary checks: licensing exclusion and unknown ids are never errors or fakes.
for (const [path, expectedState] of [["/api/feeds/cables", "unavailable"], ["/api/feeds/nuclear", "unavailable"], ["/api/feeds/not-a-feed", "unavailable"]]) {
  try {
    const { status, body } = await get(path);
    const errors = checkShape(path.split("/").pop(), body);
    if (status !== 200) errors.push(`HTTP ${status}`);
    if (body?.state !== expectedState) errors.push(`expected state ${expectedState}, got ${body?.state}`);
    if ((body?.features?.features?.length ?? 0) !== 0) errors.push("empty collection expected");
    console.log(`${path.padEnd(24)} status=${status} state=${body?.state} features=0`);
    if (errors.length) {
      failures += 1;
      console.error(`  FAIL: ${errors.join("; ")}`);
    }
  } catch (error) {
    failures += 1;
    console.error(`${path} FAIL: ${error.message}`);
  }
}

// The retired duplicate earthquake alias must not answer as a live feed.
try {
  const response = await fetch(`${base}/api/feeds/seismicLive`, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
    redirect: "manual",
    headers: { "User-Agent": "raven-osint-website-check/1.0" },
  });
  if (response.status !== 404) {
    failures += 1;
    console.error(`/api/feeds/seismicLive FAIL: expected 404, got HTTP ${response.status}`);
  } else {
    console.log("/api/feeds/seismicLive  status=404 (retired alias absent)");
  }
} catch (error) {
  failures += 1;
  console.error(`/api/feeds/seismicLive FAIL: ${error.message}`);
}

if (failures) {
  console.error(`check-feeds: FAILED (${failures})`);
  process.exit(1);
}
console.log("check-feeds: passed");
