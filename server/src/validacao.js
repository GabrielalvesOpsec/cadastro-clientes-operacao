const EMAIL_REGEX =
  /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i;

export function formatarTelefone(digitos) {
  if (digitos.length === 10) {
    return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 6)}-${digitos.slice(6)}`;
  }
  if (digitos.length === 11) {
    return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 7)}-${digitos.slice(7)}`;
  }
  return digitos;
}

export function normalizarCliente(body) {
  const texto = (v) => (typeof v === 'string' ? v.trim() : '');
  const colapsarEspacos = (v) => texto(v).replace(/\s+/g, ' ');

  const telBruto = texto(body?.telefone);
  let telefone = telBruto;
  if (telBruto && !/[^\d\s()+-]/.test(telBruto)) {
    const digitos = telBruto.replace(/\D/g, '');
    if (digitos.length === 10 || digitos.length === 11) {
      telefone = formatarTelefone(digitos);
    }
  }

  return {
    nome: colapsarEspacos(body?.nome),
    telefone,
    email: texto(body?.email).toLowerCase(),
    endereco: colapsarEspacos(body?.endereco),
  };
}

export function validarNome(nome) {
  if (!nome) return 'O nome é obrigatório.';
  if (nome.length < 2) return 'O nome deve ter pelo menos 2 caracteres.';
  if (nome.length > 200) return 'O nome deve ter no máximo 200 caracteres.';
  if (!/\p{L}/u.test(nome)) return 'Informe um nome válido.';
  return null;
}

export function validarTelefone(telefone) {
  if (!telefone) return null;
  if (/[^\d\s()+-]/.test(telefone)) return 'O telefone deve conter apenas números.';
  const digitos = telefone.replace(/\D/g, '');
  if (digitos.length !== 10 && digitos.length !== 11) {
    return 'Informe um telefone válido com DDD (10 ou 11 dígitos), ex.: (13) 99123-4567.';
  }
  const ddd = digitos.slice(0, 2);
  const local = digitos.slice(2);
  if (!/^[1-9][1-9]$/.test(ddd)) {
    return 'Informe um telefone válido com DDD (10 ou 11 dígitos), ex.: (13) 99123-4567.';
  }
  if (digitos.length === 11 && digitos[2] !== '9') {
    return 'Informe um celular válido iniciando com 9 após o DDD, ex.: (13) 99123-4567.';
  }
  if (/^(\d)\1+$/.test(local)) {
    return 'Informe um telefone válido com DDD (10 ou 11 dígitos), ex.: (13) 99123-4567.';
  }
  return null;
}

export function validarEmail(email) {
  if (!email) return null;
  if (
    email.length > 254 ||
    /\s/.test(email) ||
    email.includes('..') ||
    !EMAIL_REGEX.test(email) ||
    !/\.[a-z]{2,}$/i.test(email)
  ) {
    return 'Informe um e-mail válido, ex.: nome@dominio.com.br.';
  }
  return null;
}

export function validarEndereco(endereco) {
  if (!endereco) return null;
  if (endereco.length > 500) return 'O endereço deve ter no máximo 500 caracteres.';
  return null;
}

export function validarCliente(dados) {
  const erros = {};
  const errNome = validarNome(dados.nome);
  const errTel = validarTelefone(dados.telefone);
  const errEmail = validarEmail(dados.email);
  const errEnd = validarEndereco(dados.endereco);

  if (errNome) erros.nome = errNome;
  if (errTel) erros.telefone = errTel;
  if (errEmail) erros.email = errEmail;
  if (errEnd) erros.endereco = errEnd;

  const primeiroErro = errNome || errTel || errEmail || errEnd || null;
  return {
    valido: !primeiroErro,
    erros,
    erro: primeiroErro,
  };
}
