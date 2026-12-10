import { NextResponse } from "next/server";
import { z } from "zod";
import { exigirAdmin } from "@/lib/auth";
import { handleApiError } from "@/lib/errors";
import { GrupoService } from "@/server/cgt/GrupoService";

const criarGrupoSchema = z.object({
  nome: z.string().min(3, "Nome do grupo deve ter ao menos 3 caracteres.").max(120),
  descricao: z.string().min(4, "Descreva brevemente o grupo.").max(1000),
  cidade: z.string().min(2, "Informe a cidade.").max(80),
  esporteId: z.string().uuid("Selecione um esporte válido."),
});

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const esporteId = searchParams.get("esporteId") ?? undefined;
    const cidade = searchParams.get("cidade") ?? undefined;
    const service = new GrupoService();
    const grupos = await service.listarGrupos({ esporteId, cidade });
    return NextResponse.json({ grupos }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const sessao = await exigirAdmin();
    const body = criarGrupoSchema.parse(await request.json());
    const service = new GrupoService();
    const grupo = await service.criarGrupo(sessao.sub, body);
    return NextResponse.json({ grupo }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
