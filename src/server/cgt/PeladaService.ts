import { randomBytes } from "crypto";
import { StatusPelada } from "@prisma/client";
import { DomainError } from "@/lib/errors";
import { DiaSemana } from "@/server/cdp/enums";
import { estaLinkValido, gerarDatasRecorrencia14d } from "@/server/cdp/types";
import { EsporteQuadraRepositorio } from "@/server/cgd/EsporteQuadraRepositorio";
import { GrupoPeladaRepositorio } from "@/server/cgd/GrupoPeladaRepositorio";
import { PeladaRepositorio } from "@/server/cgd/PeladaRepositorio";

export class PeladaService {
  private readonly repo = new PeladaRepositorio();
  private readonly grupoRepo = new GrupoPeladaRepositorio();
  private readonly esporteQuadraRepo = new EsporteQuadraRepositorio();

  async listarPeladas(filtros?: { esporteId?: string; grupoId?: string; status?: StatusPelada }) {
    return this.repo.listar(filtros);
  }

  async obterDetalhesPelada(id: string) {
    const pelada = await this.repo.buscarDetalhesCompletos(id);
    if (!pelada) {
      throw new DomainError("Pelada não encontrada.", 404, "PELADA_NOT_FOUND");
    }
    return pelada;
  }

  async agendarPelada(
    adminId: string,
    input: {
      grupoId: string;
      quadraId: string;
      dataHora: string | Date;
      limiteMaximo: number;
      valorQuadra?: number;
    },
  ) {
    const grupo = await this.grupoRepo.buscarComRecorrencia(input.grupoId);
    if (!grupo) {
      throw new DomainError("Grupo não encontrado.", 404, "GROUP_NOT_FOUND");
    }

    const quadra = await this.esporteQuadraRepo.buscarQuadraPorId(input.quadraId);
    if (!quadra) {
      throw new DomainError("Quadra não encontrada.", 404, "COURT_NOT_FOUND");
    }

    const suportaEsporte = quadra.esportes.some((e) => e.esporteId === grupo.esporteId);
    if (!suportaEsporte) {
      throw new DomainError(
        "A quadra selecionada não suporta o esporte deste grupo.",
        400,
        "COURT_SPORT_MISMATCH",
      );
    }

    if (input.limiteMaximo < 2) {
      throw new DomainError("O limite máximo deve ser >= 2 atletas.", 400, "INVALID_LIMIT");
    }

    const dataHora = input.dataHora instanceof Date ? input.dataHora : new Date(input.dataHora);
    if (Number.isNaN(dataHora.getTime())) {
      throw new DomainError("Data e hora da pelada inválidas.", 400, "INVALID_DATE");
    }

    return this.repo.criar({
      grupoId: grupo.id,
      adminId,
      quadraId: quadra.id,
      dataHora,
      limiteMaximo: input.limiteMaximo,
      valorQuadra: input.valorQuadra ?? quadra.valorHora,
    });
  }

  async alterarStatusPelada(adminId: string, peladaId: string, novoStatus: StatusPelada) {
    const pelada = await this.repo.buscarPorIdSimples(peladaId);
    if (!pelada) {
      throw new DomainError("Pelada não encontrada.", 404, "PELADA_NOT_FOUND");
    }

    if (pelada.adminId !== adminId) {
      throw new DomainError(
        "Apenas o organizador da pelada pode alterar seu status.",
        403,
        "FORBIDDEN",
      );
    }

    if (novoStatus === StatusPelada.CONCLUIDA && !pelada.presencasConfirmadas) {
      throw new DomainError(
        "Confirme a chamada de presença antes de finalizar a partida.",
        400,
        "ATTENDANCE_REQUIRED",
      );
    }

    return this.repo.atualizarStatus(peladaId, novoStatus);
  }

  async gerarRecorrencias14d(grupoIdEspecifico?: string): Promise<{ geradas: number }> {
    const grupos = grupoIdEspecifico
      ? [await this.grupoRepo.buscarComRecorrencia(grupoIdEspecifico)].filter(
          (g): g is NonNullable<typeof g> => Boolean(g && g.recorrencia?.ativa),
        )
      : await this.grupoRepo.listarGruposComRecorrenciaAtiva();

    let geradas = 0;

    for (const grupo of grupos) {
      const rec = grupo.recorrencia;
      if (!rec || !rec.ativa || !rec.quadraId || rec.diasSemana.length === 0) {
        continue;
      }

      const datas = gerarDatasRecorrencia14d(
        rec.diasSemana as unknown as DiaSemana[],
        rec.horarioPadrao,
        rec.horizonteDias || 14,
      );

      for (const dataHora of datas) {
        // Idempotência RN10: não duplicar peladas no mesmo grupo e horário
        const jaExiste = await this.repo.existePeladaNoHorario(grupo.id, dataHora);
        if (!jaExiste) {
          await this.repo.criar({
            grupoId: grupo.id,
            adminId: grupo.adminId,
            quadraId: rec.quadraId,
            dataHora,
            limiteMaximo: rec.limiteMaximo,
            valorQuadra: rec.valorQuadra,
          });
          geradas += 1;
        }
      }
    }

    return { geradas };
  }

  async gerarLinkConvite(
    adminId: string,
    peladaId: string,
    input: { horasValidade?: number; usoUnico?: boolean; limiteUsos?: number },
  ) {
    const pelada = await this.repo.buscarPorIdSimples(peladaId);
    if (!pelada) {
      throw new DomainError("Pelada não encontrada.", 404, "PELADA_NOT_FOUND");
    }
    if (pelada.adminId !== adminId) {
      throw new DomainError("Apenas o organizador pode gerar convites.", 403, "FORBIDDEN");
    }

    const horas = Math.max(1, input.horasValidade ?? 72);
    const usoUnico = Boolean(input.usoUnico);
    const limiteUsos = usoUnico ? 1 : Math.max(1, input.limiteUsos ?? 15);
    const codigoHash = randomBytes(6).toString("hex");
    const dataExpiracao = new Date(Date.now() + horas * 60 * 60 * 1000);

    return this.repo.salvarLinkConvite({
      peladaId,
      codigoHash,
      dataExpiracao,
      usoUnico,
      limiteUsos,
    });
  }

  async validarLinkConvite(codigoHash: string) {
    const link = await this.repo.buscarLinkPorHash(codigoHash);
    if (!link) {
      throw new DomainError("Link de convite não encontrado.", 404, "INVITE_NOT_FOUND");
    }

    const status = estaLinkValido({
      dataExpiracao: link.dataExpiracao,
      usoUnico: link.usoUnico,
      limiteUsos: link.limiteUsos,
      totalUsado: link.totalUsado,
      ativo: link.ativo,
    });

    return {
      valido: status.valido,
      motivo: status.motivo ?? null,
      link: {
        id: link.id,
        codigoHash: link.codigoHash,
        dataExpiracao: link.dataExpiracao.toISOString(),
        usoUnico: link.usoUnico,
        limiteUsos: link.limiteUsos,
        totalUsado: link.totalUsado,
        ativo: link.ativo,
      },
      pelada: {
        id: link.pelada.id,
        dataHora: link.pelada.dataHora.toISOString(),
        limiteMaximo: link.pelada.limiteMaximo,
        status: link.pelada.status,
        valorQuadra: Number(link.pelada.valorQuadra),
        totalInscritos: link.pelada._count.inscricoes,
        totalFilaEspera: link.pelada._count.listaEspera,
        grupo: {
          id: link.pelada.grupo.id,
          nome: link.pelada.grupo.nome,
          esporte: link.pelada.grupo.esporte,
        },
        quadra: {
          id: link.pelada.quadra.id,
          nome: link.pelada.quadra.nome,
          endereco: link.pelada.quadra.endereco,
          cidade: link.pelada.quadra.cidade,
        },
      },
    };
  }
}
