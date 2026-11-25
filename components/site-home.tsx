import { dictionary } from "@/lib/dictionaries";
import type { Locale } from "@/lib/i18n";
import { site } from "@/lib/site";
import { OsintGlobe } from "./osint-globe";
import { SiteShell } from "./site-shell";

/**
 * The home surface is the fullscreen globe and its HUD only. The former
 * marketing copy is no longer displayed as a visible section, but it stays in the
 * prerendered HTML as screen-reader-only content so crawlers still see meaningful,
 * localized page copy in all seven exported routes. The note there describes the
 * live feed states and sources honestly.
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
          <p>{site.byline}</p>
          <h2>{d.featureTitle}</h2>
          <p>{d.featureIntro}</p>
          <ul>
            {d.features.map((feature) => (
              <li key={feature.title}><strong>{feature.title}</strong> — {feature.body}</li>
            ))}
          </ul>
          <h2>{d.noteTitle}</h2>
          <p>{d.noteBody}</p>
          <h2>{d.globe.feedNoteTitle}</h2>
          <p>{d.globe.feedNoteBody}</p>
          <p>{d.globe.attribution}</p>
        </div>
        <OsintGlobe globe={d.globe} locale={locale} />
      </main>
    </SiteShell>
  );
}
