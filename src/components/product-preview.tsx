"use client";

import { motion } from "framer-motion";
import { Check, Copy, RefreshCw, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { ForkLogo } from "./brand";

const ORIGINAL = "Hey I didn't get your reply please check and tell me";

const CARDS = [
  {
    label: "Professional",
    text: "I wanted to follow up on my previous message. Please let me know when you have a chance.",
  },
  {
    label: "Friendly",
    text: "Hey! Just checking in to see if you got my message. Let me know when you're free.",
  },
  {
    label: "Concise",
    text: "Following up on my message. Any updates?",
  },
];

export function ProductPreview() {
  const [active, setActive] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setActive((a) => (a + 1) % CARDS.length), 2600);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="relative mx-auto w-full max-w-md">
      <div className="absolute -inset-8 rounded-[2.5rem] bg-gradient-to-br from-accent/25 via-transparent to-mint/15 blur-2xl" />
      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        className="relative rounded-3xl border border-line bg-surface/95 p-4 shadow-[0_32px_80px_rgba(0,0,0,0.55)]"
      >
        {/* Panel header */}
        <div className="flex items-center gap-2 border-b border-line pb-3">
          <ForkLogo size={18} />
          <span className="text-sm font-bold text-fog">FORK AI</span>
          <span className="rounded-full bg-white/5 px-2 py-0.5 text-[10px] font-semibold text-muted">9 words selected</span>
          <span className="ml-auto rounded-full bg-mint/10 px-2 py-0.5 text-[10px] font-semibold text-mint">EXAMPLE</span>
        </div>
        {/* Original */}
        <div className="mt-3 rounded-xl bg-ink/70 p-3">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted">Original</p>
          <p className="mt-1 text-[13px] italic text-muted">“{ORIGINAL}”</p>
        </div>
        {/* Result cards */}
        <div className="mt-3 space-y-2.5">
          {CARDS.map((c, i) => (
            <motion.div
              key={c.label}
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.25 + i * 0.18, duration: 0.5 }}
              className={`rounded-xl border p-3 transition-colors duration-500 ${
                active === i ? "border-accent/70 bg-accent/10" : "border-line bg-panel"
              }`}
            >
              <div className="flex items-center gap-1.5">
                <Sparkles size={12} className={active === i ? "text-accent-soft" : "text-muted"} />
                <span className="text-[11px] font-bold text-fog">{c.label}</span>
                {active === i && (
                  <span className="ml-auto flex items-center gap-1 rounded-full bg-mint/15 px-2 py-0.5 text-[10px] font-semibold text-mint">
                    <Check size={10} /> Applied
                  </span>
                )}
              </div>
              <p className="mt-1.5 text-[13px] leading-relaxed text-fog/90">{c.text}</p>
              <div className="mt-2 flex items-center gap-2 text-muted">
                <span className="text-[10px]">{c.text.split(/\s+/).length} words</span>
                <span className="ml-auto flex gap-2">
                  <Copy size={12} className="cursor-pointer hover:text-fog" />
                  <RefreshCw size={12} className="cursor-pointer hover:text-fog" />
                </span>
              </div>
            </motion.div>
          ))}
        </div>
        {/* Toolbar */}
        <div className="mt-3 flex items-center gap-2 border-t border-line pt-3 text-[11px] font-medium text-muted">
          <span className="rounded-md bg-white/5 px-2 py-1">Rewrite</span>
          <span className="rounded-md px-2 py-1">Improve</span>
          <span className="rounded-md px-2 py-1">Creative</span>
          <span className="ml-auto rounded-md bg-accent/20 px-2 py-1 text-accent-soft">Generate again</span>
        </div>
      </motion.div>
    </div>
  );
}
