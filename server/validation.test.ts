import test from 'node:test';
import assert from 'node:assert/strict';
import { isSafeImageUrl, validateOrderInput, validateOrderStatus, validateProductInput } from './validation';

test('validateProductInput aceita produto válido e arredonda preço', () => {
  const result = validateProductInput({
    nome: 'Coxinha de Frango',
    categoria: 'salgado',
    descricao: 'Massa leve e crocante',
    preco: 85.456,
    unidade: 'cento',
    imagem_url: '/src/assets/images/salgado.jpg',
    estoque: 15,
    disponivel: true,
  });
  assert.equal(result.ok, true);
  assert.equal(result.data?.preco, 85.46);
  assert.equal(result.data?.disponivel, true);
});

test('validateProductInput bloqueia preço negativo ou zero', () => {
  const neg = validateProductInput({
    nome: 'Brigadeiro',
    categoria: 'doce',
    preco: -10,
    unidade: 'unidade',
  });
  assert.equal(neg.ok, false);

  const zero = validateProductInput({
    nome: 'Brigadeiro',
    categoria: 'doce',
    preco: 0,
    unidade: 'unidade',
  });
  assert.equal(zero.ok, false);
});

test('validateProductInput bloqueia nome vazio e categoria inválida', () => {
  const semNome = validateProductInput({
    nome: ' ',
    categoria: 'doce',
    preco: 12,
    unidade: 'unidade',
  });
  assert.equal(semNome.ok, false);

  const catInvalida = validateProductInput({
    nome: 'Suco Natural',
    categoria: 'bebida',
    preco: 10,
    unidade: 'unidade',
  });
  assert.equal(catInvalida.ok, false);
});

test('validateProductInput marca disponível como false quando estoque é zero', () => {
  const result = validateProductInput({
    nome: 'Quibe Assado',
    categoria: 'salgado',
    preco: 90,
    unidade: 'cento',
    estoque: 0,
    disponivel: true,
  });
  assert.equal(result.ok, true);
  assert.equal(result.data?.disponivel, false);
});

test('isSafeImageUrl bloqueia javascript: e data: e aceita caminhos locais e https', () => {
  assert.equal(isSafeImageUrl('javascript:alert(1)'), false);
  assert.equal(isSafeImageUrl('data:text/html,<script>alert(1)</script>'), false);
  assert.equal(isSafeImageUrl('/uploads/foto.jpg'), true);
  assert.equal(isSafeImageUrl('/uploads/../secret.txt'), false);
  assert.equal(isSafeImageUrl('https://exemplo.com/bolo.jpg'), true);
});

test('validateOrderInput agrupa itens repetidos e valida telefone', () => {
  const result = validateOrderInput({
    cliente_nome: 'Carlos Silva',
    cliente_telefone: '(11) 98888-7777',
    observacoes: 'Sem cebola',
    itens: [
      { produto_id: 1, quantidade: 2 },
      { produto_id: 1, quantidade: 1 },
    ],
  });
  assert.equal(result.ok, true);
  assert.deepEqual(result.data?.itens, [{ produto_id: 1, quantidade: 3 }]);

  const badPhone = validateOrderInput({
    cliente_nome: 'Carlos',
    cliente_telefone: '123',
    itens: [{ produto_id: 1, quantidade: 1 }],
  });
  assert.equal(badPhone.ok, false);
});

test('validateOrderStatus aceita apenas status permitidos', () => {
  assert.equal(validateOrderStatus('pendente'), true);
  assert.equal(validateOrderStatus('concluido'), true);
  assert.equal(validateOrderStatus('apagado'), false);
});
