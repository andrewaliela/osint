import Link from "next/link";
import type { Locale } from "@/lib/i18n";
import { localePath } from "@/lib/site";
import { infoCopy } from "@/lib/info-copy";
import { SiteShell } from "./site-shell";

const STATE_ROWS = [
  ["live", "Fresh data was returned by the source in the current window."],
  ["degraded", "Real data is available but partial, capped, or last-good. Never presented as a complete live reading."],
  ["stale", "The last good response is older than the expected cadence."],
  ["unavailable", "No data could be obtained. Nothing is drawn from a substitute dataset."],
  ["key_missing", "The source is not configured here. No records are simulated."],
  ["loading", "A request is in flight; no observations are shown until it resolves."],
  ["snapshot", "A bundled capture from the same public sources, labelled and time-stamped. Replaced layer by layer as live answers arrive."],
];

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="osint-doc-section">
      <h2>{title}</h2>
      {children}
    </section>
  );
}

function AccessNote() {
  return (
    <p className="osint-doc-note">
      A public view of open-source intelligence, built by Andrew Aliela.
    </p>
  );
}

function PageFrame({ locale, path, title, lead, children }: {
  locale: Locale; path: string; title: string; lead: string; children: React.ReactNode;
}) {
  const copy = infoCopy[locale];
  return (
    <SiteShell locale={locale} path={path}>
      <div className="osint-doc-page">
        <header className="osint-doc-header">
          <p className="hud-mono text-[10px] uppercase tracking-[0.22em] text-cyan-300">OPEN SOURCE INTELLIGENCE</p>
          <h1>{title}</h1>
          <p className="osint-doc-lead">{lead}</p>
          <Link href={localePath(locale)} className="osint-doc-link">← {copy.back}</Link>
        </header>
        <main className="osint-doc-body">{children}</main>
        <footer className="osint-doc-footer">
          <Link href={localePath(locale, "privacy")} className="osint-doc-link">{copy.privacyTitle}</Link>
          <span aria-hidden="true">·</span>
          <Link href={localePath(locale, "docs")} className="osint-doc-link">{copy.docsTitle}</Link>
        </footer>
      </div>
    </SiteShell>
  );
}

export function DocsContent({ locale }: { locale: Locale }) {
  const copy = infoCopy[locale];
  return (
    <PageFrame locale={locale} path="/docs" title={copy.docsTitle} lead={copy.docsLead}>
      <Section id="overview" title="Overview">
        <p>
          This is an independent Open Source Intelligence platform, built and maintained by
          Andrew Aliela. It shows real observations from public sources. It bundles no observation
          records of its own: every marker comes from a published source and is drawn only when that
          source reports data. Stars, nebula and planets are decoration and carry no observations.
        </p>
        <p>
          The first thing you see is the globe. Anything that explains, qualifies or credits it,
          including the authorisation note, lives in the About and method drawer opened from the
          status bar.
        </p>
      </Section>
      <Section id="use-cases" title="What it is used for">
        <ul className="osint-doc-list">
          <li>Investigative journalism and source verification, checking where an event is reported and keeping provider and collection time attached.</li>
          <li>Humanitarian logistics and situational awareness, reading hazards, outages and transport activity together before planning.</li>
          <li>Supply chain and infrastructure risk monitoring, watching mapped infrastructure and transport against disruption reports.</li>
        </ul>
      </Section>
      <Section id="coverage" title="What is shown">
        <p>
          The globe groups openly reported activity into layers: aircraft and vessel movements,
          satellites, seismic events, fires, severe weather, public cameras, cyber and conflict
          reporting, mapped infrastructure and physical regions. Each layer names its provider and
          the count you see is the number of observations that provider returned.
        </p>
      </Section>
      <Section id="snapshot" title="Demonstration snapshot">
        <p>
          A normal page load would start with every layer empty until a provider answers. Instead,
          this build bundles one capture taken from the same public sources, with a real collection
          time for every layer. It is labelled SNAPSHOT and never presented as a live reading. Live
          answers replace it layer by layer as they arrive. If a build has no capture, layers stay
          empty and no observation is invented.
        </p>
      </Section>
      <Section id="health" title="Health">
        <p>
          The health strip separates integration health from observation availability. Integration
          health asks whether a provider answered. Observation availability asks whether it returned
          data. The About panel lists every layer with its provider, state, observation count and
          last successful collection. One unreachable provider is not reported as a platform outage.
        </p>
      </Section>
      <Section id="states" title="Feed states">
        <table className="osint-doc-table">
          <thead><tr><th>State</th><th>Meaning</th></tr></thead>
          <tbody>
            {STATE_ROWS.map(([state, meaning]) => (
              <tr key={state}><td><code>{state}</code></td><td>{meaning}</td></tr>
            ))}
          </tbody>
        </table>
      </Section>
      <Section id="limits" title="Known limits">
        <p>
          Aircraft can be reported as unavailable when a provider blocks requests from this site. The
          OpenSky Network&apos;s terms do not allow public operational relay without a written licence, so
          the live aircraft layer uses the keyless adsb.lol network and OpenSky state vectors stay
          disabled unless a licensed deployment sets OPENSKY_LICENSED=1. Maritime AIS can show zero vessels even while a stream is connected. URLhaus indicators
          can arrive without coordinates, so no marker is placed for them. Submarine cable routes are
          not published. Satellite positions are derived from propagated orbital elements, and the
          height shown for them is a labelled display scale rather than a measured altitude.
        </p>
        <p>
          If WebGL cannot start, the map is replaced by an honest degraded panel and the layer list
          stays available. A missing source never produces invented records.
        </p>
      </Section>
      <Section id="interface" title="Using the globe">
        <p>
          Use the layer rail to toggle groups and sub-layers. Press <code>/</code> or Ctrl/Cmd+K for
          place search. The 2D/3D control switches projection, and MAP/SAT switches the basemap.
          The scale strip reports the current zoom and ground distance.
        </p>
      </Section>
      <Section id="data" title="Data handling">
        <p>
          Feeds are requested by this site&apos;s server and passed to the browser. Provider credentials
          stay on the server. Nothing is stored in a database: feed responses live in a short
          in-memory cache per layer and disappear when the process restarts. No account, tracking
          cookie or advertising identifier is created. The language choice is kept in the browser.
        </p>
        <p>
          The web server and application keep no request log: page, map, feed, search and camera
          requests are not recorded. Only start-up and error messages are written to the runtime
          output. The server&apos;s system logs rotate weekly and keep four generations, so at most
          28 days. Only public observations are shown; camera frames are relayed and not recorded.
          Optional analytics stay off unless the build supplies an identifier.
        </p>
      </Section>
      <Section id="licensing" title="Licensing and basemap terms">
        <p>
          Satellite imagery is Esri World Imagery under the Esri Master License Agreement. It is not
          open data. It is used here only as a live basemap with attribution, and tiles are not
          exported, cached as a dataset or redistributed. Submarine cable routes and landing points
          are not included: TeleGeography supplies that data under a paid licence and its interactive
          map is not embeddable. Those layers are reported as unavailable with a licence reason.
        </p>
      </Section>
      <Section id="access" title="About and contact">
        <AccessNote />
        <p>
          Corrections, source suggestions and privacy questions:{" "}
          <a href="mailto:andrew@andrewaliela.com" className="osint-doc-link">andrew@andrewaliela.com</a>.
        </p>
      </Section>
    </PageFrame>
  );
}

export function PrivacyContent({ locale }: { locale: Locale }) {
  const copy = infoCopy[locale];
  return (
    <PageFrame locale={locale} path="/privacy" title={copy.privacyTitle} lead={copy.privacyLead}>
      <Section id="data" title="What this site requests">
        <p>
          Map tiles and terrain come from public map providers, and observations come from the sources
          named on each layer. Place search sends your query to a public geocoder and shows its
          attribution. Camera frames, where published, are fetched from their source through this
          site rather than from your browser.
        </p>
      </Section>
      <Section id="storage" title="What is kept">
        <p>
          Nothing is stored in a database. Feed responses are held briefly in memory, per layer, so
          upstream rate limits are respected, and they disappear when the server process restarts.
          The demonstration snapshot served at <code>/api/snapshot</code> is a fixed file bundled with
          the build and contains only public observations. It is read, never written.
        </p>
        <p>
          Your language choice is kept in the browser. This site creates no account, profile,
          advertising identifier or session record. This site keeps no request log: page, map, feed,
          search and camera requests are not recorded by the application. Only start-up and error
          messages are written to its runtime output. The server&apos;s system logs rotate weekly and
          keep four generations, so at most 28 days, and they are not used to profile visitors.
        </p>
      </Section>
      <Section id="analytics" title="Analytics">
        <p>
          Analytics scripts are optional and off by default. While they are off, no analytics,
          advertising or verification script is requested or run.
        </p>
      </Section>
      <Section id="third-parties" title="Third parties">
        <p>
          Basemap tiles come from OpenFreeMap and OpenMapTiles on OpenStreetMap data through a keyless public style,
          optional terrain from Mapzen / AWS Open Data, and observations come from the sources named on each layer.
          Their terms and attribution stay with those providers. Nothing is sold or shared for advertising.
        </p>
        <p>
          Satellite imagery is Esri World Imagery under the Esri Master License Agreement. It is not
          open data. It is used only as a live basemap with attribution, and tiles are not exported,
          cached as a dataset or redistributed. Submarine cable routes and landing points from
          TeleGeography are not used: that data requires a paid licence and its interactive map is not
          embeddable.
        </p>
      </Section>
      <Section id="contact" title="Contact">
        <p>
          Questions about this project, corrections, source suggestions and data-handling requests:{" "}
          <a href="mailto:andrew@andrewaliela.com" className="osint-doc-link">andrew@andrewaliela.com</a>.
        </p>
        <AccessNote />
      </Section>
    </PageFrame>
  );
}
