"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import {
  CalendarDays,
  Clock,
  MapPin,
  Plus,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Users,
  Wallet,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/components/AuthProvider";
import { ModalDialog } from "@/components/ModalDialog";
import { StatusBadge } from "@/components/StatusBadge";

interface Esporte {
  id: string;
  nome: string;
  qtdPorEquipe: number;
  usaPosicoes: boolean;
}

interface Quadra {
  id: string;
  nome: string;
  cidade: string;
  valorHora: number;
  esportes: Array<{ esporteId: string; nome: string }>;
}

interface Grupo {
  id: string;
  nome: string;
  cidade: string;
  esporteId: string;
  esporte: { id: string; nome: string };
}

interface PeladaItem {
  id: string;
  grupoId: string;
  dataHora: string;
  limiteMaximo: number;
  status: "ABERTA" | "EM_ANDAMENTO" | "CONCLUIDA" | "CANCELADA";
  valorQuadra: number;
  recorrente: boolean;
  grupo: {
    id: string;
    nome: string;
    cidade: string;
    esporte: { id: string; nome: string; qtdPorEquipe: number };
  };
  quadra: { id: string; nome: string; endereco: string; cidade: string; coberta: boolean };
  totalInscritos: number;
  totalFilaEspera: number;
  inscritosUsuarioIds: string[];
  filaUsuarioIds: string[];
}

export default function PeladasHomePage() {
  const { user, dbUnconfigured } = useAuth();
  const [esportes, setEsportes] = useState<Esporte[]>([]);
  const [quadras, setQuadras] = useState<Quadra[]>([]);
  const [grupos, setGrupos] = useState<Grupo[]>([]);
  const [peladas, setPeladas] = useState<PeladaItem[]>([]);
  const [filtroEsporte, setFiltroEsporte] = useState<string>("TODOS");
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  // Modal agendar pelada (Admin)
  const [modalAgendar, setModalAgendar] = useState(false);
  const [grupoId, setGrupoId] = useState("");
  const [quadraId, setQuadraId] = useState("");
  const [dataHora, setDataHora] = useState("");
  const [limiteMaximo, setLimiteMaximo] = useState("12");
  const [valorQuadra, setValorQuadra] = useState("180");
  const [salvando, setSalvando] = useState(false);
  const [formErro, setFormErro] = useState<string | null>(null);

  const carregarDados = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      const [resEsp, resPel] = await Promise.all([
        fetch("/api/esportes", { cache: "no-store" }),
        fetch("/api/peladas", { cache: "no-store" }),
      ]);

      if (resEsp.ok) {
        const dEsp = await resEsp.json();
        setEsportes(dEsp.esportes ?? []);
      }

      if (resPel.ok) {
        const dPel = await resPel.json();
        setPeladas(dPel.peladas ?? []);
      } else if (resPel.status !== 503) {
        const errData = await resPel.json().catch(() => null);
        setErro(errData?.error ?? "Não foi possível carregar as peladas.");
      }

      if (user?.papel === "ADMIN") {
        const [resGrp, resQdr] = await Promise.all([
          fetch("/api/grupos", { cache: "no-store" }),
          fetch("/api/quadras", { cache: "no-store" }),
        ]);
        if (resGrp.ok) {
          const dGrp = await resGrp.json();
          const list = dGrp.grupos ?? [];
          setGrupos(list);
          if (list[0] && !grupoId) setGrupoId(list[0].id);
        }
        if (resQdr.ok) {
          const dQdr = await resQdr.json();
          const qList = dQdr.quadras ?? [];
          setQuadras(qList);
          if (qList[0] && !quadraId) {
            setQuadraId(qList[0].id);
            setValorQuadra(String(qList[0].valorHora));
          }
        }
      }
    } catch {
      setErro("Falha de rede ao consultar partidas.");
    } finally {
      setCarregando(false);
    }
  }, [grupoId, quadraId, user?.papel]);

  useEffect(() => {
    void carregarDados();
  }, [carregarDados]);

  const peladasFiltradas = useMemo(() => {
    if (filtroEsporte === "TODOS") return peladas;
    return peladas.filter((p) => p.grupo.esporte.id === filtroEsporte);
  }, [filtroEsporte, peladas]);

  const grupoSelecionado = grupos.find((g) => g.id === grupoId);
  const quadrasCompativeis = useMemo(() => {
    if (!grupoSelecionado) return quadras;
    return quadras.filter((q) =>
      q.esportes.some((e) => e.esporteId === grupoSelecionado.esporteId),
    );
  }, [grupoSelecionado, quadras]);

  async function handleAgendarPelada(e: FormEvent) {
    e.preventDefault();
    setFormErro(null);
    setSalvando(true);
    try {
      const res = await fetch("/api/peladas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          grupoId,
          quadraId,
          dataHora: new Date(dataHora).toISOString(),
          limiteMaximo: Number(limiteMaximo),
          valorQuadra: Number(valorQuadra),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormErro(data.error ?? "Erro ao agendar pelada.");
        return;
      }
      setModalAgendar(false);
      await carregarDados();
    } catch {
      setFormErro("Erro de conexão ao agendar pelada.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <AppShell
      title="Minhas Peladas"
      subtitle="Vagas em tempo real, lista de espera FIFO e rateio Pix"
    >
      {/* Status no Semestre */}
      <section
        className={`rounded-2xl border p-4 shadow-xs ${
          user?.penalizado
            ? "border-rose-200 bg-rose-50"
            : "border-emerald-200 bg-emerald-50/90"
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              {user?.penalizado ? (
                <ShieldAlert className="h-4 w-4 text-rose-600" aria-hidden="true" />
              ) : (
                <ShieldCheck className="h-4 w-4 text-emerald-700" aria-hidden="true" />
              )}
              <p className="text-xs font-bold uppercase tracking-wider text-slate-900">
                {user
                  ? user.penalizado
                    ? "Status no Semestre: PENALIZADO"
                    : "Status no Semestre: APTO A JOGAR"
                  : "Acesse sua conta para se inscrever nas partidas"}
              </p>
            </div>
            <p className="font-mono-num text-xs text-slate-700">
              {user
                ? `Faltas acumuladas: ${user.faltasSemestre} / 2 • Média geral: ${
                    user.mediaGeral ? user.mediaGeral.toFixed(1) : "—"
                  } / 5,0`
                : "Cadastro rápido com LGPD • Vôlei, Futebol Society e Basquete"}
            </p>
          </div>

          {!user ? (
            <Link
              href="/login"
              className="inline-flex min-h-11 items-center rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              Entrar / Criar Conta
            </Link>
          ) : user.papel === "ADMIN" ? (
            <button
              type="button"
              onClick={() => setModalAgendar(true)}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white hover:bg-slate-800"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Agendar Pelada</span>
            </button>
          ) : null}
        </div>
      </section>

      {/* Filtros por Esporte */}
      <div className="mt-4 flex flex-wrap items-center gap-2" role="group" aria-label="Filtrar por esporte">
        <button
          type="button"
          onClick={() => setFiltroEsporte("TODOS")}
          className={`min-h-10 rounded-full px-4 text-xs font-semibold transition ${
            filtroEsporte === "TODOS"
              ? "bg-slate-900 text-white"
              : "bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50"
          }`}
        >
          Todos
        </button>
        {esportes.map((esp) => (
          <button
            key={esp.id}
            type="button"
            onClick={() => setFiltroEsporte(esp.id)}
            className={`min-h-10 rounded-full px-4 text-xs font-semibold transition ${
              filtroEsporte === esp.id
                ? "bg-slate-900 text-white"
                : "bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50"
            }`}
          >
            {esp.nome}
          </button>
        ))}
        <button
          type="button"
          onClick={() => void carregarDados()}
          aria-label="Atualizar lista de peladas"
          className="ml-auto inline-flex min-h-10 items-center gap-1.5 rounded-full bg-white px-3.5 text-xs font-semibold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Atualizar</span>
        </button>
      </div>

      {erro ? (
        <div role="alert" className="mt-4 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900">
          <p className="font-semibold">{erro}</p>
          <button
            type="button"
            onClick={() => void carregarDados()}
            className="mt-2 text-xs font-bold underline"
          >
            Tentar novamente
          </button>
        </div>
      ) : null}

      {/* Lista de Peladas */}
      <section className="mt-4 space-y-4">
        {carregando ? (
          <div className="grid gap-4 md:grid-cols-2">
            <div className="h-52 animate-pulse rounded-2xl bg-slate-200" />
            <div className="h-52 animate-pulse rounded-2xl bg-slate-200" />
          </div>
        ) : peladasFiltradas.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs">
            <CalendarDays className="mx-auto h-10 w-10 text-slate-300" aria-hidden="true" />
            <h2 className="mt-3 font-display text-lg font-bold text-slate-900">
              {dbUnconfigured
                ? "Aguardando conexão com o banco PostgreSQL"
                : "Nenhuma pelada encontrada para este filtro"}
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              {user?.papel === "ADMIN"
                ? "Crie um grupo e agende sua primeira partida ou ative a recorrência automática de 14 dias."
                : "Selecione outro esporte ou aguarde o organizador agendar a próxima partida."}
            </p>
            {user?.papel === "ADMIN" ? (
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <Link
                  href="/grupos"
                  className="inline-flex min-h-11 items-center rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50"
                >
                  Gerenciar Grupos e Quadras
                </Link>
                <button
                  type="button"
                  onClick={() => setModalAgendar(true)}
                  className="inline-flex min-h-11 items-center rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700"
                >
                  + Agendar Pelada
                </button>
              </div>
            ) : null}
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {peladasFiltradas.map((pelada) => {
              const vagasRestantes = Math.max(0, pelada.limiteMaximo - pelada.totalInscritos);
              const lotada = vagasRestantes === 0;
              const jaInscrito = user ? pelada.inscritosUsuarioIds.includes(user.id) : false;
              const naFila = user ? pelada.filaUsuarioIds.includes(user.id) : false;
              const ocupacaoPct = Math.min(
                100,
                Math.round((pelada.totalInscritos / Math.max(1, pelada.limiteMaximo)) * 100),
              );
              const rateioEstimado =
                pelada.limiteMaximo > 0 ? pelada.valorQuadra / pelada.limiteMaximo : 0;

              let statusBadgeTone: "emerald" | "amber" | "blue" | "rose" | "slate" = "emerald";
              let statusLabel: string = pelada.status;
              if (pelada.status === "ABERTA" && lotada) {
                statusBadgeTone = "rose";
                statusLabel = "LOTADA";
              } else if (pelada.status === "EM_ANDAMENTO") {
                statusBadgeTone = "blue";
                statusLabel = "EM ANDAMENTO";
              } else if (pelada.status === "CONCLUIDA") {
                statusBadgeTone = "slate";
                statusLabel = "CONCLUÍDA";
              } else if (pelada.status === "CANCELADA") {
                statusBadgeTone = "rose";
                statusLabel = "CANCELADA";
              }

              return (
                <article
                  key={pelada.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-slate-300"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <StatusBadge tone="blue">
                        {pelada.grupo.esporte.nome.toUpperCase()}
                        {pelada.recorrente ? " • RECORRENTE" : ""}
                      </StatusBadge>
                      <StatusBadge tone={statusBadgeTone}>{statusLabel}</StatusBadge>
                    </div>

                    <h2 className="mt-3 font-display text-lg font-bold text-slate-900">
                      {pelada.grupo.nome}
                    </h2>
                    <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-600">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                      <span>
                        {pelada.quadra.nome} — {pelada.quadra.cidade}
                      </span>
                    </p>

                    <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-3 text-xs">
                      <div className="flex items-center gap-1.5 text-slate-700">
                        <Clock className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                        <span className="font-mono-num font-medium">
                          {new Date(pelada.dataHora).toLocaleString("pt-BR", {
                            weekday: "short",
                            day: "2-digit",
                            month: "2-digit",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>
                      <div className="flex items-center justify-end gap-1.5 text-slate-700">
                        <Wallet className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                        <span className="font-mono-num font-semibold">
                          R$ {rateioEstimado.toFixed(2).replace(".", ",")} / est.
                        </span>
                      </div>
                    </div>

                    {/* Barra de ocupação */}
                    <div className="mt-3 space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="inline-flex items-center gap-1 font-medium text-slate-700">
                          <Users className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                          <span className="font-mono-num">
                            {pelada.totalInscritos} / {pelada.limiteMaximo} inscritos
                          </span>
                        </span>
                        {pelada.totalFilaEspera > 0 ? (
                          <span className="font-mono-num font-semibold text-amber-700">
                            Fila FIFO: {pelada.totalFilaEspera}
                          </span>
                        ) : null}
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full transition-all ${
                            lotada ? "bg-amber-500" : "bg-emerald-500"
                          }`}
                          style={{ width: `${ocupacaoPct}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="mt-4">
                    <Link
                      href={`/peladas/${pelada.id}`}
                      className={`inline-flex min-h-12 w-full items-center justify-center rounded-xl px-4 text-sm font-semibold transition ${
                        jaInscrito
                          ? "bg-slate-900 text-white hover:bg-slate-800"
                          : naFila
                            ? "bg-amber-100 text-amber-900 ring-1 ring-amber-300 hover:bg-amber-200"
                            : lotada && pelada.status === "ABERTA"
                              ? "bg-amber-500 text-slate-950 hover:bg-amber-400"
                              : pelada.status === "ABERTA"
                                ? "bg-emerald-600 text-white hover:bg-emerald-700"
                                : "bg-slate-100 text-slate-800 hover:bg-slate-200"
                      }`}
                    >
                      {jaInscrito
                        ? "Você está inscrito • Abrir Detalhes"
                        : naFila
                          ? "Na Lista de Espera • Ver Posição"
                          : pelada.status === "ABERTA" && lotada
                            ? "Entrar na Lista de Espera"
                            : pelada.status === "ABERTA"
                              ? `Inscrever-se Agora (${vagasRestantes} ${vagasRestantes === 1 ? "vaga" : "vagas"})`
                              : "Ver Detalhes da Partida"}
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {user?.papel === "ADMIN" ? (
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/grupos"
            className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white hover:bg-slate-800"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Gerenciar Grupos, Quadras &amp; Recorrência</span>
          </Link>
        </div>
      ) : null}

      <ModalDialog
        open={modalAgendar}
        onClose={() => setModalAgendar(false)}
        title="Agendar Nova Pelada"
        description="Escolha o grupo, quadra compatível e limite de atletas."
      >
        <form onSubmit={handleAgendarPelada} className="space-y-4">
          {formErro ? (
            <div role="alert" className="rounded-xl bg-rose-50 p-3 text-xs font-medium text-rose-800">
              {formErro}
            </div>
          ) : null}

          {grupos.length === 0 ? (
            <p className="text-sm text-slate-600">
              Crie primeiro um grupo em{" "}
              <Link href="/grupos" className="font-semibold text-emerald-700 underline">
                Grupos
              </Link>
              .
            </p>
          ) : (
            <>
              <div>
                <label htmlFor="ag-grupo" className="block text-sm font-semibold text-slate-800">
                  Grupo
                </label>
                <select
                  id="ag-grupo"
                  required
                  value={grupoId}
                  onChange={(e) => setGrupoId(e.target.value)}
                  className="mt-1.5 min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3 text-base"
                >
                  {grupos.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.nome} ({g.esporte.nome})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="ag-quadra" className="block text-sm font-semibold text-slate-800">
                  Quadra
                </label>
                <select
                  id="ag-quadra"
                  required
                  value={quadraId}
                  onChange={(e) => {
                    setQuadraId(e.target.value);
                    const q = quadras.find((item) => item.id === e.target.value);
                    if (q) setValorQuadra(String(q.valorHora));
                  }}
                  className="mt-1.5 min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3 text-base"
                >
                  {quadrasCompativeis.map((q) => (
                    <option key={q.id} value={q.id}>
                      {q.nome} — R$ {q.valorHora.toFixed(2)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="ag-data" className="block text-sm font-semibold text-slate-800">
                  Data e Horário
                </label>
                <input
                  id="ag-data"
                  type="datetime-local"
                  required
                  value={dataHora}
                  onChange={(e) => setDataHora(e.target.value)}
                  className="mt-1.5 min-h-12 w-full rounded-xl border border-slate-300 px-3 text-base"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="ag-limite" className="block text-sm font-semibold text-slate-800">
                    Limite de vagas
                  </label>
                  <input
                    id="ag-limite"
                    type="text"
                    inputMode="numeric"
                    required
                    value={limiteMaximo}
                    onChange={(e) => setLimiteMaximo(e.target.value.replace(/\D/g, ""))}
                    className="font-mono-num mt-1.5 min-h-12 w-full rounded-xl border border-slate-300 px-3 text-base"
                  />
                </div>
                <div>
                  <label htmlFor="ag-valor" className="block text-sm font-semibold text-slate-800">
                    Valor da quadra (R$)
                  </label>
                  <input
                    id="ag-valor"
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={valorQuadra}
                    onChange={(e) => setValorQuadra(e.target.value)}
                    className="font-mono-num mt-1.5 min-h-12 w-full rounded-xl border border-slate-300 px-3 text-base"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={salvando}
                className="min-h-12 w-full rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                {salvando ? "Agendando..." : "Confirmar Agendamento"}
              </button>
            </>
          )}
        </form>
      </ModalDialog>
    </AppShell>
  );
}
