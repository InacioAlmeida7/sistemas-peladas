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
      <div className="mb-3">
        <Link
          href={`/peladas/${id}`}
          className="inline-flex min-h-10 items-center gap-1.5 text-xs font-bold text-[var(--color-accent-blue)] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Voltar para a Pelada</span>
        </Link>
      </div>

      {erro ? (
        <div role="alert" className="mb-4 rounded-[6px] border border-[var(--color-danger)] bg-[var(--color-danger-tint)] p-3.5 text-sm font-medium text-[var(--color-danger)]">
          {erro}
        </div>
      ) : null}

      {sucesso ? (
        <div role="status" aria-live="polite" className="mb-4 rounded-[6px] border border-[var(--color-ok)] bg-white p-3.5 text-sm font-semibold text-[var(--color-ok)]">
          {sucesso}
        </div>
      ) : null}

      {carregando ? (
        <div className="h-64 animate-pulse rounded-[6px] bg-[var(--color-paper-2)]" />
      ) : statusPelada !== "CONCLUIDA" ? (
        <div className="sheet border-l-4 border-l-[var(--color-accent-yellow-deep)] p-6 text-center">
          <Lock className="mx-auto h-9 w-9 text-[var(--color-ink)]" aria-hidden="true" />
          <h2 className="mt-3 font-display text-xl font-bold uppercase text-[var(--color-ink)]">
            Avaliações ainda bloqueadas
          </h2>
          <p className="mt-1 text-sm text-[var(--color-muted)]">
            O organizador precisa confirmar a chamada e finalizar a partida para liberar as notas (1–5) e a votação MVP.
          </p>
          <Link href={`/peladas/${id}/chamada`} className="btn-sport btn-mikasa-blue mt-4 px-5 text-sm">
            Ir para Chamada e Sorteio
          </Link>
        </div>
      ) : (
        <div className="sheet grid divide-y divide-[var(--color-rule)] lg:grid-cols-2 lg:divide-x lg:divide-y-0">
          {/* Coluna 1: Avaliação Pós-Jogo */}
          <form onSubmit={handleSalvarAvaliacao} className="p-5">
            <div className="flex items-center justify-between gap-2 border-b border-[var(--color-rule)] pb-3">
              <div>
                <h2 className="flex items-center gap-2 font-display text-xl font-bold uppercase text-[var(--color-ink)]">
                  <Star className="h-4 w-4 text-[var(--color-accent-blue)]" aria-hidden="true" />
                  <span>Avaliar Atleta Presente</span>
                </h2>
                <p className="mt-0.5 text-xs text-[var(--color-muted)]">
                  Notas inteiras de 1 a 5 com cálculo de média ponderada
                </p>
              </div>
              <StatusBadge tone="blue">RN15</StatusBadge>
            </div>

            {!user ? (
              <p className="mt-4 text-sm text-[var(--color-muted)]">
                <Link href="/login" className="font-bold text-[var(--color-accent-blue)] underline">
                  Faça login
                </Link>{" "}
                para avaliar seus colegas de quadra.
              </p>
            ) : outrosPresentes.length === 0 ? (
              <p className="mt-4 text-sm text-[var(--color-muted)]">
                Não há outros atletas presentes disponíveis para avaliação.
              </p>
            ) : (
              <div className="mt-4 space-y-4">
                <div>
                  <label htmlFor="av-atleta" className="block text-sm font-semibold text-[var(--color-ink)]">
                    Selecionar atleta
                  </label>
                  <select
                    id="av-atleta"
                    value={avaliadoId}
                    onChange={(e) => setAvaliadoId(e.target.value)}
                    className="input-sport mt-1.5 w-full px-3 font-medium"
                  >
                    {outrosPresentes.map((p) => (
                      <option key={p.usuarioId} value={p.usuarioId}>
                        {p.nome}
                        {p.posicao ? ` (${p.posicao.nome})` : ""}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="divide-y divide-[var(--color-rule)] border-y border-[var(--color-rule)]">
                  {criterios.map((crit) => (
                    <div
                      key={crit.label}
                      className="flex flex-wrap items-center justify-between gap-2 py-2.5"
                    >
                      <span className="text-sm font-semibold text-[var(--color-ink)]">{crit.label}</span>
                      <div className="flex gap-1" role="group" aria-label={crit.label}>
                        {[1, 2, 3, 4, 5].map((nota) => (
                          <button
                            key={nota}
                            type="button"
                            onClick={() => crit.setter(nota)}
                            aria-pressed={crit.value === nota}
                            className={`font-mono-num min-h-10 min-w-10 rounded-[4px] border text-sm font-bold transition-colors ${
                              crit.value === nota
                                ? "border-[var(--color-accent-blue-deep)] bg-[var(--color-accent-blue)] text-white"
                                : "border-[var(--color-rule)] bg-white text-[var(--color-ink-2)] hover:bg-[var(--color-paper-2)]"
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
                  className="btn-sport btn-mikasa-blue font-mono-num w-full px-4 text-sm"
                >
                  {enviando
                    ? "Salvando..."
                    : `Salvar Avaliação (Média ${mediaAtual.replace(".", ",")} pts)`}
                </button>
              </div>
            )}
          </form>

          {/* Coluna 2: Votação MVP (Amarelo Mikasa) */}
          <form onSubmit={handleConfirmarMVP} className="bg-[var(--color-accent-yellow-tint)] p-5">
            <div className="flex items-start justify-between gap-2 border-b border-[var(--color-rule)] pb-3">
              <div>
                <h2 className="flex items-center gap-2 font-display text-xl font-bold uppercase text-[var(--color-ink)]">
                  <Trophy className="h-4 w-4 text-[var(--color-accent-blue)]" aria-hidden="true" />
                  <span>Votação MVP da Pelada</span>
                </h2>
                <p className="mt-0.5 text-xs text-[var(--color-ink-2)]">
                  1 voto por presente, autovoto bloqueado (RN17) — Total: {totalVotosMvp} voto(s)
                </p>
              </div>
              {meuVotoId ? (
                <StatusBadge tone="ok" icon={<Award className="h-3 w-3" aria-hidden="true" />}>
                  Computado
                </StatusBadge>
              ) : (
                <StatusBadge tone="yellow">Destaque</StatusBadge>
              )}
            </div>

            <div className="mt-4 divide-y divide-[var(--color-rule)] border border-[var(--color-rule)] bg-white rounded-[4px]">
              {candidatosMvp.map((cand) => {
                const isSelf = user?.id === cand.usuarioId;
                const selecionado = mvpSelecionado === cand.usuarioId;
                return (
                  <label
                    key={cand.usuarioId}
                    className={`block p-3 transition-colors ${
                      isSelf
                        ? "cursor-not-allowed bg-[var(--color-paper)] opacity-60"
                        : selecionado
                          ? "cursor-pointer bg-[var(--color-accent-blue-tint)]"
                          : "cursor-pointer hover:bg-[var(--color-paper)]"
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
                          className="h-4 w-4 accent-[var(--color-accent-blue)]"
                        />
                        <span className="text-sm font-bold text-[var(--color-ink)]">
                          {cand.nome} ({cand.posicao})
                          {isSelf ? " — Você" : ""}
                        </span>
                      </div>
                      <span className="font-mono-num text-xs font-bold text-[var(--color-ink)]">
                        {cand.votos} voto(s) ({cand.percentual}%)
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-[2px] bg-[var(--color-paper-2)]">
                      <div
                        className="h-full bg-[var(--color-accent-blue)]"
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
                className="btn-sport btn-mikasa-yellow mt-4 w-full px-4 text-sm font-bold"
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
