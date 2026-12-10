import { StatusPelada } from "@prisma/client";
import { PrismaService } from "./PrismaService";

export class PeladaRepositorio {
  private readonly prisma = PrismaService.getInstance();

  async criar(input: {
    grupoId: string;
    adminId: string;
    quadraId: string;
    dataHora: Date;
    limiteMaximo: number;
    valorQuadra: number;
  }) {
    const pelada = await this.prisma.client.pelada.create({
      data: {
        grupoId: input.grupoId,
        adminId: input.adminId,
        quadraId: input.quadraId,
        dataHora: input.dataHora,
        limiteMaximo: input.limiteMaximo,
        valorQuadra: input.valorQuadra,
      },
      include: {
        grupo: { include: { esporte: true, recorrencia: true } },
        quadra: true,
        admin: { select: { id: true, nome: true } },
      },
    });

    return {
      ...pelada,
      valorQuadra: Number(pelada.valorQuadra),
      quadra: { ...pelada.quadra, valorHora: Number(pelada.quadra.valorHora) },
    };
  }

  async listar(filtros?: {
    esporteId?: string;
    grupoId?: string;
    status?: StatusPelada;
  }) {
    const peladas = await this.prisma.client.pelada.findMany({
      where: {
        ...(filtros?.grupoId ? { grupoId: filtros.grupoId } : {}),
        ...(filtros?.status ? { status: filtros.status } : {}),
        ...(filtros?.esporteId ? { grupo: { esporteId: filtros.esporteId } } : {}),
      },
      include: {
        grupo: {
          include: {
            esporte: { select: { id: true, nome: true, qtdPorEquipe: true, usaPosicoes: true } },
            recorrencia: { select: { ativa: true } },
          },
        },
        quadra: {
          select: { id: true, nome: true, endereco: true, cidade: true, coberta: true },
        },
        admin: { select: { id: true, nome: true } },
        inscricoes: {
          where: { statusAtivo: true },
          select: { id: true, usuarioId: true, posicaoId: true },
        },
        listaEspera: {
          where: { promovida: false },
          select: { id: true, usuarioId: true, ordemFifo: true },
        },
      },
      orderBy: [{ dataHora: "asc" }],
    });

    return peladas.map((p) => ({
      id: p.id,
      grupoId: p.grupoId,
      adminId: p.adminId,
      quadraId: p.quadraId,
      dataHora: p.dataHora.toISOString(),
      limiteMaximo: p.limiteMaximo,
      status: p.status,
      presencasConfirmadas: p.presencasConfirmadas,
      valorQuadra: Number(p.valorQuadra),
      recorrente: Boolean(p.grupo.recorrencia?.ativa),
      grupo: {
        id: p.grupo.id,
        nome: p.grupo.nome,
        cidade: p.grupo.cidade,
        esporte: p.grupo.esporte,
      },
      quadra: p.quadra,
      admin: p.admin,
      totalInscritos: p.inscricoes.length,
      totalFilaEspera: p.listaEspera.length,
      inscritosUsuarioIds: p.inscricoes.map((i) => i.usuarioId),
      filaUsuarioIds: p.listaEspera.map((f) => f.usuarioId),
    }));
  }

  async buscarAbertasPorGrupo(grupoId: string) {
    return this.listar({ grupoId, status: StatusPelada.ABERTA });
  }

  async buscarPorIdSimples(id: string) {
    const p = await this.prisma.client.pelada.findUnique({
      where: { id },
      include: {
        grupo: { include: { esporte: { include: { posicoes: true } } } },
        quadra: true,
        admin: { select: { id: true, nome: true, chavePixPadrao: true } },
      },
    });
    if (!p) return null;
    return {
      ...p,
      valorQuadra: Number(p.valorQuadra),
      quadra: { ...p.quadra, valorHora: Number(p.quadra.valorHora) },
    };
  }

  async buscarDetalhesCompletos(id: string) {
    const p = await this.prisma.client.pelada.findUnique({
      where: { id },
      include: {
        grupo: {
          include: {
            esporte: { include: { posicoes: { orderBy: { nome: "asc" } } } },
            recorrencia: true,
          },
        },
        quadra: true,
        admin: { select: { id: true, nome: true, chavePixPadrao: true } },
        inscricoes: {
          where: { statusAtivo: true },
          include: {
            usuario: {
              select: {
                id: true,
                nome: true,
                cidade: true,
                avaliacoesRecebidas: { select: { mediaPonderada: true } },
              },
            },
            posicao: { select: { id: true, nome: true, sigla: true } },
          },
          orderBy: { dataInscricao: "asc" },
        },
        listaEspera: {
          where: { promovida: false },
          include: {
            usuario: { select: { id: true, nome: true, cidade: true } },
            posicao: { select: { id: true, nome: true, sigla: true } },
          },
          orderBy: { ordemFifo: "asc" },
        },
        links: {
          where: { ativo: true },
          orderBy: { dataExpiracao: "desc" },
          take: 5,
        },
        equipes: {
          include: {
            jogadores: {
              include: { usuario: { select: { id: true, nome: true } } },
            },
          },
        },
        rateio: {
          include: {
            pagamentos: {
              include: { usuario: { select: { id: true, nome: true } } },
            },
          },
        },
      },
    });

    if (!p) return null;

    return {
      id: p.id,
      grupoId: p.grupoId,
      adminId: p.adminId,
      quadraId: p.quadraId,
      dataHora: p.dataHora.toISOString(),
      limiteMaximo: p.limiteMaximo,
      status: p.status,
      presencasConfirmadas: p.presencasConfirmadas,
      valorQuadra: Number(p.valorQuadra),
      grupo: {
        id: p.grupo.id,
        nome: p.grupo.nome,
        descricao: p.grupo.descricao,
        cidade: p.grupo.cidade,
        recorrente: Boolean(p.grupo.recorrencia?.ativa),
        esporte: p.grupo.esporte,
      },
      quadra: {
        ...p.quadra,
        valorHora: Number(p.quadra.valorHora),
      },
      admin: p.admin,
      inscricoes: p.inscricoes.map((i) => {
        const avals = i.usuario.avaliacoesRecebidas;
        const media =
          avals.length > 0
            ? Number(
                (
                  avals.reduce((acc, a) => acc + Number(a.mediaPonderada), 0) /
                  avals.length
                ).toFixed(2),
              )
            : 3.0;
        return {
          id: i.id,
          usuarioId: i.usuarioId,
          nome: i.usuario.nome,
          cidade: i.usuario.cidade,
          posicao: i.posicao,
          presente: i.presente,
          dataInscricao: i.dataInscricao.toISOString(),
          mediaHistorica: media,
        };
      }),
      listaEspera: p.listaEspera.map((f) => ({
        id: f.id,
        usuarioId: f.usuarioId,
        nome: f.usuario.nome,
        ordemFifo: f.ordemFifo,
        posicao: f.posicao,
        dataEntrada: f.dataEntrada.toISOString(),
      })),
      links: p.links.map((l) => ({
        ...l,
        dataExpiracao: l.dataExpiracao.toISOString(),
      })),
      equipes: p.equipes.map((e) => ({
        id: e.id,
        nome: e.nome,
        nivelMedio: Number(e.nivelMedio),
        jogadores: e.jogadores.map((j) => j.usuario),
      })),
      rateio: p.rateio
        ? {
            id: p.rateio.id,
            valorTotal: Number(p.rateio.valorTotal),
            valorPorAtleta: Number(p.rateio.valorPorAtleta),
            chavePix: p.rateio.chavePix,
            payloadPix: p.rateio.payloadPix,
            pagamentos: p.rateio.pagamentos.map((pg) => ({
              id: pg.id,
              usuarioId: pg.usuarioId,
              nome: pg.usuario.nome,
              valorDevido: Number(pg.valorDevido),
              status: pg.status,
              dataConfirmacao: pg.dataConfirmacao?.toISOString() ?? null,
            })),
          }
        : null,
    };
  }

  async atualizarStatus(id: string, status: StatusPelada) {
    const p = await this.prisma.client.pelada.update({
      where: { id },
      data: { status },
    });
    return { ...p, valorQuadra: Number(p.valorQuadra) };
  }

  async existePeladaNoHorario(grupoId: string, dataHora: Date): Promise<boolean> {
    const existente = await this.prisma.client.pelada.findFirst({
      where: {
        grupoId,
        dataHora,
        status: { not: StatusPelada.CANCELADA },
      },
      select: { id: true },
    });
    return Boolean(existente);
  }

  async salvarLinkConvite(input: {
    peladaId: string;
    codigoHash: string;
    dataExpiracao: Date;
    usoUnico: boolean;
    limiteUsos: number;
  }) {
    const link = await this.prisma.client.linkConvite.create({
      data: input,
    });
    return {
      ...link,
      dataExpiracao: link.dataExpiracao.toISOString(),
    };
  }

  async buscarLinkPorHash(codigoHash: string) {
    return this.prisma.client.linkConvite.findUnique({
      where: { codigoHash },
      include: {
        pelada: {
          include: {
            grupo: { include: { esporte: { include: { posicoes: true } } } },
            quadra: true,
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
  }

  async buscarParaLembrete24h(agora: Date, ate: Date) {
    return this.prisma.client.pelada.findMany({
      where: {
        status: StatusPelada.ABERTA,
        lembrete24hEnviado: false,
        dataHora: { gte: agora, lte: ate },
      },
      include: {
        grupo: { select: { nome: true } },
        quadra: { select: { nome: true } },
        inscricoes: {
          where: { statusAtivo: true },
          select: { usuarioId: true },
        },
      },
    });
  }

  async marcarLembrete24hEnviado(peladaId: string) {
    await this.prisma.client.pelada.update({
      where: { id: peladaId },
      data: { lembrete24hEnviado: true },
    });
  }
}
