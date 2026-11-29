import { dictionary } from "@/lib/dictionaries";
import type { Locale } from "@/lib/i18n";
import { dashboardUrl, iyrinUrl } from "@/lib/site";
import { OsintGlobe } from "./osint-globe";
import { SiteShell } from "./site-shell";

/**
 * The home surface is the fullscreen globe and its HUD. The introductory copy
 * is not displayed as a visible section, but it stays in the prerendered HTML as
 * screen-reader-only content so crawlers still see meaningful, localized page
 * copy in all seven exported routes. It describes the live feed states and
 * sources honestly. The small iyrin note is the only added visible chrome.
 */
export function SiteHome({ locale }: { locale: Locale }) {
  const d = dictionary(locale);
  return (
    <SiteShell locale={locale} path="/">
      <main className="osint-viewport" data-testid="osint-viewport">
        <div className="sr-only">
          <p>{d.heroEyebrow}</p>
          <h1>{d.heroTitle}</h1>
          <p>{d.summary}</p>
          <h2>{d.featureTitle}</h2>
          <p>{d.featureIntro}</p>
          <ul>
            {d.features.map((feature) => (
              <li key={feature.title}><strong>{feature.title}</strong> — {feature.body}</li>
            ))}
          </ul>
          <h2>{d.noteTitle}</h2>
          <p>{d.noteBody}</p>
          <h2>{d.premium.note}</h2>
          <p>
            <a href={iyrinUrl}>{d.premium.iyrin}</a> · <a href={dashboardUrl}>{d.premium.dashboard}</a> · {d.premium.beta}
          </p>
          <h2>{d.globe.feedNoteTitle}</h2>
          <p>{d.globe.feedNoteBody}</p>
          <p>{d.globe.attribution}</p>
        </div>
        <OsintGlobe globe={d.globe} locale={locale} />
        <div className="osint-premium" data-testid="osint-premium">
          <span>{d.premium.note}</span>
          <a href={iyrinUrl} target="_blank" rel="noopener noreferrer">{d.premium.iyrin}</a>
          <span aria-hidden="true">·</span>
          <a href={dashboardUrl} target="_blank" rel="noopener noreferrer">{d.premium.dashboard}</a>
          <span className="osint-premium__beta">{d.premium.beta}</span>
        </div>
      </main>
    </SiteShell>
  );
}
