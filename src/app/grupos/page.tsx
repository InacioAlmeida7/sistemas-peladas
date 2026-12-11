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

  const [modalGrupo, setModalGrupo] = useState(false);
  const [modalQuadra, setModalQuadra] = useState(false);
  const [modalEsporte, setModalEsporte] = useState(false);
  const [modalRecorrenciaGrupo, setModalRecorrenciaGrupo] = useState<GrupoItem | null>(null);

  const [gNome, setGNome] = useState("");
  const [gDesc, setGDesc] = useState("");
  const [gCidade, setGCidade] = useState("Serra");
  const [gEsporteId, setGEsporteId] = useState("");

  const [qNome, setQNome] = useState("");
  const [qEnd, setQEnd] = useState("");
  const [qCidade, setQCidade] = useState("Serra");
  const [qValor, setQValor] = useState("180");
  const [qCoberta, setQCoberta] = useState(true);
  const [qEsportes, setQEsportes] = useState<string[]>([]);

  const [eNome, setENome] = useState("");
  const [eQtd, setEQtd] = useState("6");
  const [eUsaPos, setEUsaPos] = useState(true);
  const [ePosTexto, setEPosTexto] = useState("Goleiro:GOL, Zagueiro:ZAG, Atacante:ATA");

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
      subtitle="Turmas recorrentes, locais esportivos e regras por modalidade"
    >
      {msgStatus ? (
        <div
          role="status"
          aria-live="polite"
          className="mb-4 rounded-[6px] border border-[var(--color-ok)] bg-white px-4 py-3 text-sm font-semibold text-[var(--color-ok)]"
        >
          {msgStatus}
        </div>
      ) : null}

      {/* Lista Conectada de Grupos */}
      <section className="sheet overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[var(--color-rule-2)] bg-[var(--color-paper-2)] px-4 py-3">
          <div>
            <h2 className="font-display text-lg font-bold uppercase text-[var(--color-ink)]">
              Grupos Oficiais ({grupos.length})
            </h2>
            <p className="text-xs text-[var(--color-muted)]">
              Cada grupo gerencia modalidade, recorrência de 14 dias e ranking próprio
            </p>
          </div>

          {user?.papel === "ADMIN" ? (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setFormErro(null);
                  setModalGrupo(true);
                }}
                className="btn-sport btn-mikasa-blue min-h-10 px-3.5 text-xs"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Novo Grupo</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setFormErro(null);
                  setModalQuadra(true);
                }}
                className="btn-sport btn-mikasa-ink min-h-10 px-3.5 text-xs"
              >
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Nova Quadra</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setFormErro(null);
                  setModalEsporte(true);
                }}
                className="btn-sport btn-mikasa-outline min-h-10 px-3.5 text-xs"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Novo Esporte</span>
              </button>
            </div>
          ) : null}
        </div>

        {carregando ? (
          <div className="h-44 animate-pulse bg-[var(--color-paper-2)]" />
        ) : grupos.length === 0 ? (
          <div className="p-8 text-center text-sm text-[var(--color-muted)]">
            Nenhum grupo cadastrado ainda.
          </div>
        ) : (
          <ul className="divide-y divide-[var(--color-rule)]">
            {grupos.map((grupo) => (
              <li
                key={grupo.id}
                className="grid grid-cols-1 items-center gap-4 p-4 transition-colors hover:bg-[var(--color-paper)] md:grid-cols-12"
              >
                <div className="space-y-1.5 md:col-span-8">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <StatusBadge tone="blue">{grupo.esporte.nome}</StatusBadge>
                    {grupo.recorrencia?.ativa ? (
                      <StatusBadge
                        tone="yellow"
                        icon={<Repeat className="h-3 w-3" aria-hidden="true" />}
                      >
                        Recorrente 14d
                      </StatusBadge>
                    ) : (
                      <StatusBadge tone="outline">Avulso</StatusBadge>
                    )}
                    <span className="font-mono-num text-xs text-[var(--color-muted)]">
                      {grupo._count.peladas} partida(s)
                    </span>
                  </div>

                  <h3 className="font-display text-xl font-extrabold uppercase text-[var(--color-ink)]">
                    {grupo.nome}
                  </h3>
                  <p className="text-sm text-[var(--color-ink-2)]">{grupo.descricao}</p>

                  <div className="flex flex-wrap gap-4 text-xs text-[var(--color-muted)]">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-[var(--color-accent-blue)]" aria-hidden="true" />
                      {grupo.cidade}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3.5 w-3.5 text-[var(--color-accent-blue)]" aria-hidden="true" />
                      Organizador: {grupo.admin.nome}
                    </span>
                    {grupo.recorrencia?.ativa ? (
                      <span className="font-mono-num inline-flex items-center gap-1">
                        <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
                        {grupo.recorrencia.diasSemana.join(", ")} às {grupo.recorrencia.horarioPadrao}
                      </span>
                    ) : null}
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 md:col-span-4 md:justify-end">
                  <Link
                    href={`/ranking?grupoId=${grupo.id}`}
                    className="btn-sport btn-mikasa-outline min-h-10 flex-1 px-3 text-xs md:flex-none"
                  >
                    <Trophy className="h-3.5 w-3.5 text-[var(--color-accent-blue)]" aria-hidden="true" />
                    <span>Ranking do Grupo</span>
                  </Link>

                  {user?.papel === "ADMIN" && user.id === grupo.adminId ? (
                    <button
                      type="button"
                      onClick={() => {
                        setFormErro(null);
                        setModalRecorrenciaGrupo(grupo);
                      }}
                      className="btn-sport btn-mikasa-ink min-h-10 px-3.5 text-xs"
                    >
                      <Repeat className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Recorrência</span>
                    </button>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Quadras & Esportes em Planilha Única Bipartida */}
      <section className="sheet mt-4 grid divide-y divide-[var(--color-rule)] md:grid-cols-2 md:divide-x md:divide-y-0">
        <div className="p-4 sm:p-5">
          <h2 className="font-display text-lg font-bold uppercase text-[var(--color-ink)]">
            Quadras Cadastradas ({quadras.length})
          </h2>
          <ul className="mt-3 divide-y divide-[var(--color-rule)] text-xs">
            {quadras.map((q) => (
              <li key={q.id} className="flex items-start justify-between gap-3 py-2.5">
                <div>
                  <p className="text-sm font-bold text-[var(--color-ink)]">{q.nome}</p>
                  <p className="text-[var(--color-muted)]">
                    {q.endereco}, {q.cidade} ({q.coberta ? "Coberta" : "Aberta"})
                  </p>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {q.esportes.map((e) => (
                      <StatusBadge key={e.esporteId} tone="outline">
                        {e.nome}
                      </StatusBadge>
                    ))}
                  </div>
                </div>
                <span className="font-mono-num shrink-0 font-bold text-[var(--color-accent-blue)]">
                  R$ {q.valorHora.toFixed(2).replace(".", ",")}/h
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="p-4 sm:p-5">
          <h2 className="font-display text-lg font-bold uppercase text-[var(--color-ink)]">
            Esportes e Posições ({esportes.length})
          </h2>
          <ul className="mt-3 divide-y divide-[var(--color-rule)] text-xs">
            {esportes.map((esp) => (
              <li key={esp.id} className="py-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-[var(--color-ink)]">{esp.nome}</span>
                  <span className="font-mono-num text-[var(--color-muted)]">
                    {esp.qtdPorEquipe}/time ({esp.usaPosicoes ? "Com posições" : "Posição livre"})
                  </span>
                </div>
                {esp.posicoes.length > 0 ? (
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {esp.posicoes.map((p) => (
                      <StatusBadge key={p.id} tone="outline">
                        {p.nome} ({p.sigla})
                      </StatusBadge>
                    ))}
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Modais */}
      <ModalDialog open={modalGrupo} onClose={() => setModalGrupo(false)} title="Novo Grupo de Pelada">
        <form onSubmit={handleCriarGrupo} className="space-y-3.5">
          {formErro ? (
            <div role="alert" className="rounded-[6px] border border-[var(--color-danger)] bg-[var(--color-danger-tint)] p-3 text-xs text-[var(--color-danger)]">
              {formErro}
            </div>
          ) : null}
          <div>
            <label htmlFor="grp-nome" className="block text-sm font-semibold text-[var(--color-ink)]">
              Nome do grupo
            </label>
            <input
              id="grp-nome"
              type="text"
              required
              value={gNome}
              onChange={(e) => setGNome(e.target.value)}
              className="input-sport mt-1 w-full px-3"
            />
          </div>
          <div>
            <label htmlFor="grp-esporte" className="block text-sm font-semibold text-[var(--color-ink)]">
              Esporte
            </label>
            <select
              id="grp-esporte"
              required
              value={gEsporteId}
              onChange={(e) => setGEsporteId(e.target.value)}
              className="input-sport mt-1 w-full px-3"
            >
              {esportes.map((esp) => (
                <option key={esp.id} value={esp.id}>
                  {esp.nome}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="grp-cidade" className="block text-sm font-semibold text-[var(--color-ink)]">
              Cidade
            </label>
            <input
              id="grp-cidade"
              type="text"
              required
              value={gCidade}
              onChange={(e) => setGCidade(e.target.value)}
              className="input-sport mt-1 w-full px-3"
            />
          </div>
          <div>
            <label htmlFor="grp-desc" className="block text-sm font-semibold text-[var(--color-ink)]">
              Descrição
            </label>
            <textarea
              id="grp-desc"
              required
              rows={3}
              value={gDesc}
              onChange={(e) => setGDesc(e.target.value)}
              className="input-sport mt-1 w-full p-3"
            />
          </div>
          <button type="submit" disabled={salvando} className="btn-sport btn-mikasa-blue w-full">
            {salvando ? "Criando..." : "Criar Grupo"}
          </button>
        </form>
      </ModalDialog>

      <ModalDialog open={modalQuadra} onClose={() => setModalQuadra(false)} title="Cadastrar Quadra">
        <form onSubmit={handleCriarQuadra} className="space-y-3.5">
          {formErro ? (
            <div role="alert" className="rounded-[6px] border border-[var(--color-danger)] bg-[var(--color-danger-tint)] p-3 text-xs text-[var(--color-danger)]">
              {formErro}
            </div>
          ) : null}
          <div>
            <label htmlFor="q-nome" className="block text-sm font-semibold text-[var(--color-ink)]">
              Nome da quadra
            </label>
            <input
              id="q-nome"
              type="text"
              required
              value={qNome}
              onChange={(e) => setQNome(e.target.value)}
              className="input-sport mt-1 w-full px-3"
            />
          </div>
          <div>
            <label htmlFor="q-end" className="block text-sm font-semibold text-[var(--color-ink)]">
              Endereço
            </label>
            <input
              id="q-end"
              type="text"
              required
              value={qEnd}
              onChange={(e) => setQEnd(e.target.value)}
              className="input-sport mt-1 w-full px-3"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="q-cid" className="block text-sm font-semibold text-[var(--color-ink)]">
                Cidade
              </label>
              <input
                id="q-cid"
                type="text"
                required
                value={qCidade}
                onChange={(e) => setQCidade(e.target.value)}
                className="input-sport mt-1 w-full px-3"
              />
            </div>
            <div>
              <label htmlFor="q-val" className="block text-sm font-semibold text-[var(--color-ink)]">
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
                className="input-sport font-mono-num mt-1 w-full px-3"
              />
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm font-medium text-[var(--color-ink)]">
            <input
              type="checkbox"
              checked={qCoberta}
              onChange={(e) => setQCoberta(e.target.checked)}
              className="h-4 w-4 accent-[var(--color-accent-blue)]"
            />
            Quadra coberta
          </label>
          <fieldset className="space-y-1.5">
            <legend className="text-sm font-semibold text-[var(--color-ink)]">
              Esportes suportados
            </legend>
            <div className="flex flex-wrap gap-2">
              {esportes.map((esp) => {
                const checked = qEsportes.includes(esp.id);
                return (
                  <label
                    key={esp.id}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-[4px] border border-[var(--color-rule)] px-3 py-1.5 text-xs font-semibold has-[:checked]:border-[var(--color-accent-blue)] has-[:checked]:bg-[var(--color-accent-blue-tint)]"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setQEsportes((prev) =>
                          checked ? prev.filter((x) => x !== esp.id) : [...prev, esp.id],
                        )
                      }
                      className="accent-[var(--color-accent-blue)]"
                    />
                    {esp.nome}
                  </label>
                );
              })}
            </div>
          </fieldset>
          <button type="submit" disabled={salvando} className="btn-sport btn-mikasa-ink w-full">
            {salvando ? "Salvando..." : "Salvar Quadra"}
          </button>
        </form>
      </ModalDialog>

      <ModalDialog open={modalEsporte} onClose={() => setModalEsporte(false)} title="Novo Esporte">
        <form onSubmit={handleCriarEsporte} className="space-y-3.5">
          {formErro ? (
            <div role="alert" className="rounded-[6px] border border-[var(--color-danger)] bg-[var(--color-danger-tint)] p-3 text-xs text-[var(--color-danger)]">
              {formErro}
            </div>
          ) : null}
          <div>
            <label htmlFor="e-nome" className="block text-sm font-semibold text-[var(--color-ink)]">
              Nome do esporte
            </label>
            <input
              id="e-nome"
              type="text"
              required
              value={eNome}
              onChange={(e) => setENome(e.target.value)}
              placeholder="Ex.: Beach Tennis"
              className="input-sport mt-1 w-full px-3"
            />
          </div>
          <div>
            <label htmlFor="e-qtd" className="block text-sm font-semibold text-[var(--color-ink)]">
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
              className="input-sport font-mono-num mt-1 w-full px-3"
            />
          </div>
          <label className="flex items-center gap-2 text-sm font-medium text-[var(--color-ink)]">
            <input
              type="checkbox"
              checked={eUsaPos}
              onChange={(e) => setEUsaPos(e.target.checked)}
              className="h-4 w-4 accent-[var(--color-accent-blue)]"
            />
            Exige escolha de posição na inscrição (RN04)
          </label>
          {eUsaPos ? (
            <div>
              <label htmlFor="e-pos" className="block text-sm font-semibold text-[var(--color-ink)]">
                Posições (Nome:SIGLA separadas por vírgula)
              </label>
              <input
                id="e-pos"
                type="text"
                value={ePosTexto}
                onChange={(e) => setEPosTexto(e.target.value)}
                className="input-sport mt-1 w-full px-3 text-sm"
              />
            </div>
          ) : null}
          <button type="submit" disabled={salvando} className="btn-sport btn-mikasa-blue w-full">
            {salvando ? "Salvando..." : "Cadastrar Esporte"}
          </button>
        </form>
      </ModalDialog>

      <ModalDialog
        open={Boolean(modalRecorrenciaGrupo)}
        onClose={() => setModalRecorrenciaGrupo(null)}
        title={`Recorrência (14 dias) — ${modalRecorrenciaGrupo?.nome ?? ""}`}
        description="Gera automaticamente as próximas partidas sem duplicar horários (RN10)."
      >
        <form onSubmit={handleSalvarRecorrencia} className="space-y-4">
          {formErro ? (
            <div role="alert" className="rounded-[6px] border border-[var(--color-danger)] bg-[var(--color-danger-tint)] p-3 text-xs text-[var(--color-danger)]">
              {formErro}
            </div>
          ) : null}

          <fieldset className="space-y-1.5">
            <legend className="text-sm font-semibold text-[var(--color-ink)]">Dias da semana</legend>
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
                    className={`min-h-10 rounded-[4px] px-3 text-xs font-bold transition-colors ${
                      selected
                        ? "bg-[var(--color-accent-blue)] text-white"
                        : "border border-[var(--color-rule)] bg-white text-[var(--color-ink-2)] hover:bg-[var(--color-paper-2)]"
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
              <label htmlFor="rec-hora" className="block text-sm font-semibold text-[var(--color-ink)]">
                Horário padrão
              </label>
              <input
                id="rec-hora"
                type="time"
                required
                value={recHora}
                onChange={(e) => setRecHora(e.target.value)}
                className="input-sport mt-1 w-full px-3"
              />
            </div>
            <div>
              <label htmlFor="rec-lim" className="block text-sm font-semibold text-[var(--color-ink)]">
                Limite de vagas
              </label>
              <input
                id="rec-lim"
                type="number"
                min="2"
                required
                value={recLimite}
                onChange={(e) => setRecLimite(e.target.value)}
                className="input-sport font-mono-num mt-1 w-full px-3"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="rec-qdr" className="block text-sm font-semibold text-[var(--color-ink)]">
                Quadra
              </label>
              <select
                id="rec-qdr"
                required
                value={recQuadraId}
                onChange={(e) => setRecQuadraId(e.target.value)}
                className="input-sport mt-1 w-full px-3 text-sm"
              >
                {quadras.map((q) => (
                  <option key={q.id} value={q.id}>
                    {q.nome}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="rec-val" className="block text-sm font-semibold text-[var(--color-ink)]">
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
                className="input-sport font-mono-num mt-1 w-full px-3"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm font-medium text-[var(--color-ink)]">
            <input
              type="checkbox"
              checked={recAtiva}
              onChange={(e) => setRecAtiva(e.target.checked)}
              className="h-4 w-4 accent-[var(--color-accent-blue)]"
            />
            Ativar geração automática (horizonte 14 dias)
          </label>

          <button type="submit" disabled={salvando} className="btn-sport btn-mikasa-blue w-full">
            {salvando ? "Gerando..." : "Salvar e Gerar Peladas (14d)"}
          </button>
        </form>
      </ModalDialog>
    </AppShell>
  );
}
