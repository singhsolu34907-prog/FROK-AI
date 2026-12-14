import { Account } from "./Account";
import { useEffect, useState } from "react";
import {
  Check,
  GitFork,
  Globe,
  Keyboard,
  Moon,
  Sparkles,
} from "lucide-react";
import {
  getSettings,
  saveSettings,
  type Settings,
} from "../lib/storage";
import type { GenerationMode, Theme } from "../types";
import { MODE_LABELS } from "../types";

const MODES: GenerationMode[] = ["rewrite", "improve", "creative", "reply", "tone", "custom"];
const THEMES: Theme[] = ["dark", "light", "system"];
const LANGUAGES = ["auto", "en", "hi", "hinglish"];

function Section({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-white/10 bg-surface p-5">
      <h2 className="flex items-center gap-2 text-sm font-extrabold text-fog">
        {icon}
        {title}
      </h2>
      <div className="mt-4 space-y-4">{children}</div>
    </section>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold text-muted">{label}</span>
      {children}
    </label>
  );
}

const inputCls =
  "w-full rounded-lg border border-white/10 bg-ink px-3 py-2 text-sm text-fog outline-none focus:border-accent/70";
const selectCls = inputCls;

export function Options() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    void getSettings().then(setSettings);
  }, []);

  if (!settings) return <div className="p-8 text-sm text-muted">Loading settings…</div>;

  const update = (patch: Partial<Settings>) => setSettings({ ...settings, ...patch });

  const save = async () => {
    await saveSettings(settings);
    setSaved(true);
    setTimeout(() => setSaved(false), 1500);
  };

  return (
    <main className="mx-auto max-w-2xl space-y-5 px-5 py-10">
      <header className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-accent to-[#6d28d9]">
          <GitFork size={20} className="text-white" strokeWidth={2.5} />
        </span>
        <div>
          <h1 className="text-xl font-black tracking-tight">FORK AI Settings</h1>
          <p className="text-xs text-muted">One thought. Multiple possibilities.</p>
        </div>
        <button
          onClick={save}
          className="ml-auto flex items-center gap-1.5 rounded-full bg-accent px-5 py-2 text-xs font-bold text-white transition hover:bg-accentsoft"
        >
          {saved ? <Check size={13} /> : null}
          {saved ? "Saved" : "Save"}
        </button>
      </header>

      <Section title="Account" icon={<Globe size={15} className="text-accentsoft" />}>
        <Account />
      </Section>

      <Section title="Keyboard shortcut" icon={<Keyboard size={15} className="text-accentsoft" />}>
        <p className="text-xs leading-relaxed text-muted">
          Default trigger: <kbd className="rounded bg-ink px-1.5 py-0.5 text-[11px] font-semibold">Alt+Shift+F</kbd>.
          You can remap it in Chrome.
        </p>
        <button
          onClick={() => void chrome.tabs.create({ url: "chrome://extensions/shortcuts" })}
          className="rounded-lg border border-white/10 px-3 py-1.5 text-xs font-semibold text-fog hover:bg-ink"
        >
          Open chrome://extensions/shortcuts
        </button>
      </Section>

      <Section title="Generation" icon={<Sparkles size={15} className="text-accentsoft" />}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Default mode">
            <select className={selectCls} value={settings.defaultMode} onChange={(e) => update({ defaultMode: e.target.value as GenerationMode })}>
              {MODES.map((m) => (
                <option key={m} value={m}>
                  {MODE_LABELS[m]}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Preferred language">
            <select className={selectCls} value={settings.language} onChange={(e) => update({ language: e.target.value })}>
              {LANGUAGES.map((l) => (
                <option key={l} value={l}>
                  {l === "auto" ? "Auto-detect" : l}
                </option>
              ))}
            </select>
          </Field>
        </div>
      </Section>

      <Section title="Appearance & behavior" icon={<Moon size={15} className="text-accentsoft" />}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Theme">
            <select className={selectCls} value={settings.theme} onChange={(e) => update({ theme: e.target.value as Theme })}>
              {THEMES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </Field>

        </div>
        <label className="flex items-center gap-2 text-xs">
          <input type="checkbox" checked={settings.autoLive}
            onChange={e => update({ autoLive: e.target.checked })} />
          Automatically send selections to Groq for 3 choices. Each generation uses one text.
        </label>
        <Field label="Website exclusions (one hostname per line — extension stays inactive there)">
          <textarea
            className={`${inputCls} h-20 resize-y font-mono text-xs`}
            placeholder={"mail.google.com\nbanking.example.com"}
            value={settings.exclusions.join("\n")}
            onChange={(e) => update({ exclusions: e.target.value.split("\n").map((s) => s.trim()).filter(Boolean) })}
          />
        </Field>
      </Section>


    </main>
  );
}
