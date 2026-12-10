import { PrismaClient, PapelUsuario, StatusPelada, DiaSemana } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Iniciando seed do Sistema de Peladas...");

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
        descricao: "Pelada semanal da galera do BSI e engenharias com nível intermediário.",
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
        descricao: "Futebol society 7x7 às sextas com sorteio por posição.",
        cidade: "Serra",
        adminId: admin.id,
        esporteId: society.id,
      },
    });
  }

  const existentesVolei = await prisma.pelada.count({ where: { grupoId: grupoVolei.id } });
  if (existentesVolei === 0) {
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

    const posLevantador = await prisma.posicao.findFirst({
      where: { esporteId: volei.id, sigla: "LEV" },
    });
    const posPonteiro = await prisma.posicao.findFirst({
      where: { esporteId: volei.id, sigla: "PNT" },
    });

    if (usuariosAtletas[0] && posLevantador) {
      await prisma.inscricao.create({
        data: {
          peladaId: peladaVolei.id,
          usuarioId: usuariosAtletas[0].id,
          posicaoId: posLevantador.id,
        },
      });
    }
    if (usuariosAtletas[1] && posPonteiro) {
      await prisma.inscricao.create({
        data: {
          peladaId: peladaVolei.id,
          usuarioId: usuariosAtletas[1].id,
          posicaoId: posPonteiro.id,
        },
      });
    }
  }

  const existentesSociety = await prisma.pelada.count({ where: { grupoId: grupoSociety.id } });
  if (existentesSociety === 0) {
    const dataSociety = new Date(Date.now() + 96 * 60 * 60 * 1000);
    dataSociety.setHours(20, 0, 0, 0);

    await prisma.pelada.create({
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
