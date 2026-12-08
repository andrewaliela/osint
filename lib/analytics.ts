/**
 * Optional, public analytics configuration.
 *
 * These NEXT_PUBLIC_ values are inlined at build time. An unset or blank value
 * stays `undefined`, so the built HTML and scripts contain no fake IDs,
 * verification tokens or fake analytics endpoints. Supplying a value and
 * rebuilding is what enables each integration; nothing is enabled by default.
 */
function configured(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

/** Meta (Facebook) Pixel ID, loaded only when explicitly configured. */
export const metaPixelId = configured(process.env.NEXT_PUBLIC_META_PIXEL_ID);

/** Google Analytics 4 measurement ID, loaded only when explicitly configured. */
export const gaMeasurementId = configured(process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID);

/** Google Search Console HTML verification token, emitted only when configured. */
export const gscVerificationToken = configured(process.env.NEXT_PUBLIC_GSC_VERIFICATION_TOKEN);
