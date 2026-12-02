# Cadastro de Clientes (Operação) — Solução de QA & Engenharia

[![CI & Docker](https://github.com/GabrielalvesOpsec/cadastro-clientes-operacao/actions/workflows/ci-docker.yml/badge.svg)](https://github.com/GabrielalvesOpsec/cadastro-clientes-operacao/actions/workflows/ci-docker.yml)

Solução completa do desafio técnico de **Suporte e Qualidade (QA)** para o sistema interno **Cadastro de Clientes (Operação)** — cobrindo reprodução e correção dos relatos da Operação, investigação forense de dados, auditoria de segurança (AppSec/LGPD), otimização de consultas no MongoDB, validação unificada de formulários, suíte de testes automatizados, pipeline CI/CD e documentação técnica completa.

> **Base original do desafio:** [`guilhermetog/cadastro-clientes-operacao`](https://github.com/guilhermetog/cadastro-clientes-operacao)

---

## Documentação e Entregas

- **Relatório Técnico Completo (Markdown):** [`RELATORIO.md`](RELATORIO.md)
- **Documentação Executiva com Evidências Anotadas (PDF):** [`docs/DOCUMENTACAO_COMPLETA_QA.pdf`](docs/DOCUMENTACAO_COMPLETA_QA.pdf)
- **Imagem Docker Publicada (GHCR):** `ghcr.io/gabrielalvesopsec/cadastro-clientes-operacao:latest`
- **Ambiente Publicado (Azure App Service):** [https://cadastro-clientes-gabriel-27315.azurewebsites.net](https://cadastro-clientes-gabriel-27315.azurewebsites.net) *(online em HTTPS — desktop e celular)*

---

## Resumo dos 5 Relatos Investigados

| Relato | Problema Reportado | Causa Raiz Encontrada | Ação Aplicada / Decisão |
|---|---|---|---|
| **#1** | Botão desconhecido ao lado de `+ Novo cliente` | Botão apenas com ícone SVG sem rótulo/tooltip, abrindo seletor nativo e usando `window.alert()` | Criado botão **`Importar CSV`** + [`ModalImportar.jsx`](client/src/ModalImportar.jsx) com tags de colunas, download de modelo `.csv`, drag & drop e feedback inline |
| **#2** | Busca por `"Silva"` trazia só 3 de ~30 clientes | Filtro em memória apenas sobre os 20 itens da página atual + `.collation()` não aplicado a `$regex` no MongoDB + URL sem estado | Busca *server-side* antes de `.sort().skip().limit(20)` com `criarRegexBusca` (insensível a acentos/maiúsculas), debounce `120 ms`, `AbortController` e sync `?busca=&pagina=` |
| **#3** | Planilha de abril com `` e endereços em branco | `clientes-abril.csv` em **Windows-1252 / ISO-8859-1** lido como UTF-8 corrompia acentos e transformava o cabeçalho `endereço` em `endereo` | `decodificarCsv` (UTF-8 estrito + remoção de BOM + fallback `windows-1252`) + `normalizarCabecalho` + validação `.csv` e coluna obrigatória `nome` |
| **#4** | Página cortada e sumiço de `Editar`/`Excluir` | `white-space: nowrap` global + `overflow: hidden` estourando com o endereço de **325 caracteres** da cliente *Fernanda Ribeiro Campos* | Wrapper `.tabela-container` com rolagem, quebra controlada em `col-endereco` (`max-width: 440px`) mantendo endereço completo visível e cards responsivos no celular (`<= 720px`) |
| **#5** | Cliente duplicado (*Marcos Vinícius Duarte*) | Dois UUIDs distintos no banco; cruzamento com `clientes-marco.csv` provou que o registro é a **linha 150** da planilha de março reimportada | **Sem trava `UNIQUE` unilateral**, respeitando a regra do sistema (unicidade não definida pela Operação e campos opcionais); documentada prova forense e resposta à Operação |

---

## Falhas Extras de Segurança, Qualidade e UX Corrigidas

- **XSS em `Destaque` (`client/src/App.jsx`):** removido `dangerouslySetInnerHTML` e substituído por renderização segura via JSX (`<mark>`).
- **Crash de tela branca e ReDoS na busca:** escape completo de metacaracteres de regex no front e no back (digitar `(`, `[` ou `\` não derruba mais a interface).
- **NoSQL Injection (`?busca[$ne]=`):** validação estrita `typeof req.query.busca === 'string'` retornando HTTP `400`.
- **Headers HTTP & Erros de Upload:** removido `X-Powered-By`; adicionados `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY` e `Referrer-Policy`; respostas HTTP `400` claras para arquivos >5 MB ou JSON inválido.
- **Paginação pós-exclusão:** *clamp* automático no servidor quando a página atual fica vazia após excluir o último registro.
- **Validação unificada & padronização (`validacao.js` + `padronizar-base.js`):** máscara de telefone BR (10/11 dígitos, ex.: `(13) 99123-4567`), validação de e-mail/nome/endereço (até 500 chars), tarja lateral vermelha (`Fora do padrão`) para cadastros legados inválidos e `ModalExcluir.jsx` substituindo `window.confirm()`.
- **Performance no MongoDB (`server/src/db.js` + `rotas.js`):** índice composto `idx_nome_pt` (`{ nome: 1, _id: 1 }` com collation PT-BR) eliminando `COLLSCAN + SORT` em memória (`161 → 20` documentos examinados na listagem), `Promise.all` nas consultas e cache imutável (`1y`) para `/assets/*`.
- **Correção de documentação:** porta corrigida de `8080` para `3000`.

---

## Como Executar Localmente

### Com Docker (recomendado)

```bash
docker compose up --build -d
```

Acesse **`http://localhost:3000`**. Na primeira inicialização com a coleção vazia, [`restaurar-base.js`](server/scripts/restaurar-base.js) carrega automaticamente os **161 clientes originais** de [`dados/base-operacao/clientes.bson`](dados/base-operacao/clientes.bson).

```bash
# Executar suíte de testes unitários (8 testes com node:test)
docker compose exec -T app npm test

# Auditar/padronizar registros legados sem excluir dados
docker compose exec -T app npm run padronizar

# Resetar banco para os 161 clientes originais
docker compose down -v && docker compose up --build -d
```

### Sem Docker

Pré-requisitos: Node 20+ e MongoDB acessível (`server/.env.example`).

```bash
cd server && npm install && npm run restaurar && npm test && npm run dev
cd client && npm install && npm run dev   # http://localhost:5173
```

---

## Deploy Automatizado na Azure (Azure for Students) + MongoDB Atlas

O projeto já publica automaticamente a imagem Docker em `ghcr.io/gabrielalvesopsec/cadastro-clientes-operacao:latest` via GitHub Actions (`.github/workflows/ci-docker.yml`) após passar nos testes unitários e no build do Vite.

1. Crie um cluster gratuito **M0** no [MongoDB Atlas](https://www.mongodb.com/atlas), adicione o usuário do banco, libere `0.0.0.0/0` em **Network Access** e copie a string `MONGODB_URI`.
2. No **Azure Cloud Shell** (ou terminal logado com `az login`), execute [`scripts/deploy-azure.sh`](scripts/deploy-azure.sh):

```bash
git clone https://github.com/GabrielalvesOpsec/cadastro-clientes-operacao.git
cd cadastro-clientes-operacao
export MONGODB_URI="mongodb+srv://USUARIO:SENHA@SEU-CLUSTER.mongodb.net/?retryWrites=true&w=majority"
bash scripts/deploy-azure.sh
```

O script provisiona o Resource Group (`AZURE_LOCATION`, ex.: `italynorth` ou outra região liberada na política do **Azure for Students**), o App Service Plan Linux (`B1`, compatível com os créditos estudantis), configura a imagem Docker do GHCR, ativa HTTPS e `Always On`, e restaura os **161 clientes** automaticamente.

---

## Organização do Repositório

```text
client/                    Front-end React + Vite (UI operacional, modais e validação)
server/                    API Node + Express + MongoDB, scripts e testes (node:test)
dados/                     Backup BSON (161 clientes) e planilhas CSV (março e abril)
docs/                      Prints originais + DOCUMENTACAO_COMPLETA_QA.pdf
scripts/deploy-azure.sh    Deploy automatizado no Azure App Service (Linux Container)
.github/workflows/         CI (testes + build) e publicação automática no GHCR
RELATORIO.md               Relatório técnico completo de QA
```
