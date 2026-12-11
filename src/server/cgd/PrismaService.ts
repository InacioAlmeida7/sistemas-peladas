import { Prisma, PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  __prismaClient?: PrismaClient;
};

export class DatabaseUnconfiguredError extends Error {
  constructor() {
    super(
      "Banco de dados PostgreSQL não configurado. Defina DATABASE_URL nas variáveis de ambiente.",
    );
    this.name = "DatabaseUnconfiguredError";
  }
}

export class PrismaService {
  private static instanciaUnica: PrismaService | null = null;
  private prismaClient: PrismaClient | null = null;

  private constructor() {}

  static getInstance(): PrismaService {
    if (!PrismaService.instanciaUnica) {
      PrismaService.instanciaUnica = new PrismaService();
    }
    return PrismaService.instanciaUnica;
  }

  private getRuntimeDatabaseUrl(): string | undefined {
    const candidates = [
      process.env.DATABASE_URL_POOLED,
      process.env.DATABASE_URL,
      process.env.POSTGRES_URL,
    ];
    return candidates.find((url) => Boolean(url && url.trim().length > 0));
  }

  isConfigured(): boolean {
    return Boolean(this.getRuntimeDatabaseUrl());
  }

  get client(): PrismaClient {
    const dbUrl = this.getRuntimeDatabaseUrl();
    if (!dbUrl) {
      throw new DatabaseUnconfiguredError();
    }

    if (!this.prismaClient) {
      if (!globalForPrisma.__prismaClient) {
        globalForPrisma.__prismaClient = new PrismaClient({
          datasources: { db: { url: dbUrl } },
          log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
        });
      }
      this.prismaClient = globalForPrisma.__prismaClient;
    }

    return this.prismaClient;
  }

  async executarTransacao<R>(
    fn: (tx: Prisma.TransactionClient) => Promise<R>,
  ): Promise<R> {
    return this.client.$transaction(fn);
  }

  async verificarConexao(): Promise<{
    status: "ok" | "unconfigured" | "error";
    mensagem?: string;
  }> {
    if (!this.isConfigured()) {
      return {
        status: "unconfigured",
        mensagem: "DATABASE_URL ainda não configurada no ambiente.",
      };
    }

    try {
      await this.client.$queryRaw`SELECT 1`;
      return { status: "ok" };
    } catch (error) {
      return {
        status: "error",
        mensagem: error instanceof Error ? error.message : "Erro ao conectar ao PostgreSQL",
      };
    }
  }
}
