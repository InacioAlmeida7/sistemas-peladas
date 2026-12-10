import { NextResponse } from "next/server";
import { z } from "zod";
import { exigirAdmin } from "@/lib/auth";
import { handleApiError } from "@/lib/errors";
import { PartidaEquipeService } from "@/server/cgt/PartidaEquipeService";

const sortearSchema = z.object({
  numEquipes: z.coerce.number().int().min(2).max(6).optional(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const sessao = await exigirAdmin();
    const { id } = await context.params;
    const raw = await request.json().catch(() => ({}));
    const body = sortearSchema.parse(raw);

    const service = new PartidaEquipeService();
    const resultado = await service.sortearEquipesEquilibradas(
      sessao.sub,
      id,
      body.numEquipes,
    );
    return NextResponse.json(resultado, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
