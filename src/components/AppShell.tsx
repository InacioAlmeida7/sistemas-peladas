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
  {
    href: "/",
    label: "Peladas",
    icon: CalendarDays,
    match: (p: string) => p === "/" || p.startsWith("/peladas"),
  },
  {
    href: "/grupos",
    label: "Grupos",
    icon: Users,
    match: (p: string) => p.startsWith("/grupos"),
  },
  {
    href: "/ranking",
    label: "Ranking",
    icon: Trophy,
    match: (p: string) => p.startsWith("/ranking") || p.startsWith("/atletas"),
  },
  {
    href: "/perfil",
    label: "Perfil",
    icon: UserRound,
    match: (p: string) => p.startsWith("/perfil"),
  },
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
      // Silencioso offline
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
    <div className="flex min-h-dvh flex-col bg-[var(--color-paper)]">
      {/* Filete superior bicolor inspirado na Mikasa V200W */}
      <div aria-hidden="true" className="grid h-1 w-full grid-cols-2">
        <div className="bg-[var(--color-accent-blue)]" />
        <div className="bg-[var(--color-accent-yellow)]" />
      </div>

      <header className="border-b-2 border-[var(--color-accent-blue)] bg-[var(--color-ink)] text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                href="/"
                className="font-display text-sm font-extrabold tracking-normal text-[var(--color-accent-yellow)] hover:underline"
              >
                Peladas IFES Serra
              </Link>
              {user?.papel === "ADMIN" ? (
                <span className="inline-flex items-center gap-1 rounded-[4px] bg-[var(--color-accent-yellow)] px-2 py-0.5 text-[11px] font-bold text-[var(--color-ink)]">
                  <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                  <span>Organizador</span>
                </span>
              ) : null}
            </div>
            <h1 className="mt-0.5 truncate font-display text-2xl font-extrabold uppercase tracking-tight text-white sm:text-3xl">
              {title}
            </h1>
            {subtitle ? (
              <p className="mt-0.5 truncate text-xs text-slate-300 sm:text-sm">{subtitle}</p>
            ) : null}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <nav aria-label="Navegação principal" className="hidden items-center gap-1 md:flex">
              {NAV_ITEMS.map((item) => {
                const active = item.match(pathname);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`inline-flex min-h-11 items-center gap-2 rounded-[6px] px-3.5 text-sm font-semibold transition-colors ${
                      active
                        ? "bg-[var(--color-accent-yellow)] text-[var(--color-ink)]"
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
                className="relative inline-flex min-h-11 min-w-11 items-center justify-center rounded-[6px] border border-white/20 bg-white/10 text-white hover:bg-white/20"
              >
                <Bell className="h-5 w-5" aria-hidden="true" />
                {naoLidas > 0 ? (
                  <span className="font-mono-num absolute -right-1 -top-1 inline-flex h-5 min-w-5 items-center justify-center rounded-[4px] bg-[var(--color-accent-yellow)] px-1 text-[11px] font-bold text-[var(--color-ink)]">
                    {naoLidas > 9 ? "9+" : naoLidas}
                  </span>
                ) : null}
              </button>
            ) : (
              <Link
                href="/login"
                className="btn-sport btn-mikasa-yellow px-4 text-sm font-bold"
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
        className="mx-auto w-full max-w-6xl flex-1 px-4 pb-24 pt-5 focus:outline-none sm:px-6 md:pb-10"
      >
        <DbStatusBanner />
        {children}
      </main>

      {/* Rodapé desktop discreto */}
      <footer className="hidden border-t border-[var(--color-rule)] bg-[var(--color-surface)] py-4 text-xs text-[var(--color-muted)] md:block">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6">
          <span className="font-semibold text-[var(--color-ink)]">
            Peladas IFES Serra: Liga Comunitária de Vôlei, Society e Basquete
          </span>
          <span>Súmula digital, fila FIFO e rateio Pix EMV</span>
        </div>
      </footer>

      {/* Navegação inferior mobile-first */}
      <nav
        aria-label="Menu inferior"
        className="fixed inset-x-0 bottom-0 z-40 border-t-2 border-[var(--color-rule-2)] bg-[var(--color-surface)] md:hidden"
      >
        <ul className="mx-auto grid max-w-md grid-cols-4 divide-x divide-[var(--color-rule)]">
          {NAV_ITEMS.map((item) => {
            const active = item.match(pathname);
            const Icon = item.icon;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={`flex min-h-12 flex-col items-center justify-center gap-0.5 px-2 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? "bg-[var(--color-accent-blue)] text-white"
                      : "text-[var(--color-ink-2)] hover:bg-[var(--color-paper-2)]"
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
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
        title="Notificações da Liga"
        description="Lembretes de partida, promoções da fila de espera, cobranças Pix e alertas."
      >
        {notificacoes.length === 0 ? (
          <div className="py-8 text-center">
            <Bell className="mx-auto h-9 w-9 text-[var(--color-muted)]" aria-hidden="true" />
            <p className="mt-3 text-sm font-semibold text-[var(--color-ink)]">
              Nenhuma notificação pendente.
            </p>
            <p className="mt-1 text-xs text-[var(--color-muted)]">
              Você será avisado sobre vagas da fila, rateios Pix e lembretes de 24h.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-[var(--color-rule)] border border-[var(--color-rule)] rounded-[6px]">
            {notificacoes.map((notif) => (
              <li
                key={notif.id}
                className={`p-3.5 ${
                  notif.lida
                    ? "bg-[var(--color-surface)]"
                    : "border-l-4 border-l-[var(--color-accent-blue)] bg-[var(--color-accent-blue-tint)]"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-[var(--color-ink)]">{notif.titulo}</p>
                    <p className="text-xs leading-relaxed text-[var(--color-ink-2)]">
                      {notif.mensagem}
                    </p>
                    <p className="font-mono-num text-[11px] text-[var(--color-muted)]">
                      {new Date(notif.dataEnvio).toLocaleString("pt-BR")}
                    </p>
                  </div>
                  {!notif.lida ? (
                    <button
                      type="button"
                      onClick={() => void marcarComoLida(notif.id)}
                      className="btn-sport btn-mikasa-outline min-h-9 px-2.5 text-xs"
                    >
                      <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Lida</span>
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
