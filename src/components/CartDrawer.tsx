import { useState } from 'react';
import type { FormEvent } from 'react';
import { CheckCircle2, ExternalLink, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import type { CartItem, Pedido } from '../types/index.ts';
import { api } from '../services/api.ts';
import { calculateCartTotal, formatBRL } from '../utils/format.ts';
import { ProductImage } from './ProductImage.tsx';

interface CartDrawerProps {
  isOpen: boolean;
  items: CartItem[];
  onClose: () => void;
  onUpdateQty: (produtoId: number, delta: number) => void;
  onRemoveItem: (produtoId: number) => void;
  onClearCart: () => void;
  onOrderCompleted: () => void;
}

interface CompletedOrderState {
  pedido: Pedido;
  whatsappUrl: string;
  whatsappMessage: string;
}

export function CartDrawer({
  isOpen,
  items,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onOrderCompleted,
}: CartDrawerProps) {
  const [clienteNome, setClienteNome] = useState('');
  const [clienteTelefone, setClienteTelefone] = useState('');
  const [observacoes, setObservacoes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [completed, setCompleted] = useState<CompletedOrderState | null>(null);
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const total = calculateCartTotal(items);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (items.length === 0) {
      setError('Adicione pelo menos um item à sua encomenda.');
      return;
    }
    if (clienteNome.trim().length < 2) {
      setError('Informe seu nome completo para registrar a encomenda.');
      return;
    }
    const digits = clienteTelefone.replace(/\D/g, '');
    if (digits.length < 8) {
      setError('Informe um telefone ou WhatsApp válido com DDD.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await api.createPedido({
        cliente_nome: clienteNome.trim(),
        cliente_telefone: clienteTelefone.trim(),
        observacoes: observacoes.trim(),
        itens: items.map((item) => ({
          produto_id: item.produto.id,
          quantidade: item.quantidade,
        })),
      });

      setCompleted(result);
      onClearCart();
      onOrderCompleted();
      setClienteNome('');
      setClienteTelefone('');
      setObservacoes('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível registrar sua encomenda.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyMessage = async () => {
    if (!completed) return;
    try {
      await navigator.clipboard.writeText(completed.whatsappMessage);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleCloseDrawer = () => {
    setCompleted(null);
    setError(null);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-zinc-950/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Resumo da Encomenda"
    >
      <div className="w-full max-w-md bg-white h-full flex flex-col border-l border-zinc-200 shadow-2xl">
        <div className="px-6 py-5 border-b border-zinc-200 flex items-center justify-between">
          <div>
            <h2 className="font-display text-xl font-semibold text-zinc-900">
              {completed ? 'Encomenda Registrada' : 'Sua Encomenda'}
            </h2>
            <p className="text-xs text-zinc-500 mt-0.5">
              {completed
                ? 'Pré-pedido salvo para confirmação no WhatsApp'
                : 'Revise os itens e finalize o pedido com a Marta'}
            </p>
          </div>
          <button
            type="button"
            onClick={handleCloseDrawer}
            aria-label="Fechar sacola de encomenda"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {completed ? (
            <div className="space-y-5">
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="text-sm font-semibold text-emerald-950">
                    Pré-encomenda #{completed.pedido.id} confirmada
                  </p>
                  <p className="text-xs text-emerald-800 mt-1 leading-relaxed">
                    Seu pedido foi registrado no sistema da Sabores da Marta e o estoque diário foi reservado.
                  </p>
                </div>
              </div>

              <div className="border border-zinc-200 rounded-xl p-4 space-y-3 bg-[#FAF9F6]">
                <div className="flex items-center justify-between text-xs text-zinc-500">
                  <span>Cliente</span>
                  <span className="font-medium text-zinc-900">{completed.pedido.cliente_nome}</span>
                </div>
                <div className="border-t border-zinc-200 pt-3 space-y-2">
                  {completed.pedido.itens.map((item, idx) => (
                    <div key={`${item.produto_nome}-${idx}`} className="flex items-center justify-between text-sm">
                      <span className="text-zinc-700">
                        {item.quantidade}x {item.produto_nome} ({item.unidade})
                      </span>
                      <span className="tabular-nums font-medium text-zinc-900">
                        {formatBRL(item.subtotal)}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="border-t border-zinc-200 pt-3 flex items-center justify-between">
                  <span className="text-sm font-semibold text-zinc-900">Total estimado</span>
                  <span className="tabular-nums text-base font-bold text-[#3B1F2B]">
                    {formatBRL(completed.pedido.total_estimado)}
                  </span>
                </div>
              </div>

              <div className="space-y-2.5">
                <a
                  href={completed.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg transition-colors"
                >
                  <span>Enviar Pedido no WhatsApp</span>
                  <ExternalLink className="w-4 h-4" aria-hidden="true" />
                </a>
                <button
                  type="button"
                  onClick={handleCopyMessage}
                  className="w-full px-4 py-2.5 text-sm font-medium text-zinc-700 bg-zinc-100 hover:bg-zinc-200 rounded-lg transition-colors cursor-pointer"
                >
                  {copied ? 'Resumo copiado!' : 'Copiar resumo do pedido'}
                </button>
              </div>
            </div>
          ) : items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <div className="w-12 h-12 rounded-full bg-zinc-100 flex items-center justify-center mb-3">
                <ShoppingBag className="w-5 h-5 text-zinc-500" aria-hidden="true" />
              </div>
              <p className="text-base font-medium text-zinc-900">Sua sacola está vazia</p>
              <p className="text-sm text-zinc-500 mt-1 max-w-xs">
                Escolha doces e salgados do cardápio para montar sua pré-encomenda.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              <ul className="divide-y divide-zinc-200">
                {items.map(({ produto, quantidade }) => (
                  <li key={produto.id} className="py-4 first:pt-0 flex gap-3.5">
                    <div className="w-20 h-16 rounded-lg overflow-hidden shrink-0 border border-zinc-200 bg-zinc-100">
                      <ProductImage
                        src={produto.imagem_url}
                        alt={produto.nome}
                        categoria={produto.categoria}
                        className="w-full h-full"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-semibold text-zinc-900 leading-snug">
                          {produto.nome}
                        </h3>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(produto.id)}
                          aria-label={`Remover ${produto.nome} da sacola`}
                          className="text-zinc-400 hover:text-red-600 p-1 rounded cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                      <p className="text-xs text-zinc-500 mt-0.5">
                        {formatBRL(produto.preco)} / {produto.unidade}
                      </p>
                      <div className="flex items-center justify-between mt-2.5">
                        <div className="inline-flex items-center border border-zinc-200 rounded-lg bg-zinc-50">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(produto.id, -1)}
                            aria-label={`Diminuir quantidade de ${produto.nome}`}
                            className="w-8 h-8 flex items-center justify-center text-zinc-700 hover:bg-zinc-200/70 rounded-l-lg cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <span className="w-8 text-center text-xs font-semibold tabular-nums">
                            {quantidade}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(produto.id, 1)}
                            disabled={quantidade >= produto.estoque}
                            aria-label={`Aumentar quantidade de ${produto.nome}`}
                            className="w-8 h-8 flex items-center justify-center text-zinc-700 hover:bg-zinc-200/70 disabled:opacity-40 disabled:cursor-not-allowed rounded-r-lg cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                        <span className="text-sm font-semibold tabular-nums text-zinc-900">
                          {formatBRL(produto.preco * quantidade)}
                        </span>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>

              <form id="checkout-form" onSubmit={handleSubmit} className="space-y-4 border-t border-zinc-200 pt-5">
                <h3 className="text-sm font-semibold text-zinc-900">Dados para a encomenda</h3>

                {error && (
                  <div role="alert" className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                    {error}
                  </div>
                )}

                <div>
                  <label htmlFor="cliente_nome" className="block text-xs font-medium text-zinc-700 mb-1">
                    Seu nome *
                  </label>
                  <input
                    id="cliente_nome"
                    type="text"
                    required
                    value={clienteNome}
                    onChange={(e) => setClienteNome(e.target.value)}
                    placeholder="Ex: Ana Paula Souza"
                    className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#3B1F2B]/30 focus:border-[#3B1F2B]"
                  />
                </div>

                <div>
                  <label htmlFor="cliente_telefone" className="block text-xs font-medium text-zinc-700 mb-1">
                    WhatsApp para contato *
                  </label>
                  <input
                    id="cliente_telefone"
                    type="tel"
                    required
                    value={clienteTelefone}
                    onChange={(e) => setClienteTelefone(e.target.value)}
                    placeholder="(11) 99999-9999"
                    className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#3B1F2B]/30 focus:border-[#3B1F2B]"
                  />
                </div>

                <div>
                  <label htmlFor="observacoes" className="block text-xs font-medium text-zinc-700 mb-1">
                    Observações e horário de retirada
                  </label>
                  <textarea
                    id="observacoes"
                    rows={2}
                    value={observacoes}
                    onChange={(e) => setObservacoes(e.target.value)}
                    placeholder="Ex: Retirar no sábado às 14h, embalagem para presente."
                    className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#3B1F2B]/30 focus:border-[#3B1F2B]"
                  />
                </div>
              </form>
            </div>
          )}
        </div>

        {!completed && items.length > 0 && (
          <div className="px-6 py-4 border-t border-zinc-200 bg-[#FAF9F6] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-zinc-600">Total estimado</span>
              <span className="text-lg font-bold tabular-nums text-zinc-900">
                {formatBRL(total)}
              </span>
            </div>
            <button
              type="submit"
              form="checkout-form"
              disabled={submitting}
              className="w-full py-3 px-4 text-sm font-semibold text-white bg-[#3B1F2B] hover:bg-[#2A151E] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
            >
              {submitting ? 'Registrando encomenda...' : 'Registrar Encomenda e Enviar'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
