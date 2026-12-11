"use client";

import { use, useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowLeft, Check, Copy, QrCode, Wallet } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/components/AuthProvider";
import { StatusBadge } from "@/components/StatusBadge";

interface PagamentoItem {
  id: string;
  usuarioId: string;
  nome: string;
  valorDevido: number;
  status: "PENDENTE" | "PAGO" | "ISENTO";
  dataConfirmacao: string | null;
}

interface RateioInfo {
  id: string;
  peladaId: string;
  valorTotal: number;
  valorPorAtleta: number;
  chavePix: string;
  payloadPix: string;
  pelada: {
    id: string;
    adminId: string;
    dataHora: string;
    valorQuadra: number;
    grupo: { nome: string };
  };
  pagamentos: PagamentoItem[];
}

interface InscritoSimples {
  usuarioId: string;
  nome: string;
}

export default function RateioPixPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { user } = useAuth();

  const [rateio, setRateio] = useState<RateioInfo | null>(null);
  const [qrCodeSvg, setQrCodeSvg] = useState<string | null>(null);
  const [adminId, setAdminId] = useState<string>("");
  const [inscritos, setInscritos] = useState<InscritoSimples[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [copiado, setCopiado] = useState(false);

  const [valorTotal, setValorTotal] = useState("180");
  const [chavePix, setChavePix] = useState("");
  const [isentosIds, setIsentosIds] = useState<string[]>([]);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState<string | null>(null);

  const carregarDados = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      const [resPix, resPel] = await Promise.all([
        fetch(`/api/peladas/${id}/pix`, { cache: "no-store" }),
        fetch(`/api/peladas/${id}`, { cache: "no-store" }),
      ]);

      if (resPel.ok) {
        const dPel = await resPel.json();
        const p = dPel.pelada;
        setAdminId(p.adminId);
        setInscritos(
          (p.inscricoes ?? []).map((i: { usuarioId: string; nome: string }) => ({
            usuarioId: i.usuarioId,
            nome: i.nome,
          })),
        );
        if (!rateio) {
          setValorTotal(String(p.valorQuadra));
          if (p.admin?.chavePixPadrao && !chavePix) {
            setChavePix(p.admin.chavePixPadrao);
          }
        }
      }

      if (resPix.ok) {
        const dPix = await resPix.json();
        setRateio(dPix.rateio ?? null);
        setQrCodeSvg(dPix.qrCodeSvg ?? null);
        if (dPix.rateio) {
          setValorTotal(String(dPix.rateio.valorTotal));
          setChavePix(dPix.rateio.chavePix);
          setIsentosIds(
            dPix.rateio.pagamentos
              .filter((pg: PagamentoItem) => pg.status === "ISENTO")
              .map((pg: PagamentoItem) => pg.usuarioId),
          );
        }
      }
    } finally {
      setCarregando(false);
    }
  }, [chavePix, id, rateio]);

  useEffect(() => {
    void carregarDados();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const isOrganizador = Boolean(user && adminId && user.id === adminId);
  const meuPagamento = user
    ? rateio?.pagamentos.find((p) => p.usuarioId === user.id)
    : undefined;

  async function handleCopiarPix() {
    if (!rateio) return;
    await navigator.clipboard.writeText(rateio.payloadPix);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 3000);
  }

  async function handleSalvarRateio(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    setSucesso(null);
    setSalvando(true);
    try {
      const res = await fetch(`/api/peladas/${id}/rateio`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          valorTotal: Number(valorTotal),
          chavePix,
          isentosIds,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErro(data.error ?? "Erro ao configurar rateio.");
        return;
      }
      setRateio(data.rateio);
      setQrCodeSvg(data.qrCodeSvg);
      setSucesso("Rateio e código Pix BR Code atualizados com sucesso!");
    } finally {
      setSalvando(false);
    }
  }

  async function handleAlterarStatusPagamento(
    pagamentoId: string,
    status: "PAGO" | "PENDENTE" | "ISENTO",
  ) {
    setErro(null);
    const res = await fetch(`/api/pagamentos/${pagamentoId}/confirmar`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErro(data.error ?? "Erro ao atualizar pagamento.");
      return;
    }
    setRateio((prev) =>
      prev
        ? {
            ...prev,
            pagamentos: prev.pagamentos.map((pg) =>
              pg.id === pagamentoId
                ? { ...pg, status, dataConfirmacao: data.pagamento.dataConfirmacao }
                : pg,
            ),
          }
        : prev,
    );
  }

  const totalPagantes =
    rateio?.pagamentos.filter((p) => p.status !== "ISENTO").length ?? 0;
  const totalPagos = rateio?.pagamentos.filter((p) => p.status === "PAGO").length ?? 0;
  const totalPendentes =
    rateio?.pagamentos.filter((p) => p.status === "PENDENTE").length ?? 0;

  return (
    <AppShell
      title="Rateio Financeiro (Pix)"
      subtitle={rateio ? rateio.pelada.grupo.nome : "Cobrança EMV BR Code"}
    >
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
      ) : (
        <div className="space-y-4">
          {rateio ? (
            <section className="sheet overflow-hidden">
              {/* Placar Financeiro Mikasa Ink */}
              <div className="grid divide-y divide-white/15 bg-[var(--color-ink)] text-white sm:grid-cols-4 sm:divide-x sm:divide-y-0">
                <div className="p-4 sm:col-span-2">
                  <p className="text-xs text-slate-300">Valor por atleta pagante</p>
                  <p className="font-figure mt-1 text-4xl font-extrabold text-[var(--color-accent-yellow)]">
                    R$ {rateio.valorPorAtleta.toFixed(2).replace(".", ",")}
                  </p>
                </div>
                <div className="p-4">
                  <p className="text-xs text-slate-300">Total da quadra</p>
                  <p className="font-figure mt-1 text-2xl font-bold text-white">
                    R$ {rateio.valorTotal.toFixed(2).replace(".", ",")}
                  </p>
                </div>
                <div className="p-4">
                  <p className="text-xs text-slate-300">Situação dos atletas</p>
                  <p className="font-mono-num mt-1 text-sm font-bold text-white">
                    {totalPagos}/{totalPagantes} pagos ({totalPendentes} pendentes)
                  </p>
                </div>
              </div>

              {/* QR Code e Payload */}
              <div className="border-b border-[var(--color-rule)] p-5">
                <h2 className="flex items-center gap-2 font-display text-lg font-bold uppercase text-[var(--color-ink)]">
                  <QrCode className="h-4 w-4 text-[var(--color-accent-blue)]" aria-hidden="true" />
                  <span>Pagamento via Pix (BR Code EMV)</span>
                </h2>

                <div className="mt-4 flex flex-col items-center gap-4 sm:flex-row">
                  {qrCodeSvg ? (
                    <div className="shrink-0 rounded-[6px] border border-[var(--color-rule)] bg-white p-2">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={`data:image/svg+xml;utf8,${encodeURIComponent(qrCodeSvg)}`}
                        alt="QR Code Pix EMV da pelada"
                        width={168}
                        height={168}
                      />
                    </div>
                  ) : null}

                  <div className="w-full min-w-0 flex-1 space-y-3">
                    <div>
                      <p className="text-xs font-semibold text-[var(--color-muted)]">Chave Pix</p>
                      <p className="font-mono-num break-all text-sm font-bold text-[var(--color-ink)]">
                        {rateio.chavePix}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-[var(--color-muted)]">
                        Payload EMV (Copia e Cola)
                      </p>
                      <p className="font-mono-num break-all rounded-[4px] border border-[var(--color-rule)] bg-[var(--color-paper)] p-2.5 text-[11px] text-[var(--color-ink-2)]">
                        {rateio.payloadPix}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleCopiarPix()}
                      className="btn-sport btn-mikasa-blue w-full px-4 text-sm"
                    >
                      {copiado ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                      <span>{copiado ? "Código Pix Copiado!" : "Copiar Código Pix"}</span>
                    </button>
                    {copiado ? (
                      <p role="status" aria-live="polite" className="text-center text-xs font-bold text-[var(--color-ok)]">
                        BR Code copiado para a área de transferência.
                      </p>
                    ) : null}
                    {meuPagamento ? (
                      <p className="text-xs font-semibold text-[var(--color-ink)]">
                        Seu status atual: <StatusBadge tone={meuPagamento.status === "PAGO" ? "ok" : meuPagamento.status === "ISENTO" ? "blue" : "yellow"}>{meuPagamento.status}</StatusBadge>
                      </p>
                    ) : null}
                  </div>
                </div>
              </div>

              {/* Lista Conectada de Pagamentos */}
              <div className="border-b border-[var(--color-rule)] bg-[var(--color-paper-2)] px-4 py-2.5">
                <h2 className="font-display text-base font-bold uppercase text-[var(--color-ink)]">
                  Controle de Pagamentos ({rateio.pagamentos.length})
                </h2>
              </div>

              <ul className="divide-y divide-[var(--color-rule)]">
                {rateio.pagamentos.map((pg) => (
                  <li
                    key={pg.id}
                    className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 hover:bg-[var(--color-paper)]"
                  >
                    <div>
                      <p className="text-sm font-bold text-[var(--color-ink)]">{pg.nome}</p>
                      <p className="font-mono-num text-xs text-[var(--color-muted)]">
                        R$ {pg.valorDevido.toFixed(2).replace(".", ",")}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <StatusBadge
                        tone={
                          pg.status === "PAGO"
                            ? "ok"
                            : pg.status === "ISENTO"
                              ? "blue"
                              : "yellow"
                        }
                      >
                        {pg.status}
                      </StatusBadge>

                      {isOrganizador ? (
                        pg.status !== "PAGO" ? (
                          <button
                            type="button"
                            onClick={() => void handleAlterarStatusPagamento(pg.id, "PAGO")}
                            className="btn-sport btn-mikasa-blue min-h-9 px-3 text-xs"
                          >
                            Confirmar
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => void handleAlterarStatusPagamento(pg.id, "PENDENTE")}
                            className="btn-sport btn-mikasa-outline min-h-9 px-3 text-xs"
                          >
                            Reabrir
                          </button>
                        )
                      ) : null}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ) : (
            <section className="sheet p-6 text-center">
              <Wallet className="mx-auto h-10 w-10 text-[var(--color-muted)]" aria-hidden="true" />
              <h2 className="mt-2 font-display text-xl font-bold uppercase text-[var(--color-ink)]">
                Rateio ainda não configurado
              </h2>
              <p className="mt-1 text-sm text-[var(--color-muted)]">
                {isOrganizador
                  ? "Configure o valor total da quadra e sua chave Pix abaixo para gerar a cobrança automaticamente."
                  : "Aguarde o organizador liberar o rateio e o QR Code Pix desta pelada."}
              </p>
            </section>
          )}

          {isOrganizador ? (
            <form onSubmit={handleSalvarRateio} className="sheet space-y-4 p-5">
              <h2 className="font-display text-lg font-bold uppercase text-[var(--color-ink)]">
                Configurar / Atualizar Rateio (Admin)
              </h2>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="rat-valor" className="block text-sm font-semibold text-[var(--color-ink)]">
                    Valor total da quadra (R$)
                  </label>
                  <input
                    id="rat-valor"
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={valorTotal}
                    onChange={(e) => setValorTotal(e.target.value)}
                    className="input-sport font-mono-num mt-1 w-full px-3"
                  />
                </div>
                <div>
                  <label htmlFor="rat-chave" className="block text-sm font-semibold text-[var(--color-ink)]">
                    Chave Pix recebedora
                  </label>
                  <input
                    id="rat-chave"
                    type="text"
                    required
                    value={chavePix}
                    onChange={(e) => setChavePix(e.target.value)}
                    placeholder="E-mail, CPF, telefone ou aleatória"
                    className="input-sport mt-1 w-full px-3"
                  />
                </div>
              </div>

              {inscritos.length > 0 ? (
                <fieldset className="space-y-2">
                  <legend className="text-sm font-semibold text-[var(--color-ink)]">
                    Atletas isentos do rateio (opcional)
                  </legend>
                  <div className="flex flex-wrap gap-2">
                    {inscritos.map((ins) => {
                      const isento = isentosIds.includes(ins.usuarioId);
                      return (
                        <label
                          key={ins.usuarioId}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-[4px] border border-[var(--color-rule)] px-3 py-1.5 text-xs font-semibold has-[:checked]:border-[var(--color-accent-blue)] has-[:checked]:bg-[var(--color-accent-blue-tint)]"
                        >
                          <input
                            type="checkbox"
                            checked={isento}
                            onChange={() =>
                              setIsentosIds((prev) =>
                                isento
                                  ? prev.filter((uid) => uid !== ins.usuarioId)
                                  : [...prev, ins.usuarioId],
                              )
                            }
                            className="accent-[var(--color-accent-blue)]"
                          />
                          <span>{ins.nome}</span>
                        </label>
                      );
                    })}
                  </div>
                </fieldset>
              ) : null}

              <button type="submit" disabled={salvando} className="btn-sport btn-mikasa-ink w-full text-sm">
                {salvando ? "Gerando BR Code..." : "Gerar Rateio & QR Code Pix"}
              </button>
            </form>
          ) : null}
        </div>
      )}
    </AppShell>
  );
}
