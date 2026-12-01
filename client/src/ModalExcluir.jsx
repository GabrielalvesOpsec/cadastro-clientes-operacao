import { useEffect, useState } from 'react';
import { excluir } from './api.js';

export default function ModalExcluir({ cliente, aoFechar, aoConfirmar }) {
  const [excluindo, setExcluindo] = useState(false);
  const [erro, setErro] = useState('');

  useEffect(() => {
    function aoTecla(e) {
      if (e.key === 'Escape' && !excluindo) aoFechar();
    }
    window.addEventListener('keydown', aoTecla);
    return () => window.removeEventListener('keydown', aoTecla);
  }, [aoFechar, excluindo]);

  async function confirmar() {
    if (excluindo) return;
    setErro('');
    setExcluindo(true);
    try {
      await excluir(cliente.id);
      aoConfirmar(cliente.nome);
    } catch (err) {
      setErro(err.message);
      setExcluindo(false);
    }
  }

  return (
    <div className="fundo-modal" onClick={() => !excluindo && aoFechar()}>
      <div className="modal" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <div className="modal-cabecalho">
          <h2>Excluir cliente</h2>
          <button
            type="button"
            className="modal-fechar"
            aria-label="Fechar janela"
            disabled={excluindo}
            onClick={aoFechar}
          >
            ×
          </button>
        </div>

        <p className="dica-modal">
          Tem certeza que deseja excluir este cliente? Essa ação remove o registro do sistema e não
          pode ser desfeita.
        </p>

        <div className="resumo-excluir">
          <strong>{cliente.nome}</strong>
          {cliente.telefone && <span>{cliente.telefone}</span>}
          {cliente.email && <span>{cliente.email}</span>}
        </div>

        {erro && <p className="erro">{erro}</p>}

        <div className="acoes-modal">
          <button type="button" className="btn-secundario" disabled={excluindo} onClick={aoFechar}>
            Cancelar
          </button>
          <button type="button" className="btn-perigo" disabled={excluindo} onClick={confirmar}>
            {excluindo ? 'Excluindo...' : 'Excluir'}
          </button>
        </div>
      </div>
    </div>
  );
}
