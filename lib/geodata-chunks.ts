/**
 * Spatial chunk selection for the large local OpenStreetMap bulk dataset.
 *
 * `scripts/build-geodata-chunks.mjs` splits the single multi-megabyte bulk file
 * into gzip-compressed world cells. The server loads only the cells that
 * intersect the requested viewport, so a street-level view never reads or
 * parses the whole planet. Missing chunks fall back to the original file.
 */

export type BBox = readonly [number, number, number, number];

export type GeodataChunk = {
  id: string;
  bounds: BBox;
  count?: number;
  file?: string;
};

export type GeodataIndex = {
  cols: number;
  rows: number;
  chunks: GeodataChunk[];
  total?: number;
  source?: string;
};

function lngRangesIntersect(west: number, east: number, cellWest: number, cellEast: number): boolean {
  // Grid cells are simple [-180..180] intervals. Repeat the cell across ±360
  // so wide or wrapping viewports still select every overlapped cell.
  for (const shift of [-360, 0, 360]) {
    const lo = cellWest + shift;
    const hi = cellEast + shift;
    if (west <= east) {
      if (hi >= west && lo <= east) return true;
    } else if (hi >= west || lo <= east) {
      return true;
    }
  }
  return false;
}

export function chunkIdsForBbox(index: GeodataIndex, bbox: BBox | undefined): string[] {
  if (!bbox) return index.chunks.map((chunk) => chunk.id);
  const [west, south, east, north] = bbox;
  return index.chunks
    .filter((chunk) => {
      const [cellWest, cellSouth, cellEast, cellNorth] = chunk.bounds;
      if (cellNorth < south || cellSouth > north) return false;
      return lngRangesIntersect(west, east, cellWest, cellEast);
    })
    .map((chunk) => chunk.id);
}
