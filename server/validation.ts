export type CategoriaProduto = 'doce' | 'salgado';
export type StatusPedido = 'pendente' | 'confirmado' | 'concluido' | 'cancelado';

export interface ValidatedProdutoInput {
  nome: string;
  categoria: CategoriaProduto;
  descricao: string;
  preco: number;
  unidade: string;
  imagem_url: string;
  estoque: number;
  disponivel: boolean;
}

export interface ValidationResult<T> {
  ok: boolean;
  data?: T;
  error?: string;
}

export function isSafeImageUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) {
    return true;
  }
  if (trimmed.startsWith('/uploads/') || trimmed.startsWith('/src/assets/')) {
    return !trimmed.includes('..');
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function validateProductInput(body: unknown): ValidationResult<ValidatedProdutoInput> {
  if (!body || typeof body !== 'object') {
    return { ok: false, error: 'Dados do produto inválidos.' };
  }

  const raw = body as Record<string, unknown>;
  const nome = typeof raw.nome === 'string' ? raw.nome.trim() : '';
  if (nome.length < 2 || nome.length > 120) {
    return { ok: false, error: 'O nome do produto deve ter entre 2 e 120 caracteres.' };
  }

  const categoria = typeof raw.categoria === 'string' ? raw.categoria.trim().toLowerCase() : '';
  if (categoria !== 'doce' && categoria !== 'salgado') {
    return { ok: false, error: 'Selecione uma categoria válida: doce ou salgado.' };
  }

  const descricao = typeof raw.descricao === 'string' ? raw.descricao.trim() : '';
  if (descricao.length > 1000) {
    return { ok: false, error: 'A descrição pode ter no máximo 1000 caracteres.' };
  }

  const precoNum = typeof raw.preco === 'number' ? raw.preco : Number(raw.preco);
  if (!Number.isFinite(precoNum) || precoNum <= 0) {
    return { ok: false, error: 'O preço deve ser um valor maior que zero.' };
  }
  const preco = Math.round(precoNum * 100) / 100;

  const unidade = typeof raw.unidade === 'string' ? raw.unidade.trim() : '';
  if (unidade.length < 1 || unidade.length > 30) {
    return { ok: false, error: 'Informe a unidade ou medida (ex: unidade, cento, fatia).' };
  }

  const imagemUrl = typeof raw.imagem_url === 'string' ? raw.imagem_url.trim() : '';
  if (imagemUrl.length > 255) {
    return { ok: false, error: 'A URL da imagem deve ter no máximo 255 caracteres.' };
  }
  if (!isSafeImageUrl(imagemUrl)) {
    return { ok: false, error: 'URL de imagem inválida. Use um caminho local ou link http/https.' };
  }

  const estoqueRaw = raw.estoque === undefined || raw.estoque === '' ? 10 : Number(raw.estoque);
  if (!Number.isInteger(estoqueRaw) || estoqueRaw < 0 || estoqueRaw > 100000) {
    return { ok: false, error: 'O estoque deve ser um número inteiro igual ou maior que zero.' };
  }

  const disponivelRaw = raw.disponivel;
  const disponivel =
    typeof disponivelRaw === 'boolean'
      ? disponivelRaw
      : disponivelRaw === 1 || disponivelRaw === '1' || disponivelRaw === 'true';

  return {
    ok: true,
    data: {
      nome,
      categoria,
      descricao,
      preco,
      unidade,
      imagem_url: imagemUrl,
      estoque: estoqueRaw,
      disponivel: estoqueRaw === 0 ? false : disponivel,
    },
  };
}

export interface ValidatedOrderItemInput {
  produto_id: number;
  quantidade: number;
}

export interface ValidatedOrderInput {
  cliente_nome: string;
  cliente_telefone: string;
  observacoes: string;
  itens: ValidatedOrderItemInput[];
}

export function validateOrderInput(body: unknown): ValidationResult<ValidatedOrderInput> {
  if (!body || typeof body !== 'object') {
    return { ok: false, error: 'Dados da encomenda inválidos.' };
  }

  const raw = body as Record<string, unknown>;
  const clienteNome = typeof raw.cliente_nome === 'string' ? raw.cliente_nome.trim() : '';
  if (clienteNome.length < 2 || clienteNome.length > 120) {
    return { ok: false, error: 'Informe seu nome completo (mínimo 2 caracteres).' };
  }

  const clienteTelefone = typeof raw.cliente_telefone === 'string' ? raw.cliente_telefone.trim() : '';
  const digits = clienteTelefone.replace(/\D/g, '');
  if (digits.length < 8 || clienteTelefone.length > 30) {
    return { ok: false, error: 'Informe um número de WhatsApp ou telefone válido.' };
  }

  const observacoes = typeof raw.observacoes === 'string' ? raw.observacoes.trim() : '';
  if (observacoes.length > 500) {
    return { ok: false, error: 'As observações podem ter no máximo 500 caracteres.' };
  }

  if (!Array.isArray(raw.itens) || raw.itens.length === 0) {
    return { ok: false, error: 'Adicione pelo menos um produto à encomenda.' };
  }

  const merged = new Map<number, number>();
  for (const item of raw.itens) {
    if (!item || typeof item !== 'object') {
      return { ok: false, error: 'Item de encomenda inválido.' };
    }
    const row = item as Record<string, unknown>;
    const produtoId = Number(row.produto_id);
    const quantidade = Number(row.quantidade);
    if (!Number.isInteger(produtoId) || produtoId <= 0) {
      return { ok: false, error: 'Produto inválido no pedido.' };
    }
    if (!Number.isInteger(quantidade) || quantidade <= 0 || quantidade > 1000) {
      return { ok: false, error: 'A quantidade de cada item deve ser um inteiro positivo.' };
    }
    merged.set(produtoId, (merged.get(produtoId) ?? 0) + quantidade);
  }

  const itens: ValidatedOrderItemInput[] = Array.from(merged.entries()).map(([produto_id, quantidade]) => ({
    produto_id,
    quantidade,
  }));

  return {
    ok: true,
    data: {
      cliente_nome: clienteNome,
      cliente_telefone: clienteTelefone,
      observacoes,
      itens,
    },
  };
}

export function validateOrderStatus(status: unknown): status is StatusPedido {
  return status === 'pendente' || status === 'confirmado' || status === 'concluido' || status === 'cancelado';
}
