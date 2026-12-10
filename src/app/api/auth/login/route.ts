import { NextResponse } from "next/server";
import { z } from "zod";
import { definirCookieSessao } from "@/lib/auth";
import { handleApiError } from "@/lib/errors";
import { ContaService } from "@/server/cgt/ContaService";

const loginSchema = z.object({
  email: z.string().email("Informe um e-mail válido."),
  senha: z.string().min(6, "A senha deve ter ao menos 6 caracteres."),
});

export async function POST(request: Request) {
  try {
    const body = loginSchema.parse(await request.json());
    const service = new ContaService();
    const { usuario, token } = await service.autenticar(body.email, body.senha);
    await definirCookieSessao(token);
    return NextResponse.json({ usuario }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
