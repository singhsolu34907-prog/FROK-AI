import Link from "next/link";
import { Wordmark } from "./brand";

export function Footer() {
  return (
    <footer className="border-t border-line bg-ink">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 md:grid-cols-[1.2fr_1fr_1fr_1fr]">
        <div>
          <Wordmark />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted">
            One thought. Multiple possibilities. Generate AI alternatives for anything you write — without
            leaving your workflow.
          </p>
        </div>
        {[
          { h: "Product", links: [["Features", "/#features"], ["Pricing", "/#pricing"], ["Install", "/install"]] },
          { h: "Resources", links: [["How it works", "/#how-it-works"], ["Privacy", "/#privacy"], ["FAQ", "/#faq"]] },
          { h: "Legal", links: [["Privacy promise", "/#privacy"], ["Data handling", "/#privacy"]] },
        ].map((col) => (
          <div key={col.h}>
            <h4 className="text-xs font-bold uppercase tracking-wider text-muted">{col.h}</h4>
            <ul className="mt-4 space-y-2.5">
              {col.links.map(([label, href]) => (
                <li key={label}>
                  <Link href={href} className="text-sm text-fog/80 transition hover:text-accent-soft">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-line py-6 text-center text-xs text-muted">
        © {new Date().getFullYear()} FORK AI.
      </div>
    </footer>
  );
}
