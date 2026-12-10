import { NextResponse } from "next/server";
import { z } from "zod";
import { exigirAdmin } from "@/lib/auth";
import { handleApiError } from "@/lib/errors";
import { EsporteQuadraService } from "@/server/cgt/EsporteQuadraService";

const criarQuadraSchema = z.object({
  nome: z.string().min(2, "Informe o nome da quadra.").max(120),
  endereco: z.string().min(4, "Informe o endereço.").max(200),
  cidade: z.string().min(2, "Informe a cidade.").max(80),
  valorHora: z.coerce.number().min(0, "Valor não pode ser negativo."),
  coberta: z.boolean().default(true),
  esporteIds: z.array(z.string().uuid()).min(1, "Selecione ao menos um esporte."),
});

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const cidade = searchParams.get("cidade") ?? undefined;
    const service = new EsporteQuadraService();
    const quadras = await service.listarQuadras(cidade);
    return NextResponse.json({ quadras }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    await exigirAdmin();
    const body = criarQuadraSchema.parse(await request.json());
    const service = new EsporteQuadraService();
    const quadra = await service.cadastrarQuadra(body);
    return NextResponse.json({ quadra }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
