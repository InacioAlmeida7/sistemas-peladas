import { NextResponse } from "next/server";
import { z } from "zod";
import { exigirAdmin } from "@/lib/auth";
import { handleApiError } from "@/lib/errors";
import { PeladaService } from "@/server/cgt/PeladaService";

const gerarConviteSchema = z.object({
  horasValidade: z.coerce.number().int().min(1).max(720).optional().default(72),
  usoUnico: z.boolean().optional().default(false),
  limiteUsos: z.coerce.number().int().min(1).max(200).optional().default(15),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const sessao = await exigirAdmin();
    const { id } = await context.params;
    const raw = await request.json().catch(() => ({}));
    const body = gerarConviteSchema.parse(raw);
    const service = new PeladaService();
    const link = await service.gerarLinkConvite(sessao.sub, id, body);
    return NextResponse.json({ link }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
