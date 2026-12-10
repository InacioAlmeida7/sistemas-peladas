export enum PapelUsuario {
  USUARIO = "USUARIO",
  ADMIN = "ADMIN",
}

export enum StatusPelada {
  ABERTA = "ABERTA",
  EM_ANDAMENTO = "EM_ANDAMENTO",
  CONCLUIDA = "CONCLUIDA",
  CANCELADA = "CANCELADA",
}

export enum StatusPagamento {
  PENDENTE = "PENDENTE",
  PAGO = "PAGO",
  ISENTO = "ISENTO",
}

export enum TipoNotificacao {
  LEMBRETE_PARTIDA = "LEMBRETE_PARTIDA",
  PROMOCAO_FILA = "PROMOCAO_FILA",
  RATEIO_PIX = "RATEIO_PIX",
  PENALIDADE = "PENALIDADE",
}

export enum DiaSemana {
  SEGUNDA = "SEGUNDA",
  TERCA = "TERCA",
  QUARTA = "QUARTA",
  QUINTA = "QUINTA",
  SEXTA = "SEXTA",
  SABADO = "SABADO",
  DOMINGO = "DOMINGO",
}

export const DIA_SEMANA_INDICE: Record<DiaSemana, number> = {
  [DiaSemana.DOMINGO]: 0,
  [DiaSemana.SEGUNDA]: 1,
  [DiaSemana.TERCA]: 2,
  [DiaSemana.QUARTA]: 3,
  [DiaSemana.QUINTA]: 4,
  [DiaSemana.SEXTA]: 5,
  [DiaSemana.SABADO]: 6,
};
