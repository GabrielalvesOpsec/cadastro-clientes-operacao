import { MongoClient } from 'mongodb';

const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017';
const nomeBanco = process.env.MONGODB_DB || 'operacao';

const client = new MongoClient(uri, { serverSelectionTimeoutMS: 8000 });
let conectado = false;

export async function conectar() {
  if (!conectado) {
    await client.connect();
    conectado = true;
  }
  return client.db(nomeBanco);
}

export async function clientes() {
  const db = await conectar();
  return db.collection('clientes');
}

export async function fechar() {
  await client.close();
}
