import { StatusPagamento } from "@prisma/client";
import { PrismaService } from "./PrismaService";

export class FinanceiroRepositorio {
  private readonly prisma = PrismaService.getInstance();

  async buscarRateioPorPelada(peladaId: string) {
    const rateio = await this.prisma.client.rateioFinanceiro.findUnique({
      where: { peladaId },
      include: {
        pelada: {
          select: {
            id: true,
            adminId: true,
            dataHora: true,
            valorQuadra: true,
            grupo: { select: { nome: true, cidade: true } },
          },
        },
        pagamentos: {
          include: {
            usuario: { select: { id: true, nome: true, cidade: true } },
          },
          orderBy: { usuario: { nome: "asc" } },
        },
      },
    });

    if (!rateio) return null;

    return {
      id: rateio.id,
      peladaId: rateio.peladaId,
      valorTotal: Number(rateio.valorTotal),
      valorPorAtleta: Number(rateio.valorPorAtleta),
      chavePix: rateio.chavePix,
      payloadPix: rateio.payloadPix,
      pelada: {
        ...rateio.pelada,
        dataHora: rateio.pelada.dataHora.toISOString(),
        valorQuadra: Number(rateio.pelada.valorQuadra),
      },
      pagamentos: rateio.pagamentos.map((p) => ({
        id: p.id,
        usuarioId: p.usuarioId,
        nome: p.usuario.nome,
        valorDevido: Number(p.valorDevido),
        status: p.status,
        dataConfirmacao: p.dataConfirmacao?.toISOString() ?? null,
      })),
    };
  }

  async salvarRateioEPagamentos(input: {
    peladaId: string;
    valorTotal: number;
    valorPorAtleta: number;
    chavePix: string;
    payloadPix: string;
    pagamentos: Array<{
      usuarioId: string;
      valorDevido: number;
      status: StatusPagamento;
    }>;
  }) {
    return this.prisma.executarTransacao(async (tx) => {
      const rateio = await tx.rateioFinanceiro.upsert({
        where: { peladaId: input.peladaId },
        update: {
          valorTotal: input.valorTotal,
          valorPorAtleta: input.valorPorAtleta,
          chavePix: input.chavePix,
          payloadPix: input.payloadPix,
        },
        create: {
          peladaId: input.peladaId,
          valorTotal: input.valorTotal,
          valorPorAtleta: input.valorPorAtleta,
          chavePix: input.chavePix,
          payloadPix: input.payloadPix,
        },
      });

      await tx.pagamentoPelada.deleteMany({ where: { rateioId: rateio.id } });

      if (input.pagamentos.length > 0) {
        await tx.pagamentoPelada.createMany({
          data: input.pagamentos.map((p) => ({
            rateioId: rateio.id,
            usuarioId: p.usuarioId,
            valorDevido: p.valorDevido,
            status: p.status,
            dataConfirmacao: p.status === StatusPagamento.PAGO ? new Date() : null,
          })),
        });
      }

      return rateio;
    });
  }

  async buscarPagamentoPorId(id: string) {
    const pag = await this.prisma.client.pagamentoPelada.findUnique({
      where: { id },
      include: {
        rateio: {
          include: { pelada: { select: { id: true, adminId: true } } },
        },
      },
    });
    if (!pag) return null;
    return {
      ...pag,
      valorDevido: Number(pag.valorDevido),
    };
  }

  async atualizarStatusPagamento(id: string, status: StatusPagamento) {
    const pag = await this.prisma.client.pagamentoPelada.update({
      where: { id },
      data: {
        status,
        dataConfirmacao: status === StatusPagamento.PAGO ? new Date() : null,
      },
    });
    return {
      ...pag,
      valorDevido: Number(pag.valorDevido),
    };
  }
}
