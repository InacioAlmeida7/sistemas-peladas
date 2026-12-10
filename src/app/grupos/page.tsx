"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { CalendarClock, MapPin, Plus, Repeat, Trophy, Users } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/components/AuthProvider";
import { ModalDialog } from "@/components/ModalDialog";
import { StatusBadge } from "@/components/StatusBadge";
import { DiaSemana } from "@/server/cdp/enums";

interface EsporteItem {
  id: string;
  nome: string;
  qtdPorEquipe: number;
  usaPosicoes: boolean;
  posicoes: Array<{ id: string; nome: string; sigla: string }>;
}

interface QuadraItem {
  id: string;
  nome: string;
  endereco: string;
  cidade: string;
  valorHora: number;
  coberta: boolean;
  esportes: Array<{ esporteId: string; nome: string }>;
}

interface GrupoItem {
  id: string;
  adminId: string;
  esporteId: string;
  nome: string;
  descricao: string;
  cidade: string;
  esporte: { id: string; nome: string; qtdPorEquipe: number };
  admin: { id: string; nome: string };
  recorrencia: {
    diasSemana: DiaSemana[];
    horarioPadrao: string;
    horizonteDias: number;
    ativa: boolean;
  } | null;
  _count: { peladas: number };
}

const DIAS_OPCOES: Array<{ value: DiaSemana; label: string }> = [
  { value: DiaSemana.SEGUNDA, label: "Seg" },
  { value: DiaSemana.TERCA, label: "Ter" },
  { value: DiaSemana.QUARTA, label: "Qua" },
  { value: DiaSemana.QUINTA, label: "Qui" },
  { value: DiaSemana.SEXTA, label: "Sex" },
  { value: DiaSemana.SABADO, label: "Sáb" },
  { value: DiaSemana.DOMINGO, label: "Dom" },
];

export default function GruposPage() {
  const { user } = useAuth();
  const [grupos, setGrupos] = useState<GrupoItem[]>([]);
  const [esportes, setEsportes] = useState<EsporteItem[]>([]);
  const [quadras, setQuadras] = useState<QuadraItem[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [msgStatus, setMsgStatus] = useState<string | null>(null);

  // Modais Admin
  const [modalGrupo, setModalGrupo] = useState(false);
  const [modalQuadra, setModalQuadra] = useState(false);
  const [modalEsporte, setModalEsporte] = useState(false);
  const [modalRecorrenciaGrupo, setModalRecorrenciaGrupo] = useState<GrupoItem | null>(null);

  // Form Grupo
  const [gNome, setGNome] = useState("");
  const [gDesc, setGDesc] = useState("");
  const [gCidade, setGCidade] = useState("Serra");
  const [gEsporteId, setGEsporteId] = useState("");

  // Form Quadra
  const [qNome, setQNome] = useState("");
  const [qEnd, setQEnd] = useState("");
  const [qCidade, setQCidade] = useState("Serra");
  const [qValor, setQValor] = useState("180");
  const [qCoberta, setQCoberta] = useState(true);
  const [qEsportes, setQEsportes] = useState<string[]>([]);

  // Form Esporte
  const [eNome, setENome] = useState("");
  const [eQtd, setEQtd] = useState("6");
  const [eUsaPos, setEUsaPos] = useState(true);
  const [ePosTexto, setEPosTexto] = useState("Goleiro:GOL, Zagueiro:ZAG, Atacante:ATA");

  // Form Recorrência
  const [recDias, setRecDias] = useState<DiaSemana[]>([DiaSemana.QUARTA]);
  const [recHora, setRecHora] = useState("19:30");
  const [recQuadraId, setRecQuadraId] = useState("");
  const [recLimite, setRecLimite] = useState("12");
  const [recValor, setRecValor] = useState("180");
  const [recAtiva, setRecAtiva] = useState(true);

  const [formErro, setFormErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);

  const carregarTudo = useCallback(async () => {
    setCarregando(true);
    try {
      const [rGrp, rEsp, rQdr] = await Promise.all([
        fetch("/api/grupos", { cache: "no-store" }),
        fetch("/api/esportes", { cache: "no-store" }),
        fetch("/api/quadras", { cache: "no-store" }),
      ]);

      if (rGrp.ok) {
        const d = await rGrp.json();
        setGrupos(d.grupos ?? []);
      }
      if (rEsp.ok) {
        const d = await rEsp.json();
        const espList: EsporteItem[] = d.esportes ?? [];
        setEsportes(espList);
        if (espList[0] && !gEsporteId) {
          setGEsporteId(espList[0].id);
          setQEsportes([espList[0].id]);
        }
      }
      if (rQdr.ok) {
        const d = await rQdr.json();
        const qList: QuadraItem[] = d.quadras ?? [];
        setQuadras(qList);
        if (qList[0] && !recQuadraId) {
          setRecQuadraId(qList[0].id);
        }
      }
    } finally {
      setCarregando(false);
    }
  }, [gEsporteId, recQuadraId]);

  useEffect(() => {
    void carregarTudo();
  }, [carregarTudo]);

  async function handleCriarGrupo(e: FormEvent) {
    e.preventDefault();
    setFormErro(null);
    setSalvando(true);
    try {
      const res = await fetch("/api/grupos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nome: gNome,
          descricao: gDesc,
          cidade: gCidade,
          esporteId: gEsporteId,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormErro(data.error ?? "Erro ao criar grupo.");
        return;
      }
      setModalGrupo(false);
      setGNome("");
      setGDesc("");
      setMsgStatus("Grupo criado com sucesso.");
      await carregarTudo();
    } finally {
      setSalvando(false);
    }
  }

  async function handleCriarQuadra(e: FormEvent) {
    e.preventDefault();
    setFormErro(null);
    setSalvando(true);
    try {
      const res = await fetch("/api/quadras", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nome: qNome,
          endereco: qEnd,
          cidade: qCidade,
          valorHora: Number(qValor),
          coberta: qCoberta,
          esporteIds: qEsportes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormErro(data.error ?? "Erro ao cadastrar quadra.");
        return;
      }
      setModalQuadra(false);
      setQNome("");
      setQEnd("");
      setMsgStatus("Quadra cadastrada com sucesso.");
      await carregarTudo();
    } finally {
      setSalvando(false);
    }
  }

  async function handleCriarEsporte(e: FormEvent) {
    e.preventDefault();
    setFormErro(null);
    setSalvando(true);
    try {
      const posicoes = eUsaPos
        ? ePosTexto
            .split(",")
            .map((item) => item.trim())
            .filter(Boolean)
            .map((item) => {
              const [nomeP, siglaP] = item.split(":");
              return {
                nome: (nomeP ?? item).trim(),
                sigla: (siglaP ?? item.slice(0, 3)).trim().toUpperCase(),
              };
            })
        : [];

      const res = await fetch("/api/esportes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nome: eNome,
          qtdPorEquipe: Number(eQtd),
          usaPosicoes: eUsaPos,
          posicoes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormErro(data.error ?? "Erro ao cadastrar esporte.");
        return;
      }
      setModalEsporte(false);
      setENome("");
      setMsgStatus("Esporte cadastrado com sucesso.");
      await carregarTudo();
    } finally {
      setSalvando(false);
    }
  }

  async function handleSalvarRecorrencia(e: FormEvent) {
    e.preventDefault();
    if (!modalRecorrenciaGrupo) return;
    setFormErro(null);
    setSalvando(true);
    try {
      const res = await fetch(`/api/grupos/${modalRecorrenciaGrupo.id}/recorrencia`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          diasSemana: recDias,
          horarioPadrao: recHora,
          horizonteDias: 14,
          ativa: recAtiva,
          quadraId: recQuadraId,
          limiteMaximo: Number(recLimite),
          valorQuadra: Number(recValor),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormErro(data.error ?? "Erro ao salvar recorrência.");
        return;
      }
      setModalRecorrenciaGrupo(null);
      setMsgStatus(
        `Recorrência salva (${data.peladasGeradas ?? 0} pelada(s) gerada(s) para os próximos 14 dias).`,
      );
      await carregarTudo();
    } finally {
      setSalvando(false);
    }
  }

  return (
    <AppShell
      title="Grupos, Quadras & Esportes"
      subtitle="Gerencie turmas recorrentes e locais esportivos"
    >
      {msgStatus ? (
        <div
          role="status"
          aria-live="polite"
          className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900"
        >
          {msgStatus}
        </div>
      ) : null}

      {user?.papel === "ADMIN" ? (
        <section className="mb-5 flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => {
              setFormErro(null);
              setModalGrupo(true);
            }}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Novo Grupo</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setFormErro(null);
              setModalQuadra(true);
            }}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white hover:bg-slate-800"
          >
            <MapPin className="h-4 w-4" aria-hidden="true" />
            <span>Nova Quadra</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setFormErro(null);
              setModalEsporte(true);
            }}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Novo Esporte / Posições</span>
          </button>
        </section>
      ) : null}

      <section className="space-y-4">
        <h2 className="font-display text-lg font-bold text-slate-900">Grupos de Peladas</h2>

        {carregando ? (
          <div className="grid gap-4 md:grid-cols-2">
            <div className="h-44 animate-pulse rounded-2xl bg-slate-200" />
            <div className="h-44 animate-pulse rounded-2xl bg-slate-200" />
          </div>
        ) : grupos.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-600">
            Nenhum grupo cadastrado ainda.
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {grupos.map((grupo) => (
              <article
                key={grupo.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <StatusBadge tone="blue">{grupo.esporte.nome}</StatusBadge>
                    {grupo.recorrencia?.ativa ? (
                      <StatusBadge tone="emerald" icon={<Repeat className="h-3 w-3" aria-hidden="true" />}>
                        Recorrente (14d)
                      </StatusBadge>
                    ) : (
                      <StatusBadge tone="slate">Avulso</StatusBadge>
                    )}
                  </div>

                  <h3 className="mt-3 font-display text-lg font-bold text-slate-900">
                    {grupo.nome}
                  </h3>
                  <p className="mt-1 text-sm text-slate-600">{grupo.descricao}</p>

                  <div className="mt-3 flex flex-wrap gap-3 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                      {grupo.cidade}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3.5 w-3.5" aria-hidden="true" />
                      Organizador: {grupo.admin.nome}
                    </span>
                    <span className="font-mono-num inline-flex items-center gap-1">
                      <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
                      {grupo._count.peladas} partida(s)
                    </span>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  <Link
                    href={`/ranking?grupoId=${grupo.id}`}
                    className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-3 text-xs font-semibold text-slate-800 hover:bg-slate-100"
                  >
                    <Trophy className="h-4 w-4 text-amber-500" aria-hidden="true" />
                    <span>Ranking do Grupo</span>
                  </Link>

                  {user?.papel === "ADMIN" && user.id === grupo.adminId ? (
                    <button
                      type="button"
                      onClick={() => {
                        setFormErro(null);
                        setModalRecorrenciaGrupo(grupo);
                      }}
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 text-xs font-semibold text-white hover:bg-slate-800"
                    >
                      <Repeat className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Recorrência</span>
                    </button>
                  ) : null}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Quadras & Esportes cadastrados */}
      <section className="mt-8 grid gap-5 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="font-display text-base font-bold text-slate-900">
            Quadras Cadastradas ({quadras.length})
          </h2>
          <ul className="mt-3 space-y-2.5">
            {quadras.map((q) => (
              <li key={q.id} className="rounded-xl bg-slate-50 p-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-900">{q.nome}</span>
                  <span className="font-mono-num font-bold text-emerald-700">
                    R$ {q.valorHora.toFixed(2)}/h
                  </span>
                </div>
                <p className="mt-0.5 text-slate-600">
                  {q.endereco} • {q.cidade} ({q.coberta ? "Coberta" : "Aberta"})
                </p>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="font-display text-base font-bold text-slate-900">
            Esportes e Posições ({esportes.length})
          </h2>
          <ul className="mt-3 space-y-2.5">
            {esportes.map((esp) => (
              <li key={esp.id} className="rounded-xl bg-slate-50 p-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-900">{esp.nome}</span>
                  <span className="font-mono-num text-slate-600">
                    {esp.qtdPorEquipe}/time • {esp.usaPosicoes ? "Com posições" : "Sem posições"}
                  </span>
                </div>
                {esp.posicoes.length > 0 ? (
                  <p className="mt-1 text-slate-600">
                    {esp.posicoes.map((p) => `${p.nome} (${p.sigla})`).join(" • ")}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Modal Criar Grupo */}
      <ModalDialog open={modalGrupo} onClose={() => setModalGrupo(false)} title="Novo Grupo de Pelada">
        <form onSubmit={handleCriarGrupo} className="space-y-3.5">
          {formErro ? (
            <div role="alert" className="rounded-xl bg-rose-50 p-3 text-xs text-rose-800">
              {formErro}
            </div>
          ) : null}
          <div>
            <label htmlFor="grp-nome" className="block text-sm font-semibold text-slate-800">
              Nome do grupo
            </label>
            <input
              id="grp-nome"
              type="text"
              required
              value={gNome}
              onChange={(e) => setGNome(e.target.value)}
              className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-base"
            />
          </div>
          <div>
            <label htmlFor="grp-esporte" className="block text-sm font-semibold text-slate-800">
              Esporte
            </label>
            <select
              id="grp-esporte"
              required
              value={gEsporteId}
              onChange={(e) => setGEsporteId(e.target.value)}
              className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-base"
            >
              {esportes.map((esp) => (
                <option key={esp.id} value={esp.id}>
                  {esp.nome}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="grp-cidade" className="block text-sm font-semibold text-slate-800">
              Cidade
            </label>
            <input
              id="grp-cidade"
              type="text"
              required
              value={gCidade}
              onChange={(e) => setGCidade(e.target.value)}
              className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-base"
            />
          </div>
          <div>
            <label htmlFor="grp-desc" className="block text-sm font-semibold text-slate-800">
              Descrição
            </label>
            <textarea
              id="grp-desc"
              required
              rows={3}
              value={gDesc}
              onChange={(e) => setGDesc(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 p-3 text-base"
            />
          </div>
          <button
            type="submit"
            disabled={salvando}
            className="min-h-12 w-full rounded-xl bg-emerald-600 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            {salvando ? "Criando..." : "Criar Grupo"}
          </button>
        </form>
      </ModalDialog>

      {/* Modal Criar Quadra */}
      <ModalDialog open={modalQuadra} onClose={() => setModalQuadra(false)} title="Cadastrar Quadra">
        <form onSubmit={handleCriarQuadra} className="space-y-3.5">
          {formErro ? (
            <div role="alert" className="rounded-xl bg-rose-50 p-3 text-xs text-rose-800">
              {formErro}
            </div>
          ) : null}
          <div>
            <label htmlFor="q-nome" className="block text-sm font-semibold text-slate-800">
              Nome da quadra
            </label>
            <input
              id="q-nome"
              type="text"
              required
              value={qNome}
              onChange={(e) => setQNome(e.target.value)}
              className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-base"
            />
          </div>
          <div>
            <label htmlFor="q-end" className="block text-sm font-semibold text-slate-800">
              Endereço
            </label>
            <input
              id="q-end"
              type="text"
              required
              value={qEnd}
              onChange={(e) => setQEnd(e.target.value)}
              className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-base"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="q-cid" className="block text-sm font-semibold text-slate-800">
                Cidade
              </label>
              <input
                id="q-cid"
                type="text"
                required
                value={qCidade}
                onChange={(e) => setQCidade(e.target.value)}
                className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-base"
              />
            </div>
            <div>
              <label htmlFor="q-val" className="block text-sm font-semibold text-slate-800">
                Valor/hora (R$)
              </label>
              <input
                id="q-val"
                type="number"
                step="0.01"
                min="0"
                required
                value={qValor}
                onChange={(e) => setQValor(e.target.value)}
                className="font-mono-num mt-1 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-base"
              />
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm font-medium text-slate-800">
            <input
              type="checkbox"
              checked={qCoberta}
              onChange={(e) => setQCoberta(e.target.checked)}
              className="h-4 w-4 accent-emerald-600"
            />
            Quadra coberta
          </label>
          <fieldset className="space-y-1.5">
            <legend className="text-sm font-semibold text-slate-800">Esportes suportados</legend>
            <div className="flex flex-wrap gap-2">
              {esportes.map((esp) => {
                const checked = qEsportes.includes(esp.id);
                return (
                  <label
                    key={esp.id}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold has-[:checked]:border-emerald-600 has-[:checked]:bg-emerald-50"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setQEsportes((prev) =>
                          checked ? prev.filter((x) => x !== esp.id) : [...prev, esp.id],
                        )
                      }
                      className="accent-emerald-600"
                    />
                    {esp.nome}
                  </label>
                );
              })}
            </div>
          </fieldset>
          <button
            type="submit"
            disabled={salvando}
            className="min-h-12 w-full rounded-xl bg-slate-900 text-sm font-semibold text-white hover:bg-slate-800"
          >
            {salvando ? "Salvando..." : "Salvar Quadra"}
          </button>
        </form>
      </ModalDialog>

      {/* Modal Criar Esporte */}
      <ModalDialog open={modalEsporte} onClose={() => setModalEsporte(false)} title="Novo Esporte">
        <form onSubmit={handleCriarEsporte} className="space-y-3.5">
          {formErro ? (
            <div role="alert" className="rounded-xl bg-rose-50 p-3 text-xs text-rose-800">
              {formErro}
            </div>
          ) : null}
          <div>
            <label htmlFor="e-nome" className="block text-sm font-semibold text-slate-800">
              Nome do esporte
            </label>
            <input
              id="e-nome"
              type="text"
              required
              value={eNome}
              onChange={(e) => setENome(e.target.value)}
              placeholder="Ex.: Beach Tennis"
              className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-base"
            />
          </div>
          <div>
            <label htmlFor="e-qtd" className="block text-sm font-semibold text-slate-800">
              Jogadores por equipe
            </label>
            <input
              id="e-qtd"
              type="number"
              min="1"
              max="20"
              required
              value={eQtd}
              onChange={(e) => setEQtd(e.target.value)}
              className="font-mono-num mt-1 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-base"
            />
          </div>
          <label className="flex items-center gap-2 text-sm font-medium text-slate-800">
            <input
              type="checkbox"
              checked={eUsaPos}
              onChange={(e) => setEUsaPos(e.target.checked)}
              className="h-4 w-4 accent-emerald-600"
            />
            Exige escolha de posição na inscrição (RN04)
          </label>
          {eUsaPos ? (
            <div>
              <label htmlFor="e-pos" className="block text-sm font-semibold text-slate-800">
                Posições (Nome:SIGLA separadas por vírgula)
              </label>
              <input
                id="e-pos"
                type="text"
                value={ePosTexto}
                onChange={(e) => setEPosTexto(e.target.value)}
                className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm"
              />
            </div>
          ) : null}
          <button
            type="submit"
            disabled={salvando}
            className="min-h-12 w-full rounded-xl bg-emerald-600 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            {salvando ? "Salvando..." : "Cadastrar Esporte"}
          </button>
        </form>
      </ModalDialog>

      {/* Modal Recorrência 14d */}
      <ModalDialog
        open={Boolean(modalRecorrenciaGrupo)}
        onClose={() => setModalRecorrenciaGrupo(null)}
        title={`Recorrência (14 dias) — ${modalRecorrenciaGrupo?.nome ?? ""}`}
        description="Gera automaticamente as próximas partidas sem duplicar horários (RN10)."
      >
        <form onSubmit={handleSalvarRecorrencia} className="space-y-4">
          {formErro ? (
            <div role="alert" className="rounded-xl bg-rose-50 p-3 text-xs text-rose-800">
              {formErro}
            </div>
          ) : null}

          <fieldset className="space-y-1.5">
            <legend className="text-sm font-semibold text-slate-800">Dias da semana</legend>
            <div className="flex flex-wrap gap-1.5">
              {DIAS_OPCOES.map((d) => {
                const selected = recDias.includes(d.value);
                return (
                  <button
                    key={d.value}
                    type="button"
                    onClick={() =>
                      setRecDias((prev) =>
                        selected ? prev.filter((x) => x !== d.value) : [...prev, d.value],
                      )
                    }
                    className={`min-h-10 rounded-xl px-3 text-xs font-semibold transition ${
                      selected
                        ? "bg-emerald-600 text-white"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    }`}
                  >
                    {d.label}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="rec-hora" className="block text-sm font-semibold text-slate-800">
                Horário padrão
              </label>
              <input
                id="rec-hora"
                type="time"
                required
                value={recHora}
                onChange={(e) => setRecHora(e.target.value)}
                className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-base"
              />
            </div>
            <div>
              <label htmlFor="rec-lim" className="block text-sm font-semibold text-slate-800">
                Limite de vagas
              </label>
              <input
                id="rec-lim"
                type="number"
                min="2"
                required
                value={recLimite}
                onChange={(e) => setRecLimite(e.target.value)}
                className="font-mono-num mt-1 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-base"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="rec-qdr" className="block text-sm font-semibold text-slate-800">
                Quadra
              </label>
              <select
                id="rec-qdr"
                required
                value={recQuadraId}
                onChange={(e) => setRecQuadraId(e.target.value)}
                className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm"
              >
                {quadras.map((q) => (
                  <option key={q.id} value={q.id}>
                    {q.nome}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="rec-val" className="block text-sm font-semibold text-slate-800">
                Valor quadra (R$)
              </label>
              <input
                id="rec-val"
                type="number"
                step="0.01"
                min="0"
                required
                value={recValor}
                onChange={(e) => setRecValor(e.target.value)}
                className="font-mono-num mt-1 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-base"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm font-medium text-slate-800">
            <input
              type="checkbox"
              checked={recAtiva}
              onChange={(e) => setRecAtiva(e.target.checked)}
              className="h-4 w-4 accent-emerald-600"
            />
            Ativar geração automática (horizonte 14 dias)
          </label>

          <button
            type="submit"
            disabled={salvando}
            className="min-h-12 w-full rounded-xl bg-emerald-600 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            {salvando ? "Gerando..." : "Salvar e Gerar Peladas (14d)"}
          </button>
        </form>
      </ModalDialog>
    </AppShell>
  );
}
