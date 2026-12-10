import Link from "next/link";
import { CalendarDays, ArrowRight, ShieldCheck, Users, Wallet } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { StatusBadge } from "@/components/StatusBadge";

export default function HomePage() {
  return (
    <AppShell
      title="Minhas Peladas"
      subtitle="Painel rápido de partidas, grupos, vagas e rateio Pix"
    >
      <section className="rounded-2xl border border-emerald-200 bg-emerald-50/80 p-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-800">
              Status no Semestre: APTO A JOGAR
            </p>
            <p className="text-xs text-emerald-900">
              Pronto para entrar em quadra • Limite de 2 faltas semestrais (RN03)
            </p>
          </div>
          <Link
            href="/login"
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white transition hover:bg-emerald-700"
          >
            <span>Entrar ou Criar Conta</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>

      <section className="mt-5 grid gap-4 md:grid-cols-2">
        <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <StatusBadge tone="blue">VÔLEI • RECORRENTE</StatusBadge>
            <StatusBadge tone="emerald">ABERTA</StatusBadge>
          </div>
          <h2 className="mt-3 font-display text-lg font-bold text-slate-900">
            Pelada de Quarta — Quadra IFES Serra
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Organize vagas, posições dinâmicas, fila FIFO e sorteio equilibrado por avaliação.
          </p>
          <div className="mt-4 flex flex-wrap gap-2 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1">
              <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
              Recorrência 14 dias
            </span>
            <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1">
              <Wallet className="h-3.5 w-3.5" aria-hidden="true" />
              Pix EMV + QR Code
            </span>
          </div>
        </article>

        <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <StatusBadge tone="amber">SOCIEDADE &amp; LGPD</StatusBadge>
            <StatusBadge tone="slate">3 CAMADAS</StatusBadge>
          </div>
          <h2 className="mt-3 font-display text-lg font-bold text-slate-900">
            Arquitetura Segura e Transparente
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Exportação e anonimização LGPD preservando histórico esportivo e votação MVP justa.
          </p>
          <div className="mt-4 flex flex-wrap gap-2 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1">
              <Users className="h-3.5 w-3.5" aria-hidden="true" />
              Balanceamento por Posição
            </span>
            <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              JWT HttpOnly + RBAC
            </span>
          </div>
        </article>
      </section>
    </AppShell>
  );
}
