import { NextResponse } from "next/server";
import { StatusPagamento } from "@prisma/client";
import { z } from "zod";
import { exigirAdmin } from "@/lib/auth";
import { handleApiError } from "@/lib/errors";
import { FinanceiroService } from "@/server/cgt/FinanceiroService";

const confirmarPagamentoSchema = z.object({
  status: z.nativeEnum(StatusPagamento).default(StatusPagamento.PAGO),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const sessao = await exigirAdmin();
    const { id } = await context.params;
    const raw = await request.json().catch(() => ({}));
    const body = confirmarPagamentoSchema.parse(raw);

    const service = new FinanceiroService();
    const pagamento = await service.atualizarStatusPagamento(sessao.sub, id, body.status);
    return NextResponse.json({ pagamento }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
