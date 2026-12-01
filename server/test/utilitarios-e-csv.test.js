import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Papa from 'papaparse';
import { criarRegexBusca, decodificarCsv, normalizarCabecalho } from '../src/utilitarios.js';
import { normalizarCliente, validarCliente } from '../src/validacao.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const pastaDados = path.resolve(__dirname, '../../dados');

test('criarRegexBusca: ignora acentos, maiusculas e escapa metacaracteres', () => {
  const reKatia = criarRegexBusca('katia');
  assert.equal(reKatia.test('Eduardo Kátia Machado Andrade'), true);

  const reVinicius = criarRegexBusca('vinicius');
  assert.equal(reVinicius.test('Marcos Vinícius Duarte'), true);

  const reEspecial = criarRegexBusca('([*\\');
  assert.equal(reEspecial.test('([*\\ teste'), true);
  assert.equal(reEspecial.test('Maria Silva'), false);
});

test('decodificarCsv e normalizarCabecalho: suportam UTF-8, BOM e Windows-1252', () => {
  const comBom = Buffer.from('\uFEFFnome;telefone;email;endereço\nAna;13999990000;;Rua A\n', 'utf8');
  const txtBom = decodificarCsv(comBom);
  assert.equal(txtBom.startsWith('nome;'), true);

  assert.equal(normalizarCabecalho(' Endereço '), 'endereco');
  assert.equal(normalizarCabecalho('E-mail'), 'e-mail');

  const abrilBuf = fs.readFileSync(path.join(pastaDados, 'clientes-abril.csv'));
  const abrilTxt = decodificarCsv(abrilBuf);
  assert.equal(abrilTxt.includes('Eduardo Kátia Machado Andrade'), true);
  assert.equal(abrilTxt.includes('nome;telefone;email;endereço'), true);
});

test('planilhas marco e abril passam integralmente na validacao de clientes', () => {
  for (const [arquivo, esperado] of [
    ['clientes-marco.csv', 149],
    ['clientes-abril.csv', 40],
  ]) {
    const conteudo = decodificarCsv(fs.readFileSync(path.join(pastaDados, arquivo)));
    const { data, meta } = Papa.parse(conteudo, {
      header: true,
      skipEmptyLines: 'greedy',
      transformHeader: normalizarCabecalho,
    });
    assert.equal(meta.fields.includes('nome'), true);
    assert.equal(meta.fields.includes('endereco'), true);
    assert.equal(data.length, esperado);

    for (const linha of data) {
      const norm = normalizarCliente({
        nome: linha.nome,
        telefone: linha.telefone,
        email: linha.email ?? linha['e-mail'],
        endereco: linha.endereco,
      });
      const r = validarCliente(norm);
      assert.equal(r.valido, true, `${arquivo} falhou em "${linha.nome}": ${r.erro}`);
    }
  }
});
