import type { ReactNode } from "react";

export type BadgeTone = "emerald" | "amber" | "blue" | "rose" | "slate";

const TONE_CLASSES: Record<BadgeTone, string> = {
  emerald: "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200",
  amber: "bg-amber-50 text-amber-800 ring-1 ring-amber-200",
  blue: "bg-blue-50 text-blue-800 ring-1 ring-blue-200",
  rose: "bg-rose-50 text-rose-800 ring-1 ring-rose-200",
  slate: "bg-slate-100 text-slate-700 ring-1 ring-slate-200",
};

interface StatusBadgeProps {
  tone?: BadgeTone;
  children: ReactNode;
  icon?: ReactNode;
  className?: string;
}

export function StatusBadge({
  tone = "slate",
  children,
  icon,
  className = "",
}: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold tracking-wide ${TONE_CLASSES[tone]} ${className}`}
    >
      {icon}
      <span>{children}</span>
    </span>
  );
}
