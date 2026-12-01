import { Router } from 'express';
import multer from 'multer';
import Papa from 'papaparse';
import { randomUUID } from 'node:crypto';
import { clientes } from './db.js';
import { criarRegexBusca, decodificarCsv, normalizarCabecalho } from './utilitarios.js';
import { normalizarCliente, validarCliente } from './validacao.js';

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

rotas.get('/saude', (_req, res) => {
  res.json({ ok: true });
});

function buscarPagina(col, filtro, pagina) {
  return col
    .find(filtro)
    .collation({ locale: 'pt', strength: 1 })
    .sort({ nome: 1, _id: 1 })
    .skip((pagina - 1) * TAMANHO_PAGINA)
    .limit(TAMANHO_PAGINA)
    .toArray();
}

rotas.get('/clientes', async (req, res, next) => {
  try {
    if (req.query.busca !== undefined && typeof req.query.busca !== 'string') {
      return res.status(400).json({ erro: 'Parâmetro de busca inválido.' });
    }
    const busca = (req.query.busca || '').trim().slice(0, 200);
    const filtro = busca ? { nome: { $regex: criarRegexBusca(busca) } } : {};
    const paginaSolicitada = Math.max(1, parseInt(req.query.pagina, 10) || 1);

    const col = await clientes();
    const [total, totalBase, itensIniciais] = await Promise.all([
      busca ? col.countDocuments(filtro) : col.estimatedDocumentCount(),
      busca ? col.estimatedDocumentCount() : Promise.resolve(null),
      buscarPagina(col, filtro, paginaSolicitada),
    ]);

    const totalGeral = busca ? totalBase : total;
    const paginas = Math.max(1, Math.ceil(total / TAMANHO_PAGINA));
    const pagina = Math.min(paginaSolicitada, paginas);
    const itens = pagina === paginaSolicitada ? itensIniciais : await buscarPagina(col, filtro, pagina);

    res.json({
      itens: itens.map(paraApi),
      total,
      totalGeral,
      pagina,
      paginas,
    });
  } catch (e) {
    next(e);
  }
});

rotas.post('/clientes', async (req, res, next) => {
  try {
    const dados = normalizarCliente(req.body);
    const { valido, erro, erros } = validarCliente(dados);
    if (!valido) return res.status(400).json({ erro, erros });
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
    const dados = normalizarCliente(req.body);
    const { valido, erro, erros } = validarCliente(dados);
    if (!valido) return res.status(400).json({ erro, erros });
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

    const nomeArquivo = (req.file.originalname || '').toLowerCase();
    const ehCsv = nomeArquivo.endsWith('.csv') || req.file.mimetype === 'text/csv';
    if (!ehCsv) {
      return res.status(400).json({ erro: 'Formato inválido. Envie uma planilha no formato .csv.' });
    }

    const conteudo = decodificarCsv(req.file.buffer);
    const { data, meta } = Papa.parse(conteudo, {
      header: true,
      skipEmptyLines: 'greedy',
      transformHeader: normalizarCabecalho,
    });

    if (!meta?.fields?.includes('nome')) {
      return res.status(400).json({ erro: 'A planilha CSV precisa conter a coluna obrigatória "nome".' });
    }

    const docs = [];
    let ignorados = 0;
    for (const linha of data) {
      const dados = normalizarCliente({
        nome: linha.nome,
        telefone: linha.telefone,
        email: linha.email ?? linha['e-mail'],
        endereco: linha.endereco,
      });
      const { valido } = validarCliente(dados);
      if (!valido) {
        ignorados += 1;
        continue;
      }
      docs.push({
        _id: randomUUID(),
        ...dados,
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
