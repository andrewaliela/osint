import Link from "next/link";
import type { Locale } from "@/lib/i18n";
import { localePath } from "@/lib/site";
import { infoCopy } from "@/lib/info-copy";
import { SiteShell } from "./site-shell";

const STATE_ROWS = [
  ["live", "Fresh data was returned by the source in the current window."],
  ["degraded", "Real data is available but partial, capped, or last-good. Never presented as a complete live reading."],
  ["stale", "The last good response is older than the expected cadence."],
  ["reference", "A bundled static reference dataset with a fixed date. It is not a live observation."],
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
          <Link href={localePath(locale, "acceptable-use")} className="osint-doc-link">{copy.aupTitle}</Link>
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
          Andrew Aliela. It shows real observations from public sources. Stars, nebula and planets
          are decoration and carry no observations.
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
          The globe groups openly reported activity into active layers: aircraft and vessel
          movements, satellites, seismic events, fires, severe weather, public cameras, cyber and
          conflict reporting, mapped infrastructure, physical regions and mapped points of interest.
          Each layer names its provider. Unconfigured, key-required and licence-restricted sources are
          not part of the public catalogue.
        </p>
      </Section>
      <Section id="snapshot" title="Demonstration snapshot">
        <p>
          A normal page load would start with every layer empty until a provider answers. Instead,
          this build bundles one capture taken from the same public sources, with a real collection
          time for every layer. It is labelled SNAPSHOT and never presented as a live reading. Live
          answers replace it layer by layer as they arrive.
        </p>
      </Section>
      <Section id="health" title="Health">
        <p>
          The health strip separates integration health from observation availability. Integration
          health asks whether a provider answered. Observation availability asks whether it returned
          data. Static datasets are shown as REFERENCE with a fixed date rather than live.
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
      <Section id="scope" title="Coverage and operating scope">
        <p>
          Coverage reflects what each public provider returns in the current view. Aircraft coverage
          uses the public keyless adsb.fi open data network. Maritime AIS can report zero vessels while a stream
          is connected. Satellite positions are derived from propagated orbital elements, and the
          height shown is a labelled display scale. Static maps carry a fixed reference date and are
          labelled REFERENCE.
        </p>
        <p>
          Public request handlers are rate limited per source address. If WebGL cannot start, the map
          area shows a status panel and the layer list stays available. A missing source never produces
          invented records.
        </p>
      </Section>
      <Section id="how-built" title="How this was built">
        <p>
          This project was built with an approximately 99% agentic workflow under Andrew Aliela’s
          direction and review. Commits are authored by Andrew Aliela.
        </p>
      </Section>
      <Section id="interface" title="Using the globe">
        <p>
          Use the layer rail to toggle groups and sub-layers. Press <code>/</code> or Ctrl/Cmd+K for
          place search. The 2D/3D control switches projection, and MAP/SAT switches the basemap.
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
          This site loads a first-party telemetry script that sends page views without query strings,
          Web Vitals and script errors to metrics.raven-innovations-ltd.com only when your browser
          does not send Do Not Track. It sets no cookies, stores nothing in your browser, sends no
          identifier and never runs on legal pages. Vitals are kept for 30 days and error groups for
          90 days. Only public observations are shown; camera frames are relayed and not recorded.
        </p>
      </Section>
      <Section id="licensing" title="Licensing and basemap terms">
        <p>
          The site code is MIT licensed, copyright Andrew Aliela; see the LICENSE file in the
          repository. Third-party data keeps its own licence and attribution: OpenStreetMap and
          OpenInfraMap (ODbL 1.0), Natural Earth (public domain), GeoNames (CC BY 4.0), OurAirports,
          adsb.fi (ODbL) and abuse.ch (CC0 where stated). The satellite basemap is NASA GIBS Blue
          Marble Level 8, credited to NASA. Only openly licensed or public-domain datasets are part
          of the public catalogue.
        </p>
      </Section>
      <Section id="access" title="About and contact">
        <AccessNote />
        <p>
          Corrections, source suggestions and privacy questions:{" "}
          <a href="mailto:andrew@andrewaliela.com" className="osint-doc-link">andrew@andrewaliela.com</a>.
          Report misuse under the <Link href={localePath(locale, "acceptable-use")} className="osint-doc-link">acceptable-use policy</Link>.
        </p>
      </Section>
    </PageFrame>
  );
}

export function AcceptableUseContent({ locale }: { locale: Locale }) {
  const copy = infoCopy[locale];
  return (
    <PageFrame locale={locale} path="/acceptable-use" title={copy.aupTitle} lead={copy.aupLead}>
      <Section id="scope" title="Lawful and authorised use only">
        <p>{copy.legalTerms}</p>
      </Section>
      <Section id="prohibited" title="Prohibited uses">
        <ul className="osint-doc-list">
          <li>Stalking, harassing, intimidating or profiling a private individual.</li>
          <li>Attempting to identify an unnamed person or infer a home address, workplace or routine from observations.</li>
          <li>Using public camera feeds to track or monitor identifiable people.</li>
          <li>Automated scraping, bulk extraction, overloading the service or bypassing rate limits.</li>
          <li>Accessing another account, probing internal services or interfering with the site.</li>
          <li>Presenting observations as proof of wrongdoing without independent verification.</li>
        </ul>
      </Section>
      <Section id="scope" title="Operating scope">
        <p>
          Public feed, search, snapshot and camera requests are rate limited per source address. A
          request above the limit returns HTTP 429 with Retry-After. Repeated abuse may be blocked.
          Observations are public data, not permission to act against a target.
        </p>
      </Section>
      <Section id="report" title="Report misuse or a concern">
        <p>
          Report misuse, privacy concerns or a source correction to{" "}
          <a href="mailto:andrew@andrewaliela.com" className="osint-doc-link">andrew@andrewaliela.com</a> with the
          page, time and what you observed. Reports about a source or camera are reviewed and removed
          when required.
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
          advertising identifier or session record. This site keeps no application request log.
          Rate limiting keeps a short-lived in-memory count per source address for up to one minute
          and does not write it to disk. Only start-up and error messages are written to runtime
          output. The server&apos;s system logs rotate weekly and keep four generations, so at most
          28 days.
        </p>
      </Section>
      <Section id="telemetry" title="Telemetry">
        <p>
          This site loads a first-party telemetry script. It records page views without query strings
          and Web Vitals, and script errors, only when your browser does not send Do Not Track. It
          sets no cookies, stores nothing in your browser, sends no identifier and never runs on
          legal pages such as this one. Web Vitals are kept for 30 days and error groups for 90 days.
          There are no third-party analytics or advertising trackers.
        </p>
      </Section>
      <Section id="third-parties" title="Third parties">
        <p>
          Basemap tiles come from OpenFreeMap and OpenMapTiles on OpenStreetMap data through a keyless
          public style, optional terrain from Mapzen / AWS Open Data, and observations come from the
          sources named on each layer. The satellite basemap is NASA GIBS Blue Marble Level 8. Their
          terms and attribution stay with those providers. Nothing is sold or shared for advertising.
        </p>
      </Section>
      <Section id="contact" title="Contact">
        <p>
          Questions about this project, corrections, source suggestions and data-handling requests:{" "}
          <a href="mailto:andrew@andrewaliela.com" className="osint-doc-link">andrew@andrewaliela.com</a>.
          See also the <Link href={localePath(locale, "acceptable-use")} className="osint-doc-link">acceptable-use policy</Link>.
        </p>
        <AccessNote />
      </Section>
    </PageFrame>
  );
}
