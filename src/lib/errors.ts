import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { DatabaseUnconfiguredError } from "@/server/cgd/PrismaService";

export class DomainError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(message: string, status: number = 400, code: string = "DOMAIN_ERROR") {
    super(message);
    this.name = "DomainError";
    this.status = status;
    this.code = code;
  }
}

export function handleApiError(error: unknown) {
  if (error instanceof DatabaseUnconfiguredError) {
    return NextResponse.json(
      { error: error.message, code: "DB_UNCONFIGURED" },
      { status: 503 },
    );
  }

  if (error instanceof DomainError) {
    return NextResponse.json(
      { error: error.message, code: error.code },
      { status: error.status },
    );
  }

  if (error instanceof ZodError) {
    const firstIssue = error.issues[0];
    return NextResponse.json(
      {
        error: firstIssue?.message ?? "Dados inválidos na requisição.",
        code: "VALIDATION_ERROR",
        issues: error.issues,
      },
      { status: 400 },
    );
  }

  const prismaCode =
    typeof error === "object" && error !== null && "code" in error
      ? String((error as { code?: unknown }).code)
      : undefined;

  if (prismaCode === "P2002") {
    return NextResponse.json(
      { error: "Registro duplicado encontrado.", code: "UNIQUE_VIOLATION" },
      { status: 409 },
    );
  }

  if (prismaCode === "P2025") {
    return NextResponse.json(
      { error: "Registro não encontrado.", code: "NOT_FOUND" },
      { status: 404 },
    );
  }

  console.error("[API_ERROR]", error);
  return NextResponse.json(
    { error: "Erro interno no servidor.", code: "INTERNAL_ERROR" },
    { status: 500 },
  );
}
