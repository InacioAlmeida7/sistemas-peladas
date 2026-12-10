import { Prisma, TipoNotificacao } from "@prisma/client";
import { PrismaService } from "./PrismaService";

export class NotificacaoRepositorio {
  private readonly prisma = PrismaService.getInstance();

  async criar(
    input: {
      usuarioId: string;
      tipo: TipoNotificacao;
      titulo: string;
      mensagem: string;
    },
    tx?: Prisma.TransactionClient,
  ) {
    const db = tx ?? this.prisma.client;
    return db.notificacao.create({ data: input });
  }

  async criarEmLote(
    lista: Array<{
      usuarioId: string;
      tipo: TipoNotificacao;
      titulo: string;
      mensagem: string;
    }>,
    tx?: Prisma.TransactionClient,
  ) {
    if (lista.length === 0) return { count: 0 };
    const db = tx ?? this.prisma.client;
    return db.notificacao.createMany({ data: lista });
  }

  async listarPorUsuario(usuarioId: string, apenasNaoLidas = false) {
    return this.prisma.client.notificacao.findMany({
      where: {
        usuarioId,
        ...(apenasNaoLidas ? { lida: false } : {}),
      },
      orderBy: { dataEnvio: "desc" },
      take: 40,
    });
  }

  async listarNaoLidas(usuarioId: string) {
    return this.listarPorUsuario(usuarioId, true);
  }

  async contarNaoLidas(usuarioId: string): Promise<number> {
    return this.prisma.client.notificacao.count({
      where: { usuarioId, lida: false },
    });
  }

  async marcarComoLida(id: string, usuarioId: string) {
    return this.prisma.client.notificacao.updateMany({
      where: { id, usuarioId },
      data: { lida: true },
    });
  }
}
