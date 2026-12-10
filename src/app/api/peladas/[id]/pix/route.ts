import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/errors";
import { FinanceiroService } from "@/server/cgt/FinanceiroService";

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
