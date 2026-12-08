import { dictionary } from "@/lib/dictionaries";
import type { Locale } from "@/lib/i18n";
import { aboutStrings } from "./osint-about-strings";
import { OsintGlobe } from "./osint-globe";
import { SiteShell } from "./site-shell";

/**
 * The home surface is the fullscreen globe and its HUD. The globe comes first
 * and there is no visible introductory wall; About, methodology, limitations,
 * data handling and contact live in the drawer opened from the status bar. The
 * same copy stays in the prerendered HTML as screen-reader-only content so
 * crawlers still read meaningful, localized page copy in all seven routes.
 */
export function SiteHome({ locale }: { locale: Locale }) {
  const d = dictionary(locale);
  const about = aboutStrings[locale] ?? aboutStrings.en;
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
              <li key={feature.title}><strong>{feature.title}</strong>, {feature.body}</li>
            ))}
          </ul>
          <h2>{about.introTitle}</h2>
          <p>{about.introBody}</p>
          <h2>{about.maintainerTitle}</h2>
          <p>{about.maintainerBody}</p>
          <p><a href="mailto:andrew@andrewaliela.com">andrew@andrewaliela.com</a></p>
          <h2>{about.misuseTitle}</h2>
          <p>{about.misuseBody} <a href="mailto:andrew@andrewaliela.com">andrew@andrewaliela.com</a></p>
          <h2>{about.useCasesTitle}</h2>
          <ul>
            {about.useCases.map((useCase) => (
              <li key={useCase.title}><strong>{useCase.title}</strong>, {useCase.body}</li>
            ))}
          </ul>
          <h2>{about.snapshotTitle}</h2>
          <p>{about.snapshotBody}</p>
          <h2>{about.methodTitle}</h2>
          <p>{about.methodBody}</p>
          <h2>{about.limitationsTitle}</h2>
          <p>{about.limitationsBody}</p>
          <h2>{about.licenceTitle}</h2>
          <p>{about.licenceBody}</p>
          <h2>{about.authorisationTitle}</h2>
          <p>{about.authorisationBody}</p>
          <h2>{about.dataTitle}</h2>
          <ul>
            {about.dataItems.map((item) => <li key={item}>{item}</li>)}
          </ul>
          <h2>{about.cadenceTitle}</h2>
          <p>{about.cadenceBody}</p>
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
