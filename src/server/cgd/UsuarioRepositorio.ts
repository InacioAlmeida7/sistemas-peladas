import { PapelUsuario, Prisma, Usuario } from "@prisma/client";
import { IRepositorioBase } from "./IRepositorioBase";
import { PrismaService } from "./PrismaService";

export type UsuarioPublico = Omit<Usuario, "senhaHash">;

export interface CriarUsuarioData {
  email: string;
  nome: string;
  senhaHash: string;
  idade: number;
  endereco: string;
  cidade: string;
  papel: PapelUsuario;
  chavePixPadrao?: string | null;
}

export class UsuarioRepositorio implements IRepositorioBase<Usuario, string> {
  private readonly prisma = PrismaService.getInstance();

  async salvar(entidade: Usuario): Promise<Usuario> {
    return this.prisma.client.usuario.upsert({
      where: { id: entidade.id },
      update: {
        nome: entidade.nome,
        idade: entidade.idade,
        endereco: entidade.endereco,
        cidade: entidade.cidade,
        chavePixPadrao: entidade.chavePixPadrao,
        faltasSemestre: entidade.faltasSemestre,
        penalizado: entidade.penalizado,
        ativoLgpd: entidade.ativoLgpd,
      },
      create: entidade,
    });
  }

  async criar(data: CriarUsuarioData): Promise<Usuario> {
    return this.prisma.client.usuario.create({
      data: {
        email: data.email.toLowerCase().trim(),
        nome: data.nome.trim(),
        senhaHash: data.senhaHash,
        idade: data.idade,
        endereco: data.endereco.trim(),
        cidade: data.cidade.trim(),
        papel: data.papel,
        chavePixPadrao: data.chavePixPadrao ?? null,
      },
    });
  }

  async buscarPorId(id: string): Promise<Usuario | null> {
    return this.prisma.client.usuario.findUnique({ where: { id } });
  }

  async buscarPorEmail(email: string): Promise<Usuario | null> {
    return this.prisma.client.usuario.findUnique({
      where: { email: email.toLowerCase().trim() },
    });
  }

  async listarTodos(): Promise<Usuario[]> {
    return this.prisma.client.usuario.findMany({
      where: { ativoLgpd: true },
      orderBy: { nome: "asc" },
    });
  }

  async atualizarPerfil(
    id: string,
    data: Partial<Pick<Usuario, "nome" | "idade" | "endereco" | "cidade" | "chavePixPadrao">>,
  ): Promise<Usuario> {
    return this.prisma.client.usuario.update({
      where: { id },
      data,
    });
  }

  async atualizarSenha(id: string, senhaHash: string): Promise<Usuario> {
    return this.prisma.client.usuario.update({
      where: { id },
      data: { senhaHash },
    });
  }

  async anonimizarUsuario(id: string, tx?: Prisma.TransactionClient): Promise<Usuario> {
    const db = tx ?? this.prisma.client;
    const sufixo = id.slice(0, 8);
    return db.usuario.update({
      where: { id },
      data: {
        nome: "Atleta Anonimizado",
        email: `anon_${sufixo}_${Date.now()}@lgpd.local`,
        endereco: "Removido (LGPD)",
        cidade: "Anonimizado",
        chavePixPadrao: null,
        senhaHash: "LGPD_ANONIMIZADO_SEM_ACESSO",
        ativoLgpd: false,
      },
    });
  }

  async resetarFaltasSemestre(): Promise<number> {
    const res = await this.prisma.client.usuario.updateMany({
      where: { ativoLgpd: true },
      data: { faltasSemestre: 0, penalizado: false },
    });
    return res.count;
  }

  async exportarDadosCompletos(id: string) {
    return this.prisma.client.usuario.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        nome: true,
        idade: true,
        endereco: true,
        cidade: true,
        papel: true,
        chavePixPadrao: true,
        faltasSemestre: true,
        penalizado: true,
        ativoLgpd: true,
        criadoEm: true,
        inscricoes: {
          select: {
            id: true,
            dataInscricao: true,
            presente: true,
            statusAtivo: true,
            pelada: { select: { id: true, dataHora: true, status: true } },
            posicao: { select: { nome: true, sigla: true } },
          },
        },
        avaliacoesRecebidas: {
          select: {
            ataque: true,
            defesa: true,
            criacao: true,
            pontualidade: true,
            mediaPonderada: true,
            dataAvaliacao: true,
          },
        },
        pagamentos: {
          select: {
            valorDevido: true,
            status: true,
            dataConfirmacao: true,
          },
        },
        notificacoes: {
          select: {
            tipo: true,
            titulo: true,
            mensagem: true,
            lida: true,
            dataEnvio: true,
          },
        },
      },
    });
  }

  async excluir(id: string): Promise<void> {
    await this.anonimizarUsuario(id);
  }
}
