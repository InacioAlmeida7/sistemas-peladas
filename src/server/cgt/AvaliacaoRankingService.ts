import { StatusPelada } from "@prisma/client";
import { DomainError } from "@/lib/errors";
import { BalanceadorEquipes } from "@/server/cdp/BalanceadorEquipes";
import { AvaliacaoRepositorio } from "@/server/cgd/AvaliacaoRepositorio";
import { PrismaService } from "@/server/cgd/PrismaService";

export class AvaliacaoRankingService {
  private readonly prisma = PrismaService.getInstance();
  private readonly repo = new AvaliacaoRepositorio();

  private validarNota(valor: number, campo: string) {
    if (!Number.isInteger(valor) || valor < 1 || valor > 5) {
      throw new DomainError(
        `A nota de ${campo} deve ser um número inteiro entre 1 e 5 (RN15).`,
        400,
        "INVALID_SCORE",
      );
    }
  }

  async avaliarAtleta(
    avaliadorId: string,
    peladaId: string,
    input: {
      avaliadoId: string;
      ataque: number;
      defesa: number;
      criacao: number;
      pontualidade: number;
    },
  ) {
    if (avaliadorId === input.avaliadoId) {
      throw new DomainError("Você não pode avaliar a si mesmo.", 400, "SELF_RATING_BLOCKED");
    }

    this.validarNota(input.ataque, "Ataque");
    this.validarNota(input.defesa, "Defesa");
    this.validarNota(input.criacao, "Criação");
    this.validarNota(input.pontualidade, "Pontualidade");

    const pelada = await this.prisma.client.pelada.findUnique({
      where: { id: peladaId },
      include: {
        inscricoes: {
          where: { statusAtivo: true, presente: true },
          select: { usuarioId: true },
        },
      },
    });

    if (!pelada) {
      throw new DomainError("Pelada não encontrada.", 404, "PELADA_NOT_FOUND");
    }

    if (pelada.status !== StatusPelada.CONCLUIDA) {
      throw new DomainError(
        "As avaliações só são liberadas após a partida ser concluída.",
        400,
        "PELADA_NOT_CONCLUDED",
      );
    }

    const presentes = new Set(pelada.inscricoes.map((i) => i.usuarioId));
    if (!presentes.has(avaliadorId) || !presentes.has(input.avaliadoId)) {
      throw new DomainError(
        "Apenas atletas presentes na chamada podem avaliar e ser avaliados.",
        403,
        "NOT_PRESENT",
      );
    }

    const mediaPonderada = BalanceadorEquipes.calcularMediaPonderadaNota({
      ataque: input.ataque,
      defesa: input.defesa,
      criacao: input.criacao,
      pontualidade: input.pontualidade,
    });

    const avaliacao = await this.repo.salvarAvaliacao({
      peladaId,
      avaliadoId: input.avaliadoId,
      avaliadorId,
      ataque: input.ataque,
      defesa: input.defesa,
      criacao: input.criacao,
      pontualidade: input.pontualidade,
      mediaPonderada,
    });

    return {
      mensagem: `Avaliação salva (Média ponderada: ${mediaPonderada.toFixed(2)} pts).`,
      avaliacao,
    };
  }

  async listarAvaliacoesPelada(peladaId: string) {
    return this.repo.listarAvaliacoesPelada(peladaId);
  }

  async votarMVP(votanteId: string, peladaId: string, votadoId: string) {
    if (votanteId === votadoId) {
      throw new DomainError(
        "Autovoto bloqueado: você não pode votar em si mesmo para MVP (RN17).",
        400,
        "SELF_VOTE_BLOCKED",
      );
    }

    const pelada = await this.prisma.client.pelada.findUnique({
      where: { id: peladaId },
      include: {
        inscricoes: {
          where: { statusAtivo: true, presente: true },
          select: { usuarioId: true },
        },
      },
    });

    if (!pelada) {
      throw new DomainError("Pelada não encontrada.", 404, "PELADA_NOT_FOUND");
    }

    if (pelada.status !== StatusPelada.CONCLUIDA) {
      throw new DomainError(
        "A votação de MVP só é liberada após a partida ser concluída (RN17).",
        400,
        "PELADA_NOT_CONCLUDED",
      );
    }

    const presentes = new Set(pelada.inscricoes.map((i) => i.usuarioId));
    if (!presentes.has(votanteId) || !presentes.has(votadoId)) {
      throw new DomainError(
        "Apenas atletas presentes nesta pelada podem votar e concorrer ao MVP.",
        403,
        "NOT_PRESENT",
      );
    }

    const jaVotou = await this.repo.buscarVotoUsuarioNaPelada(peladaId, votanteId);
    if (jaVotou) {
      throw new DomainError(
        "Você já registrou seu voto de MVP nesta pelada (RN17).",
        409,
        "ALREADY_VOTED",
      );
    }

    await this.repo.registrarVotoMVP({ peladaId, votanteId, votadoId });
    const apuracao = await this.repo.contarVotosMVPPorPelada(peladaId);

    return {
      mensagem: "Voto de MVP registrado com sucesso!",
      meuVotoId: votadoId,
      ...apuracao,
    };
  }

  async obterApuracaoMVP(peladaId: string, usuarioId?: string) {
    const apuracao = await this.repo.contarVotosMVPPorPelada(peladaId);
    const meuVoto = usuarioId
      ? await this.repo.buscarVotoUsuarioNaPelada(peladaId, usuarioId)
      : null;

    return {
      ...apuracao,
      meuVotoId: meuVoto?.votadoId ?? null,
    };
  }

  async obterRankingGrupo(grupoId: string) {
    const ranking = await this.repo.calcularRankingGrupo(grupoId);
    if (!ranking) {
      throw new DomainError("Grupo não encontrado.", 404, "GROUP_NOT_FOUND");
    }
    return ranking;
  }

  async obterHistoricoAtleta(usuarioId: string) {
    return this.repo.listarHistoricoAtleta(usuarioId);
  }
}
