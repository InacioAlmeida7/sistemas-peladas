"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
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

  return (
    <AppShell
      title="Ranking & Atletas"
      subtitle="Desempenho por grupo, MVPs e busca global com privacidade (RN11)"
    >
      <div
        role="tablist"
        aria-label="Visualizações de ranking e atletas"
        className="mb-5 grid grid-cols-2 rounded-2xl bg-slate-200/80 p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={aba === "ranking"}
          onClick={() => setAba("ranking")}
          className={`min-h-11 rounded-xl text-sm font-semibold transition ${
            aba === "ranking"
              ? "bg-white text-slate-900 shadow-xs"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          Ranking do Grupo
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={aba === "busca"}
          onClick={() => setAba("busca")}
          className={`min-h-11 rounded-xl text-sm font-semibold transition ${
            aba === "busca"
              ? "bg-white text-slate-900 shadow-xs"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          Buscar Atletas
        </button>
      </div>

      {aba === "ranking" ? (
        <section className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <label htmlFor="rank-grupo" className="block text-sm font-semibold text-slate-800">
              Selecionar Grupo
            </label>
            <select
              id="rank-grupo"
              value={grupoSelecionado}
              onChange={(e) => {
                setGrupoSelecionado(e.target.value);
                void carregarRanking(e.target.value);
              }}
              className="mt-1.5 min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3 text-base"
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

          {carregandoRanking ? (
            <div className="h-52 animate-pulse rounded-2xl bg-slate-200" />
          ) : ranking.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs">
              <Trophy className="mx-auto h-10 w-10 text-slate-300" aria-hidden="true" />
              <p className="mt-3 text-sm font-semibold text-slate-800">
                Ainda não há presenças ou avaliações registradas neste grupo.
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Após confirmar chamadas e concluir peladas, o ranking aparece automaticamente.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
              <table className="w-full text-left text-sm">
                <caption className="visually-hidden">Ranking de desempenho dos atletas do grupo</caption>
                <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                  <tr>
                    <th scope="col" className="px-4 py-3">#</th>
                    <th scope="col" className="px-4 py-3">Atleta</th>
                    <th scope="col" className="px-4 py-3">Posição</th>
                    <th scope="col" className="px-4 py-3 text-right">Jogos</th>
                    <th scope="col" className="px-4 py-3 text-right">MVPs</th>
                    <th scope="col" className="px-4 py-3 text-right">Média</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {ranking.map((item, idx) => (
                    <tr key={item.usuarioId} className="hover:bg-slate-50/80">
                      <td className="font-mono-num px-4 py-3 font-bold text-slate-700">
                        {idx === 0 ? (
                          <Medal className="h-4 w-4 text-amber-500" aria-label="1º lugar" />
                        ) : (
                          `${idx + 1}º`
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">{item.nome}</p>
                        <p className="text-xs text-slate-500">{item.cidade}</p>
                      </td>
                      <td className="px-4 py-3 text-xs font-medium text-slate-700">
                        {item.posicaoPrincipal}
                      </td>
                      <td className="font-mono-num px-4 py-3 text-right text-slate-700">
                        {item.partidas}
                      </td>
                      <td className="font-mono-num px-4 py-3 text-right font-semibold text-amber-700">
                        {item.mvps}
                      </td>
                      <td className="font-mono-num px-4 py-3 text-right font-bold text-emerald-700">
                        {item.mediaGeral.toFixed(2).replace(".", ",")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : (
        <section className="space-y-4">
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-950">
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
            <span>
              Privacidade LGPD (RN11): e-mail e endereço completo nunca são exibidos na busca pública.
            </span>
          </div>

          <search>
            <form
              onSubmit={handleSubmitBusca}
              className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
            >
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="sm:col-span-3">
                  <label htmlFor="busca-q" className="block text-sm font-semibold text-slate-800">
                    Nome, cidade ou posição
                  </label>
                  <div className="mt-1.5 flex gap-2">
                    <input
                      id="busca-q"
                      name="q"
                      type="search"
                      value={termoBusca}
                      onChange={(e) => setTermoBusca(e.target.value)}
                      placeholder="Ex.: Levantador, Inácio, Serra..."
                      className="min-h-12 flex-1 rounded-xl border border-slate-300 px-3.5 text-base"
                    />
                    <button
                      type="submit"
                      className="inline-flex min-h-12 items-center gap-1.5 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700"
                    >
                      <Search className="h-4 w-4" aria-hidden="true" />
                      <span>Buscar</span>
                    </button>
                  </div>
                </div>

                <div>
                  <label htmlFor="busca-esp" className="block text-xs font-semibold text-slate-700">
                    Filtrar por esporte
                  </label>
                  <select
                    id="busca-esp"
                    value={esporteFiltro}
                    onChange={(e) => {
                      setEsporteFiltro(e.target.value);
                      setPosicaoFiltro("");
                    }}
                    className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm"
                  >
                    <option value="">Todos os esportes</option>
                    {esportes.map((esp) => (
                      <option key={esp.id} value={esp.id}>
                        {esp.nome}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="busca-pos" className="block text-xs font-semibold text-slate-700">
                    Filtrar por posição
                  </label>
                  <select
                    id="busca-pos"
                    value={posicaoFiltro}
                    disabled={!esporteFiltro || posicoesDoEsporteSelecionado.length === 0}
                    onChange={(e) => setPosicaoFiltro(e.target.value)}
                    className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm disabled:bg-slate-100"
                  >
                    <option value="">Todas as posições</option>
                    {posicoesDoEsporteSelecionado.map((pos) => (
                      <option key={pos.id} value={pos.id}>
                        {pos.nome} ({pos.sigla})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </form>
          </search>

          {carregandoBusca ? (
            <div className="grid gap-3 md:grid-cols-2">
              <div className="h-32 animate-pulse rounded-2xl bg-slate-200" />
              <div className="h-32 animate-pulse rounded-2xl bg-slate-200" />
            </div>
          ) : atletas.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs">
              <Users className="mx-auto h-9 w-9 text-slate-300" aria-hidden="true" />
              <p className="mt-2 text-sm font-semibold text-slate-800">
                Nenhum atleta encontrado com esses filtros.
              </p>
            </div>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {atletas.map((atleta) => (
                <article
                  key={atleta.id}
                  className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display text-base font-bold text-slate-900">
                        {atleta.nome}
                      </h3>
                      <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                        <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{atleta.cidade}</span>
                      </p>
                    </div>
                    <StatusBadge tone="emerald">
                      {atleta.mediaGeral > 0
                        ? `Média ${atleta.mediaGeral.toFixed(2).replace(".", ",")}`
                        : "Novo"}
                    </StatusBadge>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {atleta.esportes.map((esp) => (
                      <StatusBadge key={esp} tone="blue">
                        {esp}
                      </StatusBadge>
                    ))}
                    {atleta.posicoes.map((pos) => (
                      <StatusBadge key={pos} tone="slate">
                        {pos}
                      </StatusBadge>
                    ))}
                  </div>

                  <p className="font-mono-num mt-3 flex items-center gap-3 text-xs text-slate-600">
                    <span>{atleta.totalPartidas} partida(s)</span>
                    <span className="inline-flex items-center gap-1 font-semibold text-amber-700">
                      <Award className="h-3.5 w-3.5" aria-hidden="true" />
                      {atleta.totalMvps} MVP(s)
                    </span>
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>
      )}
    </AppShell>
  );
}
