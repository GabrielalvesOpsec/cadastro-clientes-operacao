import { useState } from 'react';
import { criar, atualizar } from './api.js';

const vazio = { nome: '', telefone: '', email: '', endereco: '' };

export default function ModalCliente({ cliente, aoFechar, aoSalvar }) {
  const editando = Boolean(cliente);
  const [dados, setDados] = useState(editando ? { ...cliente } : vazio);
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);

  const mudar = (campo) => (e) => setDados({ ...dados, [campo]: e.target.value });

  async function enviar(e) {
    e.preventDefault();
    setErro('');
    setSalvando(true);
    try {
      if (editando) await atualizar(cliente.id, dados);
      else await criar(dados);
      aoSalvar();
    } catch (err) {
      setErro(err.message);
      setSalvando(false);
    }
  }

  return (
    <div className="fundo-modal" onClick={aoFechar}>
      <form className="modal" onClick={(e) => e.stopPropagation()} onSubmit={enviar}>
        <h2>{editando ? 'Editar cliente' : 'Novo cliente'}</h2>

        <label>
          Nome
          <input value={dados.nome} onChange={mudar('nome')} autoFocus />
        </label>
        <label>
          Telefone
          <input value={dados.telefone} onChange={mudar('telefone')} />
        </label>
        <label>
          E-mail
          <input value={dados.email} onChange={mudar('email')} />
        </label>
        <label>
          Endereço
          <input value={dados.endereco} onChange={mudar('endereco')} />
        </label>

        {erro && <p className="erro">{erro}</p>}

        <div className="acoes-modal">
          <button type="button" className="secundario" onClick={aoFechar}>
            Cancelar
          </button>
          <button type="submit" disabled={salvando}>
            Salvar
          </button>
        </div>
      </form>
    </div>
  );
}
