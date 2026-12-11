"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Download,
  LogIn,
  LogOut,
  Save,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/components/AuthProvider";
import { ModalDialog } from "@/components/ModalDialog";
import { StatusBadge } from "@/components/StatusBadge";

export default function PerfilLgpdPage() {
  const router = useRouter();
  const { user, loading, refreshUser, logout } = useAuth();

  const [nome, setNome] = useState("");
  const [idade, setIdade] = useState("18");
  const [cidade, setCidade] = useState("");
  const [endereco, setEndereco] = useState("");
  const [chavePixPadrao, setChavePixPadrao] = useState("");

  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState<string | null>(null);
  const [modalExcluir, setModalExcluir] = useState(false);
  const [excluindo, setExcluindo] = useState(false);

  useEffect(() => {
    if (user) {
      setNome(user.nome);
      setIdade(String(user.idade));
      setCidade(user.cidade);
      setEndereco(user.endereco);
      setChavePixPadrao(user.chavePixPadrao ?? "");
    }
  }, [user]);

  async function handleSalvar(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    setSucesso(null);
    setSalvando(true);
    try {
      const res = await fetch("/api/usuarios/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nome,
          idade: Number(idade),
          cidade,
          endereco,
          chavePixPadrao: chavePixPadrao.trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErro(data.error ?? "Erro ao atualizar perfil.");
        return;
      }
      await refreshUser();
      setSucesso("Dados atualizados com sucesso.");
    } catch {
      setErro("Erro de conexão ao salvar perfil.");
    } finally {
      setSalvando(false);
    }
  }

  async function handleAnonimizarConta() {
    setExcluindo(true);
    try {
      const res = await fetch("/api/usuarios/me", { method: "DELETE" });
      if (res.ok) {
        await refreshUser();
        setModalExcluir(false);
        router.push("/login");
      }
    } finally {
      setExcluindo(false);
    }
  }

  async function handleSair() {
    await logout();
    router.push("/login");
  }

  if (loading) {
    return (
      <AppShell title="Meu Perfil & LGPD" subtitle="Carregando dados da conta...">
        <div className="h-64 animate-pulse rounded-[6px] bg-[var(--color-paper-2)]" />
      </AppShell>
    );
  }

  if (!user) {
    return (
      <AppShell title="Meu Perfil & LGPD" subtitle="Dados pessoais, penalidades e privacidade">
        <div className="sheet mx-auto max-w-md p-6 text-center">
          <ShieldCheck className="mx-auto h-10 w-10 text-[var(--color-accent-blue)]" aria-hidden="true" />
          <h2 className="mt-3 font-display text-xl font-bold uppercase text-[var(--color-ink)]">
            Faça login para acessar seu perfil
          </h2>
          <p className="mt-1 text-sm text-[var(--color-muted)]">
            Consulte suas faltas no semestre, exporte dados LGPD ou atualize sua chave Pix.
          </p>
          <Link href="/login" className="btn-sport btn-mikasa-blue mt-5 w-full">
            <LogIn className="h-4 w-4" aria-hidden="true" />
            <span>Ir para Login / Cadastro</span>
          </Link>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell
      title="Meu Perfil & LGPD"
      subtitle={`${user.nome} (${user.email})`}
      headerAction={
        <button
          type="button"
          onClick={() => void handleSair()}
          aria-label="Sair da plataforma"
          className="inline-flex min-h-11 items-center gap-1.5 rounded-[6px] border border-white/20 bg-white/10 px-3 text-xs font-semibold text-white hover:bg-white/20"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">Sair</span>
        </button>
      }
    >
      <div className="space-y-4">
        {/* Faixa de Elegibilidade Semestral */}
        <section
          className={`sheet grid divide-y divide-[var(--color-rule)] sm:grid-cols-4 sm:divide-x sm:divide-y-0 ${
            user.penalizado ? "border-l-4 border-l-[var(--color-danger)]" : "border-l-4 border-l-[var(--color-accent-blue)]"
          }`}
        >
          <div className="p-4 sm:col-span-2">
            <div className="flex items-center gap-2">
              {user.penalizado ? (
                <ShieldAlert className="h-5 w-5 text-[var(--color-danger)]" aria-hidden="true" />
              ) : (
                <ShieldCheck className="h-5 w-5 text-[var(--color-ok)]" aria-hidden="true" />
              )}
              <h2 className="font-display text-xl font-extrabold uppercase text-[var(--color-ink)]">
                {user.penalizado ? "Penalizado (Bloqueado)" : "Apto a jogar"}
              </h2>
            </div>
            <p className="mt-1 text-xs text-[var(--color-muted)]">
              Regra semestral RN03: limite de 2 faltas acumuladas
            </p>
          </div>

          <div className="p-4">
            <p className="text-xs font-medium text-[var(--color-muted)]">Faltas no semestre</p>
            <p className="font-figure mt-1 text-3xl font-extrabold text-[var(--color-ink)]">
              {user.faltasSemestre} / 2
            </p>
          </div>

          <div className="p-4">
            <p className="text-xs font-medium text-[var(--color-muted)]">Média geral</p>
            <div className="mt-1 flex items-center justify-between gap-2">
              <p className="font-figure text-3xl font-extrabold text-[var(--color-accent-blue)]">
                {user.mediaGeral ? user.mediaGeral.toFixed(2).replace(".", ",") : "—"}
              </p>
              <StatusBadge tone={user.papel === "ADMIN" ? "yellow" : "blue"}>
                {user.papel}
              </StatusBadge>
            </div>
          </div>
        </section>

        {erro ? (
          <div role="alert" className="rounded-[6px] border border-[var(--color-danger)] bg-[var(--color-danger-tint)] p-3.5 text-sm font-medium text-[var(--color-danger)]">
            {erro}
          </div>
        ) : null}

        {sucesso ? (
          <div role="status" aria-live="polite" className="rounded-[6px] border border-[var(--color-ok)] bg-white p-3.5 text-sm font-semibold text-[var(--color-ok)]">
            {sucesso}
          </div>
        ) : null}

        {/* Planilha Bipartida: Dados Cadastrais + Privacidade LGPD */}
        <div className="sheet grid divide-y divide-[var(--color-rule)] lg:grid-cols-3 lg:divide-x lg:divide-y-0">
          <form onSubmit={handleSalvar} className="space-y-4 p-5 lg:col-span-2">
            <h2 className="border-b border-[var(--color-rule)] pb-2 font-display text-lg font-bold uppercase text-[var(--color-ink)]">
              Dados Cadastrais
            </h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="perf-nome" className="block text-sm font-semibold text-[var(--color-ink)]">
                  Nome completo
                </label>
                <input
                  id="perf-nome"
                  type="text"
                  required
                  minLength={2}
                  autoComplete="name"
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  className="input-sport mt-1.5 w-full px-3.5"
                />
              </div>

              <div>
                <label htmlFor="perf-idade" className="block text-sm font-semibold text-[var(--color-ink)]">
                  Idade
                </label>
                <input
                  id="perf-idade"
                  type="text"
                  inputMode="numeric"
                  required
                  value={idade}
                  onChange={(e) => setIdade(e.target.value.replace(/\D/g, ""))}
                  className="input-sport font-mono-num mt-1.5 w-full px-3.5"
                />
              </div>

              <div>
                <label htmlFor="perf-cidade" className="block text-sm font-semibold text-[var(--color-ink)]">
                  Cidade
                </label>
                <input
                  id="perf-cidade"
                  type="text"
                  required
                  value={cidade}
                  onChange={(e) => setCidade(e.target.value)}
                  className="input-sport mt-1.5 w-full px-3.5"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="perf-endereco" className="block text-sm font-semibold text-[var(--color-ink)]">
                  Endereço
                </label>
                <input
                  id="perf-endereco"
                  type="text"
                  required
                  autoComplete="street-address"
                  value={endereco}
                  onChange={(e) => setEndereco(e.target.value)}
                  className="input-sport mt-1.5 w-full px-3.5"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="perf-pix" className="block text-sm font-semibold text-[var(--color-ink)]">
                  Chave Pix padrão (para organizadores)
                </label>
                <input
                  id="perf-pix"
                  type="text"
                  value={chavePixPadrao}
                  onChange={(e) => setChavePixPadrao(e.target.value)}
                  placeholder="E-mail, telefone, CPF ou chave aleatória"
                  className="input-sport mt-1.5 w-full px-3.5"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={salvando}
              className="btn-sport btn-mikasa-blue w-full sm:w-auto sm:px-6"
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              <span>{salvando ? "Salvando..." : "Salvar Alterações"}</span>
            </button>
          </form>

          <section className="space-y-3 bg-[var(--color-paper-2)] p-5">
            <div className="border-b border-[var(--color-rule)] pb-2">
              <h2 className="font-display text-lg font-bold uppercase text-[var(--color-ink)]">
                Privacidade &amp; LGPD
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[var(--color-muted)]">
                Conforme RNF06, exporte seu histórico em JSON ou solicite anonimização irreversível dos dados pessoais.
              </p>
            </div>

            <a
              href="/api/usuarios/me/exportar"
              download
              className="btn-sport btn-mikasa-outline w-full px-4 text-sm"
            >
              <Download className="h-4 w-4 text-[var(--color-accent-blue)]" aria-hidden="true" />
              <span>Exportar Meus Dados (JSON)</span>
            </a>

            <button
              type="button"
              onClick={() => setModalExcluir(true)}
              className="btn-sport w-full border border-[var(--color-danger)] bg-[var(--color-danger-tint)] px-4 text-sm text-[var(--color-danger)] hover:bg-[var(--color-danger)] hover:text-white"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              <span>Excluir / Anonimizar Conta</span>
            </button>

            <button
              type="button"
              onClick={() => void handleSair()}
              className="btn-sport btn-mikasa-ink w-full px-4 text-sm"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>Encerrar Sessão</span>
            </button>
          </section>
        </div>
      </div>

      <ModalDialog
        open={modalExcluir}
        onClose={() => setModalExcluir(false)}
        title="Confirmar Anonimização LGPD"
        description="Esta ação não pode ser desfeita."
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-[6px] border border-[var(--color-danger)] bg-[var(--color-danger-tint)] p-3.5 text-sm text-[var(--color-ink)]">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-danger)]" aria-hidden="true" />
            <p className="text-xs leading-relaxed">
              Seu nome, e-mail, endereço e chave Pix serão sobrescritos por dados anonimizados e sua senha será invalidada, preservando apenas o histórico agregado das partidas (RNF06).
            </p>
          </div>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => setModalExcluir(false)}
              className="btn-sport btn-mikasa-outline px-4 text-sm"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={excluindo}
              onClick={() => void handleAnonimizarConta()}
              className="btn-sport bg-[var(--color-danger)] px-4 text-sm text-white hover:opacity-90"
            >
              {excluindo ? "Anonimizando..." : "Confirmar Anonimização"}
            </button>
          </div>
        </div>
      </ModalDialog>
    </AppShell>
  );
}
