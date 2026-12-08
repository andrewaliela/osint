// Self-host MapLibre 6's module worker and its sibling shared module.
//
// MapLibre 6 loads `maplibre-gl-worker.mjs` as a classic/module worker at
// runtime, and that worker imports `maplibre-gl-shared.mjs`. Turbopack under a
// Next.js static export cannot be relied on to emit a resolvable worker URL,
// so the two files are copied verbatim from the pinned dependency into
// `public/vendor/maplibre/<version>/` and the client sets `setWorkerUrl(...)`.
//
// Adapted from OSIRIS (https://github.com/simplifaisoul/osiris), MIT licensed.
// Copyright (c) OSIRIS contributors. Only the copy/prune pattern is reused;
// no OSIRIS data or visual assets are bundled here.
import { copyFile, mkdir, readdir, readFile, rm } from "node:fs/promises";

const root = new URL("../", import.meta.url);
const source = new URL("node_modules/maplibre-gl/", root);
const { version } = JSON.parse(await readFile(new URL("package.json", source), "utf8"));
const vendor = new URL("public/vendor/maplibre/", root);
const target = new URL(`${version}/`, vendor);

await mkdir(target, { recursive: true });
for (const file of ["maplibre-gl-worker.mjs", "maplibre-gl-shared.mjs", "LICENSE.txt"]) {
  const from = file === "LICENSE.txt" ? new URL(file, source) : new URL(`dist/${file}`, source);
  await copyFile(from, new URL(file, target));
}

// Committing the version directory means a stale copy survives a dependency
// bump; prune everything else so the public tree can only offer the version
// that the bundle actually imports.
for (const entry of await readdir(vendor, { withFileTypes: true })) {
  if (entry.isDirectory() && entry.name !== version) {
    await rm(new URL(`${entry.name}/`, vendor), { recursive: true, force: true });
    console.log(`prepare-map-worker: pruned stale maplibre ${entry.name}`);
  }
}

console.log(`prepare-map-worker: MapLibre ${version} worker vendored`);
