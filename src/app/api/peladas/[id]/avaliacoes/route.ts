import { NextResponse } from "next/server";
import { z } from "zod";
import { exigirAutenticacao } from "@/lib/auth";
import { handleApiError } from "@/lib/errors";
import { AvaliacaoRankingService } from "@/server/cgt/AvaliacaoRankingService";

const avaliacaoSchema = z.object({
  avaliadoId: z.string().uuid("Selecione o atleta avaliado."),
  ataque: z.coerce.number().int().min(1).max(5),
  defesa: z.coerce.number().int().min(1).max(5),
  criacao: z.coerce.number().int().min(1).max(5),
  pontualidade: z.coerce.number().int().min(1).max(5),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const service = new AvaliacaoRankingService();
    const avaliacoes = await service.listarAvaliacoesPelada(id);
    return NextResponse.json({ avaliacoes }, { status: 200 });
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
    const body = avaliacaoSchema.parse(await request.json());

    const service = new AvaliacaoRankingService();
    const resultado = await service.avaliarAtleta(sessao.sub, id, body);
    return NextResponse.json(resultado, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
