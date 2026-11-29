import Link from "next/link";
import type { Locale } from "@/lib/i18n";
import { dashboardUrl, iyrinUrl, localePath } from "@/lib/site";
import { infoCopy } from "@/lib/info-copy";
import { SiteShell } from "./site-shell";

const STATE_ROWS = [
  ["live", "Fresh data was returned by the source in the current window."],
  ["degraded", "Real data is available but partial, capped, or last-good. Never presented as a complete live reading."],
  ["stale", "The last good response is older than the expected cadence."],
  ["unavailable", "No data could be obtained. Nothing is drawn from a substitute dataset."],
  ["key_missing", "The source is not configured here. No records are simulated."],
  ["loading", "A request is in flight; no observations are shown until it resolves."],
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
      An iyrin key adds further layers in the full platform. Free during beta. No card required.{" "}
      <a href={iyrinUrl} className="osint-doc-link" rel="noopener noreferrer">About iyrin</a>
      {" · "}
      <a href={dashboardUrl} className="osint-doc-link" rel="noopener noreferrer">Dashboard</a>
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
          <p className="hud-mono text-[10px] uppercase tracking-[0.22em] text-cyan-300">iyrin OSINT</p>
          <h1>{title}</h1>
          <p className="osint-doc-lead">{lead}</p>
          <Link href={localePath(locale)} className="osint-doc-link">← {copy.back}</Link>
        </header>
        <main className="osint-doc-body">{children}</main>
        <footer className="osint-doc-footer">
          <Link href={localePath(locale, "privacy")} className="osint-doc-link">{copy.privacyTitle}</Link>
          <span aria-hidden="true">·</span>
          <Link href={localePath(locale, "docs")} className="osint-doc-link">{copy.docsTitle}</Link>
          <span aria-hidden="true">·</span>
          <a href={iyrinUrl} className="osint-doc-link" rel="noopener noreferrer">iyrin</a>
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
          This is an open-source intelligence capability of iyrin, from Raven Innovations Ltd. It shows
          real observations from public sources. It bundles no observation records of its own: every
          marker comes from a published source and is drawn only when that source reports data. Stars,
          nebula and planets are decoration and carry no observations.
        </p>
      </Section>
      <Section id="coverage" title="What is shown">
        <p>
          The globe groups openly reported activity into layers: aircraft and vessel movements,
          satellites, seismic events, fires, severe weather, public cameras, cyber and conflict
          reporting, mapped infrastructure and physical regions. Each layer names its provider and
          the count you see is the number of observations that provider returned.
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
          OpenSky aircraft can be reported as unavailable when the provider blocks requests from this
          site. Maritime AIS can show zero vessels even while a stream is connected. URLhaus indicators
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
      <Section id="access" title="iyrin access">
        <AccessNote />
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
          Your language choice is kept in the browser. Feed responses are held briefly so upstream
          rate limits are respected. This site creates no account, profile, advertising identifier or
          session record.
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
          Basemap tiles come from CARTO and OpenStreetMap contributors, satellite imagery from Esri,
          terrain from Mapzen, and observations from the sources named on each layer. Their terms and
          attribution stay with those providers. Nothing is sold or shared for advertising.
        </p>
      </Section>
      <Section id="contact" title="Contact">
        <p>
          For product questions, use the contact routes published on the{" "}
          <a href={iyrinUrl} className="osint-doc-link" rel="noopener noreferrer">iyrin site</a>.
          Data-source and privacy questions can be raised there too.
        </p>
        <AccessNote />
      </Section>
    </PageFrame>
  );
}
