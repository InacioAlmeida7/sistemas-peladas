import { NextResponse } from "next/server";
import { z } from "zod";
import { exigirAdmin } from "@/lib/auth";
import { handleApiError } from "@/lib/errors";
import { EsporteQuadraService } from "@/server/cgt/EsporteQuadraService";

const criarPosicaoSchema = z.object({
  nome: z.string().min(2, "Informe o nome da posição.").max(60),
  sigla: z.string().min(2, "Informe a sigla.").max(10),
  descricao: z.string().max(200).optional(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await exigirAdmin();
    const { id } = await context.params;
    const body = criarPosicaoSchema.parse(await request.json());
    const service = new EsporteQuadraService();
    const posicao = await service.adicionarPosicao({ esporteId: id, ...body });
    return NextResponse.json({ posicao }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
