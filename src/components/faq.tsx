"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";

const FAQS = [
  {
    q: "Does FORK AI read everything I type?",
    a: "FORK AI processes your selection when you request suggestions or enable automatic generation in Settings.",
  },
  {
    q: "What happens to my text on the server?",
    a: "The API sends selected text to Groq. We store account, subscription and usage data in Postgres. The app does not save your selected text or output history.",
  },
  {
    q: "Will it work in Gmail / LinkedIn / WhatsApp Web?",
    a: "Yes — those use editor adapters for textareas and contenteditable fields, and were tested during development. Google Docs and Google Sheets require separate integrations and are not supported in the MVP. For unsupported editors, FORK AI offers a reliable copy fallback instead of replacing text.",
  },
  {
    q: "Can it accidentally overwrite text I changed?",
    a: "No. The extension snapshots the editor when the panel opens. If the underlying text changed before you click Apply, you get a warning instead of a silent overwrite.",
  },
  {
    q: "Which languages are supported?",
    a: "English, Hindi, Hinglish and other mixed-language text. The source language is detected and preserved unless you explicitly request a change in a custom instruction.",
  },
  {
    q: "Is there a Chrome Web Store link?",
    a: "Not yet. Until the listing is live, use the developer installation instructions on the Install page: build the extension and load it unpacked in chrome://extensions.",
  },
  {
    q: "Does FORK AI ever send messages for me?",
    a: "Never. Applying a rewrite only edits the text field. Sending, posting or submitting is always your action.",
  },
];

export function Faq() {
  const [open, setOpen] = useState(0);
  return (
    <section id="faq" className="mx-auto max-w-3xl scroll-mt-24 px-5 py-24">
      <div className="text-center">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-accent-soft">FAQ</p>
        <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-fog md:text-4xl">Questions, answered</h2>
      </div>
      <div className="mt-10 space-y-3">
        {FAQS.map((f, i) => (
          <div key={f.q} className="overflow-hidden rounded-2xl border border-line bg-surface">
            <button
              onClick={() => setOpen(open === i ? -1 : i)}
              className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
            >
              <span className="text-sm font-bold text-fog">{f.q}</span>
              <ChevronDown
                size={16}
                className={`shrink-0 text-muted transition-transform ${open === i ? "rotate-180" : ""}`}
              />
            </button>
            {open === i && <p className="px-5 pb-5 text-sm leading-relaxed text-muted">{f.a}</p>}
          </div>
        ))}
      </div>
    </section>
  );
}
