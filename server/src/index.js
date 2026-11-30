import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { conectar } from './db.js';
import rotas from './rotas.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const porta = process.env.PORT || 3000;

const app = express();
app.use(express.json());
app.use('/api', rotas);

// Em produção o próprio servidor entrega o front já compilado (client/dist).
const dist = path.resolve(__dirname, '../../client/dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get('*', (_req, res) => res.sendFile(path.join(dist, 'index.html')));
}

// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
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
