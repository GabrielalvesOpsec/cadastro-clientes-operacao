import { Router } from 'express';
import multer from 'multer';
import Papa from 'papaparse';
import { randomUUID } from 'node:crypto';
import { clientes } from './db.js';

const rotas = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
});

const TAMANHO_PAGINA = 20;

function paraApi(doc) {
  return {
    id: doc._id,
    nome: doc.nome,
    telefone: doc.telefone ?? '',
    email: doc.email ?? '',
    endereco: doc.endereco ?? '',
  };
}

function lerCorpo(body) {
  const texto = (v) => (typeof v === 'string' ? v.trim() : '');
  return {
    nome: texto(body?.nome),
    telefone: texto(body?.telefone),
    email: texto(body?.email),
    endereco: texto(body?.endereco),
  };
}

function validar(dados) {
  if (!dados.nome) return 'O nome é obrigatório.';
  if (dados.nome.length > 200) return 'O nome é grande demais.';
  return null;
}

rotas.get('/saude', (_req, res) => {
  res.json({ ok: true });
});

rotas.get('/clientes', async (req, res, next) => {
  try {
    const pagina = Math.max(1, parseInt(req.query.pagina, 10) || 1);
    const col = await clientes();
    const total = await col.countDocuments();
    const itens = await col
      .find()
      .collation({ locale: 'pt', strength: 1 })
      .sort({ nome: 1, _id: 1 })
      .skip((pagina - 1) * TAMANHO_PAGINA)
      .limit(TAMANHO_PAGINA)
      .toArray();
    res.json({
      itens: itens.map(paraApi),
      total,
      pagina,
      paginas: Math.max(1, Math.ceil(total / TAMANHO_PAGINA)),
    });
  } catch (e) {
    next(e);
  }
});

rotas.post('/clientes', async (req, res, next) => {
  try {
    const dados = lerCorpo(req.body);
    const erro = validar(dados);
    if (erro) return res.status(400).json({ erro });
    const col = await clientes();
    const doc = { _id: randomUUID(), ...dados };
    await col.insertOne(doc);
    res.status(201).json(paraApi(doc));
  } catch (e) {
    next(e);
  }
});

rotas.put('/clientes/:id', async (req, res, next) => {
  try {
    const dados = lerCorpo(req.body);
    const erro = validar(dados);
    if (erro) return res.status(400).json({ erro });
    const col = await clientes();
    const r = await col.findOneAndUpdate(
      { _id: req.params.id },
      { $set: dados },
      { returnDocument: 'after' },
    );
    if (!r) return res.status(404).json({ erro: 'Cliente não encontrado.' });
    res.json(paraApi(r));
  } catch (e) {
    next(e);
  }
});

rotas.delete('/clientes/:id', async (req, res, next) => {
  try {
    const col = await clientes();
    const r = await col.deleteOne({ _id: req.params.id });
    if (!r.deletedCount) return res.status(404).json({ erro: 'Cliente não encontrado.' });
    res.status(204).end();
  } catch (e) {
    next(e);
  }
});

rotas.post('/clientes/importar', upload.single('arquivo'), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ erro: 'Envie um arquivo CSV.' });

    const conteudo = req.file.buffer.toString('utf8');
    const { data } = Papa.parse(conteudo, {
      header: true,
      skipEmptyLines: true,
      transformHeader: (h) => h.trim().toLowerCase(),
    });

    const docs = [];
    let ignorados = 0;
    for (const linha of data) {
      const nome = (linha.nome ?? '').trim();
      if (!nome) {
        ignorados += 1;
        continue;
      }
      docs.push({
        _id: randomUUID(),
        nome,
        telefone: (linha.telefone ?? '').trim(),
        email: (linha.email ?? linha['e-mail'] ?? '').trim(),
        endereco: (linha.endereco ?? linha['endereço'] ?? '').trim(),
      });
    }

    if (docs.length) {
      const col = await clientes();
      await col.insertMany(docs);
    }
    res.json({ importados: docs.length, ignorados });
  } catch (e) {
    next(e);
  }
});

export default rotas;
