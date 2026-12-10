export interface IRepositorioBase<T, ID> {
  salvar(entidade: T): Promise<T>;
  buscarPorId(id: ID): Promise<T | null>;
  listarTodos(): Promise<T[]>;
  excluir(id: ID): Promise<void>;
}
