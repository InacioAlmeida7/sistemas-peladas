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

  // Config Admin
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
      subtitle={rateio ? rateio.pelada.grupo.nome : "Cobrança transparente EMV BR Code"}
    >
      <div className="mb-4">
        <Link
          href={`/peladas/${id}`}
          className="inline-flex min-h-10 items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Voltar para a Pelada</span>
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
          <div className="h-32 animate-pulse rounded-2xl bg-slate-200" />
          <div className="h-56 animate-pulse rounded-2xl bg-slate-200" />
        </div>
      ) : (
        <div className="space-y-5">
          {rateio ? (
            <>
              {/* Card Escuro Financeiro (Tela 4) */}
              <section className="rounded-2xl bg-[#0F172A] p-5 text-white shadow-md">
                <p className="text-xs font-medium text-slate-300">
                  Valor Total da Quadra: R$ {rateio.valorTotal.toFixed(2).replace(".", ",")}
                </p>
                <p className="font-mono-num mt-1 text-3xl font-extrabold text-emerald-400">
                  R$ {rateio.valorPorAtleta.toFixed(2).replace(".", ",")} / atleta
                </p>
                <p className="font-mono-num mt-2 text-xs text-slate-300">
                  {totalPagantes} pagantes • {totalPagos} pagos • {totalPendentes} pendentes
                </p>
              </section>

              {/* QR Code e Copia-e-Cola EMV */}
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <h2 className="flex items-center gap-2 font-display text-base font-bold text-slate-900">
                  <QrCode className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                  <span>Pagamento via Pix (BR Code EMV)</span>
                </h2>

                <div className="mt-4 flex flex-col items-center gap-4 sm:flex-row">
                  {qrCodeSvg ? (
                    <div className="shrink-0 rounded-2xl border border-slate-200 bg-white p-2">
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
                      <p className="text-xs font-semibold text-slate-500">Chave Pix</p>
                      <p className="font-mono-num break-all text-sm font-bold text-slate-900">
                        {rateio.chavePix}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-slate-500">Payload EMV (Copia e Cola)</p>
                      <p className="font-mono-num break-all rounded-xl bg-slate-50 p-2.5 text-[11px] text-slate-700 ring-1 ring-slate-200">
                        {rateio.payloadPix}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleCopiarPix()}
                      className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700"
                    >
                      {copiado ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                      <span>{copiado ? "Código Pix Copiado!" : "Copiar Código Pix"}</span>
                    </button>
                    {copiado ? (
                      <p role="status" aria-live="polite" className="text-center text-xs font-semibold text-emerald-700">
                        BR Code copiado para a área de transferência.
                      </p>
                    ) : null}
                  </div>
                </div>

                {meuPagamento ? (
                  <p className="mt-4 text-xs font-semibold text-slate-700">
                    Seu status atual:{" "}
                    <span
                      className={
                        meuPagamento.status === "PAGO"
                          ? "text-emerald-700"
                          : meuPagamento.status === "ISENTO"
                            ? "text-blue-700"
                            : "text-amber-700"
                      }
                    >
                      {meuPagamento.status}
                    </span>
                  </p>
                ) : null}
              </section>

              {/* Lista de Pagamentos */}
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <h2 className="font-display text-base font-bold text-slate-900">
                  Controle de Pagamentos ({rateio.pagamentos.length})
                </h2>

                <ul className="mt-3 divide-y divide-slate-100">
                  {rateio.pagamentos.map((pg) => (
                    <li
                      key={pg.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-2.5"
                    >
                      <div>
                        <p className="text-sm font-semibold text-slate-900">{pg.nome}</p>
                        <p className="font-mono-num text-xs text-slate-500">
                          R$ {pg.valorDevido.toFixed(2).replace(".", ",")}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <StatusBadge
                          tone={
                            pg.status === "PAGO"
                              ? "emerald"
                              : pg.status === "ISENTO"
                                ? "blue"
                                : "amber"
                          }
                        >
                          {pg.status}
                        </StatusBadge>

                        {isOrganizador ? (
                          <div className="flex gap-1">
                            {pg.status !== "PAGO" ? (
                              <button
                                type="button"
                                onClick={() => void handleAlterarStatusPagamento(pg.id, "PAGO")}
                                className="min-h-9 rounded-lg bg-emerald-600 px-2.5 text-xs font-semibold text-white hover:bg-emerald-700"
                              >
                                Confirmar
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() =>
                                  void handleAlterarStatusPagamento(pg.id, "PENDENTE")
                                }
                                className="min-h-9 rounded-lg border border-slate-300 px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                              >
                                Reabrir
                              </button>
                            )}
                          </div>
                        ) : null}
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            </>
          ) : (
            <section className="rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-xs">
              <Wallet className="mx-auto h-10 w-10 text-slate-300" aria-hidden="true" />
              <h2 className="mt-3 font-display text-lg font-bold text-slate-900">
                Rateio ainda não configurado
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                {isOrganizador
                  ? "Configure o valor total da quadra e sua chave Pix abaixo para gerar a cobrança automaticamente."
                  : "Aguarde o organizador liberar o rateio e o QR Code Pix desta pelada."}
              </p>
            </section>
          )}

          {/* Painel Admin para Configurar / Recalcular Rateio */}
          {isOrganizador ? (
            <form
              onSubmit={handleSalvarRateio}
              className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
            >
              <h2 className="font-display text-base font-bold text-slate-900">
                Configurar / Atualizar Rateio (Admin)
              </h2>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="rat-valor" className="block text-sm font-semibold text-slate-800">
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
                    className="font-mono-num mt-1 min-h-12 w-full rounded-xl border border-slate-300 px-3 text-base"
                  />
                </div>
                <div>
                  <label htmlFor="rat-chave" className="block text-sm font-semibold text-slate-800">
                    Chave Pix recebedora
                  </label>
                  <input
                    id="rat-chave"
                    type="text"
                    required
                    value={chavePix}
                    onChange={(e) => setChavePix(e.target.value)}
                    placeholder="E-mail, CPF, telefone ou aleatória"
                    className="mt-1 min-h-12 w-full rounded-xl border border-slate-300 px-3 text-base"
                  />
                </div>
              </div>

              {inscritos.length > 0 ? (
                <fieldset className="space-y-2">
                  <legend className="text-sm font-semibold text-slate-800">
                    Atletas isentos do rateio (opcional)
                  </legend>
                  <div className="flex flex-wrap gap-2">
                    {inscritos.map((ins) => {
                      const isento = isentosIds.includes(ins.usuarioId);
                      return (
                        <label
                          key={ins.usuarioId}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-slate-200 px-3 py-1.5 text-xs font-semibold has-[:checked]:border-blue-600 has-[:checked]:bg-blue-50"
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
                            className="accent-blue-600"
                          />
                          <span>{ins.nome}</span>
                        </label>
                      );
                    })}
                  </div>
                </fieldset>
              ) : null}

              <button
                type="submit"
                disabled={salvando}
                className="min-h-12 w-full rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
              >
                {salvando ? "Gerando BR Code..." : "Gerar Rateio & QR Code Pix"}
              </button>
            </form>
          ) : null}
        </div>
      )}
    </AppShell>
  );
}
