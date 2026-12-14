const TIERS = [
  {name:"Free",price:"\u20b90",period:"/ month",desc:"For everyday edits.",features:["5 texts per day","3 suggestions per text","Resets at midnight IST"],cta:"Get started",href:"/install",highlighted:false},
  {name:"Pro",price:"\u20b999",period:"/ month",desc:"For frequent writing.",features:["No daily text cap","All writing modes","Cancel renewal in Settings"],cta:"Install and upgrade in Settings",href:"/install",highlighted:true},
];

export function Pricing() {
  return (
    <section id="pricing" className="mx-auto max-w-6xl scroll-mt-24 px-5 py-24">
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-accent-soft">Pricing</p>
        <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-fog md:text-4xl">Start free, upgrade when ready</h2>
        <p className="mt-4 text-base text-muted">
          Each generation counts as one text, including regenerations.
        </p>
      </div>
      <div className="mt-12 grid gap-5 md:grid-cols-2 max-w-3xl mx-auto">
        {TIERS.map((t) => (
          <div
            key={t.name}
            className={`flex flex-col rounded-3xl border p-7 ${
              t.highlighted
                ? "border-accent/70 bg-gradient-to-b from-accent/15 to-surface shadow-[0_24px_64px_rgba(139,92,246,0.25)]"
                : "border-line bg-surface"
            }`}
          >
            <h3 className="text-sm font-bold uppercase tracking-wider text-muted">{t.name}</h3>
            <p className="mt-3">
              <span className="text-4xl font-black text-fog">{t.price}</span>
              <span className="ml-1 text-sm text-muted">{t.period}</span>
            </p>
            <p className="mt-3 text-sm leading-relaxed text-muted">{t.desc}</p>
            <ul className="mt-5 flex-1 space-y-2.5">
              {t.features.map((f) => (
                <li key={f} className="flex items-center gap-2 text-sm text-fog/90">
                  <span className="h-1.5 w-1.5 rounded-full bg-mint" />
                  {f}
                </li>
              ))}
            </ul>
            <a
              href={t.href}
              className={`mt-7 rounded-full px-5 py-2.5 text-center text-sm font-semibold transition ${
                t.highlighted
                  ? "bg-accent text-white hover:bg-accent-soft"
                  : "border border-line text-fog hover:border-accent/60"
              }`}
            >
              {t.cta}
            </a>
          </div>
        ))}
      </div>
    </section>
  );
}
