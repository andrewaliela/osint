/**
 * GDELT export slot arithmetic.
 *
 * GDELT publishes a new export every 15 minutes but its CDN edges propagate at
 * different speeds: some serverless regions 404 on the newest one or two slots
 * for several minutes. Walking recent slots backwards lets the conflict layer
 * serve a real, recent export instead of reporting itself unavailable.
 *
 * Kept dependency-free so the regression script can import and test it.
 */

export const GDELT_SLOT_MS = 15 * 60_000;
/** How many 15-minute slots to probe backwards before giving up. */
export const MAX_BACKSTEP_SLOTS = 8;

const EXPORT_NAME = /^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})\.export\.CSV\.zip$/;

/** Shift a `YYYYMMDDHHmmss.export.CSV.zip` name back by N 15-minute slots. */
export function shiftExportSlots(filename: string, slots: number): string | null {
  const match = filename.match(EXPORT_NAME);
  if (!match) return null;
  const [, year, month, day, hour, minute, second] = match;
  const base = Date.UTC(Number(year), Number(month) - 1, Number(day), Number(hour), Number(minute), Number(second));
  if (!Number.isFinite(base)) return null;
  const shifted = new Date(base - slots * GDELT_SLOT_MS);
  const pad = (value: number) => String(value).padStart(2, "0");
  return (
    `${shifted.getUTCFullYear()}${pad(shifted.getUTCMonth() + 1)}${pad(shifted.getUTCDate())}` +
    `${pad(shifted.getUTCHours())}${pad(shifted.getUTCMinutes())}${pad(shifted.getUTCSeconds())}.export.CSV.zip`
  );
}
