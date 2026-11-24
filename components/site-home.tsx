import { dictionary, features } from "@/lib/dictionaries";
import type { Locale } from "@/lib/i18n";
import { SiteShell } from "./site-shell";

/** Role-specific public home. All copy is compiled into the static export. */
export function SiteHome({ locale }: { locale: Locale }) {
  const d = dictionary(locale);
  return (
    <SiteShell locale={locale} path="/">
      <main>
        <section className="mx-auto w-full max-w-5xl px-6 py-16 text-center sm:py-24">
          <p className="pb-5 text-xs font-semibold uppercase tracking-[0.4em] text-emerald-300/80">{d.heroEyebrow}</p>
          <h1 className="hero-title mx-auto max-w-4xl text-3xl font-semibold leading-tight text-white sm:text-5xl">
            {d.heroTitle}
          </h1>
          <p className="mx-auto mt-6 max-w-3xl text-base leading-8 text-slate-300 sm:text-lg">{d.summary}</p>
        </section>

        <section className="mx-auto w-full max-w-6xl px-6 pb-16 sm:px-8">
          <div className="mb-10 text-center">
            <p className="pb-3 text-sm uppercase tracking-[0.35em] text-slate-400">{d.featureTitle}</p>
            <h2 className="mx-auto max-w-3xl text-2xl font-light leading-relaxed text-white md:text-3xl">
              {d.featureIntro}
            </h2>
          </div>
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature, index) => (
              <li
                key={feature.title}
                className="rounded-xl border border-white/10 bg-white/5 p-5"
              >
                <p className="text-xs font-mono text-emerald-300/70">{String(index + 1).padStart(2, "0")}</p>
                <h3 className="mt-3 text-base font-semibold text-white">{feature.title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-300">{feature.body}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="mx-auto w-full max-w-4xl px-6 pb-20 sm:px-8">
          <div className="notice rounded-lg p-6">
            <h2 className="text-lg font-semibold text-amber-200">{d.noteTitle}</h2>
            <p className="mt-3 text-sm leading-7 text-slate-300">{d.noteBody}</p>
          </div>
        </section>
      </main>
    </SiteShell>
  );
}
