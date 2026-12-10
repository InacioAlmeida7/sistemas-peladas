import { NextResponse } from "next/server";
import { exigirAutenticacao } from "@/lib/auth";
import { handleApiError } from "@/lib/errors";
import { ContaService } from "@/server/cgt/ContaService";

export async function GET() {
  try {
    const sessao = await exigirAutenticacao();
    const service = new ContaService();
    const payload = await service.exportarDadosLGPD(sessao.sub);

    return new NextResponse(JSON.stringify(payload, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="dados-lgpd-${sessao.sub.slice(0, 8)}.json"`,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
