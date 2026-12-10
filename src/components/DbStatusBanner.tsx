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
      className="mb-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950 shadow-xs"
    >
      <div className="flex items-start gap-3">
        <DatabaseZap className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" aria-hidden="true" />
        <div className="space-y-1">
          <p className="font-semibold">
            {health.database === "unconfigured"
              ? "Banco de dados PostgreSQL ainda não conectado"
              : "Atenção na conexão com o PostgreSQL"}
          </p>
          <p className="text-xs leading-relaxed text-amber-900">
            {health.database === "unconfigured"
              ? "Conecte um banco Postgres (Neon ou Prisma Postgres) na aba Storage da Vercel e defina DATABASE_URL para habilitar cadastros, inscrições e rateio Pix."
              : health.message}
          </p>
        </div>
      </div>
    </aside>
  );
}
