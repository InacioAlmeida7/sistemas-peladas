import { NextResponse } from "next/server";
import { z } from "zod";
import { exigirAdmin } from "@/lib/auth";
import { handleApiError } from "@/lib/errors";
import { DiaSemana } from "@/server/cdp/enums";
import { GrupoService } from "@/server/cgt/GrupoService";

const recorrenciaSchema = z.object({
  diasSemana: z.array(z.nativeEnum(DiaSemana)).min(1, "Selecione ao menos um dia da semana."),
  horarioPadrao: z.string().regex(/^\d{2}:\d{2}$/, "Use o formato HH:MM."),
  horizonteDias: z.coerce.number().int().min(1).max(60).optional().default(14),
  ativa: z.boolean().default(true),
  quadraId: z.string().uuid("Selecione uma quadra válida."),
  limiteMaximo: z.coerce.number().int().min(2).max(60),
  valorQuadra: z.coerce.number().min(0),
});

export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const sessao = await exigirAdmin();
    const { id } = await context.params;
    const body = recorrenciaSchema.parse(await request.json());
    const service = new GrupoService();
    const resultado = await service.configurarRecorrencia(sessao.sub, id, body);
    return NextResponse.json(resultado, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
