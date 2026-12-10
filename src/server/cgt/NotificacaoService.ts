import { Prisma, TipoNotificacao } from "@prisma/client";
import { NotificacaoRepositorio } from "@/server/cgd/NotificacaoRepositorio";
import { PeladaRepositorio } from "@/server/cgd/PeladaRepositorio";

export class NotificacaoService {
  private readonly repo = new NotificacaoRepositorio();
  private readonly peladaRepo = new PeladaRepositorio();

  async notificar(
    input: {
      usuarioId: string;
      tipo: TipoNotificacao;
      titulo: string;
      mensagem: string;
    },
    tx?: Prisma.TransactionClient,
  ) {
    return this.repo.criar(input, tx);
  }

  async notificarEmLote(
    lista: Array<{
      usuarioId: string;
      tipo: TipoNotificacao;
      titulo: string;
      mensagem: string;
    }>,
    tx?: Prisma.TransactionClient,
  ) {
    return this.repo.criarEmLote(lista, tx);
  }

  async listarDoUsuario(usuarioId: string) {
    const [notificacoes, naoLidas] = await Promise.all([
      this.repo.listarPorUsuario(usuarioId),
      this.repo.contarNaoLidas(usuarioId),
    ]);

    return {
      naoLidas,
      notificacoes: notificacoes.map((n) => ({
        ...n,
        dataEnvio: n.dataEnvio.toISOString(),
      })),
    };
  }

  async marcarComoLida(notificacaoId: string, usuarioId: string) {
    await this.repo.marcarComoLida(notificacaoId, usuarioId);
    return { ok: true };
  }

  async enviarLembretes24h(): Promise<{ peladasNotificadas: number; notificacoesEnviadas: number }> {
    const agora = new Date();
    const em24h = new Date(agora.getTime() + 24 * 60 * 60 * 1000);
    const peladas = await this.peladaRepo.buscarParaLembrete24h(agora, em24h);

    let notificacoesEnviadas = 0;

    for (const pelada of peladas) {
      if (pelada.inscricoes.length > 0) {
        const horarioStr = pelada.dataHora.toLocaleString("pt-BR", {
          day: "2-digit",
          month: "2-digit",
          hour: "2-digit",
          minute: "2-digit",
        });

        await this.repo.criarEmLote(
          pelada.inscricoes.map((ins) => ({
            usuarioId: ins.usuarioId,
            tipo: TipoNotificacao.LEMBRETE_PARTIDA,
            titulo: `Lembrete: ${pelada.grupo.nome}`,
            mensagem: `Sua pelada na ${pelada.quadra.nome} acontece em ${horarioStr}. Lembre-se da regra de 2 faltas semestrais.`,
          })),
        );
        notificacoesEnviadas += pelada.inscricoes.length;
      }

      await this.peladaRepo.marcarLembrete24hEnviado(pelada.id);
    }

    return {
      peladasNotificadas: peladas.length,
      notificacoesEnviadas,
    };
  }
}
