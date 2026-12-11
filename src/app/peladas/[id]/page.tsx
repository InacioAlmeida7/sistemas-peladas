"use client";

import { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarDays,
  Check,
  ClipboardCheck,
  Copy,
  Link2,
  MapPin,
  Star,
  UserMinus,
  Users,
  Wallet,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/components/AuthProvider";
import { ModalDialog } from "@/components/ModalDialog";
import { StatusBadge } from "@/components/StatusBadge";

interface Posicao {
  id: string;
  nome: string;
  sigla: string;
}

interface PeladaDetalhes {
  id: string;
  adminId: string;
  dataHora: string;
  limiteMaximo: number;
  status: "ABERTA" | "EM_ANDAMENTO" | "CONCLUIDA" | "CANCELADA";
  presencasConfirmadas: boolean;
  valorQuadra: number;
  grupo: {
    id: string;
    nome: string;
    descricao: string;
    cidade: string;
    recorrente: boolean;
    esporte: {
      id: string;
      nome: string;
      qtdPorEquipe: number;
      usaPosicoes: boolean;
      posicoes: Posicao[];
    };
  };
  quadra: {
    id: string;
    nome: string;
    endereco: string;
    cidade: string;
    valorHora: number;
    coberta: boolean;
  };
  admin: { id: string; nome: string };
  inscricoes: Array<{
    id: string;
    usuarioId: string;
    nome: string;
    cidade: string;
    posicao: Posicao | null;
    presente: boolean;
    mediaHistorica: number;
  }>;
  listaEspera: Array<{
    id: string;
    usuarioId: string;
    nome: string;
    ordemFifo: number;
    posicao: Posicao | null;
  }>;
}

export default function PeladaDetalhesPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ convite?: string }>;
}) {
  const { id } = use(params);
  const { convite } = use(searchParams);
  const { user } = useAuth();

  const [pelada, setPelada] = useState<PeladaDetalhes | null>(null);
  const [posicaoSelecionada, setPosicaoSelecionada] = useState<string>("");
  const [carregando, setCarregando] = useState(true);
  const [acaoEmCurso, setAcaoEmCurso] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState<string | null>(null);

  const [modalConvite, setModalConvite] = useState(false);
  const [usoUnico, setUsoUnico] = useState(false);
  const [limiteUsos, setLimiteUsos] = useState("15");
  const [horasValidade, setHorasValidade] = useState("72");
  const [linkGerado, setLinkGerado] = useState<string | null>(null);
  const [copiado, setCopiado] = useState(false);

  const carregarPelada = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      const res = await fetch(`/api/peladas/${id}`, { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) {
        setErro(data.error ?? "Não foi possível carregar os detalhes da pelada.");
        return;
      }
      const det: PeladaDetalhes = data.pelada;
      setPelada(det);
      if (det.grupo.esporte.usaPosicoes && det.grupo.esporte.posicoes[0] && !posicaoSelecionada) {
        setPosicaoSelecionada(det.grupo.esporte.posicoes[0].id);
      }
    } catch {
      setErro("Erro de conexão ao carregar a pelada.");
    } finally {
      setCarregando(false);
    }
  }, [id, posicaoSelecionada]);

  useEffect(() => {
    void carregarPelada();
  }, [carregarPelada]);

  const minhaInscricao = user
    ? pelada?.inscricoes.find((i) => i.usuarioId === user.id)
    : undefined;
  const minhaEspera = user
    ? pelada?.listaEspera.find((f) => f.usuarioId === user.id)
    : undefined;
  const isOrganizador = Boolean(user && pelada && user.id === pelada.adminId);

  async function handleInscrever() {
    if (!pelada) return;
    setErro(null);
    setSucesso(null);
    setAcaoEmCurso(true);
    try {
      const res = await fetch(`/api/peladas/${pelada.id}/inscrever`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          posicaoId: pelada.grupo.esporte.usaPosicoes ? posicaoSelecionada : null,
          codigoConvite: convite ?? null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErro(data.error ?? "Erro ao confirmar inscrição.");
        return;
      }
      setSucesso(data.mensagem ?? "Inscrição realizada.");
      await carregarPelada();
    } catch {
      setErro("Erro de conexão ao realizar inscrição.");
    } finally {
      setAcaoEmCurso(false);
    }
  }

  async function handleDesinscrever(alvoUsuarioId?: string) {
    if (!pelada) return;
    setErro(null);
    setSucesso(null);
    setAcaoEmCurso(true);
    try {
      const qs = alvoUsuarioId ? `?usuarioId=${encodeURIComponent(alvoUsuarioId)}` : "";
      const res = await fetch(`/api/peladas/${pelada.id}/inscrever${qs}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        setErro(data.error ?? "Não foi possível cancelar a inscrição.");
        return;
      }
      setSucesso(data.mensagem ?? "Atualizado com sucesso.");
      await carregarPelada();
    } catch {
      setErro("Erro de conexão ao cancelar inscrição.");
    } finally {
      setAcaoEmCurso(false);
    }
  }

  async function handleGerarConvite() {
    if (!pelada) return;
    setErro(null);
    setCopiado(false);
    const res = await fetch(`/api/peladas/${pelada.id}/convite`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        usoUnico,
        limiteUsos: Number(limiteUsos),
        horasValidade: Number(horasValidade),
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErro(data.error ?? "Não foi possível gerar link de convite.");
      return;
    }
    const url = `${window.location.origin}/convite/${data.link.codigoHash}`;
    setLinkGerado(url);
  }

  async function copiarLink() {
    if (!linkGerado) return;
    await navigator.clipboard.writeText(linkGerado);
    setCopiado(true);
  }

  return (
    <AppShell
      title={pelada ? `${pelada.grupo.nome}` : "Detalhes da Pelada"}
      subtitle={pelada ? `${pelada.grupo.esporte.nome} (${pelada.quadra.nome})` : "Carregando..."}
    >
      <div className="mb-3">
        <Link
          href="/"
          className="inline-flex min-h-10 items-center gap-1.5 text-xs font-bold text-[var(--color-accent-blue)] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Voltar para Peladas</span>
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
        <div className="h-72 animate-pulse rounded-[6px] bg-[var(--color-paper-2)]" />
      ) : pelada ? (
        <div className="space-y-4">
          {/* Painel Unificado da Partida e Navegação de Ações */}
          <section className="sheet overflow-hidden">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--color-rule)] p-5">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <StatusBadge tone="blue">{pelada.grupo.esporte.nome}</StatusBadge>
                  <StatusBadge
                    tone={
                      pelada.status === "ABERTA"
                        ? "ok"
                        : pelada.status === "CONCLUIDA"
                          ? "outline"
                          : "yellow"
                    }
                  >
                    {pelada.status}
                  </StatusBadge>
                  {minhaInscricao ? (
                    <StatusBadge tone="ok">
                      Inscrito
                      {minhaInscricao.posicao ? ` (${minhaInscricao.posicao.sigla})` : ""}
                    </StatusBadge>
                  ) : minhaEspera ? (
                    <StatusBadge tone="yellow">Na fila #{minhaEspera.ordemFifo}</StatusBadge>
                  ) : null}
                </div>

                <h2 className="font-display text-2xl font-extrabold uppercase text-[var(--color-ink)]">
                  {pelada.quadra.nome}, {pelada.quadra.cidade}
                </h2>
                <p className="flex items-center gap-1.5 text-xs text-[var(--color-muted)]">
                  <MapPin className="h-3.5 w-3.5 text-[var(--color-accent-blue)]" aria-hidden="true" />
                  <span>{pelada.quadra.endereco}</span>
                </p>
                <p className="flex items-center gap-1.5 text-xs text-[var(--color-ink-2)]">
                  <CalendarDays className="h-3.5 w-3.5 text-[var(--color-accent-blue)]" aria-hidden="true" />
                  <span className="font-mono-num">
                    {new Date(pelada.dataHora).toLocaleString("pt-BR")} | Organização: {pelada.admin.nome}
                  </span>
                </p>
              </div>

              <div className="rounded-[4px] border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-4 py-2.5 text-right">
                <p className="font-figure text-3xl font-extrabold text-[var(--color-ink)]">
                  {pelada.inscricoes.length} / {pelada.limiteMaximo}
                </p>
                <p className="text-xs font-medium text-[var(--color-muted)]">vagas preenchidas</p>
              </div>
            </div>

            <div className="grid divide-y divide-[var(--color-rule)] bg-[var(--color-paper)] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
              <Link
                href={`/peladas/${pelada.id}/rateio`}
                className="flex min-h-12 items-center justify-center gap-2 px-4 text-xs font-bold text-[var(--color-ink)] transition-colors hover:bg-[var(--color-accent-blue)] hover:text-white"
              >
                <Wallet className="h-4 w-4" aria-hidden="true" />
                <span>Rateio Pix da Quadra</span>
              </Link>
              <Link
                href={`/peladas/${pelada.id}/chamada`}
                className="flex min-h-12 items-center justify-center gap-2 px-4 text-xs font-bold text-[var(--color-ink)] transition-colors hover:bg-[var(--color-accent-blue)] hover:text-white"
              >
                <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
                <span>Chamada &amp; Sorteio</span>
              </Link>
              <Link
                href={`/peladas/${pelada.id}/avaliacao`}
                className="flex min-h-12 items-center justify-center gap-2 bg-[var(--color-accent-yellow)] px-4 text-xs font-bold text-[var(--color-ink)] transition-colors hover:bg-[var(--color-accent-yellow-deep)]"
              >
                <Star className="h-4 w-4" aria-hidden="true" />
                <span>Avaliação &amp; MVP</span>
              </Link>
            </div>
          </section>

          {/* Seletor de Posição e Inscrição */}
          {pelada.status === "ABERTA" && !minhaInscricao && !minhaEspera ? (
            <section className="sheet p-5">
              <h3 className="font-display text-lg font-bold uppercase text-[var(--color-ink)]">
                {pelada.grupo.esporte.usaPosicoes
                  ? `Escolha sua posição (${pelada.grupo.esporte.nome})`
                  : `Inscrição em ${pelada.grupo.esporte.nome}`}
              </h3>

              {pelada.grupo.esporte.usaPosicoes ? (
                <fieldset className="mt-3">
                  <legend className="visually-hidden">Escolha sua posição na partida</legend>
                  <div className="flex flex-wrap gap-2">
                    {pelada.grupo.esporte.posicoes.map((pos) => {
                      const selecionada = posicaoSelecionada === pos.id;
                      return (
                        <label
                          key={pos.id}
                          className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-[4px] border px-3.5 text-xs font-bold transition-colors ${
                            selecionada
                              ? "border-[var(--color-accent-blue-deep)] bg-[var(--color-accent-blue)] text-white"
                              : "border-[var(--color-rule)] bg-white text-[var(--color-ink-2)] hover:bg-[var(--color-paper-2)]"
                          }`}
                        >
                          <input
                            type="radio"
                            name="posicaoId"
                            value={pos.id}
                            checked={selecionada}
                            onChange={() => setPosicaoSelecionada(pos.id)}
                            className="visually-hidden"
                          />
                          <span>
                            {pos.nome} ({pos.sigla})
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </fieldset>
              ) : (
                <p className="mt-1 text-xs text-[var(--color-muted)]">
                  Este esporte não exige posição fixa na inscrição.
                </p>
              )}

              <div className="mt-4">
                {user ? (
                  <button
                    type="button"
                    disabled={acaoEmCurso}
                    onClick={() => void handleInscrever()}
                    className={`btn-sport w-full px-4 text-sm ${
                      pelada.inscricoes.length >= pelada.limiteMaximo
                        ? "btn-mikasa-yellow font-bold"
                        : "btn-mikasa-blue"
                    }`}
                  >
                    {acaoEmCurso
                      ? "Processando..."
                      : pelada.inscricoes.length >= pelada.limiteMaximo
                        ? "Entrar na Lista de Espera (FIFO)"
                        : "Confirmar Minha Vaga"}
                  </button>
                ) : (
                  <Link href="/login" className="btn-sport btn-mikasa-blue w-full px-4 text-sm">
                    Faça login para se inscrever
                  </Link>
                )}
              </div>
            </section>
          ) : null}

          {/* Lista Conectada de Inscritos e Fila FIFO */}
          <section className="sheet overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-rule)] bg-[var(--color-paper-2)] px-4 py-3">
              <h3 className="flex items-center gap-2 font-display text-lg font-bold uppercase text-[var(--color-ink)]">
                <Users className="h-4 w-4 text-[var(--color-accent-blue)]" aria-hidden="true" />
                <span>
                  Inscritos ({pelada.inscricoes.length}/{pelada.limiteMaximo}) e Lista de Espera ({pelada.listaEspera.length})
                </span>
              </h3>

              <div className="flex flex-wrap gap-2">
                {isOrganizador ? (
                  <button
                    type="button"
                    onClick={() => {
                      setLinkGerado(null);
                      setModalConvite(true);
                    }}
                    className="btn-sport btn-mikasa-blue min-h-9 px-3 text-xs"
                  >
                    <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Link de Convite</span>
                  </button>
                ) : null}

                {(minhaInscricao || minhaEspera) && pelada.status === "ABERTA" ? (
                  <button
                    type="button"
                    disabled={acaoEmCurso}
                    onClick={() => void handleDesinscrever()}
                    className="btn-sport min-h-9 border border-[var(--color-danger)] bg-[var(--color-danger-tint)] px-3 text-xs text-[var(--color-danger)] hover:bg-[var(--color-danger)] hover:text-white"
                  >
                    <UserMinus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{minhaEspera ? "Sair da Fila" : "Desinscrever (>= 48h)"}</span>
                  </button>
                ) : null}
              </div>
            </div>

            {pelada.inscricoes.length === 0 ? (
              <p className="p-5 text-sm text-[var(--color-muted)]">Nenhum atleta inscrito ainda.</p>
            ) : (
              <ol className="divide-y divide-[var(--color-rule)]">
                {pelada.inscricoes.map((ins, index) => (
                  <li
                    key={ins.id}
                    className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-[var(--color-paper)]"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-[var(--color-ink)]">
                        <span className="font-mono-num mr-2 text-[var(--color-muted)]">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        {ins.nome}
                      </p>
                      <p className="text-xs text-[var(--color-muted)]">
                        {ins.posicao ? `${ins.posicao.nome} (${ins.posicao.sigla})` : "Posição livre"}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="font-mono-num rounded-[4px] bg-[var(--color-paper-2)] px-2 py-0.5 text-xs font-bold text-[var(--color-ink)]">
                        Média {ins.mediaHistorica.toFixed(2).replace(".", ",")}
                      </span>
                      {isOrganizador && pelada.status === "ABERTA" ? (
                        <button
                          type="button"
                          disabled={acaoEmCurso}
                          onClick={() => void handleDesinscrever(ins.usuarioId)}
                          title="Remover atleta e promover próximo da fila"
                          aria-label={`Remover ${ins.nome}`}
                          className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-[4px] border border-[var(--color-danger)] bg-[var(--color-danger-tint)] text-[var(--color-danger)] hover:bg-[var(--color-danger)] hover:text-white"
                        >
                          <UserMinus className="h-4 w-4" aria-hidden="true" />
                        </button>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ol>
            )}

            {pelada.listaEspera.length > 0 ? (
              <div className="border-t-2 border-[var(--color-rule-2)] bg-[var(--color-accent-yellow-tint)]">
                <div className="border-b border-[var(--color-rule)] px-4 py-2 text-xs font-bold text-[var(--color-ink)]">
                  Lista de espera (ordem FIFO)
                </div>
                <ul className="divide-y divide-[var(--color-rule)]">
                  {pelada.listaEspera.map((esp) => (
                    <li
                      key={esp.id}
                      className="flex items-center justify-between px-4 py-2.5 text-xs"
                    >
                      <span className="font-semibold text-[var(--color-ink)]">
                        Fila #{esp.ordemFifo}: {esp.nome}
                        {esp.posicao ? ` (${esp.posicao.nome})` : ""}
                      </span>
                      <StatusBadge tone="yellow">Aguardando</StatusBadge>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </section>
        </div>
      ) : null}

      <ModalDialog
        open={modalConvite}
        onClose={() => setModalConvite(false)}
        title="Gerar Link de Convite"
        description="Compartilhe com convidados com controle de expiração e limite de usos (RN08/RN09)."
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="conv-horas" className="block text-sm font-semibold text-[var(--color-ink)]">
                Validade (horas)
              </label>
              <input
                id="conv-horas"
                type="number"
                min="1"
                max="720"
                value={horasValidade}
                onChange={(e) => setHorasValidade(e.target.value)}
                className="input-sport font-mono-num mt-1 w-full px-3"
              />
            </div>
            <div>
              <label htmlFor="conv-limite" className="block text-sm font-semibold text-[var(--color-ink)]">
                Limite de usos
              </label>
              <input
                id="conv-limite"
                type="number"
                min="1"
                disabled={usoUnico}
                value={usoUnico ? "1" : limiteUsos}
                onChange={(e) => setLimiteUsos(e.target.value)}
                className="input-sport font-mono-num mt-1 w-full px-3 disabled:bg-[var(--color-paper-2)]"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm font-medium text-[var(--color-ink)]">
            <input
              type="checkbox"
              checked={usoUnico}
              onChange={(e) => setUsoUnico(e.target.checked)}
              className="h-4 w-4 accent-[var(--color-accent-blue)]"
            />
            Uso único (expira após 1 inscrição)
          </label>

          <button
            type="button"
            onClick={() => void handleGerarConvite()}
            className="btn-sport btn-mikasa-blue w-full"
          >
            Gerar Link Agora
          </button>

          {linkGerado ? (
            <div className="space-y-2 rounded-[6px] border border-[var(--color-accent-blue)] bg-[var(--color-accent-blue-tint)] p-3.5">
              <p className="font-mono-num break-all text-xs text-[var(--color-ink)]">{linkGerado}</p>
              <button
                type="button"
                onClick={() => void copiarLink()}
                className="btn-sport btn-mikasa-ink min-h-10 w-full text-xs"
              >
                {copiado ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                <span>{copiado ? "Link Copiado!" : "Copiar Link"}</span>
              </button>
            </div>
          ) : null}
        </div>
      </ModalDialog>
    </AppShell>
  );
}
