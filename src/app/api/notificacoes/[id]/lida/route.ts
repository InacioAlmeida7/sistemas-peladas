import { NextResponse } from "next/server";
import { exigirAutenticacao } from "@/lib/auth";
import { handleApiError } from "@/lib/errors";
import { NotificacaoService } from "@/server/cgt/NotificacaoService";

export async function PATCH(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const sessao = await exigirAutenticacao();
    const { id } = await context.params;
    const service = new NotificacaoService();
    const resultado = await service.marcarComoLida(id, sessao.sub);
    return NextResponse.json(resultado, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
