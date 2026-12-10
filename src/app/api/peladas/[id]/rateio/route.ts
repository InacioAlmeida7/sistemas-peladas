import { NextResponse } from "next/server";
import { z } from "zod";
import { exigirAdmin } from "@/lib/auth";
import { handleApiError } from "@/lib/errors";
import { FinanceiroService } from "@/server/cgt/FinanceiroService";

const rateioSchema = z.object({
  valorTotal: z.coerce.number().min(0).optional(),
  chavePix: z.string().min(3, "Informe uma chave Pix válida.").max(100),
  isentosIds: z.array(z.string().uuid()).optional().default([]),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const service = new FinanceiroService();
    const resultado = await service.obterPixPelada(id);
    return NextResponse.json(resultado, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const sessao = await exigirAdmin();
    const { id } = await context.params;
    const body = rateioSchema.parse(await request.json());

    const service = new FinanceiroService();
    const resultado = await service.criarOuAtualizarRateio(sessao.sub, id, body);
    return NextResponse.json(resultado, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
