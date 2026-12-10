import { AvaliacaoRepositorio } from "@/server/cgd/AvaliacaoRepositorio";

export class AtletaBuscaService {
  private readonly repo = new AvaliacaoRepositorio();

  async buscarAtletas(filtros: {
    q?: string;
    esporteId?: string;
    posicaoId?: string;
  }) {
    return this.repo.buscarAtletasPublico(filtros);
  }
}
