import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/errors";
import { AtletaBuscaService } from "@/server/cgt/AtletaBuscaService";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q") ?? undefined;
    const esporteId = searchParams.get("esporteId") ?? undefined;
    const posicaoId = searchParams.get("posicaoId") ?? undefined;

    const service = new AtletaBuscaService();
    const atletas = await service.buscarAtletas({ q, esporteId, posicaoId });
    return NextResponse.json({ atletas }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
