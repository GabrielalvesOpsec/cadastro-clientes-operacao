const MAPA_ACENTOS = {
  a: '[aáàâãä]',
  e: '[eéèêë]',
  i: '[iíìîï]',
  o: '[oóòôõö]',
  u: '[uúùûü]',
  c: '[cç]',
  n: '[nñ]',
};

export function criarRegexBusca(termo) {
  const normalizado = termo.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  let padrao = '';
  for (const ch of normalizado) {
    const base = ch.toLowerCase();
    padrao += MAPA_ACENTOS[base] || ch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
  return new RegExp(padrao, 'i');
}

export function normalizarCabecalho(cabecalho) {
  return String(cabecalho)
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function decodificarCsv(buffer) {
  let texto;
  try {
    texto = new TextDecoder('utf-8', { fatal: true }).decode(buffer);
  } catch {
    texto = new TextDecoder('windows-1252').decode(buffer);
  }
  return texto.replace(/^\uFEFF/, '');
}
