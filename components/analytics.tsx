"use client";

import { useEffect } from "react";
import { gaMeasurementId, gscVerificationToken, metaPixelId } from "@/lib/analytics";

type Fbq = ((...args: unknown[]) => void) & {
  callMethod?: (...args: unknown[]) => void;
  queue?: unknown[][];
  push?: Fbq;
  loaded?: boolean;
  version?: string;
};
type Gtag = (...args: unknown[]) => void;

declare global {
  interface Window {
    fbq?: Fbq;
    dataLayer?: unknown[];
    gtag?: Gtag;
  }
}

const META_SCRIPT_ID = "osif-meta-pixel";
const GA_SCRIPT_ID = "osif-ga-gtag";

/** Meta's queue-compatible stub, so calls made before the script loads are replayed. */
function installFbqStub(): void {
  if (window.fbq) return;
  const fbq = function (...args: unknown[]) {
    if (typeof fbq.callMethod === "function") fbq.callMethod(...args);
    else fbq.queue?.push(args);
  } as Fbq;
  fbq.queue = [];
  fbq.push = fbq;
  fbq.loaded = true;
  fbq.version = "2.0";
  window.fbq = fbq;
}

function loadMetaPixel(pixelId: string): void {
  if (document.getElementById(META_SCRIPT_ID)) return;
  installFbqStub();

  const script = document.createElement("script");
  script.id = META_SCRIPT_ID;
  script.async = true;
  script.src = "https://connect.facebook.net/en_US/fbevents.js";
  document.head.appendChild(script);

  window.fbq?.("init", pixelId);
  window.fbq?.("track", "PageView");
}

function loadGoogleAnalytics(measurementId: string): void {
  if (document.getElementById(GA_SCRIPT_ID)) return;

  window.dataLayer = window.dataLayer ?? [];
  window.gtag = (...args: unknown[]) => {
    window.dataLayer?.push(args);
  };
  window.gtag("js", new Date());
  window.gtag("config", measurementId);

  const script = document.createElement("script");
  script.id = GA_SCRIPT_ID;
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`;
  document.head.appendChild(script);
}

/**
 * Optional analytics plumbing. Every integration is driven by a build-time
 * NEXT_PUBLIC_ variable; when one is unset nothing is requested or emitted.
 * The Search Console tag is a real <meta> element, hoisted by React into the
 * static <head> so it remains crawlable in the exported HTML.
 */
export function Analytics() {
  useEffect(() => {
    if (metaPixelId) loadMetaPixel(metaPixelId);
    if (gaMeasurementId) loadGoogleAnalytics(gaMeasurementId);
  }, []);

  if (!gscVerificationToken) return null;
  return <meta name="google-site-verification" content={gscVerificationToken} />;
}
