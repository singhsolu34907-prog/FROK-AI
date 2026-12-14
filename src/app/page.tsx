import { Navbar } from "@/components/navbar";
import { Hero } from "@/components/hero";
import { HowItWorks, SupportedApps, Features, Privacy } from "@/components/sections";
import { Pricing } from "@/components/pricing";
import { Faq } from "@/components/faq";
import { Footer } from "@/components/footer";
import Link from "next/link";
import { Puzzle } from "lucide-react";

export default function HomePage() {
  return (
    <main className="min-h-screen">
      <Navbar />
      <Hero />



      <HowItWorks />
      <SupportedApps />
      <Features />
      <Privacy />
      <Pricing />

      <section className="mx-auto max-w-6xl px-5 pb-24">
        <div className="relative overflow-hidden rounded-[2rem] border border-accent/40 bg-gradient-to-br from-accent/20 via-surface to-ink p-10 text-center md:p-16">
          <h2 className="text-3xl font-black tracking-tight text-fog md:text-5xl">
            One thought.
            <br />
            Multiple possibilities.
          </h2>
          <p className="mx-auto mt-4 max-w-lg text-base text-muted">
            Load the unpacked extension in Chrome and fork your first sentence in under a minute.
          </p>
          <Link
            href="/install"
            className="mt-8 inline-flex items-center gap-2 rounded-full bg-accent px-7 py-3.5 text-sm font-semibold text-white shadow-[0_12px_32px_rgba(139,92,246,0.45)] transition hover:bg-accent-soft"
          >
            <Puzzle size={17} />
            Add to Chrome — developer install
          </Link>
        </div>
      </section>

      <Faq />
      <Footer />
    </main>
  );
}
