import Link from "next/link";
import { Wordmark } from "./brand";

const links = [
  { href: "#how-it-works", label: "How it works" },
  { href: "#features", label: "Features" },
  { href: "#privacy", label: "Privacy" },
  { href: "#pricing", label: "Pricing" },
  { href: "#faq", label: "FAQ" },
];

export function Navbar() {
  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-line bg-ink/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
        <Link href="/" aria-label="FORK AI home">
          <Wordmark />
        </Link>
        <nav className="hidden items-center gap-7 md:flex">
          {links.map((l) => (
            <a key={l.href} href={l.href} className="text-sm font-medium text-muted transition hover:text-fog">
              {l.label}
            </a>
          ))}
        </nav>
        <Link
          href="/install"
          className="rounded-full bg-accent px-4 py-2 text-sm font-semibold text-white shadow-[0_8px_24px_rgba(139,92,246,0.4)] transition hover:bg-accent-soft"
        >
          Add to Chrome
        </Link>
      </div>
    </header>
  );
}
