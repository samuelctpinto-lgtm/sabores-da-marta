import { Router } from 'express';
import { getDb } from '../../database/db.ts';
import { requireAdminAuth } from '../auth.ts';
import { validateProductInput } from '../validation.ts';

export interface ProdutoRow {
  id: number;
  nome: string;
  categoria: 'doce' | 'salgado';
  descricao: string;
  preco: number;
  unidade: string;
  imagem_url: string;
  estoque: number;
  disponivel: number;
  criado_em: string;
}

function serializeProduto(row: ProdutoRow) {
  return {
    ...row,
    disponivel: Boolean(row.disponivel),
  };
}

function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, '\\$&');
}

export function createProdutosRouter(): Router {
  const router = Router();

  // Vitrine pública: apenas itens ativos e com estoque disponível
  router.get('/produtos', (req, res) => {
    const db = getDb();
    const categoria = typeof req.query.categoria === 'string' ? req.query.categoria.trim().toLowerCase() : '';
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';

    const conditions: string[] = ['disponivel = 1', 'estoque > 0'];
    const params: unknown[] = [];

    if (categoria === 'doce' || categoria === 'salgado') {
      conditions.push('categoria = ?');
      params.push(categoria);
    }

    if (q.length > 0) {
      conditions.push("(nome LIKE ? ESCAPE '\\' OR descricao LIKE ? ESCAPE '\\')");
      const pattern = `%${escapeLike(q)}%`;
      params.push(pattern, pattern);
    }

    const sql = `
      SELECT id, nome, categoria, descricao, preco, unidade, imagem_url, estoque, disponivel, criado_em
      FROM produtos
      WHERE ${conditions.join(' AND ')}
      ORDER BY id DESC
    `;

    const rows = db.prepare(sql).all(...params) as ProdutoRow[];
    res.json({ produtos: rows.map(serializeProduto) });
  });

  // Painel Admin: todos os produtos com filtro por status (todos | disponiveis | esgotados)
  router.get('/admin/produtos', requireAdminAuth, (req, res) => {
    const db = getDb();
    const status = typeof req.query.status === 'string' ? req.query.status.trim().toLowerCase() : 'todos';
    const categoria = typeof req.query.categoria === 'string' ? req.query.categoria.trim().toLowerCase() : '';
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';

    const conditions: string[] = [];
    const params: unknown[] = [];

    if (status === 'disponiveis') {
      conditions.push('disponivel = 1 AND estoque > 0');
    } else if (status === 'esgotados') {
      conditions.push('(disponivel = 0 OR estoque = 0)');
    }

    if (categoria === 'doce' || categoria === 'salgado') {
      conditions.push('categoria = ?');
      params.push(categoria);
    }

    if (q.length > 0) {
      conditions.push("(nome LIKE ? ESCAPE '\\' OR descricao LIKE ? ESCAPE '\\')");
      const pattern = `%${escapeLike(q)}%`;
      params.push(pattern, pattern);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const sql = `
      SELECT id, nome, categoria, descricao, preco, unidade, imagem_url, estoque, disponivel, criado_em
      FROM produtos
      ${whereClause}
      ORDER BY id DESC
    `;

    const rows = db.prepare(sql).all(...params) as ProdutoRow[];
    res.json({ produtos: rows.map(serializeProduto) });
  });

  // Painel Admin: cadastrar novo produto
  router.post('/produtos', requireAdminAuth, (req, res) => {
    const validation = validateProductInput(req.body);
    if (!validation.ok || !validation.data) {
      res.status(400).json({ error: validation.error });
      return;
    }

    const data = validation.data;
    const db = getDb();

    const info = db
      .prepare(`
        INSERT INTO produtos (nome, categoria, descricao, preco, unidade, imagem_url, estoque, disponivel)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        data.nome,
        data.categoria,
        data.descricao,
        data.preco,
        data.unidade,
        data.imagem_url,
        data.estoque,
        data.disponivel ? 1 : 0,
      );

    const created = db
      .prepare('SELECT id, nome, categoria, descricao, preco, unidade, imagem_url, estoque, disponivel, criado_em FROM produtos WHERE id = ?')
      .get(Number(info.lastInsertRowid)) as ProdutoRow;

    res.status(201).json({ produto: serializeProduto(created) });
  });

  // Painel Admin: atualizar produto completo
  router.put('/produtos/:id', requireAdminAuth, (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Identificador de produto inválido.' });
      return;
    }

    const db = getDb();
    const existing = db.prepare('SELECT id FROM produtos WHERE id = ?').get(id);
    if (!existing) {
      res.status(404).json({ error: 'Produto não encontrado.' });
      return;
    }

    const validation = validateProductInput(req.body);
    if (!validation.ok || !validation.data) {
      res.status(400).json({ error: validation.error });
      return;
    }

    const data = validation.data;
    db.prepare(`
      UPDATE produtos
      SET nome = ?, categoria = ?, descricao = ?, preco = ?, unidade = ?, imagem_url = ?, estoque = ?, disponivel = ?
      WHERE id = ?
    `).run(
      data.nome,
      data.categoria,
      data.descricao,
      data.preco,
      data.unidade,
      data.imagem_url,
      data.estoque,
      data.disponivel ? 1 : 0,
      id,
    );

    const updated = db
      .prepare('SELECT id, nome, categoria, descricao, preco, unidade, imagem_url, estoque, disponivel, criado_em FROM produtos WHERE id = ?')
      .get(id) as ProdutoRow;

    res.json({ produto: serializeProduto(updated) });
  });

  // Painel Admin: alternar disponibilidade rapidamente ou ajustar estoque
  router.patch('/produtos/:id/disponibilidade', requireAdminAuth, (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Identificador de produto inválido.' });
      return;
    }

    const db = getDb();
    const current = db
      .prepare('SELECT id, estoque, disponivel FROM produtos WHERE id = ?')
      .get(id) as { id: number; estoque: number; disponivel: number } | undefined;

    if (!current) {
      res.status(404).json({ error: 'Produto não encontrado.' });
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    let nextEstoque = current.estoque;
    if (body.estoque !== undefined) {
      const parsedEstoque = Number(body.estoque);
      if (!Number.isInteger(parsedEstoque) || parsedEstoque < 0 || parsedEstoque > 100000) {
        res.status(400).json({ error: 'Estoque inválido.' });
        return;
      }
      nextEstoque = parsedEstoque;
    }

    let nextDisponivel =
      typeof body.disponivel === 'boolean' ? body.disponivel : current.disponivel === 0;

    if (nextDisponivel && nextEstoque === 0) {
      nextEstoque = 5;
    }
    if (nextEstoque === 0) {
      nextDisponivel = false;
    }

    db.prepare('UPDATE produtos SET disponivel = ?, estoque = ? WHERE id = ?').run(
      nextDisponivel ? 1 : 0,
      nextEstoque,
      id,
    );

    const updated = db
      .prepare('SELECT id, nome, categoria, descricao, preco, unidade, imagem_url, estoque, disponivel, criado_em FROM produtos WHERE id = ?')
      .get(id) as ProdutoRow;

    res.json({ produto: serializeProduto(updated) });
  });

  // Painel Admin: excluir produto
  router.delete('/produtos/:id', requireAdminAuth, (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Identificador de produto inválido.' });
      return;
    }

    const db = getDb();
    const result = db.prepare('DELETE FROM produtos WHERE id = ?').run(id);
    if (result.changes === 0) {
      res.status(404).json({ error: 'Produto não encontrado.' });
      return;
    }

    res.json({ deletedId: id });
  });

  return router;
}
