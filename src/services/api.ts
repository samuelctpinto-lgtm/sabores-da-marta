import type {
  AdminUser,
  AuthStatusResponse,
  Pedido,
  Produto,
  ProdutoFormPayload,
  StatusPedido,
} from '../types/index.ts';

// Token mantido exclusivamente em memória (sem localStorage/sessionStorage)
let memoryAuthToken: string | null = null;

export function setAuthToken(token: string | null): void {
  memoryAuthToken = token;
}

export function getAuthToken(): string | null {
  return memoryAuthToken;
}

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function requestJson<T>(url: string, options: RequestInit = {}, auth = false): Promise<T> {
  const headers = new Headers(options.headers);
  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (auth && memoryAuthToken) {
    headers.set('Authorization', `Bearer ${memoryAuthToken}`);
  }

  const response = await fetch(url, {
    ...options,
    headers,
  });

  const rawText = await response.text();
  let payload: Record<string, unknown> = {};
  if (rawText.trim().length > 0) {
    try {
      const parsed = JSON.parse(rawText) as unknown;
      if (parsed && typeof parsed === 'object') {
        payload = parsed as Record<string, unknown>;
      }
    } catch {
      if (response.ok) {
        throw new ApiError('Resposta inesperada do servidor. Atualize a página e tente novamente.', response.status);
      }
    }
  }

  if (!response.ok) {
    const message =
      typeof payload.error === 'string' && payload.error.length > 0
        ? payload.error
        : 'Não foi possível concluir a solicitação.';
    throw new ApiError(message, response.status);
  }

  return payload as T;
}

export const api = {
  async fetchPublicProdutos(params?: { categoria?: string; q?: string }): Promise<Produto[]> {
    const query = new URLSearchParams();
    if (params?.categoria && params.categoria !== 'todos') {
      query.set('categoria', params.categoria);
    }
    if (params?.q?.trim()) {
      query.set('q', params.q.trim());
    }
    const qs = query.toString();
    const res = await requestJson<{ produtos?: Produto[] }>(`/api/produtos${qs ? `?${qs}` : ''}`);
    if (!Array.isArray(res.produtos)) {
      throw new ApiError('Formato de resposta inválido ao carregar o cardápio.', 500);
    }
    return res.produtos;
  },

  async createPedido(data: {
    cliente_nome: string;
    cliente_telefone: string;
    observacoes: string;
    itens: Array<{ produto_id: number; quantidade: number }>;
  }): Promise<{ pedido: Pedido; whatsappUrl: string; whatsappMessage: string }> {
    return requestJson('/api/pedidos', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async getAuthStatus(): Promise<AuthStatusResponse> {
    return requestJson<AuthStatusResponse>('/api/auth/status', {}, true);
  },

  async setupAdmin(data: { nome: string; email: string; password: string }): Promise<{ token: string; admin: AdminUser }> {
    const res = await requestJson<{ token: string; admin: AdminUser }>('/api/auth/setup', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    setAuthToken(res.token);
    return res;
  },

  async loginAdmin(data: { email: string; password: string }): Promise<{ token: string; admin: AdminUser }> {
    const res = await requestJson<{ token: string; admin: AdminUser }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    setAuthToken(res.token);
    return res;
  },

  async fetchAdminProdutos(params?: { status?: string; categoria?: string; q?: string }): Promise<Produto[]> {
    const query = new URLSearchParams();
    if (params?.status) query.set('status', params.status);
    if (params?.categoria && params.categoria !== 'todos') query.set('categoria', params.categoria);
    if (params?.q?.trim()) query.set('q', params.q.trim());
    const qs = query.toString();
    const res = await requestJson<{ produtos?: Produto[] }>(
      `/api/admin/produtos${qs ? `?${qs}` : ''}`,
      {},
      true,
    );
    if (!Array.isArray(res.produtos)) {
      throw new ApiError('Formato de resposta inválido ao carregar produtos.', 500);
    }
    return res.produtos;
  },

  async createProduto(data: ProdutoFormPayload): Promise<Produto> {
    const res = await requestJson<{ produto: Produto }>(
      '/api/produtos',
      {
        method: 'POST',
        body: JSON.stringify(data),
      },
      true,
    );
    return res.produto;
  },

  async updateProduto(id: number, data: ProdutoFormPayload): Promise<Produto> {
    const res = await requestJson<{ produto: Produto }>(
      `/api/produtos/${id}`,
      {
        method: 'PUT',
        body: JSON.stringify(data),
      },
      true,
    );
    return res.produto;
  },

  async toggleDisponibilidade(id: number, payload: { disponivel?: boolean; estoque?: number }): Promise<Produto> {
    const res = await requestJson<{ produto: Produto }>(
      `/api/produtos/${id}/disponibilidade`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      },
      true,
    );
    return res.produto;
  },

  async deleteProduto(id: number): Promise<void> {
    await requestJson(`/api/produtos/${id}`, { method: 'DELETE' }, true);
  },

  async uploadImagem(file: File): Promise<string> {
    const formData = new FormData();
    formData.append('imagem', file);
    const res = await requestJson<{ imagem_url: string }>(
      '/api/upload',
      {
        method: 'POST',
        body: formData,
      },
      true,
    );
    return res.imagem_url;
  },

  async fetchPedidos(): Promise<Pedido[]> {
    const res = await requestJson<{ pedidos?: Pedido[] }>('/api/pedidos', {}, true);
    if (!Array.isArray(res.pedidos)) {
      throw new ApiError('Formato de resposta inválido ao carregar encomendas.', 500);
    }
    return res.pedidos;
  },

  async updatePedidoStatus(id: number, status: StatusPedido): Promise<Pedido> {
    const res = await requestJson<{ pedido: Pedido }>(
      `/api/pedidos/${id}/status`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      },
      true,
    );
    return res.pedido;
  },
};
