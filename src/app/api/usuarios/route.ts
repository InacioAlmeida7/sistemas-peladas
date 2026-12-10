import { NextResponse } from "next/server";
import { z } from "zod";
import { definirCookieSessao } from "@/lib/auth";
import { handleApiError } from "@/lib/errors";
import { ContaService } from "@/server/cgt/ContaService";

const cadastroSchema = z.object({
  nome: z.string().min(2, "Informe seu nome completo."),
  email: z.string().email("Informe um e-mail válido."),
  senha: z.string().min(6, "A senha deve ter ao menos 6 caracteres."),
  idade: z.coerce.number().int().min(12, "A idade mínima é 12 anos.").max(110),
  endereco: z.string().min(4, "Informe seu endereço."),
  cidade: z.string().min(2, "Informe sua cidade."),
  papel: z.enum(["USUARIO", "ADMIN"]).optional().default("USUARIO"),
  chavePixPadrao: z.string().max(100).optional(),
  aceiteLgpd: z.boolean(),
});

export async function POST(request: Request) {
  try {
    const body = cadastroSchema.parse(await request.json());
    const service = new ContaService();
    const { usuario, token } = await service.cadastrar(body);
    await definirCookieSessao(token);
    return NextResponse.json({ usuario }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
