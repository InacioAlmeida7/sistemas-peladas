import { NextResponse } from "next/server";
import { z } from "zod";
import { exigirAdmin } from "@/lib/auth";
import { handleApiError } from "@/lib/errors";
import { PartidaEquipeService } from "@/server/cgt/PartidaEquipeService";

const presencasSchema = z.object({
  presencas: z
    .array(
      z.object({
        usuarioId: z.string().uuid(),
        presente: z.boolean(),
      }),
    )
    .min(1, "Informe a lista de presença dos atletas."),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const sessao = await exigirAdmin();
    const { id } = await context.params;
    const body = presencasSchema.parse(await request.json());

    const service = new PartidaEquipeService();
    const resultado = await service.registrarChamada(sessao.sub, id, body.presencas);
    return NextResponse.json(resultado, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
