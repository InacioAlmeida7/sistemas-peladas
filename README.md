# Sistema de Peladas

Aplicação web desenvolvida para a disciplina Projeto de Sistemas (BSI, IFES Serra) para organizar partidas de vôlei, futebol society e basquete sem depender de listas manuais em grupos de mensagens.

O sistema está publicado em [sistemas-peladas.vercel.app](https://sistemas-peladas.vercel.app).

## O que o sistema faz

Cada partida pertence a um grupo vinculado a um esporte e a uma quadra. Quando o atleta entra em uma pelada aberta, escolhe a posição em quadra (como levantador ou ponteiro no vôlei, ou goleiro e atacante no society) caso a modalidade exija posições fixas. Se todas as vagas já estiverem ocupadas, o sistema coloca o jogador automaticamente na fila de espera por ordem de chegada (FIFO).

Quando um inscrito sai da lista com pelo menos 48 horas de antecedência, ou quando o organizador remove alguém manualmente, a vaga é transferida em transação única para o primeiro atleta da fila de espera, que recebe uma notificação interna. Jogadores que acumulam duas faltas no mesmo semestre ficam bloqueados para novas inscrições até a virada de período.

No dia do jogo, o organizador faz a chamada de presença. O sorteio das equipes só é liberado depois dessa confirmação, impedindo que atletas ausentes entrem nos times. O balanceamento distribui os jogadores presentes separando posições críticas entre as equipes e equilibrando o nível médio com base nas avaliações anteriores (pesos de 30% para ataque, 25% para defesa, 25% para criação e 20% para pontualidade).

Depois que a partida é encerrada, os atletas presentes avaliam os colegas com notas de 1 a 5 e votam no destaque (MVP) da rodada, sem permissão para votar em si mesmos. Para o acerto financeiro, o organizador informa o valor da quadra, marca eventuais isentos e gera a cobrança Pix no padrão EMV (BR Code com QR Code e código copia e cola), acompanhando quem já pagou.

A plataforma também inclui criação de grupos com recorrência automática no horizonte de 14 dias, links de convite com validade e limite de usos, busca pública de atletas que oculta e-mail e endereço completo, além de exportação dos dados em JSON e anonimização de conta conforme a LGPD.

## Arquitetura do código

O projeto roda em um único repositório Next.js 15, mantendo a separação em três camadas dentro de `src/`:

| Camada | Diretório | Responsabilidade |
| :--- | :--- | :--- |
| Interface com o usuário (CIU) | `src/app/` e `src/components/` | Páginas mobile-first em React 19 e Route Handlers (`/api/**`) com validação Zod e autenticação JWT |
| Gerência de tarefas (CGT) | `src/server/cgt/` | Serviços de aplicação (`ContaService`, `PeladaService`, `InscricaoService`, `PartidaEquipeService`, `FinanceiroService`, entre outros) |
| Domínio do problema (CDP) | `src/server/cdp/` | Regras puras sem acoplamento HTTP, incluindo `BalanceadorEquipes` e `GeradorPayloadPix` |
| Gerência de dados (CGD) | `src/server/cgd/` e `prisma/` | Singleton `PrismaService` e 9 repositórios mapeando as 18 tabelas no PostgreSQL |

## Tecnologias utilizadas

- Next.js 15 (App Router), React 19, TypeScript 5 e Tailwind CSS v4
- PostgreSQL com Prisma ORM (`prisma` e `@prisma/client` v6)
- Autenticação com JWT (`jose`) em cookies `HttpOnly` e hash de senhas com `bcryptjs`
- Validação de entradas com `zod` e geração de QR Code Pix com `qrcode`
- Ícones com `lucide-react`

## Como rodar localmente

Você precisa do Node.js 22 (ou superior) e de uma instância PostgreSQL acessível.

```bash
git clone https://github.com/InacioAlmeida7/sistemas-peladas.git
cd sistemas-peladas
npm install
```

Copie o arquivo de exemplo de variáveis de ambiente e preencha com os dados do seu banco:

```bash
cp .env.example .env.local
```

As variáveis usadas pela aplicação são `DATABASE_URL` (conexão direta com PostgreSQL), `JWT_SECRET` (chave longa para assinatura dos tokens), `CRON_SECRET` (segredo para proteger a rota diária de cron) e `NEXT_PUBLIC_APP_URL` (URL base da aplicação).

Com o `.env.local` configurado, crie as tabelas e popule os dados iniciais:

```bash
npx prisma db push
npm run db:seed
npm run dev
```

A aplicação ficará disponível em `http://localhost:3000`. Para validar lint e build de produção antes de enviar alterações:

```bash
npm run lint
npm run build
```

## Contas de teste do seed

O script [prisma/seed.ts](prisma/seed.ts) cria modalidades (Vôlei, Futebol Society e Basquete), duas quadras, três grupos, uma rodada concluída com notas e rateio Pix, três partidas abertas e os usuários abaixo:

| Nome | E-mail | Senha | Papel |
| :--- | :--- | :--- | :--- |
| Pedro Groner (Admin) | `admin@ifes.edu.br` | `Pelada@2026` | `ADMIN` |
| Inácio Almeida | `inacio.almeida@ifes.edu.br` | `Atleta@2026` | `USUARIO` |
| José Otávio | `jose.otavio@ifes.edu.br` | `Atleta@2026` | `USUARIO` |
| Ítalo Cardoso | `italo.cardoso@ifes.edu.br` | `Atleta@2026` | `USUARIO` |
| Lucas Ventorim | `lucas.ventorim@ifes.edu.br` | `Atleta@2026` | `USUARIO` |
| Rafael Costa | `rafael.costa@ifes.edu.br` | `Atleta@2026` | `USUARIO` |
| Marcos Silva | `marcos.silva@ifes.edu.br` | `Atleta@2026` | `USUARIO` |
| Bruno Lima | `bruno.lima@ifes.edu.br` | `Atleta@2026` | `USUARIO` |

## Deploy e cron na Vercel

O arquivo [vercel.json](vercel.json) agenda uma chamada diária (`0 9 * * *`) para `/api/cron/diario`, responsável por gerar as peladas recorrentes dos próximos 14 dias sem duplicar horários e disparar lembretes para partidas que acontecem nas próximas 24 horas.

Durante o deploy na Vercel, o script [scripts/vercel-build.mjs](scripts/vercel-build.mjs) executa `prisma db push --skip-generate`, verifica se o banco ainda está vazio para rodar o seed inicial caso necessário e conclui com `next build`. Em runtime, o `PrismaService` prioriza `DATABASE_URL_POOLED` para evitar esgotamento de conexões serverless.
