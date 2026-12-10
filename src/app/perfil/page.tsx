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
        <div className="space-y-4">
          <div className="h-24 animate-pulse rounded-2xl bg-slate-200" />
          <div className="h-64 animate-pulse rounded-2xl bg-slate-200" />
        </div>
      </AppShell>
    );
  }

  if (!user) {
    return (
      <AppShell title="Meu Perfil & LGPD" subtitle="Dados pessoais, penalidades e privacidade">
        <div className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-xs">
          <ShieldCheck className="mx-auto h-10 w-10 text-emerald-600" aria-hidden="true" />
          <h2 className="mt-3 font-display text-lg font-bold text-slate-900">
            Faça login para acessar seu perfil
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Consulte suas faltas no semestre, exporte dados LGPD ou atualize sua chave Pix.
          </p>
          <Link
            href="/login"
            className="mt-5 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700"
          >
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
      subtitle={`${user.nome} • ${user.email}`}
      headerAction={
        <button
          type="button"
          onClick={() => void handleSair()}
          aria-label="Sair da plataforma"
          className="inline-flex min-h-12 items-center gap-1.5 rounded-xl bg-white/10 px-3 text-xs font-semibold text-white hover:bg-white/20"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">Sair</span>
        </button>
      }
    >
      <div className="space-y-5">
        {/* Card de Status no Semestre (RN03) */}
        <section
          className={`rounded-2xl border p-4 shadow-xs ${
            user.penalizado
              ? "border-rose-200 bg-rose-50"
              : "border-emerald-200 bg-emerald-50"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                {user.penalizado ? (
                  <ShieldAlert className="h-5 w-5 text-rose-600" aria-hidden="true" />
                ) : (
                  <ShieldCheck className="h-5 w-5 text-emerald-600" aria-hidden="true" />
                )}
                <h2 className="font-display text-base font-bold text-slate-900">
                  {user.penalizado
                    ? "Status no Semestre: PENALIZADO (Inscrições Bloqueadas)"
                    : "Status no Semestre: APTO A JOGAR"}
                </h2>
              </div>
              <p className="font-mono-num text-xs text-slate-700">
                Faltas acumuladas: {user.faltasSemestre} / 2 • Média geral:{" "}
                {user.mediaGeral ? user.mediaGeral.toFixed(1) : "Sem avaliações"} • Papel:{" "}
                {user.papel}
              </p>
            </div>
            <StatusBadge tone={user.penalizado ? "rose" : "emerald"}>
              {user.penalizado ? "BLOQUEADO (RN03)" : "REGULAR"}
            </StatusBadge>
          </div>
        </section>

        {erro ? (
          <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm font-medium text-rose-900">
            {erro}
          </div>
        ) : null}

        {sucesso ? (
          <div role="status" aria-live="polite" className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm font-medium text-emerald-900">
            {sucesso}
          </div>
        ) : null}

        <div className="grid gap-5 lg:grid-cols-3">
          <form
            onSubmit={handleSalvar}
            className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-2"
          >
            <h2 className="font-display text-lg font-bold text-slate-900">Dados Cadastrais</h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="perf-nome" className="block text-sm font-semibold text-slate-800">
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
                  className="mt-1.5 min-h-12 w-full rounded-xl border border-slate-300 px-3.5 text-base"
                />
              </div>

              <div>
                <label htmlFor="perf-idade" className="block text-sm font-semibold text-slate-800">
                  Idade
                </label>
                <input
                  id="perf-idade"
                  type="text"
                  inputMode="numeric"
                  required
                  value={idade}
                  onChange={(e) => setIdade(e.target.value.replace(/\D/g, ""))}
                  className="font-mono-num mt-1.5 min-h-12 w-full rounded-xl border border-slate-300 px-3.5 text-base"
                />
              </div>

              <div>
                <label htmlFor="perf-cidade" className="block text-sm font-semibold text-slate-800">
                  Cidade
                </label>
                <input
                  id="perf-cidade"
                  type="text"
                  required
                  value={cidade}
                  onChange={(e) => setCidade(e.target.value)}
                  className="mt-1.5 min-h-12 w-full rounded-xl border border-slate-300 px-3.5 text-base"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="perf-endereco" className="block text-sm font-semibold text-slate-800">
                  Endereço
                </label>
                <input
                  id="perf-endereco"
                  type="text"
                  required
                  autoComplete="street-address"
                  value={endereco}
                  onChange={(e) => setEndereco(e.target.value)}
                  className="mt-1.5 min-h-12 w-full rounded-xl border border-slate-300 px-3.5 text-base"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="perf-pix" className="block text-sm font-semibold text-slate-800">
                  Chave Pix padrão (para organizadores)
                </label>
                <input
                  id="perf-pix"
                  type="text"
                  value={chavePixPadrao}
                  onChange={(e) => setChavePixPadrao(e.target.value)}
                  placeholder="E-mail, telefone, CPF ou chave aleatória"
                  className="mt-1.5 min-h-12 w-full rounded-xl border border-slate-300 px-3.5 text-base"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={salvando}
              className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60 sm:w-auto sm:px-6"
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              <span>{salvando ? "Salvando..." : "Salvar Alterações"}</span>
            </button>
          </form>

          {/* Painel LGPD */}
          <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                Privacidade &amp; LGPD
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Em conformidade com o RNF06, você pode exportar todo o seu histórico em JSON ou solicitar a anonimização irreversível dos seus dados pessoais.
              </p>
            </div>

            <a
              href="/api/usuarios/me/exportar"
              download
              className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-4 text-sm font-semibold text-slate-800 transition hover:bg-slate-100"
            >
              <Download className="h-4 w-4 text-blue-600" aria-hidden="true" />
              <span>Exportar Meus Dados (JSON)</span>
            </a>

            <button
              type="button"
              onClick={() => setModalExcluir(true)}
              className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 text-sm font-semibold text-rose-700 transition hover:bg-rose-100"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              <span>Excluir / Anonimizar Conta</span>
            </button>

            <button
              type="button"
              onClick={() => void handleSair()}
              className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white transition hover:bg-slate-800"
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
          <div className="flex items-start gap-3 rounded-xl bg-rose-50 p-3.5 text-sm text-rose-900">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" aria-hidden="true" />
            <p className="text-xs leading-relaxed">
              Seu nome, e-mail, endereço e chave Pix serão sobrescritos por dados anonimizados e sua senha será invalidada, preservando apenas o histórico agregado das partidas (RNF06).
            </p>
          </div>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => setModalExcluir(false)}
              className="min-h-11 rounded-xl border border-slate-300 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={excluindo}
              onClick={() => void handleAnonimizarConta()}
              className="min-h-11 rounded-xl bg-rose-600 px-4 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
            >
              {excluindo ? "Anonimizando..." : "Confirmar Anonimização"}
            </button>
          </div>
        </div>
      </ModalDialog>
    </AppShell>
  );
}
