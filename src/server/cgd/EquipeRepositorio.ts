import { EquipeSorteada } from "@/server/cdp/types";
import { PrismaService } from "./PrismaService";

export class EquipeRepositorio {
  private readonly prisma = PrismaService.getInstance();

  async substituirEquipesPelada(peladaId: string, equipes: EquipeSorteada[]) {
    return this.prisma.executarTransacao(async (tx) => {
      await tx.equipe.deleteMany({ where: { peladaId } });

      const criadas = [];
      for (const eq of equipes) {
        const criada = await tx.equipe.create({
          data: {
            peladaId,
            nome: eq.nome,
            nivelMedio: eq.nivelMedio,
            jogadores: {
              create: eq.jogadores.map((j) => ({ usuarioId: j.usuarioId })),
            },
          },
          include: {
            jogadores: {
              include: {
                usuario: { select: { id: true, nome: true } },
              },
            },
          },
        });
        criadas.push(criada);
      }

      return criadas.map((eq) => ({
        id: eq.id,
        nome: eq.nome,
        nivelMedio: Number(eq.nivelMedio),
        jogadores: eq.jogadores.map((j) => j.usuario),
      }));
    });
  }

  async listarEquipesComJogadores(peladaId: string) {
    const equipes = await this.prisma.client.equipe.findMany({
      where: { peladaId },
      include: {
        jogadores: {
          include: {
            usuario: {
              select: {
                id: true,
                nome: true,
                avaliacoesRecebidas: { select: { mediaPonderada: true } },
                inscricoes: {
                  where: { peladaId, statusAtivo: true },
                  include: { posicao: { select: { id: true, nome: true, sigla: true } } },
                },
              },
            },
          },
        },
      },
      orderBy: { nome: "asc" },
    });

    return equipes.map((eq) => ({
      id: eq.id,
      nome: eq.nome,
      nivelMedio: Number(eq.nivelMedio),
      jogadores: eq.jogadores.map((j) => {
        const avals = j.usuario.avaliacoesRecebidas;
        const nivel =
          avals.length > 0
            ? Number(
                (
                  avals.reduce((acc, a) => acc + Number(a.mediaPonderada), 0) /
                  avals.length
                ).toFixed(2),
              )
            : 3.0;
        const pos = j.usuario.inscricoes[0]?.posicao ?? null;
        return {
          id: j.usuario.id,
          nome: j.usuario.nome,
          nivel,
          posicao: pos,
        };
      }),
    }));
  }
}
