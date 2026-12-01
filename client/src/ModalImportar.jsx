import { useEffect, useRef, useState } from 'react';
import { importar } from './api.js';

function baixarModelo() {
  const conteudo = '\uFEFFnome;telefone;email;endereço\n';
  const blob = new Blob([conteudo], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'modelo-clientes.csv';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function formatarTamanho(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.max(1, Math.round(kb))} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

export default function ModalImportar({ aoFechar, aoImportar }) {
  const [arquivo, setArquivo] = useState(null);
  const [arrastando, setArrastando] = useState(false);
  const [erro, setErro] = useState('');
  const [importando, setImportando] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    function aoTecla(e) {
      if (e.key === 'Escape' && !importando) aoFechar();
    }
    window.addEventListener('keydown', aoTecla);
    return () => window.removeEventListener('keydown', aoTecla);
  }, [aoFechar, importando]);

  function selecionarArquivo(file) {
    if (!file) return;
    setErro('');
    setArquivo(file);
  }

  function limparArquivo() {
    setArquivo(null);
    setErro('');
    if (inputRef.current) inputRef.current.value = '';
  }

  function abrirSeletor() {
    if (!importando) inputRef.current?.click();
  }

  function aoSoltar(e) {
    e.preventDefault();
    e.stopPropagation();
    setArrastando(false);
    if (importando) return;
    const file = e.dataTransfer?.files?.[0];
    selecionarArquivo(file);
  }

  async function enviar(e) {
    e.preventDefault();
    if (!arquivo || importando) return;
    setErro('');
    setImportando(true);
    try {
      const resultado = await importar(arquivo);
      aoImportar(resultado);
    } catch (err) {
      setErro(err.message);
      setImportando(false);
    }
  }

  return (
    <div className="fundo-modal" onClick={() => !importando && aoFechar()}>
      <form className="modal" onClick={(e) => e.stopPropagation()} onSubmit={enviar}>
        <div className="modal-cabecalho">
          <h2>Importar clientes (CSV)</h2>
          <button
            type="button"
            className="modal-fechar"
            aria-label="Fechar janela"
            disabled={importando}
            onClick={aoFechar}
          >
            ×
          </button>
        </div>

        <p className="dica-modal">
          Aceita planilhas <strong>.csv</strong> em UTF-8 ou Excel (Windows-1252), separadas por{' '}
          <code>;</code> ou <code>,</code> (máximo 5 MB). Colunas esperadas:
        </p>

        <div className="lista-colunas">
          <span className="tag-coluna obrigatoria">nome (obrigatória)</span>
          <span className="tag-coluna">telefone</span>
          <span className="tag-coluna">email</span>
          <span className="tag-coluna">endereço</span>
        </div>

        <div>
          <button type="button" className="link" onClick={baixarModelo}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 3v12m0 0-4-4m4 4 4-4M4 17v3h16v-3" />
            </svg>
            Baixar planilha modelo (.csv)
          </button>
        </div>

        <input
          ref={inputRef}
          type="file"
          accept=".csv,text/csv"
          hidden
          disabled={importando}
          onChange={(e) => selecionarArquivo(e.target.files?.[0])}
        />

        {!arquivo ? (
          <div
            role="button"
            tabIndex={importando ? -1 : 0}
            className={`dropzone${arrastando ? ' dropzone-ativa' : ''}`}
            onClick={abrirSeletor}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                abrirSeletor();
              }
            }}
            onDragOver={(e) => {
              e.preventDefault();
              if (!importando) setArrastando(true);
            }}
            onDragLeave={() => setArrastando(false)}
            onDrop={aoSoltar}
          >
            <span className="dropzone-icone" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="17 8 12 3 7 8" />
                <line x1="12" y1="3" x2="12" y2="15" />
              </svg>
            </span>
            <span className="dropzone-titulo">Clique para escolher um arquivo CSV</span>
            <span className="dropzone-subtitulo">
              ou arraste e solte a planilha aqui (máx. 5 MB)
            </span>
          </div>
        ) : (
          <div className="arquivo-card">
            <span className="arquivo-icone" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <line x1="8" y1="13" x2="16" y2="13" />
                <line x1="8" y1="17" x2="13" y2="17" />
              </svg>
            </span>
            <div className="arquivo-info">
              <span className="arquivo-nome" title={arquivo.name}>
                {arquivo.name}
              </span>
              <span className="arquivo-tamanho">{formatarTamanho(arquivo.size)}</span>
            </div>
            <div className="arquivo-acoes">
              <button
                type="button"
                className="btn-acao editar"
                disabled={importando}
                onClick={abrirSeletor}
              >
                Trocar
              </button>
              <button
                type="button"
                className="btn-acao excluir"
                disabled={importando}
                onClick={limparArquivo}
              >
                Remover
              </button>
            </div>
          </div>
        )}

        {erro && <p className="erro">{erro}</p>}

        <div className="acoes-modal">
          <button type="button" className="btn-secundario" disabled={importando} onClick={aoFechar}>
            Cancelar
          </button>
          <button type="submit" className="btn-primario" disabled={!arquivo || importando}>
            {importando ? 'Importando...' : 'Importar'}
          </button>
        </div>
      </form>
    </div>
  );
}
