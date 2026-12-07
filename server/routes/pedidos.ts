import { Router } from 'express';
import { getDb } from '../../database/db.ts';
import { requireAdminAuth } from '../auth.ts';
import { validateOrderInput, validateOrderStatus } from '../validation.ts';
import type { ProdutoRow } from './produtos.ts';

interface PedidoRow {
  id: number;
  cliente_nome: string;
  cliente_telefone: string;
  observacoes: string;
  total_estimado: number;
  status: string;
  criado_em: string;
}

interface PedidoItemRow {
  id: number;
  pedido_id: number;
  produto_id: number | null;
  produto_nome: string;
  unidade: string;
  quantidade: number;
  preco_unitario: number;
  subtotal: number;
}

function formatBRL(value: number): string {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export function createPedidosRouter(): Router {
  const router = Router();

  // Público: registrar pré-encomenda, abater estoque diário e gerar mensagem WhatsApp
  router.post('/pedidos', (req, res) => {
    const validation = validateOrderInput(req.body);
    if (!validation.ok || !validation.data) {
      res.status(400).json({ error: validation.error });
      return;
    }

    const input = validation.data;
    const db = getDb();

    try {
      const createdOrder = db.transaction(() => {
        const selectProd = db.prepare(
          'SELECT id, nome, preco, unidade, estoque, disponivel FROM produtos WHERE id = ?',
        );
        const updateStock = db.prepare(
          'UPDATE produtos SET estoque = ?, disponivel = ? WHERE id = ?',
        );

        let totalEstimado = 0;
        const resolvedItems: Array<{
          produto_id: number;
          produto_nome: string;
          unidade: string;
          quantidade: number;
          preco_unitario: number;
          subtotal: number;
        }> = [];

        for (const reqItem of input.itens) {
          const prod = selectProd.get(reqItem.produto_id) as ProdutoRow | undefined;
          if (!prod || prod.disponivel === 0) {
            throw new Error(`O produto solicitado não está disponível no momento.`);
          }
          if (prod.estoque < reqItem.quantidade) {
            throw new Error(
              `Estoque insuficiente para "${prod.nome}". Disponível hoje: ${prod.estoque} ${prod.unidade}(s).`,
            );
          }

          const subtotal = Math.round(prod.preco * reqItem.quantidade * 100) / 100;
          totalEstimado = Math.round((totalEstimado + subtotal) * 100) / 100;

          const novoEstoque = prod.estoque - reqItem.quantidade;
          const aindaDisponivel = novoEstoque > 0 ? 1 : 0;
          updateStock.run(novoEstoque, aindaDisponivel, prod.id);

          resolvedItems.push({
            produto_id: prod.id,
            produto_nome: prod.nome,
            unidade: prod.unidade,
            quantidade: reqItem.quantidade,
            preco_unitario: prod.preco,
            subtotal,
          });
        }

        const orderInfo = db
          .prepare(`
            INSERT INTO pedidos (cliente_nome, cliente_telefone, observacoes, total_estimado, status)
            VALUES (?, ?, ?, ?, 'pendente')
          `)
          .run(input.cliente_nome, input.cliente_telefone, input.observacoes, totalEstimado);

        const pedidoId = Number(orderInfo.lastInsertRowid);
        const insertItem = db.prepare(`
          INSERT INTO pedido_itens (pedido_id, produto_id, produto_nome, unidade, quantidade, preco_unitario, subtotal)
          VALUES (?, ?, ?, ?, ?, ?, ?)
        `);

        for (const item of resolvedItems) {
          insertItem.run(
            pedidoId,
            item.produto_id,
            item.produto_nome,
            item.unidade,
            item.quantidade,
            item.preco_unitario,
            item.subtotal,
          );
        }

        const orderRow = db
          .prepare('SELECT id, cliente_nome, cliente_telefone, observacoes, total_estimado, status, criado_em FROM pedidos WHERE id = ?')
          .get(pedidoId) as PedidoRow;

        return {
          ...orderRow,
          itens: resolvedItems,
        };
      })();

      const whatsappNumber = (process.env.WHATSAPP_NUMBER ?? '5511999999999').replace(/\D/g, '') || '5511999999999';
      const lines = [
        `Olá, Marta! Gostaria de confirmar a pré-encomenda #${createdOrder.id}:`,
        '',
        ...createdOrder.itens.map(
          (i) => `- ${i.quantidade}x ${i.produto_nome} (${i.unidade}) — ${formatBRL(i.subtotal)}`,
        ),
        '',
        `Total estimado: ${formatBRL(createdOrder.total_estimado)}`,
        `Cliente: ${createdOrder.cliente_nome}`,
        `Contato: ${createdOrder.cliente_telefone}`,
        ...(createdOrder.observacoes ? [`Observações: ${createdOrder.observacoes}`] : []),
      ];
      const whatsappMessage = lines.join('\n');
      const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(whatsappMessage)}`;

      res.status(201).json({
        pedido: createdOrder,
        whatsappUrl,
        whatsappMessage,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erro ao registrar encomenda.';
      res.status(400).json({ error: message });
    }
  });

  // Painel Admin: listar pré-encomendas registradas
  router.get('/pedidos', requireAdminAuth, (_req, res) => {
    const db = getDb();
    const orders = db
      .prepare('SELECT id, cliente_nome, cliente_telefone, observacoes, total_estimado, status, criado_em FROM pedidos ORDER BY id DESC')
      .all() as PedidoRow[];

    const selectItems = db.prepare(
      'SELECT id, pedido_id, produto_id, produto_nome, unidade, quantidade, preco_unitario, subtotal FROM pedido_itens WHERE pedido_id = ?',
    );

    const fullOrders = orders.map((order) => ({
      ...order,
      itens: selectItems.all(order.id) as PedidoItemRow[],
    }));

    res.json({ pedidos: fullOrders });
  });

  // Painel Admin: atualizar status do pedido
  router.patch('/pedidos/:id/status', requireAdminAuth, (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Identificador de pedido inválido.' });
      return;
    }

    const status = (req.body as Record<string, unknown> | undefined)?.status;
    if (!validateOrderStatus(status)) {
      res.status(400).json({ error: 'Status de pedido inválido.' });
      return;
    }

    const db = getDb();
    const result = db.prepare('UPDATE pedidos SET status = ? WHERE id = ?').run(status, id);
    if (result.changes === 0) {
      res.status(404).json({ error: 'Pedido não encontrado.' });
      return;
    }

    const updated = db
      .prepare('SELECT id, cliente_nome, cliente_telefone, observacoes, total_estimado, status, criado_em FROM pedidos WHERE id = ?')
      .get(id) as PedidoRow;
    const itens = db
      .prepare('SELECT id, pedido_id, produto_id, produto_nome, unidade, quantidade, preco_unitario, subtotal FROM pedido_itens WHERE pedido_id = ?')
      .all(id) as PedidoItemRow[];

    res.json({ pedido: { ...updated, itens } });
  });

  return router;
}
