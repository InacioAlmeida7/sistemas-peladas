"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import {
  Bell,
  CalendarDays,
  CheckCheck,
  LogIn,
  ShieldCheck,
  Trophy,
  UserRound,
  Users,
} from "lucide-react";
import { useAuth } from "./AuthProvider";
import { DbStatusBanner } from "./DbStatusBanner";
import { ModalDialog } from "./ModalDialog";

interface NotificacaoItem {
  id: string;
  tipo: string;
  titulo: string;
  mensagem: string;
  lida: boolean;
  dataEnvio: string;
}

interface AppShellProps {
  title: string;
  subtitle?: string;
  headerAction?: ReactNode;
  children: ReactNode;
}

const NAV_ITEMS = [
  { href: "/", label: "Peladas", icon: CalendarDays, match: (p: string) => p === "/" || p.startsWith("/peladas") },
  { href: "/grupos", label: "Grupos", icon: Users, match: (p: string) => p.startsWith("/grupos") },
  {
    href: "/ranking",
    label: "Ranking",
    icon: Trophy,
    match: (p: string) => p.startsWith("/ranking") || p.startsWith("/atletas"),
  },
  { href: "/perfil", label: "Perfil", icon: UserRound, match: (p: string) => p.startsWith("/perfil") },
];

export function AppShell({ title, subtitle, headerAction, children }: AppShellProps) {
  const pathname = usePathname();
  const { user } = useAuth();
  const [notifOpen, setNotifOpen] = useState(false);
  const [notificacoes, setNotificacoes] = useState<NotificacaoItem[]>([]);
  const [naoLidas, setNaoLidas] = useState(0);

  const carregarNotificacoes = useCallback(async () => {
    if (!user) {
      setNotificacoes([]);
      setNaoLidas(0);
      return;
    }
    try {
      const res = await fetch("/api/notificacoes", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setNotificacoes(data.notificacoes ?? []);
        setNaoLidas(data.naoLidas ?? 0);
      }
    } catch {
      // Silencioso durante bootstrap ou offline
    }
  }, [user]);

  useEffect(() => {
    void carregarNotificacoes();
  }, [carregarNotificacoes]);

  async function marcarComoLida(id: string) {
    try {
      const res = await fetch(`/api/notificacoes/${id}/lida`, { method: "PATCH" });
      if (res.ok) {
        setNotificacoes((prev) =>
          prev.map((n) => (n.id === id ? { ...n, lida: true } : n)),
        );
        setNaoLidas((prev) => Math.max(0, prev - 1));
      }
    } catch {
      // ignore
    }
  }

  return (
    <div className="flex min-h-dvh flex-col bg-[#F4F6F9]">
      {/* Header esportivo Slate profundo com padrão sutil de linhas de quadra */}
      <header className="relative overflow-hidden bg-[#0F172A] text-white shadow-sm">
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.07]"
          viewBox="0 0 800 160"
          preserveAspectRatio="none"
        >
          <rect x="24" y="16" width="752" height="128" fill="none" stroke="#10B981" strokeWidth="2" />
          <line x1="400" y1="16" x2="400" y2="144" stroke="#10B981" strokeWidth="2" />
          <circle cx="400" cy="80" r="36" fill="none" stroke="#10B981" strokeWidth="2" />
        </svg>

        <div className="relative mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-400" />
              <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-emerald-300">
                Sistema de Peladas
              </span>
              {user?.papel === "ADMIN" ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300 ring-1 ring-amber-400/30">
                  <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                  Organizador
                </span>
              ) : null}
            </div>
            <h1 className="mt-0.5 truncate font-display text-xl font-bold tracking-tight text-white sm:text-2xl">
              {title}
            </h1>
            {subtitle ? (
              <p className="mt-0.5 truncate text-xs text-slate-300 sm:text-sm">{subtitle}</p>
            ) : null}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {/* Navegação desktop */}
            <nav aria-label="Navegação principal" className="hidden items-center gap-1 md:flex">
              {NAV_ITEMS.map((item) => {
                const active = item.match(pathname);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`inline-flex min-h-11 items-center gap-2 rounded-xl px-3.5 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-emerald-400 ${
                      active
                        ? "bg-emerald-500 text-slate-950 font-semibold shadow-xs"
                        : "text-slate-200 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>

            {user ? (
              <button
                type="button"
                onClick={() => {
                  void carregarNotificacoes();
                  setNotifOpen(true);
                }}
                aria-label={`Notificações${naoLidas > 0 ? ` (${naoLidas} não lidas)` : ""}`}
                className="relative inline-flex min-h-12 min-w-12 items-center justify-center rounded-xl bg-white/10 text-white transition hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-emerald-400"
              >
                <Bell className="h-5 w-5" aria-hidden="true" />
                {naoLidas > 0 ? (
                  <span className="font-mono-num absolute right-1.5 top-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-400 px-1 text-[11px] font-bold text-slate-950">
                    {naoLidas > 9 ? "9+" : naoLidas}
                  </span>
                ) : null}
              </button>
            ) : (
              <Link
                href="/login"
                className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-emerald-500 px-4 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 focus-visible:outline-2 focus-visible:outline-white"
              >
                <LogIn className="h-4 w-4" aria-hidden="true" />
                <span>Entrar</span>
              </Link>
            )}

            {headerAction}
          </div>
        </div>
      </header>

      <main
        id="conteudo-principal"
        tabIndex={-1}
        className="mx-auto w-full max-w-5xl flex-1 px-4 pb-28 pt-5 focus:outline-none sm:px-6 md:pb-10"
      >
        <DbStatusBanner />
        {children}
      </main>

      {/* Barra inferior mobile-first conforme protótipos (alvos >= 48px) */}
      <nav
        aria-label="Menu inferior"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur-md md:hidden"
      >
        <ul className="mx-auto grid max-w-md grid-cols-4 px-2 py-1.5">
          {NAV_ITEMS.map((item) => {
            const active = item.match(pathname);
            const Icon = item.icon;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={`flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl px-2 text-xs font-medium transition focus-visible:outline-2 focus-visible:outline-emerald-600 ${
                    active ? "text-emerald-600 font-semibold" : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  <Icon
                    className={`h-5 w-5 ${active ? "text-emerald-600" : "text-slate-400"}`}
                    aria-hidden="true"
                  />
                  <span>{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <ModalDialog
        open={notifOpen}
        onClose={() => setNotifOpen(false)}
        title="Notificações"
        description="Lembretes de partida, promoções da fila de espera, cobranças Pix e alertas."
      >
        {notificacoes.length === 0 ? (
          <div className="py-8 text-center">
            <Bell className="mx-auto h-9 w-9 text-slate-300" aria-hidden="true" />
            <p className="mt-3 text-sm font-medium text-slate-700">Nenhuma notificação por enquanto.</p>
            <p className="mt-1 text-xs text-slate-500">
              Você será avisado sobre vagas da fila, rateios Pix e lembretes de 24h.
            </p>
          </div>
        ) : (
          <ul className="space-y-2.5">
            {notificacoes.map((notif) => (
              <li
                key={notif.id}
                className={`rounded-xl border p-3.5 transition ${
                  notif.lida
                    ? "border-slate-200 bg-slate-50/70"
                    : "border-emerald-200 bg-emerald-50/50"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-slate-900">{notif.titulo}</p>
                    <p className="text-xs leading-relaxed text-slate-600">{notif.mensagem}</p>
                    <p className="font-mono-num text-[11px] text-slate-400">
                      {new Date(notif.dataEnvio).toLocaleString("pt-BR")}
                    </p>
                  </div>
                  {!notif.lida ? (
                    <button
                      type="button"
                      onClick={() => void marcarComoLida(notif.id)}
                      className="inline-flex min-h-10 shrink-0 items-center gap-1 rounded-lg bg-white px-2.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200 hover:bg-emerald-50"
                    >
                      <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      Lida
                    </button>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </ModalDialog>
    </div>
  );
}
