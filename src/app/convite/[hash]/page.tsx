"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { AlertCircle, ArrowRight, CalendarDays, CheckCircle2, MapPin } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { StatusBadge } from "@/components/StatusBadge";

interface ConviteResponse {
  valido: boolean;
  motivo: string | null;
  link: {
    codigoHash: string;
    dataExpiracao: string;
    usoUnico: boolean;
    limiteUsos: number;
    totalUsado: number;
  };
  pelada: {
    id: string;
    dataHora: string;
    limiteMaximo: number;
    status: string;
    valorQuadra: number;
    totalInscritos: number;
    totalFilaEspera: number;
    grupo: { nome: string; esporte: { nome: string } };
    quadra: { nome: string; endereco: string; cidade: string };
  };
}

export default function ConviteHashPage({
  params,
}: {
  params: Promise<{ hash: string }>;
}) {
  const { hash } = use(params);
  const [dados, setDados] = useState<ConviteResponse | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    fetch(`/api/convites/${encodeURIComponent(hash)}`, { cache: "no-store" })
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) {
          setErro(json.error ?? "Link de convite inválido.");
          return;
        }
        setDados(json);
      })
      .catch(() => setErro("Erro de conexão ao validar convite."))
      .finally(() => setCarregando(false));
  }, [hash]);

  return (
    <AppShell title="Convite para Pelada" subtitle={`Código ${hash}`}>
      <div className="mx-auto max-w-md">
        {carregando ? (
          <div className="h-56 animate-pulse rounded-[6px] bg-[var(--color-paper-2)]" />
        ) : erro ? (
          <div className="sheet border-l-4 border-l-[var(--color-danger)] p-6 text-center">
            <AlertCircle className="mx-auto h-10 w-10 text-[var(--color-danger)]" aria-hidden="true" />
            <h2 className="mt-3 font-display text-xl font-bold uppercase text-[var(--color-ink)]">
              Convite não encontrado
            </h2>
            <p className="mt-1 text-sm text-[var(--color-muted)]">{erro}</p>
            <Link href="/" className="btn-sport btn-mikasa-ink mt-5 w-full">
              Ver Peladas Disponíveis
            </Link>
          </div>
        ) : dados ? (
          <div className="sheet p-6">
            <div className="flex items-center justify-between gap-2">
              <StatusBadge tone="blue">{dados.pelada.grupo.esporte.nome}</StatusBadge>
              <StatusBadge tone={dados.valido ? "ok" : "danger"}>
                {dados.valido ? "Convite válido" : "Convite indisponível"}
              </StatusBadge>
            </div>

            <h2 className="mt-3 font-display text-2xl font-extrabold uppercase text-[var(--color-ink)]">
              {dados.pelada.grupo.nome}
            </h2>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-[var(--color-ink-2)]">
              <MapPin className="h-4 w-4 shrink-0 text-[var(--color-accent-blue)]" aria-hidden="true" />
              <span>
                {dados.pelada.quadra.nome}, {dados.pelada.quadra.cidade}
              </span>
            </p>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-[var(--color-ink-2)]">
              <CalendarDays className="h-4 w-4 shrink-0 text-[var(--color-accent-blue)]" aria-hidden="true" />
              <span className="font-mono-num">
                {new Date(dados.pelada.dataHora).toLocaleString("pt-BR")}
              </span>
            </p>

            {!dados.valido ? (
              <div
                role="alert"
                className="mt-4 rounded-[6px] border border-[var(--color-danger)] bg-[var(--color-danger-tint)] p-3.5 text-sm font-medium text-[var(--color-danger)]"
              >
                {dados.motivo ?? "Este convite não está mais ativo (RN08/RN09)."}
              </div>
            ) : (
              <div className="mt-4 flex items-center gap-2 rounded-[6px] border border-[var(--color-rule)] bg-[var(--color-paper-2)] p-3.5 text-xs font-semibold text-[var(--color-ink)]">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--color-ok)]" aria-hidden="true" />
                <span>
                  Vagas: {dados.pelada.totalInscritos}/{dados.pelada.limiteMaximo} | Usos do link:{" "}
                  {dados.link.totalUsado}/{dados.link.usoUnico ? 1 : dados.link.limiteUsos}
                </span>
              </div>
            )}

            <div className="mt-5 space-y-2.5">
              {dados.valido ? (
                <Link
                  href={`/peladas/${dados.pelada.id}?convite=${encodeURIComponent(dados.link.codigoHash)}`}
                  className="btn-sport btn-mikasa-blue w-full px-4 text-sm"
                >
                  <span>Abrir Pelada e Garantir Vaga</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              ) : null}
              <Link href="/" className="btn-sport btn-mikasa-outline w-full px-4 text-sm">
                Voltar ao Painel
              </Link>
            </div>
          </div>
        ) : null}
      </div>
    </AppShell>
  );
}
