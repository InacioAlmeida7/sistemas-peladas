import { NextResponse } from "next/server";
import { z } from "zod";
import { exigirAutenticacao } from "@/lib/auth";
import { handleApiError } from "@/lib/errors";
import { InscricaoService } from "@/server/cgt/InscricaoService";

const inscreverSchema = z.object({
  posicaoId: z.string().uuid().nullable().optional(),
  codigoConvite: z.string().max(64).nullable().optional(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const sessao = await exigirAutenticacao();
    const { id } = await context.params;
    const raw = await request.json().catch(() => ({}));
    const body = inscreverSchema.parse(raw);

    const service = new InscricaoService();
    const resultado = await service.inscreverOuEnfileirar(
      sessao.sub,
      id,
      body.posicaoId,
      body.codigoConvite,
    );

    return NextResponse.json(resultado, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const sessao = await exigirAutenticacao();
    const { id } = await context.params;
    const { searchParams } = new URL(request.url);
    const alvoUsuarioId = searchParams.get("usuarioId") ?? undefined;

    const service = new InscricaoService();
    const resultado = await service.desinscreverEPromoverFila(
      { id: sessao.sub, papel: sessao.papel },
      id,
      alvoUsuarioId,
    );

    return NextResponse.json(resultado, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
