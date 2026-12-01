import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { conectar } from './db.js';
import rotas from './rotas.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const porta = process.env.PORT || 3000;

const app = express();
app.disable('x-powered-by');
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});
app.use(express.json());
app.use('/api', rotas);

// Em produção o próprio servidor entrega o front já compilado (client/dist).
const dist = path.resolve(__dirname, '../../client/dist');
if (fs.existsSync(dist)) {
  app.use('/assets', express.static(path.join(dist, 'assets'), { maxAge: '1y', immutable: true }));
  app.use(express.static(dist, { index: false }));
  app.get('*', (_req, res) => {
    res.setHeader('Cache-Control', 'no-cache');
    res.sendFile(path.join(dist, 'index.html'));
  });
}

// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  if (err?.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ erro: 'O arquivo ultrapassa o limite máximo de 5 MB.' });
  }
  if (err?.name === 'MulterError') {
    return res.status(400).json({ erro: 'Erro ao processar o arquivo enviado.' });
  }
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ erro: 'Corpo da requisição JSON inválido.' });
  }
  res.status(500).json({ erro: 'Erro interno no servidor.' });
});

try {
  await conectar();
} catch (e) {
  console.error('Não foi possível conectar ao MongoDB:', e.message);
  process.exit(1);
}

app.listen(porta, () => {
  console.log(`Servidor no ar na porta ${porta}`);
});
