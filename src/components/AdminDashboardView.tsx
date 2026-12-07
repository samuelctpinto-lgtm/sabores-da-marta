import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  LogOut,
  Package,
  Pencil,
  Plus,
  Search,
  Trash2,
  XCircle,
} from 'lucide-react';
import type { AdminUser, Pedido, Produto, StatusPedido } from '../types/index.ts';
import { api, ApiError } from '../services/api.ts';
import { formatBRL, formatCategoriaLabel, formatDateTimeBR } from '../utils/format.ts';
import { DeleteConfirmModal } from './DeleteConfirmModal.tsx';
import { ProductFormModal } from './ProductFormModal.tsx';
import { ProductImage } from './ProductImage.tsx';

interface AdminDashboardViewProps {
  admin: AdminUser;
  onLogout: () => void;
  onBackToStore: () => void;
  onCatalogMutated: () => void;
}

type AdminTab = 'produtos' | 'encomendas';
type StatusFilter = 'todos' | 'disponiveis' | 'esgotados';

const ORDER_STATUS_LABELS: Record<StatusPedido, string> = {
  pendente: 'Pendente',
  confirmado: 'Confirmado',
  concluido: 'Concluído',
  cancelado: 'Cancelado',
};

export function AdminDashboardView({
  admin,
  onLogout,
  onBackToStore,
  onCatalogMutated,
}: AdminDashboardViewProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('produtos');
  const [produtos, setProdutos] = useState<Produto[]>([]);
  const [allProdutosCount, setAllProdutosCount] = useState({ total: 0, disponiveis: 0, esgotados: 0 });
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [loadingProdutos, setLoadingProdutos] = useState(true);
  const [loadingPedidos, setLoadingPedidos] = useState(true);

  const [statusFilter, setStatusFilter] = useState<StatusFilter>('todos');
  const [categoriaFilter, setCategoriaFilter] = useState<'todos' | 'doce' | 'salgado'>('todos');
  const [searchQuery, setSearchQuery] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editingProduto, setEditingProduto] = useState<Produto | null>(null);
  const [deletingProduto, setDeletingProduto] = useState<Produto | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);

  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const showFeedback = (type: 'success' | 'error', text: string) => {
    setFeedback({ type, text });
  };

  const loadProdutos = useCallback(async () => {
    setLoadingProdutos(true);
    try {
      const [filtered, allRows] = await Promise.all([
        api.fetchAdminProdutos({
          status: statusFilter,
          categoria: categoriaFilter,
          q: searchQuery,
        }),
        api.fetchAdminProdutos({ status: 'todos' }),
      ]);
      const safeFiltered = Array.isArray(filtered) ? filtered : [];
      const safeAll = Array.isArray(allRows) ? allRows : [];
      setProdutos(safeFiltered);
      const disp = safeAll.filter((p) => p.disponivel && p.estoque > 0).length;
      setAllProdutosCount({
        total: safeAll.length,
        disponiveis: disp,
        esgotados: safeAll.length - disp,
      });
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        onLogout();
        return;
      }
      setProdutos([]);
      showFeedback('error', err instanceof Error ? err.message : 'Erro ao carregar produtos.');
    } finally {
      setLoadingProdutos(false);
    }
  }, [statusFilter, categoriaFilter, searchQuery, onLogout]);

  const loadPedidos = useCallback(async () => {
    setLoadingPedidos(true);
    try {
      const data = await api.fetchPedidos();
      setPedidos(Array.isArray(data) ? data : []);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        onLogout();
        return;
      }
      setPedidos([]);
      showFeedback('error', err instanceof Error ? err.message : 'Erro ao carregar encomendas.');
    } finally {
      setLoadingPedidos(false);
    }
  }, [onLogout]);

  useEffect(() => {
    loadProdutos();
  }, [loadProdutos]);

  useEffect(() => {
    loadPedidos();
  }, [loadPedidos]);

  const handleToggleDisponibilidade = async (produto: Produto) => {
    const isCurrentlyActive = produto.disponivel && produto.estoque > 0;
    try {
      const updated = await api.toggleDisponibilidade(produto.id, {
        disponivel: !isCurrentlyActive,
      });
      await loadProdutos();
      onCatalogMutated();
      showFeedback(
        'success',
        updated.disponivel && updated.estoque > 0
          ? `"${updated.nome}" agora está disponível na vitrine.`
          : `"${updated.nome}" foi marcado como indisponível.`,
      );
    } catch (err) {
      showFeedback('error', err instanceof Error ? err.message : 'Erro ao atualizar status.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingProduto) return;
    setDeletingBusy(true);
    try {
      await api.deleteProduto(deletingProduto.id);
      const removedName = deletingProduto.nome;
      setDeletingProduto(null);
      await loadProdutos();
      onCatalogMutated();
      showFeedback('success', `Produto "${removedName}" excluído do catálogo.`);
    } catch (err) {
      showFeedback('error', err instanceof Error ? err.message : 'Erro ao excluir produto.');
    } finally {
      setDeletingBusy(false);
    }
  };

  const handleSavedProduct = async (produto: Produto, mode: 'create' | 'edit') => {
    await loadProdutos();
    onCatalogMutated();
    showFeedback(
      'success',
      mode === 'create'
        ? `Produto "${produto.nome}" cadastrado com sucesso!`
        : `Alterações em "${produto.nome}" salvas com sucesso!`,
    );
  };

  const handleOrderStatusChange = async (pedidoId: number, status: StatusPedido) => {
    try {
      const updated = await api.updatePedidoStatus(pedidoId, status);
      setPedidos((prev) => prev.map((p) => (p.id === pedidoId ? updated : p)));
      showFeedback('success', `Pedido #${pedidoId} atualizado para "${ORDER_STATUS_LABELS[status]}".`);
    } catch (err) {
      showFeedback('error', err instanceof Error ? err.message : 'Erro ao atualizar pedido.');
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-zinc-900">
      {/* Cabeçalho Administrativo */}
      <header className="bg-white border-b border-zinc-200 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-8">
          <span className="font-display text-lg sm:text-xl font-semibold text-zinc-900 whitespace-nowrap shrink-0">
            Sabores da Marta
          </span>

          <nav aria-label="Navegação do painel" className="flex items-center gap-6 text-sm font-medium">
            <button
              type="button"
              onClick={() => setActiveTab('produtos')}
              className={`inline-flex items-center gap-1.5 py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'produtos'
                  ? 'border-[#3B1F2B] text-zinc-900'
                  : 'border-transparent text-zinc-500 hover:text-zinc-900'
              }`}
            >
              <Package className="w-4 h-4" aria-hidden="true" />
              <span>Produtos</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('encomendas')}
              className={`inline-flex items-center gap-1.5 py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'encomendas'
                  ? 'border-[#3B1F2B] text-zinc-900'
                  : 'border-transparent text-zinc-500 hover:text-zinc-900'
              }`}
            >
              <ClipboardList className="w-4 h-4" aria-hidden="true" />
              <span>Encomendas</span>
            </button>
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onBackToStore();
              }}
              className="hidden sm:inline-flex items-center gap-1.5 py-1 text-zinc-500 hover:text-zinc-900 whitespace-nowrap shrink-0"
            >
              <span>Ver Vitrine</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden md:inline text-xs text-zinc-500 whitespace-nowrap">
              Olá, {admin.nome}
            </span>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-700 bg-zinc-100 hover:bg-zinc-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sair</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* Feedback Visual Claro */}
        {feedback && (
          <div
            role="status"
            className={`px-4 py-3 rounded-xl border flex items-center justify-between gap-3 text-sm ${
              feedback.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-red-50 border-red-200 text-red-900'
            }`}
          >
            <div className="flex items-center gap-2.5">
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
              ) : (
                <XCircle className="w-4 h-4 text-red-700 shrink-0" aria-hidden="true" />
              )}
              <span>{feedback.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="text-xs underline underline-offset-2 cursor-pointer shrink-0"
            >
              Fechar
            </button>
          </div>
        )}

        {/* Resumo numérico */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4" aria-label="Resumo do catálogo">
          <div className="bg-white border border-zinc-200 rounded-xl p-4">
            <p className="text-xs text-zinc-500">Total cadastrado</p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-zinc-900">
              {allProdutosCount.total}
            </p>
          </div>
          <div className="bg-white border border-zinc-200 rounded-xl p-4">
            <p className="text-xs text-zinc-500">Ativos na vitrine</p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-emerald-700">
              {allProdutosCount.disponiveis}
            </p>
          </div>
          <div className="bg-white border border-zinc-200 rounded-xl p-4">
            <p className="text-xs text-zinc-500">Esgotados / Pausados</p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-red-700">
              {allProdutosCount.esgotados}
            </p>
          </div>
          <div className="bg-white border border-zinc-200 rounded-xl p-4">
            <p className="text-xs text-zinc-500">Encomendas registradas</p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-zinc-900">
              {pedidos.length}
            </p>
          </div>
        </section>

        {activeTab === 'produtos' ? (
          <section className="bg-white border border-zinc-200 rounded-2xl overflow-hidden">
            {/* Barra de ferramentas dos produtos */}
            <div className="p-5 border-b border-zinc-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3">
                {/* Filtro por status */}
                <div
                  role="group"
                  aria-label="Filtrar produtos por status"
                  className="inline-flex items-center p-1 bg-zinc-100 rounded-lg"
                >
                  {(
                    [
                      { id: 'todos', label: 'Todos' },
                      { id: 'disponiveis', label: 'Disponíveis' },
                      { id: 'esgotados', label: 'Esgotados' },
                    ] as const
                  ).map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setStatusFilter(st.id)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        statusFilter === st.id
                          ? 'bg-white text-zinc-900 shadow-xs'
                          : 'text-zinc-600 hover:text-zinc-900'
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>

                {/* Filtro por categoria */}
                <select
                  aria-label="Filtrar por categoria"
                  value={categoriaFilter}
                  onChange={(e) => setCategoriaFilter(e.target.value as 'todos' | 'doce' | 'salgado')}
                  className="px-3 py-1.5 text-xs font-medium bg-zinc-50 border border-zinc-200 rounded-lg text-zinc-700 focus:outline-none focus:ring-2 focus:ring-[#3B1F2B]/25"
                >
                  <option value="todos">Todas categorias</option>
                  <option value="doce">Doces</option>
                  <option value="salgado">Salgados</option>
                </select>

                {/* Busca */}
                <div className="relative">
                  <Search
                    className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <label htmlFor="admin-busca" className="sr-only">
                    Buscar produto
                  </label>
                  <input
                    id="admin-busca"
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Buscar produto..."
                    className="pl-8 pr-3 py-1.5 text-xs border border-zinc-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#3B1F2B]/25"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setEditingProduto(null);
                  setFormOpen(true);
                }}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#3B1F2B] hover:bg-[#2A151E] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Novo Produto</span>
              </button>
            </div>

            {/* Tabela de Produtos */}
            {loadingProdutos ? (
              <div className="p-8 text-center text-sm text-zinc-500">Carregando catálogo...</div>
            ) : produtos.length === 0 ? (
              <div className="p-12 text-center">
                <p className="text-base font-medium text-zinc-900">
                  Nenhum produto encontrado neste filtro
                </p>
                <p className="text-sm text-zinc-500 mt-1">
                  Cadastre um novo doce ou salgado ou limpe os filtros selecionados.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-zinc-200 bg-zinc-50/70 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                      <th className="py-3 px-4">Produto</th>
                      <th className="py-3 px-4">Categoria</th>
                      <th className="py-3 px-4 text-right">Preço</th>
                      <th className="py-3 px-4 text-right">Estoque</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-200 text-sm">
                    {produtos.map((prod) => {
                      const ativo = prod.disponivel && prod.estoque > 0;
                      return (
                        <tr key={prod.id} className="hover:bg-zinc-50/80 transition-colors">
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-3">
                              <div className="w-12 h-10 rounded-lg overflow-hidden border border-zinc-200 bg-[#F3EFEA] shrink-0">
                                <ProductImage
                                  src={prod.imagem_url}
                                  alt={prod.nome}
                                  categoria={prod.categoria}
                                  compact
                                  className="w-full h-full"
                                />
                              </div>
                              <div className="min-w-0">
                                <p className="font-semibold text-zinc-900 truncate max-w-[240px]">
                                  {prod.nome}
                                </p>
                                <p className="text-xs text-zinc-500 truncate max-w-[240px]">
                                  {prod.descricao || 'Sem descrição'}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-4 text-xs text-zinc-600 whitespace-nowrap">
                            {formatCategoriaLabel(prod.categoria)} · <span className="capitalize">{prod.unidade}</span>
                          </td>
                          <td className="py-3 px-4 text-right font-mono font-medium tabular-nums text-zinc-900 whitespace-nowrap">
                            {formatBRL(prod.preco)}
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums text-zinc-700 whitespace-nowrap">
                            {prod.estoque}
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            {ativo ? (
                              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Disponível</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700">
                                <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>{prod.estoque === 0 ? 'Esgotado' : 'Indisponível'}</span>
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleToggleDisponibilidade(prod)}
                                aria-label={
                                  ativo
                                    ? `Pausar disponibilidade de ${prod.nome}`
                                    : `Ativar disponibilidade de ${prod.nome}`
                                }
                                className="px-2.5 py-1.5 text-xs font-medium text-zinc-700 bg-zinc-100 hover:bg-zinc-200 rounded-md transition-colors cursor-pointer"
                              >
                                {ativo ? 'Pausar' : 'Ativar'}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingProduto(prod);
                                  setFormOpen(true);
                                }}
                                aria-label={`Editar ${prod.nome}`}
                                className="p-1.5 text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100 rounded-md transition-colors cursor-pointer"
                              >
                                <Pencil className="w-4 h-4" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeletingProduto(prod)}
                                aria-label={`Excluir ${prod.nome}`}
                                className="p-1.5 text-zinc-500 hover:text-red-700 hover:bg-red-50 rounded-md transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" aria-hidden="true" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        ) : (
          /* Aba Encomendas */
          <section className="bg-white border border-zinc-200 rounded-2xl overflow-hidden">
            <div className="p-5 border-b border-zinc-200 flex items-center justify-between">
              <div>
                <h2 className="font-display text-lg font-semibold text-zinc-900">
                  Histórico de Pré-Encomendas
                </h2>
                <p className="text-xs text-zinc-500 mt-0.5">
                  Pedidos registrados pela vitrine pública com reserva automática de estoque.
                </p>
              </div>
            </div>

            {loadingPedidos ? (
              <div className="p-8 text-center text-sm text-zinc-500">Carregando encomendas...</div>
            ) : pedidos.length === 0 ? (
              <div className="p-12 text-center">
                <p className="text-base font-medium text-zinc-900">Nenhuma encomenda registrada ainda</p>
                <p className="text-sm text-zinc-500 mt-1">
                  Assim que os clientes enviarem pedidos pela vitrine, eles aparecerão aqui.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-zinc-200 bg-zinc-50/70 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                      <th className="py-3 px-4">Pedido</th>
                      <th className="py-3 px-4">Cliente</th>
                      <th className="py-3 px-4">Itens</th>
                      <th className="py-3 px-4 text-right">Total</th>
                      <th className="py-3 px-4">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-200 text-sm">
                    {pedidos.map((pedido) => (
                      <tr key={pedido.id} className="align-top hover:bg-zinc-50/70">
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span className="font-mono font-semibold text-zinc-900">#{pedido.id}</span>
                          <p className="text-xs text-zinc-500 mt-0.5 tabular-nums">
                            {formatDateTimeBR(pedido.criado_em)}
                          </p>
                        </td>
                        <td className="py-3.5 px-4">
                          <p className="font-medium text-zinc-900">{pedido.cliente_nome}</p>
                          <p className="text-xs text-zinc-500 tabular-nums">{pedido.cliente_telefone}</p>
                          {pedido.observacoes && (
                            <p className="text-xs text-zinc-600 mt-1 italic max-w-xs">
                              "{pedido.observacoes}"
                            </p>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          <ul className="space-y-1 text-xs text-zinc-700">
                            {(pedido.itens ?? []).map((item) => (
                              <li key={item.id}>
                                <span className="font-medium tabular-nums">{item.quantidade}x</span>{' '}
                                {item.produto_nome} ({item.unidade})
                              </li>
                            ))}
                          </ul>
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono font-semibold tabular-nums text-zinc-900 whitespace-nowrap">
                          {formatBRL(pedido.total_estimado)}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <select
                            aria-label={`Alterar status do pedido ${pedido.id}`}
                            value={pedido.status}
                            onChange={(e) =>
                              handleOrderStatusChange(pedido.id, e.target.value as StatusPedido)
                            }
                            className="px-2.5 py-1.5 text-xs font-medium bg-zinc-50 border border-zinc-200 rounded-lg text-zinc-800 focus:outline-none focus:ring-2 focus:ring-[#3B1F2B]/25"
                          >
                            <option value="pendente">Pendente</option>
                            <option value="confirmado">Confirmado</option>
                            <option value="concluido">Concluído</option>
                            <option value="cancelado">Cancelado</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}
      </main>

      <ProductFormModal
        isOpen={formOpen}
        editingProduto={editingProduto}
        onClose={() => setFormOpen(false)}
        onSaved={handleSavedProduct}
      />

      <DeleteConfirmModal
        produto={deletingProduto}
        deleting={deletingBusy}
        onCancel={() => setDeletingProduto(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
