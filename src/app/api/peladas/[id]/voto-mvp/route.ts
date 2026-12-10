import { NextResponse } from "next/server";
import { z } from "zod";
import { exigirAutenticacao, obterUsuarioSessao } from "@/lib/auth";
import { handleApiError } from "@/lib/errors";
import { AvaliacaoRankingService } from "@/server/cgt/AvaliacaoRankingService";

const votoMvpSchema = z.object({
  votadoId: z.string().uuid("Selecione um atleta válido para o MVP."),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const sessao = await obterUsuarioSessao();
    const service = new AvaliacaoRankingService();
    const apuracao = await service.obterApuracaoMVP(id, sessao?.sub);
    return NextResponse.json(apuracao, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const sessao = await exigirAutenticacao();
    const { id } = await context.params;
    const body = votoMvpSchema.parse(await request.json());

    const service = new AvaliacaoRankingService();
    const resultado = await service.votarMVP(sessao.sub, id, body.votadoId);
    return NextResponse.json(resultado, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
