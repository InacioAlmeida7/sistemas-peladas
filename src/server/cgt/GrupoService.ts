import { DiaSemana as PrismaDiaSemana } from "@prisma/client";
import { DomainError } from "@/lib/errors";
import { DiaSemana } from "@/server/cdp/enums";
import { EsporteQuadraRepositorio } from "@/server/cgd/EsporteQuadraRepositorio";
import { GrupoPeladaRepositorio } from "@/server/cgd/GrupoPeladaRepositorio";
import { PeladaService } from "./PeladaService";

export class GrupoService {
  private readonly repo = new GrupoPeladaRepositorio();
  private readonly esporteQuadraRepo = new EsporteQuadraRepositorio();

  async listarGrupos(filtros?: { esporteId?: string; cidade?: string }) {
    return this.repo.listarTodos(filtros);
  }

  async obterGrupo(id: string) {
    const grupo = await this.repo.buscarPorId(id);
    if (!grupo) {
      throw new DomainError("Grupo de pelada não encontrado.", 404, "GROUP_NOT_FOUND");
    }
    return grupo;
  }

  async criarGrupo(
    adminId: string,
    input: {
      nome: string;
      descricao: string;
      cidade: string;
      esporteId: string;
    },
  ) {
    const esporte = await this.esporteQuadraRepo.buscarEsportePorId(input.esporteId);
    if (!esporte) {
      throw new DomainError("Esporte selecionado não encontrado.", 404, "SPORT_NOT_FOUND");
    }

    return this.repo.criar({
      adminId,
      esporteId: input.esporteId,
      nome: input.nome,
      descricao: input.descricao,
      cidade: input.cidade,
    });
  }

  async configurarRecorrencia(
    adminId: string,
    grupoId: string,
    input: {
      diasSemana: DiaSemana[];
      horarioPadrao: string;
      horizonteDias?: number;
      ativa: boolean;
      quadraId: string;
      limiteMaximo: number;
      valorQuadra: number;
    },
  ) {
    const grupo = await this.repo.buscarComRecorrencia(grupoId);
    if (!grupo) {
      throw new DomainError("Grupo não encontrado.", 404, "GROUP_NOT_FOUND");
    }
    if (grupo.adminId !== adminId) {
      throw new DomainError(
        "Apenas o administrador do grupo pode configurar a recorrência.",
        403,
        "FORBIDDEN",
      );
    }

    const quadra = await this.esporteQuadraRepo.buscarQuadraPorId(input.quadraId);
    if (!quadra) {
      throw new DomainError("Quadra informada não encontrada.", 404, "COURT_NOT_FOUND");
    }

    if (input.limiteMaximo < 2) {
      throw new DomainError("O limite máximo de jogadores deve ser >= 2.", 400, "INVALID_LIMIT");
    }

    const recorrencia = await this.repo.salvarRecorrencia({
      grupoId,
      diasSemana: input.diasSemana as unknown as PrismaDiaSemana[],
      horarioPadrao: input.horarioPadrao,
      horizonteDias: input.horizonteDias ?? 14,
      ativa: input.ativa,
      quadraId: input.quadraId,
      limiteMaximo: input.limiteMaximo,
      valorQuadra: input.valorQuadra,
    });

    let geradas = 0;
    if (input.ativa) {
      const peladaService = new PeladaService();
      const res = await peladaService.gerarRecorrencias14d(grupoId);
      geradas = res.geradas;
    }

    return { recorrencia, peladasGeradas: geradas };
  }
}
