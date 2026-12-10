import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { DomainError } from "./errors";
import { PapelUsuario } from "@/server/cdp/enums";

export const SESSION_COOKIE_NAME = "peladas_session";

export interface SessionPayload {
  sub: string;
  email: string;
  nome: string;
  papel: PapelUsuario;
}

function getJwtSecret(): Uint8Array {
  const secret =
    process.env.JWT_SECRET && process.env.JWT_SECRET.trim().length >= 16
      ? process.env.JWT_SECRET
      : "dev-insecure-jwt-secret-change-in-production-2026";
  return new TextEncoder().encode(secret);
}

export async function criarTokenSessao(payload: SessionPayload): Promise<string> {
  return new SignJWT({
    email: payload.email,
    nome: payload.nome,
    papel: payload.papel,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getJwtSecret());
}

export async function criarTokenRecuperacao(usuarioId: string, email: string): Promise<string> {
  return new SignJWT({ email, purpose: "password-reset" })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(usuarioId)
    .setIssuedAt()
    .setExpirationTime("15m")
    .sign(getJwtSecret());
}

export async function verificarTokenRecuperacao(
  token: string,
): Promise<{ usuarioId: string; email: string }> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    if (payload.purpose !== "password-reset" || !payload.sub || !payload.email) {
      throw new DomainError("Token de recuperação inválido.", 400, "INVALID_RESET_TOKEN");
    }
    return { usuarioId: payload.sub, email: String(payload.email) };
  } catch (err) {
    if (err instanceof DomainError) throw err;
    throw new DomainError("Token de recuperação expirado ou inválido.", 400, "INVALID_RESET_TOKEN");
  }
}

export async function verificarTokenSessao(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    if (!payload.sub || !payload.email || !payload.papel) {
      return null;
    }

    return {
      sub: payload.sub,
      email: String(payload.email),
      nome: String(payload.nome ?? ""),
      papel: payload.papel as PapelUsuario,
    };
  } catch {
    return null;
  }
}

export async function definirCookieSessao(token: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function limparCookieSessao(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function obterUsuarioSessao(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return verificarTokenSessao(token);
}

export async function exigirAutenticacao(): Promise<SessionPayload> {
  const sessao = await obterUsuarioSessao();
  if (!sessao) {
    throw new DomainError("Autenticação obrigatória. Faça login para continuar.", 401, "UNAUTHORIZED");
  }
  return sessao;
}

export async function exigirAdmin(): Promise<SessionPayload> {
  const sessao = await exigirAutenticacao();
  if (sessao.papel !== PapelUsuario.ADMIN) {
    throw new DomainError(
      "Acesso restrito a administradores/organizadores.",
      403,
      "FORBIDDEN",
    );
  }
  return sessao;
}
