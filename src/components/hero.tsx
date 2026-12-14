import Link from "next/link";
import { ArrowRight, Play, Puzzle, ShieldCheck } from "lucide-react";
import { ProductPreview } from "./product-preview";

export function Hero() {
  return (
    <section className="relative overflow-hidden pb-20 pt-36 md:pt-44">
      <div className="pointer-events-none absolute -top-40 left-1/2 h-[560px] w-[900px] -translate-x-1/2 rounded-full bg-accent/20 blur-[140px]" />
      <div className="relative mx-auto grid max-w-6xl items-center gap-14 px-5 lg:grid-cols-[1.05fr_0.95fr]">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-medium text-muted">
            <span className="h-1.5 w-1.5 rounded-full bg-mint" />
            5 free texts every day
          </div>
          <h1 className="mt-6 text-[clamp(2.6rem,6vw,4.6rem)] font-black leading-[1.02] tracking-tight text-fog">
            One thought.
            <br />
            <span className="bg-gradient-to-r from-accent-soft via-accent to-mint bg-clip-text text-transparent">
              Multiple possibilities.
            </span>
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted">
            Select anything you write. Explore three different ways to say it. Choose the one that feels
            right — without leaving Gmail, LinkedIn, WhatsApp Web or any page you work on.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Link
              href="/install"
              className="group inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3 text-sm font-semibold text-white shadow-[0_12px_32px_rgba(139,92,246,0.45)] transition hover:bg-accent-soft"
            >
              <Puzzle size={17} />
              Add to Chrome
              <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" />
            </Link>
            <a
              href="#pricing"
              className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-6 py-3 text-sm font-semibold text-fog transition hover:border-accent/60 hover:bg-panel"
            >
              <Play size={15} className="text-mint" />
              View pricing
            </a>
          </div>
          <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-xs font-medium text-muted">
            <span className="flex items-center gap-1.5">
              <ShieldCheck size={14} className="text-mint" /> Only selected text is processed
            </span>
            <span>Alt + Shift + F shortcut</span>
            <span>EN · HI · Hinglish</span>
          </div>
        </div>
        <ProductPreview />
      </div>
    </section>
  );
}
