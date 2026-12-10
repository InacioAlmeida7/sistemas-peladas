import { NextResponse } from "next/server";
import { PrismaService } from "@/server/cgd/PrismaService";

export const dynamic = "force-dynamic";

export async function GET() {
  const prisma = PrismaService.getInstance();
  const dbCheck = await prisma.verificarConexao();

  return NextResponse.json(
    {
      status: "ok",
      service: "sistema-peladas",
      timestamp: new Date().toISOString(),
      database: dbCheck.status,
      message: dbCheck.mensagem ?? "PostgreSQL conectado e operacional.",
    },
    { status: dbCheck.status === "error" ? 503 : 200 },
  );
}
