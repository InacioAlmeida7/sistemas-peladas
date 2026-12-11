import type { ReactNode } from "react";

export type BadgeTone =
  | "blue"
  | "yellow"
  | "ink"
  | "ok"
  | "danger"
  | "outline"
  | "emerald"
  | "amber"
  | "rose"
  | "slate";

const TONE_CLASSES: Record<BadgeTone, string> = {
  blue: "bg-[var(--color-accent-blue)] text-white",
  yellow: "bg-[var(--color-accent-yellow)] text-[var(--color-ink)] font-bold",
  ink: "bg-[var(--color-ink)] text-white",
  ok: "bg-[var(--color-ok)] text-white",
  danger: "bg-[var(--color-danger)] text-white",
  outline:
    "bg-[var(--color-surface)] text-[var(--color-ink-2)] border border-[var(--color-rule)]",
  // Aliases semânticos compatíveis com as chamadas existentes
  emerald: "bg-[var(--color-ok)] text-white",
  amber: "bg-[var(--color-accent-yellow)] text-[var(--color-ink)] font-bold",
  rose: "bg-[var(--color-danger)] text-white",
  slate: "bg-[var(--color-paper-2)] text-[var(--color-ink-2)] border border-[var(--color-rule)]",
};

interface StatusBadgeProps {
  tone?: BadgeTone;
  children: ReactNode;
  icon?: ReactNode;
  className?: string;
}

export function StatusBadge({
  tone = "outline",
  children,
  icon,
  className = "",
}: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-[4px] px-2 py-0.5 text-xs font-semibold leading-5 ${TONE_CLASSES[tone]} ${className}`}
    >
      {icon}
      <span>{children}</span>
    </span>
  );
}
