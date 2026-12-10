"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { AppShell } from "@/components/AppShell";

export default function LoginPlaceholderPage() {
  return (
    <AppShell title="Acesso à Plataforma" subtitle="Autenticação e cadastro LGPD">
      <div className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <h2 className="font-display text-lg font-bold text-slate-900">
          TelaLoginCadastro
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          Base inicial configurada. A tela completa de login, cadastro e recuperação de senha será ativada na Etapa 1.
        </p>
        <Link
          href="/"
          className="mt-5 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white transition hover:bg-emerald-700"
        >
          <span>Voltar ao painel</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </AppShell>
  );
}
