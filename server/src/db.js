import { MongoClient } from 'mongodb';

const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017';
const nomeBanco = process.env.MONGODB_DB || 'operacao';

const client = new MongoClient(uri, { serverSelectionTimeoutMS: 8000 });
let conectado = false;

export async function conectar() {
  const db = client.db(nomeBanco);
  if (!conectado) {
    await client.connect();
    await db.collection('clientes').createIndex(
      { nome: 1, _id: 1 },
      { name: 'idx_nome_pt', collation: { locale: 'pt', strength: 1 } },
    );
    conectado = true;
  }
  return db;
}

export async function clientes() {
  const db = await conectar();
  return db.collection('clientes');
}

export async function fechar() {
  await client.close();
}
