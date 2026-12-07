import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import { getDb } from './database/db.ts';
import { createAuthRouter } from './server/routes/auth.ts';
import { createPedidosRouter } from './server/routes/pedidos.ts';
import { createProdutosRouter } from './server/routes/produtos.ts';
import { createUploadRouter, UPLOADS_DIR } from './server/routes/upload.ts';

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;

  // Inicializa o banco SQLite e garante tabelas/seed
  getDb();

  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }

  app.use(express.json({ limit: '1mb' }));

  // Servir uploads locais com cabeçalho de segurança
  app.use(
    '/uploads',
    express.static(UPLOADS_DIR, {
      setHeaders: (res) => {
        res.setHeader('X-Content-Type-Options', 'nosniff');
      },
    }),
  );

  // Rotas da API
  app.use('/api/auth', createAuthRouter());
  app.use('/api', createProdutosRouter());
  app.use('/api', createPedidosRouter());
  app.use('/api', createUploadRouter());

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Rota da API não encontrada.' });
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Sabores da Marta rodando em http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Erro fatal ao iniciar o servidor:', err);
  process.exit(1);
});
