import { execSync } from "node:child_process";
import { PrismaClient } from "@prisma/client";

async function main() {
  const directUrl = process.env.DATABASE_URL || process.env.POSTGRES_URL;

  if (directUrl && directUrl.trim().length > 0) {
    console.log("[vercel-build] DATABASE_URL detectada. Sincronizando schema PostgreSQL...");
    execSync("npx prisma db push --skip-generate", { stdio: "inherit" });

    const prisma = new PrismaClient({
      datasources: { db: { url: directUrl } },
    });

    try {
      const [qtdEsportes, qtdAvaliacoes] = await Promise.all([
        prisma.esporte.count(),
        prisma.avaliacao.count(),
      ]);

      if (qtdEsportes === 0 || qtdAvaliacoes === 0) {
        console.log("[vercel-build] Populando ou enriquecendo dados iniciais via seed...");
        execSync("npx tsx prisma/seed.ts", { stdio: "inherit" });
      } else {
        console.log(
          `[vercel-build] Seed ignorado (${qtdEsportes} esportes e ${qtdAvaliacoes} avaliações presentes).`,
        );
      }
    } finally {
      await prisma.$disconnect();
    }
  } else {
    console.log("[vercel-build] Sem DATABASE_URL no ambiente; pulando db push e seed.");
  }

  console.log("[vercel-build] Executando next build...");
  execSync("npx next build", { stdio: "inherit" });
}

main().catch((err) => {
  console.error("[vercel-build] Falha no build:", err);
  process.exit(1);
});
