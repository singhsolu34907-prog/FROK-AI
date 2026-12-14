import { GitFork } from "lucide-react";

export function ForkLogo({ size = 28 }: { size?: number }) {
  return (
    <span
      className="inline-flex items-center justify-center rounded-xl bg-gradient-to-br from-accent to-[#6d28d9] shadow-[0_8px_24px_rgba(139,92,246,0.45)]"
      style={{ width: size + 8, height: size + 8 }}
    >
      <GitFork size={size} strokeWidth={2.4} className="text-white" />
    </span>
  );
}

export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`flex items-center gap-2.5 ${className}`}>
      <ForkLogo />
      <span className="text-lg font-extrabold tracking-tight text-fog">
        FORK<span className="text-accent-soft"> AI</span>
      </span>
    </span>
  );
}
