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

function iconInner(Icon, color) {
  const markup = renderToStaticMarkup(React.createElement(Icon, { size: 24, strokeWidth: 2.1, color }));
  const inner = markup.match(/<svg[^>]*>([\s\S]*)<\/svg>/)?.[1];
  if (!inner) throw new Error("Lucide icon did not render an SVG");
  return inner.replaceAll('stroke="currentColor"', `stroke="${color}"`);
}

function compose(color, Icon) {
  // The same 48px @2x dark disc and layer-coloured glyph on both parent and
  // sub-layer sprites; the scale keeps every marker crisp at global zoom.
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 ${SIZE} ${SIZE}">
  <circle cx="24" cy="24" r="22" fill="#050c18" fill-opacity="0.94" stroke="${color}" stroke-width="2" />
  <g transform="translate(10,10) scale(1.1667)" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke="${color}">
    ${iconInner(Icon, color)}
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
