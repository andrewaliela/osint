import { dictionary } from "@/lib/dictionaries";
import type { Locale } from "@/lib/i18n";
import { localePath } from "@/lib/site";
import type { LayerId } from "@/lib/osint-data";
import type { SnapshotSummary } from "@/lib/snapshot";
import { aboutStrings } from "./osint-about-strings";
import { OsintGlobe } from "./osint-globe";
import { SiteShell } from "./site-shell";
import { LanguageToggle } from "./language-toggle";

/**
 * The home surface is the fullscreen globe and its HUD. The globe comes first
 * and there is no visible introductory wall; About, methodology, coverage and
 * operating scope, data handling and contact live in the drawer opened from the status bar. The
 * same copy stays in the prerendered HTML as screen-reader-only content so
 * crawlers still read meaningful, localized page copy in all seven routes.
 */
function timestamp(value: string): string {
  const time = Date.parse(value);
  if (!Number.isFinite(time)) return value;
  return new Date(time).toISOString().replace("T", " ").slice(0, 16);
}

export function SiteHome({ locale, snapshot = null }: { locale: Locale; snapshot?: SnapshotSummary | null }) {
  const d = dictionary(locale);
  const about = aboutStrings[locale] ?? aboutStrings.en;
  const snapshotNote = snapshot
    ? d.snapshotText.note
        .replace("{date}", timestamp(snapshot.capturedAt))
        .replace("{observations}", String(snapshot.observations))
        .replace("{layers}", String(snapshot.layers.length))
    : "";
  const snapshotLayers = snapshot?.layers.map((layer) => (
    <li key={layer.id}>
      {(d.globe.layerNames[layer.id as LayerId] ?? layer.id)}: {layer.count}
      {layer.source ? ` · ${layer.source}` : ""}
      {layer.fetchedAt ? ` · ${timestamp(layer.fetchedAt)}` : ""}
    </li>
  )) ?? null;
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
          <h2>{about.scopeTitle}</h2>
          <p>{about.scopeBody}</p>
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
          <h2>{about.aupLink}</h2>
          <p><a href={localePath(locale, "acceptable-use")}>{about.aupLink}</a></p>
          <h2>{d.noteTitle}</h2>
          <p>{d.noteBody}</p>
          <h2>{d.globe.feedNoteTitle}</h2>
          <p>{d.globe.feedNoteBody}</p>
          <p>{d.globe.attribution}</p>
        </div>
        {snapshot && (
          <section className="sr-only" data-testid="snapshot-summary" aria-label={d.snapshotText.title}>
            <h2>{d.snapshotText.title}</h2>
            <p>{snapshotNote}</p>
            <ul>{snapshotLayers}</ul>
            <p><a href={localePath(locale, "docs")}>{d.snapshotText.docs}</a></p>
          </section>
        )}
        {snapshot && (
          <noscript>
            <div className="osint-nojs">
              <h1>{d.heroTitle}</h1>
              <p>{d.summary}</p>
              <h2>{d.snapshotText.title}</h2>
              <p>{snapshotNote}</p>
              <ul>{snapshotLayers}</ul>
              <p><a href={localePath(locale, "docs")}>{d.snapshotText.docs}</a></p>
              <h2>{about.scopeTitle}</h2>
              <p>{about.scopeBody}</p>
              <p>{d.globe.feedNoteBody}</p>
              <p>{d.globe.attribution}</p>
            </div>
          </noscript>
        )}
        <OsintGlobe
          globe={d.globe}
          locale={locale}
          languageControl={<LanguageToggle locale={locale} path="/" label={d.labels.language} />}
        />
      </main>
    </SiteShell>
  );
}
