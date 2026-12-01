// Padroniza formatação (espaços, máscara de telefone e e-mail em minúsculas)
// dos registros válidos já gravados no MongoDB e lista eventuais registros
// fora do padrão para revisão manual, sem apagar nenhum dado.
import { clientes, fechar } from '../src/db.js';
import { normalizarCliente, validarCliente } from '../src/validacao.js';

try {
  const col = await clientes();
  const docs = await col.find().toArray();

  let padronizados = 0;
  let conformes = 0;
  const invalidos = [];

  for (const doc of docs) {
    const norm = normalizarCliente(doc);
    const val = validarCliente(norm);

    if (!val.valido) {
      invalidos.push({
        id: doc._id,
        nome: doc.nome,
        erros: val.erros,
      });
      continue;
    }

    const mudou =
      (doc.nome ?? '') !== norm.nome ||
      (doc.telefone ?? '') !== norm.telefone ||
      (doc.email ?? '') !== norm.email ||
      (doc.endereco ?? '') !== norm.endereco;

    if (mudou) {
      await col.updateOne({ _id: doc._id }, { $set: norm });
      padronizados += 1;
    } else {
      conformes += 1;
    }
  }

  console.log(`Total analisado: ${docs.length}`);
  console.log(`Padronizados agora: ${padronizados}`);
  console.log(`Já conformes: ${conformes}`);
  console.log(`Fora do padrão (revisão manual): ${invalidos.length}`);

  if (invalidos.length) {
    console.log('\nRegistros fora do padrão:');
    for (const item of invalidos) {
      console.log(`- [${item.id}] ${item.nome}: ${JSON.stringify(item.erros)}`);
    }
  }
} catch (e) {
  console.error('Falha ao padronizar a base:', e.message);
  process.exitCode = 1;
} finally {
  await fechar();
}
