import { AlertTriangle, X } from 'lucide-react';
import type { Produto } from '../types/index.ts';

interface DeleteConfirmModalProps {
  produto: Produto | null;
  deleting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function DeleteConfirmModal({
  produto,
  deleting,
  onCancel,
  onConfirm,
}: DeleteConfirmModalProps) {
  if (!produto) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={`Confirmar exclusão de ${produto.nome}`}
    >
      <div className="w-full max-w-md bg-white border border-zinc-200 rounded-2xl p-6 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div className="w-10 h-10 rounded-full bg-red-50 text-red-700 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" aria-hidden="true" />
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Cancelar exclusão"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <h2 className="mt-4 font-display text-lg font-semibold text-zinc-900">
          Excluir "{produto.nome}"?
        </h2>
        <p className="mt-1.5 text-sm text-zinc-600 leading-relaxed">
          Esta ação remove o produto permanentemente do catálogo. Se quiser apenas escondê-lo temporariamente da vitrine, você pode pausar a disponibilidade.
        </p>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={deleting}
            className="px-4 py-2 text-sm font-medium text-zinc-700 bg-zinc-100 hover:bg-zinc-200 rounded-lg transition-colors cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={deleting}
            className="px-4 py-2 text-sm font-semibold text-white bg-red-700 hover:bg-red-800 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
          >
            {deleting ? 'Excluindo...' : 'Confirmar Exclusão'}
          </button>
        </div>
      </div>
    </div>
  );
}
