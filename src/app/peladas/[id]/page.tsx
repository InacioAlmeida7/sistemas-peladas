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

  // Modal Link de Convite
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
      subtitle={pelada ? `${pelada.grupo.esporte.nome} • ${pelada.quadra.nome}` : "Carregando..."}
    >
      <div className="mb-4">
        <Link
          href="/"
          className="inline-flex min-h-10 items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Voltar para Peladas</span>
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
          <div className="h-36 animate-pulse rounded-2xl bg-slate-200" />
          <div className="h-48 animate-pulse rounded-2xl bg-slate-200" />
        </div>
      ) : pelada ? (
        <div className="space-y-5">
          {/* Card Principal da Quadra e Vagas (Tela 3) */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge tone="blue">{pelada.grupo.esporte.nome}</StatusBadge>
                  <StatusBadge
                    tone={
                      pelada.status === "ABERTA"
                        ? "emerald"
                        : pelada.status === "CONCLUIDA"
                          ? "slate"
                          : "amber"
                    }
                  >
                    {pelada.status}
                  </StatusBadge>
                </div>
                <h2 className="pt-1 font-display text-lg font-bold text-slate-900">
                  {pelada.quadra.nome} — {pelada.quadra.cidade}
                </h2>
                <p className="flex items-center gap-1.5 text-xs text-slate-600">
                  <MapPin className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                  <span>{pelada.quadra.endereco}</span>
                </p>
                <p className="flex items-center gap-1.5 text-xs text-slate-600">
                  <CalendarDays className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                  <span className="font-mono-num">
                    {new Date(pelada.dataHora).toLocaleString("pt-BR")} • Organizador:{" "}
                    {pelada.admin.nome}
                  </span>
                </p>
              </div>

              <div className="text-right">
                <p className="font-mono-num text-lg font-bold text-slate-900">
                  {pelada.inscricoes.length} / {pelada.limiteMaximo}
                </p>
                <p className="text-xs text-slate-500">vagas preenchidas</p>
                {minhaInscricao ? (
                  <div className="mt-2">
                    <StatusBadge tone="emerald">
                      VOCÊ ESTÁ INSCRITO
                      {minhaInscricao.posicao ? ` (${minhaInscricao.posicao.nome.toUpperCase()})` : ""}
                    </StatusBadge>
                  </div>
                ) : minhaEspera ? (
                  <div className="mt-2">
                    <StatusBadge tone="amber">NA FILA #{minhaEspera.ordemFifo}</StatusBadge>
                  </div>
                ) : null}
              </div>
            </div>

            {/* Navegação rápida para Rateio Pix, Chamada/Sorteio e Avaliação/MVP */}
            <div className="mt-4 grid gap-2 sm:grid-cols-3">
              <Link
                href={`/peladas/${pelada.id}/rateio`}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-3 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                <Wallet className="h-4 w-4" aria-hidden="true" />
                <span>Rateio Pix da Quadra</span>
              </Link>
              <Link
                href={`/peladas/${pelada.id}/chamada`}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-blue-600 px-3 text-xs font-semibold text-white hover:bg-blue-700"
              >
                <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
                <span>Chamada &amp; Sorteio</span>
              </Link>
              <Link
                href={`/peladas/${pelada.id}/avaliacao`}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-amber-500 px-3 text-xs font-semibold text-slate-950 hover:bg-amber-400"
              >
                <Star className="h-4 w-4" aria-hidden="true" />
                <span>Avaliação &amp; MVP</span>
              </Link>
            </div>
          </section>

          {/* Seletor Dinâmico de Posição (RN04) */}
          {pelada.status === "ABERTA" && !minhaInscricao && !minhaEspera ? (
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <h3 className="font-display text-base font-bold text-slate-900">
                {pelada.grupo.esporte.usaPosicoes
                  ? `Posição no ${pelada.grupo.esporte.nome} (Dinâmica)`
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
                          className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full px-4 text-xs font-semibold transition ${
                            selecionada
                              ? "bg-emerald-600 text-white shadow-xs"
                              : "bg-slate-100 text-slate-700 hover:bg-slate-200"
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
                <p className="mt-1 text-xs text-slate-600">
                  Este esporte não exige escolha prévia de posição fixa.
                </p>
              )}

              <div className="mt-4">
                {user ? (
                  <button
                    type="button"
                    disabled={acaoEmCurso}
                    onClick={() => void handleInscrever()}
                    className={`min-h-12 w-full rounded-xl px-4 text-sm font-semibold transition disabled:opacity-60 ${
                      pelada.inscricoes.length >= pelada.limiteMaximo
                        ? "bg-amber-500 text-slate-950 hover:bg-amber-400"
                        : "bg-emerald-600 text-white hover:bg-emerald-700"
                    }`}
                  >
                    {acaoEmCurso
                      ? "Processando..."
                      : pelada.inscricoes.length >= pelada.limiteMaximo
                        ? "Entrar na Lista de Espera (FIFO)"
                        : "Confirmar Minha Vaga"}
                  </button>
                ) : (
                  <Link
                    href="/login"
                    className="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700"
                  >
                    Faça login para se inscrever
                  </Link>
                )}
              </div>
            </section>
          ) : null}

          {/* Lista de Inscritos e Fila de Espera FIFO */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 font-display text-base font-bold text-slate-900">
                <Users className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                <span>
                  Inscritos ({pelada.inscricoes.length}/{pelada.limiteMaximo}) e Lista de Espera (
                  {pelada.listaEspera.length})
                </span>
              </h3>
            </div>

            {pelada.inscricoes.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">Nenhum atleta inscrito ainda.</p>
            ) : (
              <ol className="mt-3 divide-y divide-slate-100">
                {pelada.inscricoes.map((ins, index) => (
                  <li key={ins.id} className="flex items-center justify-between gap-3 py-2.5">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        <span className="font-mono-num mr-1.5 text-slate-400">{index + 1}.</span>
                        {ins.nome}
                      </p>
                      <p className="text-xs text-slate-500">
                        {ins.posicao ? `${ins.posicao.nome} (${ins.posicao.sigla})` : "Livre"}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="font-mono-num text-xs font-bold text-emerald-700">
                        Média {ins.mediaHistorica.toFixed(1).replace(".", ",")}
                      </span>
                      {isOrganizador && pelada.status === "ABERTA" ? (
                        <button
                          type="button"
                          disabled={acaoEmCurso}
                          onClick={() => void handleDesinscrever(ins.usuarioId)}
                          title="Remover atleta e promover próximo da fila"
                          aria-label={`Remover ${ins.nome}`}
                          className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-lg border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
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
              <div className="mt-4 space-y-2 border-t border-slate-100 pt-3">
                <p className="text-xs font-bold uppercase tracking-wider text-amber-800">
                  Fila de Espera (Ordem FIFO)
                </p>
                <ul className="space-y-1.5">
                  {pelada.listaEspera.map((esp) => (
                    <li
                      key={esp.id}
                      className="flex items-center justify-between rounded-xl bg-amber-50 px-3 py-2.5 text-xs ring-1 ring-amber-200"
                    >
                      <span className="font-semibold text-amber-950">
                        Fila #{esp.ordemFifo}: {esp.nome}
                        {esp.posicao ? ` • ${esp.posicao.nome}` : ""}
                      </span>
                      <span className="font-semibold text-amber-700">Aguardando</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {/* Ações de Convite e Desinscrição */}
            <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
              {isOrganizador ? (
                <button
                  type="button"
                  onClick={() => {
                    setLinkGerado(null);
                    setModalConvite(true);
                  }}
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white hover:bg-blue-700"
                >
                  <Link2 className="h-4 w-4" aria-hidden="true" />
                  <span>Gerar Link de Convite</span>
                </button>
              ) : null}

              {(minhaInscricao || minhaEspera) && pelada.status === "ABERTA" ? (
                <button
                  type="button"
                  disabled={acaoEmCurso}
                  onClick={() => void handleDesinscrever()}
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 text-sm font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-60"
                >
                  <UserMinus className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {minhaEspera ? "Sair da Fila de Espera" : "Desinscrever (>= 48h)"}
                  </span>
                </button>
              ) : null}
            </div>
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
              <label htmlFor="conv-horas" className="block text-sm font-semibold text-slate-800">
                Validade (horas)
              </label>
              <input
                id="conv-horas"
                type="number"
                min="1"
                max="720"
                value={horasValidade}
                onChange={(e) => setHorasValidade(e.target.value)}
                className="font-mono-num mt-1 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-base"
              />
            </div>
            <div>
              <label htmlFor="conv-limite" className="block text-sm font-semibold text-slate-800">
                Limite de usos
              </label>
              <input
                id="conv-limite"
                type="number"
                min="1"
                disabled={usoUnico}
                value={usoUnico ? "1" : limiteUsos}
                onChange={(e) => setLimiteUsos(e.target.value)}
                className="font-mono-num mt-1 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-base disabled:bg-slate-100"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm font-medium text-slate-800">
            <input
              type="checkbox"
              checked={usoUnico}
              onChange={(e) => setUsoUnico(e.target.checked)}
              className="h-4 w-4 accent-blue-600"
            />
            Uso único (expira após 1 inscrição)
          </label>

          <button
            type="button"
            onClick={() => void handleGerarConvite()}
            className="min-h-12 w-full rounded-xl bg-blue-600 text-sm font-semibold text-white hover:bg-blue-700"
          >
            Gerar Link Agora
          </button>

          {linkGerado ? (
            <div className="space-y-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5">
              <p className="break-all font-mono-num text-xs text-emerald-950">{linkGerado}</p>
              <button
                type="button"
                onClick={() => void copiarLink()}
                className="inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-600 text-xs font-semibold text-white hover:bg-emerald-700"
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
