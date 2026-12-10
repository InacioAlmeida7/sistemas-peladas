import { Prisma } from "@prisma/client";
import { PrismaService } from "./PrismaService";

export class InscricaoRepositorio {
  private readonly prisma = PrismaService.getInstance();

  async contarAtivasPorPelada(
    peladaId: string,
    tx?: Prisma.TransactionClient,
  ): Promise<number> {
    const db = tx ?? this.prisma.client;
    return db.inscricao.count({
      where: { peladaId, statusAtivo: true },
    });
  }

  async buscarInscricaoUsuario(
    peladaId: string,
    usuarioId: string,
    tx?: Prisma.TransactionClient,
  ) {
    const db = tx ?? this.prisma.client;
    return db.inscricao.findUnique({
      where: { peladaId_usuarioId: { peladaId, usuarioId } },
    });
  }

  async buscarFilaUsuario(
    peladaId: string,
    usuarioId: string,
    tx?: Prisma.TransactionClient,
  ) {
    const db = tx ?? this.prisma.client;
    return db.listaEspera.findUnique({
      where: { peladaId_usuarioId: { peladaId, usuarioId } },
    });
  }

  async buscarProximoListaEspera(
    peladaId: string,
    tx?: Prisma.TransactionClient,
  ) {
    const db = tx ?? this.prisma.client;
    return db.listaEspera.findFirst({
      where: { peladaId, promovida: false },
      orderBy: { ordemFifo: "asc" },
      include: { usuario: { select: { id: true, nome: true } } },
    });
  }

  async obterMaiorOrdemFifo(
    peladaId: string,
    tx?: Prisma.TransactionClient,
  ): Promise<number> {
    const db = tx ?? this.prisma.client;
    const agg = await db.listaEspera.aggregate({
      where: { peladaId },
      _max: { ordemFifo: true },
    });
    return agg._max.ordemFifo ?? 0;
  }
}
