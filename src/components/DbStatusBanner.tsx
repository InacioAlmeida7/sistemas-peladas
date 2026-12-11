"use client";

import { useEffect, useState } from "react";
import { DatabaseZap } from "lucide-react";

interface HealthResponse {
  database?: "ok" | "unconfigured" | "error";
  message?: string;
}

export function DbStatusBanner() {
  const [health, setHealth] = useState<HealthResponse | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/health", { cache: "no-store" })
      .then((res) => res.json())
      .then((data: HealthResponse) => {
        if (active) setHealth(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  if (!health || health.database === "ok") {
    return null;
  }

  return (
    <aside
      role="status"
      aria-live="polite"
      className="mb-4 rounded-[6px] border border-[var(--color-rule)] border-l-4 border-l-[var(--color-accent-yellow-deep)] bg-[var(--color-accent-yellow-tint)] px-4 py-3 text-sm text-[var(--color-ink)]"
    >
      <div className="flex items-start gap-3">
        <DatabaseZap
          className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-ink)]"
          aria-hidden="true"
        />
        <div className="space-y-0.5">
          <p className="font-semibold">
            {health.database === "unconfigured"
              ? "Banco de dados PostgreSQL ainda não conectado"
              : "Atenção na conexão com o PostgreSQL"}
          </p>
          <p className="text-xs leading-relaxed text-[var(--color-ink-2)]">
            {health.database === "unconfigured"
              ? "Conecte um banco Postgres na aba Storage da Vercel e defina DATABASE_URL para habilitar cadastros, inscrições e rateio Pix."
              : health.message}
          </p>
        </div>
      </div>
    </aside>
  );
}
