// Restaura o backup da base da Operação (dados/base-operacao/clientes.bson)
// somente se a coleção "clientes" estiver vazia. Pode ser usado também
// contra outro banco, definindo MONGODB_URI (ex.: um cluster no Atlas).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BSON } from 'mongodb';
import { clientes, fechar } from '../src/db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const arquivo = path.resolve(__dirname, '../../dados/base-operacao/clientes.bson');

function lerBson(buf) {
  const docs = [];
  let pos = 0;
  while (pos < buf.length) {
    const tamanho = buf.readInt32LE(pos);
    docs.push(BSON.deserialize(buf.subarray(pos, pos + tamanho)));
    pos += tamanho;
  }
  return docs;
}

try {
  const col = await clientes();
  if ((await col.countDocuments()) > 0) {
    console.log('A base já possui clientes; nada a restaurar.');
  } else {
    const docs = lerBson(fs.readFileSync(arquivo));
    await col.insertMany(docs);
    console.log(`Base restaurada: ${docs.length} clientes.`);
  }
} catch (e) {
  console.error('Falha ao restaurar a base:', e.message);
  process.exitCode = 1;
} finally {
  await fechar();
}
