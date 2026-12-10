import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/errors";
import { AvaliacaoRankingService } from "@/server/cgt/AvaliacaoRankingService";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const service = new AvaliacaoRankingService();
    const resultado = await service.obterRankingGrupo(id);
    return NextResponse.json(resultado, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
