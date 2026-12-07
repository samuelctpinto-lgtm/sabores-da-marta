import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';

const DB_DIR = path.resolve(process.cwd(), 'database');
const DB_PATH = path.join(DB_DIR, 'sabores_da_marta.db');
const SCHEMA_PATH = path.join(DB_DIR, 'schema.sql');

let dbInstance: Database.Database | null = null;

export function getDb(): Database.Database {
  if (dbInstance) {
    return dbInstance;
  }

  if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
  }

  const db = new Database(DB_PATH);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  const schemaSql = fs.readFileSync(SCHEMA_PATH, 'utf-8');
  db.exec(schemaSql);

  seedInitialData(db);

  dbInstance = db;
  return db;
}

function seedInitialData(db: Database.Database): void {
  const countRow = db.prepare('SELECT COUNT(*) AS total FROM produtos').get() as { total: number };
  if (countRow.total > 0) {
    return;
  }

  const insertProduto = db.prepare(`
    INSERT INTO produtos (nome, categoria, descricao, preco, unidade, imagem_url, estoque, disponivel)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const seedProdutos = [
    {
      nome: 'Coxinha de Frango com Catupiry',
      categoria: 'salgado',
      descricao: 'Massa leve de batata com recheio cremoso de frango desfiado e requeijão original, empanada na hora.',
      preco: 95.0,
      unidade: 'cento',
      imagem_url: '/src/assets/images/salgado_coxinha_cento_1796664200485.jpg',
      estoque: 12,
      disponivel: 1,
    },
    {
      nome: 'Brigadeiro Gourmet Belga',
      categoria: 'doce',
      descricao: 'Feito com chocolate meio amargo 54% cacau e confeitos belgas em forminhas artesanais.',
      preco: 135.0,
      unidade: 'cento',
      imagem_url: '/src/assets/images/doce_brigadeiro_gourmet_1796664198833.jpg',
      estoque: 10,
      disponivel: 1,
    },
    {
      nome: 'Empada Artesanal de Palmito e Frango',
      categoria: 'salgado',
      descricao: 'Massa podre que derrete na boca com recheio bem temperado de palmito pupunha ou frango cremoso.',
      preco: 8.5,
      unidade: 'unidade',
      imagem_url: '/src/assets/images/salgado_empada_forno_1796664199747.jpg',
      estoque: 24,
      disponivel: 1,
    },
    {
      nome: 'Bolo Ninho com Morangos Frescos',
      categoria: 'doce',
      descricao: 'Pão de ló amanteigado em camadas generosas de creme de Leite Ninho e morangos selecionados.',
      preco: 16.0,
      unidade: 'fatia',
      imagem_url: '/src/assets/images/doce_bolo_morango_1796664199851.jpg',
      estoque: 8,
      disponivel: 1,
    },
    {
      nome: 'Pudim de Leite Condensado Clássico',
      categoria: 'doce',
      descricao: 'Textura lisa sem furinhos, cozido em banho-maria lento com calda de caramelo âmbar.',
      preco: 78.0,
      unidade: 'unidade',
      imagem_url: '/src/assets/images/doce_pudim_caramelo_1796664199994.jpg',
      estoque: 5,
      disponivel: 1,
    },
    {
      nome: 'Quibe Recheado com Requeijão',
      categoria: 'salgado',
      descricao: 'Receita tradicional com hortelã fresca, trigo hidratado e centro macio de requeijão cremoso.',
      preco: 90.0,
      unidade: 'cento',
      imagem_url: '',
      estoque: 0,
      disponivel: 0,
    },
  ];

  const runSeed = db.transaction(() => {
    for (const item of seedProdutos) {
      insertProduto.run(
        item.nome,
        item.categoria,
        item.descricao,
        item.preco,
        item.unidade,
        item.imagem_url,
        item.estoque,
        item.disponivel,
      );
    }

    const orderCount = db.prepare('SELECT COUNT(*) AS total FROM pedidos').get() as { total: number };
    if (orderCount.total === 0) {
      const orderResult = db
        .prepare(`
          INSERT INTO pedidos (cliente_nome, cliente_telefone, observacoes, total_estimado, status)
          VALUES (?, ?, ?, ?, ?)
        `)
        .run(
          'Mariana Oliveira',
          '(11) 98765-4321',
          'Retirada sábado às 15h para aniversário infantil.',
          230.0,
          'confirmado',
        );

      const pedidoId = Number(orderResult.lastInsertRowid);
      const insertItem = db.prepare(`
        INSERT INTO pedido_itens (pedido_id, produto_id, produto_nome, unidade, quantidade, preco_unitario, subtotal)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `);
      insertItem.run(pedidoId, 1, 'Coxinha de Frango com Catupiry', 'cento', 1, 95.0, 95.0);
      insertItem.run(pedidoId, 2, 'Brigadeiro Gourmet Belga', 'cento', 1, 135.0, 135.0);
    }
  });

  runSeed();
}
