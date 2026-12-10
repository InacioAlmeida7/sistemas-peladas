"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Link2,
  ShieldCheck,
  UserPlus,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/components/AuthProvider";
import { ModalDialog } from "@/components/ModalDialog";

export default function LoginCadastroPage() {
  const router = useRouter();
  const { refreshUser } = useAuth();

  const [aba, setAba] = useState<"entrar" | "cadastrar">("entrar");
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState<string | null>(null);

  // Estado Login
  const [loginEmail, setLoginEmail] = useState("");
  const [loginSenha, setLoginSenha] = useState("");

  // Estado Cadastro
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [idade, setIdade] = useState("20");
  const [cidade, setCidade] = useState("Serra");
  const [endereco, setEndereco] = useState("");
  const [papel, setPapel] = useState<"USUARIO" | "ADMIN">("USUARIO");
  const [chavePixPadrao, setChavePixPadrao] = useState("");
  const [senha, setSenha] = useState("");
  const [aceiteLgpd, setAceiteLgpd] = useState(false);

  // Estado Recuperação de Senha
  const [modalRecuperar, setModalRecuperar] = useState(false);
  const [recEmail, setRecEmail] = useState("");
  const [recToken, setRecToken] = useState("");
  const [recNovaSenha, setRecNovaSenha] = useState("");
  const [recMsg, setRecMsg] = useState<string | null>(null);
  const [recErr, setRecErr] = useState<string | null>(null);

  // Estado Link de Convite
  const [modalConvite, setModalConvite] = useState(false);
  const [codigoConvite, setCodigoConvite] = useState("");

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    setSucesso(null);
    setEnviando(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail, senha: loginSenha }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErro(data.error ?? "Não foi possível entrar.");
        return;
      }
      await refreshUser();
      router.push("/");
    } catch {
      setErro("Erro de conexão ao tentar entrar.");
    } finally {
      setEnviando(false);
    }
  }

  async function handleCadastro(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    setSucesso(null);

    if (!aceiteLgpd) {
      setErro("Marque a caixa de consentimento com a Política de Privacidade (LGPD).");
      return;
    }

    setEnviando(true);
    try {
      const res = await fetch("/api/usuarios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nome,
          email,
          senha,
          idade: Number(idade),
          endereco,
          cidade,
          papel,
          chavePixPadrao: chavePixPadrao.trim() || undefined,
          aceiteLgpd,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErro(data.error ?? "Erro ao criar conta.");
        return;
      }
      await refreshUser();
      router.push("/");
    } catch {
      setErro("Erro de conexão ao criar conta.");
    } finally {
      setEnviando(false);
    }
  }

  async function handleSolicitarRecuperacao(e: FormEvent) {
    e.preventDefault();
    setRecErr(null);
    setRecMsg(null);
    const res = await fetch("/api/auth/recuperar-senha", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ acao: "solicitar", email: recEmail }),
    });
    const data = await res.json();
    if (!res.ok) {
      setRecErr(data.error ?? "Não foi possível gerar o token.");
      return;
    }
    setRecMsg(data.mensagem);
    if (data.tokenDemo) {
      setRecToken(data.tokenDemo);
    }
  }

  async function handleRedefinirSenha(e: FormEvent) {
    e.preventDefault();
    setRecErr(null);
    setRecMsg(null);
    const res = await fetch("/api/auth/recuperar-senha", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ acao: "redefinir", token: recToken, novaSenha: recNovaSenha }),
    });
    const data = await res.json();
    if (!res.ok) {
      setRecErr(data.error ?? "Erro ao redefinir senha.");
      return;
    }
    setSucesso(data.mensagem);
    setModalRecuperar(false);
  }

  function handleIrParaConvite(e: FormEvent) {
    e.preventDefault();
    const codigo = codigoConvite.trim().split("/").pop();
    if (!codigo) return;
    setModalConvite(false);
    router.push(`/convite/${encodeURIComponent(codigo)}`);
  }

  return (
    <AppShell
      title="Sistema de Peladas"
      subtitle="Entre ou crie sua conta com proteção LGPD"
    >
      <div className="mx-auto max-w-md space-y-4">
        <section className="rounded-2xl border border-emerald-200 bg-emerald-50/90 p-4">
          <h2 className="font-display text-base font-bold text-emerald-950">
            Organize suas peladas sem bagunça
          </h2>
          <p className="mt-1 text-sm text-emerald-900">
            Vôlei, Futebol Society, Basquete e mais. Sorteio equilibrado por posição, fila FIFO e rateio Pix.
          </p>
        </section>

        {/* Seletor de Abas */}
        <div
          role="tablist"
          aria-label="Modo de acesso"
          className="grid grid-cols-2 rounded-2xl bg-slate-200/80 p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={aba === "entrar"}
            onClick={() => {
              setAba("entrar");
              setErro(null);
            }}
            className={`min-h-11 rounded-xl text-sm font-semibold transition ${
              aba === "entrar"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Entrar
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={aba === "cadastrar"}
            onClick={() => {
              setAba("cadastrar");
              setErro(null);
            }}
            className={`min-h-11 rounded-xl text-sm font-semibold transition ${
              aba === "cadastrar"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Criar Conta
          </button>
        </div>

        {erro ? (
          <div
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-900"
          >
            {erro}
          </div>
        ) : null}

        {sucesso ? (
          <div
            role="status"
            aria-live="polite"
            className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
            <span>{sucesso}</span>
          </div>
        ) : null}

        {aba === "entrar" ? (
          <form
            onSubmit={handleLogin}
            className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
          >
            <div>
              <label htmlFor="login-email" className="block text-sm font-semibold text-slate-800">
                E-mail
              </label>
              <input
                id="login-email"
                name="email"
                type="email"
                required
                autoComplete="username"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                enterKeyHint="next"
                value={loginEmail}
                onChange={(e) => {
                  setLoginEmail(e.target.value);
                  if (erro) setErro(null);
                }}
                placeholder="voce@ifes.edu.br"
                className="mt-1.5 min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-2 focus:outline-emerald-600/20"
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="login-senha" className="block text-sm font-semibold text-slate-800">
                  Senha
                </label>
                <button
                  type="button"
                  onClick={() => setModalRecuperar(true)}
                  className="text-xs font-semibold text-blue-600 hover:text-blue-700"
                >
                  Esqueci minha senha
                </button>
              </div>
              <div className="relative mt-1.5">
                <input
                  id="login-senha"
                  name="password"
                  type={mostrarSenha ? "text" : "password"}
                  required
                  minLength={6}
                  autoComplete="current-password"
                  enterKeyHint="done"
                  value={loginSenha}
                  onChange={(e) => {
                    setLoginSenha(e.target.value);
                    if (erro) setErro(null);
                  }}
                  className="min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 pr-12 text-base text-slate-900 focus:border-emerald-600 focus:outline-2 focus:outline-emerald-600/20"
                />
                <button
                  type="button"
                  aria-pressed={mostrarSenha}
                  aria-label={mostrarSenha ? "Ocultar senha" : "Mostrar senha"}
                  onClick={() => setMostrarSenha((prev) => !prev)}
                  className="absolute right-1.5 top-1/2 inline-flex min-h-10 min-w-10 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
                >
                  {mostrarSenha ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={enviando}
              className="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-emerald-600 px-4 text-base font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
            >
              {enviando ? "Entrando..." : "Entrar na Plataforma"}
            </button>
          </form>
        ) : (
          <form
            onSubmit={handleCadastro}
            className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
          >
            <div>
              <label htmlFor="cad-nome" className="block text-sm font-semibold text-slate-800">
                Nome completo <span aria-hidden="true">*</span>
              </label>
              <input
                id="cad-nome"
                name="name"
                type="text"
                required
                minLength={2}
                autoComplete="name"
                enterKeyHint="next"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Ex.: Inácio Almeida"
                className="mt-1.5 min-h-12 w-full rounded-xl border border-slate-300 px-3.5 text-base text-slate-900 focus:border-emerald-600 focus:outline-2 focus:outline-emerald-600/20"
              />
            </div>

            <div>
              <label htmlFor="cad-email" className="block text-sm font-semibold text-slate-800">
                E-mail <span aria-hidden="true">*</span>
              </label>
              <input
                id="cad-email"
                name="email"
                type="email"
                required
                autoComplete="username"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                enterKeyHint="next"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="atleta@ifes.edu.br"
                className="mt-1.5 min-h-12 w-full rounded-xl border border-slate-300 px-3.5 text-base text-slate-900 focus:border-emerald-600 focus:outline-2 focus:outline-emerald-600/20"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="cad-idade" className="block text-sm font-semibold text-slate-800">
                  Idade (min. 12) <span aria-hidden="true">*</span>
                </label>
                <input
                  id="cad-idade"
                  name="idade"
                  type="text"
                  inputMode="numeric"
                  pattern="\d+"
                  required
                  value={idade}
                  onChange={(e) => setIdade(e.target.value.replace(/\D/g, ""))}
                  className="font-mono-num mt-1.5 min-h-12 w-full rounded-xl border border-slate-300 px-3.5 text-base text-slate-900 focus:border-emerald-600 focus:outline-2 focus:outline-emerald-600/20"
                />
              </div>

              <div>
                <label htmlFor="cad-cidade" className="block text-sm font-semibold text-slate-800">
                  Cidade <span aria-hidden="true">*</span>
                </label>
                <input
                  id="cad-cidade"
                  name="cidade"
                  type="text"
                  required
                  value={cidade}
                  onChange={(e) => setCidade(e.target.value)}
                  className="mt-1.5 min-h-12 w-full rounded-xl border border-slate-300 px-3.5 text-base text-slate-900 focus:border-emerald-600 focus:outline-2 focus:outline-emerald-600/20"
                />
              </div>
            </div>

            <div>
              <label htmlFor="cad-endereco" className="block text-sm font-semibold text-slate-800">
                Endereço <span aria-hidden="true">*</span>
              </label>
              <input
                id="cad-endereco"
                name="address"
                type="text"
                required
                autoComplete="street-address"
                value={endereco}
                onChange={(e) => setEndereco(e.target.value)}
                placeholder="Rua, número e bairro"
                className="mt-1.5 min-h-12 w-full rounded-xl border border-slate-300 px-3.5 text-base text-slate-900 focus:border-emerald-600 focus:outline-2 focus:outline-emerald-600/20"
              />
            </div>

            <fieldset className="space-y-2">
              <legend className="text-sm font-semibold text-slate-800">
                Perfil de acesso na plataforma
              </legend>
              <div className="grid grid-cols-2 gap-2.5">
                <label className="flex min-h-12 cursor-pointer items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium has-[:checked]:border-emerald-600 has-[:checked]:bg-emerald-50">
                  <input
                    type="radio"
                    name="papel"
                    value="USUARIO"
                    checked={papel === "USUARIO"}
                    onChange={() => setPapel("USUARIO")}
                    className="accent-emerald-600"
                  />
                  <span>Atleta / Membro</span>
                </label>
                <label className="flex min-h-12 cursor-pointer items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium has-[:checked]:border-emerald-600 has-[:checked]:bg-emerald-50">
                  <input
                    type="radio"
                    name="papel"
                    value="ADMIN"
                    checked={papel === "ADMIN"}
                    onChange={() => setPapel("ADMIN")}
                    className="accent-emerald-600"
                  />
                  <span>Organizador</span>
                </label>
              </div>
            </fieldset>

            {papel === "ADMIN" ? (
              <div>
                <label htmlFor="cad-pix" className="block text-sm font-semibold text-slate-800">
                  Chave Pix padrão (opcional)
                </label>
                <input
                  id="cad-pix"
                  name="chavePixPadrao"
                  type="text"
                  value={chavePixPadrao}
                  onChange={(e) => setChavePixPadrao(e.target.value)}
                  placeholder="E-mail, CPF, telefone ou chave aleatória"
                  className="mt-1.5 min-h-12 w-full rounded-xl border border-slate-300 px-3.5 text-base text-slate-900 focus:border-emerald-600 focus:outline-2 focus:outline-emerald-600/20"
                />
              </div>
            ) : null}

            <div>
              <label htmlFor="cad-senha" className="block text-sm font-semibold text-slate-800">
                Senha (mín. 6 caracteres) <span aria-hidden="true">*</span>
              </label>
              <div className="relative mt-1.5">
                <input
                  id="cad-senha"
                  name="new-password"
                  type={mostrarSenha ? "text" : "password"}
                  required
                  minLength={6}
                  autoComplete="new-password"
                  enterKeyHint="done"
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  className="min-h-12 w-full rounded-xl border border-slate-300 px-3.5 pr-12 text-base text-slate-900 focus:border-emerald-600 focus:outline-2 focus:outline-emerald-600/20"
                />
                <button
                  type="button"
                  aria-pressed={mostrarSenha}
                  aria-label={mostrarSenha ? "Ocultar senha" : "Mostrar senha"}
                  onClick={() => setMostrarSenha((prev) => !prev)}
                  className="absolute right-1.5 top-1/2 inline-flex min-h-10 min-w-10 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
                >
                  {mostrarSenha ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <div className="flex items-start gap-2.5">
                <input
                  id="aceite-lgpd"
                  name="aceiteLgpd"
                  type="checkbox"
                  checked={aceiteLgpd}
                  onChange={(e) => setAceiteLgpd(e.target.checked)}
                  className="mt-1 h-5 w-5 shrink-0 accent-emerald-600"
                />
                <label htmlFor="aceite-lgpd" className="text-xs leading-relaxed text-slate-700">
                  Concordo com a Política de Privacidade (LGPD). Posso exportar meus dados em JSON ou solicitar anonimização da conta a qualquer momento.
                </label>
              </div>
            </div>

            <button
              type="submit"
              disabled={enviando}
              className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-base font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
            >
              <UserPlus className="h-4 w-4" aria-hidden="true" />
              <span>{enviando ? "Criando conta..." : "Criar Conta"}</span>
            </button>
          </form>
        )}

        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
            <div className="space-y-1 text-xs text-slate-600">
              <p className="font-semibold text-slate-800">Privacidade e Acesso por Convite</p>
              <p>
                Seu e-mail e endereço nunca são exibidos na busca pública de atletas (RN11).
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setModalConvite(true)}
            className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-4 text-sm font-semibold text-slate-800 transition hover:bg-slate-100"
          >
            <Link2 className="h-4 w-4 text-blue-600" aria-hidden="true" />
            <span>Acessar via Link de Convite</span>
          </button>
          <p className="mt-2 text-center text-xs text-slate-500">
            Ou explore as peladas abertas direto no{" "}
            <Link href="/" className="font-semibold text-emerald-700 underline">
              painel principal
            </Link>
            .
          </p>
        </section>
      </div>

      <ModalDialog
        open={modalRecuperar}
        onClose={() => setModalRecuperar(false)}
        title="Recuperação de Senha"
        description="Gere um token temporário (15 min) e defina sua nova senha."
      >
        <div className="space-y-4">
          {recErr ? (
            <div role="alert" className="rounded-xl bg-rose-50 p-3 text-xs font-medium text-rose-800">
              {recErr}
            </div>
          ) : null}
          {recMsg ? (
            <div role="status" className="rounded-xl bg-emerald-50 p-3 text-xs font-medium text-emerald-900">
              {recMsg}
            </div>
          ) : null}

          <form onSubmit={handleSolicitarRecuperacao} className="space-y-3">
            <div>
              <label htmlFor="rec-email" className="block text-sm font-semibold text-slate-800">
                Seu e-mail cadastrado
              </label>
              <input
                id="rec-email"
                type="email"
                required
                value={recEmail}
                onChange={(e) => setRecEmail(e.target.value)}
                className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-base"
              />
            </div>
            <button
              type="submit"
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white hover:bg-slate-800"
            >
              <KeyRound className="h-4 w-4" aria-hidden="true" />
              <span>Gerar Token de Recuperação</span>
            </button>
          </form>

          <form onSubmit={handleRedefinirSenha} className="space-y-3 border-t border-slate-200 pt-4">
            <div>
              <label htmlFor="rec-token" className="block text-sm font-semibold text-slate-800">
                Token de recuperação
              </label>
              <input
                id="rec-token"
                type="text"
                required
                value={recToken}
                onChange={(e) => setRecToken(e.target.value)}
                className="font-mono-num mt-1 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="rec-nova-senha" className="block text-sm font-semibold text-slate-800">
                Nova senha
              </label>
              <input
                id="rec-nova-senha"
                type="password"
                required
                minLength={6}
                autoComplete="new-password"
                value={recNovaSenha}
                onChange={(e) => setRecNovaSenha(e.target.value)}
                className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-base"
              />
            </div>
            <button
              type="submit"
              className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              Confirmar Nova Senha
            </button>
          </form>
        </div>
      </ModalDialog>

      <ModalDialog
        open={modalConvite}
        onClose={() => setModalConvite(false)}
        title="Entrar via Link de Convite"
        description="Cole o código do convite ou a URL completa compartilhada pelo organizador."
      >
        <form onSubmit={handleIrParaConvite} className="space-y-4">
          <div>
            <label htmlFor="codigo-convite" className="block text-sm font-semibold text-slate-800">
              Código ou link do convite
            </label>
            <input
              id="codigo-convite"
              type="text"
              required
              value={codigoConvite}
              onChange={(e) => setCodigoConvite(e.target.value)}
              placeholder="Ex.: a1b2c3d4"
              className="mt-1.5 min-h-12 w-full rounded-xl border border-slate-300 px-3.5 text-base"
            />
          </div>
          <button
            type="submit"
            className="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white hover:bg-blue-700"
          >
            Validar Convite
          </button>
        </form>
      </ModalDialog>
    </AppShell>
  );
}
