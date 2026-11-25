import Link from "next/link";
import type { Locale } from "@/lib/i18n";
import { localePath } from "@/lib/site";
import { infoCopy } from "@/lib/info-copy";
import { FEED_IDS } from "@/lib/feeds";
import { LAYER_IDS, LICENSING_EXCLUDED } from "@/lib/osint-data";
import { SiteShell } from "./site-shell";

const STATE_ROWS = [
  ["live", "Fresh data was returned by the source in the current window."],
  ["degraded", "Real data is available but partial, capped, or showing last-good positions. Never presented as a complete live reading."],
  ["stale", "The last good response is older than the layer's expected cadence."],
  ["unavailable", "No data could be obtained. Nothing is drawn from a substitute dataset."],
  ["key_missing", "A server-only credential is not configured. No records are simulated."],
  ["loading", "A request is in flight; no observations are shown until it resolves."],
];

const KEY_ROWS = [
  ["AISSTREAM_API_KEY", "Live AIS vessel positions", "Server only"],
  ["FIRMS_MAP_KEY", "NASA FIRMS thermal anomalies", "Server only"],
  ["CLOUDFLARE_API_TOKEN", "Radar outages and attack origins", "Server only"],
  ["TOMTOM_API_KEY", "Road traffic flow", "Server only"],
  ["TFL_APP_KEY", "Higher TfL camera rate limit", "Server only"],
  ["LL2_API_TOKEN", "Optional launch enrichment", "Server only"],
];

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="osint-doc-section">
      <h2>{title}</h2>
      {children}
    </section>
  );
}

function PageFrame({ locale, title, lead, children }: {
  locale: Locale; title: string; lead: string; children: React.ReactNode;
}) {
  const copy = infoCopy[locale];
  return (
    <SiteShell locale={locale} path="/">
      <div className="osint-doc-page">
        <header className="osint-doc-header">
          <p className="hud-mono text-[10px] uppercase tracking-[0.22em] text-cyan-300">
            Open Source Intelligence Framework
          </p>
          <h1>{title}</h1>
          <p className="osint-doc-lead">{lead}</p>
          <Link href={localePath(locale)} className="osint-doc-link">← {copy.back}</Link>
        </header>
        <main className="osint-doc-body">{children}</main>
        <footer className="osint-doc-footer">
          <Link href={localePath(locale, "privacy")} className="osint-doc-link">Privacy</Link>
          <span aria-hidden="true">·</span>
          <Link href={localePath(locale, "docs")} className="osint-doc-link">Documentation</Link>
          <span aria-hidden="true">·</span>
          <a href="https://andrewaliela.com" className="osint-doc-link" rel="noopener noreferrer">Andrew Aliela</a>
        </footer>
      </div>
    </SiteShell>
  );
}

export function DocsContent({ locale }: { locale: Locale }) {
  const copy = infoCopy[locale];
  return (
    <PageFrame locale={locale} title={copy.docsTitle} lead={copy.docsLead}>
      <Section id="overview" title="Overview">
        <p>
          This site is a live OSINT globe. It bundles no observation records: every marker is fetched
          from this instance&apos;s own feed endpoints, normalized on the client, and drawn only when the
          source reports real data. Stars, nebula, planets and the atmospheric glow are decorative and
          never carry observations.
        </p>
      </Section>
      <Section id="feeds" title="Feed endpoints">
        <p><code>GET /api/feeds/&#123;id&#125;</code> returns a JSON payload with <code>state</code>, <code>source</code>, <code>fetchedAt</code>, an optional <code>reason</code>, and a GeoJSON <code>features</code> collection. Responses are always HTTP 200 so the client can report the honest state.</p>
        <ul className="osint-doc-list">
          {FEED_IDS.map((id) => <li key={id}><code>{id}</code></li>)}
        </ul>
        <p className="osint-doc-note">Displayed map layers: {LAYER_IDS.length}. <code>seismicLive</code> is a client alias of <code>seismic</code>.</p>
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
      <Section id="configuration" title="Configuration">
        <p>All credentials are server-only environment variables. None are exposed to the browser. An unset key disables the corresponding layer honestly; it never produces placeholder data.</p>
        <table className="osint-doc-table">
          <thead><tr><th>Variable</th><th>Enables</th><th>Scope</th></tr></thead>
          <tbody>
            {KEY_ROWS.map(([key, enables, scope]) => (
              <tr key={key}><td><code>{key}</code></td><td>{enables}</td><td>{scope}</td></tr>
            ))}
          </tbody>
        </table>
      </Section>
      <Section id="licensing" title="Licensing exclusions">
        <p>
          Submarine cable routes are excluded because TeleGeography&apos;s dataset is NonCommercial.
          OpenSky, N2YO, abuse.ch, Shadowserver and OTX feeds are not consumed under their current terms.
          {LICENSING_EXCLUDED.size > 0 ? " The cable layer is listed in the interface but always reports unavailable." : ""}
          No licensed dataset is proxied or substituted.
        </p>
      </Section>
      <Section id="interface" title="Interface guide">
        <p>
          Use the layer rail to toggle groups and sub-layers; satellite categories and camera
          feed/location splits filter real data only. <code>/</code> or Ctrl/Cmd+K opens place search.
          The SAT button switches to satellite imagery, 3D enables terrain in Mercator view, and the
          scale strip reports the current zoom and ground distance.
        </p>
      </Section>
    </PageFrame>
  );
}

export function PrivacyContent({ locale }: { locale: Locale }) {
  const copy = infoCopy[locale];
  return (
    <PageFrame locale={locale} title={copy.privacyTitle} lead={copy.privacyLead}>
      <Section id="data" title="What this site requests">
        <p>
          Feed data is requested server-side from public providers. The browser calls this
          instance&apos;s own <code>/api/feeds/*</code> and <code>/api/geocode</code> routes. Place search
          forwards a query to Nominatim (OpenStreetMap) and displays its attribution. Camera frames are
          fetched through a same-origin, host-allowlisted proxy; raw source URLs are never used as
          credentials.
        </p>
      </Section>
      <Section id="storage" title="What is stored">
        <p>
          The only browser storage is your selected language. Feed responses are cached in the server
          process for a bounded TTL to respect upstream rate limits. No account, profiling, advertising
          identifier or session record is created by this site.
        </p>
      </Section>
      <Section id="analytics" title="Analytics">
        <p>
          Analytics integrations are optional plumbing driven by build-time environment variables.
          When those variables are unset — as they are by default — no analytics, advertising or
          verification script is requested or executed.
        </p>
      </Section>
      <Section id="third-parties" title="Third parties">
        <p>
          Map tiles come from CARTO / OpenStreetMap contributors, satellite imagery from Esri, terrain
          from Mapzen / AWS Open Data, and observations from the sources named on each layer. Their
          terms and attribution remain with those providers. Nothing is sold or shared for advertising.
        </p>
      </Section>
      <Section id="contact" title="Contact">
        <p>
          This is a personal project by <a href="https://andrewaliela.com" className="osint-doc-link" rel="noopener noreferrer">Andrew Aliela</a>.
          For data-source or privacy questions, use the contact channels published on that site.
        </p>
      </Section>
    </PageFrame>
  );
}
