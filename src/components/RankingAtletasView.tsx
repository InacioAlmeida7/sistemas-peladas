"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { Award, MapPin, Medal, Search, ShieldCheck, Trophy, Users } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { StatusBadge } from "@/components/StatusBadge";

interface GrupoResumo {
  id: string;
  nome: string;
  esporte: { id: string; nome: string };
}

interface EsporteFiltro {
  id: string;
  nome: string;
  posicoes: Array<{ id: string; nome: string; sigla: string }>;
}

interface RankingLinha {
  usuarioId: string;
  nome: string;
  cidade: string;
  partidas: number;
  posicaoPrincipal: string;
  mediaGeral: number;
  totalAvaliacoes: number;
  mvps: number;
}

interface AtletaPublico {
  id: string;
  nome: string;
  cidade: string;
  mediaGeral: number;
  totalAvaliacoes: number;
  totalPartidas: number;
  totalMvps: number;
  posicoes: string[];
  esportes: string[];
}

interface RankingAtletasViewProps {
  abaInicial: "ranking" | "busca";
  grupoIdInicial?: string;
}

function iniciais(nome: string): string {
  const partes = nome.trim().split(/\s+/);
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return `${partes[0][0] ?? ""}${partes[partes.length - 1][0] ?? ""}`.toUpperCase();
}

export function RankingAtletasView({
  abaInicial,
  grupoIdInicial,
}: RankingAtletasViewProps) {
  const [aba, setAba] = useState<"ranking" | "busca">(abaInicial);
  const [grupos, setGrupos] = useState<GrupoResumo[]>([]);
  const [grupoSelecionado, setGrupoSelecionado] = useState<string>(grupoIdInicial ?? "");
  const [ranking, setRanking] = useState<RankingLinha[]>([]);
  const [carregandoRanking, setCarregandoRanking] = useState(true);

  const [esportes, setEsportes] = useState<EsporteFiltro[]>([]);
  const [termoBusca, setTermoBusca] = useState("");
  const [esporteFiltro, setEsporteFiltro] = useState("");
  const [posicaoFiltro, setPosicaoFiltro] = useState("");
  const [atletas, setAtletas] = useState<AtletaPublico[]>([]);
  const [carregandoBusca, setCarregandoBusca] = useState(false);

  const carregarRanking = useCallback(async (gid: string) => {
    if (!gid) {
      setRanking([]);
      setCarregandoRanking(false);
      return;
    }
    setCarregandoRanking(true);
    try {
      const res = await fetch(`/api/grupos/${gid}/ranking`, { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setRanking(data.ranking ?? []);
      }
    } finally {
      setCarregandoRanking(false);
    }
  }, []);

  const buscarAtletas = useCallback(
    async (q: string, esporteId: string, posicaoId: string) => {
      setCarregandoBusca(true);
      try {
        const params = new URLSearchParams();
        if (q.trim()) params.set("q", q.trim());
        if (esporteId) params.set("esporteId", esporteId);
        if (posicaoId) params.set("posicaoId", posicaoId);

        const res = await fetch(`/api/atletas/busca?${params.toString()}`, {
          cache: "no-store",
        });
        if (res.ok) {
          const data = await res.json();
          setAtletas(data.atletas ?? []);
        }
      } finally {
        setCarregandoBusca(false);
      }
    },
    [],
  );

  useEffect(() => {
    Promise.all([
      fetch("/api/grupos", { cache: "no-store" }),
      fetch("/api/esportes", { cache: "no-store" }),
    ]).then(async ([rGrp, rEsp]) => {
      if (rGrp.ok) {
        const dGrp = await rGrp.json();
        const lista: GrupoResumo[] = dGrp.grupos ?? [];
        setGrupos(lista);
        const target = grupoIdInicial || lista[0]?.id || "";
        setGrupoSelecionado(target);
        if (target) {
          void carregarRanking(target);
        } else {
          setCarregandoRanking(false);
        }
      } else {
        setCarregandoRanking(false);
      }

      if (rEsp.ok) {
        const dEsp = await rEsp.json();
        setEsportes(dEsp.esportes ?? []);
      }
    });

    void buscarAtletas("", "", "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleSubmitBusca(e: FormEvent) {
    e.preventDefault();
    void buscarAtletas(termoBusca, esporteFiltro, posicaoFiltro);
  }

  const posicoesDoEsporteSelecionado =
    esportes.find((e) => e.id === esporteFiltro)?.posicoes ?? [];

  const resumoLiga = useMemo(() => {
    const totalAtletas = atletas.length;
    const comNota = atletas.filter((a) => a.mediaGeral > 0);
    const mediaLiga =
      comNota.length > 0
        ? comNota.reduce((acc, a) => acc + a.mediaGeral, 0) / comNota.length
        : 0;
    const totalMvps = atletas.reduce((acc, a) => acc + a.totalMvps, 0);
    const totalPresencas = atletas.reduce((acc, a) => acc + a.totalPartidas, 0);
    return { totalAtletas, mediaLiga, totalMvps, totalPresencas };
  }, [atletas]);

  return (
    <AppShell
      title="Ranking & Diretório de Atletas"
      subtitle="Classificação oficial dos grupos, destaques MVP e busca com privacidade LGPD"
    >
      {/* Barra de Abas Conectada */}
      <div
        role="tablist"
        aria-label="Visualizações de ranking e atletas"
        className="flex border-b-2 border-[var(--color-rule-2)] bg-[var(--color-surface)]"
      >
        <button
          type="button"
          role="tab"
          aria-selected={aba === "ranking"}
          onClick={() => setAba("ranking")}
          className={`min-h-12 flex-1 px-4 text-sm font-bold transition-colors sm:flex-none sm:px-6 ${
            aba === "ranking"
              ? "bg-[var(--color-accent-blue)] text-white"
              : "text-[var(--color-ink-2)] hover:bg-[var(--color-paper-2)]"
          }`}
        >
          Ranking do Grupo
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={aba === "busca"}
          onClick={() => setAba("busca")}
          className={`min-h-12 flex-1 border-l border-[var(--color-rule)] px-4 text-sm font-bold transition-colors sm:flex-none sm:px-6 ${
            aba === "busca"
              ? "bg-[var(--color-accent-blue)] text-white"
              : "text-[var(--color-ink-2)] hover:bg-[var(--color-paper-2)]"
          }`}
        >
          Diretório de Atletas ({resumoLiga.totalAtletas})
        </button>
      </div>

      {/* Placar de Resumo Conectado da Liga */}
      <section className="grid grid-cols-2 divide-x divide-y divide-[var(--color-rule)] border-x border-b border-[var(--color-rule)] bg-[var(--color-surface)] sm:grid-cols-4 sm:divide-y-0">
        <div className="p-3.5">
          <p className="text-xs font-medium text-[var(--color-muted)]">Atletas ativos</p>
          <p className="font-figure mt-1 text-3xl font-extrabold text-[var(--color-ink)]">
            {resumoLiga.totalAtletas}
          </p>
        </div>
        <div className="p-3.5">
          <p className="text-xs font-medium text-[var(--color-muted)]">Média da liga</p>
          <p className="font-figure mt-1 text-3xl font-extrabold text-[var(--color-accent-blue)]">
            {resumoLiga.mediaLiga > 0 ? resumoLiga.mediaLiga.toFixed(2).replace(".", ",") : "—"}
          </p>
        </div>
        <div className="p-3.5">
          <p className="text-xs font-medium text-[var(--color-muted)]">Prêmios MVP</p>
          <p className="font-figure mt-1 text-3xl font-extrabold text-[var(--color-ink)]">
            {resumoLiga.totalMvps}
          </p>
        </div>
        <div className="p-3.5">
          <p className="text-xs font-medium text-[var(--color-muted)]">Presenças em quadra</p>
          <p className="font-figure mt-1 text-3xl font-extrabold text-[var(--color-ink)]">
            {resumoLiga.totalPresencas}
          </p>
        </div>
      </section>

      {aba === "ranking" ? (
        <section className="sheet mt-4 overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-rule)] bg-[var(--color-paper-2)] px-4 py-3">
            <div>
              <h2 className="font-display text-lg font-bold uppercase text-[var(--color-ink)]">
                Classificação Oficial
              </h2>
              <p className="text-xs text-[var(--color-muted)]">
                Ordenado por média ponderada (30% ataque, 25% defesa, 25% criação, 20% pontualidade) e MVPs
              </p>
            </div>
            <div className="w-full sm:w-72">
              <label htmlFor="rank-grupo" className="visually-hidden">
                Selecionar grupo
              </label>
              <select
                id="rank-grupo"
                value={grupoSelecionado}
                onChange={(e) => {
                  setGrupoSelecionado(e.target.value);
                  void carregarRanking(e.target.value);
                }}
                className="input-sport w-full px-3 text-sm font-semibold"
              >
                {grupos.length === 0 ? (
                  <option value="">Nenhum grupo cadastrado</option>
                ) : (
                  grupos.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.nome} ({g.esporte.nome})
                    </option>
                  ))
                )}
              </select>
            </div>
          </div>

          {carregandoRanking ? (
            <div className="h-52 animate-pulse bg-[var(--color-paper-2)]" />
          ) : ranking.length === 0 ? (
            <div className="p-8 text-center">
              <Trophy className="mx-auto h-9 w-9 text-[var(--color-muted)]" aria-hidden="true" />
              <p className="mt-2 text-sm font-semibold text-[var(--color-ink)]">
                Nenhuma partida concluída neste grupo ainda.
              </p>
              <p className="mt-1 text-xs text-[var(--color-muted)]">
                Após confirmar chamadas e concluir peladas, a tabela de pontos é atualizada automaticamente.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <caption className="visually-hidden">
                  Ranking de desempenho dos atletas do grupo
                </caption>
                <thead className="border-b border-[var(--color-rule)] bg-[var(--color-paper)] text-xs font-semibold text-[var(--color-muted)]">
                  <tr>
                    <th scope="col" className="px-4 py-2.5">Pos.</th>
                    <th scope="col" className="px-4 py-2.5">Atleta</th>
                    <th scope="col" className="px-4 py-2.5">Posição principal</th>
                    <th scope="col" className="px-4 py-2.5 text-right">Jogos</th>
                    <th scope="col" className="px-4 py-2.5 text-right">MVPs</th>
                    <th scope="col" className="px-4 py-2.5 text-right">Média</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-rule)]">
                  {ranking.map((item, idx) => (
                    <tr
                      key={item.usuarioId}
                      className={
                        idx === 0
                          ? "border-l-4 border-l-[var(--color-accent-yellow)] bg-[var(--color-accent-yellow-tint)]"
                          : "hover:bg-[var(--color-paper)]"
                      }
                    >
                      <td className="font-mono-num px-4 py-3 font-bold text-[var(--color-ink)]">
                        {idx === 0 ? (
                          <span className="inline-flex items-center gap-1">
                            <Medal className="h-4 w-4 text-[var(--color-accent-blue)]" aria-hidden="true" />
                            <span>1º</span>
                          </span>
                        ) : (
                          `${idx + 1}º`
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[var(--color-ink)]">{item.nome}</p>
                        <p className="text-xs text-[var(--color-muted)]">{item.cidade}</p>
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge tone={idx === 0 ? "blue" : "outline"}>
                          {item.posicaoPrincipal}
                        </StatusBadge>
                      </td>
                      <td className="font-mono-num px-4 py-3 text-right text-[var(--color-ink-2)]">
                        {item.partidas}
                      </td>
                      <td className="font-mono-num px-4 py-3 text-right font-bold text-[var(--color-ink)]">
                        {item.mvps}
                      </td>
                      <td className="font-mono-num px-4 py-3 text-right">
                        <span className="inline-block rounded-[4px] bg-[var(--color-accent-blue)] px-2 py-0.5 text-xs font-bold text-white">
                          {item.mediaGeral.toFixed(2).replace(".", ",")}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : (
        <section className="sheet mt-4 overflow-hidden">
          {/* Formulário de Busca Conectado ao Cabeçalho da Lista */}
          <search>
            <form
              onSubmit={handleSubmitBusca}
              className="border-b-2 border-[var(--color-rule-2)] bg-[var(--color-paper-2)] p-4"
            >
              <div className="grid gap-3 md:grid-cols-12">
                <div className="md:col-span-6">
                  <label
                    htmlFor="busca-q"
                    className="block text-xs font-semibold text-[var(--color-ink-2)]"
                  >
                    Nome, cidade ou posição
                  </label>
                  <input
                    id="busca-q"
                    name="q"
                    type="search"
                    value={termoBusca}
                    onChange={(e) => setTermoBusca(e.target.value)}
                    placeholder="Ex.: Levantador, Inácio, Serra..."
                    className="input-sport mt-1 w-full px-3.5"
                  />
                </div>

                <div className="md:col-span-2">
                  <label
                    htmlFor="busca-esp"
                    className="block text-xs font-semibold text-[var(--color-ink-2)]"
                  >
                    Esporte
                  </label>
                  <select
                    id="busca-esp"
                    value={esporteFiltro}
                    onChange={(e) => {
                      setEsporteFiltro(e.target.value);
                      setPosicaoFiltro("");
                    }}
                    className="input-sport mt-1 w-full px-2.5 text-sm"
                  >
                    <option value="">Todos</option>
                    {esportes.map((esp) => (
                      <option key={esp.id} value={esp.id}>
                        {esp.nome}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="md:col-span-2">
                  <label
                    htmlFor="busca-pos"
                    className="block text-xs font-semibold text-[var(--color-ink-2)]"
                  >
                    Posição
                  </label>
                  <select
                    id="busca-pos"
                    value={posicaoFiltro}
                    disabled={!esporteFiltro || posicoesDoEsporteSelecionado.length === 0}
                    onChange={(e) => setPosicaoFiltro(e.target.value)}
                    className="input-sport mt-1 w-full px-2.5 text-sm disabled:bg-[var(--color-paper)]"
                  >
                    <option value="">Todas</option>
                    {posicoesDoEsporteSelecionado.map((pos) => (
                      <option key={pos.id} value={pos.id}>
                        {pos.nome} ({pos.sigla})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-end md:col-span-2">
                  <button
                    type="submit"
                    className="btn-sport btn-mikasa-blue w-full px-4 text-sm"
                  >
                    <Search className="h-4 w-4" aria-hidden="true" />
                    <span>Buscar</span>
                  </button>
                </div>
              </div>

              <p className="mt-2.5 flex items-center gap-1.5 text-xs text-[var(--color-muted)]">
                <ShieldCheck className="h-3.5 w-3.5 text-[var(--color-accent-blue)]" aria-hidden="true" />
                <span>
                  Privacidade LGPD (RN11): e-mail e endereço completo nunca são exibidos nesta listagem pública.
                </span>
              </p>
            </form>
          </search>

          {/* Cabeçalho de Colunas da Lista Conectada (Desktop) */}
          <div className="hidden grid-cols-12 border-b border-[var(--color-rule)] bg-[var(--color-paper)] px-4 py-2 text-xs font-semibold text-[var(--color-muted)] md:grid">
            <div className="col-span-4">Atleta</div>
            <div className="col-span-4">Modalidades e posições</div>
            <div className="col-span-1 text-right">Jogos</div>
            <div className="col-span-1 text-right">MVPs</div>
            <div className="col-span-2 text-right">Média ponderada</div>
          </div>

          {/* Lista Conectada Unificada (Zero cards separados) */}
          {carregandoBusca ? (
            <div className="h-48 animate-pulse bg-[var(--color-paper-2)]" />
          ) : atletas.length === 0 ? (
            <div className="p-8 text-center">
              <Users className="mx-auto h-9 w-9 text-[var(--color-muted)]" aria-hidden="true" />
              <p className="mt-2 text-sm font-semibold text-[var(--color-ink)]">
                Nenhum atleta encontrado com esses filtros.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[var(--color-rule)]">
              {atletas.map((atleta) => (
                <li
                  key={atleta.id}
                  className="grid grid-cols-1 items-center gap-3 px-4 py-3.5 transition-colors hover:bg-[var(--color-paper)] md:grid-cols-12"
                >
                  {/* Coluna 1: Monograma + Nome + Cidade */}
                  <div className="flex items-center gap-3 md:col-span-4">
                    <div
                      aria-hidden="true"
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[4px] bg-[var(--color-accent-blue)] font-display text-sm font-extrabold text-[var(--color-accent-yellow)]"
                    >
                      {iniciais(atleta.nome)}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-[var(--color-ink)]">
                        {atleta.nome}
                      </p>
                      <p className="flex items-center gap-1 text-xs text-[var(--color-muted)]">
                        <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                        <span>{atleta.cidade}</span>
                      </p>
                    </div>
                  </div>

                  {/* Coluna 2: Modalidades e Posições */}
                  <div className="flex flex-wrap items-center gap-1.5 md:col-span-4">
                    {atleta.esportes.map((esp) => (
                      <StatusBadge key={esp} tone="blue">
                        {esp}
                      </StatusBadge>
                    ))}
                    {atleta.posicoes.map((pos) => (
                      <StatusBadge key={pos} tone="outline">
                        {pos}
                      </StatusBadge>
                    ))}
                    {atleta.esportes.length === 0 && atleta.posicoes.length === 0 ? (
                      <span className="text-xs text-[var(--color-muted)]">
                        Sem inscrição em rodada ativa
                      </span>
                    ) : null}
                  </div>

                  {/* Coluna 3–5: Métricas tabulares */}
                  <div className="grid grid-cols-3 items-center gap-2 border-t border-[var(--color-rule)] pt-2.5 text-xs md:col-span-4 md:grid-cols-4 md:border-t-0 md:pt-0">
                    <div className="md:text-right">
                      <span className="block text-[11px] text-[var(--color-muted)] md:hidden">
                        Jogos
                      </span>
                      <span className="font-mono-num font-semibold text-[var(--color-ink)]">
                        {atleta.totalPartidas}
                      </span>
                    </div>

                    <div className="md:text-right">
                      <span className="block text-[11px] text-[var(--color-muted)] md:hidden">
                        MVPs
                      </span>
                      <span className="font-mono-num inline-flex items-center gap-1 font-bold text-[var(--color-ink)]">
                        <Award
                          className="h-3.5 w-3.5 text-[var(--color-accent-yellow-deep)]"
                          aria-hidden="true"
                        />
                        {atleta.totalMvps}
                      </span>
                    </div>

                    <div className="text-right md:col-span-2">
                      <span className="block text-[11px] text-[var(--color-muted)] md:hidden">
                        Média
                      </span>
                      {atleta.mediaGeral > 0 ? (
                        <span className="font-mono-num inline-block rounded-[4px] bg-[var(--color-accent-yellow)] px-2 py-0.5 text-xs font-extrabold text-[var(--color-ink)]">
                          {atleta.mediaGeral.toFixed(2).replace(".", ",")} pts
                        </span>
                      ) : (
                        <span className="text-xs font-medium text-[var(--color-muted)]">
                          Estreante
                        </span>
                      )}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </AppShell>
  );
}
