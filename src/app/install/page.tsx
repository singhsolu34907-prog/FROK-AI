import Link from "next/link";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { CheckCircle2, Puzzle, Terminal } from "lucide-react";

const STEPS = [
  {
    title: "Clone and install dependencies",
    code: "git clone https://github.com/singhsolu34907-prog/FROK-AI.git fork-ai\ncd fork-ai/extension\nnpm install",
  },
  {
    title: "Build the extension",
    code: "npm run build   # outputs extension/dist",
  },
  {
    title: "Load it in Chrome",
    code: "Open chrome://extensions → enable Developer mode → “Load unpacked” → select extension/dist",
  },
  {
    title: "Fork your first text",
    code: "Sign in through Settings, then select text on a website → press Alt+Shift+F (or right-click → “Fork with AI”)",
  },
];

export default function InstallPage() {
  return (
    <main className="min-h-screen">
      <Navbar />
      <section className="mx-auto max-w-3xl px-5 pb-24 pt-32">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-accent-soft">Install</p>
        <h1 className="mt-3 text-4xl font-black tracking-tight text-fog md:text-5xl">Add FORK AI to Chrome</h1>
        <div className="mt-5 rounded-2xl border border-mint/30 bg-mint/10 p-5 text-sm leading-relaxed text-fog/90">
          <strong className="text-mint">Honest note:</strong> FORK AI is not published on the Chrome Web Store yet,
          so there is no store link to give you. Instead, install it as an unpacked developer extension — it takes
          a few minutes. Sign in through Settings to get five free texts per day.
        </div>

        <ol className="mt-10 space-y-6">
          {STEPS.map((s, i) => (
            <li key={s.title} className="rounded-3xl border border-line bg-surface p-6">
              <div className="flex items-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-accent/20 text-sm font-black text-accent-soft">
                  {i + 1}
                </span>
                <h2 className="text-base font-bold text-fog">{s.title}</h2>
              </div>
              <pre className="fork-scroll mt-4 overflow-x-auto rounded-xl bg-ink p-4 text-xs leading-relaxed text-fog/80">
                <code>{s.code}</code>
              </pre>
            </li>
          ))}
        </ol>

        <div className="mt-10 grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-line bg-surface p-5">
            <Terminal size={18} className="text-accent-soft" />
            <h3 className="mt-3 text-sm font-bold text-fog">Start the local API</h3>
            <pre className="fork-scroll mt-2 overflow-x-auto rounded-lg bg-ink p-3 text-[11px] text-fog/80">
              {"cd backend\npython -m venv .venv && source .venv/bin/activate\npip install -r requirements.txt\nuvicorn app.main:app --reload --port 8000"}
            </pre>
            <p className="mt-2 text-xs text-muted">
              Configure backend/.env and apply the database migration first.
            </p>
          </div>
          <div className="rounded-2xl border border-line bg-surface p-5">
            <Puzzle size={18} className="text-mint" />
            <h3 className="mt-3 text-sm font-bold text-fog">Customize the shortcut</h3>
            <p className="mt-2 text-xs leading-relaxed text-muted">
              chrome://extensions → FORK AI → Details → Keyboard shortcuts. Default:{" "}
              <kbd className="rounded bg-ink px-1.5 py-0.5 text-[10px] text-fog">Alt+Shift+F</kbd>. Full settings live
              in the extension&apos;s options page.
            </p>
            <ul className="mt-3 space-y-1.5 text-xs text-muted">
              {["Account and plan", "Theme, language, exclusions", "Usage stats & privacy controls"].map((t) => (
                <li key={t} className="flex items-center gap-1.5">
                  <CheckCircle2 size={12} className="text-mint" /> {t}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-10 text-center">
          <Link
            href="/#pricing"
            className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-6 py-3 text-sm font-semibold text-fog transition hover:border-accent/60"
          >
            See pricing
          </Link>
        </div>
      </section>
      <Footer />
    </main>
  );
}
