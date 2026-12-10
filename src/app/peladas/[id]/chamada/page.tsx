"use client";

import { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardCheck,
  Flag,
  RefreshCw,
  Shuffle,
  Users,
  XCircle,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/components/AuthProvider";
import { StatusBadge } from "@/components/StatusBadge";

interface EquipeItem {
  id: string;
  nome: string;
  nivelMedio: number;
  jogadores: Array<{
    id: string;
    nome: string;
    nivel: number;
    posicao: { nome: string; sigla: string } | null;
  }>;
}

interface PeladaChamadaInfo {
  id: string;
  adminId: string;
  status: "ABERTA" | "EM_ANDAMENTO" | "CONCLUIDA" | "CANCELADA";
  presencasConfirmadas: boolean;
  grupo: { nome: string; esporte: { nome: string } };
  inscricoes: Array<{
    id: string;
    usuarioId: string;
    nome: string;
    presente: boolean;
    posicao: { nome: string; sigla: string } | null;
    mediaHistorica: number;
  }>;
}

const TEAM_STYLES = [
  { border: "border-blue-200 bg-blue-50/70", badge: "bg-blue-600 text-white" },
  { border: "border-emerald-200 bg-emerald-50/70", badge: "bg-emerald-600 text-white" },
  { border: "border-amber-200 bg-amber-50/70", badge: "bg-amber-500 text-slate-950" },
  { border: "border-slate-300 bg-slate-50", badge: "bg-slate-800 text-white" },
];

export default function ChamadaSorteioPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { user } = useAuth();

  const [pelada, setPelada] = useState<PeladaChamadaInfo | null>(null);
  const [presencas, setPresencas] = useState<Record<string, boolean>>({});
  const [equipes, setEquipes] = useState<EquipeItem[]>([]);
  const [numEquipes, setNumEquipes] = useState("2");
  const [carregando, setCarregando] = useState(true);
  const [processando, setProcessando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState<string | null>(null);

  const carregarDados = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      const [resPel, resEq] = await Promise.all([
        fetch(`/api/peladas/${id}`, { cache: "no-store" }),
        fetch(`/api/peladas/${id}/equipes`, { cache: "no-store" }),
      ]);
      if (resPel.ok) {
        const dPel = await resPel.json();
        const p: PeladaChamadaInfo = dPel.pelada;
        setPelada(p);
        const mapa: Record<string, boolean> = {};
        for (const ins of p.inscricoes) {
          mapa[ins.usuarioId] = p.presencasConfirmadas ? ins.presente : true;
        }
        setPresencas(mapa);
      } else {
        const err = await resPel.json().catch(() => null);
        setErro(err?.error ?? "Erro ao carregar chamada.");
      }
      if (resEq.ok) {
        const dEq = await resEq.json();
        setEquipes(dEq.equipes ?? []);
      }
    } finally {
      setCarregando(false);
    }
  }, [id]);

  useEffect(() => {
    void carregarDados();
  }, [carregarDados]);

  const isOrganizador = Boolean(user && pelada && user.id === pelada.adminId);

  async function handleSalvarChamada() {
    if (!pelada) return;
    setErro(null);
    setSucesso(null);
    setProcessando(true);
    try {
      const lista = pelada.inscricoes.map((ins) => ({
        usuarioId: ins.usuarioId,
        presente: Boolean(presencas[ins.usuarioId]),
      }));
      const res = await fetch(`/api/peladas/${pelada.id}/presencas`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ presencas: lista }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErro(data.error ?? "Não foi possível salvar a chamada.");
        return;
      }
      setSucesso(data.mensagem ?? "Chamada confirmada.");
      await carregarDados();
    } finally {
      setProcessando(false);
    }
  }

  async function handleSortearEquipes() {
    if (!pelada) return;
    setErro(null);
    setSucesso(null);
    setProcessando(true);
    try {
      const res = await fetch(`/api/peladas/${pelada.id}/sortear`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ numEquipes: Number(numEquipes) }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErro(data.error ?? "Erro ao sortear equipes.");
        return;
      }
      setSucesso(data.mensagem ?? "Equipes sorteadas!");
      setEquipes(data.equipes ?? []);
    } finally {
      setProcessando(false);
    }
  }

  async function handleFinalizarPartida() {
    if (!pelada) return;
    setErro(null);
    setSucesso(null);
    setProcessando(true);
    try {
      const res = await fetch(`/api/peladas/${pelada.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "CONCLUIDA" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErro(data.error ?? "Não foi possível finalizar a partida.");
        return;
      }
      setSucesso("Partida finalizada! Avaliação pós-jogo e votação MVP liberadas.");
      await carregarDados();
    } finally {
      setProcessando(false);
    }
  }

  return (
    <AppShell
      title="Chamada e Sorteio"
      subtitle={pelada ? `${pelada.grupo.nome} • ${pelada.grupo.esporte.nome}` : "Carregando..."}
    >
      <div className="mb-4 flex items-center justify-between gap-2">
        <Link
          href={`/peladas/${id}`}
          className="inline-flex min-h-10 items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Detalhes da Pelada</span>
        </Link>
        {pelada?.status === "CONCLUIDA" ? (
          <Link
            href={`/peladas/${id}/avaliacao`}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-amber-500 px-3 text-xs font-semibold text-slate-950 hover:bg-amber-400"
          >
            <span>Avaliar Atletas &amp; MVP</span>
          </Link>
        ) : null}
      </div>

      {erro ? (
        <div role="alert" className="mb-4 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm font-medium text-rose-900">
          {erro}
        </div>
      ) : null}

      {sucesso ? (
        <div role="status" aria-live="polite" className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm font-medium text-emerald-900">
          {sucesso}
        </div>
      ) : null}

      {carregando ? (
        <div className="space-y-4">
          <div className="h-52 animate-pulse rounded-2xl bg-slate-200" />
          <div className="h-48 animate-pulse rounded-2xl bg-slate-200" />
        </div>
      ) : pelada ? (
        <div className="space-y-5">
          {/* 1. Chamada de Presença (RN12) */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 font-display text-base font-bold text-slate-900">
                <ClipboardCheck className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                <span>1. Chamada de Presença (RN12)</span>
              </h2>
              <StatusBadge tone={pelada.presencasConfirmadas ? "emerald" : "amber"}>
                {pelada.presencasConfirmadas ? "CONCLUÍDA" : "PENDENTE"}
              </StatusBadge>
            </div>

            {pelada.inscricoes.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">Não há atletas inscritos para chamada.</p>
            ) : (
              <ul className="mt-3 divide-y divide-slate-100">
                {pelada.inscricoes.map((ins) => {
                  const estaPresente = Boolean(presencas[ins.usuarioId]);
                  return (
                    <li key={ins.id} className="flex items-center justify-between gap-3 py-2.5">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {ins.nome}
                          {ins.posicao ? ` (${ins.posicao.nome})` : ""}
                        </p>
                        <p className="font-mono-num text-xs text-slate-500">
                          Média histórica: {ins.mediaHistorica.toFixed(2)}
                        </p>
                      </div>

                      {isOrganizador ? (
                        <button
                          type="button"
                          onClick={() =>
                            setPresencas((prev) => ({
                              ...prev,
                              [ins.usuarioId]: !estaPresente,
                            }))
                          }
                          aria-pressed={estaPresente}
                          className={`inline-flex min-h-10 items-center gap-1.5 rounded-full px-3.5 text-xs font-bold transition ${
                            estaPresente
                              ? "bg-emerald-100 text-emerald-800 ring-1 ring-emerald-300"
                              : "bg-rose-100 text-rose-800 ring-1 ring-rose-300"
                          }`}
                        >
                          {estaPresente ? (
                            <>
                              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>PRESENTE</span>
                            </>
                          ) : (
                            <>
                              <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>FALTA (+1)</span>
                            </>
                          )}
                        </button>
                      ) : (
                        <StatusBadge tone={ins.presente ? "emerald" : "rose"}>
                          {ins.presente ? "PRESENTE" : pelada.presencasConfirmadas ? "FALTA" : "AGUARDANDO"}
                        </StatusBadge>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}

            {isOrganizador && pelada.inscricoes.length > 0 ? (
              <div className="mt-4 space-y-2.5">
                <button
                  type="button"
                  disabled={processando}
                  onClick={() => void handleSalvarChamada()}
                  className="min-h-12 w-full rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  {processando ? "Salvando..." : "Salvar Chamada de Presença"}
                </button>

                <div className="flex flex-wrap items-center gap-2">
                  <label htmlFor="qtd-equipes" className="text-xs font-semibold text-slate-700">
                    Qtd. de times:
                  </label>
                  <select
                    id="qtd-equipes"
                    value={numEquipes}
                    onChange={(e) => setNumEquipes(e.target.value)}
                    className="min-h-11 rounded-xl border border-slate-300 bg-white px-3 text-sm font-semibold"
                  >
                    <option value="2">2 equipes</option>
                    <option value="3">3 equipes</option>
                    <option value="4">4 equipes</option>
                  </select>
                  <button
                    type="button"
                    disabled={processando || !pelada.presencasConfirmadas}
                    onClick={() => void handleSortearEquipes()}
                    className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600"
                  >
                    {equipes.length > 0 ? (
                      <RefreshCw className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Shuffle className="h-4 w-4" aria-hidden="true" />
                    )}
                    <span>
                      {equipes.length > 0
                        ? "Refazer Sorteio Equilibrado"
                        : "Sortear Equipes Equilibradas"}
                    </span>
                  </button>
                </div>

                {!pelada.presencasConfirmadas ? (
                  <p className="text-xs font-medium text-amber-800">
                    Trava RN12 ativa: salve a chamada de presença para desbloquear o sorteio.
                  </p>
                ) : null}
              </div>
            ) : null}
          </section>

          {/* 2. Equipes Sorteadas */}
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 font-display text-base font-bold text-slate-900">
              <Users className="h-4 w-4 text-blue-600" aria-hidden="true" />
              <span>2. Composição das Equipes</span>
            </h2>

            {equipes.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-600 shadow-xs">
                Nenhuma equipe sorteada ainda para esta pelada.
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {equipes.map((eq, idx) => {
                  const style = TEAM_STYLES[idx % TEAM_STYLES.length];
                  return (
                    <article
                      key={eq.id}
                      className={`rounded-2xl border p-4 shadow-xs ${style.border}`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-display text-base font-bold text-slate-900">
                          {eq.nome}
                        </h3>
                        <span
                          className={`font-mono-num rounded-full px-3 py-1 text-xs font-bold ${style.badge}`}
                        >
                          Nível {eq.nivelMedio.toFixed(2).replace(".", ",")}
                        </span>
                      </div>

                      <ul className="mt-3 space-y-1.5 text-sm text-slate-800">
                        {eq.jogadores.map((jog) => (
                          <li key={jog.id} className="flex items-center justify-between gap-2">
                            <span>
                              • {jog.nome}
                              {jog.posicao ? ` — ${jog.posicao.nome}` : ""}
                            </span>
                            <span className="font-mono-num text-xs font-semibold text-slate-600">
                              ({jog.nivel.toFixed(1).replace(".", ",")})
                            </span>
                          </li>
                        ))}
                      </ul>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {isOrganizador && pelada.status !== "CONCLUIDA" && pelada.status !== "CANCELADA" ? (
            <button
              type="button"
              disabled={processando || !pelada.presencasConfirmadas}
              onClick={() => void handleFinalizarPartida()}
              className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600"
            >
              <Flag className="h-4 w-4" aria-hidden="true" />
              <span>Finalizar Partida e Liberar Avaliação</span>
            </button>
          ) : null}
        </div>
      ) : null}
    </AppShell>
  );
}
