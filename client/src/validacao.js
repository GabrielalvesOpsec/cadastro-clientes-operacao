const EMAIL_REGEX =
  /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i;

export function mascararTelefone(valor) {
  const digitos = String(valor || '').replace(/\D/g, '').slice(0, 11);
  if (!digitos) return '';
  if (digitos.length <= 2) return `(${digitos}`;
  if (digitos.length <= 6) return `(${digitos.slice(0, 2)}) ${digitos.slice(2)}`;
  if (digitos.length <= 10) {
    return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 6)}-${digitos.slice(6)}`;
  }
  return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 7)}-${digitos.slice(7)}`;
}

export function validarCampo(campo, valor) {
  const limpo = String(valor || '').trim().replace(/\s+/g, ' ');

  if (campo === 'nome') {
    if (!limpo) return 'O nome é obrigatório.';
    if (limpo.length < 2) return 'O nome deve ter pelo menos 2 caracteres.';
    if (limpo.length > 200) return 'O nome deve ter no máximo 200 caracteres.';
    if (!/\p{L}/u.test(limpo)) return 'Informe um nome válido.';
    return '';
  }

  if (campo === 'telefone') {
    const bruto = String(valor || '').trim();
    if (!bruto) return '';
    if (/[^\d\s()+-]/.test(bruto)) return 'O telefone deve conter apenas números.';
    const digitos = bruto.replace(/\D/g, '');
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
    return '';
  }

  if (campo === 'email') {
    const email = String(valor || '').trim().toLowerCase();
    if (!email) return '';
    if (
      email.length > 254 ||
      /\s/.test(email) ||
      email.includes('..') ||
      !EMAIL_REGEX.test(email) ||
      !/\.[a-z]{2,}$/i.test(email)
    ) {
      return 'Informe um e-mail válido, ex.: nome@dominio.com.br.';
    }
    return '';
  }

  if (campo === 'endereco') {
    if (limpo.length > 500) return 'O endereço deve ter no máximo 500 caracteres.';
    return '';
  }

  return '';
}

export function validarFormulario(dados) {
  const erros = {};
  for (const campo of ['nome', 'telefone', 'email', 'endereco']) {
    const msg = validarCampo(campo, dados[campo]);
    if (msg) erros[campo] = msg;
  }
  return {
    valido: Object.keys(erros).length === 0,
    erros,
  };
}
