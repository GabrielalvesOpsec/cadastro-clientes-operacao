import { useCallback, useEffect, useRef, useState } from 'react';
import { listar } from './api.js';
import ModalCliente from './ModalCliente.jsx';
import ModalExcluir from './ModalExcluir.jsx';
import ModalImportar from './ModalImportar.jsx';
import { validarFormulario } from './validacao.js';

const TAMANHO_PAGINA = 20;

const MAPA_ACENTOS = {
  a: '[aáàâãä]',
  e: '[eéèêë]',
  i: '[iíìîï]',
  o: '[oóòôõö]',
  u: '[uúùûü]',
  c: '[cç]',
  n: '[nñ]',
};

function criarRegexDestaque(termo) {
  const normalizado = termo.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  let padrao = '';
  for (const ch of normalizado) {
    const base = ch.toLowerCase();
    padrao += MAPA_ACENTOS[base] || ch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
  return new RegExp(`(${padrao})`, 'gi');
}

function lerEstadoUrl() {
  const params = new URLSearchParams(window.location.search);
  const busca = (params.get('busca') || '').trim();
  const pagina = Math.max(1, parseInt(params.get('pagina'), 10) || 1);
  return { busca, pagina };
}

function gerarAvatar(nome) {
  const palavras = String(nome || '').trim().split(/\s+/).filter(Boolean);
  let iniciais = '?';
  if (palavras.length === 1) {
    iniciais = palavras[0].slice(0, 2).toUpperCase();
  } else if (palavras.length > 1) {
    iniciais = (palavras[0][0] + palavras[palavras.length - 1][0]).toUpperCase();
  }
  let soma = 0;
  for (const ch of String(nome || '')) soma += ch.charCodeAt(0);
  return { iniciais, cor: soma % 6 };
}

function Destaque({ texto, termo }) {
  const limpo = termo.trim();
  if (!limpo) return <>{texto}</>;
  const partes = texto.split(criarRegexDestaque(limpo));
  return (
    <>
      {partes.map((parte, i) =>
        i % 2 === 1 ? <mark key={i}>{parte}</mark> : <span key={i}>{parte}</span>,
      )}
    </>
  );
}

function CampoTexto({ valor, erro }) {
  if (!valor) {
    return (
      <span className="dado-vazio" aria-label="Não informado">
        —
      </span>
    );
  }
  if (erro) {
    return (
      <span className="valor-invalido" title={erro}>
        {valor}
      </span>
    );
  }
  return <>{valor}</>;
}

export default function App() {
  const inicial = lerEstadoUrl();
  const [dados, setDados] = useState({
    itens: [],
    total: 0,
    totalGeral: 0,
    pagina: inicial.pagina,
    paginas: 1,
  });
  const [pagina, setPagina] = useState(inicial.pagina);
  const [buscaInput, setBuscaInput] = useState(inicial.busca);
  const [busca, setBusca] = useState(inicial.busca);
  const [carregandoInicial, setCarregandoInicial] = useState(true);
  const [atualizando, setAtualizando] = useState(false);
  const [erro, setErro] = useState('');
  const [aviso, setAviso] = useState('');
  const [modal, setModal] = useState(null); // null | { cliente?: {...} }
  const [clienteExcluir, setClienteExcluir] = useState(null);
  const [modalImportar, setModalImportar] = useState(false);
  const reqIdRef = useRef(0);
  const abortRef = useRef(null);

  const carregar = useCallback(async (p, termo) => {
    const reqId = ++reqIdRef.current;
    if (abortRef.current) abortRef.current.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setErro('');
    const atrasoTimer = setTimeout(() => {
      if (reqId === reqIdRef.current) setAtualizando(true);
    }, 150);

    try {
      const r = await listar(p, termo, { signal: controller.signal });
      if (reqId !== reqIdRef.current) return;
      setDados(r);
      if (r.pagina !== p) setPagina(r.pagina);
    } catch (e) {
      if (e.name === 'AbortError' || reqId !== reqIdRef.current) return;
      setErro(e.message);
    } finally {
      clearTimeout(atrasoTimer);
      if (reqId === reqIdRef.current) {
        setCarregandoInicial(false);
        setAtualizando(false);
      }
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      const limpo = buscaInput.trim();
      if (limpo !== busca) {
        setBusca(limpo);
        setPagina(1);
      }
    }, 120);
    return () => clearTimeout(timer);
  }, [buscaInput, busca]);

  useEffect(() => {
    const params = new URLSearchParams();
    if (busca) params.set('busca', busca);
    if (pagina > 1) params.set('pagina', String(pagina));
    const qs = params.toString();
    const novaUrl = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
    window.history.replaceState(null, '', novaUrl);
    carregar(pagina, busca);
  }, [pagina, busca, carregar]);

  useEffect(() => {
    function aoNavegar() {
      const estado = lerEstadoUrl();
      setBuscaInput(estado.busca);
      setBusca(estado.busca);
      setPagina(estado.pagina);
    }
    window.addEventListener('popstate', aoNavegar);
    return () => window.removeEventListener('popstate', aoNavegar);
  }, []);

  function limparBusca() {
    setBuscaInput('');
    setBusca('');
    setPagina(1);
  }

  function aoConcluirExclusao(nomeExcluido) {
    setClienteExcluir(null);
    setAviso(`Cliente "${nomeExcluido}" excluído.`);
    carregar(pagina, busca);
  }

  function aoConcluirImportacao(r) {
    setModalImportar(false);
    setAviso(`${r.importados} clientes importados. ${r.ignorados} linhas ignoradas.`);
    setBuscaInput('');
    setBusca('');
    setPagina(1);
    carregar(1, '');
  }

  const totalGeral = dados.totalGeral ?? dados.total;
  const inicioIntervalo = dados.total === 0 ? 0 : (dados.pagina - 1) * TAMANHO_PAGINA + 1;
  const fimIntervalo = Math.min(dados.pagina * TAMANHO_PAGINA, dados.total);

  return (
    <div className="pagina">
      <header className="cabecalho">
        <div className="marca">
          <div className="marca-icone" aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
              <path d="M16 3.13a4 4 0 0 1 0 7.75" />
            </svg>
          </div>
          <div>
            <h1>Clientes</h1>
            <p className="subtitulo">Operação • Gestão e consulta da base cadastral</p>
          </div>
        </div>

        <div className="resumo-badges">
          {busca && (
            <span className="badge badge-filtro">
              {dados.total} {dados.total === 1 ? 'encontrado' : 'encontrados'} para &ldquo;{busca}&rdquo;
            </span>
          )}
          <span className="badge badge-total">{totalGeral} cadastrados</span>
        </div>
      </header>

      <main className="painel">
        <div className="barra">
          <div className="campo-busca-wrap">
            <span className="busca-icone" aria-hidden="true">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.3-4.3" />
              </svg>
            </span>
            <input
              className="busca"
              placeholder="Buscar cliente por nome (ex.: Silva, Marcos, Kátia)..."
              aria-label="Buscar por nome"
              value={buscaInput}
              onChange={(e) => setBuscaInput(e.target.value)}
            />
            {buscaInput && (
              <button
                type="button"
                className="btn-limpar-input"
                aria-label="Limpar busca"
                title="Limpar busca"
                onClick={limparBusca}
              >
                ×
              </button>
            )}
          </div>

          <div className="barra-acoes">
            <button
              type="button"
              className="btn-importar"
              title="Importar clientes a partir de uma planilha CSV"
              onClick={() => setModalImportar(true)}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 3v12m0-12l-4 4m4-4l4 4M4 17v3h16v-3" />
              </svg>
              Importar CSV
            </button>
            <button type="button" className="btn-primario" onClick={() => setModal({})}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                <path d="M12 5v14M5 12h14" />
              </svg>
              Novo cliente
            </button>
          </div>
        </div>

        {aviso && (
          <div className="aviso" role="status">
            <span className="alerta-conteudo">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="M20 6 9 17l-5-5" />
              </svg>
              {aviso}
            </span>
            <button
              type="button"
              className="btn-fechar-alerta"
              aria-label="Fechar aviso"
              onClick={() => setAviso('')}
            >
              ×
            </button>
          </div>
        )}

        {erro && (
          <div className="alerta-erro" role="alert">
            <span className="alerta-conteudo">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <path d="M12 8v4m0 4h.01" />
              </svg>
              {erro}
            </span>
            <button
              type="button"
              className="btn-fechar-alerta"
              aria-label="Fechar erro"
              onClick={() => setErro('')}
            >
              ×
            </button>
          </div>
        )}

        <div className={`tabela-container${atualizando ? ' tabela-atualizando' : ''}`}>
          <table>
            <thead>
              <tr>
                <th>Nome</th>
                <th>Telefone</th>
                <th>E-mail</th>
                <th>Endereço</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {carregandoInicial && (
                <tr>
                  <td colSpan="5" className="vazio">Carregando clientes...</td>
                </tr>
              )}
              {!carregandoInicial && dados.itens.length === 0 && (
                <tr>
                  <td colSpan="5" className="vazio">
                    {busca ? (
                      <>
                        Nenhum cliente encontrado para &ldquo;{busca}&rdquo;.{' '}
                        <button type="button" className="link" onClick={limparBusca}>
                          Limpar busca
                        </button>
                      </>
                    ) : (
                      'Nenhum cliente encontrado.'
                    )}
                  </td>
                </tr>
              )}
              {!carregandoInicial &&
                dados.itens.map((c) => {
                  const avatar = gerarAvatar(c.nome);
                  const { valido, erros } = validarFormulario(c);
                  const resumoErros = Object.values(erros).join(' ');
                  return (
                    <tr key={c.id} className={!valido ? 'linha-invalida' : undefined}>
                      <td className="col-nome">
                        <div className="celula-nome">
                          <span className={`avatar avatar-${avatar.cor}`} aria-hidden="true">
                            {avatar.iniciais}
                          </span>
                          <div className="nome-bloco">
                            <span className="nome-texto">
                              <Destaque texto={c.nome} termo={busca} />
                            </span>
                            {!valido && (
                              <span className="badge-invalido" title={resumoErros}>
                                Fora do padrão
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="col-telefone" data-label="Telefone">
                        <CampoTexto valor={c.telefone} erro={erros.telefone} />
                      </td>
                      <td className="col-email" data-label="E-mail">
                        <CampoTexto valor={c.email} erro={erros.email} />
                      </td>
                      <td className="col-endereco" data-label="Endereço">
                        <CampoTexto valor={c.endereco} erro={erros.endereco} />
                      </td>
                      <td className="acoes">
                        <div className="grupo-acoes">
                          <button
                            type="button"
                            className="btn-acao editar"
                            onClick={() => setModal({ cliente: c })}
                          >
                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                              <path d="M12 20h9" />
                              <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
                            </svg>
                            Editar
                          </button>
                          <button
                            type="button"
                            className="btn-acao excluir"
                            onClick={() => {
                              setAviso('');
                              setClienteExcluir(c);
                            }}
                          >
                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                              <path d="M3 6h18" />
                              <path d="M8 6V4h8v2" />
                              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
                            </svg>
                            Excluir
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>

        {!carregandoInicial && dados.total > 0 && (
          <footer className="rodape-tabela">
            <span>
              Exibindo {inicioIntervalo}–{fimIntervalo} de {dados.total}{' '}
              {dados.total === 1 ? 'cliente' : 'clientes'}
            </span>
            <nav className="paginacao" aria-label="Paginação">
              <button
                type="button"
                className="btn-secundario"
                disabled={pagina <= 1}
                onClick={() => setPagina(pagina - 1)}
              >
                Anterior
              </button>
              <span className="pagina-indicador">
                Página {dados.pagina} de {dados.paginas}
              </span>
              <button
                type="button"
                className="btn-secundario"
                disabled={pagina >= dados.paginas}
                onClick={() => setPagina(pagina + 1)}
              >
                Próxima
              </button>
            </nav>
          </footer>
        )}
      </main>

      {modal && (
        <ModalCliente
          cliente={modal.cliente}
          aoFechar={() => setModal(null)}
          aoSalvar={(nomeSalvo, foiEdicao) => {
            setModal(null);
            setAviso(
              foiEdicao
                ? `Cliente "${nomeSalvo}" atualizado.`
                : `Cliente "${nomeSalvo}" cadastrado.`,
            );
            carregar(pagina, busca);
          }}
        />
      )}

      {clienteExcluir && (
        <ModalExcluir
          cliente={clienteExcluir}
          aoFechar={() => setClienteExcluir(null)}
          aoConfirmar={aoConcluirExclusao}
        />
      )}

      {modalImportar && (
        <ModalImportar
          aoFechar={() => setModalImportar(false)}
          aoImportar={aoConcluirImportacao}
        />
      )}
    </div>
  );
}
