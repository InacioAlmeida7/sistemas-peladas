import {
  DiaSemana,
  PapelUsuario,
  PrismaClient,
  StatusPagamento,
  StatusPelada,
} from "@prisma/client";
import bcrypt from "bcryptjs";
import { GeradorPayloadPix } from "../src/server/cdp/GeradorPayloadPix";

const prisma = new PrismaClient();

async function main() {
  console.log("Iniciando seed completo do Sistema de Peladas...");

  const volei = await prisma.esporte.upsert({
    where: { nome: "Vôlei" },
    update: { qtdPorEquipe: 6, usaPosicoes: true },
    create: { nome: "Vôlei", qtdPorEquipe: 6, usaPosicoes: true },
  });

  const society = await prisma.esporte.upsert({
    where: { nome: "Futebol Society" },
    update: { qtdPorEquipe: 7, usaPosicoes: true },
    create: { nome: "Futebol Society", qtdPorEquipe: 7, usaPosicoes: true },
  });

  const basquete = await prisma.esporte.upsert({
    where: { nome: "Basquete" },
    update: { qtdPorEquipe: 5, usaPosicoes: false },
    create: { nome: "Basquete", qtdPorEquipe: 5, usaPosicoes: false },
  });

  const posicoesVolei = [
    { nome: "Levantador", sigla: "LEV", descricao: "Organiza a distribuição das jogadas" },
    { nome: "Ponteiro", sigla: "PNT", descricao: "Ataca pelas pontas e apoia a recepção" },
    { nome: "Oposto", sigla: "OPO", descricao: "Principal atacante de saída de rede" },
    { nome: "Central", sigla: "CEN", descricao: "Especialista em bloqueio e bolas rápidas" },
    { nome: "Líbero", sigla: "LIB", descricao: "Especialista defensivo de fundo de quadra" },
  ];

  for (const pos of posicoesVolei) {
    await prisma.posicao.upsert({
      where: { esporteId_sigla: { esporteId: volei.id, sigla: pos.sigla } },
      update: pos,
      create: { ...pos, esporteId: volei.id },
    });
  }

  const posicoesSociety = [
    { nome: "Goleiro", sigla: "GOL", descricao: "Defende a meta" },
    { nome: "Zagueiro", sigla: "ZAG", descricao: "Sustentação defensiva" },
    { nome: "Ala", sigla: "ALA", descricao: "Velocidade e apoio pelos lados" },
    { nome: "Meio-campo", sigla: "MEI", descricao: "Construção e ritmo de jogo" },
    { nome: "Atacante", sigla: "ATA", descricao: "Finalização e presença de área" },
  ];

  for (const pos of posicoesSociety) {
    await prisma.posicao.upsert({
      where: { esporteId_sigla: { esporteId: society.id, sigla: pos.sigla } },
      update: pos,
      create: { ...pos, esporteId: society.id },
    });
  }

  const senhaAdminHash = await bcrypt.hash("Pelada@2026", 10);
  const senhaAtletaHash = await bcrypt.hash("Atleta@2026", 10);

  const admin = await prisma.usuario.upsert({
    where: { email: "admin@ifes.edu.br" },
    update: { nome: "Pedro Groner (Admin)", papel: PapelUsuario.ADMIN },
    create: {
      email: "admin@ifes.edu.br",
      nome: "Pedro Groner (Admin)",
      senhaHash: senhaAdminHash,
      idade: 23,
      endereco: "Rodovia ES-010, Km 6,5 - Manguinhos",
      cidade: "Serra",
      papel: PapelUsuario.ADMIN,
      chavePixPadrao: "pelada.ifes@pix.br",
    },
  });

  const atletasDemo = [
    { email: "inacio.almeida@ifes.edu.br", nome: "Inácio Almeida", idade: 22, cidade: "Serra" },
    { email: "italo.cardoso@ifes.edu.br", nome: "Ítalo Cardoso", idade: 21, cidade: "Vitória" },
    { email: "jose.otavio@ifes.edu.br", nome: "José Otávio", idade: 22, cidade: "Serra" },
    { email: "lucas.ventorim@ifes.edu.br", nome: "Lucas Ventorim", idade: 23, cidade: "Vila Velha" },
    { email: "rafael.costa@ifes.edu.br", nome: "Rafael Costa", idade: 24, cidade: "Vitória" },
    { email: "marcos.silva@ifes.edu.br", nome: "Marcos Silva", idade: 21, cidade: "Serra" },
    { email: "bruno.lima@ifes.edu.br", nome: "Bruno Lima", idade: 25, cidade: "Cariacica" },
  ];

  const usuariosAtletas = [];
  for (const atleta of atletasDemo) {
    const u = await prisma.usuario.upsert({
      where: { email: atleta.email },
      update: {},
      create: {
        ...atleta,
        senhaHash: senhaAtletaHash,
        endereco: "Campus Serra - IFES",
        papel: PapelUsuario.USUARIO,
      },
    });
    usuariosAtletas.push(u);
  }

  let quadraIfes = await prisma.quadra.findFirst({
    where: { nome: "Quadra Poliesportiva IFES Serra" },
  });
  if (!quadraIfes) {
    quadraIfes = await prisma.quadra.create({
      data: {
        nome: "Quadra Poliesportiva IFES Serra",
        endereco: "Av. dos Sabiás, 330 - Morada de Laranjeiras",
        cidade: "Serra",
        valorHora: 180,
        coberta: true,
        esportes: {
          create: [{ esporteId: volei.id }, { esporteId: basquete.id }],
        },
      },
    });
  }

  let quadraLaranjeiras = await prisma.quadra.findFirst({
    where: { nome: "Society Arena Laranjeiras" },
  });
  if (!quadraLaranjeiras) {
    quadraLaranjeiras = await prisma.quadra.create({
      data: {
        nome: "Society Arena Laranjeiras",
        endereco: "Rua das Palmeiras, 410 - Laranjeiras",
        cidade: "Serra",
        valorHora: 240,
        coberta: false,
        esportes: {
          create: [{ esporteId: society.id }],
        },
      },
    });
  }

  let grupoVolei = await prisma.grupoPelada.findFirst({
    where: { nome: "Vôlei IFES Serra" },
  });
  if (!grupoVolei) {
    grupoVolei = await prisma.grupoPelada.create({
      data: {
        nome: "Vôlei IFES Serra",
        descricao: "Pelada semanal com bola oficial Mikasa V200W e sorteio equilibrado por posição.",
        cidade: "Serra",
        adminId: admin.id,
        esporteId: volei.id,
        recorrencia: {
          create: {
            diasSemana: [DiaSemana.QUARTA],
            horarioPadrao: "19:30",
            horizonteDias: 14,
            ativa: true,
            quadraId: quadraIfes.id,
            limiteMaximo: 12,
            valorQuadra: 180,
          },
        },
      },
    });
  }

  let grupoSociety = await prisma.grupoPelada.findFirst({
    where: { nome: "Society Sexta Laranjeiras" },
  });
  if (!grupoSociety) {
    grupoSociety = await prisma.grupoPelada.create({
      data: {
        nome: "Society Sexta Laranjeiras",
        descricao: "Futebol society 7x7 às sextas com controle de presença e rateio Pix.",
        cidade: "Serra",
        adminId: admin.id,
        esporteId: society.id,
      },
    });
  }

  let grupoBasquete = await prisma.grupoPelada.findFirst({
    where: { nome: "Basquete 5x5 IFES" },
  });
  if (!grupoBasquete) {
    grupoBasquete = await prisma.grupoPelada.create({
      data: {
        nome: "Basquete 5x5 IFES",
        descricao: "Rachão de domingo pela manhã na quadra coberta.",
        cidade: "Serra",
        adminId: admin.id,
        esporteId: basquete.id,
      },
    });
  }

  const posVolei = await prisma.posicao.findMany({ where: { esporteId: volei.id } });
  const posBySigla = new Map(posVolei.map((p) => [p.sigla, p.id]));

  const posSociety = await prisma.posicao.findMany({ where: { esporteId: society.id } });
  const socBySigla = new Map(posSociety.map((p) => [p.sigla, p.id]));

  // Peladas abertas para o Vôlei e outros esportes
  const peladasAbertasVolei = await prisma.pelada.count({
    where: { grupoId: grupoVolei.id, status: StatusPelada.ABERTA },
  });
  if (peladasAbertasVolei === 0) {
    const dataProxima = new Date(Date.now() + 72 * 60 * 60 * 1000);
    dataProxima.setHours(19, 30, 0, 0);

    const peladaVolei = await prisma.pelada.create({
      data: {
        grupoId: grupoVolei.id,
        adminId: admin.id,
        quadraId: quadraIfes.id,
        dataHora: dataProxima,
        limiteMaximo: 12,
        status: StatusPelada.ABERTA,
        valorQuadra: 180,
      },
    });

    const inscritosVolei = [
      { usuarioId: usuariosAtletas[0].id, sigla: "LEV" },
      { usuarioId: usuariosAtletas[1].id, sigla: "PNT" },
      { usuarioId: usuariosAtletas[2].id, sigla: "CEN" },
      { usuarioId: usuariosAtletas[3].id, sigla: "OPO" },
      { usuarioId: usuariosAtletas[4].id, sigla: "LEV" },
      { usuarioId: usuariosAtletas[5].id, sigla: "LIB" },
    ];
    for (const ins of inscritosVolei) {
      await prisma.inscricao.upsert({
        where: {
          peladaId_usuarioId: { peladaId: peladaVolei.id, usuarioId: ins.usuarioId },
        },
        update: {},
        create: {
          peladaId: peladaVolei.id,
          usuarioId: ins.usuarioId,
          posicaoId: posBySigla.get(ins.sigla) ?? null,
        },
      });
    }
  }

  const existentesSociety = await prisma.pelada.count({ where: { grupoId: grupoSociety.id } });
  if (existentesSociety === 0) {
    const dataSociety = new Date(Date.now() + 96 * 60 * 60 * 1000);
    dataSociety.setHours(20, 0, 0, 0);

    const peladaSociety = await prisma.pelada.create({
      data: {
        grupoId: grupoSociety.id,
        adminId: admin.id,
        quadraId: quadraLaranjeiras.id,
        dataHora: dataSociety,
        limiteMaximo: 14,
        status: StatusPelada.ABERTA,
        valorQuadra: 240,
      },
    });

    await prisma.inscricao.createMany({
      data: [
        {
          peladaId: peladaSociety.id,
          usuarioId: usuariosAtletas[0].id,
          posicaoId: socBySigla.get("MEI") ?? null,
        },
        {
          peladaId: peladaSociety.id,
          usuarioId: usuariosAtletas[3].id,
          posicaoId: socBySigla.get("ATA") ?? null,
        },
        {
          peladaId: peladaSociety.id,
          usuarioId: usuariosAtletas[6].id,
          posicaoId: socBySigla.get("GOL") ?? null,
        },
      ],
      skipDuplicates: true,
    });
  }

  const existentesBasquete = await prisma.pelada.count({ where: { grupoId: grupoBasquete.id } });
  if (existentesBasquete === 0) {
    const dataBasq = new Date(Date.now() + 120 * 60 * 60 * 1000);
    dataBasq.setHours(9, 30, 0, 0);

    await prisma.pelada.create({
      data: {
        grupoId: grupoBasquete.id,
        adminId: admin.id,
        quadraId: quadraIfes.id,
        dataHora: dataBasq,
        limiteMaximo: 10,
        status: StatusPelada.ABERTA,
        valorQuadra: 160,
      },
    });
  }

  // Rodada histórica CONCLUÍDA com avaliações, votos MVP, equipes e rateio Pix
  const existeConcluida = await prisma.pelada.count({
    where: { grupoId: grupoVolei.id, status: StatusPelada.CONCLUIDA },
  });

  if (existeConcluida === 0) {
    const dataPassada = new Date(Date.now() - 72 * 60 * 60 * 1000);
    dataPassada.setHours(19, 30, 0, 0);

    const concluida = await prisma.pelada.create({
      data: {
        grupoId: grupoVolei.id,
        adminId: admin.id,
        quadraId: quadraIfes.id,
        dataHora: dataPassada,
        limiteMaximo: 12,
        status: StatusPelada.CONCLUIDA,
        presencasConfirmadas: true,
        valorQuadra: 180,
      },
    });

    const participantes = [
      { user: admin, sigla: "PNT" },
      { user: usuariosAtletas[0], sigla: "LEV" },
      { user: usuariosAtletas[1], sigla: "PNT" },
      { user: usuariosAtletas[2], sigla: "CEN" },
      { user: usuariosAtletas[3], sigla: "OPO" },
      { user: usuariosAtletas[4], sigla: "LEV" },
      { user: usuariosAtletas[5], sigla: "LIB" },
      { user: usuariosAtletas[6], sigla: "CEN" },
    ];

    for (const p of participantes) {
      await prisma.inscricao.create({
        data: {
          peladaId: concluida.id,
          usuarioId: p.user.id,
          posicaoId: posBySigla.get(p.sigla) ?? null,
          presente: true,
          statusAtivo: true,
        },
      });
    }

    // Equipes sorteadas
    await prisma.equipe.create({
      data: {
        peladaId: concluida.id,
        nome: "Equipe A (Mikasa Azul)",
        nivelMedio: 4.48,
        jogadores: {
          create: [
            { usuarioId: usuariosAtletas[0].id },
            { usuarioId: usuariosAtletas[1].id },
            { usuarioId: usuariosAtletas[3].id },
            { usuarioId: usuariosAtletas[6].id },
          ],
        },
      },
    });

    await prisma.equipe.create({
      data: {
        peladaId: concluida.id,
        nome: "Equipe B (Mikasa Amarela)",
        nivelMedio: 4.45,
        jogadores: {
          create: [
            { usuarioId: admin.id },
            { usuarioId: usuariosAtletas[2].id },
            { usuarioId: usuariosAtletas[4].id },
            { usuarioId: usuariosAtletas[5].id },
          ],
        },
      },
    });

    // Avaliações pós-jogo (RN15)
    const notasSeed = [
      { avaliado: usuariosAtletas[0].id, avaliador: admin.id, a: 4, d: 5, c: 5, p: 5, m: 4.7 },
      { avaliado: usuariosAtletas[1].id, avaliador: admin.id, a: 5, d: 4, c: 4, p: 5, m: 4.5 },
      { avaliado: usuariosAtletas[2].id, avaliador: usuariosAtletas[0].id, a: 5, d: 5, c: 4, p: 5, m: 4.75 },
      { avaliado: usuariosAtletas[3].id, avaliador: usuariosAtletas[0].id, a: 4, d: 4, c: 4, p: 5, m: 4.2 },
      { avaliado: usuariosAtletas[4].id, avaliador: usuariosAtletas[1].id, a: 4, d: 5, c: 5, p: 4, m: 4.5 },
      { avaliado: usuariosAtletas[5].id, avaliador: usuariosAtletas[1].id, a: 3, d: 5, c: 4, p: 5, m: 4.15 },
      { avaliado: usuariosAtletas[6].id, avaliador: usuariosAtletas[2].id, a: 4, d: 4, c: 4, p: 4, m: 4.0 },
      { avaliado: admin.id, avaliador: usuariosAtletas[0].id, a: 4, d: 4, c: 5, p: 5, m: 4.45 },
    ];

    for (const n of notasSeed) {
      await prisma.avaliacao.create({
        data: {
          peladaId: concluida.id,
          avaliadoId: n.avaliado,
          avaliadorId: n.avaliador,
          ataque: n.a,
          defesa: n.d,
          criacao: n.c,
          pontualidade: n.p,
          mediaPonderada: n.m,
        },
      });
    }

    // Votos MVP (RN17)
    const votosMvpSeed = [
      { votanteId: admin.id, votadoId: usuariosAtletas[2].id },
      { votanteId: usuariosAtletas[0].id, votadoId: usuariosAtletas[2].id },
      { votanteId: usuariosAtletas[1].id, votadoId: usuariosAtletas[0].id },
      { votanteId: usuariosAtletas[2].id, votadoId: usuariosAtletas[0].id },
      { votanteId: usuariosAtletas[3].id, votadoId: usuariosAtletas[2].id },
    ];

    for (const v of votosMvpSeed) {
      await prisma.votoMVP.create({
        data: {
          peladaId: concluida.id,
          votanteId: v.votanteId,
          votadoId: v.votadoId,
        },
      });
    }

    // Rateio Pix concluído
    const valorPorAtleta = 25.71;
    const payloadPix = GeradorPayloadPix.gerarBRCode({
      chavePix: "pelada.ifes@pix.br",
      valor: valorPorAtleta,
      descricao: "Rateio Volei IFES Serra",
      nomeRecebedor: admin.nome,
      cidadeRecebedor: "Serra",
      txid: "PELSEED0001",
    });

    await prisma.rateioFinanceiro.create({
      data: {
        peladaId: concluida.id,
        valorTotal: 180,
        valorPorAtleta,
        chavePix: "pelada.ifes@pix.br",
        payloadPix,
        pagamentos: {
          create: [
            { usuarioId: admin.id, valorDevido: 0, status: StatusPagamento.ISENTO },
            {
              usuarioId: usuariosAtletas[0].id,
              valorDevido: valorPorAtleta,
              status: StatusPagamento.PAGO,
              dataConfirmacao: new Date(),
            },
            {
              usuarioId: usuariosAtletas[1].id,
              valorDevido: valorPorAtleta,
              status: StatusPagamento.PAGO,
              dataConfirmacao: new Date(),
            },
            {
              usuarioId: usuariosAtletas[2].id,
              valorDevido: valorPorAtleta,
              status: StatusPagamento.PAGO,
              dataConfirmacao: new Date(),
            },
            {
              usuarioId: usuariosAtletas[3].id,
              valorDevido: valorPorAtleta,
              status: StatusPagamento.PENDENTE,
            },
            {
              usuarioId: usuariosAtletas[4].id,
              valorDevido: valorPorAtleta,
              status: StatusPagamento.PAGO,
              dataConfirmacao: new Date(),
            },
            {
              usuarioId: usuariosAtletas[5].id,
              valorDevido: valorPorAtleta,
              status: StatusPagamento.PENDENTE,
            },
            {
              usuarioId: usuariosAtletas[6].id,
              valorDevido: valorPorAtleta,
              status: StatusPagamento.PAGO,
              dataConfirmacao: new Date(),
            },
          ],
        },
      },
    });
  }

  console.log("Seed concluído com sucesso.");
}

main()
  .catch((err) => {
    console.error("Erro ao executar seed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
