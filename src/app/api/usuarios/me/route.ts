import { NextResponse } from "next/server";
import { z } from "zod";
import { exigirAutenticacao, limparCookieSessao } from "@/lib/auth";
import { handleApiError } from "@/lib/errors";
import { ContaService } from "@/server/cgt/ContaService";

const atualizarPerfilSchema = z.object({
  nome: z.string().min(2, "Nome deve ter ao menos 2 caracteres.").optional(),
  idade: z.coerce.number().int().min(12, "Idade mínima é 12 anos.").max(110).optional(),
  endereco: z.string().min(4, "Informe um endereço válido.").optional(),
  cidade: z.string().min(2, "Informe uma cidade válida.").optional(),
  chavePixPadrao: z.string().max(100).nullable().optional(),
});

export async function GET() {
  try {
    const sessao = await exigirAutenticacao();
    const service = new ContaService();
    const usuario = await service.obterPerfil(sessao.sub);
    return NextResponse.json({ usuario }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const sessao = await exigirAutenticacao();
    const body = atualizarPerfilSchema.parse(await request.json());
    const service = new ContaService();
    const usuario = await service.atualizarPerfil(sessao.sub, body);
    return NextResponse.json({ usuario }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE() {
  try {
    const sessao = await exigirAutenticacao();
    const service = new ContaService();
    const resultado = await service.anonimizarContaLGPD(sessao.sub);
    await limparCookieSessao();
    return NextResponse.json(resultado, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
