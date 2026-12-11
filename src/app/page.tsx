"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import {
  ArrowRight,
  CalendarDays,
  MapPin,
  Plus,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Trophy,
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
  coberta: boolean;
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
  admin: { id: string; nome: string };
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
      const [resEsp, resPel, resQdr] = await Promise.all([
        fetch("/api/esportes", { cache: "no-store" }),
        fetch("/api/peladas", { cache: "no-store" }),
        fetch("/api/quadras", { cache: "no-store" }),
      ]);

      if (resEsp.ok) {
        const dEsp = await resEsp.json();
        setEsportes(dEsp.esportes ?? []);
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

      if (resPel.ok) {
        const dPel = await resPel.json();
        setPeladas(dPel.peladas ?? []);
      } else if (resPel.status !== 503) {
        const errData = await resPel.json().catch(() => null);
        setErro(errData?.error ?? "Não foi possível carregar as peladas.");
      }

      if (user?.papel === "ADMIN") {
        const resGrp = await fetch("/api/grupos", { cache: "no-store" });
        if (resGrp.ok) {
          const dGrp = await resGrp.json();
          const list = dGrp.grupos ?? [];
          setGrupos(list);
          if (list[0] && !grupoId) setGrupoId(list[0].id);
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

  const placarGeral = useMemo(() => {
    const abertas = peladas.filter((p) => p.status === "ABERTA");
    const vagasLivres = abertas.reduce(
      (acc, p) => acc + Math.max(0, p.limiteMaximo - p.totalInscritos),
      0,
    );
    const totalFila = abertas.reduce((acc, p) => acc + p.totalFilaEspera, 0);
    return { abertasCount: abertas.length, vagasLivres, totalFila };
  }, [peladas]);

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
      title="Agenda de Peladas"
      subtitle="Temporada 2026: Inscrições, fila FIFO e rateio Pix em tempo real"
    >
      {/* Faixa Promocional / Boletim da Liga Mikasa */}
      <section className="overflow-hidden rounded-[6px] border-2 border-[var(--color-ink)] bg-[var(--color-accent-blue)] text-white">
        <div className="grid items-center md:grid-cols-12">
          <div className="p-4 sm:p-5 md:col-span-8">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge tone="yellow">Edição Mikasa V200W</StatusBadge>
              <span className="text-xs font-semibold text-blue-100">
                Torneio Relâmpago de Sábado às 15h00
              </span>
            </div>
            <h2 className="mt-2 font-display text-2xl font-extrabold uppercase leading-none text-white sm:text-3xl">
              Copa IFES Serra 2026: Vagas abertas com bola oficial e rateio Pix taxa zero
            </h2>
            <p className="mt-1.5 text-sm text-blue-100">
              Partidas com súmula digital, sorteio equilibrado por posição e prêmio MVP da rodada. Confirme sua presença até 48h antes.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 border-t border-white/15 bg-[var(--color-ink)] p-4 md:col-span-4 md:flex-col md:items-stretch md:border-l md:border-t-0">
            <Link
              href="/ranking"
              className="btn-sport btn-mikasa-yellow px-4 text-sm font-bold"
            >
              <Trophy className="h-4 w-4" aria-hidden="true" />
              <span>Ver Ranking da Liga</span>
            </Link>
            <Link
              href="/grupos"
              className="btn-sport border border-white/25 bg-white/10 px-4 text-xs font-semibold text-white hover:bg-white/20"
            >
              <span>Grupos e Quadras</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* Placar de Resumo Conectado (4 colunas divididas por linhas finas) */}
      <section className="mt-4 grid grid-cols-2 divide-x divide-y divide-[var(--color-rule)] border border-[var(--color-rule)] border-t-2 border-t-[var(--color-rule-2)] bg-[var(--color-surface)] rounded-[6px] sm:grid-cols-4 sm:divide-y-0">
        <div className="p-3.5">
          <p className="text-xs font-medium text-[var(--color-muted)]">Status no semestre</p>
          <div className="mt-1 flex items-center gap-1.5">
            {user?.penalizado ? (
              <ShieldAlert className="h-4 w-4 text-[var(--color-danger)]" aria-hidden="true" />
            ) : (
              <ShieldCheck className="h-4 w-4 text-[var(--color-ok)]" aria-hidden="true" />
            )}
            <span className="font-display text-xl font-extrabold uppercase text-[var(--color-ink)]">
              {user ? (user.penalizado ? "Penalizado" : "Apto a jogar") : "Visitante"}
            </span>
          </div>
          <p className="font-mono-num mt-0.5 text-xs text-[var(--color-muted)]">
            {user ? `Faltas ${user.faltasSemestre}/2` : "Entre para se inscrever"}
          </p>
        </div>

        <div className="p-3.5">
          <p className="text-xs font-medium text-[var(--color-muted)]">Peladas abertas</p>
          <p className="font-figure mt-1 text-3xl font-extrabold text-[var(--color-accent-blue)]">
            {placarGeral.abertasCount}
          </p>
          <p className="text-xs text-[var(--color-muted)]">Rodadas programadas</p>
        </div>

        <div className="p-3.5">
          <p className="text-xs font-medium text-[var(--color-muted)]">Vagas livres agora</p>
          <p className="font-figure mt-1 text-3xl font-extrabold text-[var(--color-ink)]">
            {placarGeral.vagasLivres}
          </p>
          <p className="text-xs text-[var(--color-muted)]">Inscrição imediata</p>
        </div>

        <div className="p-3.5">
          <p className="text-xs font-medium text-[var(--color-muted)]">Fila FIFO</p>
          <p className="font-figure mt-1 text-3xl font-extrabold text-[var(--color-ink)]">
            {placarGeral.totalFila}
          </p>
          <p className="text-xs text-[var(--color-muted)]">Aguardando vaga</p>
        </div>
      </section>

      {erro ? (
        <div
          role="alert"
          className="mt-4 rounded-[6px] border border-[var(--color-danger)] bg-[var(--color-danger-tint)] p-4 text-sm text-[var(--color-ink)]"
        >
          <p className="font-semibold text-[var(--color-danger)]">{erro}</p>
          <button
            type="button"
            onClick={() => void carregarDados()}
            className="mt-1 text-xs font-bold underline"
          >
            Tentar novamente
          </button>
        </div>
      ) : null}

      {/* Tabela / Lista Conectada de Peladas */}
      <section className="sheet mt-4 overflow-hidden">
        {/* Barra de Filtros e Ações Integrada */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[var(--color-rule-2)] bg-[var(--color-paper-2)] px-4 py-3">
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filtrar por esporte">
            <button
              type="button"
              onClick={() => setFiltroEsporte("TODOS")}
              className={`min-h-9 rounded-[4px] px-3 text-xs font-bold transition-colors ${
                filtroEsporte === "TODOS"
                  ? "bg-[var(--color-ink)] text-white"
                  : "border border-[var(--color-rule)] bg-white text-[var(--color-ink-2)] hover:bg-[var(--color-paper)]"
              }`}
            >
              Todos
            </button>
            {esportes.map((esp) => (
              <button
                key={esp.id}
                type="button"
                onClick={() => setFiltroEsporte(esp.id)}
                className={`min-h-9 rounded-[4px] px-3 text-xs font-bold transition-colors ${
                  filtroEsporte === esp.id
                    ? "bg-[var(--color-accent-blue)] text-white"
                    : "border border-[var(--color-rule)] bg-white text-[var(--color-ink-2)] hover:bg-[var(--color-paper)]"
                }`}
              >
                {esp.nome}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void carregarDados()}
              aria-label="Atualizar lista de peladas"
              className="btn-sport btn-mikasa-outline min-h-9 px-3 text-xs"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Atualizar</span>
            </button>

            {user?.papel === "ADMIN" ? (
              <button
                type="button"
                onClick={() => setModalAgendar(true)}
                className="btn-sport btn-mikasa-blue min-h-9 px-3.5 text-xs"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Agendar Pelada</span>
              </button>
            ) : !user ? (
              <Link
                href="/login"
                className="btn-sport btn-mikasa-yellow min-h-9 px-3.5 text-xs font-bold"
              >
                Entrar / Criar Conta
              </Link>
            ) : null}
          </div>
        </div>

        {carregando ? (
          <div className="h-64 animate-pulse bg-[var(--color-paper-2)]" />
        ) : peladasFiltradas.length === 0 ? (
          <div className="p-8 text-center">
            <CalendarDays className="mx-auto h-9 w-9 text-[var(--color-muted)]" aria-hidden="true" />
            <h2 className="mt-2 font-display text-xl font-bold uppercase text-[var(--color-ink)]">
              {dbUnconfigured
                ? "Aguardando conexão com o banco PostgreSQL"
                : "Nenhuma pelada encontrada neste filtro"}
            </h2>
            <p className="mt-1 text-sm text-[var(--color-muted)]">
              {user?.papel === "ADMIN"
                ? "Crie um grupo ou agende uma nova partida para abrir inscrições."
                : "Selecione outro esporte acima ou acompanhe o calendário dos grupos."}
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-[var(--color-rule)]">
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

              const dt = new Date(pelada.dataHora);
              const diaMes = dt.toLocaleDateString("pt-BR", {
                day: "2-digit",
                month: "2-digit",
              });
              const diaSemana = dt.toLocaleDateString("pt-BR", { weekday: "short" });
              const horario = dt.toLocaleTimeString("pt-BR", {
                hour: "2-digit",
                minute: "2-digit",
              });

              let statusBadgeTone: "ok" | "yellow" | "blue" | "danger" | "outline" = "ok";
              let statusLabel = "Aberta";
              if (pelada.status === "ABERTA" && lotada) {
                statusBadgeTone = "yellow";
                statusLabel = "Lotada";
              } else if (pelada.status === "EM_ANDAMENTO") {
                statusBadgeTone = "blue";
                statusLabel = "Em andamento";
              } else if (pelada.status === "CONCLUIDA") {
                statusBadgeTone = "outline";
                statusLabel = "Concluída";
              } else if (pelada.status === "CANCELADA") {
                statusBadgeTone = "danger";
                statusLabel = "Cancelada";
              }

              return (
                <li
                  key={pelada.id}
                  className="grid grid-cols-1 items-center gap-4 p-4 transition-colors hover:bg-[var(--color-paper)] md:grid-cols-12"
                >
                  {/* Coluna Data e Hora */}
                  <div className="flex items-center gap-3 md:col-span-2 md:block">
                    <div className="inline-flex min-w-20 flex-col items-center justify-center rounded-[4px] border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-2.5 py-2 text-center md:w-full">
                      <span className="text-[11px] font-bold text-[var(--color-accent-blue)]">
                        {diaSemana}
                      </span>
                      <span className="font-figure text-2xl font-extrabold text-[var(--color-ink)]">
                        {diaMes}
                      </span>
                      <span className="font-mono-num text-xs font-semibold text-[var(--color-ink-2)]">
                        {horario}
                      </span>
                    </div>
                  </div>

                  {/* Coluna Informações da Partida */}
                  <div className="space-y-1.5 md:col-span-6">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <StatusBadge tone="blue">{pelada.grupo.esporte.nome}</StatusBadge>
                      <StatusBadge tone={statusBadgeTone}>{statusLabel}</StatusBadge>
                      {pelada.recorrente ? (
                        <StatusBadge tone="outline">Recorrente 14d</StatusBadge>
                      ) : null}
                      {jaInscrito ? <StatusBadge tone="ok">Você inscrito</StatusBadge> : null}
                      {naFila ? <StatusBadge tone="yellow">Na fila</StatusBadge> : null}
                    </div>

                    <h3 className="font-display text-xl font-extrabold uppercase text-[var(--color-ink)]">
                      {pelada.grupo.nome}
                    </h3>

                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[var(--color-ink-2)]">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-[var(--color-accent-blue)]" aria-hidden="true" />
                        <span>
                          {pelada.quadra.nome}, {pelada.quadra.cidade} (
                          {pelada.quadra.coberta ? "Coberta" : "Aberta"})
                        </span>
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Wallet className="h-3.5 w-3.5 text-[var(--color-ok)]" aria-hidden="true" />
                        <span className="font-mono-num font-semibold">
                          R$ {rateioEstimado.toFixed(2).replace(".", ",")} estimado / atleta
                        </span>
                      </span>
                    </div>
                    <p className="text-xs text-[var(--color-muted)]">
                      Organização: {pelada.admin.nome}
                    </p>
                  </div>

                  {/* Coluna Vagas e Ação */}
                  <div className="space-y-2.5 md:col-span-4">
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="inline-flex items-center gap-1 font-semibold text-[var(--color-ink)]">
                          <Users className="h-3.5 w-3.5 text-[var(--color-accent-blue)]" aria-hidden="true" />
                          <span className="font-mono-num">
                            {pelada.totalInscritos} / {pelada.limiteMaximo} inscritos
                          </span>
                        </span>
                        <span className="font-mono-num text-[var(--color-muted)]">
                          {pelada.totalFilaEspera > 0
                            ? `${pelada.totalFilaEspera} na fila FIFO`
                            : `${vagasRestantes} vaga(s)`}
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-[2px] bg-[var(--color-paper-2)]">
                        <div
                          className={`h-full ${
                            lotada
                              ? "bg-[var(--color-accent-yellow-deep)]"
                              : "bg-[var(--color-accent-blue)]"
                          }`}
                          style={{ width: `${ocupacaoPct}%` }}
                        />
                      </div>
                    </div>

                    <Link
                      href={`/peladas/${pelada.id}`}
                      className={`btn-sport w-full px-4 text-sm ${
                        jaInscrito
                          ? "btn-mikasa-ink"
                          : lotada && pelada.status === "ABERTA"
                            ? "btn-mikasa-yellow font-bold"
                            : pelada.status === "ABERTA"
                              ? "btn-mikasa-blue"
                              : "btn-mikasa-outline"
                      }`}
                    >
                      {jaInscrito
                        ? "Confirmado (ver detalhes)"
                        : naFila
                          ? "Ver posição na fila"
                          : pelada.status === "ABERTA" && lotada
                            ? "Entrar na Lista de Espera"
                            : pelada.status === "ABERTA"
                              ? `Inscrever-se (${vagasRestantes} ${vagasRestantes === 1 ? "vaga" : "vagas"})`
                              : "Ver Súmula e Avaliação"}
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Guia Operacional & Quadras Parceiras Conectadas */}
      <section className="sheet mt-4 grid divide-y divide-[var(--color-rule)] md:grid-cols-2 md:divide-x md:divide-y-0">
        <div className="p-4 sm:p-5">
          <h2 className="font-display text-lg font-bold uppercase text-[var(--color-ink)]">
            Regulamento Rápido da Liga
          </h2>
          <dl className="mt-3 divide-y divide-[var(--color-rule)] text-xs">
            <div className="flex justify-between gap-4 py-2">
              <dt className="font-semibold text-[var(--color-ink)]">Faltas no semestre (RN03)</dt>
              <dd className="text-right text-[var(--color-muted)]">2 faltas bloqueiam novas inscrições</dd>
            </div>
            <div className="flex justify-between gap-4 py-2">
              <dt className="font-semibold text-[var(--color-ink)]">Cancelamento sem falta (RN06)</dt>
              <dd className="text-right text-[var(--color-muted)]">Até 48h antes da partida</dd>
            </div>
            <div className="flex justify-between gap-4 py-2">
              <dt className="font-semibold text-[var(--color-ink)]">Sorteio equilibrado (RN07/12)</dt>
              <dd className="text-right text-[var(--color-muted)]">Só presentes, separado por posição</dd>
            </div>
            <div className="flex justify-between gap-4 py-2">
              <dt className="font-semibold text-[var(--color-ink)]">Votação MVP (RN17)</dt>
              <dd className="text-right text-[var(--color-muted)]">1 voto por presente, sem autovoto</dd>
            </div>
          </dl>
        </div>

        <div className="p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold uppercase text-[var(--color-ink)]">
              Quadras Cadastradas
            </h2>
            <Link
              href="/grupos"
              className="text-xs font-bold text-[var(--color-accent-blue)] hover:underline"
            >
              Gerenciar grupos e quadras
            </Link>
          </div>
          {quadras.length === 0 ? (
            <p className="mt-3 text-xs text-[var(--color-muted)]">
              Nenhuma quadra listada no momento.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-[var(--color-rule)] text-xs">
              {quadras.map((q) => (
                <li key={q.id} className="flex items-center justify-between gap-2 py-2">
                  <div>
                    <p className="font-semibold text-[var(--color-ink)]">{q.nome}</p>
                    <p className="text-[var(--color-muted)]">
                      {q.cidade}, {q.coberta ? "Quadra coberta" : "Quadra aberta"}
                    </p>
                  </div>
                  <span className="font-mono-num font-bold text-[var(--color-accent-blue)]">
                    R$ {q.valorHora.toFixed(2).replace(".", ",")}/h
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <ModalDialog
        open={modalAgendar}
        onClose={() => setModalAgendar(false)}
        title="Agendar Nova Pelada"
        description="Escolha o grupo, quadra compatível e limite de atletas."
      >
        <form onSubmit={handleAgendarPelada} className="space-y-4">
          {formErro ? (
            <div role="alert" className="rounded-[6px] border border-[var(--color-danger)] bg-[var(--color-danger-tint)] p-3 text-xs font-medium text-[var(--color-danger)]">
              {formErro}
            </div>
          ) : null}

          {grupos.length === 0 ? (
            <p className="text-sm text-[var(--color-muted)]">
              Crie primeiro um grupo em{" "}
              <Link href="/grupos" className="font-semibold text-[var(--color-accent-blue)] underline">
                Grupos
              </Link>
              .
            </p>
          ) : (
            <>
              <div>
                <label htmlFor="ag-grupo" className="block text-sm font-semibold text-[var(--color-ink)]">
                  Grupo
                </label>
                <select
                  id="ag-grupo"
                  required
                  value={grupoId}
                  onChange={(e) => setGrupoId(e.target.value)}
                  className="input-sport mt-1.5 w-full px-3"
                >
                  {grupos.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.nome} ({g.esporte.nome})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="ag-quadra" className="block text-sm font-semibold text-[var(--color-ink)]">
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
                  className="input-sport mt-1.5 w-full px-3"
                >
                  {quadrasCompativeis.map((q) => (
                    <option key={q.id} value={q.id}>
                      {q.nome} (R$ {q.valorHora.toFixed(2)})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="ag-data" className="block text-sm font-semibold text-[var(--color-ink)]">
                  Data e Horário
                </label>
                <input
                  id="ag-data"
                  type="datetime-local"
                  required
                  value={dataHora}
                  onChange={(e) => setDataHora(e.target.value)}
                  className="input-sport mt-1.5 w-full px-3"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="ag-limite" className="block text-sm font-semibold text-[var(--color-ink)]">
                    Limite de vagas
                  </label>
                  <input
                    id="ag-limite"
                    type="text"
                    inputMode="numeric"
                    required
                    value={limiteMaximo}
                    onChange={(e) => setLimiteMaximo(e.target.value.replace(/\D/g, ""))}
                    className="input-sport font-mono-num mt-1.5 w-full px-3"
                  />
                </div>
                <div>
                  <label htmlFor="ag-valor" className="block text-sm font-semibold text-[var(--color-ink)]">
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
                    className="input-sport font-mono-num mt-1.5 w-full px-3"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={salvando}
                className="btn-sport btn-mikasa-blue w-full px-4 text-sm"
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
