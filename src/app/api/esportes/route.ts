import { NextResponse } from "next/server";
import { z } from "zod";
import { exigirAdmin } from "@/lib/auth";
import { handleApiError } from "@/lib/errors";
import { EsporteQuadraService } from "@/server/cgt/EsporteQuadraService";

const criarEsporteSchema = z.object({
  nome: z.string().min(2, "Informe o nome do esporte.").max(60),
  qtdPorEquipe: z.coerce.number().int().min(1).max(30),
  usaPosicoes: z.boolean().default(true),
  posicoes: z
    .array(
      z.object({
        nome: z.string().min(2).max(60),
        sigla: z.string().min(2).max(10),
        descricao: z.string().max(200).optional(),
      }),
    )
    .optional(),
});

export async function GET() {
  try {
    const service = new EsporteQuadraService();
    const esportes = await service.listarEsportes();
    return NextResponse.json({ esportes }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    await exigirAdmin();
    const body = criarEsporteSchema.parse(await request.json());
    const service = new EsporteQuadraService();
    const esporte = await service.cadastrarEsporteComPosicoes(body);
    return NextResponse.json({ esporte }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
