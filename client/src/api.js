async function tratar(resposta) {
  if (resposta.status === 204) return null;
  const corpo = await resposta.json().catch(() => ({}));
  if (!resposta.ok) throw new Error(corpo.erro || 'Algo deu errado.');
  return corpo;
}

export function listar(pagina) {
  return fetch(`/api/clientes?pagina=${pagina}`).then(tratar);
}

export function criar(dados) {
  return fetch('/api/clientes', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(dados),
  }).then(tratar);
}

export function atualizar(id, dados) {
  return fetch(`/api/clientes/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(dados),
  }).then(tratar);
}

export function excluir(id) {
  return fetch(`/api/clientes/${id}`, { method: 'DELETE' }).then(tratar);
}

export function importar(arquivo) {
  const form = new FormData();
  form.append('arquivo', arquivo);
  return fetch('/api/clientes/importar', { method: 'POST', body: form }).then(tratar);
}
