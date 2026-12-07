import type { CartItem } from '../types/index.ts';

export function formatBRL(value: number): string {
  if (!Number.isFinite(value)) {
    return 'R$ 0,00';
  }
  return value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

export function formatDateTimeBR(isoOrSqliteDate: string): string {
  if (!isoOrSqliteDate) return '—';
  const normalized = isoOrSqliteDate.includes('T')
    ? isoOrSqliteDate
    : isoOrSqliteDate.replace(' ', 'T') + 'Z';
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) {
    return isoOrSqliteDate;
  }
  return date.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function calculateCartTotal(items: CartItem[]): number {
  const sum = items.reduce((acc, item) => acc + item.produto.preco * item.quantidade, 0);
  return Math.round(sum * 100) / 100;
}

export function calculateCartCount(items: CartItem[]): number {
  return items.reduce((acc, item) => acc + item.quantidade, 0);
}

export function formatCategoriaLabel(categoria: 'doce' | 'salgado'): string {
  return categoria === 'doce' ? 'Doce' : 'Salgado';
}

export function getSafeDisplayImageUrl(url: string | undefined | null): string {
  if (!url) return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/uploads/') || trimmed.startsWith('/src/assets/')) {
    return trimmed.includes('..') ? '' : trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? trimmed : '';
  } catch {
    return '';
  }
}
