import { PrismaService } from "./PrismaService";

export class AvaliacaoRepositorio {
  private readonly prisma = PrismaService.getInstance();

  async salvarAvaliacao(input: {
    peladaId: string;
    avaliadoId: string;
    avaliadorId: string;
    ataque: number;
    defesa: number;
    criacao: number;
    pontualidade: number;
    mediaPonderada: number;
  }) {
    const a = await this.prisma.client.avaliacao.upsert({
      where: {
        peladaId_avaliadoId_avaliadorId: {
          peladaId: input.peladaId,
          avaliadoId: input.avaliadoId,
          avaliadorId: input.avaliadorId,
        },
      },
      update: {
        ataque: input.ataque,
        defesa: input.defesa,
        criacao: input.criacao,
        pontualidade: input.pontualidade,
        mediaPonderada: input.mediaPonderada,
        dataAvaliacao: new Date(),
      },
      create: input,
    });

    return {
      ...a,
      mediaPonderada: Number(a.mediaPonderada),
      dataAvaliacao: a.dataAvaliacao.toISOString(),
    };
  }

  async listarAvaliacoesPelada(peladaId: string) {
    const lista = await this.prisma.client.avaliacao.findMany({
      where: { peladaId },
      include: {
        avaliado: { select: { id: true, nome: true } },
        avaliador: { select: { id: true, nome: true } },
      },
      orderBy: { dataAvaliacao: "desc" },
    });

    return lista.map((a) => ({
      ...a,
      mediaPonderada: Number(a.mediaPonderada),
      dataAvaliacao: a.dataAvaliacao.toISOString(),
    }));
  }

  async listarHistoricoAtleta(usuarioId: string) {
    const avals = await this.prisma.client.avaliacao.findMany({
      where: { avaliadoId: usuarioId },
      include: {
        pelada: {
          select: {
            id: true,
            dataHora: true,
            grupo: { select: { id: true, nome: true } },
          },
        },
      },
      orderBy: { dataAvaliacao: "desc" },
      take: 30,
    });

    const mvps = await this.prisma.client.votoMVP.count({
      where: { votadoId: usuarioId },
    });

    return {
      totalMvps: mvps,
      mediaGeral:
        avals.length > 0
          ? Number(
              (
                avals.reduce((acc, item) => acc + Number(item.mediaPonderada), 0) /
                avals.length
              ).toFixed(2),
            )
          : 0,
      avaliacoes: avals.map((a) => ({
        id: a.id,
        ataque: a.ataque,
        defesa: a.defesa,
        criacao: a.criacao,
        pontualidade: a.pontualidade,
        mediaPonderada: Number(a.mediaPonderada),
        dataAvaliacao: a.dataAvaliacao.toISOString(),
        pelada: {
          id: a.pelada.id,
          dataHora: a.pelada.dataHora.toISOString(),
          grupoNome: a.pelada.grupo.nome,
        },
      })),
    };
  }

  async buscarVotoUsuarioNaPelada(peladaId: string, votanteId: string) {
    return this.prisma.client.votoMVP.findUnique({
      where: { peladaId_votanteId: { peladaId, votanteId } },
    });
  }

  async registrarVotoMVP(input: {
    peladaId: string;
    votanteId: string;
    votadoId: string;
  }) {
    return this.prisma.client.votoMVP.create({
      data: input,
    });
  }

  async contarVotosMVPPorPelada(peladaId: string) {
    const [presentes, votos] = await Promise.all([
      this.prisma.client.inscricao.findMany({
        where: { peladaId, statusAtivo: true, presente: true },
        include: {
          usuario: { select: { id: true, nome: true } },
          posicao: { select: { nome: true, sigla: true } },
        },
      }),
      this.prisma.client.votoMVP.findMany({
        where: { peladaId },
        select: { votanteId: true, votadoId: true },
      }),
    ]);

    const totalVotos = votos.length;
    const contagem = new Map<string, number>();
    for (const v of votos) {
      contagem.set(v.votadoId, (contagem.get(v.votadoId) ?? 0) + 1);
    }

    const candidatos = presentes
      .map((p) => {
        const qtdVotos = contagem.get(p.usuarioId) ?? 0;
        const percentual = totalVotos > 0 ? Math.round((qtdVotos / totalVotos) * 100) : 0;
        return {
          usuarioId: p.usuarioId,
          nome: p.usuario.nome,
          posicao: p.posicao ? p.posicao.nome : "Livre",
          votos: qtdVotos,
          percentual,
        };
      })
      .sort((a, b) => b.votos - a.votos || a.nome.localeCompare(b.nome));

    return {
      totalVotos,
      candidatos,
    };
  }

  async calcularRankingGrupo(grupoId: string) {
    const [grupo, inscricoes, avaliacoes, votosMvp] = await Promise.all([
      this.prisma.client.grupoPelada.findUnique({
        where: { id: grupoId },
        include: { esporte: { select: { id: true, nome: true } } },
      }),
      this.prisma.client.inscricao.findMany({
        where: { pelada: { grupoId }, statusAtivo: true, presente: true },
        include: {
          usuario: { select: { id: true, nome: true, cidade: true, ativoLgpd: true } },
          posicao: { select: { nome: true, sigla: true } },
        },
      }),
      this.prisma.client.avaliacao.findMany({
        where: { pelada: { grupoId } },
        select: { avaliadoId: true, mediaPonderada: true },
      }),
      this.prisma.client.votoMVP.findMany({
        where: { pelada: { grupoId } },
        select: { votadoId: true },
      }),
    ]);

    if (!grupo) return null;

    const atletasMap = new Map<
      string,
      {
        usuarioId: string;
        nome: string;
        cidade: string;
        partidas: number;
        posicoes: Map<string, number>;
        somaNotas: number;
        qtdNotas: number;
        mvps: number;
      }
    >();

    for (const ins of inscricoes) {
      const atual = atletasMap.get(ins.usuarioId) ?? {
        usuarioId: ins.usuarioId,
        nome: ins.usuario.nome,
        cidade: ins.usuario.cidade,
        partidas: 0,
        posicoes: new Map<string, number>(),
        somaNotas: 0,
        qtdNotas: 0,
        mvps: 0,
      };
      atual.partidas += 1;
      if (ins.posicao) {
        atual.posicoes.set(ins.posicao.nome, (atual.posicoes.get(ins.posicao.nome) ?? 0) + 1);
      }
      atletasMap.set(ins.usuarioId, atual);
    }

    for (const av of avaliacoes) {
      const atual = atletasMap.get(av.avaliadoId);
      if (atual) {
        atual.somaNotas += Number(av.mediaPonderada);
        atual.qtdNotas += 1;
      }
    }

    for (const v of votosMvp) {
      const atual = atletasMap.get(v.votadoId);
      if (atual) {
        atual.mvps += 1;
      }
    }

    const ranking = Array.from(atletasMap.values())
      .map((item) => {
        const mediaGeral =
          item.qtdNotas > 0 ? Number((item.somaNotas / item.qtdNotas).toFixed(2)) : 3.0;
        const posicaoPrincipal =
          Array.from(item.posicoes.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "Livre";
        return {
          usuarioId: item.usuarioId,
          nome: item.nome,
          cidade: item.cidade,
          partidas: item.partidas,
          posicaoPrincipal,
          mediaGeral,
          totalAvaliacoes: item.qtdNotas,
          mvps: item.mvps,
        };
      })
      .sort(
        (a, b) =>
          b.mediaGeral - a.mediaGeral ||
          b.mvps - a.mvps ||
          b.partidas - a.partidas ||
          a.nome.localeCompare(b.nome),
      );

    return {
      grupo: {
        id: grupo.id,
        nome: grupo.nome,
        cidade: grupo.cidade,
        esporte: grupo.esporte,
      },
      ranking,
    };
  }

  // RN11: Busca global ocultando email, endereco completo e senhaHash
  async buscarAtletasPublico(filtros: {
    q?: string;
    esporteId?: string;
    posicaoId?: string;
  }) {
    const usuarios = await this.prisma.client.usuario.findMany({
      where: {
        ativoLgpd: true,
        ...(filtros.q
          ? {
              OR: [
                { nome: { contains: filtros.q.trim(), mode: "insensitive" } },
                { cidade: { contains: filtros.q.trim(), mode: "insensitive" } },
                {
                  inscricoes: {
                    some: {
                      posicao: {
                        OR: [
                          { nome: { contains: filtros.q.trim(), mode: "insensitive" } },
                          { sigla: { contains: filtros.q.trim(), mode: "insensitive" } },
                        ],
                      },
                    },
                  },
                },
              ],
            }
          : {}),
        ...(filtros.esporteId
          ? {
              inscricoes: {
                some: {
                  pelada: { grupo: { esporteId: filtros.esporteId } },
                },
              },
            }
          : {}),
        ...(filtros.posicaoId
          ? {
              inscricoes: {
                some: { posicaoId: filtros.posicaoId },
              },
            }
          : {}),
      },
      select: {
        id: true,
        nome: true,
        cidade: true,
        avaliacoesRecebidas: { select: { mediaPonderada: true } },
        votosMVPRecebidos: { select: { id: true } },
        inscricoes: {
          where: { statusAtivo: true },
          select: {
            presente: true,
            posicao: { select: { id: true, nome: true, sigla: true } },
            pelada: {
              select: {
                grupo: { select: { esporte: { select: { id: true, nome: true } } } },
              },
            },
          },
        },
      },
      orderBy: { nome: "asc" },
      take: 40,
    });

    return usuarios.map((u) => {
      const avals = u.avaliacoesRecebidas;
      const mediaGeral =
        avals.length > 0
          ? Number(
              (
                avals.reduce((acc, a) => acc + Number(a.mediaPonderada), 0) / avals.length
              ).toFixed(2),
            )
          : 0;

      const posicoesSet = new Map<string, string>();
      const esportesSet = new Set<string>();

      for (const ins of u.inscricoes) {
        if (ins.posicao) {
          posicoesSet.set(ins.posicao.id, `${ins.posicao.nome} (${ins.posicao.sigla})`);
        }
        esportesSet.add(ins.pelada.grupo.esporte.nome);
      }

      return {
        id: u.id,
        nome: u.nome,
        cidade: u.cidade,
        mediaGeral,
        totalAvaliacoes: avals.length,
        totalPartidas: u.inscricoes.filter((i) => i.presente).length,
        totalMvps: u.votosMVPRecebidos.length,
        posicoes: Array.from(posicoesSet.values()),
        esportes: Array.from(esportesSet.values()),
      };
    });
  }
}
