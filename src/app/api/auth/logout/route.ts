import { NextResponse } from "next/server";
import { limparCookieSessao } from "@/lib/auth";
import { handleApiError } from "@/lib/errors";

export async function POST() {
  try {
    await limparCookieSessao();
    return NextResponse.json({ mensagem: "Sessão encerrada com sucesso." }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
