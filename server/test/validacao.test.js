import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizarCliente, validarCliente } from '../src/validacao.js';

test('nome: obrigatorio, tamanho minimo/maximo, letras e normalizacao de espacos', () => {
  assert.equal(validarCliente(normalizarCliente({ nome: '' })).valido, false);
  assert.equal(validarCliente(normalizarCliente({ nome: '   ' })).valido, false);
  assert.equal(validarCliente(normalizarCliente({ nome: 'A' })).erros.nome, 'O nome deve ter pelo menos 2 caracteres.');
  assert.equal(validarCliente(normalizarCliente({ nome: '12345' })).erros.nome, 'Informe um nome válido.');
  assert.equal(validarCliente(normalizarCliente({ nome: '---' })).erros.nome, 'Informe um nome válido.');
  assert.equal(
    validarCliente(normalizarCliente({ nome: 'A'.repeat(201) })).erros.nome,
    'O nome deve ter no máximo 200 caracteres.',
  );

  const norm = normalizarCliente({ nome: '  Francinete   Félix  ' });
  assert.equal(norm.nome, 'Francinete Félix');
  assert.equal(validarCliente(norm).valido, true);
});

test('telefone: aceita vazio, formata 10/11 digitos e rejeita padroes invalidos', () => {
  assert.equal(validarCliente(normalizarCliente({ nome: 'Maria Silva', telefone: '' })).valido, true);

  const cel = normalizarCliente({ nome: 'Maria Silva', telefone: '13997123456' });
  assert.equal(cel.telefone, '(13) 99712-3456');
  assert.equal(validarCliente(cel).valido, true);

  const fixo = normalizarCliente({ nome: 'Maria Silva', telefone: '1332214455' });
  assert.equal(fixo.telefone, '(13) 3221-4455');
  assert.equal(validarCliente(fixo).valido, true);

  const invalidos = [
    '1399797979797997979797979', // > 11 digitos
    '139999999', // < 10 digitos
    '13abc99999999', // letras
    '00999991234', // DDD 00
    '10999991234', // DDD 10
    '13812345678', // 11 digitos sem 9 apos DDD
    '11999999999', // local repetido
    '1122222222', // fixo repetido
  ];
  for (const tel of invalidos) {
    const r = validarCliente(normalizarCliente({ nome: 'Maria Silva', telefone: tel }));
    assert.equal(r.valido, false, `Esperava rejeitar telefone "${tel}"`);
    assert.ok(r.erros.telefone, `Esperava erro em erros.telefone para "${tel}"`);
  }
});

test('email: opcional, normaliza minusculas e rejeita formatos invalidos', () => {
  assert.equal(validarCliente(normalizarCliente({ nome: 'Maria Silva', email: '' })).valido, true);

  const norm = normalizarCliente({ nome: 'Maria Silva', email: '  Francinete@Empresa.COM.BR ' });
  assert.equal(norm.email, 'francinete@empresa.com.br');
  assert.equal(validarCliente(norm).valido, true);

  const invalidos = [
    'abc',
    'a@b',
    'a@b.c',
    'a..b@empresa.com',
    'nome sobrenome@empresa.com',
    '@empresa.com',
    'nome@',
    `${'a'.repeat(245)}@empresa.com`,
  ];
  for (const em of invalidos) {
    const r = validarCliente(normalizarCliente({ nome: 'Maria Silva', email: em }));
    assert.equal(r.valido, false, `Esperava rejeitar email "${em}"`);
    assert.ok(r.erros.email, `Esperava erro em erros.email para "${em}"`);
  }
});

test('endereco: opcional, aceita ate 500 chars (incluindo 325) e rejeita acima de 500', () => {
  assert.equal(validarCliente(normalizarCliente({ nome: 'Maria Silva', endereco: '' })).valido, true);
  assert.equal(
    validarCliente(normalizarCliente({ nome: 'Fernanda Ribeiro Campos', endereco: 'x'.repeat(325) })).valido,
    true,
  );
  assert.equal(
    validarCliente(normalizarCliente({ nome: 'Maria Silva', endereco: 'x'.repeat(500) })).valido,
    true,
  );
  const r = validarCliente(normalizarCliente({ nome: 'Maria Silva', endereco: 'x'.repeat(501) }));
  assert.equal(r.valido, false);
  assert.equal(r.erros.endereco, 'O endereço deve ter no máximo 500 caracteres.');
});

test('retorna multiplos erros simultaneamente por campo', () => {
  const r = validarCliente(
    normalizarCliente({
      nome: '123',
      telefone: '1399797979797997979797979',
      email: 'email-invalido',
      endereco: 'a'.repeat(501),
    }),
  );
  assert.equal(r.valido, false);
  assert.ok(r.erros.nome);
  assert.ok(r.erros.telefone);
  assert.ok(r.erros.email);
  assert.ok(r.erros.endereco);
});
