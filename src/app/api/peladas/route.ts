import { NextResponse } from "next/server";
import { StatusPelada } from "@prisma/client";
import { z } from "zod";
import { exigirAdmin } from "@/lib/auth";
import { handleApiError } from "@/lib/errors";
import { PeladaService } from "@/server/cgt/PeladaService";

const agendarPeladaSchema = z.object({
  grupoId: z.string().uuid("Selecione um grupo válido."),
  quadraId: z.string().uuid("Selecione uma quadra válida."),
  dataHora: z.string().min(10, "Informe data e horário válidos."),
  limiteMaximo: z.coerce.number().int().min(2, "Mínimo de 2 atletas.").max(60),
  valorQuadra: z.coerce.number().min(0).optional(),
});

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const esporteId = searchParams.get("esporteId") ?? undefined;
    const grupoId = searchParams.get("grupoId") ?? undefined;
    const statusParam = searchParams.get("status");
    const status =
      statusParam && Object.values(StatusPelada).includes(statusParam as StatusPelada)
        ? (statusParam as StatusPelada)
        : undefined;

    const service = new PeladaService();
    const peladas = await service.listarPeladas({ esporteId, grupoId, status });
    return NextResponse.json({ peladas }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const sessao = await exigirAdmin();
    const body = agendarPeladaSchema.parse(await request.json());
    const service = new PeladaService();
    const pelada = await service.agendarPelada(sessao.sub, body);
    return NextResponse.json({ pelada }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
