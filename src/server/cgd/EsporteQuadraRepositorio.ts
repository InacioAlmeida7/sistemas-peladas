import { Esporte, Posicao, Quadra } from "@prisma/client";
import { PrismaService } from "./PrismaService";

export type EsporteComPosicoes = Esporte & { posicoes: Posicao[] };

export type QuadraComEsportes = Omit<Quadra, "valorHora"> & {
  valorHora: number;
  esportes: Array<{ esporteId: string; nome: string }>;
};

export class EsporteQuadraRepositorio {
  private readonly prisma = PrismaService.getInstance();

  async listarEsportes(): Promise<EsporteComPosicoes[]> {
    return this.prisma.client.esporte.findMany({
      include: { posicoes: { orderBy: { nome: "asc" } } },
      orderBy: { nome: "asc" },
    });
  }

  async buscarEsportePorId(id: string): Promise<EsporteComPosicoes | null> {
    return this.prisma.client.esporte.findUnique({
      where: { id },
      include: { posicoes: { orderBy: { nome: "asc" } } },
    });
  }

  async listarPosicoesPorEsporte(esporteId: string): Promise<Posicao[]> {
    return this.prisma.client.posicao.findMany({
      where: { esporteId },
      orderBy: { nome: "asc" },
    });
  }

  async criarEsporteComPosicoes(input: {
    nome: string;
    qtdPorEquipe: number;
    usaPosicoes: boolean;
    posicoes?: Array<{ nome: string; sigla: string; descricao?: string }>;
  }): Promise<EsporteComPosicoes> {
    return this.prisma.client.esporte.create({
      data: {
        nome: input.nome.trim(),
        qtdPorEquipe: input.qtdPorEquipe,
        usaPosicoes: input.usaPosicoes,
        posicoes:
          input.usaPosicoes && input.posicoes && input.posicoes.length > 0
            ? {
                create: input.posicoes.map((p) => ({
                  nome: p.nome.trim(),
                  sigla: p.sigla.trim().toUpperCase(),
                  descricao: p.descricao?.trim() || null,
                })),
              }
            : undefined,
      },
      include: { posicoes: { orderBy: { nome: "asc" } } },
    });
  }

  async adicionarPosicao(input: {
    esporteId: string;
    nome: string;
    sigla: string;
    descricao?: string;
  }): Promise<Posicao> {
    return this.prisma.client.posicao.create({
      data: {
        esporteId: input.esporteId,
        nome: input.nome.trim(),
        sigla: input.sigla.trim().toUpperCase(),
        descricao: input.descricao?.trim() || null,
      },
    });
  }

  async listarQuadras(cidade?: string): Promise<QuadraComEsportes[]> {
    const quadras = await this.prisma.client.quadra.findMany({
      where: cidade
        ? { cidade: { contains: cidade.trim(), mode: "insensitive" } }
        : undefined,
      include: {
        esportes: {
          include: { esporte: { select: { id: true, nome: true } } },
        },
      },
      orderBy: { nome: "asc" },
    });

    return quadras.map((q) => ({
      id: q.id,
      nome: q.nome,
      endereco: q.endereco,
      cidade: q.cidade,
      valorHora: Number(q.valorHora),
      coberta: q.coberta,
      esportes: q.esportes.map((qe) => ({
        esporteId: qe.esporte.id,
        nome: qe.esporte.nome,
      })),
    }));
  }

  async buscarQuadraPorId(id: string): Promise<QuadraComEsportes | null> {
    const q = await this.prisma.client.quadra.findUnique({
      where: { id },
      include: {
        esportes: {
          include: { esporte: { select: { id: true, nome: true } } },
        },
      },
    });
    if (!q) return null;

    return {
      id: q.id,
      nome: q.nome,
      endereco: q.endereco,
      cidade: q.cidade,
      valorHora: Number(q.valorHora),
      coberta: q.coberta,
      esportes: q.esportes.map((qe) => ({
        esporteId: qe.esporte.id,
        nome: qe.esporte.nome,
      })),
    };
  }

  async criarQuadra(input: {
    nome: string;
    endereco: string;
    cidade: string;
    valorHora: number;
    coberta: boolean;
    esporteIds: string[];
  }): Promise<QuadraComEsportes> {
    const q = await this.prisma.client.quadra.create({
      data: {
        nome: input.nome.trim(),
        endereco: input.endereco.trim(),
        cidade: input.cidade.trim(),
        valorHora: input.valorHora,
        coberta: input.coberta,
        esportes: {
          create: input.esporteIds.map((esporteId) => ({ esporteId })),
        },
      },
      include: {
        esportes: {
          include: { esporte: { select: { id: true, nome: true } } },
        },
      },
    });

    return {
      id: q.id,
      nome: q.nome,
      endereco: q.endereco,
      cidade: q.cidade,
      valorHora: Number(q.valorHora),
      coberta: q.coberta,
      esportes: q.esportes.map((qe) => ({
        esporteId: qe.esporte.id,
        nome: qe.esporte.nome,
      })),
    };
  }

  async atualizarQuadra(
    id: string,
    input: {
      nome?: string;
      endereco?: string;
      cidade?: string;
      valorHora?: number;
      coberta?: boolean;
      esporteIds?: string[];
    },
  ): Promise<QuadraComEsportes> {
    const q = await this.prisma.client.$transaction(async (tx) => {
      if (input.esporteIds) {
        await tx.quadraEsporte.deleteMany({ where: { quadraId: id } });
      }
      return tx.quadra.update({
        where: { id },
        data: {
          ...(input.nome !== undefined ? { nome: input.nome.trim() } : {}),
          ...(input.endereco !== undefined ? { endereco: input.endereco.trim() } : {}),
          ...(input.cidade !== undefined ? { cidade: input.cidade.trim() } : {}),
          ...(input.valorHora !== undefined ? { valorHora: input.valorHora } : {}),
          ...(input.coberta !== undefined ? { coberta: input.coberta } : {}),
          ...(input.esporteIds
            ? {
                esportes: {
                  create: input.esporteIds.map((esporteId) => ({ esporteId })),
                },
              }
            : {}),
        },
        include: {
          esportes: {
            include: { esporte: { select: { id: true, nome: true } } },
          },
        },
      });
    });

    return {
      id: q.id,
      nome: q.nome,
      endereco: q.endereco,
      cidade: q.cidade,
      valorHora: Number(q.valorHora),
      coberta: q.coberta,
      esportes: q.esportes.map((qe) => ({
        esporteId: qe.esporte.id,
        nome: qe.esporte.nome,
      })),
    };
  }
}
