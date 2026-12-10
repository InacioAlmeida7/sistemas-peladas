import { NextResponse } from "next/server";
import { z } from "zod";
import { handleApiError } from "@/lib/errors";
import { ContaService } from "@/server/cgt/ContaService";

const solicitarSchema = z.object({
  acao: z.literal("solicitar").optional().default("solicitar"),
  email: z.string().email("Informe um e-mail válido."),
});

const redefinirSchema = z.object({
  acao: z.literal("redefinir"),
  token: z.string().min(10, "Token inválido."),
  novaSenha: z.string().min(6, "A nova senha deve ter ao menos 6 caracteres."),
});

export async function POST(request: Request) {
  try {
    const raw = await request.json();
    const service = new ContaService();

    if (raw?.acao === "redefinir") {
      const parsed = redefinirSchema.parse(raw);
      const res = await service.redefinirSenha(parsed.token, parsed.novaSenha);
      return NextResponse.json(res, { status: 200 });
    }

    const parsed = solicitarSchema.parse(raw);
    const res = await service.solicitarRecuperacaoSenha(parsed.email);
    return NextResponse.json(res, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
