import { DIA_SEMANA_INDICE, DiaSemana } from "./enums";

export interface AvaliacaoNotas {
  ataque: number;
  defesa: number;
  criacao: number;
  pontualidade: number;
}

export interface InscricaoParaSorteio {
  inscricaoId: string;
  usuarioId: string;
  nome: string;
  presente: boolean;
  posicaoId: string | null;
  posicaoNome: string | null;
  posicaoSigla: string | null;
  nivelHistorico?: number;
  avaliacoes?: AvaliacaoNotas[];
}

export interface JogadorSorteado {
  usuarioId: string;
  nome: string;
  posicaoId: string | null;
  posicaoNome: string | null;
  posicaoSigla: string | null;
  nivel: number;
}

export interface EquipeSorteada {
  nome: string;
  nivelMedio: number;
  jogadores: JogadorSorteado[];
}

export interface LinkConviteDominio {
  dataExpiracao: Date;
  usoUnico: boolean;
  limiteUsos: number;
  totalUsado: number;
  ativo: boolean;
}

export const LIMITE_FALTAS_PENALIDADE = 2;
export const HORAS_MINIMAS_DESINSCRICAO = 48;

export function estaPenalizado(faltasSemestre: number): boolean {
  return faltasSemestre >= LIMITE_FALTAS_PENALIDADE;
}

export function podeDesinscrever48h(dataHoraPelada: Date, agora: Date = new Date()): boolean {
  const diffMs = dataHoraPelada.getTime() - agora.getTime();
  const minMs = HORAS_MINIMAS_DESINSCRICAO * 60 * 60 * 1000;
  return diffMs >= minMs;
}

export function estaLinkValido(link: LinkConviteDominio, agora: Date = new Date()): {
  valido: boolean;
  motivo?: string;
} {
  if (!link.ativo) {
    return { valido: false, motivo: "Este link de convite foi desativado pelo organizador." };
  }
  if (link.dataExpiracao.getTime() < agora.getTime()) {
    return { valido: false, motivo: "Este link de convite expirou." };
  }
  const limiteEfetivo = link.usoUnico ? 1 : link.limiteUsos;
  if (link.totalUsado >= limiteEfetivo) {
    return { valido: false, motivo: "Este link de convite atingiu o limite máximo de usos." };
  }
  return { valido: true };
}

export function gerarDatasRecorrencia14d(
  diasSemana: DiaSemana[],
  horarioPadrao: string,
  horizonteDias: number = 14,
  referencia: Date = new Date(),
): Date[] {
  const [horasStr, minutosStr] = horarioPadrao.split(":");
  const horas = Number(horasStr);
  const minutos = Number(minutosStr);

  if (
    !Number.isInteger(horas) ||
    !Number.isInteger(minutos) ||
    horas < 0 ||
    horas > 23 ||
    minutos < 0 ||
    minutos > 59
  ) {
    throw new Error("Horário padrão inválido. Use o formato HH:MM.");
  }

  const diasSet = new Set(diasSemana.map((d) => DIA_SEMANA_INDICE[d]));
  const datas: Date[] = [];

  for (let offset = 0; offset <= horizonteDias; offset++) {
    const candidata = new Date(referencia);
    candidata.setDate(referencia.getDate() + offset);
    candidata.setHours(horas, minutos, 0, 0);

    if (diasSet.has(candidata.getDay()) && candidata.getTime() > referencia.getTime()) {
      datas.push(candidata);
    }
  }

  return datas;
}
