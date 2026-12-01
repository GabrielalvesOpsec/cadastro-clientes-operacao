import { useEffect, useRef, useState } from 'react';
import { criar, atualizar } from './api.js';
import { mascararTelefone, validarCampo, validarFormulario } from './validacao.js';

const vazio = { nome: '', telefone: '', email: '', endereco: '' };

export default function ModalCliente({ cliente, aoFechar, aoSalvar }) {
  const editando = Boolean(cliente);
  const [dados, setDados] = useState(() => {
    if (!editando) return vazio;
    const telValido = !validarCampo('telefone', cliente.telefone);
    return {
      ...cliente,
      telefone: cliente.telefone && telValido ? mascararTelefone(cliente.telefone) : cliente.telefone || '',
    };
  });
  const [errosCampos, setErrosCampos] = useState(() =>
    editando ? validarFormulario(cliente).erros : {},
  );
  const [erroGeral, setErroGeral] = useState('');
  const [salvando, setSalvando] = useState(false);

  const refsCampos = {
    nome: useRef(null),
    telefone: useRef(null),
    email: useRef(null),
    endereco: useRef(null),
  };

  useEffect(() => {
    function aoTecla(e) {
      if (e.key === 'Escape' && !salvando) aoFechar();
    }
    window.addEventListener('keydown', aoTecla);
    return () => window.removeEventListener('keydown', aoTecla);
  }, [aoFechar, salvando]);

  function mudar(campo) {
    return (e) => {
      const bruto = e.target.value;
      const valor = campo === 'telefone' ? mascararTelefone(bruto) : bruto;
      setDados((ant) => ({ ...ant, [campo]: valor }));
      setErroGeral('');
      if (errosCampos[campo]) {
        const msg = validarCampo(campo, valor);
        setErrosCampos((ant) => {
          const prox = { ...ant };
          if (msg) prox[campo] = msg;
          else delete prox[campo];
          return prox;
        });
      }
    };
  }

  function aoSair(campo) {
    return () => {
      const msg = validarCampo(campo, dados[campo]);
      setErrosCampos((ant) => {
        const prox = { ...ant };
        if (msg) prox[campo] = msg;
        else delete prox[campo];
        return prox;
      });
    };
  }

  async function enviar(e) {
    e.preventDefault();
    setErroGeral('');

    const { valido, erros } = validarFormulario(dados);
    if (!valido) {
      setErrosCampos(erros);
      const primeiroCampo = ['nome', 'telefone', 'email', 'endereco'].find((c) => erros[c]);
      if (primeiroCampo) refsCampos[primeiroCampo].current?.focus();
      return;
    }

    setErrosCampos({});
    setSalvando(true);
    try {
      const salvo = editando
        ? await atualizar(cliente.id, dados)
        : await criar(dados);
      aoSalvar(salvo.nome, editando);
    } catch (err) {
      if (err.erros) {
        setErrosCampos(err.erros);
        const primeiroCampo = ['nome', 'telefone', 'email', 'endereco'].find((c) => err.erros[c]);
        if (primeiroCampo) refsCampos[primeiroCampo].current?.focus();
      } else {
        setErroGeral(err.message);
      }
      setSalvando(false);
    }
  }

  return (
    <div className="fundo-modal" onClick={() => !salvando && aoFechar()}>
      <form className="modal" noValidate onClick={(e) => e.stopPropagation()} onSubmit={enviar}>
        <div className="modal-cabecalho">
          <h2>{editando ? 'Editar cliente' : 'Novo cliente'}</h2>
          <button
            type="button"
            className="modal-fechar"
            aria-label="Fechar janela"
            disabled={salvando}
            onClick={aoFechar}
          >
            ×
          </button>
        </div>

        <label>
          <span className="rotulo-campo">
            Nome <span className="obrigatorio">*</span>
          </span>
          <input
            ref={refsCampos.nome}
            className={errosCampos.nome ? 'campo-invalido' : ''}
            value={dados.nome}
            maxLength={200}
            aria-invalid={Boolean(errosCampos.nome)}
            onChange={mudar('nome')}
            onBlur={aoSair('nome')}
            autoFocus
          />
          {errosCampos.nome && <span className="erro-campo">{errosCampos.nome}</span>}
        </label>

        <label>
          <span className="rotulo-campo">
            Telefone <span className="opcional">(opcional)</span>
          </span>
          <input
            ref={refsCampos.telefone}
            type="tel"
            inputMode="numeric"
            maxLength={15}
            className={errosCampos.telefone ? 'campo-invalido' : ''}
            value={dados.telefone}
            aria-invalid={Boolean(errosCampos.telefone)}
            onChange={mudar('telefone')}
            onBlur={aoSair('telefone')}
            placeholder="(13) 99123-4567"
          />
          {errosCampos.telefone && <span className="erro-campo">{errosCampos.telefone}</span>}
        </label>

        <label>
          <span className="rotulo-campo">
            E-mail <span className="opcional">(opcional)</span>
          </span>
          <input
            ref={refsCampos.email}
            type="email"
            maxLength={254}
            className={errosCampos.email ? 'campo-invalido' : ''}
            value={dados.email}
            aria-invalid={Boolean(errosCampos.email)}
            onChange={mudar('email')}
            onBlur={aoSair('email')}
            placeholder="nome@empresa.com.br"
          />
          {errosCampos.email && <span className="erro-campo">{errosCampos.email}</span>}
        </label>

        <label>
          <span className="rotulo-linha">
            <span className="rotulo-campo">
              Endereço <span className="opcional">(opcional)</span>
            </span>
            <span className="contador-campo">{dados.endereco.length}/500</span>
          </span>
          <textarea
            ref={refsCampos.endereco}
            rows={3}
            maxLength={500}
            className={errosCampos.endereco ? 'campo-invalido' : ''}
            value={dados.endereco}
            aria-invalid={Boolean(errosCampos.endereco)}
            onChange={mudar('endereco')}
            onBlur={aoSair('endereco')}
            placeholder="Rua, número, bairro, cidade/UF"
          />
          {errosCampos.endereco && <span className="erro-campo">{errosCampos.endereco}</span>}
        </label>

        {erroGeral && <p className="erro">{erroGeral}</p>}

        <div className="acoes-modal">
          <button type="button" className="btn-secundario" disabled={salvando} onClick={aoFechar}>
            Cancelar
          </button>
          <button type="submit" className="btn-primario" disabled={salvando}>
            {salvando ? 'Salvando...' : 'Salvar'}
          </button>
        </div>
      </form>
    </div>
  );
}
