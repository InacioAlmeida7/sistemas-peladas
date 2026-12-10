import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/errors";
import { GrupoService } from "@/server/cgt/GrupoService";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const service = new GrupoService();
    const grupo = await service.obterGrupo(id);
    return NextResponse.json({ grupo }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
