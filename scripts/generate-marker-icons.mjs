#!/usr/bin/env node
/**
 * Rasterise the legend glyphs from `lib/marker-icons.ts` into the MapLibre
 * marker sprites in `public/icons/`. Run after changing any glyph so the
 * legend and the globe markers cannot drift apart.
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import sharp from "sharp";
import { LAYERS, SUB_LAYERS } from "../lib/osint-data.ts";
import { LAYER_ICONS, SUB_LAYER_ICONS } from "../lib/marker-icons.ts";

const OUT = path.resolve(import.meta.dirname, "../public/icons");
const SIZE = 48;
const PIXEL_RATIO = 2;

function iconInner(Icon) {
  const markup = renderToStaticMarkup(React.createElement(Icon, { size: 24, strokeWidth: 2 }));
  const inner = markup.match(/<svg[^>]*>([\s\S]*)<\/svg>/)?.[1];
  if (!inner) throw new Error("Lucide icon did not render an SVG");
  return inner.replaceAll('stroke="currentColor"', "");
}

/** Soften a layer colour toward white so the glyph reads gently on the globe. */
function softColor(hex, blend = 0.26) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const mix = (v) => Math.round(v * (1 - blend) + 255 * blend);
  return `#${[mix(r), mix(g), mix(b)].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}

function compose(color, Icon) {
  // Softer original style: a translucent dark disc fading at the edge with no
  // hard coloured ring, and a gently tinted, slightly translucent glyph.
  const glyph = softColor(color);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 ${SIZE} ${SIZE}">
  <defs>
    <radialGradient id="disc" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#050c18" stop-opacity="0.86" />
      <stop offset="78%" stop-color="#050c18" stop-opacity="0.80" />
      <stop offset="93%" stop-color="${glyph}" stop-opacity="0.22" />
      <stop offset="100%" stop-color="${glyph}" stop-opacity="0" />
    </radialGradient>
  </defs>
  <circle cx="24" cy="24" r="23" fill="url(#disc)" />
  <g transform="translate(10,10) scale(1.1667)" fill="none" stroke="${glyph}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" opacity="0.90">
    ${iconInner(Icon)}
  </g>
</svg>`;
}

await mkdir(OUT, { recursive: true });
let count = 0;
for (const layer of LAYERS) {
  const Icon = LAYER_ICONS[layer.id];
  if (!Icon) throw new Error(`Missing parent icon for ${layer.id}`);
  await sharp(Buffer.from(compose(layer.color, Icon))).png().toFile(path.join(OUT, `osint-${layer.id}.png`));
  count += 1;
  for (const sub of SUB_LAYERS[layer.id]) {
    const SubIcon = SUB_LAYER_ICONS[sub.id];
    if (!SubIcon) throw new Error(`Missing sub-layer icon for ${sub.id}`);
    await sharp(Buffer.from(compose(layer.color, SubIcon))).png().toFile(path.join(OUT, `sub-${sub.id}.png`));
    count += 1;
  }
}
console.log(`generate-marker-icons: ${count} sprites at ${SIZE}px @${PIXEL_RATIO}x`);
