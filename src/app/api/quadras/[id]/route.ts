import { NextResponse } from "next/server";
import { z } from "zod";
import { exigirAdmin } from "@/lib/auth";
import { handleApiError } from "@/lib/errors";
import { EsporteQuadraService } from "@/server/cgt/EsporteQuadraService";

const atualizarQuadraSchema = z.object({
  nome: z.string().min(2).max(120).optional(),
  endereco: z.string().min(4).max(200).optional(),
  cidade: z.string().min(2).max(80).optional(),
  valorHora: z.coerce.number().min(0).optional(),
  coberta: z.boolean().optional(),
  esporteIds: z.array(z.string().uuid()).min(1).optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await exigirAdmin();
    const { id } = await context.params;
    const body = atualizarQuadraSchema.parse(await request.json());
    const service = new EsporteQuadraService();
    const quadra = await service.atualizarQuadra(id, body);
    return NextResponse.json({ quadra }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
