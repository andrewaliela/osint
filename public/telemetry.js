/* First-party telemetry beacon for the public surfaces.
 *
 * Contract with the intake at /beacon:
 *   - only after analytics consent, and never when Do Not Track is set;
 *   - no cookie is read or sent (`credentials: "omit"`);
 *   - the path is sent without its query string or fragment;
 *   - no identifier, address, token or form value is ever collected;
 *   - legal and authenticated paths are excluded entirely.
 *
 * One file, copied into each site's public directory, configured by the tag:
 *   <script src="/telemetry.js" data-endpoint="..." data-surface="iyrin" defer>
 */
(function () {
  "use strict";

  var tag = document.currentScript;
  var endpoint = tag && tag.getAttribute("data-endpoint");
  var surface = tag && tag.getAttribute("data-surface");
  if (!endpoint || !surface) return;

  var EXCLUDED = /^\/(terms|privacy|zdr|legal|dpa|subprocessors|sign-in|sign-up|sign-out|dashboard|console|admin)(\/|$)/i;
  if (EXCLUDED.test(location.pathname)) return;
  if (navigator.doNotTrack === "1" || window.doNotTrack === "1") return;

  function consented() {
    try {
      return localStorage.getItem("analytics-consent") === "granted";
    } catch (error) {
      return false;
    }
  }

  if (!consented()) {
    // Consent may arrive later in the session; start only when it does.
    window.addEventListener("analytics-consent-granted", start, { once: true });
    return;
  }
  start();

  var started = false;
  function start() {
    if (started || !consented()) return;
    started = true;

    var queue = [];
    var MAX = 20;
    var release = (window.__SOURCE_SHA__ || "").toString().slice(0, 12);
    var path = location.pathname;

    function push(event) {
      if (queue.length >= MAX) return;
      event.surface = surface;
      event.release = release;
      event.page = path;
      queue.push(event);
    }

    function flush() {
      if (queue.length === 0) return;
      var body = JSON.stringify(queue.slice(0, MAX));
      queue = [];
      try {
        fetch(endpoint, {
          method: "POST",
          mode: "cors",
          credentials: "omit",
          keepalive: true,
          headers: { "content-type": "application/json" },
          body: body,
        }).catch(function () {});
      } catch (error) {
        // A blocked request is acceptable; telemetry must never surface to the user.
      }
    }

    window.addEventListener("error", function (event) {
      var message = event && event.message ? String(event.message) : "script error";
      var stack = event && event.error && event.error.stack ? String(event.error.stack) : "";
      push({ type: "error", message: message.slice(0, 400), stack: stack.slice(0, 2000) });
    });

    window.addEventListener("unhandledrejection", function (event) {
      var reason = event && event.reason;
      var message = reason && reason.message ? String(reason.message) : String(reason || "unhandled rejection");
      var stack = reason && reason.stack ? String(reason.stack) : "";
      push({ type: "error", message: message.slice(0, 400), stack: stack.slice(0, 2000) });
    });

    // Web Vitals: the four the operator acts on, not a full RUM product.
    var vitals = { lcp: 0, cls: 0, inp: 0, fcp: 0, ttfb: 0 };
    function observe(type, handler) {
      try {
        var observer = new PerformanceObserver(function (list) {
          list.getEntries().forEach(handler);
        });
        observer.observe({ type: type, buffered: true });
      } catch (error) {
        // Unsupported entry type: skip it.
      }
    }

    observe("largest-contentful-paint", function (entry) {
      vitals.lcp = Math.round(entry.startTime);
    });
    observe("layout-shift", function (entry) {
      if (!entry.hadRecentInput) vitals.cls += entry.value;
    });
    observe("first-contentful-paint", function (entry) {
      vitals.fcp = Math.round(entry.startTime);
    });
    observe("event", function (entry) {
      if (entry.duration) vitals.inp = Math.max(vitals.inp, Math.round(entry.duration));
    });
    observe("navigation", function (entry) {
      if (entry.responseStart) vitals.ttfb = Math.round(entry.responseStart);
    });

    function sendVitals() {
      if (vitals.lcp) push({ type: "vital", metric: "lcp", value: vitals.lcp });
      if (vitals.fcp) push({ type: "vital", metric: "fcp", value: vitals.fcp });
      if (vitals.inp) push({ type: "vital", metric: "inp", value: vitals.inp });
      if (vitals.ttfb) push({ type: "vital", metric: "ttfb", value: vitals.ttfb });
      if (vitals.cls) push({ type: "vital", metric: "cls", value: Math.round(vitals.cls * 1000) });
      vitals = { lcp: 0, cls: 0, inp: 0, fcp: 0, ttfb: 0 };
    }

    window.addEventListener("pagehide", function () {
      sendVitals();
      flush();
    });
    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "hidden") {
        sendVitals();
        flush();
      }
    });
    setInterval(flush, 15000);
  }
})();
