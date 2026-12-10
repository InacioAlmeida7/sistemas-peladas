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
          <div className="h-56 animate-pulse rounded-2xl bg-slate-200" />
        ) : erro ? (
          <div className="rounded-2xl border border-rose-200 bg-white p-6 text-center shadow-xs">
            <AlertCircle className="mx-auto h-10 w-10 text-rose-600" aria-hidden="true" />
            <h2 className="mt-3 font-display text-lg font-bold text-slate-900">
              Convite não encontrado
            </h2>
            <p className="mt-1 text-sm text-slate-600">{erro}</p>
            <Link
              href="/"
              className="mt-5 inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white"
            >
              Ver Peladas Disponíveis
            </Link>
          </div>
        ) : dados ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <StatusBadge tone="blue">{dados.pelada.grupo.esporte.nome}</StatusBadge>
              <StatusBadge tone={dados.valido ? "emerald" : "rose"}>
                {dados.valido ? "CONVITE VÁLIDO" : "CONVITE INDISPONÍVEL"}
              </StatusBadge>
            </div>

            <h2 className="mt-3 font-display text-xl font-bold text-slate-900">
              {dados.pelada.grupo.nome}
            </h2>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-600">
              <MapPin className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
              <span>
                {dados.pelada.quadra.nome} — {dados.pelada.quadra.cidade}
              </span>
            </p>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-600">
              <CalendarDays className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
              <span className="font-mono-num">
                {new Date(dados.pelada.dataHora).toLocaleString("pt-BR")}
              </span>
            </p>

            {!dados.valido ? (
              <div
                role="alert"
                className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm font-medium text-rose-900"
              >
                {dados.motivo ?? "Este convite não está mais ativo (RN08/RN09)."}
              </div>
            ) : (
              <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs font-medium text-emerald-900">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
                <span>
                  Vagas preenchidas: {dados.pelada.totalInscritos}/{dados.pelada.limiteMaximo} • Usos do link:{" "}
                  {dados.link.totalUsado}/{dados.link.usoUnico ? 1 : dados.link.limiteUsos}
                </span>
              </div>
            )}

            <div className="mt-5 space-y-2.5">
              {dados.valido ? (
                <Link
                  href={`/peladas/${dados.pelada.id}?convite=${encodeURIComponent(dados.link.codigoHash)}`}
                  className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700"
                >
                  <span>Abrir Pelada e Garantir Vaga</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              ) : null}
              <Link
                href="/"
                className="inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Voltar ao Painel
              </Link>
            </div>
          </div>
        ) : null}
      </div>
    </AppShell>
  );
}
