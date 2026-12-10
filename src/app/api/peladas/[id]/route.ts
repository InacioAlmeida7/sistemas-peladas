import { NextResponse } from "next/server";
import { StatusPelada } from "@prisma/client";
import { z } from "zod";
import { exigirAdmin } from "@/lib/auth";
import { handleApiError } from "@/lib/errors";
import { PeladaService } from "@/server/cgt/PeladaService";

const atualizarStatusSchema = z.object({
  status: z.nativeEnum(StatusPelada),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const service = new PeladaService();
    const pelada = await service.obterDetalhesPelada(id);
    return NextResponse.json({ pelada }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const sessao = await exigirAdmin();
    const { id } = await context.params;
    const body = atualizarStatusSchema.parse(await request.json());
    const service = new PeladaService();
    const pelada = await service.alterarStatusPelada(sessao.sub, id, body.status);
    return NextResponse.json({ pelada }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
