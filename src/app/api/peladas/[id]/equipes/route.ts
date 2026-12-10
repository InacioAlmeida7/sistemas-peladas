import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/errors";
import { PartidaEquipeService } from "@/server/cgt/PartidaEquipeService";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const service = new PartidaEquipeService();
    const equipes = await service.listarEquipes(id);
    return NextResponse.json({ equipes }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
