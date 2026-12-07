export type CategoriaProduto = 'doce' | 'salgado';
export type StatusPedido = 'pendente' | 'confirmado' | 'concluido' | 'cancelado';

export interface Produto {
  id: number;
  nome: string;
  categoria: CategoriaProduto;
  descricao: string;
  preco: number;
  unidade: string;
  imagem_url: string;
  estoque: number;
  disponivel: boolean;
  criado_em: string;
}

export interface ProdutoFormPayload {
  nome: string;
  categoria: CategoriaProduto;
  descricao: string;
  preco: number;
  unidade: string;
  imagem_url: string;
  estoque: number;
  disponivel: boolean;
}

export interface CartItem {
  produto: Produto;
  quantidade: number;
}

export interface PedidoItem {
  id: number;
  pedido_id?: number;
  produto_id: number | null;
  produto_nome: string;
  unidade: string;
  quantidade: number;
  preco_unitario: number;
  subtotal: number;
}

export interface Pedido {
  id: number;
  cliente_nome: string;
  cliente_telefone: string;
  observacoes: string;
  total_estimado: number;
  status: StatusPedido;
  criado_em: string;
  itens: PedidoItem[];
}

export interface AdminUser {
  id: number;
  email: string;
  nome: string;
}

export interface AuthStatusResponse {
  needsSetup: boolean;
  authenticated: boolean;
  admin: AdminUser | null;
}
