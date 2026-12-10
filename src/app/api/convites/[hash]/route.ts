import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/errors";
import { PeladaService } from "@/server/cgt/PeladaService";

export async function GET(
  _request: Request,
  context: { params: Promise<{ hash: string }> },
) {
  try {
    const { hash } = await context.params;
    const service = new PeladaService();
    const resultado = await service.validarLinkConvite(hash);
    return NextResponse.json(resultado, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
