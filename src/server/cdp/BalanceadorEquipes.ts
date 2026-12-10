import { AvaliacaoNotas, EquipeSorteada, InscricaoParaSorteio, JogadorSorteado } from "./types";

const NOMES_EQUIPES = [
  "Equipe A (Colete Azul)",
  "Equipe B (Colete Verde)",
  "Equipe C (Colete Âmbar)",
  "Equipe D (Colete Branco)",
  "Equipe E (Colete Vermelho)",
  "Equipe F (Colete Preto)",
];

export class BalanceadorEquipes {
  static readonly pesoAtaque = 0.3;
  static readonly pesoDefesa = 0.25;
  static readonly pesoCriacao = 0.25;
  static readonly pesoPontualidade = 0.2;

  static calcularMediaPonderadaNota(nota: AvaliacaoNotas): number {
    const media =
      nota.ataque * this.pesoAtaque +
      nota.defesa * this.pesoDefesa +
      nota.criacao * this.pesoCriacao +
      nota.pontualidade * this.pesoPontualidade;

    return Number(media.toFixed(2));
  }

  static calcularMediaPonderada(avaliacoes: AvaliacaoNotas[]): number {
    if (!avaliacoes || avaliacoes.length === 0) {
      return 3.0;
    }

    const soma = avaliacoes.reduce(
      (acc, aval) => acc + this.calcularMediaPonderadaNota(aval),
      0,
    );

    return Number((soma / avaliacoes.length).toFixed(2));
  }

  static sortearEquipes(
    inscricoes: InscricaoParaSorteio[],
    numEquipes: number = 2,
  ): EquipeSorteada[] {
    // Trava RN12: apenas atletas com presença confirmada participam do sorteio
    const presentes = inscricoes.filter((item) => item.presente === true);

    if (presentes.length < 2) {
      throw new Error("São necessários pelo menos 2 atletas presentes para sortear equipes.");
    }

    const qtdEquipes = Math.max(2, Math.min(numEquipes, presentes.length, NOMES_EQUIPES.length));

    const equipes: Array<{
      nome: string;
      jogadores: JogadorSorteado[];
      somaNivel: number;
      contagemPorPosicao: Map<string, number>;
    }> = Array.from({ length: qtdEquipes }, (_, idx) => ({
      nome: NOMES_EQUIPES[idx] ?? `Equipe ${idx + 1}`,
      jogadores: [],
      somaNivel: 0,
      contagemPorPosicao: new Map<string, number>(),
    }));

    const jogadoresComNivel: JogadorSorteado[] = presentes.map((p) => {
      const nivel =
        typeof p.nivelHistorico === "number"
          ? Number(p.nivelHistorico.toFixed(2))
          : this.calcularMediaPonderada(p.avaliacoes ?? []);

      return {
        usuarioId: p.usuarioId,
        nome: p.nome,
        posicaoId: p.posicaoId,
        posicaoNome: p.posicaoNome,
        posicaoSigla: p.posicaoSigla,
        nivel,
      };
    });

    this.distribuirPorPosicao(jogadoresComNivel, equipes);

    return equipes.map((eq) => {
      const nivelMedio =
        eq.jogadores.length > 0
          ? Number((eq.somaNivel / eq.jogadores.length).toFixed(2))
          : 0;

      return {
        nome: eq.nome,
        nivelMedio,
        jogadores: eq.jogadores,
      };
    });
  }

  static distribuirPorPosicao(
    jogadores: JogadorSorteado[],
    equipes: Array<{
      nome: string;
      jogadores: JogadorSorteado[];
      somaNivel: number;
      contagemPorPosicao: Map<string, number>;
    }>,
  ): void {
    // Agrupa por posição para cumprir RN07 (evita múltiplas posições críticas no mesmo time antes de preencher os outros)
    const gruposPorPosicao = new Map<string, JogadorSorteado[]>();

    for (const jogador of jogadores) {
      const chavePosicao = jogador.posicaoId ?? "__SEM_POSICAO__";
      const lista = gruposPorPosicao.get(chavePosicao) ?? [];
      lista.push(jogador);
      gruposPorPosicao.set(chavePosicao, lista);
    }

    const gruposOrdenados = Array.from(gruposPorPosicao.entries()).sort((a, b) => {
      if (a[0] === "__SEM_POSICAO__") return 1;
      if (b[0] === "__SEM_POSICAO__") return -1;
      return a[1].length - b[1].length;
    });

    for (const [chavePosicao, lista] of gruposOrdenados) {
      const ordenados = [...lista].sort((a, b) => b.nivel - a.nivel);

      for (const jogador of ordenados) {
        const equipeAlvo = [...equipes].sort((e1, e2) => {
          const pos1 = e1.contagemPorPosicao.get(chavePosicao) ?? 0;
          const pos2 = e2.contagemPorPosicao.get(chavePosicao) ?? 0;
          if (pos1 !== pos2) return pos1 - pos2;

          if (e1.jogadores.length !== e2.jogadores.length) {
            return e1.jogadores.length - e2.jogadores.length;
          }

          return e1.somaNivel - e2.somaNivel;
        })[0];

        equipeAlvo.jogadores.push(jogador);
        equipeAlvo.somaNivel += jogador.nivel;
        equipeAlvo.contagemPorPosicao.set(
          chavePosicao,
          (equipeAlvo.contagemPorPosicao.get(chavePosicao) ?? 0) + 1,
        );
      }
    }
  }
}
