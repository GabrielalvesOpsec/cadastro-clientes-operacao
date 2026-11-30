import { useEffect, useRef, useState } from 'react';
import { listar, excluir, importar } from './api.js';
import ModalCliente from './ModalCliente.jsx';

function Destaque({ texto, termo }) {
  if (!termo) return <>{texto}</>;
  const re = new RegExp(`(${termo})`, 'gi');
  return <span dangerouslySetInnerHTML={{ __html: texto.replace(re, '<mark>$1</mark>') }} />;
}

export default function App() {
  const [dados, setDados] = useState({ itens: [], total: 0, pagina: 1, paginas: 1 });
  const [pagina, setPagina] = useState(1);
  const [busca, setBusca] = useState('');
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [modal, setModal] = useState(null); // null | { cliente?: {...} }
  const arquivoRef = useRef(null);

  async function carregar(p = pagina) {
    setCarregando(true);
    setErro('');
    try {
      setDados(await listar(p));
    } catch (e) {
      setErro(e.message);
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregar(pagina);
  }, [pagina]);

  const visiveis = busca
    ? dados.itens.filter((c) => new RegExp(busca, 'i').test(c.nome))
    : dados.itens;

  async function aoExcluir(c) {
    if (!window.confirm(`Excluir o cliente "${c.nome}"?`)) return;
    try {
      await excluir(c.id);
      carregar();
    } catch (e) {
      setErro(e.message);
    }
  }

  async function aoEscolherArquivo(e) {
    const arquivo = e.target.files[0];
    e.target.value = '';
    if (!arquivo) return;
    try {
      const r = await importar(arquivo);
      window.alert(`${r.importados} clientes importados. ${r.ignorados} linhas ignoradas.`);
      setPagina(1);
      carregar(1);
    } catch (err) {
      setErro(err.message);
    }
  }

  return (
    <div className="pagina">
      <header>
        <h1>Clientes</h1>
        <p className="total">{dados.total} cadastrados</p>
      </header>

      <div className="barra">
        <input
          className="busca"
          placeholder="Buscar por nome"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
        />
        <button className="icone" onClick={() => arquivoRef.current.click()}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 3v12m0-12l-4 4m4-4l4 4M4 17v3h16v-3" />
          </svg>
        </button>
        <input
          ref={arquivoRef}
          type="file"
          accept=".csv,text/csv"
          hidden
          onChange={aoEscolherArquivo}
        />
        <button onClick={() => setModal({})}>+ Novo cliente</button>
      </div>

      {erro && <p className="erro">{erro}</p>}

      <table>
        <thead>
          <tr>
            <th>Nome</th>
            <th>Telefone</th>
            <th>E-mail</th>
            <th>Endereço</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {carregando && (
            <tr>
              <td colSpan="5" className="vazio">Carregando...</td>
            </tr>
          )}
          {!carregando && visiveis.length === 0 && (
            <tr>
              <td colSpan="5" className="vazio">Nenhum cliente encontrado.</td>
            </tr>
          )}
          {!carregando &&
            visiveis.map((c) => (
              <tr key={c.id}>
                <td><Destaque texto={c.nome} termo={busca} /></td>
                <td>{c.telefone}</td>
                <td>{c.email}</td>
                <td>{c.endereco}</td>
                <td className="acoes">
                  <button className="link" onClick={() => setModal({ cliente: c })}>Editar</button>
                  <button className="link perigo" onClick={() => aoExcluir(c)}>Excluir</button>
                </td>
              </tr>
            ))}
        </tbody>
      </table>

      <nav className="paginacao">
        <button className="secundario" disabled={pagina <= 1} onClick={() => setPagina(pagina - 1)}>
          Anterior
        </button>
        <span>Página {dados.pagina} de {dados.paginas}</span>
        <button
          className="secundario"
          disabled={pagina >= dados.paginas}
          onClick={() => setPagina(pagina + 1)}
        >
          Próxima
        </button>
      </nav>

      {modal && (
        <ModalCliente
          cliente={modal.cliente}
          aoFechar={() => setModal(null)}
          aoSalvar={() => {
            setModal(null);
            carregar();
          }}
        />
      )}
    </div>
  );
}
