import { dictionary } from "@/lib/dictionaries";
import type { Locale } from "@/lib/i18n";
import { OsintGlobe } from "./osint-globe";
import { SiteShell } from "./site-shell";

/** Role-specific public home. All copy is compiled into the static export. */
export function SiteHome({ locale }: { locale: Locale }) {
  const d = dictionary(locale);
  return (
    <SiteShell locale={locale} path="/">
      <main>
        {/* Opaque hero band. The headline and summary live in their own solid
            block above the map so basemap labels and markers can never bleed
            through the text. Server-rendered here, so all seven locales stay
            in the crawlable HTML. */}
        <section className="hero-band relative w-full border-b border-white/10">
          <div className="mx-auto max-w-3xl px-6 py-10 text-center sm:px-8 sm:py-12">
            <p className="hud-mono text-[10px] uppercase tracking-[0.35em] text-amber-300/90">
              {d.heroEyebrow}
            </p>
            <h1 className="hero-title mt-3 text-2xl font-semibold leading-tight text-white sm:text-3xl">
              {d.heroTitle}
            </h1>
            <p className="mx-auto mt-4 max-w-3xl text-xs leading-6 text-slate-300 sm:text-sm sm:leading-7">
              {d.summary}
            </p>
          </div>
        </section>

        {/* The globe owns a bounded, isolated viewport below the hero. Every
            HUD element is contained inside it, with a divider before the next
            section so nothing is clipped by the fixed map height. */}
        <section className="osint-map-section relative w-full overflow-hidden border-b border-white/10">
          <OsintGlobe globe={d.globe} />
        </section>

        <section className="mx-auto w-full max-w-6xl px-6 pb-16 pt-14 sm:px-8 sm:pt-20">
          <div className="mb-10 text-center">
            <p className="pb-3 text-sm uppercase tracking-[0.35em] text-slate-400">{d.featureTitle}</p>
            <h2 className="mx-auto max-w-3xl text-2xl font-light leading-relaxed text-white md:text-3xl">
              {d.featureIntro}
            </h2>
          </div>
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {d.features.map((feature, index) => (
              <li
                key={feature.title}
                className="rounded-xl border border-white/10 bg-white/5 p-5"
              >
                <p className="hud-mono text-xs text-emerald-300/70">{String(index + 1).padStart(2, "0")}</p>
                <h3 className="mt-3 text-base font-semibold text-white">{feature.title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-300">{feature.body}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="mx-auto w-full max-w-4xl space-y-4 px-6 pb-20 sm:px-8">
          <div className="rounded-lg border border-cyan-400/20 bg-cyan-400/5 p-6">
            <h2 className="text-lg font-semibold text-cyan-200">{d.globe.sampleNoteTitle}</h2>
            <p className="mt-3 text-sm leading-7 text-slate-300">{d.globe.sampleNoteBody}</p>
            <p className="hud-mono mt-4 text-[10px] leading-5 text-slate-500">{d.globe.attribution}</p>
          </div>
          <div className="notice rounded-lg p-6">
            <h2 className="text-lg font-semibold text-amber-200">{d.noteTitle}</h2>
            <p className="mt-3 text-sm leading-7 text-slate-300">{d.noteBody}</p>
          </div>
        </section>
      </main>
    </SiteShell>
  );
}
