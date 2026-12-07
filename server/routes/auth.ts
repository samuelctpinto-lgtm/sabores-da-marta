import { Router } from 'express';
import { getDb } from '../../database/db.ts';
import {
  extractBearerToken,
  hashPassword,
  signSessionToken,
  timingSafeCompareStrings,
  verifyPassword,
  verifySessionToken,
} from '../auth.ts';

interface AdminRow {
  id: number;
  email: string;
  nome: string;
  password_hash: string;
}

export function createAuthRouter(): Router {
  const router = Router();

  router.get('/status', (req, res) => {
    const db = getDb();
    const envPassword = process.env.ADMIN_PASSWORD?.trim() ?? '';
    const adminCount = (db.prepare('SELECT COUNT(*) AS total FROM admins').get() as { total: number }).total;
    const needsSetup = envPassword.length === 0 && adminCount === 0;

    const token = extractBearerToken(req);
    const payload = token ? verifySessionToken(token) : null;

    res.json({
      needsSetup,
      authenticated: Boolean(payload),
      admin: payload ? { id: payload.sub, email: payload.email, nome: payload.nome } : null,
    });
  });

  router.post('/setup', (req, res) => {
    const envPassword = process.env.ADMIN_PASSWORD?.trim() ?? '';
    if (envPassword.length > 0) {
      res.status(403).json({ error: 'Acesso administrativo já configurado via variáveis de ambiente.' });
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const nome = typeof body.nome === 'string' ? body.nome.trim() : 'Marta';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (nome.length < 2 || nome.length > 120) {
      res.status(400).json({ error: 'Informe um nome válido (mínimo 2 caracteres).' });
      return;
    }
    if (email.length < 3 || email.length > 160) {
      res.status(400).json({ error: 'Informe um e-mail ou usuário válido (mínimo 3 caracteres).' });
      return;
    }
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'A senha deve ter pelo menos 6 caracteres.' });
      return;
    }

    const db = getDb();
    const passwordHash = hashPassword(password);

    try {
      const created = db.transaction(() => {
        const countRow = db.prepare('SELECT COUNT(*) AS total FROM admins').get() as { total: number };
        if (countRow.total > 0) {
          return null;
        }
        const info = db
          .prepare('INSERT INTO admins (email, nome, password_hash) VALUES (?, ?, ?)')
          .run(email, nome, passwordHash);
        return {
          id: Number(info.lastInsertRowid),
          email,
          nome,
        };
      })();

      if (!created) {
        res.status(403).json({ error: 'O acesso administrativo já foi configurado anteriormente.' });
        return;
      }

      const token = signSessionToken({ sub: created.id, email: created.email, nome: created.nome });
      res.status(201).json({
        token,
        admin: created,
      });
    } catch {
      res.status(500).json({ error: 'Não foi possível concluir o cadastro inicial.' });
    }
  });

  router.post('/login', (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const emailInput = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const passwordInput = typeof body.password === 'string' ? body.password : '';

    if (!emailInput || !passwordInput) {
      res.status(400).json({ error: 'Informe e-mail/usuário e senha.' });
      return;
    }

    const envPassword = process.env.ADMIN_PASSWORD?.trim() ?? '';
    if (envPassword.length > 0) {
      const envEmail = (process.env.ADMIN_EMAIL?.trim() || 'marta@saboresdamarta.com.br').toLowerCase();
      const emailMatches = timingSafeCompareStrings(emailInput, envEmail);
      const passwordMatches = timingSafeCompareStrings(passwordInput, envPassword);
      if (!emailMatches || !passwordMatches) {
        res.status(401).json({ error: 'E-mail/usuário ou senha inválidos.' });
        return;
      }

      const admin = { id: 1, email: envEmail, nome: 'Marta' };
      const token = signSessionToken({ sub: admin.id, email: admin.email, nome: admin.nome });
      res.json({ token, admin });
      return;
    }

    const db = getDb();
    const row = db
      .prepare('SELECT id, email, nome, password_hash FROM admins WHERE email = ?')
      .get(emailInput) as AdminRow | undefined;

    if (!row || !verifyPassword(passwordInput, row.password_hash)) {
      res.status(401).json({ error: 'E-mail/usuário ou senha inválidos.' });
      return;
    }

    const admin = { id: row.id, email: row.email, nome: row.nome };
    const token = signSessionToken({ sub: admin.id, email: admin.email, nome: admin.nome });
    res.json({ token, admin });
  });

  return router;
}
