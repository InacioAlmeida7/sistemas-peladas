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

  const [loginEmail, setLoginEmail] = useState("");
  const [loginSenha, setLoginSenha] = useState("");

  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [idade, setIdade] = useState("20");
  const [cidade, setCidade] = useState("Serra");
  const [endereco, setEndereco] = useState("");
  const [papel, setPapel] = useState<"USUARIO" | "ADMIN">("USUARIO");
  const [chavePixPadrao, setChavePixPadrao] = useState("");
  const [senha, setSenha] = useState("");
  const [aceiteLgpd, setAceiteLgpd] = useState(false);

  const [modalRecuperar, setModalRecuperar] = useState(false);
  const [recEmail, setRecEmail] = useState("");
  const [recToken, setRecToken] = useState("");
  const [recNovaSenha, setRecNovaSenha] = useState("");
  const [recMsg, setRecMsg] = useState<string | null>(null);
  const [recErr, setRecErr] = useState<string | null>(null);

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
      title="Acesso à Liga"
      subtitle="Entre ou crie sua conta de atleta com proteção LGPD"
    >
      <div className="mx-auto max-w-2xl">
        <div className="sheet overflow-hidden">
          <div className="border-b border-[var(--color-rule)] bg-[var(--color-accent-blue)] p-5 text-white">
            <h2 className="font-display text-2xl font-extrabold uppercase">
              Organize suas peladas sem bagunça
            </h2>
            <p className="mt-1 text-sm text-blue-100">
              Vôlei, Futebol Society e Basquete com sorteio equilibrado, fila FIFO e rateio Pix.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Modo de acesso"
            className="grid grid-cols-2 border-b-2 border-[var(--color-rule-2)] bg-[var(--color-paper-2)]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={aba === "entrar"}
              onClick={() => {
                setAba("entrar");
                setErro(null);
              }}
              className={`min-h-12 text-sm font-bold transition-colors ${
                aba === "entrar"
                  ? "bg-white text-[var(--color-accent-blue)] border-b-2 border-b-[var(--color-accent-blue)]"
                  : "text-[var(--color-ink-2)] hover:bg-[var(--color-paper)]"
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
              className={`min-h-12 border-l border-[var(--color-rule)] text-sm font-bold transition-colors ${
                aba === "cadastrar"
                  ? "bg-white text-[var(--color-accent-blue)] border-b-2 border-b-[var(--color-accent-blue)]"
                  : "text-[var(--color-ink-2)] hover:bg-[var(--color-paper)]"
              }`}
            >
              Criar Conta
            </button>
          </div>

          <div className="p-5">
            {erro ? (
              <div
                role="alert"
                className="mb-4 rounded-[6px] border border-[var(--color-danger)] bg-[var(--color-danger-tint)] px-4 py-3 text-sm font-medium text-[var(--color-danger)]"
              >
                {erro}
              </div>
            ) : null}

            {sucesso ? (
              <div
                role="status"
                aria-live="polite"
                className="mb-4 flex items-center gap-2 rounded-[6px] border border-[var(--color-ok)] bg-white px-4 py-3 text-sm font-semibold text-[var(--color-ok)]"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{sucesso}</span>
              </div>
            ) : null}

            {aba === "entrar" ? (
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label htmlFor="login-email" className="block text-sm font-semibold text-[var(--color-ink)]">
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
                    className="input-sport mt-1.5 w-full px-3.5"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <label htmlFor="login-senha" className="block text-sm font-semibold text-[var(--color-ink)]">
                      Senha
                    </label>
                    <button
                      type="button"
                      onClick={() => setModalRecuperar(true)}
                      className="text-xs font-bold text-[var(--color-accent-blue)] hover:underline"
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
                      className="input-sport w-full px-3.5 pr-12"
                    />
                    <button
                      type="button"
                      aria-pressed={mostrarSenha}
                      aria-label={mostrarSenha ? "Ocultar senha" : "Mostrar senha"}
                      onClick={() => setMostrarSenha((prev) => !prev)}
                      className="absolute right-1.5 top-1/2 inline-flex min-h-10 min-w-10 -translate-y-1/2 items-center justify-center rounded-[4px] text-[var(--color-muted)] hover:bg-[var(--color-paper-2)]"
                    >
                      {mostrarSenha ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <button type="submit" disabled={enviando} className="btn-sport btn-mikasa-blue w-full">
                  {enviando ? "Entrando..." : "Entrar na Plataforma"}
                </button>
              </form>
            ) : (
              <form onSubmit={handleCadastro} className="space-y-4">
                <div>
                  <label htmlFor="cad-nome" className="block text-sm font-semibold text-[var(--color-ink)]">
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
                    className="input-sport mt-1.5 w-full px-3.5"
                  />
                </div>

                <div>
                  <label htmlFor="cad-email" className="block text-sm font-semibold text-[var(--color-ink)]">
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
                    className="input-sport mt-1.5 w-full px-3.5"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="cad-idade" className="block text-sm font-semibold text-[var(--color-ink)]">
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
                      className="input-sport font-mono-num mt-1.5 w-full px-3.5"
                    />
                  </div>

                  <div>
                    <label htmlFor="cad-cidade" className="block text-sm font-semibold text-[var(--color-ink)]">
                      Cidade <span aria-hidden="true">*</span>
                    </label>
                    <input
                      id="cad-cidade"
                      name="cidade"
                      type="text"
                      required
                      value={cidade}
                      onChange={(e) => setCidade(e.target.value)}
                      className="input-sport mt-1.5 w-full px-3.5"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="cad-endereco" className="block text-sm font-semibold text-[var(--color-ink)]">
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
                    className="input-sport mt-1.5 w-full px-3.5"
                  />
                </div>

                <fieldset className="space-y-2">
                  <legend className="text-sm font-semibold text-[var(--color-ink)]">
                    Perfil de acesso na plataforma
                  </legend>
                  <div className="grid grid-cols-2 gap-2.5">
                    <label className="flex min-h-12 cursor-pointer items-center gap-2 rounded-[6px] border border-[var(--color-rule)] px-3 py-2 text-sm font-semibold has-[:checked]:border-[var(--color-accent-blue)] has-[:checked]:bg-[var(--color-accent-blue-tint)]">
                      <input
                        type="radio"
                        name="papel"
                        value="USUARIO"
                        checked={papel === "USUARIO"}
                        onChange={() => setPapel("USUARIO")}
                        className="accent-[var(--color-accent-blue)]"
                      />
                      <span>Atleta / Membro</span>
                    </label>
                    <label className="flex min-h-12 cursor-pointer items-center gap-2 rounded-[6px] border border-[var(--color-rule)] px-3 py-2 text-sm font-semibold has-[:checked]:border-[var(--color-accent-blue)] has-[:checked]:bg-[var(--color-accent-blue-tint)]">
                      <input
                        type="radio"
                        name="papel"
                        value="ADMIN"
                        checked={papel === "ADMIN"}
                        onChange={() => setPapel("ADMIN")}
                        className="accent-[var(--color-accent-blue)]"
                      />
                      <span>Organizador</span>
                    </label>
                  </div>
                </fieldset>

                {papel === "ADMIN" ? (
                  <div>
                    <label htmlFor="cad-pix" className="block text-sm font-semibold text-[var(--color-ink)]">
                      Chave Pix padrão (opcional)
                    </label>
                    <input
                      id="cad-pix"
                      name="chavePixPadrao"
                      type="text"
                      value={chavePixPadrao}
                      onChange={(e) => setChavePixPadrao(e.target.value)}
                      placeholder="E-mail, CPF, telefone ou chave aleatória"
                      className="input-sport mt-1.5 w-full px-3.5"
                    />
                  </div>
                ) : null}

                <div>
                  <label htmlFor="cad-senha" className="block text-sm font-semibold text-[var(--color-ink)]">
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
                      className="input-sport w-full px-3.5 pr-12"
                    />
                    <button
                      type="button"
                      aria-pressed={mostrarSenha}
                      aria-label={mostrarSenha ? "Ocultar senha" : "Mostrar senha"}
                      onClick={() => setMostrarSenha((prev) => !prev)}
                      className="absolute right-1.5 top-1/2 inline-flex min-h-10 min-w-10 -translate-y-1/2 items-center justify-center rounded-[4px] text-[var(--color-muted)] hover:bg-[var(--color-paper-2)]"
                    >
                      {mostrarSenha ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div className="rounded-[6px] border border-[var(--color-rule)] bg-[var(--color-paper-2)] p-3.5">
                  <div className="flex items-start gap-2.5">
                    <input
                      id="aceite-lgpd"
                      name="aceiteLgpd"
                      type="checkbox"
                      checked={aceiteLgpd}
                      onChange={(e) => setAceiteLgpd(e.target.checked)}
                      className="mt-1 h-5 w-5 shrink-0 accent-[var(--color-accent-blue)]"
                    />
                    <label htmlFor="aceite-lgpd" className="text-xs leading-relaxed text-[var(--color-ink-2)]">
                      Concordo com a Política de Privacidade (LGPD). Posso exportar meus dados em JSON ou solicitar anonimização da conta a qualquer momento.
                    </label>
                  </div>
                </div>

                <button type="submit" disabled={enviando} className="btn-sport btn-mikasa-blue w-full">
                  <UserPlus className="h-4 w-4" aria-hidden="true" />
                  <span>{enviando ? "Criando conta..." : "Criar Conta"}</span>
                </button>
              </form>
            )}
          </div>

          {/* Rodapé conectado com Convite & LGPD */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--color-rule)] bg-[var(--color-paper-2)] px-5 py-3.5 text-xs">
            <span className="flex items-center gap-1.5 text-[var(--color-ink-2)]">
              <ShieldCheck className="h-4 w-4 text-[var(--color-accent-blue)]" aria-hidden="true" />
              <span>Privacidade LGPD ativa (RN11)</span>
            </span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setModalConvite(true)}
                className="inline-flex items-center gap-1 font-bold text-[var(--color-accent-blue)] hover:underline"
              >
                <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Acessar via convite</span>
              </button>
              <Link href="/" className="font-bold text-[var(--color-ink)] hover:underline">
                Painel principal
              </Link>
            </div>
          </div>
        </div>
      </div>

      <ModalDialog
        open={modalRecuperar}
        onClose={() => setModalRecuperar(false)}
        title="Recuperação de Senha"
        description="Gere um token temporário (15 min) e defina sua nova senha."
      >
        <div className="space-y-4">
          {recErr ? (
            <div role="alert" className="rounded-[6px] border border-[var(--color-danger)] bg-[var(--color-danger-tint)] p-3 text-xs font-medium text-[var(--color-danger)]">
              {recErr}
            </div>
          ) : null}
          {recMsg ? (
            <div role="status" className="rounded-[6px] border border-[var(--color-ok)] bg-white p-3 text-xs font-semibold text-[var(--color-ok)]">
              {recMsg}
            </div>
          ) : null}

          <form onSubmit={handleSolicitarRecuperacao} className="space-y-3">
            <div>
              <label htmlFor="rec-email" className="block text-sm font-semibold text-[var(--color-ink)]">
                Seu e-mail cadastrado
              </label>
              <input
                id="rec-email"
                type="email"
                required
                value={recEmail}
                onChange={(e) => setRecEmail(e.target.value)}
                className="input-sport mt-1 w-full px-3"
              />
            </div>
            <button type="submit" className="btn-sport btn-mikasa-ink w-full">
              <KeyRound className="h-4 w-4" aria-hidden="true" />
              <span>Gerar Token de Recuperação</span>
            </button>
          </form>

          <form onSubmit={handleRedefinirSenha} className="space-y-3 border-t border-[var(--color-rule)] pt-4">
            <div>
              <label htmlFor="rec-token" className="block text-sm font-semibold text-[var(--color-ink)]">
                Token de recuperação
              </label>
              <input
                id="rec-token"
                type="text"
                required
                value={recToken}
                onChange={(e) => setRecToken(e.target.value)}
                className="input-sport font-mono-num mt-1 w-full px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="rec-nova-senha" className="block text-sm font-semibold text-[var(--color-ink)]">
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
                className="input-sport mt-1 w-full px-3"
              />
            </div>
            <button type="submit" className="btn-sport btn-mikasa-blue w-full">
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
            <label htmlFor="codigo-convite" className="block text-sm font-semibold text-[var(--color-ink)]">
              Código ou link do convite
            </label>
            <input
              id="codigo-convite"
              type="text"
              required
              value={codigoConvite}
              onChange={(e) => setCodigoConvite(e.target.value)}
              placeholder="Ex.: a1b2c3d4"
              className="input-sport mt-1.5 w-full px-3.5"
            />
          </div>
          <button type="submit" className="btn-sport btn-mikasa-blue w-full">
            Validar Convite
          </button>
        </form>
      </ModalDialog>
    </AppShell>
  );
}
