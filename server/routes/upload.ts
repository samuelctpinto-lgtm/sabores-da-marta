import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { Router } from 'express';
import multer from 'multer';
import { requireAdminAuth } from '../auth.ts';

export const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');

const ALLOWED_MIME: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

function hasValidImageMagicBytes(buf: Buffer, ext: string): boolean {
  if (buf.length < 12) return false;
  if (ext === '.jpg') {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (ext === '.png') {
    return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  }
  if (ext === '.webp') {
    return (
      buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buf.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  return false;
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 3 * 1024 * 1024, // 3MB
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME[file.mimetype]) {
      cb(new Error('Formato não suportado. Envie uma imagem JPG, PNG ou WEBP.'));
      return;
    }
    cb(null, true);
  },
});

export function createUploadRouter(): Router {
  const router = Router();

  router.post('/upload', requireAdminAuth, (req, res) => {
    upload.single('imagem')(req, res, (err) => {
      if (err) {
        const msg = err instanceof Error ? err.message : 'Falha ao enviar imagem.';
        res.status(400).json({ error: msg });
        return;
      }

      if (!req.file) {
        res.status(400).json({ error: 'Nenhum arquivo de imagem foi selecionado.' });
        return;
      }

      const ext = ALLOWED_MIME[req.file.mimetype];
      if (!ext || !hasValidImageMagicBytes(req.file.buffer, ext)) {
        res.status(400).json({ error: 'Arquivo inválido. Envie uma imagem JPG, PNG ou WEBP legítima.' });
        return;
      }

      if (!fs.existsSync(UPLOADS_DIR)) {
        fs.mkdirSync(UPLOADS_DIR, { recursive: true });
      }

      const filename = `${crypto.randomUUID()}${ext}`;
      const targetPath = path.resolve(UPLOADS_DIR, filename);
      if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
        res.status(400).json({ error: 'Caminho de arquivo inválido.' });
        return;
      }

      fs.writeFileSync(targetPath, req.file.buffer);
      res.status(201).json({ imagem_url: `/uploads/${filename}` });
    });
  });

  return router;
}
