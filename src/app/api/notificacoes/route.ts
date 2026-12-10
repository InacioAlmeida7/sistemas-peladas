import { NextResponse } from "next/server";
import { exigirAutenticacao } from "@/lib/auth";
import { handleApiError } from "@/lib/errors";
import { NotificacaoService } from "@/server/cgt/NotificacaoService";

export async function GET() {
  try {
    const sessao = await exigirAutenticacao();
    const service = new NotificacaoService();
    const resultado = await service.listarDoUsuario(sessao.sub);
    return NextResponse.json(resultado, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
