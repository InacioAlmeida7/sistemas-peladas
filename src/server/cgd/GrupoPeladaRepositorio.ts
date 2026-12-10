import { DiaSemana } from "@prisma/client";
import { PrismaService } from "./PrismaService";

export class GrupoPeladaRepositorio {
  private readonly prisma = PrismaService.getInstance();

  async listarTodos(filtros?: { esporteId?: string; cidade?: string }) {
    const grupos = await this.prisma.client.grupoPelada.findMany({
      where: {
        ...(filtros?.esporteId ? { esporteId: filtros.esporteId } : {}),
        ...(filtros?.cidade
          ? { cidade: { contains: filtros.cidade.trim(), mode: "insensitive" } }
          : {}),
      },
      include: {
        esporte: { select: { id: true, nome: true, qtdPorEquipe: true, usaPosicoes: true } },
        admin: { select: { id: true, nome: true } },
        recorrencia: true,
        _count: { select: { peladas: true } },
      },
      orderBy: { nome: "asc" },
    });

    return grupos.map((g) => ({
      ...g,
      recorrencia: g.recorrencia
        ? { ...g.recorrencia, valorQuadra: Number(g.recorrencia.valorQuadra) }
        : null,
    }));
  }

  async listarPorAdministrador(adminId: string) {
    const grupos = await this.prisma.client.grupoPelada.findMany({
      where: { adminId },
      include: {
        esporte: { select: { id: true, nome: true, qtdPorEquipe: true, usaPosicoes: true } },
        recorrencia: true,
        _count: { select: { peladas: true } },
      },
      orderBy: { nome: "asc" },
    });

    return grupos.map((g) => ({
      ...g,
      recorrencia: g.recorrencia
        ? { ...g.recorrencia, valorQuadra: Number(g.recorrencia.valorQuadra) }
        : null,
    }));
  }

  async buscarPorId(id: string) {
    const g = await this.prisma.client.grupoPelada.findUnique({
      where: { id },
      include: {
        esporte: { include: { posicoes: { orderBy: { nome: "asc" } } } },
        admin: { select: { id: true, nome: true } },
        recorrencia: true,
        peladas: {
          orderBy: { dataHora: "asc" },
          include: {
            quadra: { select: { id: true, nome: true, endereco: true, cidade: true } },
            _count: {
              select: {
                inscricoes: { where: { statusAtivo: true } },
                listaEspera: { where: { promovida: false } },
              },
            },
          },
        },
      },
    });

    if (!g) return null;

    return {
      ...g,
      recorrencia: g.recorrencia
        ? { ...g.recorrencia, valorQuadra: Number(g.recorrencia.valorQuadra) }
        : null,
      peladas: g.peladas.map((p) => ({
        ...p,
        valorQuadra: Number(p.valorQuadra),
      })),
    };
  }

  async buscarComRecorrencia(grupoId: string) {
    const g = await this.prisma.client.grupoPelada.findUnique({
      where: { id: grupoId },
      include: { recorrencia: true },
    });
    if (!g) return null;
    return {
      ...g,
      recorrencia: g.recorrencia
        ? { ...g.recorrencia, valorQuadra: Number(g.recorrencia.valorQuadra) }
        : null,
    };
  }

  async listarGruposComRecorrenciaAtiva() {
    const lista = await this.prisma.client.grupoPelada.findMany({
      where: {
        recorrencia: { is: { ativa: true } },
      },
      include: { recorrencia: true },
    });

    return lista.map((g) => ({
      ...g,
      recorrencia: g.recorrencia
        ? { ...g.recorrencia, valorQuadra: Number(g.recorrencia.valorQuadra) }
        : null,
    }));
  }

  async criar(input: {
    adminId: string;
    esporteId: string;
    nome: string;
    descricao: string;
    cidade: string;
  }) {
    return this.prisma.client.grupoPelada.create({
      data: {
        adminId: input.adminId,
        esporteId: input.esporteId,
        nome: input.nome.trim(),
        descricao: input.descricao.trim(),
        cidade: input.cidade.trim(),
      },
      include: {
        esporte: { select: { id: true, nome: true, qtdPorEquipe: true, usaPosicoes: true } },
        admin: { select: { id: true, nome: true } },
      },
    });
  }

  async salvarRecorrencia(input: {
    grupoId: string;
    diasSemana: DiaSemana[];
    horarioPadrao: string;
    horizonteDias: number;
    ativa: boolean;
    quadraId: string;
    limiteMaximo: number;
    valorQuadra: number;
  }) {
    const rec = await this.prisma.client.configuracaoRecorrencia.upsert({
      where: { grupoId: input.grupoId },
      update: {
        diasSemana: input.diasSemana,
        horarioPadrao: input.horarioPadrao,
        horizonteDias: input.horizonteDias,
        ativa: input.ativa,
        quadraId: input.quadraId,
        limiteMaximo: input.limiteMaximo,
        valorQuadra: input.valorQuadra,
      },
      create: {
        grupoId: input.grupoId,
        diasSemana: input.diasSemana,
        horarioPadrao: input.horarioPadrao,
        horizonteDias: input.horizonteDias,
        ativa: input.ativa,
        quadraId: input.quadraId,
        limiteMaximo: input.limiteMaximo,
        valorQuadra: input.valorQuadra,
      },
    });

    return {
      ...rec,
      valorQuadra: Number(rec.valorQuadra),
    };
  }
}
