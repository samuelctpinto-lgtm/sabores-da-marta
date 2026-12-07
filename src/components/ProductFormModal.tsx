import { useEffect, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { Upload, X } from 'lucide-react';
import type { CategoriaProduto, Produto, ProdutoFormPayload } from '../types/index.ts';
import { api } from '../services/api.ts';
import { ProductImage } from './ProductImage.tsx';

interface ProductFormModalProps {
  isOpen: boolean;
  editingProduto: Produto | null;
  onClose: () => void;
  onSaved: (produto: Produto, mode: 'create' | 'edit') => void;
}

export function ProductFormModal({
  isOpen,
  editingProduto,
  onClose,
  onSaved,
}: ProductFormModalProps) {
  const [nome, setNome] = useState('');
  const [categoria, setCategoria] = useState<CategoriaProduto>('doce');
  const [descricao, setDescricao] = useState('');
  const [preco, setPreco] = useState('');
  const [unidade, setUnidade] = useState('unidade');
  const [estoque, setEstoque] = useState('10');
  const [imagemUrl, setImagemUrl] = useState('');
  const [disponivel, setDisponivel] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    if (editingProduto) {
      setNome(editingProduto.nome);
      setCategoria(editingProduto.categoria);
      setDescricao(editingProduto.descricao ?? '');
      setPreco(String(editingProduto.preco));
      setUnidade(editingProduto.unidade);
      setEstoque(String(editingProduto.estoque));
      setImagemUrl(editingProduto.imagem_url ?? '');
      setDisponivel(editingProduto.disponivel);
    } else {
      setNome('');
      setCategoria('doce');
      setDescricao('');
      setPreco('');
      setUnidade('unidade');
      setEstoque('10');
      setImagemUrl('');
      setDisponivel(true);
    }
  }, [isOpen, editingProduto]);

  if (!isOpen) return null;

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setUploading(true);
    try {
      const url = await api.uploadImagem(file);
      setImagemUrl(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao enviar foto.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const nomeTrim = nome.trim();
    if (nomeTrim.length < 2) {
      setError('Informe o nome do doce ou salgado (mínimo 2 caracteres).');
      return;
    }

    const parsedPreco = Number(preco.replace(',', '.'));
    if (!Number.isFinite(parsedPreco) || parsedPreco <= 0) {
      setError('O preço deve ser maior que zero (não pode ser negativo).');
      return;
    }

    const parsedEstoque = Number(estoque);
    if (!Number.isInteger(parsedEstoque) || parsedEstoque < 0) {
      setError('O estoque deve ser um número inteiro maior ou igual a zero.');
      return;
    }

    if (unidade.trim().length === 0) {
      setError('Informe a unidade de venda (ex: unidade, cento, fatia).');
      return;
    }

    const payload: ProdutoFormPayload = {
      nome: nomeTrim,
      categoria,
      descricao: descricao.trim(),
      preco: parsedPreco,
      unidade: unidade.trim(),
      imagem_url: imagemUrl.trim(),
      estoque: parsedEstoque,
      disponivel: parsedEstoque === 0 ? false : disponivel,
    };

    setSaving(true);
    try {
      if (editingProduto) {
        const updated = await api.updateProduto(editingProduto.id, payload);
        onSaved(updated, 'edit');
      } else {
        const created = await api.createProduto(payload);
        onSaved(created, 'create');
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar o produto.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={editingProduto ? `Editar ${editingProduto.nome}` : 'Cadastrar Novo Produto'}
    >
      <div className="w-full max-w-xl bg-white border border-zinc-200 rounded-2xl shadow-xl overflow-hidden max-h-[92vh] flex flex-col">
        <div className="px-6 py-4 border-b border-zinc-200 flex items-center justify-between">
          <h2 className="font-display text-xl font-semibold text-zinc-900">
            {editingProduto ? 'Editar Produto' : 'Cadastrar Novo Produto'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar formulário de produto"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
          {error && (
            <div role="alert" className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-800">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="prod-nome" className="block text-xs font-medium text-zinc-700 mb-1">
                Nome do produto *
              </label>
              <input
                id="prod-nome"
                type="text"
                required
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Ex: Coxinha de Frango com Catupiry"
                className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#3B1F2B]/30 focus:border-[#3B1F2B]"
              />
            </div>

            <div>
              <label htmlFor="prod-categoria" className="block text-xs font-medium text-zinc-700 mb-1">
                Categoria *
              </label>
              <select
                id="prod-categoria"
                value={categoria}
                onChange={(e) => setCategoria(e.target.value as CategoriaProduto)}
                className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#3B1F2B]/30 focus:border-[#3B1F2B]"
              >
                <option value="doce">Doce</option>
                <option value="salgado">Salgado</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="prod-preco" className="block text-xs font-medium text-zinc-700 mb-1">
                Preço (R$) *
              </label>
              <input
                id="prod-preco"
                type="number"
                step="0.01"
                min="0.01"
                required
                value={preco}
                onChange={(e) => setPreco(e.target.value)}
                placeholder="85.00"
                className="w-full px-3 py-2 text-sm tabular-nums border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#3B1F2B]/30 focus:border-[#3B1F2B]"
              />
            </div>

            <div>
              <label htmlFor="prod-unidade" className="block text-xs font-medium text-zinc-700 mb-1">
                Unidade / Medida *
              </label>
              <select
                id="prod-unidade"
                value={unidade}
                onChange={(e) => setUnidade(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#3B1F2B]/30 focus:border-[#3B1F2B]"
              >
                <option value="unidade">Unidade</option>
                <option value="cento">Cento</option>
                <option value="fatia">Fatia</option>
                <option value="caixa">Caixa</option>
                <option value="kg">Kg</option>
              </select>
            </div>

            <div>
              <label htmlFor="prod-estoque" className="block text-xs font-medium text-zinc-700 mb-1">
                Estoque diário *
              </label>
              <input
                id="prod-estoque"
                type="number"
                min="0"
                step="1"
                required
                value={estoque}
                onChange={(e) => setEstoque(e.target.value)}
                className="w-full px-3 py-2 text-sm tabular-nums border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#3B1F2B]/30 focus:border-[#3B1F2B]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="prod-descricao" className="block text-xs font-medium text-zinc-700 mb-1">
              Descrição
            </label>
            <textarea
              id="prod-descricao"
              rows={2}
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              placeholder="Ingredientes, recheio e detalhes de preparo..."
              className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#3B1F2B]/30 focus:border-[#3B1F2B]"
            />
          </div>

          {/* Imagem: Upload ou URL */}
          <div className="space-y-2.5 pt-1">
            <span className="block text-xs font-medium text-zinc-700">Foto do produto</span>
            <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
              <div className="w-28 h-21 rounded-lg overflow-hidden border border-zinc-200 bg-[#F3EFEA] shrink-0">
                <ProductImage
                  src={imagemUrl}
                  alt={nome || 'Pré-visualização'}
                  categoria={categoria}
                  className="w-full h-full"
                />
              </div>

              <div className="flex-1 w-full space-y-2">
                <div className="flex items-center gap-2">
                  <label className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium text-zinc-800 bg-zinc-100 hover:bg-zinc-200 border border-zinc-200 rounded-lg cursor-pointer transition-colors">
                    <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{uploading ? 'Enviando foto...' : 'Enviar foto do aparelho'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleFileUpload}
                      disabled={uploading}
                      className="sr-only"
                    />
                  </label>
                  {imagemUrl && (
                    <button
                      type="button"
                      onClick={() => setImagemUrl('')}
                      className="text-xs text-zinc-500 hover:text-red-600 cursor-pointer"
                    >
                      Remover foto
                    </button>
                  )}
                </div>

                <div>
                  <label htmlFor="prod-imagem-url" className="sr-only">
                    Ou informe a URL da imagem
                  </label>
                  <input
                    id="prod-imagem-url"
                    type="text"
                    value={imagemUrl}
                    onChange={(e) => setImagemUrl(e.target.value)}
                    placeholder="Ou cole o link da imagem (https://...)"
                    className="w-full px-3 py-1.5 text-xs border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#3B1F2B]/30 focus:border-[#3B1F2B]"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 pt-2">
            <input
              id="prod-disponivel"
              type="checkbox"
              checked={disponivel && Number(estoque) > 0}
              disabled={Number(estoque) === 0}
              onChange={(e) => setDisponivel(e.target.checked)}
              className="w-4 h-4 accent-[#3B1F2B] rounded cursor-pointer"
            />
            <label htmlFor="prod-disponivel" className="text-sm text-zinc-700 cursor-pointer">
              Exibir como disponível na vitrine pública
              {Number(estoque) === 0 && (
                <span className="text-xs text-amber-700 ml-1.5">(estoque zerado fica oculto)</span>
              )}
            </label>
          </div>

          <div className="pt-4 border-t border-zinc-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-zinc-700 bg-zinc-100 hover:bg-zinc-200 rounded-lg transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving || uploading}
              className="px-5 py-2 text-sm font-semibold text-white bg-[#3B1F2B] hover:bg-[#2A151E] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
            >
              {saving ? 'Salvando...' : editingProduto ? 'Salvar Alterações' : 'Cadastrar Produto'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
