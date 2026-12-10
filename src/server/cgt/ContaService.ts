import bcrypt from "bcryptjs";
import { PapelUsuario as PrismaPapel } from "@prisma/client";
import {
  criarTokenRecuperacao,
  criarTokenSessao,
  verificarTokenRecuperacao,
} from "@/lib/auth";
import { DomainError } from "@/lib/errors";
import { PapelUsuario } from "@/server/cdp/enums";
import { PrismaService } from "@/server/cgd/PrismaService";
import { UsuarioRepositorio } from "@/server/cgd/UsuarioRepositorio";

function serializarUsuario(usuario: {
  id: string;
  email: string;
  nome: string;
  idade: number;
  endereco: string;
  cidade: string;
  papel: PrismaPapel;
  chavePixPadrao: string | null;
  faltasSemestre: number;
  penalizado: boolean;
  ativoLgpd: boolean;
  criadoEm: Date;
}) {
  return {
    id: usuario.id,
    email: usuario.email,
    nome: usuario.nome,
    idade: usuario.idade,
    endereco: usuario.endereco,
    cidade: usuario.cidade,
    papel: usuario.papel,
    chavePixPadrao: usuario.chavePixPadrao,
    faltasSemestre: usuario.faltasSemestre,
    penalizado: usuario.penalizado,
    ativoLgpd: usuario.ativoLgpd,
    criadoEm: usuario.criadoEm.toISOString(),
  };
}

export class ContaService {
  private readonly repo = new UsuarioRepositorio();
  private readonly prisma = PrismaService.getInstance();

  async cadastrar(input: {
    nome: string;
    email: string;
    senha: string;
    idade: number;
    endereco: string;
    cidade: string;
    papel?: "USUARIO" | "ADMIN";
    chavePixPadrao?: string;
    aceiteLgpd: boolean;
  }) {
    if (!input.aceiteLgpd) {
      throw new DomainError(
        "É obrigatório aceitar a Política de Privacidade (LGPD) para criar sua conta.",
        400,
        "LGPD_REQUIRED",
      );
    }

    if (input.idade < 12) {
      throw new DomainError(
        "A idade mínima para cadastro na plataforma é 12 anos.",
        400,
        "MIN_AGE",
      );
    }

    const existente = await this.repo.buscarPorEmail(input.email);
    if (existente) {
      throw new DomainError("Já existe uma conta cadastrada com este e-mail.", 409, "EMAIL_EXISTS");
    }

    const senhaHash = await bcrypt.hash(input.senha, 10);
    const papel =
      input.papel === "ADMIN" ? PrismaPapel.ADMIN : PrismaPapel.USUARIO;

    const criado = await this.repo.criar({
      nome: input.nome,
      email: input.email,
      senhaHash,
      idade: input.idade,
      endereco: input.endereco,
      cidade: input.cidade,
      papel,
      chavePixPadrao: input.chavePixPadrao?.trim() || null,
    });

    const token = await criarTokenSessao({
      sub: criado.id,
      email: criado.email,
      nome: criado.nome,
      papel: criado.papel as PapelUsuario,
    });

    return {
      usuario: serializarUsuario(criado),
      token,
    };
  }

  async autenticar(email: string, senha: string) {
    const usuario = await this.repo.buscarPorEmail(email);
    if (!usuario || !usuario.ativoLgpd) {
      throw new DomainError("E-mail ou senha inválidos.", 401, "INVALID_CREDENTIALS");
    }

    const senhaConfere = await bcrypt.compare(senha, usuario.senhaHash);
    if (!senhaConfere) {
      throw new DomainError("E-mail ou senha inválidos.", 401, "INVALID_CREDENTIALS");
    }

    const token = await criarTokenSessao({
      sub: usuario.id,
      email: usuario.email,
      nome: usuario.nome,
      papel: usuario.papel as PapelUsuario,
    });

    return {
      usuario: serializarUsuario(usuario),
      token,
    };
  }

  async solicitarRecuperacaoSenha(email: string) {
    const usuario = await this.repo.buscarPorEmail(email);
    if (!usuario || !usuario.ativoLgpd) {
      return {
        mensagem:
          "Se o e-mail estiver cadastrado, enviaremos as instruções de redefinição.",
      };
    }

    const tokenRecuperacao = await criarTokenRecuperacao(usuario.id, usuario.email);

    return {
      mensagem:
        "Token de recuperação gerado. Utilize-o abaixo para definir uma nova senha (válido por 15 min).",
      tokenDemo: tokenRecuperacao,
    };
  }

  async redefinirSenha(token: string, novaSenha: string) {
    const { usuarioId } = await verificarTokenRecuperacao(token);
    const usuario = await this.repo.buscarPorId(usuarioId);
    if (!usuario || !usuario.ativoLgpd) {
      throw new DomainError("Conta não encontrada ou inativa.", 404, "USER_NOT_FOUND");
    }

    const senhaHash = await bcrypt.hash(novaSenha, 10);
    await this.repo.atualizarSenha(usuario.id, senhaHash);
    return { mensagem: "Senha redefinida com sucesso. Você já pode entrar." };
  }

  async obterPerfil(usuarioId: string) {
    const usuario = await this.repo.buscarPorId(usuarioId);
    if (!usuario || !usuario.ativoLgpd) {
      throw new DomainError("Usuário não encontrado.", 404, "USER_NOT_FOUND");
    }

    const agg = await this.prisma.client.avaliacao.aggregate({
      where: { avaliadoId: usuarioId },
      _avg: { mediaPonderada: true },
    });

    return {
      ...serializarUsuario(usuario),
      mediaGeral: agg._avg.mediaPonderada ? Number(agg._avg.mediaPonderada) : 0,
    };
  }

  async atualizarPerfil(
    usuarioId: string,
    input: {
      nome?: string;
      idade?: number;
      endereco?: string;
      cidade?: string;
      chavePixPadrao?: string | null;
    },
  ) {
    if (input.idade !== undefined && input.idade < 12) {
      throw new DomainError("A idade mínima é 12 anos.", 400, "MIN_AGE");
    }

    const atualizado = await this.repo.atualizarPerfil(usuarioId, {
      ...(input.nome !== undefined ? { nome: input.nome.trim() } : {}),
      ...(input.idade !== undefined ? { idade: input.idade } : {}),
      ...(input.endereco !== undefined ? { endereco: input.endereco.trim() } : {}),
      ...(input.cidade !== undefined ? { cidade: input.cidade.trim() } : {}),
      ...(input.chavePixPadrao !== undefined
        ? { chavePixPadrao: input.chavePixPadrao?.trim() || null }
        : {}),
    });

    return serializarUsuario(atualizado);
  }

  async exportarDadosLGPD(usuarioId: string) {
    const dados = await this.repo.exportarDadosCompletos(usuarioId);
    if (!dados) {
      throw new DomainError("Usuário não encontrado.", 404, "USER_NOT_FOUND");
    }

    return {
      exportadoEm: new Date().toISOString(),
      baseLegal: "LGPD Art. 18 (Portabilidade e Acesso aos Dados)",
      titular: {
        ...dados,
        avaliacoesRecebidas: dados.avaliacoesRecebidas.map((a) => ({
          ...a,
          mediaPonderada: Number(a.mediaPonderada),
        })),
        pagamentos: dados.pagamentos.map((p) => ({
          ...p,
          valorDevido: Number(p.valorDevido),
        })),
      },
    };
  }

  async anonimizarContaLGPD(usuarioId: string) {
    const usuario = await this.repo.buscarPorId(usuarioId);
    if (!usuario || !usuario.ativoLgpd) {
      throw new DomainError("Conta já anonimizada ou inexistente.", 404, "USER_NOT_FOUND");
    }

    await this.repo.anonimizarUsuario(usuarioId);
    return {
      mensagem:
        "Dados pessoais anonimizados conforme LGPD (RNF06). O histórico esportivo agregado foi preservado.",
    };
  }
}
