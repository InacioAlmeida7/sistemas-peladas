import { StatusPagamento, TipoNotificacao } from "@prisma/client";
import QRCode from "qrcode";
import { DomainError } from "@/lib/errors";
import { GeradorPayloadPix } from "@/server/cdp/GeradorPayloadPix";
import { FinanceiroRepositorio } from "@/server/cgd/FinanceiroRepositorio";
import { PrismaService } from "@/server/cgd/PrismaService";
import { NotificacaoService } from "./NotificacaoService";

export class FinanceiroService {
  private readonly prisma = PrismaService.getInstance();
  private readonly repo = new FinanceiroRepositorio();
  private readonly notifService = new NotificacaoService();

  async criarOuAtualizarRateio(
    adminId: string,
    peladaId: string,
    input: {
      valorTotal?: number;
      chavePix: string;
      isentosIds?: string[];
    },
  ) {
    const pelada = await this.prisma.client.pelada.findUnique({
      where: { id: peladaId },
      include: {
        grupo: { select: { nome: true, cidade: true } },
        admin: { select: { nome: true } },
        inscricoes: {
          where: { statusAtivo: true },
          select: { usuarioId: true },
        },
      },
    });

    if (!pelada) {
      throw new DomainError("Pelada não encontrada.", 404, "PELADA_NOT_FOUND");
    }

    if (pelada.adminId !== adminId) {
      throw new DomainError(
        "Apenas o organizador da pelada pode configurar o rateio Pix.",
        403,
        "FORBIDDEN",
      );
    }

    const valorTotal = Number((input.valorTotal ?? Number(pelada.valorQuadra)).toFixed(2));
    if (valorTotal < 0) {
      throw new DomainError("Valor total do rateio não pode ser negativo.", 400, "INVALID_AMOUNT");
    }

    const inscritosIds = Array.from(new Set(pelada.inscricoes.map((i) => i.usuarioId)));
    if (inscritosIds.length === 0) {
      throw new DomainError(
        "Não há atletas inscritos para dividir o rateio da quadra.",
        400,
        "NO_PLAYERS",
      );
    }

    const isentosSet = new Set(input.isentosIds ?? []);
    const pagantesIds = inscritosIds.filter((uid) => !isentosSet.has(uid));

    if (pagantesIds.length === 0) {
      throw new DomainError(
        "Pelo menos um atleta deve ser pagante (não isento).",
        400,
        "ALL_EXEMPT",
      );
    }

    const valorPorAtleta = Number((valorTotal / pagantesIds.length).toFixed(2));

    const payloadPix = GeradorPayloadPix.gerarBRCode({
      chavePix: input.chavePix,
      valor: valorPorAtleta,
      descricao: `Rateio ${pelada.grupo.nome}`,
      nomeRecebedor: pelada.admin.nome,
      cidadeRecebedor: pelada.grupo.cidade,
      txid: `PEL${pelada.id.replace(/-/g, "").slice(0, 12).toUpperCase()}`,
    });

    const pagamentos = inscritosIds.map((usuarioId) => {
      const isento = isentosSet.has(usuarioId);
      return {
        usuarioId,
        valorDevido: isento ? 0 : valorPorAtleta,
        status: isento ? StatusPagamento.ISENTO : StatusPagamento.PENDENTE,
      };
    });

    await this.repo.salvarRateioEPagamentos({
      peladaId,
      valorTotal,
      valorPorAtleta,
      chavePix: input.chavePix.trim(),
      payloadPix,
      pagamentos,
    });

    await this.notifService.notificarEmLote(
      pagantesIds.map((usuarioId) => ({
        usuarioId,
        tipo: TipoNotificacao.RATEIO_PIX,
        titulo: `Rateio Pix: ${pelada.grupo.nome}`,
        mensagem: `Valor por atleta: R$ ${valorPorAtleta.toFixed(2).replace(".", ",")}. Acesse a aba Rateio Pix para copiar o código EMV.`,
      })),
    );

    return this.obterPixPelada(peladaId);
  }

  async obterPixPelada(peladaId: string) {
    const rateio = await this.repo.buscarRateioPorPelada(peladaId);
    if (!rateio) {
      return { rateio: null, qrCodeSvg: null };
    }

    const qrCodeSvg = await QRCode.toString(rateio.payloadPix, {
      type: "svg",
      margin: 1,
      width: 196,
      color: {
        dark: "#0F172A",
        light: "#FFFFFF",
      },
    });

    return { rateio, qrCodeSvg };
  }

  async atualizarStatusPagamento(
    adminId: string,
    pagamentoId: string,
    status: StatusPagamento,
  ) {
    const pagamento = await this.repo.buscarPagamentoPorId(pagamentoId);
    if (!pagamento) {
      throw new DomainError("Registro de pagamento não encontrado.", 404, "PAYMENT_NOT_FOUND");
    }

    if (pagamento.rateio.pelada.adminId !== adminId) {
      throw new DomainError(
        "Apenas o organizador pode confirmar ou alterar status de pagamento.",
        403,
        "FORBIDDEN",
      );
    }

    return this.repo.atualizarStatusPagamento(pagamentoId, status);
  }
}
