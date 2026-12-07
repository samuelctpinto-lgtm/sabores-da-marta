import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateCartCount, calculateCartTotal, formatBRL, getSafeDisplayImageUrl } from './format';
import type { CartItem, Produto } from '../types/index';

const sampleProduto: Produto = {
  id: 1,
  nome: 'Brigadeiro Gourmet',
  categoria: 'doce',
  descricao: '',
  preco: 135.5,
  unidade: 'cento',
  imagem_url: '',
  estoque: 10,
  disponivel: true,
  criado_em: '2026-12-07 10:00:00',
};

test('formatBRL formata moeda em padrão pt-BR', () => {
  const formatted = formatBRL(95.5);
  assert.match(formatted, /95,50/);
  assert.match(formatted, /R\$/);
});

test('calculateCartTotal e calculateCartCount somam itens corretamente', () => {
  const items: CartItem[] = [
    { produto: sampleProduto, quantidade: 2 },
    { produto: { ...sampleProduto, id: 2, preco: 10.25 }, quantidade: 3 },
  ];
  assert.equal(calculateCartTotal(items), 301.75);
  assert.equal(calculateCartCount(items), 5);
});

test('getSafeDisplayImageUrl filtra esquemas inseguros', () => {
  assert.equal(getSafeDisplayImageUrl('javascript:alert(1)'), '');
  assert.equal(getSafeDisplayImageUrl('/uploads/imagem.png'), '/uploads/imagem.png');
  assert.equal(getSafeDisplayImageUrl('https://cdn.exemplo.com/foto.jpg'), 'https://cdn.exemplo.com/foto.jpg');
});
