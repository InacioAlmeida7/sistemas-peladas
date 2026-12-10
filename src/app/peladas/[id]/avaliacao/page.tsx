"use client";

import { use, useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowLeft, Award, Lock, Star, Trophy } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/components/AuthProvider";
import { StatusBadge } from "@/components/StatusBadge";

interface PresenteInfo {
  usuarioId: string;
  nome: string;
  presente: boolean;
  posicao: { nome: string } | null;
}

interface CandidatoMVP {
  usuarioId: string;
  nome: string;
  posicao: string;
  votos: number;
  percentual: number;
}

export default function AvaliacaoMvpPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { user } = useAuth();

  const [statusPelada, setStatusPelada] = useState<string>("");
  const [grupoNome, setGrupoNome] = useState<string>("Pelada");
  const [presentes, setPresentes] = useState<PresenteInfo[]>([]);
  const [avaliadoId, setAvaliadoId] = useState<string>("");

  const [ataque, setAtaque] = useState(4);
  const [defesa, setDefesa] = useState(4);
  const [criacao, setCriacao] = useState(4);
  const [pontualidade, setPontualidade] = useState(5);

  const [candidatosMvp, setCandidatosMvp] = useState<CandidatoMVP[]>([]);
  const [totalVotosMvp, setTotalVotosMvp] = useState(0);
  const [meuVotoId, setMeuVotoId] = useState<string | null>(null);
  const [mvpSelecionado, setMvpSelecionado] = useState<string>("");

  const [carregando, setCarregando] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState<string | null>(null);

  const carregarDados = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      const [resPel, resMvp] = await Promise.all([
        fetch(`/api/peladas/${id}`, { cache: "no-store" }),
        fetch(`/api/peladas/${id}/voto-mvp`, { cache: "no-store" }),
      ]);

      if (resPel.ok) {
        const dPel = await resPel.json();
        const p = dPel.pelada;
        setStatusPelada(p.status);
        setGrupoNome(p.grupo.nome);
        const listaPresentes = (p.inscricoes ?? []).filter(
          (i: PresenteInfo) => i.presente,
        );
        setPresentes(listaPresentes);
        const primeiroOutro = listaPresentes.find(
          (item: PresenteInfo) => item.usuarioId !== user?.id,
        );
        if (primeiroOutro && !avaliadoId) {
          setAvaliadoId(primeiroOutro.usuarioId);
        }
      }

      if (resMvp.ok) {
        const dMvp = await resMvp.json();
        setCandidatosMvp(dMvp.candidatos ?? []);
        setTotalVotosMvp(dMvp.totalVotos ?? 0);
        setMeuVotoId(dMvp.meuVotoId ?? null);
        if (dMvp.meuVotoId) {
          setMvpSelecionado(dMvp.meuVotoId);
        } else {
          const primeiroCandidato = (dMvp.candidatos ?? []).find(
            (c: CandidatoMVP) => c.usuarioId !== user?.id,
          );
          if (primeiroCandidato && !mvpSelecionado) {
            setMvpSelecionado(primeiroCandidato.usuarioId);
          }
        }
      }
    } finally {
      setCarregando(false);
    }
  }, [avaliadoId, id, mvpSelecionado, user?.id]);

  useEffect(() => {
    void carregarDados();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, user?.id]);

  const mediaAtual = useMemo(() => {
    return (
      ataque * 0.3 +
      defesa * 0.25 +
      criacao * 0.25 +
      pontualidade * 0.2
    ).toFixed(2);
  }, [ataque, defesa, criacao, pontualidade]);

  const outrosPresentes = useMemo(
    () => presentes.filter((p) => p.usuarioId !== user?.id),
    [presentes, user?.id],
  );

  async function handleSalvarAvaliacao(e: FormEvent) {
    e.preventDefault();
    if (!avaliadoId) return;
    setErro(null);
    setSucesso(null);
    setEnviando(true);
    try {
      const res = await fetch(`/api/peladas/${id}/avaliacoes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          avaliadoId,
          ataque,
          defesa,
          criacao,
          pontualidade,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErro(data.error ?? "Erro ao salvar avaliação.");
        return;
      }
      setSucesso(data.mensagem ?? "Avaliação salva!");
    } finally {
      setEnviando(false);
    }
  }

  async function handleConfirmarMVP(e: FormEvent) {
    e.preventDefault();
    if (!mvpSelecionado) return;
    setErro(null);
    setSucesso(null);
    setEnviando(true);
    try {
      const res = await fetch(`/api/peladas/${id}/voto-mvp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ votadoId: mvpSelecionado }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErro(data.error ?? "Erro ao registrar voto de MVP.");
        return;
      }
      setCandidatosMvp(data.candidatos ?? []);
      setTotalVotosMvp(data.totalVotos ?? 0);
      setMeuVotoId(data.meuVotoId ?? mvpSelecionado);
      setSucesso(data.mensagem ?? "Voto de MVP registrado!");
    } finally {
      setEnviando(false);
    }
  }

  const criterios = [
    { label: "Ataque (peso 30%)", value: ataque, setter: setAtaque },
    { label: "Defesa (peso 25%)", value: defesa, setter: setDefesa },
    { label: "Criação (peso 25%)", value: criacao, setter: setCriacao },
    { label: "Pontualidade (peso 20%)", value: pontualidade, setter: setPontualidade },
  ];

  return (
    <AppShell title="Avaliação & MVP" subtitle={grupoNome}>
      <div className="mb-4">
        <Link
          href={`/peladas/${id}`}
          className="inline-flex min-h-10 items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Voltar para a Pelada</span>
        </Link>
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
          <div className="h-64 animate-pulse rounded-2xl bg-slate-200" />
          <div className="h-56 animate-pulse rounded-2xl bg-slate-200" />
        </div>
      ) : statusPelada !== "CONCLUIDA" ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-center shadow-xs">
          <Lock className="mx-auto h-9 w-9 text-amber-600" aria-hidden="true" />
          <h2 className="mt-3 font-display text-lg font-bold text-slate-900">
            Avaliações ainda bloqueadas
          </h2>
          <p className="mt-1 text-sm text-slate-700">
            O organizador precisa confirmar a chamada e finalizar a partida para liberar as notas (1–5) e a votação MVP.
          </p>
          <Link
            href={`/peladas/${id}/chamada`}
            className="mt-4 inline-flex min-h-11 items-center rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white"
          >
            Ir para Chamada e Sorteio
          </Link>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Card Avaliação Pós-Jogo (Tela 6) */}
          <form
            onSubmit={handleSalvarAvaliacao}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="flex items-center gap-2 font-display text-base font-bold text-slate-900">
                  <Star className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                  <span>Avaliar Atleta Presente</span>
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Critérios (notas inteiras de 1 a 5 • Média ponderada)
                </p>
              </div>
              <StatusBadge tone="emerald">RN15</StatusBadge>
            </div>

            {!user ? (
              <p className="mt-4 text-sm text-slate-600">
                <Link href="/login" className="font-semibold text-emerald-700 underline">
                  Faça login
                </Link>{" "}
                para avaliar seus colegas de quadra.
              </p>
            ) : outrosPresentes.length === 0 ? (
              <p className="mt-4 text-sm text-slate-600">
                Não há outros atletas presentes disponíveis para avaliação.
              </p>
            ) : (
              <div className="mt-4 space-y-4">
                <div>
                  <label htmlFor="av-atleta" className="block text-sm font-semibold text-slate-800">
                    Selecionar atleta
                  </label>
                  <select
                    id="av-atleta"
                    value={avaliadoId}
                    onChange={(e) => setAvaliadoId(e.target.value)}
                    className="mt-1.5 min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3 text-base font-medium"
                  >
                    {outrosPresentes.map((p) => (
                      <option key={p.usuarioId} value={p.usuarioId}>
                        {p.nome}
                        {p.posicao ? ` (${p.posicao.nome})` : ""}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-3">
                  {criterios.map((crit) => (
                    <div
                      key={crit.label}
                      className="flex flex-wrap items-center justify-between gap-2"
                    >
                      <span className="text-sm font-medium text-slate-700">{crit.label}</span>
                      <div className="flex gap-1.5" role="group" aria-label={crit.label}>
                        {[1, 2, 3, 4, 5].map((nota) => (
                          <button
                            key={nota}
                            type="button"
                            onClick={() => crit.setter(nota)}
                            aria-pressed={crit.value === nota}
                            className={`font-mono-num min-h-11 min-w-11 rounded-xl text-sm font-bold transition ${
                              crit.value === nota
                                ? "bg-emerald-600 text-white shadow-xs"
                                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                            }`}
                          >
                            {nota}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>

                <button
                  type="submit"
                  disabled={enviando}
                  className="font-mono-num min-h-12 w-full rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  {enviando
                    ? "Salvando..."
                    : `Salvar Avaliação (Média ${mediaAtual.replace(".", ",")} pts)`}
                </button>
              </div>
            )}
          </form>

          {/* Destaque Votação MVP (Tela 6) */}
          <form
            onSubmit={handleConfirmarMVP}
            className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5 shadow-xs"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="flex items-center gap-2 font-display text-base font-bold text-amber-950">
                  <Trophy className="h-4 w-4 text-amber-600" aria-hidden="true" />
                  <span>DESTAQUE: Votação MVP da Pelada</span>
                </h2>
                <p className="mt-0.5 text-xs text-amber-900">
                  1 voto por presente • Autovoto bloqueado (RN17) • Total de votos: {totalVotosMvp}
                </p>
              </div>
              {meuVotoId ? (
                <StatusBadge tone="emerald" icon={<Award className="h-3 w-3" aria-hidden="true" />}>
                  Voto computado
                </StatusBadge>
              ) : null}
            </div>

            <div className="mt-4 space-y-2">
              {candidatosMvp.map((cand) => {
                const isSelf = user?.id === cand.usuarioId;
                const selecionado = mvpSelecionado === cand.usuarioId;
                return (
                  <label
                    key={cand.usuarioId}
                    className={`block rounded-xl border bg-white p-3 transition ${
                      isSelf
                        ? "cursor-not-allowed border-slate-200 opacity-65"
                        : selecionado
                          ? "cursor-pointer border-amber-500 ring-1 ring-amber-400"
                          : "cursor-pointer border-slate-200 hover:border-amber-300"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <input
                          type="radio"
                          name="mvpVotado"
                          disabled={isSelf || Boolean(meuVotoId)}
                          checked={selecionado}
                          onChange={() => setMvpSelecionado(cand.usuarioId)}
                          className="h-4 w-4 accent-amber-600"
                        />
                        <span className="text-sm font-semibold text-slate-900">
                          {cand.nome} ({cand.posicao})
                          {isSelf ? " — Você" : ""}
                        </span>
                      </div>
                      <span className="font-mono-num text-xs font-bold text-amber-800">
                        {cand.votos} {cand.votos === 1 ? "voto" : "votos"} • {cand.percentual}%
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-amber-500 transition-all"
                        style={{ width: `${cand.percentual}%` }}
                      />
                    </div>
                  </label>
                );
              })}
            </div>

            {user && !meuVotoId ? (
              <button
                type="submit"
                disabled={enviando || !mvpSelecionado}
                className="mt-4 min-h-12 w-full rounded-xl bg-amber-500 px-4 text-sm font-bold text-slate-950 hover:bg-amber-400 disabled:opacity-60"
              >
                Confirmar Voto de MVP
              </button>
            ) : null}
          </form>
        </div>
      )}
    </AppShell>
  );
}
