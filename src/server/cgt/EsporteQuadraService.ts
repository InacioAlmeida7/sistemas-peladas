import { DomainError } from "@/lib/errors";
import { EsporteQuadraRepositorio } from "@/server/cgd/EsporteQuadraRepositorio";

export class EsporteQuadraService {
  private readonly repo = new EsporteQuadraRepositorio();

  async listarEsportes() {
    return this.repo.listarEsportes();
  }

  async cadastrarEsporteComPosicoes(input: {
    nome: string;
    qtdPorEquipe: number;
    usaPosicoes: boolean;
    posicoes?: Array<{ nome: string; sigla: string; descricao?: string }>;
  }) {
    if (input.qtdPorEquipe < 1) {
      throw new DomainError("Quantidade por equipe deve ser >= 1.", 400, "INVALID_QTY");
    }

    return this.repo.criarEsporteComPosicoes(input);
  }

  async adicionarPosicao(input: {
    esporteId: string;
    nome: string;
    sigla: string;
    descricao?: string;
  }) {
    const esporte = await this.repo.buscarEsportePorId(input.esporteId);
    if (!esporte) {
      throw new DomainError("Esporte não encontrado.", 404, "SPORT_NOT_FOUND");
    }
    if (!esporte.usaPosicoes) {
      throw new DomainError(
        "Este esporte está configurado para não exigir posições.",
        400,
        "POSITIONS_DISABLED",
      );
    }

    return this.repo.adicionarPosicao(input);
  }

  async listarQuadras(cidade?: string) {
    return this.repo.listarQuadras(cidade);
  }

  async cadastrarQuadra(input: {
    nome: string;
    endereco: string;
    cidade: string;
    valorHora: number;
    coberta: boolean;
    esporteIds: string[];
  }) {
    if (input.valorHora < 0) {
      throw new DomainError("Valor da hora não pode ser negativo.", 400, "INVALID_PRICE");
    }
    if (!input.esporteIds.length) {
      throw new DomainError("Selecione ao menos um esporte suportado pela quadra.", 400, "NO_SPORTS");
    }

    return this.repo.criarQuadra(input);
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
  ) {
    const existente = await this.repo.buscarQuadraPorId(id);
    if (!existente) {
      throw new DomainError("Quadra não encontrada.", 404, "COURT_NOT_FOUND");
    }
    if (input.valorHora !== undefined && input.valorHora < 0) {
      throw new DomainError("Valor da hora não pode ser negativo.", 400, "INVALID_PRICE");
    }

    return this.repo.atualizarQuadra(id, input);
  }
}
