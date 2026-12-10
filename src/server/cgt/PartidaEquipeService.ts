import { StatusPelada, TipoNotificacao } from "@prisma/client";
import { DomainError } from "@/lib/errors";
import { BalanceadorEquipes } from "@/server/cdp/BalanceadorEquipes";
import { estaPenalizado } from "@/server/cdp/types";
import { EquipeRepositorio } from "@/server/cgd/EquipeRepositorio";
import { PrismaService } from "@/server/cgd/PrismaService";
import { NotificacaoService } from "./NotificacaoService";

export class PartidaEquipeService {
  private readonly prisma = PrismaService.getInstance();
  private readonly equipeRepo = new EquipeRepositorio();
  private readonly notifService = new NotificacaoService();

  async registrarChamada(
    adminId: string,
    peladaId: string,
    presencas: Array<{ usuarioId: string; presente: boolean }>,
  ) {
    const presencaMap = new Map(presencas.map((p) => [p.usuarioId, p.presente]));

    return this.prisma.executarTransacao(async (tx) => {
      const pelada = await tx.pelada.findUnique({
        where: { id: peladaId },
        include: {
          grupo: { select: { nome: true } },
          inscricoes: {
            where: { statusAtivo: true },
            include: { usuario: true },
          },
        },
      });

      if (!pelada) {
        throw new DomainError("Pelada não encontrada.", 404, "PELADA_NOT_FOUND");
      }

      if (pelada.adminId !== adminId) {
        throw new DomainError("Apenas o organizador pode fazer a chamada.", 403, "FORBIDDEN");
      }

      if (pelada.status === StatusPelada.CANCELADA) {
        throw new DomainError("Pelada cancelada não permite chamada.", 400, "PELADA_CANCELLED");
      }

      const jaConfirmadaAntes = pelada.presencasConfirmadas;
      const notificacoesFalta: Array<{
        usuarioId: string;
        tipo: TipoNotificacao;
        titulo: string;
        mensagem: string;
      }> = [];

      for (const ins of pelada.inscricoes) {
        const novoPresente = presencaMap.get(ins.usuarioId) ?? ins.presente;
        await tx.inscricao.update({
          where: { id: ins.id },
          data: { presente: novoPresente },
        });

        let deltaFalta = 0;
        if (!jaConfirmadaAntes) {
          deltaFalta = novoPresente ? 0 : 1;
        } else if (ins.presente && !novoPresente) {
          deltaFalta = 1;
        } else if (!ins.presente && novoPresente) {
          deltaFalta = -1;
        }

        if (deltaFalta !== 0) {
          const novasFaltas = Math.max(0, ins.usuario.faltasSemestre + deltaFalta);
          const penalizado = estaPenalizado(novasFaltas);

          await tx.usuario.update({
            where: { id: ins.usuarioId },
            data: {
              faltasSemestre: novasFaltas,
              penalizado,
            },
          });

          if (deltaFalta > 0) {
            notificacoesFalta.push({
              usuarioId: ins.usuarioId,
              tipo: TipoNotificacao.PENALIDADE,
              titulo: penalizado
                ? "Penalidade no semestre (RN03)"
                : `Falta registrada: ${pelada.grupo.nome}`,
              mensagem: penalizado
                ? `Você atingiu ${novasFaltas} faltas no semestre e está bloqueado para novas inscrições.`
                : `Falta registrada (${novasFaltas}/2 no semestre). Com 2 faltas há bloqueio automático.`,
            });
          }
        }
      }

      if (notificacoesFalta.length > 0) {
        await this.notifService.notificarEmLote(notificacoesFalta, tx);
      }

      await tx.pelada.update({
        where: { id: peladaId },
        data: {
          presencasConfirmadas: true,
          ...(pelada.status === StatusPelada.ABERTA ? { status: StatusPelada.EM_ANDAMENTO } : {}),
        },
      });

      const presentesTotal = pelada.inscricoes.filter(
        (ins) => presencaMap.get(ins.usuarioId) ?? ins.presente,
      ).length;

      return {
        mensagem: `Chamada confirmada: ${presentesTotal} presente(s) de ${pelada.inscricoes.length} inscrito(s).`,
        presencasConfirmadas: true,
        presentesTotal,
      };
    });
  }

  async sortearEquipesEquilibradas(
    adminId: string,
    peladaId: string,
    numEquipes?: number,
  ) {
    const pelada = await this.prisma.client.pelada.findUnique({
      where: { id: peladaId },
      include: {
        grupo: { include: { esporte: true } },
        inscricoes: {
          where: { statusAtivo: true },
          include: {
            usuario: {
              select: {
                id: true,
                nome: true,
                avaliacoesRecebidas: {
                  select: {
                    ataque: true,
                    defesa: true,
                    criacao: true,
                    pontualidade: true,
                  },
                },
              },
            },
            posicao: { select: { id: true, nome: true, sigla: true } },
          },
        },
      },
    });

    if (!pelada) {
      throw new DomainError("Pelada não encontrada.", 404, "PELADA_NOT_FOUND");
    }

    if (pelada.adminId !== adminId) {
      throw new DomainError("Apenas o organizador pode sortear equipes.", 403, "FORBIDDEN");
    }

    // Trava RN12: Bloquear sorteio enquanto presencasConfirmadas === false
    if (!pelada.presencasConfirmadas) {
      throw new DomainError(
        "Realize e salve a chamada de presença antes de sortear as equipes (RN12).",
        400,
        "ATTENDANCE_REQUIRED",
      );
    }

    const presentesCount = pelada.inscricoes.filter((i) => i.presente).length;
    const qtdSugerida =
      numEquipes ??
      Math.max(2, Math.floor(presentesCount / Math.max(1, pelada.grupo.esporte.qtdPorEquipe)));

    try {
      const sorteadas = BalanceadorEquipes.sortearEquipes(
        pelada.inscricoes.map((ins) => ({
          inscricaoId: ins.id,
          usuarioId: ins.usuarioId,
          nome: ins.usuario.nome,
          presente: ins.presente,
          posicaoId: ins.posicao?.id ?? null,
          posicaoNome: ins.posicao?.nome ?? null,
          posicaoSigla: ins.posicao?.sigla ?? null,
          avaliacoes: ins.usuario.avaliacoesRecebidas,
        })),
        qtdSugerida,
      );

      await this.equipeRepo.substituirEquipesPelada(peladaId, sorteadas);
      const equipes = await this.equipeRepo.listarEquipesComJogadores(peladaId);

      return {
        mensagem: `${equipes.length} equipes sorteadas com equilíbrio de nível e posições.`,
        equipes,
      };
    } catch (error) {
      throw new DomainError(
        error instanceof Error ? error.message : "Erro ao sortear equipes.",
        400,
        "DRAW_ERROR",
      );
    }
  }

  async listarEquipes(peladaId: string) {
    return this.equipeRepo.listarEquipesComJogadores(peladaId);
  }
}
