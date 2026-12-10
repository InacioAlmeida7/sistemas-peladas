import { StatusPelada, TipoNotificacao } from "@prisma/client";
import { DomainError } from "@/lib/errors";
import { PapelUsuario } from "@/server/cdp/enums";
import { estaLinkValido, podeDesinscrever48h } from "@/server/cdp/types";
import { InscricaoRepositorio } from "@/server/cgd/InscricaoRepositorio";
import { PrismaService } from "@/server/cgd/PrismaService";
import { NotificacaoService } from "./NotificacaoService";

export class InscricaoService {
  private readonly prisma = PrismaService.getInstance();
  private readonly repo = new InscricaoRepositorio();
  private readonly notifService = new NotificacaoService();

  async inscreverOuEnfileirar(
    usuarioId: string,
    peladaId: string,
    posicaoId?: string | null,
    codigoConvite?: string | null,
  ) {
    return this.prisma.executarTransacao(async (tx) => {
      const usuario = await tx.usuario.findUnique({ where: { id: usuarioId } });
      if (!usuario || !usuario.ativoLgpd) {
        throw new DomainError("Usuário não encontrado ou inativo.", 404, "USER_NOT_FOUND");
      }

      // RN03: atleta penalizado não pode se inscrever
      if (usuario.penalizado) {
        throw new DomainError(
          "Você está penalizado no semestre (2 ou mais faltas) e não pode se inscrever.",
          403,
          "USER_PENALIZED",
        );
      }

      const pelada = await tx.pelada.findUnique({
        where: { id: peladaId },
        include: {
          grupo: {
            include: {
              esporte: { include: { posicoes: true } },
            },
          },
        },
      });

      if (!pelada) {
        throw new DomainError("Pelada não encontrada.", 404, "PELADA_NOT_FOUND");
      }

      if (pelada.status !== StatusPelada.ABERTA) {
        throw new DomainError(
          "Inscrições encerradas: esta pelada não está mais aberta.",
          400,
          "PELADA_CLOSED",
        );
      }

      // Validação de LinkConvite caso fornecido (RN08/RN09)
      if (codigoConvite) {
        const link = await tx.linkConvite.findUnique({ where: { codigoHash: codigoConvite } });
        if (!link || link.peladaId !== peladaId) {
          throw new DomainError("Link de convite inválido para esta pelada.", 400, "INVALID_INVITE");
        }
        const validacao = estaLinkValido({
          dataExpiracao: link.dataExpiracao,
          usoUnico: link.usoUnico,
          limiteUsos: link.limiteUsos,
          totalUsado: link.totalUsado,
          ativo: link.ativo,
        });
        if (!validacao.valido) {
          throw new DomainError(validacao.motivo ?? "Convite expirado ou esgotado.", 400, "INVITE_EXPIRED");
        }

        await tx.linkConvite.update({
          where: { id: link.id },
          data: {
            totalUsado: { increment: 1 },
            ...(link.usoUnico ? { ativo: false } : {}),
          },
        });
      }

      // RN04: se esporte usa posições, exigir posição válida desse esporte
      const esporte = pelada.grupo.esporte;
      let posicaoValidaId: string | null = null;

      if (esporte.usaPosicoes) {
        if (!posicaoId) {
          throw new DomainError(
            `Selecione sua posição no ${esporte.nome} antes de confirmar.`,
            400,
            "POSITION_REQUIRED",
          );
        }
        const pertence = esporte.posicoes.some((p) => p.id === posicaoId);
        if (!pertence) {
          throw new DomainError(
            "A posição escolhida não pertence ao esporte desta pelada.",
            400,
            "INVALID_POSITION",
          );
        }
        posicaoValidaId = posicaoId;
      }

      // RN13: impedir duplicidade em inscrições ou lista de espera
      const inscricaoExistente = await this.repo.buscarInscricaoUsuario(peladaId, usuarioId, tx);
      if (inscricaoExistente?.statusAtivo) {
        throw new DomainError("Você já está inscrito nesta pelada.", 409, "ALREADY_REGISTERED");
      }

      const filaExistente = await this.repo.buscarFilaUsuario(peladaId, usuarioId, tx);
      if (filaExistente && !filaExistente.promovida) {
        throw new DomainError(
          `Você já está na lista de espera (posição #${filaExistente.ordemFifo}).`,
          409,
          "ALREADY_IN_WAITLIST",
        );
      }

      const totalAtivas = await this.repo.contarAtivasPorPelada(peladaId, tx);

      if (totalAtivas < pelada.limiteMaximo) {
        const inscricao = inscricaoExistente
          ? await tx.inscricao.update({
              where: { id: inscricaoExistente.id },
              data: {
                statusAtivo: true,
                posicaoId: posicaoValidaId,
                presente: false,
                dataInscricao: new Date(),
              },
            })
          : await tx.inscricao.create({
              data: {
                peladaId,
                usuarioId,
                posicaoId: posicaoValidaId,
                statusAtivo: true,
              },
            });

        return {
          tipo: "INSCRICAO" as const,
          mensagem: "Vaga confirmada com sucesso!",
          inscricao,
        };
      }

      // Lotada -> entra na ListaEspera FIFO (RN01/RN14)
      const maxOrdem = await this.repo.obterMaiorOrdemFifo(peladaId, tx);
      const novaOrdem = maxOrdem + 1;

      const espera = filaExistente
        ? await tx.listaEspera.update({
            where: { id: filaExistente.id },
            data: {
              promovida: false,
              ordemFifo: novaOrdem,
              posicaoId: posicaoValidaId,
              dataEntrada: new Date(),
            },
          })
        : await tx.listaEspera.create({
            data: {
              peladaId,
              usuarioId,
              posicaoId: posicaoValidaId,
              ordemFifo: novaOrdem,
              promovida: false,
            },
          });

      return {
        tipo: "LISTA_ESPERA" as const,
        mensagem: `Pelada lotada! Você entrou na fila de espera (posição #${novaOrdem}).`,
        listaEspera: espera,
      };
    });
  }

  async desinscreverEPromoverFila(
    solicitante: { id: string; papel: PapelUsuario },
    peladaId: string,
    alvoUsuarioId?: string,
  ) {
    const targetUserId =
      alvoUsuarioId && solicitante.papel === PapelUsuario.ADMIN
        ? alvoUsuarioId
        : solicitante.id;

    if (alvoUsuarioId && alvoUsuarioId !== solicitante.id && solicitante.papel !== PapelUsuario.ADMIN) {
      throw new DomainError(
        "Apenas organizadores podem remover outro atleta da pelada.",
        403,
        "FORBIDDEN",
      );
    }

    return this.prisma.executarTransacao(async (tx) => {
      const pelada = await tx.pelada.findUnique({
        where: { id: peladaId },
        include: { grupo: { select: { nome: true } } },
      });
      if (!pelada) {
        throw new DomainError("Pelada não encontrada.", 404, "PELADA_NOT_FOUND");
      }

      if (pelada.status !== StatusPelada.ABERTA) {
        throw new DomainError(
          "Só é possível cancelar inscrição enquanto a pelada estiver aberta.",
          400,
          "PELADA_NOT_OPEN",
        );
      }

      // Verifica se está na lista de espera ativa primeiro
      const naFila = await this.repo.buscarFilaUsuario(peladaId, targetUserId, tx);
      if (naFila && !naFila.promovida) {
        await tx.listaEspera.delete({ where: { id: naFila.id } });
        return {
          mensagem: "Saída da lista de espera confirmada.",
          promovido: null,
        };
      }

      const inscricao = await this.repo.buscarInscricaoUsuario(peladaId, targetUserId, tx);
      if (!inscricao || !inscricao.statusAtivo) {
        throw new DomainError("Inscrição ativa não encontrada para esta pelada.", 404, "NOT_REGISTERED");
      }

      // RN06: desistência voluntária exige >= 48h de antecedência (Admin pode remover a qualquer momento)
      const isAdminRemocao =
        solicitante.papel === PapelUsuario.ADMIN && alvoUsuarioId !== undefined;

      if (!isAdminRemocao && !podeDesinscrever48h(pelada.dataHora)) {
        throw new DomainError(
          "Desistência bloqueada: o prazo mínimo de cancelamento pelo atleta é de 48h antes da partida (RN06).",
          400,
          "CANCEL_WINDOW_EXPIRED",
        );
      }

      // Cancela a inscrição
      await tx.inscricao.update({
        where: { id: inscricao.id },
        data: { statusAtivo: false, presente: false },
      });

      // RN14: Promoção atômica do próximo da ListaEspera (menor ordem_fifo ativo)
      const proximo = await this.repo.buscarProximoListaEspera(peladaId, tx);
      let promovido: { usuarioId: string; nome: string } | null = null;

      if (proximo) {
        await tx.listaEspera.update({
          where: { id: proximo.id },
          data: { promovida: true },
        });

        const insAnteriorPromovido = await this.repo.buscarInscricaoUsuario(
          peladaId,
          proximo.usuarioId,
          tx,
        );

        if (insAnteriorPromovido) {
          await tx.inscricao.update({
            where: { id: insAnteriorPromovido.id },
            data: {
              statusAtivo: true,
              posicaoId: proximo.posicaoId,
              presente: false,
              dataInscricao: new Date(),
            },
          });
        } else {
          await tx.inscricao.create({
            data: {
              peladaId,
              usuarioId: proximo.usuarioId,
              posicaoId: proximo.posicaoId,
              statusAtivo: true,
            },
          });
        }

        await this.notifService.notificar(
          {
            usuarioId: proximo.usuarioId,
            tipo: TipoNotificacao.PROMOCAO_FILA,
            titulo: `Vaga liberada: ${pelada.grupo.nome}`,
            mensagem:
              "Uma vaga foi liberada e você foi promovido automaticamente da fila de espera (FIFO)!",
          },
          tx,
        );

        promovido = { usuarioId: proximo.usuarioId, nome: proximo.usuario.nome };
      }

      return {
        mensagem: promovido
          ? `Inscrição cancelada. ${promovido.nome} foi promovido da fila de espera.`
          : "Inscrição cancelada com sucesso.",
        promovido,
      };
    });
  }
}
