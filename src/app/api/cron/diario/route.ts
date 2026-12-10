import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/errors";
import { NotificacaoService } from "@/server/cgt/NotificacaoService";
import { PeladaService } from "@/server/cgt/PeladaService";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const cronSecret = process.env.CRON_SECRET;
    const authHeader = request.headers.get("authorization");

    if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
    }

    const peladaService = new PeladaService();
    const notificacaoService = new NotificacaoService();

    const [recorrencias, lembretes] = await Promise.all([
      peladaService.gerarRecorrencias14d(),
      notificacaoService.enviarLembretes24h(),
    ]);

    return NextResponse.json(
      {
        status: "ok",
        executadoEm: new Date().toISOString(),
        peladasRecorrentesGeradas: recorrencias.geradas,
        lembretes24h: lembretes,
      },
      { status: 200 },
    );
  } catch (error) {
    return handleApiError(error);
  }
}
